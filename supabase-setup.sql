-- ============================================================
-- MN POS — shared store database (v2)
-- Run this once in Supabase: SQL Editor → New query → Run
--
-- Design:
--   * One JSONB document holds the full POS state.
--   * Every phone pulls small "events" (deltas) since its last
--     version, instead of re-downloading all product photos.
--   * Edits are sent as path patches, so two phones editing
--     different things never overwrite each other.
--   * Sales and refunds are applied by the server under a row
--     lock, so stock and receipt numbers cannot collide.
-- ============================================================

create table if not exists public.stores (
  id uuid primary key,
  name text not null default 'MN POS',
  state jsonb not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create table if not exists public.store_members (
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner',
  created_at timestamptz not null default now(),
  primary key (store_id, user_id)
);

-- Idempotency records: a retried sale/refund cannot apply twice.
create table if not exists public.store_ops (
  op_id uuid primary key,
  store_id uuid not null references public.stores(id) on delete cascade,
  kind text not null,
  version bigint,
  result jsonb,
  created_at timestamptz not null default now()
);

-- Append-only change log. Each row carries the exact delta that
-- moved the store from version-1 to version.
create table if not exists public.store_events (
  seq bigint generated always as identity primary key,
  store_id uuid not null references public.stores(id) on delete cascade,
  version bigint not null,
  op_id uuid,
  kind text not null,
  delta jsonb not null,
  created_at timestamptz not null default now()
);

create unique index if not exists store_events_store_version_idx
  on public.store_events (store_id, version);
create index if not exists store_events_store_seq_idx
  on public.store_events (store_id, seq);

alter table public.stores enable row level security;
alter table public.store_members enable row level security;
alter table public.store_ops enable row level security;
alter table public.store_events enable row level security;

-- All access goes through the functions below.
revoke all on public.stores from anon, authenticated;
revoke all on public.store_members from anon, authenticated;
revoke all on public.store_ops from anon, authenticated;
revoke all on public.store_events from anon, authenticated;

create or replace function public.is_store_member(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.store_members
    where store_id = p_store_id
      and user_id = auth.uid()
  );
$$;

-- ------------------------------------------------------------
-- JSON patch primitives.
-- Path segments address objects by key. Inside an array, a
-- segment that is not numeric addresses an object by its "id".
-- ------------------------------------------------------------
create or replace function public.mn_patch_set(p_doc jsonb, p_path text[], p_value jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  v_head text;
  v_rest text[];
  v_child jsonb;
  v_new jsonb;
  v_idx integer;
  v_type text;
  v_len integer := coalesce(array_length(p_path, 1), 0);
begin
  if v_len = 0 then
    return p_value;
  end if;

  v_head := p_path[1];
  v_rest := p_path[2:v_len];
  v_type := jsonb_typeof(p_doc);

  if v_type = 'array' then
    select t.ord into v_idx
    from jsonb_array_elements(p_doc) with ordinality as t(elem, ord)
    where t.elem->>'id' = v_head
    limit 1;

    if v_idx is null then
      if coalesce(array_length(v_rest, 1), 0) = 0 then
        v_new := case when jsonb_typeof(p_value) = 'object'
                      then p_value || jsonb_build_object('id', v_head)
                      else p_value end;
        return p_doc || jsonb_build_array(v_new);
      end if;
      v_new := public.mn_patch_set(jsonb_build_object('id', v_head), v_rest, p_value);
      return p_doc || jsonb_build_array(v_new);
    end if;

    v_child := p_doc -> (v_idx - 1);
    if coalesce(array_length(v_rest, 1), 0) = 0 then
      v_new := case when jsonb_typeof(p_value) = 'object'
                    then p_value || jsonb_build_object('id', v_head)
                    else p_value end;
    else
      v_new := public.mn_patch_set(coalesce(v_child, '{}'::jsonb), v_rest, p_value);
    end if;
    return jsonb_set(p_doc, array[(v_idx - 1)::text], v_new, true);
  end if;

  if v_type = 'object' then
    if coalesce(array_length(v_rest, 1), 0) = 0 then
      return jsonb_set(p_doc, array[v_head], p_value, true);
    end if;
    v_child := p_doc -> v_head;
    return jsonb_set(
      p_doc,
      array[v_head],
      public.mn_patch_set(coalesce(v_child, '{}'::jsonb), v_rest, p_value),
      true
    );
  end if;

  return public.mn_patch_set('{}'::jsonb, p_path, p_value);
end;
$$;

create or replace function public.mn_patch_del(p_doc jsonb, p_path text[])
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  v_head text;
  v_rest text[];
  v_child jsonb;
  v_new jsonb;
  v_idx integer;
  v_len integer := coalesce(array_length(p_path, 1), 0);
begin
  if v_len = 0 then
    return 'null'::jsonb;
  end if;

  v_head := p_path[1];
  v_rest := p_path[2:v_len];

  if jsonb_typeof(p_doc) = 'array' then
    select t.ord into v_idx
    from jsonb_array_elements(p_doc) with ordinality as t(elem, ord)
    where t.elem->>'id' = v_head
    limit 1;

    if v_idx is null then
      return p_doc;
    end if;

    if coalesce(array_length(v_rest, 1), 0) = 0 then
      return coalesce(
        (select jsonb_agg(t.elem order by t.ord)
         from jsonb_array_elements(p_doc) with ordinality as t(elem, ord)
         where t.ord <> v_idx),
        '[]'::jsonb
      );
    end if;

    v_child := p_doc -> (v_idx - 1);
    v_new := public.mn_patch_del(v_child, v_rest);
    if v_new = 'null'::jsonb then
      return coalesce(
        (select jsonb_agg(t.elem order by t.ord)
         from jsonb_array_elements(p_doc) with ordinality as t(elem, ord)
         where t.ord <> v_idx),
        '[]'::jsonb
      );
    end if;
    return jsonb_set(p_doc, array[(v_idx - 1)::text], v_new, true);
  end if;

  if jsonb_typeof(p_doc) = 'object' then
    if coalesce(array_length(v_rest, 1), 0) = 0 then
      return p_doc - v_head;
    end if;
    if not (p_doc ? v_head) then
      return p_doc;
    end if;
    v_child := p_doc -> v_head;
    v_new := public.mn_patch_del(v_child, v_rest);
    if v_new = 'null'::jsonb then
      return p_doc - v_head;
    end if;
    return jsonb_set(p_doc, array[v_head], v_new, true);
  end if;

  return p_doc;
end;
$$;

create or replace function public.mn_apply_patch(p_state jsonb, p_patch jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  v_op jsonb;
  v_path text[];
  v_result jsonb := p_state;
begin
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    raise exception 'Invalid change set';
  end if;
  if jsonb_typeof(coalesce(p_patch->'ops', 'null'::jsonb)) <> 'array' then
    raise exception 'Invalid change list';
  end if;
  if jsonb_array_length(p_patch->'ops') > 4000 then
    raise exception 'Too many changes in one save';
  end if;

  for v_op in select value from jsonb_array_elements(p_patch->'ops')
  loop
    if coalesce(v_op->>'op', '') not in ('set', 'del', 'replace') then
      raise exception 'Unknown change type';
    end if;

    v_path := case
      when coalesce(jsonb_array_length(coalesce(v_op->'path', '[]'::jsonb)), 0) = 0
        then array[]::text[]
      else array(select jsonb_array_elements_text(v_op->'path'))
    end;

    if v_op->>'op' = 'set' then
      v_result := public.mn_patch_set(v_result, v_path, coalesce(v_op->'value', 'null'::jsonb));
    elsif v_op->>'op' = 'del' then
      v_result := public.mn_patch_del(v_result, v_path);
    else
      v_result := coalesce(v_op->'value', '{}'::jsonb);
    end if;
  end loop;

  return v_result;
end;
$$;

-- ------------------------------------------------------------
-- Event helpers
-- ------------------------------------------------------------
create or replace function public.mn_events_payload(p_store_id uuid, p_since bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_events jsonb;
  v_min bigint;
  v_reset boolean := false;
begin
  select coalesce(jsonb_agg(
           jsonb_build_object(
             'version', e.version,
             'opId', e.op_id,
             'kind', e.kind,
             'delta', e.delta
           ) order by e.version
         ), '[]'::jsonb)
    into v_events
  from public.store_events e
  where e.store_id = p_store_id
    and e.version > coalesce(p_since, 0);

  select min(e.version) into v_min
  from public.store_events e
  where e.store_id = p_store_id;

  if v_min is not null and coalesce(p_since, 0) + 1 < v_min then
    v_reset := true;
  end if;

  return jsonb_build_object('events', v_events, 'reset', v_reset);
end;
$$;

create or replace function public.mn_log_event(
  p_store_id uuid,
  p_version bigint,
  p_op_id uuid,
  p_kind text,
  p_delta jsonb
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.store_events (store_id, version, op_id, kind, delta)
  values (p_store_id, p_version, p_op_id, p_kind, p_delta);
$$;

-- ------------------------------------------------------------
-- First phone creates the shared store from its local data.
-- ------------------------------------------------------------
create or replace function public.bootstrap_store(p_initial_state jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_id constant uuid := '00000000-0000-0000-0000-000000000001';
  v_user uuid := auth.uid();
  v_store public.stores%rowtype;
begin
  if v_user is null then
    raise exception 'Not signed in';
  end if;
  if p_initial_state is null or jsonb_typeof(p_initial_state) <> 'object' then
    raise exception 'Invalid store data';
  end if;
  if pg_column_size(p_initial_state) > 8 * 1024 * 1024 then
    raise exception 'Store data is too large';
  end if;

  perform pg_advisory_xact_lock(hashtext('mn-pos-store-bootstrap'));

  select * into v_store
  from public.stores
  where id = v_store_id
  for update;

  if not found then
    insert into public.stores (id, name, state, version, updated_by)
    values (v_store_id, 'MN POS', p_initial_state, 1, v_user)
    returning * into v_store;

    insert into public.store_members (store_id, user_id, role)
    values (v_store_id, v_user, 'owner')
    on conflict do nothing;
  else
    if not public.is_store_member(v_store_id) then
      raise exception 'This shared store already exists. Ask the owner to add this account.';
    end if;
  end if;

  return jsonb_build_object(
    'state', v_store.state,
    'version', v_store.version,
    'updated_at', v_store.updated_at
  );
end;
$$;

create or replace function public.get_store_state()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_id constant uuid := '00000000-0000-0000-0000-000000000001';
  v_store public.stores%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;

  select * into v_store
  from public.stores
  where id = v_store_id;

  if not found then
    return jsonb_build_object('exists', false);
  end if;

  if not public.is_store_member(v_store_id) then
    raise exception 'Not a member of this store';
  end if;

  return jsonb_build_object(
    'exists', true,
    'state', v_store.state,
    'version', v_store.version,
    'updated_at', v_store.updated_at
  );
end;
$$;

create or replace function public.get_store_version()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_id constant uuid := '00000000-0000-0000-0000-000000000001';
  v_store public.stores%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;

  select * into v_store
  from public.stores
  where id = v_store_id;

  if not found then
    return jsonb_build_object('exists', false);
  end if;

  if not public.is_store_member(v_store_id) then
    raise exception 'Not a member of this store';
  end if;

  return jsonb_build_object(
    'exists', true,
    'version', v_store.version,
    'updated_at', v_store.updated_at
  );
end;
$$;

create or replace function public.get_store_events(p_since_version bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_id constant uuid := '00000000-0000-0000-0000-000000000001';
  v_store public.stores%rowtype;
  v_payload jsonb;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;

  select * into v_store
  from public.stores
  where id = v_store_id;

  if not found then
    return jsonb_build_object('exists', false, 'version', 0, 'reset', false, 'events', '[]'::jsonb);
  end if;

  if not public.is_store_member(v_store_id) then
    raise exception 'Not a member of this store';
  end if;

  v_payload := public.mn_events_payload(v_store_id, p_since_version);

  return jsonb_build_object(
    'exists', true,
    'version', v_store.version,
    'reset', (v_payload->>'reset')::boolean,
    'events', v_payload->'events'
  );
end;
$$;

-- ------------------------------------------------------------
-- Normal edits: merge a path patch into the latest state.
-- ------------------------------------------------------------
create or replace function public.apply_store_patch(
  p_op_id uuid,
  p_since_version bigint,
  p_patch jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_id constant uuid := '00000000-0000-0000-0000-000000000001';
  v_store public.stores%rowtype;
  v_existing public.store_ops%rowtype;
  v_state jsonb;
  v_payload jsonb;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if p_op_id is null then raise exception 'Missing operation id'; end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    raise exception 'Invalid change set';
  end if;
  if pg_column_size(p_patch) > 8 * 1024 * 1024 then
    raise exception 'Change set is too large';
  end if;

  select * into v_store
  from public.stores
  where id = v_store_id
  for update;

  if not found then raise exception 'Shared store is not set up'; end if;
  if not public.is_store_member(v_store_id) then
    raise exception 'Not a member of this store';
  end if;

  v_payload := public.mn_events_payload(v_store_id, p_since_version);

  select * into v_existing
  from public.store_ops
  where op_id = p_op_id and store_id = v_store_id;

  if found then
    return jsonb_build_object(
      'version', coalesce(v_existing.version, v_store.version),
      'reset', (v_payload->>'reset')::boolean,
      'events', v_payload->'events'
    );
  end if;

  v_state := public.mn_apply_patch(v_store.state, p_patch);

  if v_state <> v_store.state then
    update public.stores
    set state = v_state,
        version = version + 1,
        updated_at = now(),
        updated_by = auth.uid()
    where id = v_store_id
    returning * into v_store;

    perform public.mn_log_event(v_store_id, v_store.version, p_op_id, 'patch', p_patch);
  end if;

  insert into public.store_ops (op_id, store_id, kind, version, result)
  values (p_op_id, v_store_id, 'patch', v_store.version, jsonb_build_object('version', v_store.version))
  on conflict (op_id) do nothing;

  v_payload := public.mn_events_payload(v_store_id, p_since_version);

  return jsonb_build_object(
    'version', v_store.version,
    'reset', (v_payload->>'reset')::boolean,
    'events', v_payload->'events'
  );
end;
$$;

-- ------------------------------------------------------------
-- Checkout: server assigns the receipt number, decrements stock,
-- calculates totals and records everything atomically.
-- ------------------------------------------------------------
create or replace function public.checkout_store(
  p_op_id uuid,
  p_since_version bigint,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_id constant uuid := '00000000-0000-0000-0000-000000000001';
  v_store public.stores%rowtype;
  v_existing public.store_ops%rowtype;
  v_payload_events jsonb;
  v_state jsonb;
  v_products jsonb;
  v_orders jsonb;
  v_items jsonb := '[]'::jsonb;
  v_item jsonb;
  v_product jsonb;
  v_variant jsonb;
  v_order_id text;
  v_product_id text;
  v_variant_id text;
  v_qty integer;
  v_price numeric;
  v_name text;
  v_variant_label text;
  v_emoji text;
  v_color text;
  v_subtotal numeric := 0;
  v_needed jsonb := '{}'::jsonb;
  v_pid text;
  v_need integer;
  v_stock integer;
  v_new_stock integer;
  v_sold_out jsonb := '[]'::jsonb;
  v_discount jsonb;
  v_discount_amount numeric := 0;
  v_tax_rate numeric := 0;
  v_tax numeric := 0;
  v_total numeric := 0;
  v_method text;
  v_tendered numeric := 0;
  v_change numeric := 0;
  v_payment jsonb;
  v_number integer;
  v_max_number integer := 0;
  v_order jsonb;
  v_created_at timestamptz;
  v_staff_id text;
  v_staff_name text;
  v_currency text;
  v_note text;
  v_settings jsonb;
  v_store_info jsonb;
  v_delta_ops jsonb := '[]'::jsonb;
  v_result jsonb;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if p_op_id is null then raise exception 'Missing operation id'; end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Invalid sale data';
  end if;
  if pg_column_size(p_payload) > 2 * 1024 * 1024 then
    raise exception 'Sale data is too large';
  end if;

  select * into v_store
  from public.stores
  where id = v_store_id
  for update;

  if not found then raise exception 'Shared store is not set up'; end if;
  if not public.is_store_member(v_store_id) then
    raise exception 'Not a member of this store';
  end if;

  select * into v_existing
  from public.store_ops
  where op_id = p_op_id and store_id = v_store_id;

  if found then
    v_payload_events := public.mn_events_payload(v_store_id, p_since_version);
    return (v_existing.result - 'events' - 'reset') || jsonb_build_object(
      'version', coalesce(v_existing.version, v_store.version),
      'reset', (v_payload_events->>'reset')::boolean,
      'events', v_payload_events->'events'
    );
  end if;

  if jsonb_typeof(coalesce(p_payload->'items', 'null'::jsonb)) <> 'array'
     or jsonb_array_length(coalesce(p_payload->'items', '[]'::jsonb)) = 0 then
    raise exception 'The order is empty';
  end if;
  if jsonb_array_length(p_payload->'items') > 200 then
    raise exception 'Too many lines in one sale';
  end if;

  v_state := v_store.state;
  v_products := coalesce(v_state->'products', '[]'::jsonb);

  for v_item in select value from jsonb_array_elements(p_payload->'items')
  loop
    v_product_id := nullif(v_item->>'productId', '');
    v_variant_id := nullif(v_item->>'variantId', '');
    v_qty := coalesce((v_item->>'qty')::integer, 0);

    if v_product_id is null then raise exception 'Invalid product'; end if;
    if v_qty <= 0 or v_qty > 999 then raise exception 'Invalid quantity'; end if;

    select value into v_product
    from jsonb_array_elements(v_products) value
    where value->>'id' = v_product_id
    limit 1;

    v_variant := null;
    if v_product is not null and v_variant_id is not null then
      select value into v_variant
      from jsonb_array_elements(coalesce(v_product->'variants', '[]'::jsonb)) value
      where value->>'id' = v_variant_id
      limit 1;
    end if;

    -- Products can be deleted while a phone is offline. The sale
    -- still happened, so fall back to the item snapshot.
    if v_product is null then
      v_name := left(coalesce(nullif(v_item->>'name', ''), 'Product'), 120);
      v_price := round(coalesce((v_item->>'price')::numeric, 0), 2);
      v_emoji := left(coalesce(nullif(v_item->>'emoji', ''), '🛍️'), 12);
      v_color := left(coalesce(v_item->>'color', '#6366f1'), 20);
      v_variant_label := null;
    else
      v_name := left(coalesce(v_product->>'name', 'Product'), 120);
      v_emoji := left(coalesce(v_product->>'emoji', '🛍️'), 12);
      v_color := left(coalesce(v_product->>'color', '#6366f1'), 20);
      if v_variant_id is not null then
        if v_variant is null then
          v_variant_label := left(coalesce(v_item->>'variantLabel', ''), 40);
          v_price := round(coalesce((v_item->>'price')::numeric, 0), 2);
        else
          v_variant_label := left(coalesce(v_variant->>'label', ''), 40);
          v_price := coalesce((v_variant->>'price')::numeric, 0);
        end if;
      else
        v_variant_label := case
          when v_product->>'cupType' = 'small' then 'Small'
          when v_product->>'cupType' = 'large' then 'Large'
          when v_product->>'cupType' = 'hot' then 'Hot'
          else null end;
        v_price := coalesce((v_product->>'price')::numeric, 0);
      end if;
    end if;

    if v_price < 0 then raise exception 'Invalid price'; end if;
    v_price := round(v_price, 2);
    v_subtotal := v_subtotal + (v_price * v_qty);

    v_needed := jsonb_set(
      v_needed,
      array[v_product_id],
      to_jsonb(coalesce((v_needed->>v_product_id)::integer, 0) + v_qty),
      true
    );

    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'productId', v_product_id,
      'name', v_name,
      'variantId', v_variant_id,
      'variantLabel', v_variant_label,
      'cupType', case
        when v_product is not null and v_product->>'cupType' in ('small', 'large', 'hot') then v_product->>'cupType'
        when v_item->>'cupType' in ('small', 'large', 'hot') then v_item->>'cupType'
        else null end,
      'emoji', v_emoji,
      'price', v_price,
      'qty', v_qty,
      'color', v_color
    ));
  end loop;

  v_subtotal := round(v_subtotal, 2);

  -- Decrement stock once per product. Negative stock is allowed:
  -- the customer already paid, especially for offline sales.
  for v_pid, v_need in
    select key, value::integer from jsonb_each_text(v_needed)
  loop
    select value into v_product
    from jsonb_array_elements(v_products) value
    where value->>'id' = v_pid
    limit 1;

    if v_product is not null
       and v_product->'stock' is not null
       and jsonb_typeof(v_product->'stock') <> 'null' then
      v_stock := coalesce((v_product->>'stock')::integer, 0);
      v_new_stock := v_stock - v_need;
      if v_new_stock <= 0 then
        v_sold_out := v_sold_out || jsonb_build_array(v_pid);
      end if;
      v_products := (
        select jsonb_agg(
          case when value->>'id' = v_pid
               then jsonb_set(value, '{stock}', to_jsonb(v_new_stock))
               else value end
          order by ordinality
        )
        from jsonb_array_elements(v_products) with ordinality as t(value, ordinality)
      );
      v_delta_ops := v_delta_ops || jsonb_build_array(jsonb_build_object(
        'op', 'set', 'path', jsonb_build_array('products', v_pid, 'stock'), 'value', to_jsonb(v_new_stock)
      ));
    end if;
  end loop;

  v_state := jsonb_set(v_state, '{products}', v_products);

  v_discount := p_payload->'discount';
  if v_discount is not null
     and jsonb_typeof(v_discount) = 'object'
     and coalesce((v_discount->>'value')::numeric, 0) > 0 then
    if v_discount->>'type' = 'percent' then
      v_discount := jsonb_build_object(
        'type', 'percent',
        'value', least(100, greatest(0, (v_discount->>'value')::numeric))
      );
      v_discount_amount := round(v_subtotal * (v_discount->>'value')::numeric / 100, 2);
    else
      v_discount := jsonb_build_object(
        'type', 'amount',
        'value', least(v_subtotal, greatest(0, (v_discount->>'value')::numeric))
      );
      v_discount_amount := (v_discount->>'value')::numeric;
    end if;
    v_discount_amount := greatest(0, least(v_discount_amount, v_subtotal));
  else
    v_discount := null;
    v_discount_amount := 0;
  end if;

  v_settings := coalesce(v_state->'settings', '{}'::jsonb);
  v_tax_rate := coalesce((v_settings->>'taxRate')::numeric, 0);
  v_tax := round((v_subtotal - v_discount_amount) * v_tax_rate / 100, 2);
  v_total := round(v_subtotal - v_discount_amount + v_tax, 2);

  v_method := p_payload->'payment'->>'method';
  if v_method is null or v_method not in ('cash', 'card', 'aba') then
    raise exception 'Choose a payment method';
  end if;

  if v_method = 'cash' then
    v_tendered := round(coalesce((p_payload->'payment'->>'tendered')::numeric, 0), 2);
    if v_tendered < 0 then raise exception 'Invalid cash amount'; end if;
    if v_tendered < v_total - 0.005 then
      raise exception 'Cash received is less than the total';
    end if;
    v_change := round(v_tendered - v_total, 2);
    v_payment := jsonb_build_object('method', 'cash', 'tendered', v_tendered, 'change', v_change);
  else
    v_payment := jsonb_build_object('method', v_method);
  end if;

  v_orders := coalesce(v_state->'orders', '[]'::jsonb);
  select coalesce(max((value->>'number')::integer), 0)
    into v_max_number
  from jsonb_array_elements(v_orders);

  v_number := greatest(
    coalesce((v_state->'counters'->>'nextOrder')::integer, 1001),
    v_max_number + 1
  );

  v_order_id := nullif(p_payload->>'orderId', '');
  if v_order_id is null or v_order_id !~ '^ord_[a-z0-9]{6,64}$' then
    v_order_id := 'ord_' || replace(gen_random_uuid()::text, '-', '');
  end if;

  if exists (
    select 1 from jsonb_array_elements(v_orders) value
    where value->>'id' = v_order_id
  ) then
    raise exception 'This sale was already recorded';
  end if;

  v_created_at := now();
  if nullif(p_payload->>'createdAt', '') is not null then
    begin
      v_created_at := (p_payload->>'createdAt')::timestamptz;
      if v_created_at > now() + interval '10 minutes'
         or v_created_at < now() - interval '90 days' then
        v_created_at := now();
      end if;
    exception when others then
      v_created_at := now();
    end;
  end if;

  v_staff_id := left(coalesce(p_payload->'staff'->>'id', ''), 80);
  v_staff_name := left(coalesce(nullif(p_payload->'staff'->>'name', ''), 'Staff'), 80);
  v_currency := left(coalesce(v_settings->>'currency', '$'), 4);
  v_note := left(coalesce(p_payload->>'note', ''), 200);
  v_store_info := jsonb_build_object(
    'name', coalesce(v_settings->>'storeName', 'MN POS'),
    'address', coalesce(v_settings->>'address', ''),
    'phone', coalesce(v_settings->>'phone', ''),
    'footer', coalesce(v_settings->>'receiptFooter', '')
  );

  v_order := jsonb_build_object(
    'id', v_order_id,
    'number', v_number,
    'createdAt', v_created_at,
    'items', v_items,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'discountAmount', v_discount_amount,
    'taxRate', v_tax_rate,
    'tax', v_tax,
    'total', v_total,
    'currency', v_currency,
    'note', v_note,
    'payment', v_payment,
    'staff', jsonb_build_object('id', v_staff_id, 'name', v_staff_name),
    'store', v_store_info,
    'refunded', false,
    'refundedAt', null
  );

  v_state := jsonb_set(v_state, '{orders}', v_orders || jsonb_build_array(v_order));
  v_state := jsonb_set(v_state, '{counters,nextOrder}', to_jsonb(v_number + 1));

  v_delta_ops := jsonb_build_array(jsonb_build_object(
      'op', 'set', 'path', jsonb_build_array('orders', v_order_id), 'value', v_order
    )) || jsonb_build_array(jsonb_build_object(
      'op', 'set', 'path', jsonb_build_array('counters', 'nextOrder'), 'value', to_jsonb(v_number + 1)
    )) || v_delta_ops;

  update public.stores
  set state = v_state,
      version = version + 1,
      updated_at = now(),
      updated_by = auth.uid()
  where id = v_store_id
  returning * into v_store;

  perform public.mn_log_event(
    v_store_id,
    v_store.version,
    p_op_id,
    'checkout',
    jsonb_build_object('ops', v_delta_ops)
  );

  v_result := jsonb_build_object('order', v_order, 'version', v_store.version);

  insert into public.store_ops (op_id, store_id, kind, version, result)
  values (p_op_id, v_store_id, 'checkout', v_store.version, v_result)
  on conflict (op_id) do nothing;

  v_payload_events := public.mn_events_payload(v_store_id, p_since_version);

  return v_result || jsonb_build_object(
    'soldOut', v_sold_out,
    'reset', (v_payload_events->>'reset')::boolean,
    'events', v_payload_events->'events'
  );
end;
$$;

-- ------------------------------------------------------------
-- Refund: restore stock and mark the order under one lock.
-- ------------------------------------------------------------
create or replace function public.refund_store(
  p_op_id uuid,
  p_since_version bigint,
  p_order_id text,
  p_refunded_by text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_id constant uuid := '00000000-0000-0000-0000-000000000001';
  v_store public.stores%rowtype;
  v_existing public.store_ops%rowtype;
  v_payload_events jsonb;
  v_state jsonb;
  v_orders jsonb;
  v_order jsonb;
  v_products jsonb;
  v_item jsonb;
  v_pid text;
  v_qty integer;
  v_stock integer;
  v_new_stock integer;
  v_at timestamptz := now();
  v_by text;
  v_delta_ops jsonb := '[]'::jsonb;
  v_result jsonb;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if p_op_id is null then raise exception 'Missing operation id'; end if;
  if p_order_id is null or p_order_id = '' then raise exception 'Missing order'; end if;

  select * into v_store
  from public.stores
  where id = v_store_id
  for update;

  if not found then raise exception 'Shared store is not set up'; end if;
  if not public.is_store_member(v_store_id) then
    raise exception 'Not a member of this store';
  end if;

  select * into v_existing
  from public.store_ops
  where op_id = p_op_id and store_id = v_store_id;

  if found then
    v_payload_events := public.mn_events_payload(v_store_id, p_since_version);
    return (v_existing.result - 'events' - 'reset') || jsonb_build_object(
      'version', coalesce(v_existing.version, v_store.version),
      'reset', (v_payload_events->>'reset')::boolean,
      'events', v_payload_events->'events'
    );
  end if;

  v_state := v_store.state;
  v_orders := coalesce(v_state->'orders', '[]'::jsonb);

  select value into v_order
  from jsonb_array_elements(v_orders) value
  where value->>'id' = p_order_id
  limit 1;

  if v_order is null then
    raise exception 'That receipt has not reached the shared store yet. Try again in a moment.';
  end if;

  v_by := left(coalesce(nullif(p_refunded_by, ''), 'Manager'), 80);

  if coalesce((v_order->>'refunded')::boolean, false) then
    v_result := jsonb_build_object('order', v_order, 'version', v_store.version);
    insert into public.store_ops (op_id, store_id, kind, version, result)
    values (p_op_id, v_store_id, 'refund', v_store.version, v_result)
    on conflict (op_id) do nothing;
    v_payload_events := public.mn_events_payload(v_store_id, p_since_version);
    return v_result || jsonb_build_object(
      'reset', (v_payload_events->>'reset')::boolean,
      'events', v_payload_events->'events',
      'alreadyRefunded', true
    );
  end if;

  v_products := coalesce(v_state->'products', '[]'::jsonb);

  for v_item in select value from jsonb_array_elements(coalesce(v_order->'items', '[]'::jsonb))
  loop
    v_pid := v_item->>'productId';
    v_qty := coalesce((v_item->>'qty')::integer, 0);

    if v_pid is not null and v_qty > 0 then
      select value into v_item
      from jsonb_array_elements(v_products) value
      where value->>'id' = v_pid
      limit 1;

      if v_item is not null
         and v_item->'stock' is not null
         and jsonb_typeof(v_item->'stock') <> 'null' then
        v_stock := coalesce((v_item->>'stock')::integer, 0);
        v_new_stock := v_stock + v_qty;
        v_products := (
          select jsonb_agg(
            case when value->>'id' = v_pid
                 then jsonb_set(value, '{stock}', to_jsonb(v_new_stock))
                 else value end
            order by ordinality
          )
          from jsonb_array_elements(v_products) with ordinality as t(value, ordinality)
        );
        v_delta_ops := v_delta_ops || jsonb_build_array(jsonb_build_object(
          'op', 'set', 'path', jsonb_build_array('products', v_pid, 'stock'), 'value', to_jsonb(v_new_stock)
        ));
      end if;
    end if;
  end loop;

  v_state := jsonb_set(v_state, '{products}', v_products);
  v_state := public.mn_patch_set(
    v_state,
    array['orders', p_order_id],
    v_order || jsonb_build_object(
      'refunded', true,
      'refundedAt', v_at,
      'refundedBy', v_by
    )
  );

  v_delta_ops := v_delta_ops || jsonb_build_array(
    jsonb_build_object('op', 'set', 'path', jsonb_build_array('orders', p_order_id, 'refunded'), 'value', 'true'::jsonb),
    jsonb_build_object('op', 'set', 'path', jsonb_build_array('orders', p_order_id, 'refundedAt'), 'value', to_jsonb(v_at)),
    jsonb_build_object('op', 'set', 'path', jsonb_build_array('orders', p_order_id, 'refundedBy'), 'value', to_jsonb(v_by))
  );

  update public.stores
  set state = v_state,
      version = version + 1,
      updated_at = now(),
      updated_by = auth.uid()
  where id = v_store_id
  returning * into v_store;

  perform public.mn_log_event(
    v_store_id,
    v_store.version,
    p_op_id,
    'refund',
    jsonb_build_object('ops', v_delta_ops)
  );

  select value into v_order
  from jsonb_array_elements(v_store.state->'orders') value
  where value->>'id' = p_order_id
  limit 1;

  v_result := jsonb_build_object('order', v_order, 'version', v_store.version);

  insert into public.store_ops (op_id, store_id, kind, version, result)
  values (p_op_id, v_store_id, 'refund', v_store.version, v_result)
  on conflict (op_id) do nothing;

  v_payload_events := public.mn_events_payload(v_store_id, p_since_version);

  return v_result || jsonb_build_object(
    'reset', (v_payload_events->>'reset')::boolean,
    'events', v_payload_events->'events'
  );
end;
$$;

-- ------------------------------------------------------------
-- Whole-state replacement (backup restore / clear sales).
-- ------------------------------------------------------------
create or replace function public.replace_store_state(
  p_op_id uuid,
  p_since_version bigint,
  p_new_state jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_id constant uuid := '00000000-0000-0000-0000-000000000001';
  v_store public.stores%rowtype;
  v_existing public.store_ops%rowtype;
  v_payload_events jsonb;
  v_delta jsonb;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if p_op_id is null then raise exception 'Missing operation id'; end if;
  if p_new_state is null or jsonb_typeof(p_new_state) <> 'object' then
    raise exception 'Invalid store data';
  end if;
  if pg_column_size(p_new_state) > 8 * 1024 * 1024 then
    raise exception 'Store data is too large';
  end if;

  select * into v_store
  from public.stores
  where id = v_store_id
  for update;

  if not found then raise exception 'Shared store is not set up'; end if;
  if not public.is_store_member(v_store_id) then
    raise exception 'Not a member of this store';
  end if;

  select * into v_existing
  from public.store_ops
  where op_id = p_op_id and store_id = v_store_id;

  if found then
    v_payload_events := public.mn_events_payload(v_store_id, p_since_version);
    return jsonb_build_object(
      'version', coalesce(v_existing.version, v_store.version),
      'reset', (v_payload_events->>'reset')::boolean,
      'events', v_payload_events->'events'
    );
  end if;

  v_delta := jsonb_build_object('ops', jsonb_build_array(
    jsonb_build_object('op', 'replace', 'path', '[]'::jsonb, 'value', p_new_state)
  ));

  update public.stores
  set state = p_new_state,
      version = version + 1,
      updated_at = now(),
      updated_by = auth.uid()
  where id = v_store_id
  returning * into v_store;

  perform public.mn_log_event(v_store_id, v_store.version, p_op_id, 'replace', v_delta);

  insert into public.store_ops (op_id, store_id, kind, version, result)
  values (p_op_id, v_store_id, 'replace', v_store.version, jsonb_build_object('version', v_store.version))
  on conflict (op_id) do nothing;

  v_payload_events := public.mn_events_payload(v_store_id, p_since_version);

  return jsonb_build_object(
    'version', v_store.version,
    'reset', (v_payload_events->>'reset')::boolean,
    'events', v_payload_events->'events'
  );
end;
$$;

-- ------------------------------------------------------------
-- Permissions
-- ------------------------------------------------------------
revoke all on function public.is_store_member(uuid) from public, anon;
revoke all on function public.mn_patch_set(jsonb, text[], jsonb) from public, anon;
revoke all on function public.mn_patch_del(jsonb, text[]) from public, anon;
revoke all on function public.mn_apply_patch(jsonb, jsonb) from public, anon;
revoke all on function public.mn_events_payload(uuid, bigint) from public, anon;
revoke all on function public.mn_log_event(uuid, bigint, uuid, text, jsonb) from public, anon;
revoke all on function public.bootstrap_store(jsonb) from public, anon;
revoke all on function public.get_store_state() from public, anon;
revoke all on function public.get_store_version() from public, anon;
revoke all on function public.get_store_events(bigint) from public, anon;
revoke all on function public.apply_store_patch(uuid, bigint, jsonb) from public, anon;
revoke all on function public.checkout_store(uuid, bigint, jsonb) from public, anon;
revoke all on function public.refund_store(uuid, bigint, text, text) from public, anon;
revoke all on function public.replace_store_state(uuid, bigint, jsonb) from public, anon;

grant execute on function public.bootstrap_store(jsonb) to authenticated;
grant execute on function public.get_store_state() to authenticated;
grant execute on function public.get_store_version() to authenticated;
grant execute on function public.get_store_events(bigint) to authenticated;
grant execute on function public.apply_store_patch(uuid, bigint, jsonb) to authenticated;
grant execute on function public.checkout_store(uuid, bigint, jsonb) to authenticated;
grant execute on function public.refund_store(uuid, bigint, text, text) to authenticated;
grant execute on function public.replace_store_state(uuid, bigint, jsonb) to authenticated;
