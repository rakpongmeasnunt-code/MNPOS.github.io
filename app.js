'use strict';

/* ============================================================
   MN POS — application
   ============================================================ */
const STORAGE_KEY = 'novapos.v1';
const CART_KEY = 'novapos.cart.v1';
const APP_VERSION = '1.5.2';

/* ---------- shared store (Supabase) ---------- */
// Connection details live in config.js so each store can use its own project.
const MN_CONFIG = (typeof window !== 'undefined' && window.MN_POS_CONFIG) || {};
const CLOUD_URL = String(MN_CONFIG.cloudUrl || 'https://bmorckdtjeqfiikkovpy.supabase.co').trim().replace(/\/+$/, '');
const CLOUD_KEY = String(MN_CONFIG.cloudKey || 'sb_publishable_gDR2pyDWZv2U-dGvG4OJ2Q_tjxz-ig6').trim();
// With placeholder values the app simply runs on this phone only.
const CLOUD_ENABLED = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(CLOUD_URL) && CLOUD_KEY.length >= 20;
const CLOUD_SESSION_KEY = 'novapos.cloud.session.v1';
const CLOUD_EMAIL_KEY = 'novapos.cloud.email.v1';
const CLOUD_SYNC_KEY = 'novapos.sync.v1';
const CLOUD_POLL_MS = 15000;
const CLOUD_TIMEOUT_MS = 20000;
const LOW_STOCK = 5;
const ATTENDANCE_GRACE = 5;
const ATTENDANCE_RATINGS = [
  { id: 'on-time', label: 'On time' },
  { id: 'late', label: 'Late' },
  { id: 'early', label: 'Left early' },
  { id: 'late-early', label: 'Late & left early' },
  { id: 'absent', label: 'Absent' }
];
const ATTENDANCE_HISTORY_PAGE = 20;
const CHECKLIST_PHASES = [
  { id: 'opening', label: 'Opening', hint: 'Set up the shop and start the day.' },
  { id: 'handover', label: 'Shift Handover', hint: 'Keep the next shift informed.' },
  { id: 'closing', label: 'Closing', hint: 'Wrap up, clean and count.' }
];
const HISTORY_PAGE = 14;
const PRODUCT_COLORS = ['#6366f1', '#0ea5e9', '#14b8a6', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#22c55e'];
const EMOJI_CHOICES = ['☕', '🍵', '🧋', '🥤', '🧊', '🥐', '🧁', '🍪', '🍩', '🍰', '🥯', '🥪', '🥗', '🍕', '🍔', '🍟', '🌮', '🍜', '🍿', '🍫', '🍎', '🍊', '🍋', '💧'];
const PRODUCT_PHOTO_TARGET_LENGTH = 80000;
const PRODUCT_PHOTO_MAX_LENGTH = 420000;
const PRODUCT_PHOTO_MAX_UPLOAD = 15 * 1024 * 1024;
const RECEIPT_PHOTO_TARGET_LENGTH = 120000;
const RECEIPT_PHOTO_MAX_LENGTH = 520000;
const RECEIPT_PHOTO_MAX_UPLOAD = 15 * 1024 * 1024;
const ATTENDANCE_TONES = [
  { id: 'positive', label: 'Praise' },
  { id: 'issue', label: 'Complaint' },
  { id: 'neutral', label: 'Note' }
];
const VIEW_META = {
  pos: { title: 'Point of Sale', subtitle: 'Build the order, then charge.' },
  orders: { title: 'Orders', subtitle: 'Review, reprint and refund sales.' },
  daily: { title: 'Daily Operations', subtitle: 'Cup counts and the everyday opening-to-closing routine.' },
  attendance: { title: 'Attendance', subtitle: 'Cashier clock-ins, checklist sign-off and manager notes.' },
  products: { title: 'Products', subtitle: 'Manage menu items, prices and stock.' },
  reports: { title: 'Reports', subtitle: 'See how your store is performing.' },
  staff: { title: 'Staff', subtitle: 'Team access and roles.' },
  settings: { title: 'Settings', subtitle: 'Store details, tax, receipts and backups.' }
};
const MANAGER_VIEWS = ['pos', 'orders', 'products', 'reports', 'staff', 'settings'];

const ICONS = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m20 6-11 11-5-5"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6M14 11v6"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/></svg>',
  refund: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
  cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>',
  card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>',
  aba: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v3M14 21h3M21 21h.01"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10l6-6V5a2 2 0 0 0-2-2Z"/><path d="M15 21v-6h6"/><path d="M7 8h8M7 12h5"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
  receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42Z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>',
  arrowLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>',
  backspace: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z"/><path d="m18 9-6 6"/><path d="m12 9 6 6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  package: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M18 12h.01"/></svg>',
  trend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>',
  cup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2M10 2v2M14 2v2"/></svg>',
  clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  userCheck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>'
};

/* ---------- tiny helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const uid = (prefix) => prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const hexToRgba = (hex, alpha) => {
  const h = String(hex || '#6366f1').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
};

/* ============================================================
   STORAGE — IndexedDB first (huge quota), localStorage fallback.
   Photos are base64 strings and quickly overflow localStorage's
   ~5 MB limit, which showed up as "storage full". IndexedDB lifts
   that to hundreds of MB.
   ============================================================ */
const IDB_NAME = 'mn-pos-store';
const IDB_STORE = 'kv';

function idbOpen() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('indexedDB blocked'));
  });
}
function idbTx(mode, fn) {
  return idbOpen().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, mode);
    const store = tx.objectStore(IDB_STORE);
    let request;
    try { request = fn(store); } catch (e) { reject(e); return; }
    // fn returns an IDBRequest (get / getAllKeys / put / delete). Resolve with
    // its result once the transaction commits — not with the request object.
    tx.oncomplete = () => resolve(request && typeof request === 'object' && 'result' in request ? request.result : request);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

const storage = (() => {
  const mem = new Map();
  const dirty = new Set();
  let readyPromise = null;
  let writeTimer = null;
  const hasIdb = (typeof indexedDB !== 'undefined');
  let idbWorking = hasIdb;
  const api = {
    available: true,
    lastError: null,

    ready() {
      if (!readyPromise) {
        readyPromise = (async () => {
          if (hasIdb) {
            try {
              const keys = await idbTx('readonly', (s) => s.getAllKeys());
              for (const k of keys) {
                const v = await idbTx('readonly', (s) => s.get(k));
                if (v != null) mem.set(k, v);
              }
            } catch (e) {
              idbWorking = false;
              api.available = false;
            }
          } else {
            idbWorking = false;
          }
          // One-time migration from the old localStorage storage. An earlier
          // build wrote to localStorage (its IndexedDB reads were broken), so
          // localStorage is authoritative here: import it over any IndexedDB
          // copy, then clear it so it never shadows newer IndexedDB data.
          if (idbWorking) {
            try {
              const migrateKeys = [];
              for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.indexOf('novapos.') === 0) migrateKeys.push(k);
              }
              for (const k of migrateKeys) {
                const v = localStorage.getItem(k);
                if (v != null) { mem.set(k, v); dirty.add(k); }
                localStorage.removeItem(k);
              }
            } catch (e) { /* ignore */ }
          }
          if (dirty.size) await flushNow();
        })();
      }
      return readyPromise;
    },

    get(key) {
      if (mem.has(key)) return mem.get(key);
      if (idbWorking) return null;
      try { return localStorage.getItem(key); } catch (e) { api.available = false; return null; }
    },

    set(key, value) {
      if (!idbWorking) {
        try { localStorage.setItem(key, value); api.lastError = null; return true; }
        catch (e) { if (!isQuotaError(e)) api.available = false; api.lastError = e; return false; }
      }
      mem.set(key, value);
      api.lastError = null;
      dirty.add(key);
      scheduleFlush();
      return true;
    },

    remove(key) {
      mem.delete(key);
      dirty.add(key);
      scheduleFlush();
      try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    },

    flush() { return flushNow(); },

    sessionGet(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } },
    sessionSet(key, value) { try { sessionStorage.setItem(key, value); } catch (e) { /* ignore */ } },
    sessionRemove(key) { try { sessionStorage.removeItem(key); } catch (e) { /* ignore */ } }
  };

  function flushNow() {
    if (!dirty.size) return Promise.resolve();
    const keys = [...dirty];
    dirty.clear();
    return Promise.all(keys.map((k) => {
      const v = mem.get(k);
      return idbTx('readwrite', (s) => (v === undefined ? s.delete(k) : s.put(v, k))).catch((e) => { api.lastError = e; });
    }));
  }
  function scheduleFlush() {
    if (writeTimer) clearTimeout(writeTimer);
    writeTimer = setTimeout(() => { writeTimer = null; flushNow(); }, 50);
  }
  window.addEventListener('pagehide', () => { if (dirty.size) flushNow(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty.size) flushNow(); });

  return api;
})();

/* ---------- global state ---------- */
let state = null;
let session = { staff: null, cart: [], discount: null, note: '', shiftStart: null };
let currentView = 'pos';
let posQuery = '';
let posCategory = 'all';
let ordersState = { range: 'today', search: '', payment: 'all' };
let ordersSelection = new Set();
let productsState = { search: '', category: 'all' };
let productPhotoDraft = '';
let productPhotoBusy = false;
let productPhotoJob = 0;
let staffPhotoDraft = '';
let staffPhotoBusy = false;
let staffPhotoJob = 0;
let receiptPhotoDraft = '';
let receiptPhotoBusy = false;
let receiptPhotoJob = 0;
let shopLogoDraft = '';
let shopLogoBusy = false;
let shopLogoJob = 0;
let appLogoDraft = '';
let appLogoBusy = false;
let appLogoJob = 0;
let expenseModalCtx = { date: null };
let reportRange = 'today';
let loginBuffer = '';
let loginBusy = false;
let paymentCtx = null;
let discountCtx = null;
let authCtx = null;
let pendingReceipt = null;
let lastDataWarning = false;
let dailyState = { editingOpening: false, showAllHistory: false, drafts: { openingSmall: null, openingLarge: null, openingHot: null, closingSmall: null, closingLarge: null, closingHot: null } };
let checklistCtx = { phase: 'opening' };
let attendanceState = { date: null, showAllHistory: false };

/* ---------- cloud / sync runtime ---------- */
let cloudSession = null;
let cloudHadLocalData = false;
let cloudBusy = false;
let syncStarted = false;
let syncVersion = 0;
let syncBaseState = null;
let pendingPatchOps = [];
let pendingQueue = [];
let syncBusy = false;
let syncTimer = null;
let syncPollTimer = null;
let syncStatus = 'offline';
let syncLastError = '';
let syncLastAt = 0;
let syncRetryDelay = 2000;
let suppressDiffDepth = 0;
let bootstrapCtx = null;

/* ============================================================
   DEFAULT / DEMO DATA
   ============================================================ */
function defaultSettings() {
  return {
    storeName: 'MN Cafe',
    address: '123 High Street\nSpringfield',
    phone: '(555) 010-2030',
    currency: '$',
    rielRate: 0,
    rielSymbol: '៛',
    printerWidth: 32,
    receiptLayout: 'standard',
    receiptShowLogo: true,
    taxRate: 8.5,
    receiptFooter: 'Thank you for visiting!\nSee you again soon.',
    showDemoHints: true,
    theme: 'light'
  };
}

/* ---------- daily operations helpers ---------- */
function defaultChecklist() {
  return [
    { id: 'chk_open_lights', phase: 'opening', text: 'Unlock the front door and turn on the lights' },
    { id: 'chk_open_machine', phase: 'opening', text: 'Start the espresso machine and check the grinder' },
    { id: 'chk_open_display', phase: 'opening', text: 'Check the pastry display and note what to restock' },
    { id: 'chk_open_counter', phase: 'opening', text: 'Wipe down the counter and seating area' },
    { id: 'chk_hand_cash', phase: 'handover', text: 'Count the cash drawer and confirm the float' },
    { id: 'chk_hand_stock', phase: 'handover', text: 'Restock cups, lids, syrups and milk' },
    { id: 'chk_hand_orders', phase: 'handover', text: 'Brief the next shift on pending orders and notes' },
    { id: 'chk_close_machine', phase: 'closing', text: 'Backflush the espresso machine and clean the steam wands' },
    { id: 'chk_close_bins', phase: 'closing', text: 'Empty the bins and wipe the counters' },
    { id: 'chk_close_equipment', phase: 'closing', text: 'Turn off equipment and check the lights' }
  ];
}

function dateKey(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const date = d instanceof Date ? d : new Date(d);
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}
function todayKey() { return dateKey(new Date()); }
function parseDateKey(key) {
  const parts = String(key || '').split('-').map(Number);
  return new Date(parts[0] || 1970, (parts[1] || 1) - 1, parts[2] || 1);
}
function formatDateKey(key, opts) {
  const d = parseDateKey(key);
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  if (d.getFullYear() !== new Date().getFullYear()) options.year = 'numeric';
  return d.toLocaleDateString(undefined, Object.assign(options, opts || {}));
}
function localDateOffset(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d;
}
function isoAtOffset(daysAgo, h, m) {
  const d = localDateOffset(daysAgo);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

function cupMath(cups) {
  const openingSmall = Math.max(0, Math.floor(Number(cups && cups.openingSmall) || 0));
  const openingLarge = Math.max(0, Math.floor(Number(cups && cups.openingLarge) || 0));
  const openingHot = Math.max(0, Math.floor(Number(cups && cups.openingHot) || 0));
  const opening = openingSmall + openingLarge + openingHot;
  const closed = Boolean(cups)
    && cups.closingSmall !== null && cups.closingSmall !== undefined
    && cups.closingLarge !== null && cups.closingLarge !== undefined
    && cups.closingHot !== null && cups.closingHot !== undefined;
  const closingSmall = closed ? Math.max(0, Math.floor(Number(cups.closingSmall) || 0)) : null;
  const closingLarge = closed ? Math.max(0, Math.floor(Number(cups.closingLarge) || 0)) : null;
  const closingHot = closed ? Math.max(0, Math.floor(Number(cups.closingHot) || 0)) : null;
  const closing = closed ? closingSmall + closingLarge + closingHot : null;
  const usedSmall = closed ? openingSmall - closingSmall : null;
  const usedLarge = closed ? openingLarge - closingLarge : null;
  const usedHot = closed ? openingHot - closingHot : null;
  const used = closed ? usedSmall + usedLarge + usedHot : null;
  return { openingSmall, openingLarge, openingHot, opening, closed, closingSmall, closingLarge, closingHot, closing, usedSmall, usedLarge, usedHot, used };
}

function addCupLog(cups, text, by, at) {
  if (!cups || typeof cups !== 'object') return;
  if (!Array.isArray(cups.log)) cups.log = [];
  cups.log.push({
    at: at || new Date().toISOString(),
    by: by ? { id: String(by.id || ''), name: String(by.name || 'Staff') } : null,
    text: String(text || '').slice(0, 220)
  });
  if (cups.log.length > 60) cups.log = cups.log.slice(-60);
}

function parseWholeNumber(value) {
  if (value === null || value === undefined) return null;
  const str = String(value).trim();
  if (!str || !/^\d+$/.test(str)) return null;
  const n = Number(str);
  return Number.isSafeInteger(n) ? n : null;
}

function ensureDailyDay(key) {
  if (!state.daily || typeof state.daily !== 'object') state.daily = { checklist: defaultChecklist(), days: {} };
  if (!state.daily.days || typeof state.daily.days !== 'object') state.daily.days = {};
  let day = state.daily.days[key];
  if (!day || typeof day !== 'object') {
    day = { date: key, cups: null, tasks: {} };
    state.daily.days[key] = day;
  }
  if (!day.tasks || typeof day.tasks !== 'object') day.tasks = {};
  return day;
}

function seedState() {
  const settings = defaultSettings();
  const categories = [
    { id: 'cat_coffee', name: 'Coffee' },
    { id: 'cat_tea', name: 'Tea' },
    { id: 'cat_cold', name: 'Cold Drinks' },
    { id: 'cat_bakery', name: 'Bakery' },
    { id: 'cat_food', name: 'Food' },
    { id: 'cat_snacks', name: 'Snacks' }
  ];
  const staff = [
    { id: 'stf_maya', name: 'Maya Chen', role: 'head', pin: '3333', color: '#0ea5a5', active: true },
    { id: 'stf_alex', name: 'Alex Morgan', role: 'manager', pin: '1234', color: '#6366f1', active: true },
    { id: 'stf_sam', name: 'Sam Rivera', role: 'cashier', pin: '1111', color: '#0f9d6e', active: true, shiftStart: '08:00', shiftEnd: '16:00' },
    { id: 'stf_jordan', name: 'Jordan Lee', role: 'cashier', pin: '2222', color: '#d97706', active: true, shiftStart: '12:00', shiftEnd: '20:00' }
  ];
  const P = (id, name, categoryId, price, stock, sku, emoji, color) => ({ id, name, categoryId, price: round2(price), stock, sku, emoji, color });
  const products = [
    P('prd_espresso', 'Espresso', 'cat_coffee', 2.50, null, 'COF-01', '☕', '#b45309'),
    P('prd_americano', 'Americano', 'cat_coffee', 3.00, null, 'COF-02', '☕', '#92400e'),
    P('prd_latte', 'Latte', 'cat_coffee', 4.20, null, 'COF-03', '🥛', '#d97706'),
    P('prd_cappuccino', 'Cappuccino', 'cat_coffee', 4.00, null, 'COF-04', '☕', '#a16207'),
    P('prd_mocha', 'Mocha', 'cat_coffee', 4.75, null, 'COF-05', '🍫', '#78350f'),
    P('prd_icedcoffee', 'Iced Coffee', 'cat_coffee', 4.50, null, 'COF-06', '🧊', '#0e7490'),
    P('prd_greentea', 'Green Tea', 'cat_tea', 3.00, null, 'TEA-01', '🍵', '#16a34a'),
    P('prd_chai', 'Chai Latte', 'cat_tea', 4.25, null, 'TEA-02', '🫖', '#c2410c'),
    P('prd_lemontea', 'Iced Lemon Tea', 'cat_tea', 3.75, 40, 'TEA-03', '🍋', '#ca8a04'),
    P('prd_matcha', 'Matcha Latte', 'cat_tea', 5.00, null, 'TEA-04', '🍵', '#4d7c0f'),
    P('prd_cola', 'Cola', 'cat_cold', 2.50, 60, 'CLD-01', '🥤', '#dc2626'),
    P('prd_sparkling', 'Sparkling Water', 'cat_cold', 2.00, 48, 'CLD-02', '💧', '#0891b2'),
    P('prd_orangejuice', 'Orange Juice', 'cat_cold', 3.50, 30, 'CLD-03', '🍊', '#f59e0b'),
    P('prd_croissant', 'Butter Croissant', 'cat_bakery', 3.25, 18, 'BAK-01', '🥐', '#d97706'),
    P('prd_muffin', 'Chocolate Muffin', 'cat_bakery', 3.50, 12, 'BAK-02', '🧁', '#7c3aed'),
    P('prd_cinnamon', 'Cinnamon Roll', 'cat_bakery', 3.75, 10, 'BAK-03', '🥮', '#b45309'),
    P('prd_bagel', 'Plain Bagel', 'cat_bakery', 2.75, 20, 'BAK-04', '🥯', '#a16207'),
    P('prd_club', 'Club Sandwich', 'cat_food', 7.50, 15, 'FOD-01', '🥪', '#0f9d6e'),
    P('prd_caesar', 'Caesar Salad', 'cat_food', 8.00, 10, 'FOD-02', '🥗', '#22c55e'),
    P('prd_pizza', 'Margherita Pizza', 'cat_food', 9.50, 8, 'FOD-03', '🍕', '#ef4444'),
    P('prd_burger', 'Beef Burger', 'cat_food', 10.00, 9, 'FOD-04', '🍔', '#b45309'),
    P('prd_chips', 'Potato Chips', 'cat_snacks', 2.00, 35, 'SNK-01', '🍟', '#eab308'),
    P('prd_chocolate', 'Chocolate Bar', 'cat_snacks', 2.25, 50, 'SNK-02', '🍫', '#78350f'),
    P('prd_cookies', 'Cookies', 'cat_snacks', 2.50, 25, 'SNK-03', '🍪', '#d97706'),
    P('prd_popcorn', 'Popcorn', 'cat_snacks', 3.00, 22, 'SNK-04', '🍿', '#ca8a04')
  ];
  const staffById = {};
  staff.forEach((s) => { staffById[s.id] = s; });
  const productById = {};
  products.forEach((p) => { productById[p.id] = p; });
  const specs = [
    { mins: 45, staffId: 'stf_sam', method: 'card', items: [['prd_latte', 1], ['prd_croissant', 1]] },
    { mins: 130, staffId: 'stf_jordan', method: 'cash', items: [['prd_club', 1], ['prd_cola', 1]] },
    { mins: 215, staffId: 'stf_alex', method: 'card', items: [['prd_cappuccino', 2], ['prd_muffin', 1]] },
    { mins: 1540, staffId: 'stf_sam', method: 'cash', items: [['prd_pizza', 1], ['prd_sparkling', 2]] },
    { mins: 1685, staffId: 'stf_jordan', method: 'card', items: [['prd_americano', 1], ['prd_bagel', 1]] },
    { mins: 3010, staffId: 'stf_alex', method: 'card', items: [['prd_mocha', 1], ['prd_cookies', 1]] },
    { mins: 4475, staffId: 'stf_sam', method: 'cash', items: [['prd_chai', 2], ['prd_cinnamon', 2]] },
    { mins: 5870, staffId: 'stf_jordan', method: 'card', items: [['prd_burger', 1], ['prd_chips', 1], ['prd_cola', 1]] },
    { mins: 7310, staffId: 'stf_alex', method: 'cash', items: [['prd_latte', 1], ['prd_lemontea', 1]] },
    { mins: 8740, staffId: 'stf_sam', method: 'card', items: [['prd_caesar', 1], ['prd_orangejuice', 1]] },
    { mins: 8960, staffId: 'stf_jordan', method: 'cash', items: [['prd_espresso', 2], ['prd_croissant', 2]] }
  ];
  const now = Date.now();
  const orders = specs.map((spec) => {
    const createdAt = new Date(now - spec.mins * 60000).toISOString();
    const items = spec.items.map(([pid, qty]) => {
      const p = productById[pid];
      return { productId: p.id, name: p.name, emoji: p.emoji, price: p.price, qty, color: p.color };
    });
    const subtotal = round2(items.reduce((sum, i) => sum + i.price * i.qty, 0));
    const tax = round2(subtotal * settings.taxRate / 100);
    const total = round2(subtotal + tax);
    const tendered = spec.method === 'cash' ? Math.ceil(total / 5) * 5 : undefined;
    const staffMember = staffById[spec.staffId];
    return {
      id: 'ord_seed_' + spec.mins,
      number: 0,
      createdAt,
      items,
      subtotal,
      discount: null,
      discountAmount: 0,
      taxRate: settings.taxRate,
      tax,
      total,
      currency: settings.currency,
      payment: spec.method === 'cash'
        ? { method: 'cash', tendered, change: round2(tendered - total) }
        : { method: 'card' },
      staff: { id: staffMember.id, name: staffMember.name },
      store: { name: settings.storeName, address: settings.address, phone: settings.phone, footer: settings.receiptFooter },
      refunded: false,
      refundedAt: null
    };
  }).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  orders.forEach((o, i) => { o.number = 1001 + i; });

  const daily = { checklist: defaultChecklist(), days: {} };
  const person = (s) => ({ id: s.id, name: s.name });
  const sampleDays = [
    { offset: 2, openingSmall: 100, openingLarge: 40, openingHot: 10, closingSmall: 52, closingLarge: 20, closingHot: 5, opener: staffById.stf_sam, closer: staffById.stf_jordan },
    { offset: 1, openingSmall: 120, openingLarge: 60, openingHot: 12, closingSmall: 66, closingLarge: 30, closingHot: 6, opener: staffById.stf_sam, closer: staffById.stf_jordan }
  ];
  sampleDays.forEach((sample) => {
    const key = dateKey(localDateOffset(sample.offset));
    const openAt = isoAtOffset(sample.offset, 7, 5);
    const closeAt = isoAtOffset(sample.offset, 21, 10);
    const cups = {
      openingSmall: sample.openingSmall,
      openingLarge: sample.openingLarge,
      openingHot: sample.openingHot,
      closingSmall: sample.closingSmall,
      closingLarge: sample.closingLarge,
      closingHot: sample.closingHot,
      openingBy: person(sample.opener),
      openingAt: openAt,
      closingBy: person(sample.closer),
      closingAt: closeAt,
      editedBy: null,
      editedAt: null,
      log: []
    };
    const sampleMath = cupMath(cups);
    addCupLog(cups, 'Recorded opening count: ' + sample.openingSmall + ' small + ' + sample.openingLarge + ' large + ' + sample.openingHot + ' hot = ' + sampleMath.opening + ' cups', sample.opener, openAt);
    addCupLog(cups, 'Recorded closing count: ' + sample.closingSmall + ' small + ' + sample.closingLarge + ' large + ' + sample.closingHot + ' hot — ' + sampleMath.used + ' cups used', sample.closer, closeAt);
    const tasks = {};
    daily.checklist.forEach((task, index) => {
      if (task.phase === 'opening') tasks[task.id] = { at: isoAtOffset(sample.offset, 7, 15 + index), by: person(sample.opener) };
      else if (task.phase === 'handover') tasks[task.id] = { at: isoAtOffset(sample.offset, 14, 5 + index), by: person(sample.opener) };
      else tasks[task.id] = { at: isoAtOffset(sample.offset, 21, Math.max(0, 2 + index - 8)), by: person(sample.closer) };
    });
    daily.days[key] = { date: key, cups, tasks };
  });

  const attendance = { days: {} };
  const seedAttendance = (offset, member, inH, inM, outH, outM, rating, attendanceConfirmed, checklistConfirmed, noteText, tone) => {
    const key = dateKey(localDateOffset(offset));
    if (!attendance.days[key]) attendance.days[key] = {};
    const confirmedAt = isoAtOffset(offset, 22, 5);
    attendance.days[key][member.id] = {
      clockIn: isoAtOffset(offset, inH, inM),
      clockOut: isoAtOffset(offset, outH, outM),
      rating,
      attendanceConfirmed,
      checklistConfirmed,
      confirmedBy: attendanceConfirmed || checklistConfirmed ? person(staffById.stf_maya) : null,
      confirmedAt: attendanceConfirmed || checklistConfirmed ? confirmedAt : null,
      notes: noteText ? [{ id: uid('note'), text: noteText, tone, by: person(staffById.stf_maya), at: confirmedAt }] : []
    };
  };
  seedAttendance(2, staffById.stf_sam, 7, 56, 16, 3, 'on-time', true, true, 'Opened right on time and every opening task was ticked before 8am.', 'positive');
  seedAttendance(2, staffById.stf_jordan, 12, 17, 20, 5, 'late', true, false, 'Clocked in 17 minutes late, so the handover cashier had to stay back.', 'issue');
  seedAttendance(1, staffById.stf_sam, 7, 59, 16, 2, 'on-time', true, true, 'Smooth handover and the till was counted correctly.', 'positive');
  seedAttendance(1, staffById.stf_jordan, 12, 1, 19, 32, 'early', true, true, 'Left 28 minutes before the end of shift — finish closing tasks first.', 'issue');

  return {
    app: 'mn-pos',
    version: 1,
    createdAt: new Date().toISOString(),
    settings,
    staff,
    categories,
    products,
    orders,
    daily,
    attendance,
    expenses: [],
    heldOrders: [],
    counters: { nextOrder: 1001 + orders.length }
  };
}

function cleanProductPhoto(value) {
  if (typeof value !== 'string') return '';
  const photo = value.trim();
  if (!photo || photo.length > PRODUCT_PHOTO_MAX_LENGTH) return '';
  const match = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(photo);
  if (!match || match[2].length % 4 !== 0) return '';
  return photo;
}

const CUP_TYPES = ['small', 'large', 'hot'];
function cupTypeLabel(type) {
  if (type === 'small') return 'Small';
  if (type === 'large') return 'Large';
  if (type === 'hot') return 'Hot';
  return '';
}

function normalizeProduct(product) {
  if (!product || typeof product !== 'object') return product;
  const normalized = { ...product };
  const variants = [];
  if (Array.isArray(product.variants) && product.variants.length >= 1) {
    const used = new Set();
    for (const [index, raw] of product.variants.slice(0, 2).entries()) {
      if (!raw || typeof raw !== 'object') continue;
      const label = String(raw.label || raw.name || '').trim().slice(0, 20);
      const value = Number(raw.price);
      if (!label || !Number.isFinite(value) || value < 0) continue;
      let id = String(raw.id || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
      if (!id) id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'size-' + (index + 1);
      while (used.has(id)) id += '-' + (index + 1);
      used.add(id);
      variants.push({ id, label, price: round2(value) });
    }
  }

  // Cup type: "both" (Small & Large), or a single cup: small / large / hot.
  let cupType = CUP_TYPES.includes(String(product.cupType)) ? String(product.cupType) : '';
  if (!cupType && variants.length === 1 && CUP_TYPES.includes(variants[0].id)) cupType = variants[0].id;
  if (!cupType) cupType = variants.length === 2 ? 'both' : '';

  if (cupType === 'both' && variants.length === 2) {
    normalized.cupType = 'both';
    normalized.variants = variants;
    normalized.price = Math.min(variants[0].price, variants[1].price);
  } else if (cupType && variants.length >= 1) {
    const match = variants.find((v) => v.id === cupType) || variants[0];
    normalized.cupType = cupType;
    normalized.variants = [{ id: cupType, label: cupTypeLabel(cupType), price: match.price }];
    normalized.price = match.price;
  } else {
    delete normalized.variants;
    delete normalized.cupType;
    normalized.price = round2(Math.max(0, Number(normalized.price) || 0));
  }
  const photo = cleanProductPhoto(product.photo);
  if (photo) normalized.photo = photo;
  else delete normalized.photo;
  return normalized;
}

function dailyCleanPerson(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 60);
  if (!name) return null;
  return { id: String(raw.id || ''), name };
}
function dailyCleanIso(raw) {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
function normalizeChecklistItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const text = String(raw.text || '').trim().slice(0, 90);
  if (!text) return null;
  const phase = CHECKLIST_PHASES.some((p) => p.id === raw.phase) ? raw.phase : 'opening';
  const id = String(raw.id || '').trim().slice(0, 60) || uid('chk');
  return { id, phase, text };
}
function normalizeCups(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const openingSmall = parseWholeNumber(raw.openingSmall);
  const openingLarge = parseWholeNumber(raw.openingLarge);
  if (openingSmall === null || openingLarge === null) return null;
  // Older records predate the hot-cup counter: treat it as zero.
  const openingHotRaw = parseWholeNumber(raw.openingHot);
  const openingHot = openingHotRaw === null ? 0 : openingHotRaw;
  const closingSmall = parseWholeNumber(raw.closingSmall);
  const closingLarge = parseWholeNumber(raw.closingLarge);
  const closed = closingSmall !== null && closingLarge !== null;
  const closingHotRaw = parseWholeNumber(raw.closingHot);
  const closingHot = closed ? (closingHotRaw === null ? 0 : closingHotRaw) : null;
  const log = Array.isArray(raw.log) ? raw.log.map((entry) => {
    if (!entry || typeof entry !== 'object') return null;
    const text = String(entry.text || '').trim().slice(0, 220);
    if (!text) return null;
    return { at: dailyCleanIso(entry.at), by: dailyCleanPerson(entry.by), text };
  }).filter(Boolean).slice(-60) : [];
  return {
    openingSmall,
    openingLarge,
    openingHot,
    closingSmall: closed ? closingSmall : null,
    closingLarge: closed ? closingLarge : null,
    closingHot,
    openingBy: dailyCleanPerson(raw.openingBy),
    openingAt: dailyCleanIso(raw.openingAt),
    closingBy: closed ? dailyCleanPerson(raw.closingBy) : null,
    closingAt: closed ? dailyCleanIso(raw.closingAt) : null,
    editedBy: dailyCleanPerson(raw.editedBy),
    editedAt: dailyCleanIso(raw.editedAt),
    log
  };
}
function normalizeDaily(raw) {
  let checklist;
  if (raw && Array.isArray(raw.checklist)) {
    checklist = raw.checklist.map(normalizeChecklistItem).filter(Boolean);
  } else {
    checklist = defaultChecklist();
  }
  const usedIds = new Set();
  checklist.forEach((item) => {
    while (usedIds.has(item.id)) item.id = uid('chk');
    usedIds.add(item.id);
  });
  const days = {};
  const rawDays = raw && raw.days && typeof raw.days === 'object' ? raw.days : {};
  Object.keys(rawDays).forEach((key) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
    const day = rawDays[key];
    if (!day || typeof day !== 'object') return;
    const cups = normalizeCups(day.cups);
    const tasks = {};
    if (day.tasks && typeof day.tasks === 'object') {
      Object.keys(day.tasks).forEach((taskId) => {
        const entry = day.tasks[taskId];
        if (!entry || typeof entry !== 'object') return;
        tasks[String(taskId)] = { at: dailyCleanIso(entry.at), by: dailyCleanPerson(entry.by) };
      });
    }
    if (cups || Object.keys(tasks).length) days[key] = { date: key, cups, tasks };
  });
  return { checklist, days };
}

function cleanTimeHHMM(value) {
  const str = String(value || '').trim();
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(str) ? str : '';
}
function normalizeStaffMember(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim().slice(0, 60) || uid('stf');
  const name = String(raw.name || '').trim().slice(0, 50) || 'Staff member';
  const role = raw.role === 'head' || raw.role === 'manager' ? raw.role : 'cashier';
  const pinRaw = String(raw.pin || '').trim();
  const pin = /^\d{4}$/.test(pinRaw) ? pinRaw : '0000';
  const color = /^#[0-9a-fA-F]{6}$/.test(String(raw.color || '')) ? String(raw.color) : PRODUCT_COLORS[0];
  const member = { ...raw, id, name, role, pin, color, active: raw.active !== false };
  const shiftStart = cleanTimeHHMM(raw.shiftStart);
  const shiftEnd = cleanTimeHHMM(raw.shiftEnd);
  if (shiftStart) member.shiftStart = shiftStart; else delete member.shiftStart;
  if (shiftEnd) member.shiftEnd = shiftEnd; else delete member.shiftEnd;
  const photo = cleanProductPhoto(raw.photo);
  if (photo) member.photo = photo; else delete member.photo;
  return member;
}
function normalizeExpense(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim().slice(0, 60) || uid('exp');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.date || '')) ? String(raw.date) : todayKey();
  const note = String(raw.note || '').trim().slice(0, 200);
  const amount = Number(raw.amount);
  const receipt = cleanProductPhoto(raw.receipt);
  if (!note && !Number.isFinite(amount) && !receipt) return null;
  const by = (raw.by && raw.by.name) ? { id: String(raw.by.id || '').slice(0, 60), name: String(raw.by.name).slice(0, 50) } : null;
  return {
    id,
    date,
    createdAt: dailyCleanIso(raw.createdAt) || new Date().toISOString(),
    amount: Number.isFinite(amount) && amount >= 0 ? round2(amount) : null,
    note,
    receipt: receipt || '',
    by,
    method: raw.method === 'aba' ? 'aba' : 'cash',
    kind: raw.kind === 'salary' ? 'salary' : '',
    month: /^\d{4}-\d{2}$/.test(String(raw.month || '')) ? String(raw.month) : ''
  };
}
function normalizeExpenses(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeExpense).filter(Boolean);
}
function normalizeHeldOrder(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const items = Array.isArray(raw.items) ? raw.items.map((i) => {
    if (!i || typeof i !== 'object') return null;
    const productId = String(i.productId || '').slice(0, 60);
    if (!productId) return null;
    return {
      productId,
      variantId: i.variantId ? String(i.variantId).slice(0, 30) : null,
      qty: Math.max(1, Math.min(99, Math.floor(Number(i.qty) || 1)))
    };
  }).filter(Boolean).slice(0, 200) : [];
  if (!items.length) return null;
  const discount = raw.discount && typeof raw.discount === 'object' && Number(raw.discount.value) > 0
    ? { type: raw.discount.type === 'percent' ? 'percent' : 'amount', value: round2(Number(raw.discount.value)) }
    : null;
  return {
    id: String(raw.id || '').trim().slice(0, 60) || uid('hold'),
    createdAt: dailyCleanIso(raw.createdAt) || new Date().toISOString(),
    note: String(raw.note || '').trim().slice(0, 200),
    items,
    discount,
    staff: raw.staff && raw.staff.name ? { id: String(raw.staff.id || '').slice(0, 60), name: String(raw.staff.name).slice(0, 50) } : null
  };
}
function normalizeHeldOrders(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeHeldOrder).filter(Boolean).slice(-50);
}
function normalizePayroll(raw) {
  const data = raw && typeof raw === 'object' ? raw : {};
  // Money fields keep up to 5 decimals (e.g. 5.11111).
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n * 1e5) / 1e5, 9999999) : 0;
  };
  return {
    dailySalary: num(data.dailySalary),
    dayOffRate: num(data.dayOffRate),
    // Days off can be negative: a negative value is deducted from the salary.
    daysOff: Math.min(31, Math.max(-31, Math.floor(Number(data.daysOff) || 0))),
    otRate: num(data.otRate),
    otDays: Math.min(31, Math.max(0, Math.floor(Number(data.otDays) || 0))),
    attRate: num(data.attRate),
    attDays: Math.min(31, Math.max(0, Math.floor(Number(data.attDays) || 0)))
  };
}
function normalizeAttendanceNote(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const text = String(raw.text || '').trim().slice(0, 240);
  if (!text) return null;
  const tone = ATTENDANCE_TONES.some((t) => t.id === raw.tone) ? raw.tone : 'neutral';
  return {
    id: String(raw.id || '').trim().slice(0, 60) || uid('note'),
    text,
    tone,
    by: dailyCleanPerson(raw.by),
    at: dailyCleanIso(raw.at)
  };
}
function normalizeAttendanceEdit(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const field = raw.field === 'clockOut' ? 'clockOut' : 'clockIn';
  const from = raw.from ? (cleanTimeHHMM(raw.from) || null) : null;
  const to = raw.to ? (cleanTimeHHMM(raw.to) || null) : null;
  if (!from && !to) return null;
  return {
    id: String(raw.id || '').trim().slice(0, 60) || uid('attedit'),
    field,
    from,
    to,
    by: dailyCleanPerson(raw.by),
    at: dailyCleanIso(raw.at)
  };
}
function normalizeAttendanceEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rating = ATTENDANCE_RATINGS.some((r) => r.id === raw.rating) ? raw.rating : null;
  const notes = Array.isArray(raw.notes) ? raw.notes.map(normalizeAttendanceNote).filter(Boolean).slice(-30) : [];
  const attendanceConfirmed = raw.attendanceConfirmed === true;
  const checklistConfirmed = raw.checklistConfirmed === true;
  const confirmedBy = dailyCleanPerson(raw.confirmedBy);
  const confirmedAt = dailyCleanIso(raw.confirmedAt);
  const edits = Array.isArray(raw.edits) ? raw.edits.map(normalizeAttendanceEdit).filter(Boolean).slice(-50) : [];
  return {
    clockIn: dailyCleanIso(raw.clockIn),
    clockOut: dailyCleanIso(raw.clockOut),
    rating,
    attendanceConfirmed,
    checklistConfirmed,
    confirmedBy: attendanceConfirmed || checklistConfirmed ? confirmedBy : null,
    confirmedAt: attendanceConfirmed || checklistConfirmed ? confirmedAt : null,
    notes,
    edits
  };
}
function normalizeAttendance(raw) {
  const days = {};
  const rawDays = raw && raw.days && typeof raw.days === 'object' ? raw.days : {};
  Object.keys(rawDays).forEach((key) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
    const day = rawDays[key];
    if (!day || typeof day !== 'object') return;
    const entries = {};
    Object.keys(day).forEach((staffId) => {
      const entry = normalizeAttendanceEntry(day[staffId]);
      if (!entry) return;
      if (entry.clockIn || entry.clockOut || entry.rating || entry.attendanceConfirmed || entry.checklistConfirmed || entry.notes.length) {
        entries[String(staffId).slice(0, 60)] = entry;
      }
    });
    if (Object.keys(entries).length) days[key] = entries;
  });
  return { days };
}

function normalizeState(raw) {
  const fallback = seedState();
  if (!raw || typeof raw !== 'object') return fallback;
  const data = {
    ...fallback,
    ...raw,
    settings: { ...fallback.settings, ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) },
    counters: { ...fallback.counters, ...(raw.counters && typeof raw.counters === 'object' ? raw.counters : {}) }
  };
  data.staff = Array.isArray(raw.staff) ? raw.staff.map(normalizeStaffMember).filter(Boolean) : fallback.staff;
  data.categories = Array.isArray(raw.categories) ? raw.categories : fallback.categories;
  data.products = Array.isArray(raw.products) ? raw.products.map(normalizeProduct) : fallback.products;
  data.orders = Array.isArray(raw.orders) ? raw.orders : fallback.orders;
  data.daily = normalizeDaily(raw.daily);
  data.attendance = normalizeAttendance(raw.attendance);
  data.expenses = normalizeExpenses(raw.expenses);
  data.heldOrders = normalizeHeldOrders(raw.heldOrders);
  data.payroll = normalizePayroll(raw.payroll);
  const maxNo = data.orders.reduce((max, o) => Math.max(max, Number(o.number) || 0), 0);
  data.counters.nextOrder = Math.max(Number(data.counters.nextOrder) || 1001, maxNo + 1);
  data.settings.taxRate = clamp(Number(data.settings.taxRate) || 0, 0, 100);
  data.settings.currency = String(data.settings.currency || '$').trim().replace(/[<>&"']/g, '').slice(0, 4) || '$';
  data.settings.rielRate = clamp(Number(data.settings.rielRate) || 0, 0, 999999);
  data.settings.rielSymbol = String(data.settings.rielSymbol || '៛').trim().replace(/[<>&"']/g, '').slice(0, 4) || '៛';
  data.settings.printerWidth = Number(data.settings.printerWidth) === 48 ? 48 : 32;
  data.settings.receiptLayout = ['compact', 'detailed'].includes(data.settings.receiptLayout) ? data.settings.receiptLayout : 'standard';
  data.settings.receiptShowLogo = data.settings.receiptShowLogo === undefined || data.settings.receiptShowLogo === null
    ? true
    : Boolean(data.settings.receiptShowLogo);
  const logo = cleanProductPhoto(data.settings.logo);
  if (logo) data.settings.logo = logo; else delete data.settings.logo;
  const appLogo = cleanProductPhoto(data.settings.appLogo);
  if (appLogo) data.settings.appLogo = appLogo; else delete data.settings.appLogo;
  data.settings.theme = data.settings.theme === 'dark' ? 'dark' : 'light';
  if (data.settings.storeName === 'Nova Cafe') data.settings.storeName = 'MN Cafe';
  return data;
}

function loadState() {
  const raw = storage.get(STORAGE_KEY);
  if (!raw) return seedState();
  try {
    return normalizeState(JSON.parse(raw));
  } catch (err) {
    console.error('MN POS: could not read saved data', err);
    lastDataWarning = true;
    return seedState();
  }
}

function persistState(target) {
  const doc = target || state;
  if (!doc) return false;
  const ok = storage.set(STORAGE_KEY, JSON.stringify(doc));
  if (target) return ok;

  // Queue the cloud change even if local persistence failed (for example a
  // full browser quota) — the shared store should still receive the update.
  if (syncStarted && cloudSession) {
    if (suppressDiffDepth === 0 && syncBaseState) {
      try {
        const ops = [];
        diffState(syncBaseState, doc, [], ops);
        if (ops.length) {
          mergePendingOps(ops);
          saveSyncState();
          scheduleSync(450);
        }
      } catch (err) {
        console.error('MN POS: could not queue cloud changes', err);
      }
    }
    syncBaseState = jsonClone(doc);
  }
  return ok;
}

function isQuotaError(err) {
  if (!err) return false;
  return err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err.code === 22 || err.code === 1014;
}

/* ============================================================
   SHARED STORE — cloud auth, sync and offline queue
   ============================================================ */
class CloudError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'CloudError';
    this.status = status;
    this.code = code;
  }
}

function jsonClone(value) {
  try { return JSON.parse(JSON.stringify(value)); } catch (e) { return value; }
}
function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
function isIdArray(value) {
  return Array.isArray(value) && value.length > 0 && value.every((item) => isPlainObject(item) && typeof item.id === 'string' && item.id);
}
function newOpId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch (e) { /* fall through */ }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : ((r & 0x3) | 0x8)).toString(16);
  });
}

function diffState(base, next, path, ops) {
  if (base === next) return;
  if (Array.isArray(base) && Array.isArray(next) && (isIdArray(base) || isIdArray(next))) {
    const baseMap = new Map(base.filter((x) => isPlainObject(x) && typeof x.id === 'string').map((x) => [x.id, x]));
    const nextMap = new Map(next.filter((x) => isPlainObject(x) && typeof x.id === 'string').map((x) => [x.id, x]));
    nextMap.forEach((item, id) => {
      if (!baseMap.has(id)) ops.push({ op: 'set', path: path.concat(id), value: item });
      else diffState(baseMap.get(id), item, path.concat(id), ops);
    });
    baseMap.forEach((item, id) => {
      if (!nextMap.has(id)) ops.push({ op: 'del', path: path.concat(id) });
    });
    return;
  }
  if (Array.isArray(base) || Array.isArray(next)) {
    ops.push({ op: 'set', path, value: next === undefined ? null : next });
    return;
  }
  if (isPlainObject(base) && isPlainObject(next)) {
    Object.keys(next).forEach((key) => {
      if (!(key in base)) ops.push({ op: 'set', path: path.concat(key), value: next[key] });
      else diffState(base[key], next[key], path.concat(key), ops);
    });
    Object.keys(base).forEach((key) => {
      if (!(key in next)) ops.push({ op: 'del', path: path.concat(key) });
    });
    return;
  }
  ops.push({ op: 'set', path, value: next === undefined ? null : next });
}

function mergePendingOps(newOps) {
  for (const op of newOps) {
    if (!op || !Array.isArray(op.path) || !op.op) continue;
    const key = op.path.join('\u0001');
    pendingPatchOps = pendingPatchOps.filter((existing) => {
      if (!existing || !Array.isArray(existing.path)) return false;
      const existingKey = existing.path.join('\u0001');
      return !(existingKey === key || existingKey.startsWith(key + '\u0001'));
    });
    pendingPatchOps.push(op);
  }
  if (pendingPatchOps.length > 2000) {
    pendingPatchOps = [{ op: 'replace', path: [], value: jsonClone(state) }];
  }
}

function pendingCount() {
  return pendingPatchOps.length + pendingQueue.length;
}

function loadCloudSession() {
  const raw = storage.get(CLOUD_SESSION_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !data.refreshToken) return null;
    return data;
  } catch (err) {
    return null;
  }
}

function saveCloudSession(data) {
  cloudSession = data || null;
  if (cloudSession) storage.set(CLOUD_SESSION_KEY, JSON.stringify(cloudSession));
  else storage.remove(CLOUD_SESSION_KEY);
}

function loadSyncState() {
  const raw = storage.get(CLOUD_SYNC_KEY);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return;
    syncVersion = Math.max(0, Math.floor(Number(data.version) || 0));
    if (Array.isArray(data.pending)) {
      pendingPatchOps = data.pending.filter((op) => op && typeof op.op === 'string' && Array.isArray(op.path));
    }
    if (Array.isArray(data.queue)) {
      pendingQueue = data.queue.filter((item) => item && typeof item.kind === 'string' && item.opId);
    }
  } catch (err) {
    console.warn('MN POS: could not read the cloud queue', err);
  }
}

function saveSyncState() {
  const ok = storage.set(CLOUD_SYNC_KEY, JSON.stringify({
    version: syncVersion,
    pending: pendingPatchOps,
    queue: pendingQueue
  }));
  if (!ok && pendingCount()) {
    console.warn('MN POS: could not save the cloud queue on this phone');
  }
}

function isCloudNetworkError(err) {
  if (!err) return true;
  if (err.name === 'AbortError') return true;
  if (err instanceof TypeError) return true;
  return typeof err.status !== 'number';
}

function applyAuthData(data, email) {
  if (!data || !data.access_token) throw new CloudError('The store sign-in did not return a session.', 401);
  saveCloudSession({
    email: (data.user && data.user.email) || email || cloudSession && cloudSession.email || '',
    accessToken: data.access_token,
    refreshToken: data.refresh_token || (cloudSession && cloudSession.refreshToken) || '',
    expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    userId: (data.user && data.user.id) || (cloudSession && cloudSession.userId) || ''
  });
  if (cloudSession.email) storage.set(CLOUD_EMAIL_KEY, cloudSession.email);
}

async function cloudHttp(path, opts = {}) {
  // AbortController is missing on very old browsers; the request still works without it.
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), opts.timeout || CLOUD_TIMEOUT_MS) : null;
  try {
    const headers = Object.assign({ apikey: CLOUD_KEY }, opts.headers || {});
    if (opts.token) headers.Authorization = 'Bearer ' + opts.token;
    if (opts.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    const res = await fetch(CLOUD_URL + path, {
      method: opts.method || 'GET',
      headers,
      body: opts.body,
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    });
    const text = await res.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch (e) { data = null; }
    }
    if (!res.ok) {
      const message = (data && (data.msg || data.message || data.error_description || data.hint))
        || ('The shared store returned an error (' + res.status + ').');
      throw new CloudError(message, res.status, data && (data.code || data.error_code));
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function ensureCloudToken() {
  if (!cloudSession || !cloudSession.refreshToken) {
    const err = new CloudError('Connect this phone to the shared store.', 401);
    err.auth = true;
    throw err;
  }
  if (cloudSession.accessToken && Number(cloudSession.expiresAt) > Date.now() + 60000) return;
  try {
    const data = await cloudHttp('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: cloudSession.refreshToken })
    });
    applyAuthData(data, cloudSession.email);
  } catch (err) {
    if (err.status === 400 || err.status === 401) {
      const email = cloudSession && cloudSession.email;
      saveCloudSession(null);
      if (email) storage.set(CLOUD_EMAIL_KEY, email);
      const authErr = new CloudError('The store sign-in has expired. Reconnect this phone.', 401);
      authErr.auth = true;
      throw authErr;
    }
    throw err;
  }
}

async function cloudRpc(fn, args) {
  await ensureCloudToken();
  const call = () => cloudHttp('/rest/v1/rpc/' + fn, {
    method: 'POST',
    token: cloudSession.accessToken,
    body: JSON.stringify(args || {})
  });
  try {
    return await call();
  } catch (err) {
    if (err.status === 401 && cloudSession) {
      cloudSession.expiresAt = 0;
      await ensureCloudToken();
      return call();
    }
    throw err;
  }
}

function scheduleSync(delay) {
  if (!CLOUD_ENABLED || !cloudSession || !syncStarted) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    flushCloud({ silent: true });
  }, Math.max(50, delay || 500));
}

function startCloudSync() {
  if (!CLOUD_ENABLED || !cloudSession) return;
  syncStarted = true;
  if (!syncBaseState) syncBaseState = jsonClone(state);
  updateSyncUi(pendingCount() ? 'pending' : 'syncing');
  if (!syncPollTimer) {
    syncPollTimer = setInterval(() => {
      if (!document.hidden) flushCloud({ silent: true });
    }, CLOUD_POLL_MS);
  }
  flushCloud({ silent: true });
}

function stopCloudSync() {
  syncStarted = false;
  if (syncPollTimer) clearInterval(syncPollTimer);
  syncPollTimer = null;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = null;
  syncStatus = 'local';
  updateSyncUi('local');
}

async function flushCloud(opts = {}) {
  if (!CLOUD_ENABLED || !cloudSession || !syncStarted || syncBusy) return;
  if (!navigator.onLine) {
    updateSyncUi('offline');
    return;
  }
  syncBusy = true;
  updateSyncUi('syncing');
  let changed = false;
  try {
    await ensureCloudToken();

    while (pendingQueue.length) {
      const item = pendingQueue[0];
      let res;
      try {
        res = await sendQueueItem(item);
      } catch (err) {
        if (isCloudNetworkError(err) || err.status === 401 || err.status === 403) throw err;
        handleQueueFailure(item, err);
        pendingQueue.shift();
        saveSyncState();
        changed = true;
        continue;
      }
      pendingQueue.shift();
      saveSyncState();
      if (res && Array.isArray(res.soldOut) && res.soldOut.length) {
        const names = res.soldOut.map((id) => (getProduct(id) || {}).name).filter(Boolean);
        if (names.length) toast('Out of stock: ' + names.slice(0, 3).join(', '), 'info');
      }
      if (await applyServerResponse(res)) changed = true;
    }

    if (pendingPatchOps.length) {
      const batch = pendingPatchOps.slice();
      const patch = {
        ops: batch.map((op) => {
          if (op.op === 'del') return { op: 'del', path: op.path };
          return { op: op.op, path: op.path, value: op.value };
        })
      };
      const res = await cloudRpc('apply_store_patch', {
        p_op_id: newOpId(),
        p_since_version: syncVersion,
        p_patch: patch
      });
      if (await applyServerResponse(res)) changed = true;
      const sent = new Set(batch);
      pendingPatchOps = pendingPatchOps.filter((op) => !sent.has(op));
      syncBaseState = jsonClone(state);
      saveSyncState();
    } else if (!opts.skipPoll) {
      const res = await cloudRpc('get_store_events', { p_since_version: syncVersion });
      if (await applyServerResponse(res)) changed = true;
    }

    syncLastError = '';
    syncLastAt = Date.now();
    syncRetryDelay = 2000;
    updateSyncUi(pendingCount() ? 'pending' : 'synced');
  } catch (err) {
    if (err && err.auth) {
      syncLastError = err.message;
      updateSyncUi('error');
      if (!opts.silent) toast(err.message, 'error');
      stopPollingOnly();
    } else if (isCloudNetworkError(err)) {
      updateSyncUi('offline');
      if (!opts.silent) toast('No connection — changes are saved and will sync later.', 'info');
      scheduleSync(8000);
    } else {
      syncLastError = (err && err.message) || 'The shared store could not sync.';
      updateSyncUi('error');
      if (!opts.silent) toast(syncLastError, 'error');
      scheduleSync(syncRetryDelay);
      syncRetryDelay = Math.min(syncRetryDelay * 2, 30000);
    }
  } finally {
    syncBusy = false;
    if (syncStarted && pendingCount() && navigator.onLine && !syncTimer) scheduleSync(2500);
  }
  if (changed) refreshAfterCloudSync();
}

function stopPollingOnly() {
  if (syncPollTimer) clearInterval(syncPollTimer);
  syncPollTimer = null;
}

async function sendQueueItem(item) {
  if (item.kind === 'checkout') {
    return cloudRpc('checkout_store', {
      p_op_id: item.opId,
      p_since_version: syncVersion,
      p_payload: item.payload
    });
  }
  if (item.kind === 'refund') {
    return cloudRpc('refund_store', {
      p_op_id: item.opId,
      p_since_version: syncVersion,
      p_order_id: item.payload.orderId,
      p_refunded_by: item.payload.refundedBy || 'Manager'
    });
  }
  if (item.kind === 'replace') {
    return cloudRpc('replace_store_state', {
      p_op_id: item.opId,
      p_since_version: syncVersion,
      p_new_state: item.payload.state
    });
  }
  throw new CloudError('Unknown sync operation.', 400);
}

function handleQueueFailure(item, err) {
  const orderId = item && item.payload && item.payload.orderId;
  if (orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    if (order) {
      order.syncPending = false;
      order.syncError = (err && err.message) || 'Could not sync';
    }
  }
  storage.set(STORAGE_KEY, JSON.stringify(state));
  syncBaseState = jsonClone(state);
  toast('One change could not sync: ' + ((err && err.message) || 'unknown error'), 'error');
}

async function applyServerResponse(res) {
  if (!res || typeof res !== 'object') return false;
  if (res.exists === false) return false;

  if (res.reset) {
    await reloadStoreFromCloud();
    return true;
  }

  let changed = false;
  const events = Array.isArray(res.events) ? res.events : [];
  for (const event of events) {
    const ops = event && event.delta && Array.isArray(event.delta.ops) ? event.delta.ops : [];
    for (const op of ops) {
      applyLocalPatchOp(op);
      changed = true;
    }
  }
  const version = Number(res.version);
  if (Number.isFinite(version) && version > syncVersion) {
    syncVersion = version;
    changed = true;
  }
  if (changed) {
    storage.set(STORAGE_KEY, JSON.stringify(state));
    syncBaseState = jsonClone(state);
    saveSyncState();
  }
  return changed;
}

function applyLocalPatchOp(op) {
  if (!op || typeof op.op !== 'string') return;
  if (op.op === 'replace') {
    if (op.value && typeof op.value === 'object') state = normalizeState(op.value);
    return;
  }
  if (!Array.isArray(op.path) || !op.path.length) return;
  let node = state;
  for (let i = 0; i < op.path.length - 1; i += 1) {
    const segment = op.path[i];
    if (Array.isArray(node)) {
      let idx = node.findIndex((item) => item && item.id === segment);
      if (idx < 0) {
        if (op.op === 'del') return;
        node.push({ id: segment });
        idx = node.length - 1;
      }
      node = node[idx];
    } else if (isPlainObject(node)) {
      if (node[segment] === undefined) {
        if (op.op === 'del') return;
        node[segment] = {};
      }
      node = node[segment];
    } else {
      return;
    }
  }
  const last = op.path[op.path.length - 1];
  if (Array.isArray(node)) {
    const idx = node.findIndex((item) => item && item.id === last);
    if (op.op === 'del') {
      if (idx >= 0) node.splice(idx, 1);
      return;
    }
    const value = op.value !== undefined ? op.value : null;
    if (idx >= 0) {
      node[idx] = (isPlainObject(value) ? Object.assign({}, value, { id: last }) : value);
    } else {
      node.push(isPlainObject(value) ? Object.assign({}, value, { id: last }) : value);
    }
    return;
  }
  if (isPlainObject(node)) {
    if (op.op === 'del') delete node[last];
    else node[last] = op.value !== undefined ? op.value : null;
  }
}

async function reloadStoreFromCloud() {
  try {
    const info = await cloudRpc('get_store_state', {});
    if (!info || !info.exists) return false;
    state = normalizeState(info.state);
    storage.set(STORAGE_KEY, JSON.stringify(state));
    syncVersion = Number(info.version) || 0;
    syncBaseState = jsonClone(state);
    pendingPatchOps = [];
    saveSyncState();
    applyTheme(state.settings.theme);
    refreshAfterCloudSync();
    toast('Store reloaded from the cloud.', 'info');
    return true;
  } catch (err) {
    console.error('MN POS: could not reload the shared store', err);
    return false;
  }
}

function refreshAfterCloudSync() {
  if (!session.staff) {
    const login = $('#loginScreen');
    if (login && !login.hidden) renderLogin();
    updateCloudSettingsStatus();
    return;
  }
  renderShell();
  updateCloudSettingsStatus();
  if (pendingReceipt) {
    const fresh = state.orders.find((o) => o.id === pendingReceipt.id);
    if (fresh && $('#modalBox .receipt-paper')) {
      pendingReceipt = fresh;
      openReceipt(fresh, { afterSale: Boolean($('#modalBox .receipt-success')) });
      return;
    }
  }
  if (!$('#modalRoot').hidden) return;
  const active = document.activeElement;
  if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;
  if (currentView === 'pos') renderPOS();
  else if (currentView === 'orders') renderOrdersPage();
  else if (currentView === 'daily') renderDailyPage();
  else if (currentView === 'attendance') renderAttendancePage();
  else if (currentView === 'products') renderProductsPage();
  else if (currentView === 'reports') renderReportsPage();
  else if (currentView === 'staff') renderStaffPage();
  else if (currentView === 'settings') renderSettingsPage();
}

/* ---------- sync status UI ---------- */
function syncStatusLabel(state) {
  if (state === 'syncing') return 'Syncing…';
  if (state === 'offline') return 'Offline';
  if (state === 'pending') return pendingCount() + ' to sync';
  if (state === 'error') return 'Sync issue';
  if (state === 'local') return 'This phone only';
  return 'Synced';
}

function updateSyncUi(nextState) {
  if (nextState) syncStatus = nextState;
  const chip = $('#syncChip');
  if (chip) {
    chip.dataset.state = syncStatus;
    const label = syncStatusLabel(syncStatus);
    const text = $('#syncChipText');
    if (text) text.textContent = label;
    if (syncStatus === 'error') chip.title = 'Cloud sync issue: ' + (syncLastError || 'unknown error') + '. Click to retry.';
    else if (syncStatus === 'offline') chip.title = 'No internet — changes are saved on this phone and sync later. Click to retry.';
    else if (syncStatus === 'pending') chip.title = pendingCount() + ' change(s) waiting. Click to sync now.';
    else chip.title = 'Shared store: ' + (cloudSession ? cloudSession.email : 'not connected') + '. Click to sync now.';
  }
  const sideNote = $('#sideNote');
  if (sideNote) {
    sideNote.textContent = 'MN POS v' + APP_VERSION + ' · '
      + (cloudSession ? (syncStatus === 'local' ? 'Shared store' : syncStatusLabel(syncStatus)) : 'This phone only');
  }
  updateCloudSettingsStatus();
}

function cloudStatusMeta() {
  if (!cloudSession) {
    return {
      state: 'local',
      title: 'Not connected',
      detail: 'Sign in to share products, sales and attendance with the other phones.'
    };
  }
  const labels = {
    synced: 'All changes are synced',
    syncing: 'Syncing changes…',
    pending: pendingCount() + ' change' + (pendingCount() === 1 ? '' : 's') + ' waiting to sync',
    offline: 'Offline — changes are saved on this phone',
    error: 'Sync issue — ' + (syncLastError || 'check the connection'),
    local: 'Connected — waiting to sync'
  };
  return {
    state: syncStatus,
    title: 'Shared store',
    detail: (cloudSession.email || 'Connected') + ' · ' + (labels[syncStatus] || 'Connected')
  };
}

function renderCloudStatusActions() {
  if (!CLOUD_ENABLED) return '<span class="field-hint" style="margin:0">Cloud sync is not set up. Add your Supabase project URL and key in config.js to share data across phones.</span>';
  if (cloudSession) {
    return `<button class="btn btn-ghost btn-sm" data-action="sync-now">${ICONS.swap} Sync now</button>
      <button class="btn btn-ghost btn-sm" data-action="disconnect-store" style="color:var(--danger)">${ICONS.cloud} Disconnect this phone</button>`;
  }
  return `<button class="btn btn-primary btn-sm" data-action="cloud-connect">${ICONS.cloud} Connect shared store</button>`;
}

function updateCloudSettingsStatus() {
  const meta = cloudStatusMeta();
  const dot = $('#cloudStatusDot');
  if (dot) dot.dataset.state = meta.state;
  const title = $('#cloudStatusTitle');
  if (title) title.textContent = meta.title;
  const detail = $('#cloudStatusDetail');
  if (detail) detail.textContent = meta.detail;
  const versionEl = $('#cloudStatusVersion');
  if (versionEl) {
    versionEl.textContent = cloudSession
      ? 'v' + syncVersion + (pendingCount() ? ' · ' + pendingCount() + ' waiting' : ' · up to date')
      : 'v' + APP_VERSION + ' · this phone only';
  }
  const actions = $('#cloudStatusActions');
  if (actions) actions.innerHTML = renderCloudStatusActions();
}

/* ---------- cloud screens ---------- */
function renderCloudScreen() {
  const store = state && state.settings ? state.settings.storeName || 'MN Store' : 'MN Store';
  const nameEl = $('#cloudStoreName');
  const badgeEl = $('#cloudStoreBadge');
  if (nameEl) nameEl.textContent = store;
  if (badgeEl) badgeEl.textContent = initials(store).slice(0, 1) || 'M';
  const emailEl = $('#cloudEmail');
  if (emailEl && !emailEl.value) {
    emailEl.value = (cloudSession && cloudSession.email) || storage.get(CLOUD_EMAIL_KEY) || '';
  }
  document.title = 'Connect · ' + store;
  if (state && state.settings) applyTheme(state.settings.theme);
}

function showCloudLoading(show, message) {
  const loading = $('#cloudLoading');
  if (loading) {
    loading.hidden = !show;
    const text = $('#cloudLoadingText');
    if (text && message) text.textContent = message;
  }
  const form = $('#cloudForm');
  if (form) form.hidden = Boolean(show);
  const setup = $('#cloudSetup');
  if (setup) setup.hidden = true;
}

function showCloudScreen(message) {
  showCloudLoading(false);
  const login = $('#loginScreen');
  const app = $('#app');
  const screen = $('#cloudScreen');
  if (login) login.hidden = true;
  if (app) app.hidden = true;
  if (screen) screen.hidden = false;
  const form = $('#cloudForm');
  if (form) form.hidden = false;
  const setup = $('#cloudSetup');
  if (setup) setup.hidden = true;
  const localBtn = $('#cloudLocalBtn');
  if (localBtn) localBtn.hidden = !cloudHadLocalData;
  bootstrapCtx = null;
  showCloudError(message || '');
  renderCloudScreen();
  setCloudBusy(false);
  setTimeout(() => {
    const email = $('#cloudEmail');
    const password = $('#cloudPassword');
    if (email && !email.value) email.focus();
    else if (password) password.focus();
  }, 120);
}

function showPinScreen() {
  showCloudLoading(false);
  const screen = $('#cloudScreen');
  if (screen) screen.hidden = true;
  const app = $('#app');
  if (app) app.hidden = true;
  const login = $('#loginScreen');
  if (login) login.hidden = false;
  renderLogin();
}

function setCloudBusy(busy, label) {
  cloudBusy = Boolean(busy);
  const btn = $('#cloudConnectBtn');
  if (btn) {
    btn.disabled = cloudBusy;
    btn.textContent = cloudBusy ? (label || 'Connecting…') : 'Connect store';
  }
  ['#cloudEmail', '#cloudPassword'].forEach((selector) => {
    const el = $(selector);
    if (el) el.disabled = cloudBusy;
  });
  const bootstrapBtn = $('#cloudBootstrapBtn');
  if (bootstrapBtn) bootstrapBtn.disabled = cloudBusy;
}

function showCloudError(message) {
  const el = $('#cloudError');
  if (el) el.textContent = message || '';
  const setupEl = $('#cloudSetupError');
  if (setupEl) setupEl.textContent = message || '';
}

async function handleCloudSubmit(event) {
  if (event) event.preventDefault();
  if (cloudBusy) return;
  const email = String(($('#cloudEmail') || {}).value || '').trim().toLowerCase();
  const password = String(($('#cloudPassword') || {}).value || '');
  showCloudError('');
  if (!email || !password) {
    showCloudError('Enter the store email and password.');
    return;
  }
  setCloudBusy(true, 'Connecting…');
  try {
    const data = await cloudHttp('/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    applyAuthData(data, email);
    storage.set(CLOUD_EMAIL_KEY, email);
    await finishCloudLogin();
  } catch (err) {
    if (err.status === 400) showCloudError('Wrong email or password.');
    else if (isCloudNetworkError(err)) showCloudError('Cannot reach the shared store. Check the internet connection and try again.');
    else showCloudError(err.message || 'Could not connect to the shared store.');
    setCloudBusy(false);
  }
}

async function finishCloudLogin() {
  let info;
  try {
    info = await cloudRpc('get_store_state', {});
  } catch (err) {
    if (err.status === 403 || /member/i.test(err.message || '')) {
      saveCloudSession(null);
      throw new CloudError('That account is not connected to this store. Use the store login for this phone.', 403);
    }
    throw err;
  }

  if (!info || !info.exists) {
    if (!cloudHadLocalData) {
      saveCloudSession(null);
      throw new CloudError('This phone has no saved store yet. First connect the phone that has your current data.');
    }
    bootstrapCtx = { state: jsonClone(state) };
    showCloudBootstrap();
    setCloudBusy(false);
    return;
  }

  if (pendingCount() > 0 && syncVersion > 0) {
    showPinScreen();
    startCloudSync();
    toast('Connected — sending saved changes…', 'info');
    return;
  }

  adoptCloudState(info.state, info.version);
  showPinScreen();
  startCloudSync();
  toast('Shared store connected', 'success');
}

function adoptCloudState(serverState, version) {
  state = normalizeState(serverState);
  storage.set(STORAGE_KEY, JSON.stringify(state));
  syncVersion = Number(version) || 0;
  syncBaseState = jsonClone(state);
  pendingPatchOps = [];
  pendingQueue = [];
  saveSyncState();
  cloudHadLocalData = true;
  applyTheme(state.settings.theme);
  renderLogin();
}

function showCloudBootstrap() {
  if (!bootstrapCtx) return;
  showCloudLoading(false);
  const form = $('#cloudForm');
  if (form) form.hidden = true;
  const setup = $('#cloudSetup');
  if (setup) setup.hidden = false;
  const summary = $('#cloudSetupSummary');
  if (summary) {
    const s = bootstrapCtx.state;
    summary.textContent = (s.products || []).length + ' products · '
      + (s.staff || []).length + ' staff · '
      + (s.orders || []).length + ' sales on this phone';
  }
  showCloudError('');
}

async function handleCloudBootstrap() {
  if (!bootstrapCtx || cloudBusy) return;
  setCloudBusy(true, 'Creating…');
  try {
    const res = await cloudRpc('bootstrap_store', { p_initial_state: bootstrapCtx.state });
    if (res && res.state) state = normalizeState(res.state);
    storage.set(STORAGE_KEY, JSON.stringify(state));
    syncVersion = Number(res && res.version) || 1;
    syncBaseState = jsonClone(state);
    pendingPatchOps = [];
    pendingQueue = [];
    saveSyncState();
    bootstrapCtx = null;
    cloudHadLocalData = true;
    applyTheme(state.settings.theme);
    renderLogin();
    showPinScreen();
    startCloudSync();
    toast('Shared store is ready — other phones can connect now.', 'success');
  } catch (err) {
    showCloudError(err.message || 'Could not create the shared store.');
  } finally {
    setCloudBusy(false);
    if (bootstrapCtx) showCloudBootstrap();
  }
}

function disconnectSharedStore() {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  if (pendingCount() > 0) {
    toast('Sync all changes before disconnecting this phone.', 'error');
    return;
  }
  confirmDialog({
    title: 'Disconnect this phone?',
    message: 'This phone will stop syncing with the shared store. Products and sales already saved in the cloud are not deleted. You will need the store login to reconnect.',
    confirmText: 'Disconnect',
    onConfirm: () => {
      stopCloudSync();
      saveCloudSession(null);
      syncVersion = 0;
      pendingPatchOps = [];
      pendingQueue = [];
      saveSyncState();
      session = { staff: null, cart: [], discount: null, note: '', shiftStart: null };
      storage.sessionRemove(CART_KEY);
      closeCart(true);
      updateSyncUi('local');
      showCloudScreen('This phone was disconnected from the shared store.');
      toast('Phone disconnected', 'info');
    }
  });
}

function useCloudLocalMode() {
  if (!cloudHadLocalData) {
    showCloudError('This phone has no saved store yet. Connect the phone that already has your data.');
    return;
  }
  stopCloudSync();
  showPinScreen();
  toast('Running on this phone only — nothing is shared.', 'info');
}

function connectSharedStore() {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  confirmDialog({
    title: 'Connect to the shared store?',
    message: 'You will sign out and enter the shared store account. If this phone has your current data and the shared store does not exist yet, it will be uploaded once as the initial store. Otherwise this phone will download the shared store.',
    confirmText: 'Continue',
    danger: false,
    onConfirm: () => {
      doLogout();
      showCloudScreen();
    }
  });
}

async function pullStoreOnBoot() {
  showCloudScreen();
  showCloudLoading(true, 'Loading the shared store…');
  try {
    const info = await cloudRpc('get_store_state', {});
    if (info && info.exists) {
      adoptCloudState(info.state, info.version);
      showCloudLoading(false);
      showPinScreen();
      startCloudSync();
      return;
    }
    showCloudLoading(false);
    if (!cloudHadLocalData) {
      showCloudScreen('The shared store is empty. Connect the phone that has your current data first.');
      saveCloudSession(null);
      return;
    }
    bootstrapCtx = { state: jsonClone(state) };
    showCloudBootstrap();
  } catch (err) {
    showCloudLoading(false);
    if (cloudHadLocalData && isCloudNetworkError(err)) {
      showPinScreen();
      startCloudSync();
      toast('Offline — using the saved copy on this phone.', 'info');
      return;
    }
    if (err && err.auth) {
      showCloudScreen(err.message);
      return;
    }
    showCloudScreen(err.message || 'Could not load the shared store.');
  }
}

function currentStaff() { return session.staff; }
function isManagerRole(role) { return role === 'manager' || role === 'head'; }
function isHeadManager() { return Boolean(session.staff && session.staff.role === 'head'); }
function isManager() { return Boolean(session.staff && isManagerRole(session.staff.role)); }
function roleLabel(role) { return role === 'head' ? 'Head Manager' : role === 'manager' ? 'Manager' : 'Cashier'; }
function canAccess(view) { return isManager() || !MANAGER_VIEWS.includes(view) || view === 'orders' || view === 'pos'; }

function getProduct(id) { return state.products.find((p) => p.id === id); }
function categoryName(id) { return (state.categories.find((c) => c.id === id) || {}).name || 'Uncategorized'; }
function getStaff(id) { return state.staff.find((s) => s.id === id); }
function nextOrderNumber() { return Number(state.counters.nextOrder) || 1; }

// Applies the POS logo to the brand marks and the browser/app icon.
function applyBranding() {
  const logo = state && state.settings ? cleanProductPhoto(state.settings.appLogo) : '';
  $$('.logo-mark').forEach((el) => {
    if (!el.dataset.original) el.dataset.original = el.innerHTML;
    if (logo) {
      if (!el.querySelector('img') || el.querySelector('img').getAttribute('src') !== logo) {
        el.innerHTML = `<img src="${esc(logo)}" alt="" draggable="false" />`;
      }
    } else if (el.dataset.original && el.innerHTML !== el.dataset.original) {
      el.innerHTML = el.dataset.original;
    }
  });
  $$('link[rel="icon"]').forEach((link) => {
    if (!link.dataset.original) link.dataset.original = link.getAttribute('href');
    link.setAttribute('href', logo || link.dataset.original);
  });
  let apple = document.querySelector('link[rel="apple-touch-icon"]');
  if (!apple && logo) {
    apple = document.createElement('link');
    apple.rel = 'apple-touch-icon';
    document.head.appendChild(apple);
  }
  if (apple) {
    if (!apple.dataset.original) apple.dataset.original = apple.getAttribute('href') || 'icon-180.png';
    apple.setAttribute('href', logo || apple.dataset.original);
  }
}

function setShopLogoError(message) {
  const el = $('#shopLogoError');
  if (el) el.textContent = message || '';
}
function syncShopLogoPreview() {
  const preview = $('#shopLogoPreview');
  if (!preview) return;
  const photo = cleanProductPhoto(shopLogoDraft);
  const name = (state.settings.storeName || 'MN').trim();
  preview.classList.toggle('has-photo', !!photo);
  if (photo) {
    preview.removeAttribute('style');
    preview.innerHTML = `<img src="${esc(photo)}" alt="Shop logo preview" />`;
  } else {
    preview.style.background = 'linear-gradient(140deg, #5b5bf0, #a855f7)';
    preview.style.color = '#fff';
    preview.textContent = initials(name).slice(0, 1) || 'M';
  }
  const remove = $('#shopLogoRemove');
  if (remove) remove.hidden = !photo;
  const label = $('#shopLogoPickLabel');
  if (label) label.textContent = photo ? 'Change logo' : 'Upload logo';
}
function clearShopLogoDraft() {
  shopLogoJob += 1;
  shopLogoBusy = false;
  shopLogoDraft = '';
  const field = $('#shopLogoField');
  if (field) field.classList.remove('is-busy');
  const input = $('#shopLogoInput');
  if (input) input.value = '';
  setShopLogoError('');
  syncShopLogoPreview();
}
async function handleShopLogoFile(file) {
  if (!file) return;
  const job = ++shopLogoJob;
  const field = $('#shopLogoField');
  const input = $('#shopLogoInput');
  setShopLogoError('');
  const problem = productPhotoFileError(file);
  if (problem) {
    setShopLogoError(problem);
    if (input) input.value = '';
    return;
  }
  shopLogoBusy = true;
  if (field) field.classList.add('is-busy');
  try {
    const photo = await compressProductPhoto(file);
    if (job !== shopLogoJob) return;
    shopLogoDraft = photo;
    shopLogoBusy = false;
    if (field) field.classList.remove('is-busy');
    syncShopLogoPreview();
  } catch (err) {
    if (job !== shopLogoJob) return;
    shopLogoBusy = false;
    if (field) field.classList.remove('is-busy');
    setShopLogoError(err && err.message ? err.message : 'That photo could not be processed. Try another image.');
  } finally {
    if (input && job === shopLogoJob) input.value = '';
  }
}

function setAppLogoError(message) {
  const el = $('#appLogoError');
  if (el) el.textContent = message || '';
}
function syncAppLogoPreview() {
  const preview = $('#appLogoPreview');
  if (!preview) return;
  const photo = cleanProductPhoto(appLogoDraft);
  preview.classList.toggle('has-photo', !!photo);
  if (photo) {
    preview.removeAttribute('style');
    preview.innerHTML = `<img src="${esc(photo)}" alt="App logo preview" />`;
  } else {
    preview.style.background = 'linear-gradient(140deg, #5b5bf0, #a855f7)';
    preview.style.color = '#fff';
    preview.innerHTML = '<svg viewBox="0 0 64 64" width="34" height="34"><path d="M20 44V20l24 24V20" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  const remove = $('#appLogoRemove');
  if (remove) remove.hidden = !photo;
  const label = $('#appLogoPickLabel');
  if (label) label.textContent = photo ? 'Change logo' : 'Upload logo';
}
function clearAppLogoDraft() {
  appLogoJob += 1;
  appLogoBusy = false;
  appLogoDraft = '';
  const field = $('#appLogoField');
  if (field) field.classList.remove('is-busy');
  const input = $('#appLogoInput');
  if (input) input.value = '';
  setAppLogoError('');
  syncAppLogoPreview();
}
async function handleAppLogoFile(file) {
  if (!file) return;
  const job = ++appLogoJob;
  const field = $('#appLogoField');
  const input = $('#appLogoInput');
  setAppLogoError('');
  const problem = productPhotoFileError(file);
  if (problem) {
    setAppLogoError(problem);
    if (input) input.value = '';
    return;
  }
  appLogoBusy = true;
  if (field) field.classList.add('is-busy');
  try {
    const photo = await compressProductPhoto(file);
    if (job !== appLogoJob) return;
    appLogoDraft = photo;
    appLogoBusy = false;
    if (field) field.classList.remove('is-busy');
    syncAppLogoPreview();
  } catch (err) {
    if (job !== appLogoJob) return;
    appLogoBusy = false;
    if (field) field.classList.remove('is-busy');
    setAppLogoError(err && err.message ? err.message : 'That image could not be processed. Try another one.');
  } finally {
    if (input && job === appLogoJob) input.value = '';
  }
}

function staffAvatarHTML(staff, cls = 'avatar') {
  const name = (staff && staff.name) || '';
  const color = (staff && staff.color) || '#6366f1';
  const photo = staff && cleanProductPhoto(staff.photo);
  if (photo) {
    return `<span class="${esc(cls)} has-photo"><img src="${esc(photo)}" alt="" draggable="false" /></span>`;
  }
  return `<span class="${esc(cls)}" style="background:${esc(color)}">${esc(initials(name))}</span>`;
}

function productThumbHTML(baseClass, opts = {}) {
  const photo = cleanProductPhoto(opts.photo);
  const color = opts.color || PRODUCT_COLORS[0];
  const classes = baseClass + (photo ? ' has-photo' : '') + (opts.extraClass ? ' ' + opts.extraClass : '');
  const style = photo ? '' : `background:${hexToRgba(color, 0.14)}; color:${esc(color)}`;
  const inner = photo
    ? `<img src="${esc(photo)}" alt="" loading="lazy" draggable="false" />`
    : esc(opts.emoji || '🛍️');
  return `<span class="${classes}"${style ? ` style="${style}"` : ''}>${inner}</span>`;
}
function orderItemPhoto(item) {
  if (!item || !item.productId) return '';
  const p = getProduct(item.productId);
  return p && p.photo ? p.photo : '';
}
function productPhotoHintText() {
  return 'JPG, PNG, WebP or GIF up to 15 MB. Photos are cropped square and compressed on this device.';
}
function productPhotoFileError(file) {
  if (!file) return 'Choose a photo to upload.';
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  const okType = /^image\/(png|jpe?g|webp|gif|bmp|avif)$/.test(type) || (!type && /\.(png|jpe?g|webp|gif|bmp|avif)$/.test(name));
  if (!okType) return 'Choose an image file (JPG, PNG, WebP or GIF).';
  if (file.size > PRODUCT_PHOTO_MAX_UPLOAD) return 'That photo is larger than 15 MB. Choose a smaller image.';
  if (file.size <= 0) return 'That photo file is empty.';
  return '';
}
function decodeProductPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That image could not be opened. Try a different photo.'));
    };
    img.src = url;
  });
}
async function compressProductPhoto(file) {
  const img = await decodeProductPhoto(file);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) throw new Error('That image could not be read. Try a different photo.');
  const side = Math.min(width, height);
  const sx = Math.floor((width - side) / 2);
  const sy = Math.floor((height - side) / 2);
  let best = '';
  for (const max of [640, 520, 400]) {
    const dim = Math.max(1, Math.min(max, side));
    for (const mime of ['image/webp', 'image/jpeg']) {
      const canvas = document.createElement('canvas');
      canvas.width = dim;
      canvas.height = dim;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Photo editing is not available in this browser.');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, dim, dim);
      }
      ctx.drawImage(img, sx, sy, side, side, 0, 0, dim, dim);
      for (const quality of [0.86, 0.72, 0.58, 0.45]) {
        let data = '';
        try { data = canvas.toDataURL(mime, quality); } catch (e) { continue; }
        if (!data || !data.startsWith('data:' + mime + ';base64,')) continue;
        const cleaned = cleanProductPhoto(data);
        if (!cleaned) continue;
        if (!best || cleaned.length < best.length) best = cleaned;
        if (cleaned.length <= PRODUCT_PHOTO_TARGET_LENGTH) return cleaned;
      }
    }
  }
  if (best && best.length <= PRODUCT_PHOTO_MAX_LENGTH) return best;
  throw new Error('That photo could not be compressed small enough. Try a simpler or smaller image.');
}

async function compressReceiptPhoto(file) {
  const img = await decodeProductPhoto(file);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) throw new Error('That image could not be read. Try a different image.');
  let best = '';
  for (const maxDim of [1400, 1000, 720]) {
    const scale = Math.min(1, maxDim / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    for (const mime of ['image/webp', 'image/jpeg']) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Photo editing is not available in this browser.');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);
      for (const quality of [0.82, 0.7, 0.58, 0.45]) {
        let data = '';
        try { data = canvas.toDataURL(mime, quality); } catch (e) { continue; }
        if (!data || !data.startsWith('data:' + mime + ';base64,')) continue;
        const cleaned = cleanProductPhoto(data);
        if (!cleaned) continue;
        if (!best || cleaned.length < best.length) best = cleaned;
        if (cleaned.length <= RECEIPT_PHOTO_TARGET_LENGTH) return cleaned;
      }
    }
  }
  if (best && best.length <= RECEIPT_PHOTO_MAX_LENGTH) return best;
  throw new Error('That receipt could not be compressed small enough. Try a simpler or smaller image.');
}

function productVariants(product) {
  if (!product || !Array.isArray(product.variants)) return [];
  return product.variants.filter((variant) => variant && typeof variant === 'object' &&
    String(variant.label || '').trim() && Number.isFinite(Number(variant.price)));
}
function productHasSizes(product) { return productVariants(product).length === 2; }
function productCupType(product) {
  if (!product) return '';
  const type = String(product.cupType || '');
  if (CUP_TYPES.includes(type)) return type;
  const variants = productVariants(product);
  if (variants.length === 1 && CUP_TYPES.includes(variants[0].id)) return variants[0].id;
  return '';
}
function productVariant(product, variantId) {
  return productVariants(product).find((variant) => variant.id === variantId) || null;
}
function cartLineKey(productId, variantId) {
  return String(productId) + (variantId ? '|' + String(variantId) : '');
}
function cartLineVariant(item) {
  const p = getProduct(item.productId);
  if (!p) return null;
  const variant = productVariant(p, item.variantId);
  if (variant) return variant;
  // Single-cup products still show their cup (Small / Large / Hot) on the line.
  const cup = productCupType(p);
  return cup ? productVariant(p, cup) : null;
}
function cartLinePrice(item) {
  const p = getProduct(item.productId);
  if (!p) return 0;
  const variant = productVariant(p, item.variantId);
  return variant ? Number(variant.price) : Number(p.price) || 0;
}
function cartLineName(item) {
  const p = getProduct(item.productId);
  if (!p) return '';
  const variant = productVariant(p, item.variantId);
  return p.name + (variant ? ' (' + variant.label + ')' : '');
}
function orderItemLabel(item) {
  return String(item.name || '') + (item.variantLabel ? ' (' + item.variantLabel + ')' : '');
}
function productQtyInCart(productId) {
  return session.cart.filter((item) => item.productId === productId).reduce((sum, item) => sum + item.qty, 0);
}
function cartStockRequirements() {
  const required = new Map();
  session.cart.forEach((item) => required.set(item.productId, (required.get(item.productId) || 0) + item.qty));
  return required;
}

/* ============================================================
   FORMATTING
   ============================================================ */
function moneyRielStr(usdAmount) {
  const rate = Number(state.settings.rielRate) || 0;
  const n = Number(usdAmount) || 0;
  if (!rate || n === 0) return '';
  const riel = Math.round(n * rate);
  return (state.settings.rielSymbol || '៛') + riel.toLocaleString('en-US');
}
function money(value, symbol) {
  const storeCur = state.settings.currency || '$';
  const cur = symbol === undefined ? storeCur : symbol;
  const n = Number(value) || 0;
  const sign = n < 0 ? '-' : '';
  const formatted = Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const base = sign + cur + formatted;
  if (cur === storeCur) {
    const riel = moneyRielStr(n);
    return riel ? base + ' · ' + riel : base;
  }
  return base;
}
function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function formatDateTime(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' · ' + formatTime(iso);
}
function paymentLabel(method) {
  return method === 'aba' ? 'ABA' : method === 'cash' ? 'Cash' : 'Card';
}
function paymentIcon(method) {
  return method === 'aba' ? ICONS.aba : method === 'cash' ? ICONS.cash : ICONS.card;
}
function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function startOfYesterday() {
  const d = startOfToday();
  d.setDate(d.getDate() - 1);
  return d;
}
function rangeStart(range) {
  const d = startOfToday();
  if (range === 'yesterday') return startOfYesterday();
  if (range === '7d') d.setDate(d.getDate() - 6);
  else if (range === '30d') d.setDate(d.getDate() - 29);
  return d;
}
function shiftDuration() {
  if (!session.shiftStart) return '';
  const mins = Math.max(0, Math.floor((Date.now() - session.shiftStart) / 60000));
  if (mins < 60) return mins + 'm on shift';
  return Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm on shift';
}
function toLocalDateInput(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

/* ============================================================
   TOASTS / MODALS (shared)
   ============================================================ */
function toast(message, type = 'success') {
  const root = $('#toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;
  el.innerHTML = (type === 'error' ? ICONS.alert : type === 'info' ? ICONS.receipt : ICONS.check) + '<span>' + esc(message) + '</span>';
  while (root.children.length >= 3) root.firstElementChild.remove();
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 220);
  }, 2600);
}

function openModal(html, className = '') {
  const root = $('#modalRoot');
  const box = $('#modalBox');
  box.className = 'modal-card ' + className;
  box.innerHTML = html;
  root.hidden = false;
  document.body.style.overflow = 'hidden';
  const focusTarget = box.querySelector('[autofocus]') || box.querySelector('input, select, button, textarea');
  setTimeout(() => focusTarget && focusTarget.focus({ preventScroll: true }), 60);
}
function closeModal() {
  const root = $('#modalRoot');
  if (!root || root.hidden) return;
  root.hidden = true;
  $('#modalBox').innerHTML = '';
  document.body.style.overflow = '';
  authCtx = null;
  discountCtx = null;
  paymentCtx = null;
  productPhotoJob += 1;
  productPhotoBusy = false;
  if (currentView === 'pos') closeCart(true);
}
function modalShell(title, body, foot, opts = {}) {
  const subtitle = opts.subtitle ? `<p>${esc(opts.subtitle)}</p>` : '';
  const closeBtn = opts.closable === false ? '' : `<button class="modal-close" data-action="close-modal" aria-label="Close">${ICONS.close}</button>`;
  return `<div class="modal-head"><div><h2>${esc(title)}</h2>${subtitle}</div>${closeBtn}</div>${body}${foot || ''}`;
}
function confirmDialog({ title, message, confirmText = 'Confirm', danger = true, onConfirm, icon }) {
  openModal(modalShell(
    'Please confirm',
    `<div class="modal-body">
      <div class="confirm-icon ${danger ? '' : 'neutral'}">${icon || ICONS.alert}</div>
      <h3 class="confirm-title">${esc(title)}</h3>
      <p class="confirm-text">${message}</p>
    </div>
    <div class="modal-foot">
      <button class="btn btn-ghost" data-action="close-modal">Cancel</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirmModalBtn">${esc(confirmText)}</button>
    </div>`
  ), 'modal-sm');
  $('#confirmModalBtn').onclick = () => { closeModal(); if (typeof onConfirm === 'function') onConfirm(); };
}

/* ============================================================
   THEME / CLOCK / SHELL
   ============================================================ */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  const btn = $('#themeBtn');
  if (btn) btn.innerHTML = theme === 'dark' ? ICONS.sun : ICONS.moon;
}
function toggleTheme() {
  const next = state.settings.theme === 'dark' ? 'light' : 'dark';
  state.settings.theme = next;
  persistState();
  applyTheme(next);
  const radio = document.querySelector(`input[name="theme"][value="${next}"]`);
  if (radio) radio.checked = true;
}

function tickClock() {
  const now = new Date();
  const dateEl = $('.clock-date');
  const timeEl = $('.clock-time');
  if (dateEl) dateEl.textContent = now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  if (timeEl) timeEl.textContent = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (session.staff) renderShiftCard();
}

function renderLogin() {
  const store = state.settings.storeName || 'My Store';
  $('#loginStoreName').textContent = store;
  $('#loginStoreBadge').textContent = initials(store).slice(0, 1) || 'N';
  const demoHint = $('#demoHint');
  if (demoHint) demoHint.hidden = !state.settings.showDemoHints;
  document.title = 'Sign in · ' + store;
  applyTheme(state.settings.theme);
  updatePinDots();
}

function updatePinDots() {
  $$('#pinDots span').forEach((dot, i) => dot.classList.toggle('filled', i < loginBuffer.length));
}

function handleLoginKey(key) {
  if (loginBusy || !$('#loginScreen') || $('#loginScreen').hidden) return;
  const err = $('#pinError');
  if (key === 'clear') loginBuffer = '';
  else if (key === 'back') loginBuffer = loginBuffer.slice(0, -1);
  else if (/^\d$/.test(key) && loginBuffer.length < 4) loginBuffer += key;
  err.textContent = '';
  updatePinDots();
  if (loginBuffer.length === 4) setTimeout(attemptLogin, 120);
}

function attemptLogin() {
  if (loginBusy) return;
  const staff = state.staff.find((s) => s.active !== false && String(s.pin) === loginBuffer);
  const card = document.querySelector('.login-card');
  if (!staff) {
    $('#pinError').textContent = 'Incorrect PIN. Please try again.';
    if (card) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
    loginBuffer = '';
    updatePinDots();
    return;
  }
  loginBusy = true;
  startSession(staff);
  loginBusy = false;
}

function startSession(staff) {
  session.staff = staff;
  session.shiftStart = Date.now();
  session.discount = null;
  dailyState = { editingOpening: false, showAllHistory: false, drafts: { openingSmall: null, openingLarge: null, openingHot: null, closingSmall: null, closingLarge: null, closingHot: null } };
  checklistCtx.phase = 'opening';
  attendanceState = { date: todayKey(), showAllHistory: false };
  restoreCartSession(staff);
  loginBuffer = '';
  updatePinDots();
  $('#pinError').textContent = '';
  $('#loginScreen').hidden = true;
  $('#app').hidden = false;
  document.title = (state.settings.storeName || 'Store') + ' · MN POS';
  renderShell();
  navigate('pos');
  tickClock();
  toast('Welcome back, ' + staff.name.split(' ')[0] + '!', 'info');
  if (session.cart.length) toast('Current order restored', 'info');
}

function requestLogout() {
  if (!session.cart.length) { doLogout(); return; }
  confirmDialog({
    title: 'Sign out and clear this order?',
    message: 'The current cart has <b>' + cartCount() + '</b> item(s). Signing out will clear it.',
    confirmText: 'Sign out',
    onConfirm: doLogout
  });
}

function doLogout() {
  closeSideMenu();
  closeModal();
  closeCart(true);
  ordersSelection.clear();
  session = { staff: null, cart: [], discount: null, note: '', shiftStart: null };
  dailyState = { editingOpening: false, showAllHistory: false, drafts: { openingSmall: null, openingLarge: null, openingHot: null, closingSmall: null, closingLarge: null, closingHot: null } };
  attendanceState = { date: null, showAllHistory: false };
  storage.sessionRemove(CART_KEY);
  loginBuffer = '';
  updatePinDots();
  $('#pinError').textContent = '';
  $('#app').hidden = true;
  $('#loginScreen').hidden = false;
  renderLogin();
  toast('Signed out', 'info');
}

/* ---------- side menu (phones / tablets) ---------- */
function openSideMenu() {
  const drawer = $('#sideDrawer');
  if (!drawer || drawer.hidden === false || !session.staff) return;
  const user = $('#sideDrawerUser');
  if (user) {
    user.innerHTML = `${staffAvatarHTML(session.staff)}<div class="drawer-user-meta"><strong>${esc(session.staff.name)}</strong><span>${esc(roleLabel(session.staff.role))}</span></div>`;
  }
  const nav = $('#sideDrawerNav');
  if (nav) {
    nav.innerHTML = $$('#nav .nav-btn').filter((b) => !b.hidden).map((b) => {
      const view = b.dataset.nav;
      const label = b.querySelector('span') ? b.querySelector('span').textContent : view;
      const icon = b.querySelector('svg') ? b.querySelector('svg').outerHTML : '';
      return `<button type="button" class="drawer-nav-btn ${view === currentView ? 'active' : ''}" data-nav="${esc(view)}">${icon}<span>${esc(label)}</span></button>`;
    }).join('');
  }
  const note = $('#sideDrawerNote');
  const sideNote = $('#sideNote');
  if (note) note.textContent = sideNote ? sideNote.textContent : 'MN POS v' + APP_VERSION;
  drawer.hidden = false;
  document.body.classList.add('menu-open');
  requestAnimationFrame(() => drawer.classList.add('open'));
  const btn = $('#menuBtn');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  const active = nav ? nav.querySelector('.drawer-nav-btn.active') : null;
  if (active && typeof active.focus === 'function') setTimeout(() => active.focus({ preventScroll: true }), 180);
}

function closeSideMenu() {
  const drawer = $('#sideDrawer');
  if (!drawer || drawer.hidden) return;
  drawer.classList.remove('open');
  document.body.classList.remove('menu-open');
  const btn = $('#menuBtn');
  if (btn) {
    btn.setAttribute('aria-expanded', 'false');
    if (document.activeElement && drawer.contains(document.activeElement)) btn.focus({ preventScroll: true });
  }
  setTimeout(() => { if (!drawer.classList.contains('open')) drawer.hidden = true; }, 280);
}

function renderShell() {
  if (!session.staff) return;
  const staff = session.staff;
  $('#storeLabel').textContent = state.settings.storeName || 'My Store';
  $('#userChip').innerHTML = `${staffAvatarHTML(staff)}<span class="user-meta"><strong>${esc(staff.name)}</strong><span>${esc(roleLabel(staff.role))}</span></span>`;
  renderShiftCard();
  $$('#nav .nav-btn').forEach((btn) => {
    const view = btn.dataset.nav;
    btn.hidden = !canAccess(view);
  });
}

function renderShiftCard() {
  if (!session.staff) return;
  const staff = session.staff;
  $('#shiftCard').innerHTML = `
    ${staffAvatarHTML(staff, 'shift-avatar')}
    <div class="shift-info">
      <div class="shift-name">${esc(staff.name)}</div>
      <div class="shift-role">${esc(roleLabel(staff.role))} &middot; ${esc(shiftDuration())}</div>
      <span class="shift-live">On shift</span>
    </div>`;
}

function navigate(view) {
  if (!session.staff) return;
  if (!canAccess(view)) { toast('Your role does not have access to that page.', 'error'); return; }
  currentView = view;
  $$('.view').forEach((el) => { el.hidden = el.dataset.view !== view; });
  $$('#nav .nav-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.nav === view));
  const meta = VIEW_META[view] || VIEW_META.pos;
  $('#pageTitle').textContent = meta.title;
  $('#pageSubtitle').textContent = meta.subtitle;
  $('#storeLabel').textContent = state.settings.storeName || 'My Store';
  closeCart(true);
  if (view === 'daily') {
    dailyState.editingOpening = false;
    dailyState.drafts = { openingSmall: null, openingLarge: null, openingHot: null, closingSmall: null, closingLarge: null, closingHot: null };
  }
  if (view === 'attendance') attendanceState.date = todayKey();
  const viewEl = $('#view-' + view);
  if (viewEl) viewEl.scrollTop = 0;
  if (view === 'pos') renderPOS();
  else if (view === 'orders') renderOrdersPage();
  else if (view === 'daily') renderDailyPage();
  else if (view === 'attendance') renderAttendancePage();
  else if (view === 'products') renderProductsPage();
  else if (view === 'reports') renderReportsPage();
  else if (view === 'staff') renderStaffPage();
  else if (view === 'settings') renderSettingsPage();
}

/* ============================================================
   SESSION CART (survives refresh)
   ============================================================ */
function saveCartSession() {
  if (!session.staff) return;
  storage.sessionSet(CART_KEY, JSON.stringify({
    staffId: session.staff.id,
    cart: session.cart,
    discount: session.discount,
    note: session.note
  }));
}
function restoreCartSession(staff) {
  const raw = storage.sessionGet(CART_KEY);
  session.cart = [];
  session.note = '';
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    if (data.staffId !== staff.id || !Array.isArray(data.cart)) return;
    session.cart = data.cart.flatMap((item) => {
      const p = getProduct(item.productId);
      if (!p || !(Number(item.qty) > 0)) return [];
      let variantId = null;
      if (productHasSizes(p)) {
        const variant = productVariant(p, item.variantId);
        if (!variant) return [];
        variantId = variant.id;
      }
      return [{ productId: item.productId, variantId, qty: clamp(Math.floor(Number(item.qty) || 1), 1, 99) }];
    });
    session.discount = data.discount && typeof data.discount === 'object' ? data.discount : null;
    session.note = typeof data.note === 'string' ? data.note.slice(0, 200) : '';
  } catch (e) {
    session.cart = [];
    session.note = '';
  }
}

/* ============================================================
   EVENT WIRING
   ============================================================ */
function bindEvents() {
  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('submit', handleDocumentSubmit);
  document.addEventListener('input', handleDocumentInput);
  document.addEventListener('change', handleDocumentChange);

  $('#loginKeypad').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-key]');
    if (btn) handleLoginKey(btn.dataset.key);
  });
  $('#logoutBtn').addEventListener('click', requestLogout);
  $('#themeBtn').addEventListener('click', toggleTheme);
  $('#helpBtn').addEventListener('click', openHelp);
  $('#productSearch').addEventListener('input', (e) => {
    posQuery = e.target.value;
    renderCategoryChips();
    renderProductGrid();
  });
  $('#productSearch').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearchEnter();
    }
    if (e.key === 'Escape') {
      e.target.value = '';
      posQuery = '';
      renderCategoryChips();
      renderProductGrid();
    }
  });
  $('#clearCartBtn').addEventListener('click', requestClearCart);
  $('#cartCloseBtn').addEventListener('click', () => closeCart());
  $('#cartFab').addEventListener('click', openCart);
  $('#cartBackdrop').addEventListener('click', () => closeCart());
  $('#importFile').addEventListener('change', handleImportFile);
  const menuBtn = $('#menuBtn');
  if (menuBtn) menuBtn.addEventListener('click', openSideMenu);
  const printerBtn = $('#printerBtn');
  if (printerBtn) printerBtn.addEventListener('click', openPrinterModal);
  const drawerBackdrop = $('#sideDrawerBackdrop');
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeSideMenu);
  const drawerClose = $('#sideDrawerClose');
  if (drawerClose) drawerClose.addEventListener('click', closeSideMenu);
  const drawerLogout = $('#sideDrawerLogout');
  if (drawerLogout) drawerLogout.addEventListener('click', () => { closeSideMenu(); requestLogout(); });
  document.addEventListener('keydown', handleKeydown);
  $('#modalRoot').addEventListener('mousedown', (e) => {
    if (e.target === $('#modalRoot')) closeModal();
  });

  const cloudForm = $('#cloudForm');
  if (cloudForm) cloudForm.addEventListener('submit', handleCloudSubmit);

  window.addEventListener('online', () => {
    if (CLOUD_ENABLED && cloudSession && syncStarted) {
      updateSyncUi('syncing');
      scheduleSync(250);
    }
  });
  window.addEventListener('offline', () => {
    if (CLOUD_ENABLED && cloudSession) updateSyncUi('offline');
  });
}

function handleKeydown(e) {
  const loginVisible = !$('#loginScreen').hidden;
  if (loginVisible) {
    if (/^\d$/.test(e.key)) { e.preventDefault(); handleLoginKey(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); handleLoginKey('back'); }
    else if (e.key === 'Escape') { e.preventDefault(); handleLoginKey('clear'); }
    return;
  }
  const drawer = $('#sideDrawer');
  if (drawer && !drawer.hidden) {
    if (e.key === 'Escape') { e.preventDefault(); closeSideMenu(); }
    return;
  }
  const modalOpen = !$('#modalRoot').hidden;
  if (e.key === 'Escape') {
    if (modalOpen) { closeModal(); return; }
    if (document.body.classList.contains('cart-open')) { closeCart(); return; }
  }
  if (e.key === 'F2' && currentView === 'pos' && !modalOpen) {
    e.preventDefault();
    $('#productSearch').focus();
    $('#productSearch').select();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && currentView === 'pos' && !modalOpen) {
    e.preventDefault();
    if (session.cart.length) openPayment();
  }
  if (modalOpen && paymentCtx && paymentCtx.method === 'cash' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (/^\d$/.test(e.key) || e.key === '.' || e.key === 'Backspace') {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag !== 'input' && tag !== 'textarea') {
        e.preventDefault();
        pressTender(e.key === 'Backspace' ? 'back' : e.key);
      }
    }
  }
}

function openHelp() {
  openModal(modalShell('Good to know', `
    <div class="modal-body">
      <p class="confirm-text" style="margin-top:0">MN POS runs entirely on this device. Everything saves automatically.</p>
      <div class="kbd-list">
        <div class="kbd-row"><span>Search products</span><kbd>F2</kbd></div>
        <div class="kbd-row"><span>Add first search result</span><kbd>Enter</kbd></div>
        <div class="kbd-row"><span>Charge current order</span><kbd>Ctrl + Enter</kbd></div>
        <div class="kbd-row"><span>Close a dialog / cart</span><kbd>Esc</kbd></div>
        <div class="kbd-row"><span>Type cash received in payment</span><kbd>0–9</kbd></div>
        <div class="kbd-row"><span>Backspace cash received</span><kbd>Backspace</kbd></div>
      </div>
      <p class="field-hint" style="margin-top:18px">Head manager and manager PINs can refund orders, manage products, staff, settings and the daily checklist, and review cashier attendance with ratings and notes. Cashier PINs can take orders, view receipts, tick checklist tasks, record cup counts and clock in and out. Cashiers can always see the notes their managers write about them.</p>
    </div>
    <div class="modal-foot"><button class="btn btn-primary" data-action="close-modal">Got it</button></div>`), 'modal-sm');
}

/* ============================================================
   POINT OF SALE
   ============================================================ */
function cartCount() {
  return session.cart.reduce((sum, item) => sum + item.qty, 0);
}

function cartTotals() {
  const subtotal = round2(session.cart.reduce((sum, item) => {
    return sum + cartLinePrice(item) * item.qty;
  }, 0));
  let discountAmount = 0;
  if (session.discount && Number(session.discount.value) > 0) {
    discountAmount = session.discount.type === 'percent'
      ? round2(subtotal * Number(session.discount.value) / 100)
      : round2(Math.min(Number(session.discount.value), subtotal));
    discountAmount = clamp(discountAmount, 0, subtotal);
  }
  const taxable = round2(Math.max(0, subtotal - discountAmount));
  const taxRate = Number(state.settings.taxRate) || 0;
  const tax = round2(taxable * taxRate / 100);
  const total = round2(taxable + tax);
  return { subtotal, discountAmount, taxRate, tax, total };
}

function renderPOS() {
  renderCategoryChips();
  renderProductGrid();
  renderCart();
}

function renderCategoryChips() {
  const q = posQuery.trim().toLowerCase();
  const matching = state.products.filter((p) => !q || productMatches(p, q));
  const chips = [
    `<button class="chip ${posCategory === 'all' ? 'active' : ''}" data-action="set-category" data-category="all">All <span class="chip-count">${matching.length}</span></button>`
  ];
  state.categories.forEach((c) => {
    const count = matching.filter((p) => p.categoryId === c.id).length;
    chips.push(`<button class="chip ${posCategory === c.id ? 'active' : ''}" data-action="set-category" data-category="${esc(c.id)}">${esc(c.name)} <span class="chip-count">${count}</span></button>`);
  });
  $('#categoryChips').innerHTML = chips.join('');
}

function productMatches(p, q) {
  return p.name.toLowerCase().includes(q) ||
    String(p.sku || '').toLowerCase().includes(q) ||
    categoryName(p.categoryId).toLowerCase().includes(q);
}

function filteredProducts() {
  const q = posQuery.trim().toLowerCase();
  return state.products.filter((p) => {
    if (posCategory !== 'all' && p.categoryId !== posCategory) return false;
    if (q && !productMatches(p, q)) return false;
    return true;
  });
}

function stockInfo(p) {
  if (p.stock === null || p.stock === undefined) return { text: '', out: false };
  const stock = Number(p.stock) || 0;
  if (stock <= 0) return { text: 'Sold out', out: true };
  if (stock <= 5) return { text: stock + ' left', out: false };
  return { text: '', out: false };
}

function renderProductGrid() {
  const grid = $('#productGrid');
  if (!grid) return;
  const list = filteredProducts();
  if (!list.length) {
    const hasProducts = state.products.length > 0;
    grid.innerHTML = `<div class="product-empty">
      <span class="empty-icon">${hasProducts ? '🔍' : '🍽️'}</span>
      <h3>${hasProducts ? 'No products found' : 'No products yet'}</h3>
      <p>${hasProducts ? 'Try a different search or category.' : (isManager() ? 'Add your first product to start selling.' : 'Ask your manager to add products.')}</p>
      ${hasProducts
        ? '<button class="btn btn-ghost btn-sm" data-action="clear-pos-search" style="margin-top:8px">Clear search</button>'
        : (isManager() ? `<button class="btn btn-primary btn-sm" data-action="product-add" style="margin-top:8px">${ICONS.plus} Add product</button>` : '')}
    </div>`;
    return;
  }
  grid.innerHTML = list.map((p) => {
    const stock = stockInfo(p);
    const out = p.stock !== null && p.stock !== undefined && Number(p.stock) <= 0;
    const variants = productVariants(p);
    const multi = variants.length > 1;
    const cupType = productCupType(p);
    const price = multi ? Math.min(...variants.map((v) => Number(v.price))) : Number(p.price) || 0;
    const sizeNote = multi ? variants.map((v) => v.label).join(' / ') : (cupType ? cupTypeLabel(cupType) + ' cup' : '');
    return `<button class="product-card${p.photo ? ' has-photo' : ''}" data-action="add-to-cart" data-id="${esc(p.id)}" ${out ? 'disabled' : ''} title="${multi ? 'Choose a size for ' + esc(p.name) : 'Add ' + esc(p.name)}">
      ${productThumbHTML('p-emoji', { photo: p.photo, emoji: p.emoji || '🛍️', color: p.color })}
      <span class="p-name">${esc(p.name)}</span>
      <span class="p-meta">
        <span class="p-price-stack">
          <span class="p-price">${multi ? '<span class="p-from">from</span> ' : ''}${money(price)}</span>
          ${sizeNote ? `<span class="p-sizes">${esc(sizeNote)}</span>` : ''}
        </span>
        ${stock.text ? `<span class="p-stock ${stock.out ? 'out' : ''}">${esc(stock.text)}</span>` : ''}
      </span>
      <span class="p-add">${ICONS.plus}</span>
    </button>`;
  }).join('');
}

function openSizePicker(productId) {
  const p = getProduct(productId);
  if (!p) { toast('Product no longer exists.', 'error'); return; }
  if (p.stock !== null && p.stock !== undefined && productQtyInCart(p.id) >= Number(p.stock)) {
    toast('All available stock for ' + p.name + ' is already in this order.', 'error');
    return;
  }
  const variants = productVariants(p);
  if (variants.length < 2) { addToCart(p.id); return; }
  const tracked = p.stock !== null && p.stock !== undefined;
  const available = tracked ? Math.max(0, Number(p.stock) - productQtyInCart(p.id)) : null;
  const options = variants.map((variant) => `
    <button class="size-choice" data-action="choose-size" data-id="${esc(p.id)}" data-variant="${esc(variant.id)}">
      <span class="size-letter">${esc(variant.label.slice(0, 1).toUpperCase())}</span>
      <span class="size-choice-info">
        <strong>${esc(variant.label)}</strong>
        <span>${money(variant.price)}</span>
      </span>
      <span class="size-choice-add">${ICONS.plus}</span>
    </button>`).join('');
  openModal(modalShell('Choose a size',
    `<div class="modal-body">
      <div class="size-product-head">
        ${productThumbHTML('p-emoji', { photo: p.photo, emoji: p.emoji || '🛍️', color: p.color })}
        <div><strong>${esc(p.name)}</strong><span>${available === null ? 'Made to order' : available + ' available'}</span></div>
      </div>
      <div class="size-picker">${options}</div>
      <p class="field-hint" style="margin-top:12px">Choose a size to add it to the current order.</p>
    </div>
    <div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">Cancel</button></div>`, '', { subtitle: p.name }),
    'modal-sm');
}

function addToCart(productId, variantId) {
  const p = getProduct(productId);
  if (!p) { toast('Product no longer exists.', 'error'); return false; }
  if (p.stock !== null && p.stock !== undefined && Number(p.stock) <= 0) {
    toast(p.name + ' is sold out.', 'error');
    return false;
  }
  const variant = productHasSizes(p) ? productVariant(p, variantId) : null;
  if (productHasSizes(p) && !variant) { openSizePicker(productId); return false; }
  const key = cartLineKey(p.id, variant ? variant.id : null);
  const existing = session.cart.find((i) => cartLineKey(i.productId, i.variantId) === key);
  const currentQty = productQtyInCart(p.id);
  if (p.stock !== null && p.stock !== undefined && currentQty >= Number(p.stock)) {
    toast('Only ' + p.stock + ' of ' + p.name + ' in stock.', 'error');
    return false;
  }
  if (existing) existing.qty += 1;
  else session.cart.push({ productId: p.id, variantId: variant ? variant.id : null, qty: 1 });
  saveCartSession();
  renderCart();
  return true;
}

function updateCartQty(key, delta) {
  const item = session.cart.find((i) => cartLineKey(i.productId, i.variantId) === key);
  if (!item) return;
  const p = getProduct(item.productId);
  if (delta > 0 && p && p.stock !== null && p.stock !== undefined && productQtyInCart(p.id) >= Number(p.stock)) {
    toast('Only ' + p.stock + ' of ' + p.name + ' in stock.', 'error');
    return;
  }
  item.qty += delta;
  if (item.qty <= 0) session.cart = session.cart.filter((i) => cartLineKey(i.productId, i.variantId) !== key);
  if (!session.cart.length) { session.discount = null; session.note = ''; }
  saveCartSession();
  renderCart();
}

function removeCartItem(key) {
  session.cart = session.cart.filter((i) => cartLineKey(i.productId, i.variantId) !== key);
  if (!session.cart.length) { session.discount = null; session.note = ''; }
  saveCartSession();
  renderCart();
}

function renderCart() {
  const list = $('#cartItems');
  const foot = $('#cartFoot');
  if (!list || !foot) return;
  const count = cartCount();
  const totals = cartTotals();
  $('#cartSub').textContent = 'Next receipt #' + nextOrderNumber() + (count ? ' · ' + count + ' item' + (count === 1 ? '' : 's') : '');
  const clearBtn = $('#clearCartBtn');
  if (clearBtn) clearBtn.disabled = session.cart.length === 0;

  if (!session.cart.length) {
    list.innerHTML = `<div class="cart-empty">
      <div class="cart-empty-icon">${ICONS.bag}</div>
      <h3>Your cart is empty</h3>
      <p>Tap a product to start an order. Scan a barcode or press <kbd>F2</kbd> to search.</p>
    </div>`;
  } else {
    list.innerHTML = session.cart.map((item) => {
      const p = getProduct(item.productId);
      if (!p) return '';
      const variant = cartLineVariant(item);
      const unitPrice = cartLinePrice(item);
      const key = cartLineKey(p.id, variant ? variant.id : null);
      const label = cartLineName(item);
      return `<div class="cart-item">
        ${productThumbHTML('ci-emoji', { photo: p.photo, emoji: p.emoji || '🛍️', color: p.color })}
        <div class="ci-info">
          <div class="ci-name">${esc(p.name)}${variant ? `<span class="ci-size">${esc(variant.label)}</span>` : ''}</div>
          <div class="ci-sub">${variant ? esc(variant.label) + ' · ' : ''}${money(unitPrice)} each</div>
        </div>
        <div class="ci-right">
          <div class="ci-line">${money(unitPrice * item.qty)}</div>
          <div class="ci-controls">
            <button data-action="cart-dec" data-id="${esc(key)}" aria-label="Decrease quantity of ${esc(label)}">${ICONS.minus}</button>
            <span class="ci-qty">${item.qty}</span>
            <button data-action="cart-inc" data-id="${esc(key)}" aria-label="Increase quantity of ${esc(label)}">${ICONS.plus}</button>
          </div>
        </div>
        <button class="ci-remove" data-action="cart-remove" data-id="${esc(key)}" aria-label="Remove ${esc(label)}">${ICONS.close}</button>
      </div>`;
    }).join('');
  }

  const discountRow = session.discount && totals.discountAmount > 0
    ? `<div class="discount-row">
        <span class="muted" style="font-size:12px">Discount ${session.discount.type === 'percent' ? '(' + session.discount.value + '%)' : ''}</span>
        <span class="discount-val">−${money(totals.discountAmount)}<button data-action="remove-discount" aria-label="Remove discount">${ICONS.close}</button></span>
      </div>`
    : (session.cart.length ? `<div class="discount-row"><button class="discount-link" data-action="open-discount">${ICONS.tag} Add discount</button><span></span></div>` : '');

  const noteRow = session.cart.length
    ? (session.note
      ? `<div class="order-note-row">
          <button type="button" class="order-note-body" data-action="open-note" title="Edit order note">
            <span class="order-note-icon">${ICONS.note}</span>
            <span class="order-note-text">${esc(session.note)}</span>
          </button>
          <button type="button" class="order-note-remove" data-action="remove-note" aria-label="Remove order note">${ICONS.close}</button>
        </div>`
      : `<div class="order-note-row empty"><button type="button" class="discount-link" data-action="open-note">${ICONS.note} Add order note</button></div>`)
    : '';

  const heldCount = (state.heldOrders || []).length;
  foot.innerHTML = `
    ${session.cart.length ? `
      <div class="summary-row"><span>Subtotal</span><strong>${money(totals.subtotal)}</strong></div>
      ${discountRow}
      ${noteRow}
      <div class="summary-row"><span>Tax (${totals.taxRate}%)</span><strong>${money(totals.tax)}</strong></div>
      <div class="summary-total"><span>Total</span><strong>${money(totals.total)}</strong></div>
      <div class="cart-secondary">
        <button type="button" class="btn btn-ghost btn-sm" data-action="save-order">${ICONS.note} Save order</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="held-orders">${ICONS.receipt} Held orders${heldCount ? ' (' + heldCount + ')' : ''}</button>
      </div>
      <button class="charge-btn" data-action="charge" ${count ? '' : 'disabled'}>
        <span class="charge-label"><span>Complete payment</span><strong>Charge order</strong></span>
        <span class="charge-right">${money(totals.total)}${ICONS.arrowRight}</span>
      </button>
      <p class="cart-hint"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> to charge</p>`
    : `<div class="summary-total" style="border-top:0;padding-top:0"><span>Total</span><strong>${money(0)}</strong></div>
       ${heldCount ? `<div class="cart-secondary"><button type="button" class="btn btn-ghost btn-sm" data-action="held-orders">${ICONS.receipt} Held orders (${heldCount})</button></div>` : ''}
       <button class="charge-btn" disabled>
         <span class="charge-label"><span>Complete payment</span><strong>Charge order</strong></span>
         <span class="charge-right">${money(0)}${ICONS.arrowRight}</span>
       </button>`}
  `;

  const fabCount = $('#cartFabCount');
  if (fabCount) fabCount.textContent = count;
  const fabTotal = $('#cartFabTotal');
  if (fabTotal) fabTotal.textContent = money(totals.total);
  const fab = $('#cartFab');
  if (fab) fab.style.visibility = session.cart.length ? 'visible' : 'hidden';
}

/* ---------- held orders (save before checkout) ---------- */
function heldOrderTotals(held) {
  let subtotal = 0;
  (held.items || []).forEach((item) => {
    const p = getProduct(item.productId);
    if (!p) return;
    const variant = productVariant(p, item.variantId);
    const price = variant ? Number(variant.price) : Number(p.price) || 0;
    subtotal += price * item.qty;
  });
  subtotal = round2(subtotal);
  let discountAmount = 0;
  if (held.discount && Number(held.discount.value) > 0) {
    discountAmount = held.discount.type === 'percent'
      ? round2(subtotal * Number(held.discount.value) / 100)
      : Math.min(subtotal, Number(held.discount.value) || 0);
  }
  const taxable = round2(Math.max(0, subtotal - discountAmount));
  const tax = round2(taxable * (Number(state.settings.taxRate) || 0) / 100);
  return {
    subtotal,
    discountAmount,
    tax,
    total: round2(taxable + tax),
    count: (held.items || []).reduce((sum, i) => sum + i.qty, 0)
  };
}

function openSaveOrder() {
  if (!session.cart.length) { toast('Add something to the order first.', 'error'); return; }
  const totals = cartTotals();
  openModal(modalShell('Save order for later', `
    <form data-form="hold-order">
      <div class="modal-body">
        <div class="form-stack">
          <p class="field-hint" style="margin:0">Keeps this order so you can finish it after the customer pays. Stock is not reserved until checkout.</p>
          <div class="hold-summary">
            <span>${cartCount()} item${cartCount() === 1 ? '' : 's'}</span>
            <strong>${money(totals.total)}</strong>
          </div>
          <div class="field">
            <label for="holdNote">Note <span class="field-hint" style="font-weight:400">(optional)</span></label>
            <textarea class="textarea" id="holdNote" name="note" rows="2" maxlength="200" placeholder="e.g. Table 3 — waiting to pay">${esc(session.note || '')}</textarea>
          </div>
          <p class="form-error" id="holdError"></p>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${ICONS.check} Save order</button>
      </div>
    </form>`), 'modal-sm');
}

function saveHeldOrder(form) {
  const note = String(new FormData(form).get('note') || '').trim().slice(0, 200);
  const held = {
    id: uid('hold'),
    createdAt: new Date().toISOString(),
    note,
    items: session.cart.map((i) => ({ productId: i.productId, variantId: i.variantId || null, qty: i.qty })),
    discount: session.discount ? { ...session.discount } : null,
    staff: session.staff ? { id: session.staff.id, name: session.staff.name } : null
  };
  state.heldOrders.push(held);
  const saved = persistState();
  if (!saved) {
    state.heldOrders = state.heldOrders.filter((h) => h.id !== held.id);
    const err = $('#holdError');
    if (err) err.textContent = 'Could not save the order. Check this phone\'s storage and try again.';
    return;
  }
  session.cart = [];
  session.discount = null;
  session.note = '';
  storage.sessionRemove(CART_KEY);
  closeModal();
  renderPOS();
  toast('Order saved — find it in Held orders', 'success');
}

function openHeldOrders() {
  const list = (state.heldOrders || []).slice().reverse();
  openModal(modalShell('Held orders', `
    <div class="modal-body">
      ${list.length ? `<div class="held-list">${list.map((held) => {
        const totals = heldOrderTotals(held);
        return `<div class="held-row">
          <div class="held-main">
            <strong>${totals.count} item${totals.count === 1 ? '' : 's'} · ${money(totals.total)}</strong>
            <span class="held-meta">${esc(held.staff ? held.staff.name : 'Staff')} · ${esc(formatDateTime(held.createdAt))}</span>
            ${held.note ? `<span class="held-note">${ICONS.note} ${esc(held.note)}</span>` : ''}
          </div>
          <div class="held-actions">
            <button type="button" class="btn btn-soft btn-sm" data-action="resume-order" data-id="${esc(held.id)}">Resume</button>
            <button type="button" class="row-btn danger" data-action="delete-held-order" data-id="${esc(held.id)}" title="Delete saved order" aria-label="Delete saved order">${ICONS.trash}</button>
          </div>
        </div>`;
      }).join('')}</div>` : `<div class="mini-empty">No saved orders yet.<br>Build an order and tap <b>Save order</b>.</div>`}
    </div>
    <div class="modal-foot"><button class="btn btn-primary" data-action="close-modal">Done</button></div>`), 'modal-md');
}

function resumeHeldOrder(id) {
  const held = (state.heldOrders || []).find((h) => h.id === id);
  if (!held) { toast('That saved order no longer exists.', 'error'); return; }
  const doResume = () => {
    session.cart = held.items.flatMap((item) => {
      const p = getProduct(item.productId);
      if (!p) return [];
      let variantId = null;
      if (productHasSizes(p)) {
        const variant = productVariant(p, item.variantId);
        if (!variant) return [];
        variantId = variant.id;
      }
      return [{ productId: item.productId, variantId, qty: clamp(Math.floor(item.qty), 1, 99) }];
    });
    session.discount = held.discount ? { ...held.discount } : null;
    session.note = held.note || '';
    state.heldOrders = state.heldOrders.filter((h) => h.id !== id);
    persistState();
    saveCartSession();
    closeModal();
    renderPOS();
    openCart();
    toast('Order resumed', 'success');
  };
  if (session.cart.length) {
    confirmDialog({
      title: 'Replace the current order?',
      message: 'Resuming this saved order will replace the items in your current order.',
      confirmText: 'Resume order',
      danger: false,
      onConfirm: doResume
    });
  } else {
    doResume();
  }
}

function deleteHeldOrder(id) {
  const held = (state.heldOrders || []).find((h) => h.id === id);
  if (!held) return;
  confirmDialog({
    title: 'Delete this saved order?',
    message: 'The saved order' + (held.note ? ' <b>“' + esc(held.note) + '”</b>' : '') + ' will be removed. This cannot be undone.',
    confirmText: 'Delete order',
    onConfirm: () => {
      state.heldOrders = state.heldOrders.filter((h) => h.id !== id);
      persistState();
      openHeldOrders();
      toast('Saved order deleted', 'info');
    }
  });
}

function openCart() {
  $('#cartPanel').classList.add('open');
  $('#cartBackdrop').classList.add('show');
  document.body.classList.add('cart-open');
}
function closeCart(instant) {
  $('#cartPanel').classList.remove('open');
  $('#cartBackdrop').classList.remove('show');
  document.body.classList.remove('cart-open');
  if (instant) { /* transition handles the rest */ }
}

function requestClearCart() {
  if (!session.cart.length) return;
  confirmDialog({
    title: 'Clear this order?',
    message: 'This removes all <b>' + cartCount() + '</b> item(s), any discount and the order note from the current order.',
    confirmText: 'Clear order',
    onConfirm: () => {
      session.cart = [];
      session.discount = null;
      session.note = '';
      saveCartSession();
      renderCart();
      toast('Order cleared', 'info');
    }
  });
}

function handleSearchEnter() {
  const input = $('#productSearch');
  const raw = input.value.trim().toLowerCase();
  if (!raw) return;
  const skuMatch = state.products.find((p) => String(p.sku || '').toLowerCase() === raw);
  const list = filteredProducts();
  const target = skuMatch || list[0];
  if (!target) { toast('No product matched “' + input.value.trim() + '”.', 'error'); return; }
  const wasOut = target.stock !== null && target.stock !== undefined && Number(target.stock) <= 0;
  if (productHasSizes(target)) {
    if (wasOut) toast(target.name + ' is sold out.', 'error');
    else openSizePicker(target.id);
    return;
  }
  addToCart(target.id);
  if (!wasOut) {
    input.value = '';
    posQuery = '';
    renderCategoryChips();
    renderProductGrid();
    input.focus();
  }
}

/* ---------- discounts ---------- */
function openDiscount() {
  if (!session.cart.length) return;
  const totals = cartTotals();
  discountCtx = {
    type: session.discount ? session.discount.type : 'percent',
    value: session.discount ? Number(session.discount.value) : 10
  };
  const preview = session.discount ? totals.discountAmount : round2(totals.subtotal * 10 / 100);
  openModal(modalShell('Add a discount', `
    <div class="modal-body">
      <div class="form-stack">
        <div class="field">
          <label>Discount type</label>
          <div class="discount-toggle">
            <button type="button" class="${discountCtx.type === 'percent' ? 'active' : ''}" data-action="discount-type" data-type="percent">Percentage</button>
            <button type="button" class="${discountCtx.type === 'amount' ? 'active' : ''}" data-action="discount-type" data-type="amount">Fixed amount</button>
          </div>
        </div>
        <div class="field">
          <label for="discountValue">${discountCtx.type === 'percent' ? 'Percent off' : 'Amount off'}</label>
          <div class="input-affix ${discountCtx.type === 'percent' ? 'suffix' : ''}">
            <span class="affix ${discountCtx.type === 'percent' ? 'suffix' : ''}">${discountCtx.type === 'percent' ? '%' : esc(state.settings.currency)}</span>
            <input class="input" id="discountValue" type="number" min="0" step="${discountCtx.type === 'percent' ? '1' : '0.01'}" max="${discountCtx.type === 'percent' ? '100' : totals.subtotal}" value="${discountCtx.value}" autofocus />
          </div>
          <p class="field-hint">Order subtotal is ${money(totals.subtotal)}.</p>
        </div>
        <div class="discount-preview"><span>Discount</span><strong id="discountPreview">−${money(preview)}</strong></div>
      </div>
    </div>
    <div class="modal-foot">
      ${session.discount ? '<button class="btn btn-ghost" data-action="remove-discount-modal" style="margin-right:auto">Remove</button>' : ''}
      <button class="btn btn-ghost" data-action="close-modal">Cancel</button>
      <button class="btn btn-primary" data-action="apply-discount">Apply discount</button>
    </div>`), 'modal-sm');
}

function updateDiscountPreview() {
  const input = $('#discountValue');
  const preview = $('#discountPreview');
  if (!input || !preview || !discountCtx) return;
  const totals = cartTotals();
  let val = Number(input.value) || 0;
  let amount = discountCtx.type === 'percent' ? round2(totals.subtotal * val / 100) : round2(Math.min(val, totals.subtotal));
  amount = clamp(amount, 0, totals.subtotal);
  preview.textContent = '−' + money(amount);
}

function setDiscountType(type) {
  if (!discountCtx) return;
  discountCtx.type = type === 'amount' ? 'amount' : 'percent';
  const buttons = $$('.discount-toggle button');
  buttons.forEach((b) => b.classList.toggle('active', b.dataset.type === discountCtx.type));
  const label = document.querySelector('label[for="discountValue"]');
  if (label) label.textContent = discountCtx.type === 'percent' ? 'Percent off' : 'Amount off';
  const wrap = document.querySelector('.input-affix');
  const affix = document.querySelector('.input-affix .affix');
  if (wrap) wrap.classList.toggle('suffix', discountCtx.type === 'percent');
  if (affix) {
    affix.textContent = discountCtx.type === 'percent' ? '%' : (state.settings.currency || '$');
    affix.classList.toggle('suffix', discountCtx.type === 'percent');
  }
  const input = $('#discountValue');
  if (input) {
    input.step = discountCtx.type === 'percent' ? '1' : '0.01';
    input.value = discountCtx.type === 'percent' ? (Number(discountCtx.value) || 10) : (Number(discountCtx.value) || 1);
  }
  updateDiscountPreview();
}

function applyDiscount() {
  const input = $('#discountValue');
  if (!input || !discountCtx) return;
  const totals = cartTotals();
  let value = Number(input.value);
  if (!Number.isFinite(value) || value <= 0) { toast('Enter a discount greater than zero.', 'error'); return; }
  if (discountCtx.type === 'percent' && value > 100) { toast('Percentage cannot be more than 100%.', 'error'); return; }
  if (discountCtx.type === 'amount' && value > totals.subtotal) { toast('Discount cannot be more than the subtotal.', 'error'); return; }
  value = discountCtx.type === 'percent' ? round2(value) : round2(value);
  session.discount = { type: discountCtx.type, value };
  discountCtx = null;
  saveCartSession();
  closeModal();
  renderCart();
  toast('Discount applied', 'success');
}

function removeDiscount() {
  session.discount = null;
  discountCtx = null;
  saveCartSession();
  if (!$('#modalRoot').hidden) closeModal();
  renderCart();
  toast('Discount removed', 'info');
}

/* ---------- order notes ---------- */
function openOrderNote() {
  if (!session.cart.length) return;
  const existing = session.note || '';
  openModal(modalShell('Order note', `
    <form data-form="order-note">
      <div class="modal-body">
        <div class="form-stack">
          <div class="field">
            <label for="orderNoteInput">Note for this order</label>
            <textarea class="textarea" id="orderNoteInput" rows="4" maxlength="200" placeholder="e.g. No sugar, extra hot · Customer picks up at 3pm" autofocus>${esc(existing)}</textarea>
            <p class="field-hint">Printed on the receipt and shown in sales history and CSV exports. Up to 200 characters.</p>
          </div>
        </div>
      </div>
      <div class="modal-foot">
        ${existing ? '<button type="button" class="btn btn-ghost" data-action="remove-note" style="margin-right:auto">Remove</button>' : ''}
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${ICONS.note} Save note</button>
      </div>
    </form>`), 'modal-sm');
}

function saveOrderNote(form) {
  const input = $('#orderNoteInput');
  const value = input ? input.value.trim().slice(0, 200) : '';
  session.note = value;
  saveCartSession();
  closeModal();
  renderCart();
  toast(value ? 'Order note saved' : 'Order note removed', value ? 'success' : 'info');
}

function removeOrderNote() {
  session.note = '';
  saveCartSession();
  if (!$('#modalRoot').hidden) closeModal();
  renderCart();
  toast('Order note removed', 'info');
}

/* ============================================================
   PAYMENT
   ============================================================ */
function openPayment() {
  if (!session.cart.length) { toast('Add a product first.', 'error'); return; }
  const totals = cartTotals();
  if (totals.total <= 0) { toast('Order total must be greater than zero.', 'error'); return; }
  const count = cartCount();
  paymentCtx = { method: 'cash', tender: '', totals };
  const items = session.cart.map((item) => {
    const p = getProduct(item.productId);
    return p ? { name: cartLineName(item), qty: item.qty, total: round2(cartLinePrice(item) * item.qty) } : null;
  }).filter(Boolean);
  const methods = `
    <div class="pay-methods">
      <button class="pay-method active" data-action="pay-method" data-method="cash">
        <span class="pay-method-icon">${ICONS.cash}</span>
        <span><strong>Cash</strong><span>Take cash payment</span></span>
      </button>
      <button class="pay-method" data-action="pay-method" data-method="card">
        <span class="pay-method-icon">${ICONS.card}</span>
        <span><strong>Card</strong><span>Terminal / tap to pay</span></span>
      </button>
      <button class="pay-method" data-action="pay-method" data-method="aba">
        <span class="pay-method-icon">${ICONS.aba}</span>
        <span><strong>ABA</strong><span>ABA Pay / transfer</span></span>
      </button>
    </div>`;
  const summary = `
    <aside class="pay-summary">
      <div class="pay-summary-head">Order summary</div>
      <div class="pay-summary-items">
        ${items.map((i) => `<div class="pay-summary-item"><span>${i.qty} × ${esc(i.name)}</span><b>${money(i.total)}</b></div>`).join('')}
      </div>
      ${session.note ? `<div class="pay-summary-note"><span class="pay-summary-note-label">${ICONS.note} Note</span><p>${esc(session.note)}</p></div>` : ''}
      <div class="pay-mini-row"><span>Subtotal</span><strong>${money(totals.subtotal)}</strong></div>
      ${totals.discountAmount > 0 ? `<div class="pay-mini-row"><span>Discount</span><strong style="color:var(--success)">−${money(totals.discountAmount)}</strong></div>` : ''}
      <div class="pay-mini-row"><span>Tax (${totals.taxRate}%)</span><strong>${money(totals.tax)}</strong></div>
      <div class="pay-summary-total"><div class="pay-mini-row"><span>Total due</span><strong>${money(totals.total)}</strong></div></div>
    </aside>`;
  const cashPanel = `
    <div id="cashPanel">
      <div class="tender-label"><span>Cash received</span><button class="ghost-btn" data-action="tender-clear">Clear</button></div>
      <div class="tender-display" id="tenderDisplay">${money(0)}</div>
      <div class="quick-cash" id="quickCash">${quickCashButtons(totals.total)}</div>
      <div class="pay-keypad">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-action="tender-key" data-key="${n}">${n}</button>`).join('')}
        <button data-action="tender-key" data-key=".">.</button>
        <button data-action="tender-key" data-key="0">0</button>
        <button class="pay-key-action" data-action="tender-key" data-key="back" aria-label="Backspace">${ICONS.backspace}</button>
      </div>
      <div class="change-box" id="changeBox"><span>Change due</span><strong>${money(0)}</strong></div>
    </div>`;
  const cardPanel = `
    <div id="cardPanel" hidden>
      <div class="card-panel">
        <div class="card-visual">
          <span class="cv-chip"></span>
          <div class="cv-num">•••• •••• •••• 4242</div>
          <div class="cv-foot"><span>MN PAY</span><span>Credit / Debit</span></div>
        </div>
        <div class="card-hint">${ICONS.card}<span>Ask the customer to tap, insert or swipe their card on your card terminal. Once the terminal approves the payment, confirm below.</span></div>
      </div>
    </div>`;
  const abaPanel = `
    <div id="abaPanel" hidden>
      <div class="aba-panel">
        <div class="aba-visual">
          <div class="aba-top"><span class="aba-wordmark">ABA</span><span class="aba-pay-tag">PAY</span></div>
          <div class="aba-qr">${ICONS.aba}</div>
          <span class="aba-scan">Scan with ABA Pay to collect ${money(totals.total)}</span>
        </div>
        <div class="card-hint">${ICONS.check}<span>Ask the customer to scan the QR or send an ABA transfer. Once the payment shows as received in your ABA app, confirm the sale below.</span></div>
      </div>
    </div>`;

  openModal(`
    <div class="modal-head">
      <div>
        <p class="eyebrow">Checkout</p>
        <h2>Take payment</h2>
        <p>Order #${esc(nextOrderNumber())} · ${count} item${count === 1 ? '' : 's'}</p>
      </div>
      <div style="display:flex;align-items:flex-start;gap:12px">
        <div class="pay-due"><span>Amount due</span><strong>${money(totals.total)}</strong></div>
        <button class="modal-close" data-action="close-modal" aria-label="Close">${ICONS.close}</button>
      </div>
    </div>
    ${methods}
    <div class="pay-content">
      ${summary}
      <section class="pay-panel">
        ${cashPanel}
        ${cardPanel}
        ${abaPanel}
      </section>
    </div>
    <div class="modal-foot">
      <button class="btn btn-ghost" data-action="close-modal">Cancel</button>
      <button class="btn btn-primary btn-lg pay-confirm-btn" data-action="confirm-payment" id="confirmPayBtn" disabled>Complete sale · ${money(totals.total)}</button>
    </div>`, 'modal-xl');
  updatePaymentUI();
}

function quickCashButtons(total) {
  const values = [total];
  [5, 10, 20].forEach((step) => {
    const v = Math.ceil((total + 0.001) / step) * step;
    if (!values.some((x) => Math.abs(x - v) < 0.005)) values.push(v);
  });
  if (total < 100) values.push(100);
  const unique = [];
  values.forEach((v) => {
    if (v >= total - 0.005 && !unique.some((x) => Math.abs(x - v) < 0.005) && unique.length < 4) unique.push(round2(v));
  });
  return unique.map((v, i) => `<button data-action="quick-tender" data-value="${v.toFixed(2)}">${i === 0 ? 'Exact · ' : ''}${money(v)}</button>`).join('');
}

function selectPaymentMethod(method) {
  if (!paymentCtx) return;
  paymentCtx.method = method === 'card' ? 'card' : method === 'aba' ? 'aba' : 'cash';
  $$('.pay-method').forEach((b) => b.classList.toggle('active', b.dataset.method === paymentCtx.method));
  [['cash', '#cashPanel'], ['card', '#cardPanel'], ['aba', '#abaPanel']].forEach(([key, sel]) => {
    const panel = $(sel);
    if (panel) panel.hidden = paymentCtx.method !== key;
  });
  updatePaymentUI();
}

function pressTender(key) {
  if (!paymentCtx || paymentCtx.method !== 'cash') return;
  let t = paymentCtx.tender;
  if (key === 'back') t = t.slice(0, -1);
  else if (key === '.') {
    if (!t.includes('.')) t = t ? t + '.' : '0.';
  } else if (/^\d$/.test(key)) {
    if (t.includes('.')) {
      const decimals = t.split('.')[1] || '';
      if (decimals.length >= 2) return;
    }
    if (t.replace('.', '').length >= 7) return;
    if (t === '0') t = key;
    else t += key;
  }
  paymentCtx.tender = t;
  updatePaymentUI();
}

function setTender(value) {
  if (!paymentCtx) return;
  paymentCtx.tender = Number(value).toFixed(2);
  updatePaymentUI();
}

function updatePaymentUI() {
  if (!paymentCtx) return;
  const isCash = paymentCtx.method === 'cash';
  const tenderVal = Number(paymentCtx.tender) || 0;
  const total = paymentCtx.totals.total;
  const display = $('#tenderDisplay');
  const changeBox = $('#changeBox');
  const confirm = $('#confirmPayBtn');
  if (display) {
    display.textContent = money(tenderVal);
    display.classList.toggle('paid', tenderVal >= total);
  }
  if (changeBox) {
    const change = round2(tenderVal - total);
    const ready = tenderVal >= total;
    let label = 'Change due';
    let value = money(0);
    if (tenderVal <= 0) {
      label = 'Cash received';
    } else if (!ready) {
      label = 'Remaining';
      value = money(round2(total - tenderVal));
    } else if (Math.abs(change) < 0.005) {
      label = 'Exact payment';
    } else {
      value = money(change);
    }
    changeBox.classList.toggle('ready', ready);
    changeBox.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
  }
  if (confirm) {
    const ok = !isCash || tenderVal >= total - 0.005;
    confirm.disabled = !ok;
    confirm.textContent = 'Complete sale · ' + money(total);
  }
}

function completeSale() {
  if (!paymentCtx) return;
  const totals = cartTotals();
  if (!session.cart.length) { closeModal(); toast('Order is empty.', 'error'); return; }
  const isCash = paymentCtx.method === 'cash';
  const tenderVal = round2(Number(paymentCtx.tender) || 0);
  if (isCash && tenderVal < totals.total - 0.005) {
    toast('Cash received is less than the total.', 'error');
    return;
  }
  for (const [productId, qty] of cartStockRequirements()) {
    const p = getProduct(productId);
    if (!p) { toast('A product in this order no longer exists.', 'error'); renderCart(); return; }
    if (p.stock !== null && p.stock !== undefined && qty > Number(p.stock)) {
      toast('Not enough stock for ' + p.name + '.', 'error');
      return;
    }
  }

  const items = session.cart.map((item) => {
    const p = getProduct(item.productId);
    const variant = cartLineVariant(item);
    return {
      productId: p.id,
      name: p.name,
      variantId: variant ? variant.id : null,
      variantLabel: variant ? variant.label : null,
      cupType: productCupType(p) || null,
      emoji: p.emoji || '🛍️',
      price: round2(cartLinePrice(item)),
      qty: item.qty,
      color: p.color
    };
  });
  const number = nextOrderNumber();
  const discount = session.discount ? { ...session.discount } : null;
  const cloudConnected = Boolean(CLOUD_ENABLED && cloudSession && syncStarted);
  const order = {
    id: uid('ord'),
    number,
    createdAt: new Date().toISOString(),
    items,
    subtotal: totals.subtotal,
    discount,
    discountAmount: totals.discountAmount,
    taxRate: totals.taxRate,
    tax: totals.tax,
    total: totals.total,
    currency: state.settings.currency || '$',
    note: session.note || '',
    payment: isCash
      ? { method: 'cash', tendered: tenderVal, change: round2(tenderVal - totals.total) }
      : { method: paymentCtx.method === 'aba' ? 'aba' : 'card' },
    staff: { id: session.staff.id, name: session.staff.name },
    store: {
      name: state.settings.storeName,
      address: state.settings.address,
      phone: state.settings.phone,
      footer: state.settings.receiptFooter
    },
    refunded: false,
    refundedAt: null,
    syncPending: cloudConnected ? true : undefined
  };

  const salesBefore = todayNetSales();
  items.forEach((item) => {
    const p = getProduct(item.productId);
    if (p && p.stock !== null && p.stock !== undefined) {
      p.stock = Math.max(0, Number(p.stock) - item.qty);
    }
  });
  state.orders.push(order);
  state.counters.nextOrder = number + 1;
  maybeCelebrateTarget(salesBefore, todayNetSales());

  if (cloudConnected) {
    suppressDiffDepth += 1;
    persistState();
    suppressDiffDepth -= 1;
    syncBaseState = jsonClone(state);
  } else {
    persistState();
  }

  if (cloudConnected) {
    pendingQueue.push({
      kind: 'checkout',
      opId: newOpId(),
      payload: {
        orderId: order.id,
        createdAt: order.createdAt,
        items: items.map((item) => ({ productId: item.productId, variantId: item.variantId, qty: item.qty, name: item.name, price: item.price, emoji: item.emoji, color: item.color })),
        discount,
        payment: isCash ? { method: 'cash', tendered: tenderVal } : { method: order.payment.method },
        staff: { id: session.staff.id, name: session.staff.name },
        note: order.note
      }
    });
    saveSyncState();
    scheduleSync(120);
    updateSyncUi('pending');
  }

  session.cart = [];
  session.discount = null;
  session.note = '';
  paymentCtx = null;
  storage.sessionRemove(CART_KEY);
  closeModal();
  renderPOS();
  pendingReceipt = order;
  openReceipt(order, { afterSale: true });
  toast(cloudConnected ? 'Sale queued — syncing with the shared store…' : 'Sale #' + number + ' completed', 'success');
}

/* ============================================================
   RECEIPTS
   ============================================================ */
function receiptHTML(order, opts = {}) {
  const sym = order.currency || state.settings.currency || '$';
  const store = order.store || { name: state.settings.storeName, address: state.settings.address, phone: state.settings.phone, footer: state.settings.receiptFooter };
  const payment = order.payment || { method: 'card' };
  const layoutRaw = opts.layout !== undefined ? opts.layout : state.settings.receiptLayout;
  const layout = layoutRaw === 'compact' || layoutRaw === 'detailed' ? layoutRaw : 'standard';
  const showLogo = opts.showLogo !== undefined ? opts.showLogo : state.settings.receiptShowLogo !== false;
  const logoHTML = cleanProductPhoto(state.settings.logo)
    ? `<div class="receipt-logo has-photo"><img src="${esc(state.settings.logo)}" alt="" /></div>`
    : `<div class="receipt-logo">${esc(initials(store.name).slice(0, 1) || 'N')}</div>`;
  return `<div class="receipt-paper receipt-layout-${layout}">
    ${order.refunded ? `<div class="receipt-refunded"><span>Refunded</span></div>` : ''}
    <div class="receipt-brand">
      ${showLogo ? logoHTML : ''}
      <h3>${esc(store.name || 'My Store')}</h3>
      <p>${esc(store.address || '')}${store.phone ? '\n' + esc(store.phone) : ''}</p>
    </div>
    <div class="receipt-meta">
      <div><b>Receipt #${esc(order.number)}</b>${esc(formatDateTime(order.createdAt))}</div>
      <div class="right"><b>${esc(order.staff ? order.staff.name : 'Staff')}</b>${esc(paymentLabel(payment.method))} payment</div>
    </div>
    <div class="receipt-lines">
      ${order.items.map((item) => `<div class="receipt-line">
        <span class="rl-name">${esc(orderItemLabel(item))} <span class="rl-qty">× ${item.qty}</span>${layout === 'detailed' ? ` <span class="rl-unit">@ ${money(item.price, sym)}</span>` : ''}</span>
        <b>${money(item.price * item.qty, sym)}</b>
      </div>`).join('')}
    </div>
    <div class="receipt-totals">
      <div class="receipt-total-row"><span>Subtotal</span><span>${money(order.subtotal, sym)}</span></div>
      ${Number(order.discountAmount) > 0 ? `<div class="receipt-total-row"><span>Discount${order.discount && order.discount.type === 'percent' ? ' (' + order.discount.value + '%)' : ''}</span><span>−${money(order.discountAmount, sym)}</span></div>` : ''}
      <div class="receipt-total-row"><span>Tax (${order.taxRate}%)</span><span>${money(order.tax, sym)}</span></div>
      <div class="receipt-total-row grand"><span>Total</span><span>${money(order.total, sym)}</span></div>
    </div>
    ${order.note ? `<div class="receipt-note"><span>Order note</span><p>${esc(order.note)}</p></div>` : ''}
    <div class="receipt-pay">
      ${payment.method === 'cash'
        ? `<div class="rp-row"><span>Cash received</span><b>${money(payment.tendered, sym)}</b></div><div class="rp-row"><span>Change</span><b>${money(payment.change, sym)}</b></div>`
        : `<div class="rp-row"><span>Payment method</span><b>${esc(paymentLabel(payment.method))}</b></div>`}
      ${order.paymentConfirmed ? `<div class="rp-row"><span>Payment received ✓</span><b>${esc(formatDateTime(order.paymentConfirmed.at))}</b></div>` : ''}
      ${Array.isArray(order.edits) && order.edits.length
        ? `<div class="rp-row"><span>Edited ${esc(formatDateTime(order.edits[order.edits.length - 1].at))}</span><b>${esc(order.edits[order.edits.length - 1].by ? order.edits[order.edits.length - 1].by.name : 'Head manager')}</b></div>`
        : ''}
      ${order.refunded ? `<div class="rp-row"><span>Refunded</span><b>${esc(order.refundedAt ? formatDateTime(order.refundedAt) : 'Yes')}</b></div>` : ''}
    </div>
    <div class="receipt-foot">
      <div class="rf-thanks">Thank you!</div>
      ${esc(store.footer || '')}
    </div>
  </div>`;
}

function sampleReceiptOrder() {
  const staff = session.staff || state.staff[0] || { id: 'demo', name: 'Staff' };
  const items = [
    { productId: 'demo-1', name: 'Iced Latte', variantLabel: 'Large', emoji: '🥤', price: 4.5, qty: 2, color: '#0ea5e9' },
    { productId: 'demo-2', name: 'Croissant', variantLabel: null, emoji: '🥐', price: 3.25, qty: 1, color: '#f59e0b' }
  ];
  const subtotal = round2(items.reduce((sum, i) => sum + i.price * i.qty, 0));
  const discountAmount = 1.25;
  const taxRate = Number(state.settings.taxRate) || 0;
  const tax = round2((subtotal - discountAmount) * taxRate / 100);
  const total = round2(subtotal - discountAmount + tax);
  const tendered = Math.ceil(total / 5) * 5;
  return {
    id: 'ord_preview',
    number: 1042,
    createdAt: new Date().toISOString(),
    items,
    subtotal,
    discount: { type: 'amount', value: 1.25 },
    discountAmount,
    taxRate,
    tax,
    total,
    currency: state.settings.currency,
    note: 'No sugar, extra ice',
    payment: { method: 'cash', tendered, change: round2(tendered - total) },
    staff: { id: staff.id, name: staff.name },
    store: { name: state.settings.storeName, address: state.settings.address, phone: state.settings.phone, footer: state.settings.receiptFooter },
    refunded: false,
    refundedAt: null
  };
}

function updateReceiptPreview() {
  const el = $('#receiptPreview');
  if (!el) return;
  const layoutEl = $('#setReceiptLayout');
  const logoEl = $('#setReceiptShowLogo');
  el.innerHTML = receiptHTML(sampleReceiptOrder(), {
    layout: layoutEl ? layoutEl.value : state.settings.receiptLayout,
    showLogo: logoEl ? logoEl.checked : state.settings.receiptShowLogo
  });
}

function openReceipt(order, opts = {}) {
  if (!order) return;
  pendingReceipt = order;
  const actions = `
    <div class="receipt-actions">
      <button class="btn btn-ghost" data-action="print-receipt" title="Print to any printer set up on this device (Wi-Fi, USB or AirPrint)">${ICONS.print} Print receipt</button>
      ${isHeadManager() && !order.refunded ? `<button class="btn btn-ghost" data-action="edit-order" data-id="${esc(order.id)}">${ICONS.edit} Edit order</button>` : ''}
      ${bluetoothPrintSupported() ? `<button class="btn btn-ghost" data-action="print-bluetooth" title="Send the receipt directly to a Bluetooth receipt printer">${ICONS.print} Bluetooth</button>` : ''}
      ${!opts.afterSale && !order.refunded ? `<button class="btn btn-danger" data-action="refund-order" data-id="${esc(order.id)}">${ICONS.refund} Refund</button>` : ''}
      <button class="btn btn-primary" data-action="close-modal">${opts.afterSale ? 'New sale' : 'Close'}</button>
    </div>
    <p class="receipt-print-hint">${bluetoothPrintSupported()
      ? 'Wi-Fi and USB printers print from the normal dialog. Bluetooth prints straight to a receipt printer.'
      : isAppleMobile()
        ? 'On iPhone/iPad, use a Wi-Fi printer with AirPrint in the print dialog. For a Bluetooth receipt printer, open MN POS in the Bluefy browser.'
        : 'Wi-Fi, USB and AirPrint printers print from the normal dialog.'}</p>`;
  const success = opts.afterSale
    ? `<div class="receipt-success"><span class="rs-icon">${ICONS.check}</span><div><strong>Payment received — ${money(order.total, order.currency)}</strong><span>${order.syncPending ? 'Sending to the shared store… the final receipt number will be confirmed once it syncs.' : 'Sale #' + esc(order.number) + ' is complete. You can print the receipt below.'}</span></div></div>`
    : '';
  openModal(success + `<div class="receipt-scroll">${receiptHTML(order)}</div>` + actions, 'receipt-modal');
}

function printReceipt() {
  if (!pendingReceipt) return;
  $('#printRoot').innerHTML = receiptHTML(pendingReceipt);
  window.print();
}

/* ---------- Bluetooth receipt printing (ESC/POS) ---------- */
function bluetoothPrintSupported() {
  return typeof navigator !== 'undefined' && !!navigator.bluetooth;
}
function isAppleMobile() {
  if (typeof navigator === 'undefined') return false;
  const ua = String(navigator.userAgent || '');
  return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

const ESCPOS_ASCII_MAP = {
  '៛': 'R', '€': 'EUR', '£': 'GBP', '¥': 'Y', '₫': 'D', '−': '-', '×': 'x', '·': '.',
  '→': '>', '“': '"', '”': '"', '‘': "'", '’': "'", '…': '...', '—': '-', '–': '-', '•': '*'
};
function escPosText(text) {
  return String(text == null ? '' : text)
    .replace(/\r\n?/g, '\n')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E\n]/g, (ch) => (ESCPOS_ASCII_MAP[ch] !== undefined ? ESCPOS_ASCII_MAP[ch] : '?'));
}
function escPosWrap(text, width) {
  const out = [];
  String(text).split('\n').forEach((paragraph) => {
    let line = '';
    paragraph.split(/\s+/).forEach((word) => {
      while (word.length > width) {
        if (line) { out.push(line); line = ''; }
        out.push(word.slice(0, width));
        word = word.slice(width);
      }
      if (!line) line = word;
      else if ((line + ' ' + word).length <= width) line += ' ' + word;
      else { out.push(line); line = word; }
    });
    out.push(line);
  });
  return out;
}
function escPosPad(left, right, width) {
  const l = String(left);
  const r = String(right);
  const gap = Math.max(1, width - l.length - r.length);
  return l + ' '.repeat(gap) + r;
}

// Builds raw ESC/POS bytes for a receipt. width = 32 (58 mm) or 48 (80 mm).
function buildEscPosReceipt(order, width) {
  const w = width === 48 ? 48 : 32;
  const bytes = [];
  const push = (...b) => bytes.push(...b);
  const raw = (s) => push(...Array.from(escPosText(s), (ch) => ch.charCodeAt(0)));
  const line = (s = '') => { raw(String(s).slice(0, w)); push(0x0A); };
  const center = (on) => push(0x1B, 0x61, on ? 0x01 : 0x00);
  const bold = (on) => push(0x1B, 0x45, on ? 0x01 : 0x00);
  const double = (on) => push(0x1D, 0x21, on ? 0x11 : 0x00);
  const divider = () => line('-'.repeat(w));

  const sym = order.currency || (state.settings && state.settings.currency) || '$';
  const store = order.store || { name: state.settings.storeName, address: state.settings.address, phone: state.settings.phone, footer: state.settings.receiptFooter };
  const payment = order.payment || { method: 'card' };

  push(0x1B, 0x40); // init
  center(true);
  bold(true); double(true);
  line(store.name || 'MN POS');
  double(false); bold(false);
  escPosWrap(store.address || '', w).forEach((l) => line(l));
  if (store.phone) line(store.phone);
  center(false);
  divider();
  line(escPosPad('Receipt #' + order.number, formatDate(order.createdAt) + ' ' + formatTime(order.createdAt), w));
  line(escPosPad('Staff: ' + (order.staff ? order.staff.name : 'Staff'), paymentLabel(payment.method), w));
  divider();
  (order.items || []).forEach((item) => {
    escPosWrap(orderItemLabel(item), w).forEach((l) => line(l));
    line(escPosPad('  ' + item.qty + ' x ' + (Number(item.price) || 0).toFixed(2), ((Number(item.price) || 0) * (Number(item.qty) || 0)).toFixed(2), w));
  });
  divider();
  line(escPosPad('Subtotal', sym + (Number(order.subtotal) || 0).toFixed(2), w));
  if (Number(order.discountAmount) > 0) line(escPosPad('Discount', '-' + sym + Number(order.discountAmount).toFixed(2), w));
  line(escPosPad('Tax (' + (Number(order.taxRate) || 0) + '%)', sym + (Number(order.tax) || 0).toFixed(2), w));
  bold(true); double(true);
  line(escPosPad('TOTAL', sym + (Number(order.total) || 0).toFixed(2), w));
  double(false); bold(false);
  if (payment.method === 'cash') {
    line(escPosPad('Cash', sym + (Number(payment.tendered) || 0).toFixed(2), w));
    line(escPosPad('Change', sym + (Number(payment.change) || 0).toFixed(2), w));
  } else {
    line(escPosPad('Paid by', paymentLabel(payment.method), w));
  }
  if (order.note) {
    divider();
    line('Note:');
    escPosWrap(order.note, w).forEach((l) => line(l));
  }
  if (order.refunded) {
    divider();
    bold(true); line('*** REFUNDED ***'); bold(false);
  }
  divider();
  center(true);
  escPosWrap('Thank you!', w).forEach((l) => line(l));
  escPosWrap(store.footer || '', w).forEach((l) => line(l));
  center(false);
  push(0x0A, 0x0A, 0x0A, 0x0A);
  push(0x1D, 0x56, 0x42, 0x00); // feed + partial cut
  return new Uint8Array(bytes);
}

let btPrinterChar = null;
let btPrinterName = '';

async function getBluetoothPrinter() {
  if (btPrinterChar) {
    const device = btPrinterChar.service && btPrinterChar.service.device;
    if (device && device.gatt && device.gatt.connected) return btPrinterChar;
    btPrinterChar = null;
    btPrinterName = '';
  }
  const device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
  device.addEventListener('gattserverdisconnected', () => { btPrinterChar = null; btPrinterName = ''; });
  const server = await device.gatt.connect();
  const services = await server.getPrimaryServices();
  for (const service of services) {
    let chars = [];
    try { chars = await service.getCharacteristics(); } catch (e) { continue; }
    for (const ch of chars) {
      if (ch.properties && (ch.properties.write || ch.properties.writeWithoutResponse)) {
        btPrinterName = device.name || 'Bluetooth printer';
        return ch;
      }
    }
  }
  throw new Error('That device has no printer channel. Choose your receipt printer.');
}

async function writeBluetoothBytes(characteristic, data) {
  const chunkSize = 20;
  for (let i = 0; i < data.length; i += chunkSize) {
    const slice = data.slice(i, i + chunkSize);
    if (characteristic.properties.writeWithoutResponse && typeof characteristic.writeValueWithoutResponse === 'function') {
      await characteristic.writeValueWithoutResponse(slice);
    } else {
      await characteristic.writeValue(slice);
    }
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
}

async function printReceiptBluetooth() {
  if (!pendingReceipt) return;
  if (!bluetoothPrintSupported()) {
    toast('Bluetooth printing is not supported in this browser. Use Print receipt instead.', 'error');
    return;
  }
  toast('Choose your receipt printer…', 'info');
  try {
    const characteristic = await getBluetoothPrinter();
    btPrinterChar = characteristic;
    const width = Number(state.settings.printerWidth) === 48 ? 48 : 32;
    await writeBluetoothBytes(characteristic, buildEscPosReceipt(pendingReceipt, width));
    toast('Receipt sent to the printer', 'success');
  } catch (err) {
    if (err && err.name === 'NotFoundError') return; // user cancelled the picker
    toast(err && err.message ? err.message : 'Could not print. Check the printer is on and nearby.', 'error');
  }
}

/* ---------- printer connection (Settings + top bar) ---------- */
function openPrinterModal() {
  openModal(modalShell('Receipt printer', `
    <div class="modal-body">
      <div id="printerStatus">${printerStatusHTML()}</div>
      <p class="field-hint" style="margin:14px 0 0">Wi-Fi, USB and AirPrint printers print from the normal print dialog on any receipt. Bluetooth prints straight to a receipt printer.</p>
    </div>
    <div class="modal-foot"><button class="btn btn-primary" data-action="close-modal">Done</button></div>`), 'modal-sm');
}

function refreshPrinterUi() {
  const el = $('#printerStatus');
  if (el) el.innerHTML = printerStatusHTML();
}

function printerStatusHTML() {
  if (!bluetoothPrintSupported()) {
    const ios = isAppleMobile();
    return `<div class="printer-status"><span class="printer-dot"></span><div><strong>Bluetooth not available in ${ios ? 'Safari on iPhone/iPad' : 'this browser'}</strong><span>${ios
      ? 'Use AirPrint with a Wi-Fi printer from the print dialog, or open MN POS in the Bluefy browser to print to a Bluetooth receipt printer.'
      : 'Wi-Fi, USB and AirPrint printers print from the normal print dialog.'}</span></div></div>`;
  }
  if (btPrinterChar && btPrinterName) {
    return `<div class="printer-status connected"><span class="printer-dot"></span><div><strong>${esc(btPrinterName)}</strong><span>Connected for Bluetooth printing</span></div></div>
      <div class="printer-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-action="printer-test">${ICONS.print} Test print</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="printer-disconnect">Disconnect</button>
      </div>`;
  }
  return `<div class="printer-status"><span class="printer-dot"></span><div><strong>No printer connected</strong><span>Pair a Bluetooth receipt printer to print receipts directly.</span></div></div>
    <div class="printer-actions"><button type="button" class="btn btn-soft btn-sm" data-action="printer-connect">${ICONS.plus} Connect printer</button></div>`;
}

async function connectPrinter() {
  if (!bluetoothPrintSupported()) { toast('Bluetooth printing is not available in this browser.', 'error'); return; }
  try {
    const characteristic = await getBluetoothPrinter();
    btPrinterChar = characteristic;
    refreshPrinterUi();
    toast('Printer connected' + (btPrinterName ? ' — ' + btPrinterName : ''), 'success');
  } catch (err) {
    if (err && err.name === 'NotFoundError') return;
    toast(err && err.message ? err.message : 'Could not connect to the printer.', 'error');
  }
}

function disconnectPrinter() {
  const device = btPrinterChar && btPrinterChar.service && btPrinterChar.service.device;
  if (device && device.gatt && device.gatt.connected) device.gatt.disconnect();
  btPrinterChar = null;
  btPrinterName = '';
  refreshPrinterUi();
  toast('Printer disconnected', 'info');
}

function buildEscPosTest(width) {
  const w = width === 48 ? 48 : 32;
  const bytes = [];
  const push = (...b) => bytes.push(...b);
  const line = (s = '') => {
    const clean = escPosText(s).slice(0, w);
    push(...Array.from(clean, (ch) => ch.charCodeAt(0)), 0x0A);
  };
  push(0x1B, 0x40);
  push(0x1B, 0x61, 0x01);
  push(0x1D, 0x21, 0x11);
  push(0x1B, 0x45, 0x01);
  line('MN POS');
  push(0x1B, 0x45, 0x00);
  push(0x1D, 0x21, 0x00);
  line(state.settings.storeName || 'MN Store');
  push(0x1B, 0x61, 0x00);
  line('-'.repeat(w));
  line('Printer connected!');
  line('Paper: ' + (w === 48 ? '80 mm' : '58 mm') + ' (' + w + ' chars)');
  line(formatDate(new Date().toISOString()) + ' ' + formatTime(new Date().toISOString()));
  line('-'.repeat(w));
  line('');
  line('');
  push(0x0A, 0x0A, 0x0A);
  push(0x1D, 0x56, 0x42, 0x00);
  return new Uint8Array(bytes);
}

async function testPrint() {
  if (!btPrinterChar) { toast('Connect a printer first.', 'error'); return; }
  try {
    const width = Number(state.settings.printerWidth) === 48 ? 48 : 32;
    await writeBluetoothBytes(btPrinterChar, buildEscPosTest(width));
    toast('Test page sent to the printer', 'success');
  } catch (err) {
    toast(err && err.message ? err.message : 'Could not print the test page.', 'error');
  }
}

/* ============================================================
   ORDERS
   ============================================================ */
function ordersInRange(range, includeSearch = true) {
  let start = new Date(0);
  let end = null;
  if (range === 'yesterday') {
    start = startOfYesterday();
    end = startOfToday();
  } else if (range !== 'all') {
    start = rangeStart(range);
  }
  const q = includeSearch ? ordersState.search.trim().toLowerCase() : '';
  const payFilter = includeSearch ? ordersState.payment : 'all';
  return state.orders.filter((order) => {
    const d = new Date(order.createdAt);
    if (d < start) return false;
    if (end && d >= end) return false;
    if (payFilter && payFilter !== 'all') {
      const method = order.payment && order.payment.method ? order.payment.method : 'card';
      if (method !== payFilter) return false;
    }
    if (!q) return true;
    const haystack = [
      String(order.number),
      order.staff ? order.staff.name : '',
      order.payment && order.payment.method ? order.payment.method : '',
      order.note || '',
      ...order.items.map(orderItemLabel)
    ].join(' ').toLowerCase();
    return haystack.includes(q);
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function renderOrdersPage() {
  const page = $('#ordersPage');
  if (!page) return;
  clampOrdersRange();
  const visibleOrders = ordersInRange(ordersState.range);
  const selectable = visibleOrders.filter((o) => !o.paymentConfirmed);
  const allSelected = selectable.length > 0 && selectable.every((o) => ordersSelection.has(o.id));
  const selectedCount = [...ordersSelection].filter((id) => state.orders.some((o) => o.id === id && !o.paymentConfirmed)).length;
  page.innerHTML = `
    <div class="page-toolbar">
      <div><h2>Sales history</h2><p>Every sale, ready to review or reprint.</p></div>
      <div class="toolbar-actions">
        <div class="segmented" aria-label="Date range">
          ${orderRangeButtons(ordersState.range)}
        </div>
        ${isHeadManager() ? `<div class="orders-select-tools">
          <button class="btn btn-ghost btn-sm" data-action="orders-select-all" ${selectable.length ? '' : 'disabled'}>${ICONS.check} ${allSelected ? 'Clear selection' : 'Select all'}</button>
          ${selectedCount ? `<button class="btn btn-primary btn-sm" data-action="orders-confirm-selected">${ICONS.check} Confirm received (${selectedCount})</button>` : ''}
        </div>` : ''}
        <button class="btn btn-ghost btn-sm" data-action="export-orders">${ICONS.download} Export CSV</button>
      </div>
    </div>
    <div class="card data-card">
      <div class="data-card-head">
        <div><h3>All orders</h3><p id="ordersCount"></p></div>
        <div class="table-toolbar">
          <div class="search-sm">
            ${ICONS.search}
            <input id="ordersSearchInput" type="search" placeholder="Search orders, staff, notes or items…" value="${esc(ordersState.search)}" autocomplete="off" />
          </div>
          <select class="select select-sm" id="ordersPaymentFilter" aria-label="Filter by payment method">
            <option value="all" ${ordersState.payment === 'all' ? 'selected' : ''}>All payments</option>
            <option value="cash" ${ordersState.payment === 'cash' ? 'selected' : ''}>Cash only</option>
            <option value="aba" ${ordersState.payment === 'aba' ? 'selected' : ''}>ABA only</option>
            <option value="card" ${ordersState.payment === 'card' ? 'selected' : ''}>Card only</option>
          </select>
        </div>
      </div>
      <div id="ordersBody"></div>
    </div>`;
  renderOrdersBody();
}

function orderRangesForRole() {
  if (isHeadManager()) return [['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', '7 days'], ['30d', '30 days'], ['all', 'All']];
  if (isManager()) return [['today', 'Today'], ['7d', '7 days']];
  return [['today', 'Today'], ['yesterday', 'Yesterday']];
}
function orderRangeButtons(active) {
  return orderRangesForRole().map(([value, label]) => `<button class="${active === value ? 'active' : ''}" data-action="order-range" data-range="${value}">${label}</button>`).join('');
}
function clampOrdersRange() {
  const allowed = orderRangesForRole().map(([v]) => v);
  if (!allowed.includes(ordersState.range)) ordersState.range = 'today';
}

function renderOrdersBody() {
  const body = $('#ordersBody');
  if (!body) return;
  const orders = ordersInRange(ordersState.range);
  const allInRange = ordersInRange(ordersState.range, false);
  const countEl = $('#ordersCount');
  if (countEl) {
    countEl.textContent = orders.length + ' order' + (orders.length === 1 ? '' : 's') +
      (ordersState.search.trim() ? ' matching your search' : ' in this period');
  }
  if (!orders.length) {
    const hasAny = allInRange.length > 0 || state.orders.length > 0;
    body.innerHTML = `<div class="empty-state">
      <div class="empty-icon">${ICONS.receipt}</div>
      <h3>${hasAny ? 'No orders found' : 'No sales yet'}</h3>
      <p>${hasAny
        ? (ordersState.search.trim() ? 'No orders match that search. Try another order number, staff name or item.' : 'There are no sales in this period. Try a wider date range.')
        : 'Ring up your first sale and it will appear here with a printable receipt.'}</p>
      ${ordersState.search.trim() ? '<button class="btn btn-ghost btn-sm" data-action="clear-orders-search" style="margin-top:10px">Clear search</button>' : (currentView === 'orders' ? '<button class="btn btn-primary btn-sm" data-action="goto-pos" style="margin-top:10px">Open Point of Sale</button>' : '')}
    </div>`;
    return;
  }
  const net = orders.filter((o) => !o.refunded).reduce((sum, o) => sum + o.total, 0);
  const refunds = orders.filter((o) => o.refunded);
  body.innerHTML = `<div class="table-wrap">
    <table class="data-table">
      <thead><tr>
        <th>Order</th><th>Date</th><th>Staff</th><th>Payment</th><th>Total</th><th>Status</th><th style="text-align:right">Actions</th>
      </tr></thead>
      <tbody>
        ${orders.map((order) => {
          const first = order.items[0] || { emoji: '🧾', color: '#6366f1' };
          const firstLabel = order.items.length ? orderItemLabel(order.items[0]) : 'Order';
          const itemText = order.items.length > 1 ? firstLabel + ' +' + (order.items.length - 1) + ' more' : firstLabel;
          const firstThumb = productThumbHTML('order-emoji', {
            photo: order.items[0] ? orderItemPhoto(order.items[0]) : '',
            emoji: first.emoji || '🧾',
            color: first.color || '#6366f1'
          });
          return `<tr class="${order.refunded ? 'refunded' : ''}">
            <td>
              <div class="cell-order">
                ${firstThumb}
                <div><strong>#${esc(order.number)}</strong><span>${esc(itemText)}</span>
                  ${order.note ? `<span class="order-note-preview" title="${esc(order.note)}">${ICONS.note} ${esc(order.note)}</span>` : ''}
                  <span class="row-mobile-meta${order.refunded ? ' is-refunded' : ''}">${esc(formatDate(order.createdAt))} · ${esc(order.staff ? order.staff.name : '—')} · ${esc(paymentLabel(order.payment && order.payment.method))} · ${money(order.total, order.currency)} · ${order.refunded ? 'Refunded' : 'Paid'}</span>
                </div>
              </div>
            </td>
            <td><div class="cell-strong">${esc(formatDate(order.createdAt))}</div><div class="cell-muted">${esc(formatTime(order.createdAt))}</div></td>
            <td>${esc(order.staff ? order.staff.name : '—')}</td>
            <td><span class="pay-pill">${paymentIcon(order.payment && order.payment.method)}${esc(paymentLabel(order.payment && order.payment.method))}</span></td>
            <td class="cell-strong">${money(order.total, order.currency)}</td>
            <td><span class="badge ${order.refunded ? 'badge-refunded' : 'badge-paid'}">${order.refunded ? 'Refunded' : 'Paid'}</span>${order.paymentConfirmed ? `<span class="badge badge-confirmed" title="Confirmed by ${esc(order.paymentConfirmed.by ? order.paymentConfirmed.by.name : 'Head manager')} ${esc(formatDateTime(order.paymentConfirmed.at))}">Received</span>` : ''}${Array.isArray(order.edits) && order.edits.length ? `<span class="badge badge-edited" title="Edited ${esc(formatDateTime(order.edits[order.edits.length - 1].at))}">Edited</span>` : ''}</td>
            <td>
              <div class="row-actions">
                <button class="row-btn" data-action="view-order" data-id="${esc(order.id)}" title="View receipt">${ICONS.eye}</button>
                ${isHeadManager() && !order.refunded ? `<button class="row-btn" data-action="edit-order" data-id="${esc(order.id)}" title="Edit order">${ICONS.edit}</button>` : ''}
                ${isHeadManager()
                  ? (order.paymentConfirmed
                    ? `<button class="row-btn ok" data-action="confirm-payment-received" data-id="${esc(order.id)}" title="Payment confirmed">${ICONS.check}</button>`
                    : `<label class="order-select-wrap" title="Select for payment confirmation"><input type="checkbox" class="order-select" data-id="${esc(order.id)}" ${ordersSelection.has(order.id) ? 'checked' : ''} aria-label="Select order #${esc(order.number)}" /></label>`)
                  : ''}
                ${!order.refunded ? `<button class="row-btn danger" data-action="refund-order" data-id="${esc(order.id)}" title="Refund order">${ICONS.refund}</button>` : ''}
              </div>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>
  <div class="orders-summary">
    <span><b>${orders.length}</b> order${orders.length === 1 ? '' : 's'}</span>
    <span>Net sales <b>${money(net)}</b></span>
    ${refunds.length ? `<span><b>${refunds.length}</b> refunded</span>` : ''}
  </div>`;
}

function requestRefund(orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order || order.refunded) return;
  confirmDialog({
    title: 'Refund order #' + order.number + '?',
    message: 'This refunds <b>' + money(order.total, order.currency) + '</b> and restores the stock for every item. The order will remain in your history as refunded.',
    confirmText: 'Refund ' + money(order.total, order.currency),
    onConfirm: () => {
      if (isManager()) doRefund(order.id);
      else openManagerPin('A manager PIN is required to refund order #' + order.number + '.', () => doRefund(order.id));
    }
  });
}

function doRefund(orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order || order.refunded) return;
  const cloudConnected = Boolean(CLOUD_ENABLED && cloudSession && syncStarted);
  order.refunded = true;
  order.refundedAt = new Date().toISOString();
  order.refundedBy = session.staff ? session.staff.name : 'Manager';
  order.items.forEach((item) => {
    const p = getProduct(item.productId);
    if (p && p.stock !== null && p.stock !== undefined) {
      p.stock = Number(p.stock) + Number(item.qty);
    }
  });
  if (cloudConnected) {
    suppressDiffDepth += 1;
    persistState();
    suppressDiffDepth -= 1;
    syncBaseState = jsonClone(state);
  } else {
    persistState();
  }
  if (cloudConnected) {
    pendingQueue.push({
      kind: 'refund',
      opId: newOpId(),
      payload: { orderId: order.id, refundedBy: order.refundedBy }
    });
    saveSyncState();
    scheduleSync(120);
    updateSyncUi('pending');
  }
  pendingReceipt = null;
  if (!$('#modalRoot').hidden) closeModal();
  if (currentView === 'orders') renderOrdersBody();
  toast(cloudConnected ? 'Refund queued — syncing with the shared store…' : 'Order #' + order.number + ' refunded', 'success');
}

function orderEditSummary(before, after, sym) {
  const parts = [];
  if (Number(before.total) !== Number(after.total)) parts.push(money(before.total, sym) + ' → ' + money(after.total, sym));
  const beforeQty = (before.items || []).reduce((s, i) => s + i.qty, 0);
  const afterQty = (after.items || []).reduce((s, i) => s + i.qty, 0);
  if (beforeQty !== afterQty) parts.push(beforeQty + ' → ' + afterQty + ' items');
  const beforeMethod = before.payment && before.payment.method;
  const afterMethod = after.payment && after.payment.method;
  if (beforeMethod && afterMethod && beforeMethod !== afterMethod) {
    parts.push(paymentLabel(beforeMethod) + ' → ' + paymentLabel(afterMethod));
  }
  if ((before.note || '') !== (after.note || '')) parts.push('note changed');
  return parts.length ? parts.join(' · ') : 'no visible change';
}

function toggleSelectAllOrders() {
  if (!isHeadManager()) { toast('Head manager access required.', 'error'); return; }
  const selectable = ordersInRange(ordersState.range).filter((o) => !o.paymentConfirmed);
  const allSelected = selectable.length > 0 && selectable.every((o) => ordersSelection.has(o.id));
  if (allSelected) selectable.forEach((o) => ordersSelection.delete(o.id));
  else selectable.forEach((o) => ordersSelection.add(o.id));
  renderOrdersPage();
}

function confirmSelectedPayments() {
  if (!isHeadManager()) { toast('Head manager access required.', 'error'); return; }
  const ids = [...ordersSelection].filter((id) => state.orders.some((o) => o.id === id && !o.paymentConfirmed));
  if (!ids.length) { toast('Nothing selected to confirm.', 'info'); ordersSelection.clear(); renderOrdersPage(); return; }
  const total = state.orders.filter((o) => ids.includes(o.id)).reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  confirmDialog({
    title: 'Confirm ' + ids.length + ' payment' + (ids.length === 1 ? '' : 's') + ' received?',
    message: 'Mark <b>' + ids.length + ' order' + (ids.length === 1 ? '' : 's') + '</b> (' + money(total) + ') as received? This is saved with your name and the time.',
    confirmText: 'Yes, confirm received',
    icon: ICONS.check,
    onConfirm: () => {
      const now = new Date().toISOString();
      const by = { id: session.staff.id, name: session.staff.name };
      ids.forEach((id) => {
        const order = state.orders.find((o) => o.id === id);
        if (order && !order.paymentConfirmed) order.paymentConfirmed = { at: now, by };
      });
      ordersSelection.clear();
      persistState();
      renderOrdersPage();
      toast(ids.length + ' payment' + (ids.length === 1 ? '' : 's') + ' confirmed', 'success');
    }
  });
}

function confirmPaymentReceived(orderId) {
  if (!isHeadManager()) { toast('Head manager access required.', 'error'); return; }
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) { toast('That order no longer exists.', 'error'); return; }
  const existing = order.paymentConfirmed && order.paymentConfirmed.at ? order.paymentConfirmed : null;
  const methodLabel = paymentLabel(order.payment && order.payment.method);
  confirmDialog({
    title: existing ? 'Undo payment confirmation?' : 'Confirm payment received?',
    message: existing
      ? 'Order #' + order.number + ' was confirmed as received by <b>' + esc(existing.by ? existing.by.name : 'Head manager') + '</b> on ' + esc(formatDateTime(existing.at)) + '. Remove that confirmation?'
      : 'Mark order #' + order.number + ' <b>(' + money(order.total, order.currency) + ' ' + esc(methodLabel) + ')</b> as received? This is saved with your name and the time.',
    confirmText: existing ? 'Remove confirmation' : 'Yes, payment received',
    danger: Boolean(existing),
    icon: existing ? undefined : ICONS.check,
    onConfirm: () => {
      if (existing) {
        delete order.paymentConfirmed;
      } else {
        order.paymentConfirmed = {
          at: new Date().toISOString(),
          by: { id: session.staff.id, name: session.staff.name }
        };
      }
      persistState();
      renderOrdersPage();
      toast(existing ? 'Payment confirmation removed' : 'Payment confirmed for order #' + order.number, existing ? 'info' : 'success');
    }
  });
}

function openOrderEditModal(orderId) {
  if (!isHeadManager()) { toast('Head manager access required.', 'error'); return; }
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) { toast('That order no longer exists.', 'error'); return; }
  if (order.refunded) { toast('Refunded orders cannot be edited.', 'error'); return; }
  const sym = order.currency || state.settings.currency || '$';
  const payment = order.payment || { method: 'card' };
  const edits = Array.isArray(order.edits) ? order.edits.slice().reverse() : [];
  openModal(modalShell('Edit order #' + order.number, `
    <form data-form="order-edit" data-id="${esc(order.id)}" autocomplete="off">
      <div class="modal-body">
        <div class="form-stack">
          <p class="field-hint" style="margin:0">Changes are saved with the date, time and your name, and the original order is kept in the edit history. Set a quantity to 0 to remove an item.</p>
          <div class="field">
            <label>Items</label>
            <div class="order-edit-items">
              ${order.items.map((item, i) => `<div class="order-edit-item">
                <span class="oe-name">${esc(orderItemLabel(item))}<small>${money(item.price, sym)} each</small></span>
                <input class="input oe-qty" name="qty_${i}" type="number" inputmode="numeric" min="0" max="999" step="1" value="${item.qty}" aria-label="Quantity for ${esc(orderItemLabel(item))}" />
              </div>`).join('')}
            </div>
          </div>
          <div class="field">
            <label for="orderEditMethod">Payment method</label>
            <select class="select" id="orderEditMethod" name="method">
              <option value="cash" ${payment.method === 'cash' ? 'selected' : ''}>Cash</option>
              <option value="aba" ${payment.method === 'aba' ? 'selected' : ''}>ABA</option>
              <option value="card" ${payment.method === 'card' ? 'selected' : ''}>Card</option>
            </select>
            <p class="field-hint" style="margin:0">Switch a cash payment to ABA (or back) if it was recorded wrong.</p>
          </div>
          <div class="field">
            <label for="orderEditNote">Order note</label>
            <textarea class="textarea" id="orderEditNote" name="note" rows="2" maxlength="200" placeholder="No note">${esc(order.note || '')}</textarea>
          </div>
          <p class="form-error" id="orderEditError"></p>
          ${edits.length ? `<div class="field">
            <label>Edit history <span class="field-hint" style="font-weight:400">(original order kept)</span></label>
            <div class="order-edit-history">
              ${edits.map((e) => `<div class="oe-history-row">
                <strong>${esc(e.by ? e.by.name : 'Head manager')}</strong>
                <span>${esc(formatDateTime(e.at))}</span>
                <small>${esc(orderEditSummary(e.before || {}, e.after || {}, sym))}</small>
              </div>`).join('')}
            </div>
          </div>` : ''}
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${ICONS.check} Save changes</button>
      </div>
    </form>`), 'modal-md');
}

function saveOrderEdit(form) {
  if (!isHeadManager()) { toast('Head manager access required.', 'error'); return; }
  const order = state.orders.find((o) => o.id === form.dataset.id);
  const error = $('#orderEditError');
  if (!order) { closeModal(); toast('Order not found.', 'error'); return; }
  if (order.refunded) { closeModal(); toast('Refunded orders cannot be edited.', 'error'); return; }
  const fd = new FormData(form);
  const items = [];
  let invalid = false;
  order.items.forEach((item, i) => {
    const qty = Math.floor(Number(fd.get('qty_' + i)));
    if (!Number.isFinite(qty) || qty < 0 || qty > 999) { invalid = true; return; }
    if (qty > 0) items.push({ ...item, qty });
  });
  if (invalid) { if (error) error.textContent = 'Enter quantities between 0 and 999.'; return; }
  if (!items.length) { if (error) error.textContent = 'An order needs at least one item.'; return; }

  const note = String(fd.get('note') || '').trim().slice(0, 200);
  const subtotal = round2(items.reduce((sum, item) => sum + item.price * item.qty, 0));
  let discountAmount = 0;
  if (order.discount && Number(order.discount.value) > 0) {
    discountAmount = order.discount.type === 'percent'
      ? round2(subtotal * Number(order.discount.value) / 100)
      : Math.min(subtotal, Number(order.discount.value) || 0);
  }
  const taxable = round2(Math.max(0, subtotal - discountAmount));
  const tax = round2(taxable * (Number(order.taxRate) || 0) / 100);
  const total = round2(taxable + tax);
  const payment = order.payment || {};
  const methodRaw = String(fd.get('method') || payment.method || 'cash');
  const method = ['cash', 'aba', 'card'].includes(methodRaw) ? methodRaw : 'cash';
  let nextPayment;
  if (method === 'cash') {
    const tendered = payment.method === 'cash' ? Number(payment.tendered || 0) : total;
    if (total > tendered + 0.005) {
      if (error) error.textContent = 'The new total (' + money(total, order.currency) + ') is more than the cash received (' + money(tendered, order.currency) + '). Reduce the quantities or choose ABA.';
      return;
    }
    nextPayment = { method: 'cash', tendered: round2(tendered), change: round2(tendered - total) };
  } else {
    nextPayment = { method };
  }
  const before = {
    items: jsonClone(order.items), subtotal: order.subtotal, discountAmount: order.discountAmount,
    tax: order.tax, total: order.total, note: order.note || '', payment: jsonClone(payment)
  };
  const after = { items: jsonClone(items), subtotal, discountAmount, tax, total, note, payment: jsonClone(nextPayment) };
  if (JSON.stringify(before) === JSON.stringify(after)) {
    closeModal();
    toast('No changes to save', 'info');
    return;
  }

  // Give back stock for removed units and take stock for added ones.
  const oldNeeded = new Map();
  order.items.forEach((item) => oldNeeded.set(item.productId, (oldNeeded.get(item.productId) || 0) + item.qty));
  const newNeeded = new Map();
  items.forEach((item) => newNeeded.set(item.productId, (newNeeded.get(item.productId) || 0) + item.qty));
  new Set([...oldNeeded.keys(), ...newNeeded.keys()]).forEach((pid) => {
    const p = getProduct(pid);
    if (!p || p.stock === null || p.stock === undefined) return;
    const delta = (oldNeeded.get(pid) || 0) - (newNeeded.get(pid) || 0);
    if (delta) p.stock = Math.max(0, Number(p.stock) + delta);
  });

  order.items = items;
  order.subtotal = subtotal;
  order.discountAmount = discountAmount;
  order.tax = tax;
  order.total = total;
  order.note = note;
  order.payment = nextPayment;
  order.editedAt = new Date().toISOString();
  order.editedBy = { id: session.staff.id, name: session.staff.name };
  if (!Array.isArray(order.edits)) order.edits = [];
  order.edits.push({ at: order.editedAt, by: order.editedBy, before, after });
  if (order.edits.length > 50) order.edits = order.edits.slice(-50);

  persistState();
  pendingReceipt = null;
  closeModal();
  if (currentView === 'orders') renderOrdersPage();
  toast('Order #' + order.number + ' updated', 'success');
}

function openManagerPin(reason, onSuccess) {
  authCtx = { onSuccess };
  openModal(modalShell('Manager approval', `
    <form data-form="manager-auth">
      <div class="modal-body">
        <div class="form-stack">
          <div class="confirm-icon neutral" style="margin-bottom:2px">${ICONS.lock}</div>
          <div>
            <h3 class="confirm-title" style="font-size:17px">Manager authorization</h3>
            <p class="confirm-text">${esc(reason)}</p>
          </div>
          <div class="field">
            <label for="managerPinInput">Manager PIN</label>
            <input class="input manager-pin-input" id="managerPinInput" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••" autofocus />
            <p class="form-error" id="managerPinError"></p>
          </div>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${ICONS.lock} Authorize</button>
      </div>
    </form>`), 'modal-sm');
}

function submitManagerAuth(form) {
  const input = $('#managerPinInput');
  const error = $('#managerPinError');
  const pin = input ? input.value.trim() : '';
  const manager = state.staff.find((s) => isManagerRole(s.role) && s.active !== false && String(s.pin) === pin);
  if (!manager) {
    if (error) error.textContent = 'Incorrect manager PIN. Please try again.';
    if (input) { input.value = ''; input.focus(); }
    return;
  }
  const callback = authCtx ? authCtx.onSuccess : null;
  authCtx = null;
  closeModal();
  if (typeof callback === 'function') callback(manager);
}

/* ============================================================
   CSV EXPORT / DOWNLOADS
   ============================================================ */
function csvEscape(value) {
  const str = String(value == null ? '' : value);
  return /[",\n\r]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str;
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function exportOrdersCSV(orders, label) {
  const rows = [
    ['Order', 'Date', 'Time', 'Staff', 'Items', 'Note', 'Subtotal', 'Discount', 'Tax', 'Total', 'Payment', 'Status'],
    ...orders.map((o) => [
      o.number,
      formatDate(o.createdAt),
      formatTime(o.createdAt),
      o.staff ? o.staff.name : '',
      o.items.map((i) => i.qty + 'x ' + orderItemLabel(i)).join('; '),
      o.note || '',
      o.subtotal.toFixed(2),
      Number(o.discountAmount || 0).toFixed(2),
      o.tax.toFixed(2),
      o.total.toFixed(2),
      paymentLabel(o.payment ? o.payment.method : 'card'),
      o.refunded ? 'Refunded' : 'Paid'
    ])
  ];
  const csv = '\ufeff' + rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
  downloadFile(csv, 'mn-pos-orders-' + (label || 'export') + '-' + new Date().toISOString().slice(0, 10) + '.csv', 'text/csv;charset=utf-8');
  toast('CSV export downloaded', 'success');
}

/* ============================================================
   PRODUCTS
   ============================================================ */
function renderProductsPage() {
  const page = $('#productsPage');
  if (!page) return;
  const tracked = state.products.filter((p) => p.stock !== null && p.stock !== undefined);
  const low = tracked.filter((p) => Number(p.stock) <= LOW_STOCK).length;
  page.innerHTML = `
    <div class="page-toolbar">
      <div><h2>Product catalog</h2><p>${state.products.length} items${low ? ' · ' + low + ' low on stock' : ''} · changes show up instantly at the register.</p></div>
      <div class="toolbar-actions">
        <button class="btn btn-ghost" data-action="categories-manage">${ICONS.layers} Categories</button>
        <button class="btn btn-primary" data-action="product-add">${ICONS.plus} Add product</button>
      </div>
    </div>
    <div class="card data-card">
      <div class="data-card-head">
        <div class="table-toolbar">
          <div class="search-sm">
            ${ICONS.search}
            <input id="productAdminSearch" type="search" placeholder="Search products or SKU…" value="${esc(productsState.search)}" autocomplete="off" />
          </div>
          <select class="select filter-cat" id="productCategoryFilter" aria-label="Filter by category">
            <option value="all">All categories</option>
            ${state.categories.map((c) => `<option value="${esc(c.id)}" ${productsState.category === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <span class="count-pill" id="productsCount"></span>
      </div>
      <div id="productsBody"></div>
    </div>`;
  renderProductsBody();
}

function filteredAdminProducts() {
  const q = productsState.search.trim().toLowerCase();
  return state.products.filter((p) => {
    if (productsState.category !== 'all' && p.categoryId !== productsState.category) return false;
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || String(p.sku || '').toLowerCase().includes(q) || categoryName(p.categoryId).toLowerCase().includes(q);
  });
}

function renderProductsBody() {
  const body = $('#productsBody');
  if (!body) return;
  const list = filteredAdminProducts();
  const count = $('#productsCount');
  if (count) count.textContent = list.length + ' of ' + state.products.length;
  if (!list.length) {
    body.innerHTML = `<div class="empty-state">
      <div class="empty-icon">${ICONS.package}</div>
      <h3>${state.products.length ? 'No products match' : 'Nothing on the menu yet'}</h3>
      <p>${state.products.length ? 'Try a different search or category filter.' : 'Add your first product and it will be ready to sell at the register.'}</p>
      <button class="btn btn-primary btn-sm" data-action="${state.products.length ? 'clear-products-filter' : 'product-add'}">${state.products.length ? 'Clear filters' : ICONS.plus + ' Add product'}</button>
    </div>`;
    return;
  }
  const inventoryValue = list.reduce((sum, p) => sum + p.price * (p.stock === null || p.stock === undefined ? 0 : Number(p.stock)), 0);
  body.innerHTML = `<div class="table-wrap">
    <table class="data-table">
      <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>
      <tbody>
        ${list.map((p) => {
          const unlimited = p.stock === null || p.stock === undefined;
          const stock = unlimited ? null : Number(p.stock);
          const isLow = stock !== null && stock <= LOW_STOCK;
          const isOut = stock !== null && stock <= 0;
          const variants = productVariants(p);
          const priceText = variants.length > 1
            ? money(Math.min(...variants.map((v) => Number(v.price)))) + ' – ' + money(Math.max(...variants.map((v) => Number(v.price))))
            : money(p.price) + (productCupType(p) ? ' · ' + cupTypeLabel(productCupType(p)) + ' cup' : '');
          return `<tr>
            <td><div class="product-cell">
              ${productThumbHTML('p-emoji', { photo: p.photo, emoji: p.emoji || '🛍️', color: p.color })}
              <div><strong>${esc(p.name)}</strong><span>${esc(p.sku || '—')}</span>
                <span class="product-mobile-meta">${esc(categoryName(p.categoryId))} · <b>${priceText}</b> · ${unlimited ? 'Unlimited' : stock + ' left'}${isOut ? ' · Sold out' : isLow ? ' · Low stock' : ''}</span>
              </div>
            </div></td>
            <td><span class="badge badge-neutral">${esc(categoryName(p.categoryId))}</span></td>
            <td class="cell-strong">${priceText}${variants.length ? '<span class="cell-muted" style="display:block;font-weight:500">Small / Large</span>' : ''}</td>
            <td>${unlimited
              ? '<span class="badge badge-neutral">Unlimited</span>'
              : `<div class="stock-cell">${isLow ? '<span class="low-dot"></span>' : ''}<span class="stock-num">${stock}</span><span class="cell-muted">left</span></div>`}</td>
            <td><span class="badge ${isOut ? 'badge-out' : isLow ? 'badge-low' : 'badge-ok'}">${isOut ? 'Sold out' : isLow ? 'Low stock' : 'In stock'}</span></td>
            <td><div class="row-actions">
              <button class="row-btn" data-action="product-edit" data-id="${esc(p.id)}" title="Edit product">${ICONS.edit}</button>
              <button class="row-btn danger" data-action="product-delete" data-id="${esc(p.id)}" title="Delete product">${ICONS.trash}</button>
            </div></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>
  <div class="orders-summary">
    <span><b>${list.length}</b> product${list.length === 1 ? '' : 's'} shown</span>
    <span>Stock value <b>${money(inventoryValue)}</b></span>
    <span>Low stock <b>${list.filter((p) => p.stock !== null && p.stock !== undefined && Number(p.stock) <= LOW_STOCK).length}</b></span>
  </div>`;
}

function openProductModal(productId) {
  if (!isManager()) return;
  const existing = productId ? getProduct(productId) : null;
  const p = existing || {
    name: '', categoryId: state.categories[0] ? state.categories[0].id : '', price: '', stock: 10, sku: '',
    emoji: '🛍️', color: PRODUCT_COLORS[state.products.length % PRODUCT_COLORS.length]
  };
  const isUnlimited = p.stock === null || p.stock === undefined;
  const emoji = p.emoji || '🛍️';
  const color = p.color || PRODUCT_COLORS[0];
  productPhotoDraft = existing && existing.photo ? existing.photo : '';
  productPhotoBusy = false;
  productPhotoJob += 1;
  const sizes = productHasSizes(p);
  const sizeVariants = productVariants(p);
  const existingCupType = productCupType(p);
  const cupMode = sizes ? 'both' : (existingCupType || 'none');
  const variantPrice = (id) => {
    const v = sizeVariants.find((x) => x.id === id || x.label.toLowerCase() === id);
    return v ? v.price : '';
  };
  const smallPrice = variantPrice('small');
  const largePrice = variantPrice('large');
  const hotPrice = variantPrice('hot');
  openModal(modalShell(existing ? 'Edit product' : 'Add a product', `
    <form data-form="product" data-id="${esc(existing ? existing.id : '')}">
      <div class="modal-body">
        <div class="form-stack">
          <div class="form-grid">
            <div class="field full">
              <label for="productName">Product name</label>
              <input class="input" id="productName" name="name" value="${esc(p.name)}" placeholder="e.g. Caramel Latte" maxlength="60" autofocus required />
            </div>
            <div class="field full">
              <label>Product photo <span class="field-hint" style="font-weight:400">(optional — shown instead of the icon)</span></label>
              <div class="photo-field" id="productPhotoField">
                <div class="photo-preview${productPhotoDraft ? ' has-photo' : ''}" id="productPhotoPreview" aria-hidden="true"></div>
                <div class="photo-controls">
                  <div class="photo-actions">
                    <button type="button" class="btn btn-ghost btn-sm" data-action="product-photo-pick">${ICONS.camera || ICONS.plus}<span id="productPhotoPickLabel">Upload photo</span></button>
                    <button type="button" class="btn btn-ghost btn-sm photo-remove" id="productPhotoRemove" data-action="product-photo-remove" hidden>Remove photo</button>
                  </div>
                  <p class="field-hint photo-hint" id="productPhotoHint">${productPhotoHintText()}</p>
                  <p class="form-error" id="productPhotoError" role="alert"></p>
                  <input type="file" id="productPhotoInput" class="photo-input" accept="image/*" hidden />
                </div>
              </div>
            </div>
            <div class="field">
              <label for="productCategory">Category</label>
              <select class="select" id="productCategory" name="categoryId">
                ${state.categories.map((c) => `<option value="${esc(c.id)}" ${p.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="productSku">SKU / barcode <span class="field-hint" style="font-weight:400">(optional)</span></label>
              <input class="input" id="productSku" name="sku" value="${esc(p.sku || '')}" placeholder="Auto-generated" maxlength="24" />
            </div>
            <div class="field" id="productPriceField">
              <label for="productPrice">Price</label>
              <div class="input-affix"><span class="affix">${esc(state.settings.currency)}</span><input class="input" id="productPrice" name="price" type="number" min="0" step="0.01" value="${p.price === '' ? '' : Number(p.price).toFixed(2)}" placeholder="0.00" required /></div>
            </div>
            <div class="field">
              <label for="productStock">Stock quantity</label>
              <input class="input" id="productStock" name="stock" type="number" min="0" step="1" value="${isUnlimited ? '' : p.stock}" ${isUnlimited ? 'disabled' : ''} />
              <label class="checkbox" style="margin-top:2px"><input type="checkbox" id="productUnlimited" name="unlimited" ${isUnlimited ? 'checked' : ''} /> <span>Unlimited (made to order)</span></label>
            </div>
            <div class="field full">
              <label for="productCupType">Cup type <span class="field-hint" style="font-weight:400">(how this product is served)</span></label>
              <select class="select" id="productCupType" name="cupType">
                <option value="none" ${cupMode === 'none' ? 'selected' : ''}>Standard —no cup choice</option>
                <option value="both" ${cupMode === 'both' ? 'selected' : ''}>Small &amp; Large —choose the size</option>
                <option value="small" ${cupMode === 'small' ? 'selected' : ''}>Only small cup</option>
                <option value="large" ${cupMode === 'large' ? 'selected' : ''}>Only large cup</option>
                <option value="hot" ${cupMode === 'hot' ? 'selected' : ''}>Hot cup</option>
              </select>
              <p class="field-hint" style="margin:0">Only-small, only-large and hot-cup sales are counted in a report the head manager can review.</p>
            </div>
            <div class="field full" id="productSizeFields" ${cupMode === 'both' || cupMode === 'small' || cupMode === 'large' ? '' : 'hidden'}>
              <div class="field-row">
                <div class="field" id="productSmallPriceField">
                  <label for="productSmallPrice">Small price</label>
                  <div class="input-affix"><span class="affix">${esc(state.settings.currency)}</span><input class="input" id="productSmallPrice" name="smallPrice" type="number" min="0" step="0.01" value="${smallPrice === '' ? '' : Number(smallPrice).toFixed(2)}" placeholder="0.00" /></div>
                </div>
                <div class="field" id="productLargePriceField">
                  <label for="productLargePrice">Large price</label>
                  <div class="input-affix"><span class="affix">${esc(state.settings.currency)}</span><input class="input" id="productLargePrice" name="largePrice" type="number" min="0" step="0.01" value="${largePrice === '' ? '' : Number(largePrice).toFixed(2)}" placeholder="0.00" /></div>
                </div>
              </div>
            </div>
            <div class="field full" id="productHotPriceField" ${cupMode === 'hot' ? '' : 'hidden'}>
              <label for="productHotPrice">Hot cup price</label>
              <div class="input-affix"><span class="affix">${esc(state.settings.currency)}</span><input class="input" id="productHotPrice" name="hotPrice" type="number" min="0" step="0.01" value="${hotPrice === '' ? '' : Number(hotPrice).toFixed(2)}" placeholder="0.00" /></div>
            </div>
            <div class="field">
              <label for="productEmoji">Fallback icon <span class="field-hint" style="font-weight:400">(when no photo)</span></label>
              <div class="emoji-field">
                <span class="emoji-preview" id="productEmojiPreview" style="background:${hexToRgba(color, 0.14)}">${esc(emoji)}</span>
                <input class="input" id="productEmoji" name="emoji" value="${esc(emoji)}" maxlength="8" placeholder="Emoji" />
              </div>
              <div class="emoji-suggest">
                ${EMOJI_CHOICES.slice(0, 16).map((e) => `<button type="button" data-action="pick-emoji" data-emoji="${e}">${e}</button>`).join('')}
              </div>
            </div>
            <div class="field full">
              <label>Tile color <span class="field-hint" style="font-weight:400">(icon background)</span></label>
              <input type="hidden" id="productColor" name="color" value="${esc(color)}" />
              <div class="color-row">
                ${PRODUCT_COLORS.map((c) => `<button type="button" class="color-btn ${c === color ? 'active' : ''}" data-action="pick-color" data-color="${c}" style="background:${c}" aria-label="Select color"></button>`).join('')}
              </div>
            </div>
          </div>
          <p class="form-error" id="productFormError"></p>
        </div>
      </div>
      <div class="modal-foot">
        ${existing ? `<button type="button" class="btn btn-danger" data-action="product-delete" data-id="${esc(existing.id)}" style="margin-right:auto">${ICONS.trash} Delete</button>` : ''}
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${existing ? 'Save changes' : ICONS.plus + ' Add product'}</button>
      </div>
    </form>`), 'modal-lg');
  syncProductPhotoPreview();
  const unlimited = $('#productUnlimited');
  if (unlimited) {
    unlimited.addEventListener('change', () => {
      const stock = $('#productStock');
      stock.disabled = unlimited.checked;
      if (unlimited.checked) stock.value = '';
      else if (!stock.value) stock.value = '0';
    });
  }
  const syncSizeFields = () => {
    const select = $('#productCupType');
    if (!select) return;
    const mode = select.value;
    const priceField = $('#productPriceField');
    if (priceField) priceField.hidden = mode !== 'none';
    const sizeFields = $('#productSizeFields');
    if (sizeFields) sizeFields.hidden = !(mode === 'both' || mode === 'small' || mode === 'large');
    const smallField = $('#productSmallPriceField');
    if (smallField) smallField.hidden = mode === 'large';
    const largeField = $('#productLargePriceField');
    if (largeField) largeField.hidden = mode === 'small';
    const hotField = $('#productHotPriceField');
    if (hotField) hotField.hidden = mode !== 'hot';
    const priceInput = $('#productPrice');
    if (priceInput) priceInput.required = mode === 'none';
    const smallInput = $('#productSmallPrice');
    const largeInput = $('#productLargePrice');
    const hotInput = $('#productHotPrice');
    if (smallInput) smallInput.required = mode === 'both' || mode === 'small';
    if (largeInput) largeInput.required = mode === 'both' || mode === 'large';
    if (hotInput) hotInput.required = mode === 'hot';
  };
  const cupSelect = $('#productCupType');
  if (cupSelect) cupSelect.addEventListener('change', syncSizeFields);
  syncSizeFields();
  const emojiInput = $('#productEmoji');
  if (emojiInput) emojiInput.addEventListener('input', () => {
    const preview = $('#productEmojiPreview');
    if (preview) preview.textContent = emojiInput.value || '🛍️';
    syncProductPhotoPreview();
  });
}

function setProductPhotoError(message) {
  const el = $('#productPhotoError');
  if (el) el.textContent = message || '';
}
function setProductPhotoHint(message) {
  const el = $('#productPhotoHint');
  if (el) el.textContent = message || productPhotoHintText();
}
function syncProductPhotoPreview() {
  const preview = $('#productPhotoPreview');
  if (!preview) return;
  const photo = cleanProductPhoto(productPhotoDraft);
  const emojiInput = $('#productEmoji');
  const colorInput = $('#productColor');
  const emoji = (emojiInput && emojiInput.value.trim()) || '🛍️';
  const color = (colorInput && colorInput.value) || PRODUCT_COLORS[0];
  preview.classList.toggle('has-photo', !!photo);
  if (photo) {
    preview.removeAttribute('style');
    preview.innerHTML = `<img src="${esc(photo)}" alt="Product photo preview" />`;
  } else {
    preview.style.background = hexToRgba(color, 0.14);
    preview.style.color = color;
    preview.textContent = emoji;
  }
  const remove = $('#productPhotoRemove');
  if (remove) remove.hidden = !photo;
  const label = $('#productPhotoPickLabel');
  if (label) label.textContent = photo ? 'Change photo' : 'Upload photo';
}
function clearProductPhotoDraft() {
  productPhotoJob += 1;
  productPhotoBusy = false;
  productPhotoDraft = '';
  const field = $('#productPhotoField');
  if (field) field.classList.remove('is-busy');
  const input = $('#productPhotoInput');
  if (input) input.value = '';
  setProductPhotoError('');
  setProductPhotoHint('');
  syncProductPhotoPreview();
}
async function handleProductPhotoFile(file) {
  if (!file) return;
  const job = ++productPhotoJob;
  const field = $('#productPhotoField');
  const input = $('#productPhotoInput');
  setProductPhotoError('');
  const problem = productPhotoFileError(file);
  if (problem) {
    setProductPhotoError(problem);
    if (input) input.value = '';
    return;
  }
  productPhotoBusy = true;
  if (field) field.classList.add('is-busy');
  setProductPhotoHint('Optimizing photo…');
  try {
    const photo = await compressProductPhoto(file);
    if (job !== productPhotoJob) return;
    productPhotoDraft = photo;
    productPhotoBusy = false;
    if (field) field.classList.remove('is-busy');
    syncProductPhotoPreview();
    const sizeKb = Math.max(1, Math.round(photo.length / 1024));
    setProductPhotoHint('Photo ready (~' + sizeKb + ' KB). Save the product to apply it.');
  } catch (err) {
    if (job !== productPhotoJob) return;
    productPhotoBusy = false;
    if (field) field.classList.remove('is-busy');
    setProductPhotoHint('');
    setProductPhotoError(err && err.message ? err.message : 'That photo could not be processed. Try another image.');
  } finally {
    if (input && job === productPhotoJob) input.value = '';
  }
}

function setStaffPhotoError(message) {
  const el = $('#staffPhotoError');
  if (el) el.textContent = message || '';
}
function setStaffPhotoHint(message) {
  const el = $('#staffPhotoHint');
  if (el) el.textContent = message || productPhotoHintText();
}
function syncStaffPhotoPreview() {
  const preview = $('#staffPhotoPreview');
  if (!preview) return;
  const photo = cleanProductPhoto(staffPhotoDraft);
  const nameInput = $('#staffName');
  const colorInput = $('#staffColor');
  const name = (nameInput && nameInput.value.trim()) || 'Staff';
  const color = (colorInput && colorInput.value) || PRODUCT_COLORS[0];
  preview.classList.toggle('has-photo', !!photo);
  if (photo) {
    preview.removeAttribute('style');
    preview.innerHTML = `<img src="${esc(photo)}" alt="Profile photo preview" />`;
  } else {
    preview.style.background = color;
    preview.style.color = '#fff';
    preview.textContent = initials(name);
  }
  const remove = $('#staffPhotoRemove');
  if (remove) remove.hidden = !photo;
  const label = $('#staffPhotoPickLabel');
  if (label) label.textContent = photo ? 'Change photo' : 'Upload photo';
}
function clearStaffPhotoDraft() {
  staffPhotoJob += 1;
  staffPhotoBusy = false;
  staffPhotoDraft = '';
  const field = $('#staffPhotoField');
  if (field) field.classList.remove('is-busy');
  const input = $('#staffPhotoInput');
  if (input) input.value = '';
  setStaffPhotoError('');
  setStaffPhotoHint('');
  syncStaffPhotoPreview();
}
async function handleStaffPhotoFile(file) {
  if (!file) return;
  const job = ++staffPhotoJob;
  const field = $('#staffPhotoField');
  const input = $('#staffPhotoInput');
  setStaffPhotoError('');
  const problem = productPhotoFileError(file);
  if (problem) {
    setStaffPhotoError(problem);
    if (input) input.value = '';
    return;
  }
  staffPhotoBusy = true;
  if (field) field.classList.add('is-busy');
  setStaffPhotoHint('Optimizing photo…');
  try {
    const photo = await compressProductPhoto(file);
    if (job !== staffPhotoJob) return;
    staffPhotoDraft = photo;
    staffPhotoBusy = false;
    if (field) field.classList.remove('is-busy');
    syncStaffPhotoPreview();
    const sizeKb = Math.max(1, Math.round(photo.length / 1024));
    setStaffPhotoHint('Photo ready (~' + sizeKb + ' KB). Save to apply it.');
  } catch (err) {
    if (job !== staffPhotoJob) return;
    staffPhotoBusy = false;
    if (field) field.classList.remove('is-busy');
    setStaffPhotoHint('');
    setStaffPhotoError(err && err.message ? err.message : 'That photo could not be processed. Try another image.');
  } finally {
    if (input && job === staffPhotoJob) input.value = '';
  }
}

function saveProduct(form) {
  if (!isManager()) return;
  const id = form.dataset.id;
  const formData = new FormData(form);
  const name = String(formData.get('name') || '').trim();
  const categoryId = String(formData.get('categoryId') || '');
  const cupModeRaw = String(formData.get('cupType') || 'none');
  const cupMode = ['both', 'small', 'large', 'hot'].includes(cupModeRaw) ? cupModeRaw : 'none';
  const singlePrice = Number(formData.get('price'));
  const smallPrice = Number(formData.get('smallPrice'));
  const largePrice = Number(formData.get('largePrice'));
  const hotPrice = Number(formData.get('hotPrice'));
  const skuRaw = String(formData.get('sku') || '').trim();
  const emoji = String(formData.get('emoji') || '').trim() || '🛍️';
  const color = String(formData.get('color') || PRODUCT_COLORS[0]);
  const unlimited = formData.get('unlimited') === 'on';
  const stock = unlimited ? null : Math.max(0, Math.floor(Number(formData.get('stock')) || 0));
  const error = $('#productFormError');
  if (productPhotoBusy) { if (error) error.textContent = 'Please wait for the photo to finish processing.'; return; }
  const rawPhoto = String(productPhotoDraft || '').trim();
  const photo = rawPhoto ? cleanProductPhoto(rawPhoto) : '';
  if (rawPhoto && !photo) { if (error) error.textContent = 'That photo is not valid. Remove it and upload it again.'; return; }
  if (!name) { if (error) error.textContent = 'Product name is required.'; return; }
  if (!categoryId || !state.categories.some((c) => c.id === categoryId)) { if (error) error.textContent = 'Choose a valid category.'; return; }
  if (cupMode === 'both') {
    if (!Number.isFinite(smallPrice) || smallPrice < 0) { if (error) error.textContent = 'Enter a valid Small price of zero or more.'; return; }
    if (!Number.isFinite(largePrice) || largePrice < 0) { if (error) error.textContent = 'Enter a valid Large price of zero or more.'; return; }
  } else if (cupMode === 'small') {
    if (!Number.isFinite(smallPrice) || smallPrice < 0) { if (error) error.textContent = 'Enter a valid Small price of zero or more.'; return; }
  } else if (cupMode === 'large') {
    if (!Number.isFinite(largePrice) || largePrice < 0) { if (error) error.textContent = 'Enter a valid Large price of zero or more.'; return; }
  } else if (cupMode === 'hot') {
    if (!Number.isFinite(hotPrice) || hotPrice < 0) { if (error) error.textContent = 'Enter a valid Hot cup price of zero or more.'; return; }
  } else if (!Number.isFinite(singlePrice) || singlePrice < 0) {
    if (error) error.textContent = 'Enter a valid price of zero or more.'; return;
  }
  const duplicateSku = skuRaw && state.products.some((p) => p.id !== id && String(p.sku || '').toLowerCase() === skuRaw.toLowerCase());
  if (duplicateSku) { if (error) error.textContent = 'That SKU is already used by another product.'; return; }
  const existing = id ? getProduct(id) : null;
  let autoSku = 'PRD-' + String(1000 + state.products.length + 1).slice(-4);
  let skuSeed = state.products.length + 1;
  while (state.products.some((p) => p.id !== id && String(p.sku || '').toLowerCase() === autoSku.toLowerCase())) {
    skuSeed += 1;
    autoSku = 'PRD-' + String(1000 + skuSeed).slice(-4);
  }
  const product = {
    id: existing ? existing.id : uid('prd'),
    name,
    categoryId,
    price: round2(cupMode === 'both' ? Math.min(smallPrice, largePrice)
      : cupMode === 'small' ? smallPrice
      : cupMode === 'large' ? largePrice
      : cupMode === 'hot' ? hotPrice
      : singlePrice),
    stock,
    sku: skuRaw || (existing && existing.sku) || autoSku,
    emoji,
    color
  };
  if (photo) product.photo = photo;
  if (cupMode === 'both') {
    product.cupType = 'both';
    product.variants = [
      { id: 'small', label: 'Small', price: round2(smallPrice) },
      { id: 'large', label: 'Large', price: round2(largePrice) }
    ];
  } else if (cupMode === 'small' || cupMode === 'large' || cupMode === 'hot') {
    const price = cupMode === 'small' ? smallPrice : cupMode === 'large' ? largePrice : hotPrice;
    product.cupType = cupMode;
    product.variants = [{ id: cupMode, label: cupTypeLabel(cupMode), price: round2(price) }];
  }
  let saved = false;
  if (existing) {
    const before = { ...existing };
    Object.assign(existing, product);
    if (cupMode === 'none') {
      delete existing.variants;
      delete existing.cupType;
    }
    if (!photo) delete existing.photo;
    saved = persistState();
    if (!saved) {
      for (const key of Object.keys(existing)) delete existing[key];
      Object.assign(existing, before);
    }
  } else {
    state.products.push(product);
    saved = persistState();
    if (!saved) state.products = state.products.filter((p) => p.id !== product.id);
  }
  if (!saved) {
    if (error) error.textContent = isQuotaError(storage.lastError)
      ? 'There is not enough browser storage to save this photo. Remove an older product photo or use a smaller image.'
      : 'Could not save the product because browser storage is unavailable.';
    return;
  }
  productPhotoDraft = '';
  closeModal();
  renderProductsPage();
  toast(existing ? 'Product updated' : 'Product added', 'success');
}

function requestDeleteProduct(productId) {
  if (!isManager()) return;
  const p = getProduct(productId);
  if (!p) return;
  const inCart = session.cart.some((i) => i.productId === p.id);
  confirmDialog({
    title: 'Delete “' + p.name + '”?',
    message: 'The product will be removed from the register' + (inCart ? ' and from the current cart' : '') + '. Past orders and receipts are not affected.',
    confirmText: 'Delete product',
    onConfirm: () => {
      state.products = state.products.filter((x) => x.id !== p.id);
      session.cart = session.cart.filter((i) => i.productId !== p.id);
      if (!session.cart.length) { session.discount = null; session.note = ''; }
      saveCartSession();
      persistState();
      renderProductsPage();
      toast('Product deleted', 'info');
    }
  });
}

function openCategoriesModal() {
  openModal(modalShell('Categories', `
    <div class="modal-body">
      <div class="category-list">
        ${state.categories.map((c) => {
          const count = state.products.filter((p) => p.categoryId === c.id).length;
          return `<div class="category-row">
            <span class="cat-name">${esc(c.name)}</span>
            <span class="cat-count">${count} item${count === 1 ? '' : 's'}</span>
            <button class="row-btn danger" data-action="category-delete" data-id="${esc(c.id)}" ${count ? 'disabled title="Move or delete its products first"' : ''} aria-label="Delete category">${ICONS.trash}</button>
          </div>`;
        }).join('')}
      </div>
      <div class="category-add">
        <input class="input" id="newCategoryName" placeholder="New category name" maxlength="30" autofocus />
        <button class="btn btn-primary" data-action="category-add">${ICONS.plus} Add</button>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-primary" data-action="close-modal">Done</button></div>`), 'modal-sm');
}

function addCategory() {
  const input = $('#newCategoryName');
  if (!input) return;
  const name = input.value.trim();
  if (!name) { toast('Enter a category name.', 'error'); return; }
  if (state.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) { toast('That category already exists.', 'error'); return; }
  state.categories.push({ id: uid('cat'), name });
  persistState();
  renderCategoriesRefresh();
  toast('Category added', 'success');
}

function deleteCategory(id) {
  const category = state.categories.find((c) => c.id === id);
  if (!category) return;
  const count = state.products.filter((p) => p.categoryId === id).length;
  if (count) { toast('Move or delete its products first.', 'error'); return; }
  if (state.categories.length <= 1) { toast('Keep at least one category.', 'error'); return; }
  state.categories = state.categories.filter((c) => c.id !== id);
  if (posCategory === id) posCategory = 'all';
  if (productsState.category === id) productsState.category = 'all';
  persistState();
  renderCategoriesRefresh();
  toast('Category deleted', 'info');
}

function renderCategoriesRefresh() {
  openCategoriesModal();
  renderProductsPage();
}

/* ============================================================
   STAFF
   ============================================================ */
function staffStats(staffId) {
  const orders = state.orders.filter((o) => !o.refunded && o.staff && o.staff.id === staffId);
  return {
    count: orders.length,
    revenue: orders.reduce((sum, o) => sum + o.total, 0)
  };
}

function renderStaffPage() {
  const page = $('#staffPage');
  if (!page) return;
  const active = state.staff.filter((s) => s.active !== false).length;
  page.innerHTML = `
    <div class="page-toolbar">
      <div><h2>Your team</h2><p>${active} active staff member${active === 1 ? '' : 's'} · head managers and managers run the store and review attendance; cashiers take orders and clock in on Attendance.</p></div>
      <div class="toolbar-actions">
        <button class="btn btn-primary" data-action="staff-add">${ICONS.plus} Add staff member</button>
      </div>
    </div>
    <div class="staff-grid">
      ${state.staff.map((s) => {
        const stats = staffStats(s.id);
        const inactive = s.active === false;
        const shift = staffShift(s);
        const att = staffAttendanceSummary(s.id);
        const roleClass = s.role === 'head' ? 'badge-role badge-role-head' : s.role === 'manager' ? 'badge-role badge-role-manager' : 'badge-role';
        return `<div class="card staff-card ${inactive ? 'inactive' : ''}">
          <div class="staff-top">
            ${staffAvatarHTML(s, 'avatar staff-avatar')}
            <div class="staff-identity">
              <strong>${esc(s.name)} ${session.staff.id === s.id ? '<span class="cell-muted">(you)</span>' : ''}</strong>
              <span class="badge ${inactive ? 'badge-inactive' : roleClass}">${inactive ? 'Inactive' : esc(roleLabel(s.role))}</span>
            </div>
          </div>
          <div class="staff-stats">
            <div class="staff-stat"><span>Orders</span><strong>${stats.count}</strong></div>
            <div class="staff-stat"><span>Net sales</span><strong>${money(stats.revenue)}</strong></div>
          </div>
          ${s.role === 'cashier' ? `<div class="staff-shift-line">${ICONS.clock}<span>${shift ? 'Shift ' + esc(shift.start) + '–' + esc(shift.end) : 'No shift hours set'}</span><span class="staff-att-dot" aria-hidden="true">·</span><span>${att.total ? att.onTime + '/' + att.total + ' on time (30d)' : 'No attendance yet'}</span></div>` : ''}
          <div class="staff-actions">
            <button class="btn btn-ghost btn-sm" data-action="staff-edit" data-id="${esc(s.id)}">${ICONS.edit} Edit</button>
          </div>
        </div>`;
      }).join('')}
    </div>
    <div class="card card-pad" style="margin-top:15px;display:flex;gap:12px;align-items:flex-start">
      <span class="kpi-icon" style="flex:none">${ICONS.lock}</span>
      <div><strong style="font-size:12.5px">Keep PINs private</strong><p class="field-hint" style="margin-top:3px">Staff sign in with a 4-digit PIN. Use unique PINs, change them when someone leaves, and keep at least one active head manager or manager account. Deactivating a staff member blocks new sign-ins but keeps their sales history and attendance notes.</p></div>
    </div>`;
}

function staffAttendanceSummary(staffId) {
  const today = todayKey();
  const since = dateKey(localDateOffset(29));
  const member = getStaff(staffId);
  let onTime = 0, late = 0, early = 0, total = 0;
  Object.keys(state.attendance.days).forEach((date) => {
    if (date < since || date > today) return;
    const entry = state.attendance.days[date][staffId];
    if (!entry) return;
    const rating = entry.rating || suggestedAttendanceRating(member, entry, date);
    if (!rating) return;
    total += 1;
    if (rating === 'on-time') onTime += 1;
    else if (rating === 'late' || rating === 'late-early') late += 1;
    else if (rating === 'early') early += 1;
  });
  return { onTime, late, early, total };
}

function openStaffModal(staffId) {
  const existing = staffId ? getStaff(staffId) : null;
  const s = existing || { name: '', role: 'cashier', pin: '', active: true, color: PRODUCT_COLORS[state.staff.length % PRODUCT_COLORS.length], shiftStart: '', shiftEnd: '' };
  const isSelf = existing && session.staff.id === existing.id;
  staffPhotoDraft = existing && existing.photo ? existing.photo : '';
  staffPhotoBusy = false;
  staffPhotoJob += 1;
  openModal(modalShell(existing ? 'Edit staff member' : 'Add staff member', `
    <form data-form="staff" data-id="${esc(existing ? existing.id : '')}">
      <div class="modal-body">
        <div class="form-stack">
          <div class="form-grid">
            <div class="field full">
              <label for="staffName">Full name</label>
              <input class="input" id="staffName" name="name" value="${esc(s.name)}" placeholder="e.g. Riley Chen" maxlength="50" autofocus required />
            </div>
            <div class="field full">
              <label>Profile photo <span class="field-hint" style="font-weight:400">(optional — shown instead of initials)</span></label>
              <div class="photo-field" id="staffPhotoField">
                <div class="photo-preview staff-photo-preview${staffPhotoDraft ? ' has-photo' : ''}" id="staffPhotoPreview" aria-hidden="true"></div>
                <div class="photo-controls">
                  <div class="photo-actions">
                    <button type="button" class="btn btn-ghost btn-sm" data-action="staff-photo-pick">${ICONS.camera || ICONS.plus}<span id="staffPhotoPickLabel">Upload photo</span></button>
                    <button type="button" class="btn btn-ghost btn-sm photo-remove" id="staffPhotoRemove" data-action="staff-photo-remove" hidden>Remove photo</button>
                  </div>
                  <p class="field-hint photo-hint" id="staffPhotoHint">${productPhotoHintText()}</p>
                  <p class="form-error" id="staffPhotoError" role="alert"></p>
                  <input type="file" id="staffPhotoInput" class="photo-input" accept="image/*" hidden />
                </div>
              </div>
            </div>
            <div class="field">
              <label for="staffRole">Role</label>
              <select class="select" id="staffRole" name="role" ${isSelf ? 'disabled' : ''}>
                <option value="cashier" ${s.role === 'cashier' ? 'selected' : ''}>Cashier — POS, daily tasks, attendance</option>
                <option value="manager" ${s.role === 'manager' ? 'selected' : ''}>Manager — full store access and reviews</option>
                <option value="head" ${s.role === 'head' ? 'selected' : ''}>Head Manager — full access and attendance sign-off</option>
              </select>
            </div>
            <div class="field">
              <label for="staffPin">4-digit PIN</label>
              <input class="input" id="staffPin" name="pin" value="${esc(s.pin || '')}" inputmode="numeric" pattern="\\d{4}" maxlength="4" placeholder="••••" autocomplete="off" required />
            </div>
            <div class="field">
              <label for="staffShiftStart">Shift start <span class="field-hint" style="font-weight:400">(optional)</span></label>
              <input class="input" id="staffShiftStart" name="shiftStart" type="time" value="${esc(s.shiftStart || '')}" />
            </div>
            <div class="field">
              <label for="staffShiftEnd">Shift end <span class="field-hint" style="font-weight:400">(optional)</span></label>
              <input class="input" id="staffShiftEnd" name="shiftEnd" type="time" value="${esc(s.shiftEnd || '')}" />
            </div>
            <div class="field full">
              <label>Avatar color</label>
              <input type="hidden" id="staffColor" name="color" value="${esc(s.color)}" />
              <div class="color-row">
                ${PRODUCT_COLORS.map((c) => `<button type="button" class="color-btn ${c === s.color ? 'active' : ''}" data-action="pick-staff-color" data-color="${c}" style="background:${c}" aria-label="Select color"></button>`).join('')}
              </div>
            </div>
            <div class="field full"><p class="field-hint" style="margin:0">Shift hours are used to suggest a late / early / on-time rating when a cashier clocks in and out. You can still rate any shift manually.</p></div>
            ${!isSelf ? `<div class="field full"><label class="checkbox"><input type="checkbox" name="active" ${s.active !== false ? 'checked' : ''} /> <span>Active — can sign in and take orders</span></label></div>` : ''}
          </div>
          <p class="field-hint">${existing ? 'Changing a PIN signs this person in with the new code immediately.' : 'Share the PIN privately with your team member.'}</p>
          <p class="form-error" id="staffFormError"></p>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${existing ? 'Save changes' : ICONS.plus + ' Add staff'}</button>
      </div>
    </form>`), 'modal-lg');
  const pinInput = $('#staffPin');
  if (pinInput) pinInput.addEventListener('input', () => { pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 4); });
  const staffNameInput = $('#staffName');
  if (staffNameInput) staffNameInput.addEventListener('input', syncStaffPhotoPreview);
  syncStaffPhotoPreview();
}

function saveStaff(form) {
  const id = form.dataset.id;
  const formData = new FormData(form);
  const existing = id ? getStaff(id) : null;
  const isSelf = existing && session.staff.id === existing.id;
  const name = String(formData.get('name') || '').trim();
  const roleRaw = String(formData.get('role') || 'cashier');
  const role = isSelf ? existing.role : (roleRaw === 'head' ? 'head' : roleRaw === 'manager' ? 'manager' : 'cashier');
  const pin = String(formData.get('pin') || '').trim();
  const color = String(formData.get('color') || PRODUCT_COLORS[0]);
  const active = isSelf ? true : formData.get('active') === 'on';
  const shiftStartRaw = String(formData.get('shiftStart') || '').trim();
  const shiftEndRaw = String(formData.get('shiftEnd') || '').trim();
  const shiftStart = cleanTimeHHMM(shiftStartRaw);
  const shiftEnd = cleanTimeHHMM(shiftEndRaw);
  const error = $('#staffFormError');
  if (staffPhotoBusy) { if (error) error.textContent = 'Please wait for the photo to finish processing.'; return; }
  const rawPhoto = String(staffPhotoDraft || '').trim();
  const photo = rawPhoto ? cleanProductPhoto(rawPhoto) : '';
  if (rawPhoto && !photo) { if (error) error.textContent = 'That photo is not valid. Remove it and upload it again.'; return; }
  if (!name) { if (error) error.textContent = 'Name is required.'; return; }
  if (!/^\d{4}$/.test(pin)) { if (error) error.textContent = 'PIN must be exactly 4 digits.'; return; }
  if ((shiftStartRaw && !shiftStart) || (shiftEndRaw && !shiftEnd)) { if (error) error.textContent = 'Enter shift times as HH:MM.'; return; }
  if ((shiftStart && !shiftEnd) || (!shiftStart && shiftEnd)) { if (error) error.textContent = 'Set both a shift start and end time, or leave both blank.'; return; }
  if (shiftStart && shiftEnd && shiftEnd <= shiftStart) { if (error) error.textContent = 'Shift end must be after the shift start (overnight shifts are not supported).'; return; }
  if (state.staff.some((s) => s.id !== id && s.active !== false && String(s.pin) === pin)) {
    if (error) error.textContent = 'That PIN is already used by another active staff member.'; return;
  }
  if (existing && isManagerRole(existing.role) && existing.active !== false) {
    const otherManagers = state.staff.filter((s) => s.id !== existing.id && isManagerRole(s.role) && s.active !== false);
    if (!otherManagers.length && (!isManagerRole(role) || !active)) {
      if (error) error.textContent = 'Keep at least one active head manager or manager account.'; return;
    }
  }
  const staff = {
    id: existing ? existing.id : uid('stf'),
    name,
    role,
    pin,
    color,
    active
  };
  if (photo) staff.photo = photo;
  if (shiftStart && shiftEnd) { staff.shiftStart = shiftStart; staff.shiftEnd = shiftEnd; }
  if (existing) {
    const before = { ...existing };
    Object.assign(existing, staff);
    if (shiftStart && shiftEnd) {
      existing.shiftStart = shiftStart;
      existing.shiftEnd = shiftEnd;
    } else {
      delete existing.shiftStart;
      delete existing.shiftEnd;
    }
    if (!photo) delete existing.photo;
    const saved = persistState();
    if (!saved) {
      for (const key of Object.keys(existing)) delete existing[key];
      Object.assign(existing, before);
      if (error) error.textContent = isQuotaError(storage.lastError)
        ? 'There is not enough browser storage to save this photo. Remove an older product photo or use a smaller image.'
        : 'Could not save because browser storage is unavailable.';
      return;
    }
    if (isSelf) {
      session.staff = { ...existing };
      renderShell();
    }
  } else {
    state.staff.push(staff);
    const saved = persistState();
    if (!saved) {
      state.staff = state.staff.filter((s) => s.id !== staff.id);
      if (error) error.textContent = isQuotaError(storage.lastError)
        ? 'There is not enough browser storage to save this photo. Remove an older product photo or use a smaller image.'
        : 'Could not save because browser storage is unavailable.';
      return;
    }
  }
  staffPhotoDraft = '';
  closeModal();
  renderStaffPage();
  toast(existing ? 'Staff member updated' : 'Staff member added', 'success');
}

/* ============================================================
   SETTINGS
   ============================================================ */
function renderSettingsPage() {
  const page = $('#settingsPage');
  if (!page) return;
  const s = state.settings;
  shopLogoDraft = cleanProductPhoto(s.logo);
  shopLogoBusy = false;
  shopLogoJob += 1;
  appLogoDraft = cleanProductPhoto(s.appLogo);
  appLogoBusy = false;
  appLogoJob += 1;
  const sizeKB = Math.max(0.1, new Blob([JSON.stringify(state)]).size / 1024).toFixed(1);
  const low = state.products.filter((p) => p.stock !== null && p.stock !== undefined && Number(p.stock) <= LOW_STOCK).length;
  page.innerHTML = `
    <div class="page-toolbar">
      <div><h2>Store settings</h2><p>Set up your store, tax and receipts. Changes are saved on this device.</p></div>
      <div class="toolbar-actions">
        <button type="submit" form="settingsForm" class="btn btn-primary">${ICONS.check} Save changes</button>
      </div>
    </div>

    <div class="card form-card cloud-status-card">
      <div class="cloud-status">
        <span class="cloud-status-dot" id="cloudStatusDot" data-state="local"></span>
        <div class="cloud-status-info">
          <strong id="cloudStatusTitle">Shared store</strong>
          <span id="cloudStatusDetail">Not connected</span>
        </div>
        <span class="cloud-status-version" id="cloudStatusVersion">v0 · this phone only</span>
      </div>
      <div class="cloud-status-actions" id="cloudStatusActions">${renderCloudStatusActions()}</div>
    </div>

    <form id="settingsForm" data-form="settings" class="settings-grid">
      <div class="settings-col">
        <div class="card form-card">
          <h3>Store details</h3>
          <p class="form-desc">Shown on receipts and the sign-in screen.</p>
          <div class="form-stack">
            <div class="field">
              <label for="setStoreName">Store name</label>
              <input class="input" id="setStoreName" name="storeName" value="${esc(s.storeName)}" maxlength="50" required />
            </div>
            <div class="field-row">
              <div class="field">
                <label for="setPhone">Phone</label>
                <input class="input" id="setPhone" name="phone" value="${esc(s.phone)}" maxlength="30" />
              </div>
              <div class="field">
                <label for="setCurrency">Currency symbol</label>
                <input class="input" id="setCurrency" name="currency" value="${esc(s.currency)}" maxlength="3" required />
              </div>
            </div>
            <div class="field">
              <label for="setRielRate">Riel exchange rate <span class="field-hint" style="font-weight:400">(1 ${esc(s.currency)} = ? ៛ — optional)</span></label>
              <div class="input-affix"><span class="affix">1${esc(s.currency)} =</span><input class="input" id="setRielRate" name="rielRate" type="number" min="0" step="1" value="${s.rielRate ? Number(s.rielRate) : ''}" placeholder="e.g. 4100" /><span class="affix suffix">៛</span></div>
              <p class="field-hint">Leave blank for a single currency. When set, every ${esc(s.currency)} amount also shows its Riel equivalent (${esc(s.currency)} × rate).</p>
            </div>
            <div class="field">
              <label for="setAddress">Address</label>
              <textarea class="textarea" id="setAddress" name="address" maxlength="160" rows="2">${esc(s.address)}</textarea>
            </div>
            ${isHeadManager() ? `<div class="field">
              <label>Shop profile photo <span class="field-hint" style="font-weight:400">(shown on receipts)</span></label>
              <div class="photo-field" id="shopLogoField">
                <div class="photo-preview shop-logo-preview${shopLogoDraft ? ' has-photo' : ''}" id="shopLogoPreview" aria-hidden="true"></div>
                <div class="photo-controls">
                  <div class="photo-actions">
                    <button type="button" class="btn btn-ghost btn-sm" data-action="shop-logo-pick">${ICONS.camera || ICONS.plus}<span id="shopLogoPickLabel">Upload logo</span></button>
                    <button type="button" class="btn btn-ghost btn-sm photo-remove" id="shopLogoRemove" data-action="shop-logo-remove" hidden>Remove logo</button>
                  </div>
                  <p class="field-hint photo-hint" id="shopLogoHint">JPG, PNG, WebP or GIF up to 15 MB. Your shop logo replaces the letter on receipts.</p>
                  <p class="form-error" id="shopLogoError" role="alert"></p>
                  <input type="file" id="shopLogoInput" class="photo-input" accept="image/*" hidden />
                </div>
              </div>
            </div>` : (s.logo ? `<div class="field"><label>Shop logo</label><div class="shop-logo-static"><img src="${esc(s.logo)}" alt="Shop logo" /></div></div>` : '')}
            ${isHeadManager() ? `<div class="field">
              <label>POS app logo <span class="field-hint" style="font-weight:400">(sidebar, sign-in and browser/app icon)</span></label>
              <div class="photo-field" id="appLogoField">
                <div class="photo-preview shop-logo-preview${appLogoDraft ? ' has-photo' : ''}" id="appLogoPreview" aria-hidden="true"></div>
                <div class="photo-controls">
                  <div class="photo-actions">
                    <button type="button" class="btn btn-ghost btn-sm" data-action="app-logo-pick">${ICONS.camera || ICONS.plus}<span id="appLogoPickLabel">Upload logo</span></button>
                    <button type="button" class="btn btn-ghost btn-sm photo-remove" id="appLogoRemove" data-action="app-logo-remove" hidden>Remove logo</button>
                  </div>
                  <p class="field-hint photo-hint" id="appLogoHint">JPG, PNG, WebP or GIF up to 15 MB. A square image works best.</p>
                  <p class="form-error" id="appLogoError" role="alert"></p>
                  <input type="file" id="appLogoInput" class="photo-input" accept="image/*" hidden />
                </div>
              </div>
            </div>` : ''}
          </div>
        </div>

        <div class="card form-card">
          <h3>Checkout &amp; receipts</h3>
          <p class="form-desc">Tax is calculated on the discounted subtotal.</p>
          <div class="form-stack">
            <div class="field-row">
              <div class="field">
                <label for="setTax">Tax rate (%)</label>
                <input class="input" id="setTax" name="taxRate" type="number" min="0" max="100" step="0.01" value="${esc(s.taxRate)}" required />
              </div>
              <div class="field">
                <label>Demo access</label>
                <label class="checkbox" style="padding-top:8px">
                  <input type="checkbox" name="showDemoHints" ${s.showDemoHints ? 'checked' : ''} />
                  <span>Show demo PIN hints on sign-in</span>
                </label>
              </div>
            </div>
            <div class="field">
              <label for="setFooter">Receipt footer</label>
              <textarea class="textarea" id="setFooter" name="receiptFooter" maxlength="240" rows="2">${esc(s.receiptFooter)}</textarea>
              <p class="field-hint">Appears at the bottom of printed receipts.</p>
            </div>
            ${isHeadManager() ? `<div class="field">
              <label for="setReceiptLayout">Receipt layout <span class="field-hint" style="font-weight:400">(head manager only)</span></label>
              <select class="select" id="setReceiptLayout" name="receiptLayout">
                <option value="standard" ${s.receiptLayout === 'standard' ? 'selected' : ''}>Standard</option>
                <option value="compact" ${s.receiptLayout === 'compact' ? 'selected' : ''}>Compact — smaller, saves paper</option>
                <option value="detailed" ${s.receiptLayout === 'detailed' ? 'selected' : ''}>Detailed — shows unit prices</option>
              </select>
              <label class="checkbox" style="margin-top:2px"><input type="checkbox" id="setReceiptShowLogo" name="receiptShowLogo" ${s.receiptShowLogo !== false ? 'checked' : ''} /> <span>Show the shop logo on receipts</span></label>
            </div>
            <div class="field">
              <label>Receipt preview</label>
              <div class="receipt-preview" id="receiptPreview">${receiptHTML(sampleReceiptOrder(), { layout: s.receiptLayout, showLogo: s.receiptShowLogo })}</div>
            </div>` : ''}
            <div class="field">
              <label for="setPrinterWidth">Receipt printer width</label>
              <select class="select" id="setPrinterWidth" name="printerWidth">
                <option value="32" ${Number(s.printerWidth) !== 48 ? 'selected' : ''}>58 mm · 32 characters</option>
                <option value="48" ${Number(s.printerWidth) === 48 ? 'selected' : ''}>80 mm · 48 characters</option>
              </select>
              <p class="field-hint">Used when printing straight to a Bluetooth receipt printer. Wi-Fi, USB and AirPrint printers print from the normal dialog.</p>
            </div>
            <div class="field">
              <label>Bluetooth receipt printer</label>
              <div id="printerStatus">${printerStatusHTML()}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="settings-col">
        <div class="card form-card">
          <h3>Appearance</h3>
          <p class="form-desc">Pick the look your team prefers. Applies instantly.</p>
          <div class="theme-options">
            <label class="theme-option">
              <input type="radio" name="theme" value="light" ${s.theme !== 'dark' ? 'checked' : ''} />
              <div class="theme-preview theme-light">
                <div class="theme-screen"><div class="ts-side"></div><div class="ts-main"><div class="ts-line"></div><div class="ts-line short"></div><div class="ts-grid"><i style="height:40%"></i><i style="height:70%"></i><i style="height:55%"></i></div></div></div>
              </div>
              <div class="theme-label"><span>Light</span><span class="radio-dot"></span></div>
            </label>
            <label class="theme-option">
              <input type="radio" name="theme" value="dark" ${s.theme === 'dark' ? 'checked' : ''} />
              <div class="theme-preview theme-dark">
                <div class="theme-screen"><div class="ts-side"></div><div class="ts-main"><div class="ts-line"></div><div class="ts-line short"></div><div class="ts-grid"><i style="height:60%"></i><i style="height:35%"></i><i style="height:85%"></i></div></div></div>
              </div>
              <div class="theme-label"><span>Dark</span><span class="radio-dot"></span></div>
            </label>
          </div>
        </div>

        <div class="card form-card">
          <h3>Store snapshot</h3>
          <p class="form-desc">Everything is stored locally in this browser.</p>
          <div class="about-line"><span>Products</span><b>${state.products.length}</b></div>
          <div class="about-line"><span>Low stock items</span><b>${low}</b></div>
          <div class="about-line"><span>Orders recorded</span><b>${state.orders.length}</b></div>
          <div class="about-line"><span>Staff accounts</span><b>${state.staff.length}</b></div>
          <div class="about-line"><span>Cup-count days</span><b>${Object.values(state.daily.days).filter((d) => d && d.cups).length}</b></div>
          <div class="about-line"><span>Checklist tasks</span><b>${state.daily.checklist.length}</b></div>
          <div class="about-line"><span>Attendance entries</span><b>${allAttendanceEntries().length}</b></div>
          <div class="about-line"><span>MN POS version</span><b>v${APP_VERSION}</b></div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="help" style="margin-top:14px;width:100%">${ICONS.search} View keyboard shortcuts</button>
        </div>
      </div>
    </form>

    <div class="card form-card" style="margin-top:15px">
      <h3>Data &amp; backup</h3>
      <p class="form-desc">Your sales data lives on this device. Download a backup regularly — clearing browser data will erase it.</p>
      <div class="data-action">
        <div class="data-action-info"><strong>Export backup</strong><span>Download all products, staff, settings, orders, cup counts, checklists, attendance and notes as a JSON file.</span></div>
        <button class="btn btn-ghost btn-sm" data-action="export-backup">${ICONS.download} Export</button>
      </div>
      <div class="data-action">
        <div class="data-action-info"><strong>Restore backup</strong><span>Replace everything on this device with a previous MN POS backup.</span></div>
        <button class="btn btn-ghost btn-sm" data-action="import-backup">${ICONS.upload} Restore</button>
      </div>
      ${isHeadManager() ? `<div class="data-action">
        <div class="data-action-info"><strong>Clear sales history</strong><span>Delete all ${state.orders.length} order${state.orders.length === 1 ? '' : 's'} and reset receipt numbering. Products, staff, settings, cup counts, checklists, attendance and notes stay.</span></div>
        <button class="btn btn-ghost btn-sm" data-action="clear-sales" style="color:var(--danger)">${ICONS.trash} Clear</button>
      </div>
      <div class="data-action">
        <div class="data-action-info"><strong>Clear attendance history</strong><span>Delete all ${allAttendanceEntries().length} attendance entr${allAttendanceEntries().length === 1 ? 'y' : 'ies'} and the manager notes attached to them. Staff accounts and sales stay.</span></div>
        <button class="btn btn-ghost btn-sm" data-action="clear-attendance" style="color:var(--danger)">${ICONS.trash} Clear</button>
      </div>
      <div class="data-action">
        <div class="data-action-info"><strong>Clear cup count history</strong><span>Delete every recorded cup count (${dailyHistoryDays().length} day${dailyHistoryDays().length === 1 ? '' : 's'}) including today's. Checklist ticks and everything else stay.</span></div>
        <button class="btn btn-ghost btn-sm" data-action="clear-cup-counts" style="color:var(--danger)">${ICONS.trash} Clear</button>
      </div>` : ''}
      <div class="data-action">
        <div class="data-action-info"><strong>Reset this phone</strong><span>${cloudSession ? 'Wipe this phone\'s local copy and re-download the latest data from the shared store.' : 'Wipe everything on this phone. It will start fresh.'}</span></div>
        <button class="btn btn-danger btn-sm" data-action="factory-reset">Reset</button>
      </div>
      <div class="storage-meter"><span>Local storage used</span><span><b>${sizeKB} KB</b> · saved automatically</span></div>
    </div>`;
  syncShopLogoPreview();
  syncAppLogoPreview();
}

function saveSettings(form) {
  const data = new FormData(form);
  const storeName = String(data.get('storeName') || '').trim();
  const currency = String(data.get('currency') || '$').trim().replace(/[<>&"']/g, '').slice(0, 4) || '$';
  const taxRate = Number(data.get('taxRate'));
  const rielRateRaw = String(data.get('rielRate') || '').trim();
  const rielRate = rielRateRaw === '' ? 0 : Number(rielRateRaw);
  if (!storeName) { toast('Store name cannot be empty.', 'error'); return; }
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) { toast('Tax rate must be between 0 and 100.', 'error'); return; }
  if (!Number.isFinite(rielRate) || rielRate < 0 || rielRate > 999999) { toast('Riel rate must be a positive number.', 'error'); return; }
  if (shopLogoBusy || appLogoBusy) { toast('Please wait for the logo to finish processing.', 'error'); return; }
  const logo = isHeadManager() ? cleanProductPhoto(shopLogoDraft) : cleanProductPhoto(state.settings.logo);
  const appLogo = isHeadManager() ? cleanProductPhoto(appLogoDraft) : cleanProductPhoto(state.settings.appLogo);
  state.settings = {
    ...state.settings,
    storeName,
    address: String(data.get('address') || '').trim(),
    phone: String(data.get('phone') || '').trim(),
    currency,
    rielRate: round2(rielRate),
    taxRate: round2(taxRate),
    receiptFooter: String(data.get('receiptFooter') || '').trim(),
    printerWidth: Number(data.get('printerWidth')) === 48 ? 48 : 32,
    receiptLayout: isHeadManager()
      ? (['compact', 'detailed'].includes(String(data.get('receiptLayout'))) ? String(data.get('receiptLayout')) : 'standard')
      : state.settings.receiptLayout,
    receiptShowLogo: isHeadManager() ? data.get('receiptShowLogo') === 'on' : state.settings.receiptShowLogo,
    showDemoHints: data.get('showDemoHints') === 'on',
    theme: String(data.get('theme') || state.settings.theme) === 'dark' ? 'dark' : 'light'
  };
  if (logo) state.settings.logo = logo;
  else delete state.settings.logo;
  if (appLogo) state.settings.appLogo = appLogo;
  else delete state.settings.appLogo;
  persistState();
  applyTheme(state.settings.theme);
  applyBranding();
  renderShell();
  renderSettingsPage();
  toast('Settings saved', 'success');
}

function exportBackup() {
  const payload = { app: 'mn-pos', version: APP_VERSION, exportedAt: new Date().toISOString(), data: state };
  downloadFile(JSON.stringify(payload, null, 2), 'mn-pos-backup-' + new Date().toISOString().slice(0, 10) + '.json', 'application/json');
  toast('Backup downloaded', 'success');
}

function readFileText(file) {
  // File.text() is missing on old Safari.
  if (file && typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Could not read the file.'));
    reader.readAsText(file);
  });
}

async function handleImportFile(event) {
  const input = event.target;
  const file = input.files && input.files[0];
  input.value = '';
  if (!file) return;
  let parsed;
  try {
    parsed = JSON.parse(await readFileText(file));
  } catch (err) {
    toast('That file is not valid JSON.', 'error');
    return;
  }
  const data = parsed && parsed.data ? parsed.data : parsed;
  if (!data || typeof data !== 'object' || !Array.isArray(data.staff) || !Array.isArray(data.products) || !Array.isArray(data.categories) || !Array.isArray(data.orders) || !data.settings) {
    toast('That does not look like an MN POS backup.', 'error');
    return;
  }
  const dailyDayCount = data.daily && data.daily.days && typeof data.daily.days === 'object'
    ? Object.values(data.daily.days).filter((d) => d && d.cups).length : 0;
  const attendanceDayCount = data.attendance && data.attendance.days && typeof data.attendance.days === 'object'
    ? Object.keys(data.attendance.days).length : 0;
  confirmDialog({
    title: 'Restore this backup?',
    message: 'This replaces everything on this device with <b>' + data.products.length + ' products</b>, <b>' + data.staff.length + ' staff</b>, <b>' + data.orders.length + ' orders</b>, <b>' + dailyDayCount + ' cup-count day' + (dailyDayCount === 1 ? '' : 's') + '</b> and <b>' + attendanceDayCount + ' attendance day' + (attendanceDayCount === 1 ? '' : 's') + '</b>. You will be signed out.',
    confirmText: 'Restore backup',
    onConfirm: () => performRestore(data)
  });
}

async function performRestore(data) {
  const next = normalizeState(data);
  const connected = Boolean(CLOUD_ENABLED && cloudSession);
  if (connected) {
    if (!navigator.onLine) { toast('Restoring a backup needs an internet connection to update the shared store.', 'error'); return; }
    if (pendingCount() > 0) { toast('Wait for pending changes to sync before restoring a backup.', 'error'); return; }
    try {
      const res = await cloudRpc('replace_store_state', { p_op_id: newOpId(), p_since_version: syncVersion, p_new_state: next });
      if (res && res.exists === false) throw new CloudError('Shared store is not set up.');
      await applyServerResponse(res);
      storage.sessionRemove(CART_KEY);
      await storage.flush();
      location.reload();
    } catch (err) {
      toast(isCloudNetworkError(err) ? 'No connection — the backup was not restored.' : ((err && err.message) || 'Could not restore the backup.'), 'error');
    }
    return;
  }
  state = next;
  persistState();
  storage.sessionRemove(CART_KEY);
  await storage.flush();
  location.reload();
}

async function performClearSales() {
  if (!isHeadManager()) { toast('Head manager access required.', 'error'); return; }
  const connected = Boolean(CLOUD_ENABLED && cloudSession);
  if (connected) {
    if (!navigator.onLine) { toast('Clearing sales needs an internet connection to update the shared store.', 'error'); return; }
    if (pendingCount() > 0) { toast('Wait for pending changes to sync before clearing sales.', 'error'); return; }
    const next = jsonClone(state);
    next.orders = [];
    next.counters.nextOrder = 1001;
    try {
      const res = await cloudRpc('replace_store_state', { p_op_id: newOpId(), p_since_version: syncVersion, p_new_state: next });
      if (res && res.exists === false) throw new CloudError('Shared store is not set up.');
      await applyServerResponse(res);
      renderSettingsPage();
      toast('Sales history cleared across the shared store', 'info');
    } catch (err) {
      toast(isCloudNetworkError(err) ? 'No connection — sales history was not cleared.' : ((err && err.message) || 'Could not clear sales history.'), 'error');
    }
    return;
  }
  state.orders = [];
  state.counters.nextOrder = 1001;
  persistState();
  renderSettingsPage();
  toast('Sales history cleared', 'info');
}

function clearAttendanceFrom(data) {
  data.attendance = { days: {} };
}
function clearCupCountsFrom(data) {
  Object.keys(data.daily.days).forEach((key) => {
    const day = data.daily.days[key];
    if (!day) return;
    delete day.cups;
    if (!day.tasks || !Object.keys(day.tasks).length) delete data.daily.days[key];
  });
}

async function performClearData(kind) {
  if (!isHeadManager()) { toast('Head manager access required.', 'error'); return; }
  const connected = Boolean(CLOUD_ENABLED && cloudSession);
  const apply = (data) => {
    if (kind === 'attendance') clearAttendanceFrom(data);
    else clearCupCountsFrom(data);
  };
  if (connected) {
    if (!navigator.onLine) { toast('Clearing this needs an internet connection to update the shared store.', 'error'); return; }
    if (pendingCount() > 0) { toast('Wait for pending changes to sync first.', 'error'); return; }
    const next = jsonClone(state);
    apply(next);
    try {
      const res = await cloudRpc('replace_store_state', { p_op_id: newOpId(), p_since_version: syncVersion, p_new_state: next });
      if (res && res.exists === false) throw new CloudError('Shared store is not set up.');
      await applyServerResponse(res);
      renderSettingsPage();
      toast(kind === 'attendance' ? 'Attendance history cleared across the shared store' : 'Cup count history cleared across the shared store', 'info');
    } catch (err) {
      toast(isCloudNetworkError(err) ? 'No connection — nothing was cleared.' : ((err && err.message) || 'Could not clear the data.'), 'error');
    }
    return;
  }
  apply(state);
  persistState();
  renderSettingsPage();
  toast(kind === 'attendance' ? 'Attendance history cleared' : 'Cup count history cleared', 'info');
}

async function performFactoryReset() {
  stopCloudSync();
  const keepSession = Boolean(CLOUD_ENABLED && cloudSession);
  storage.remove(STORAGE_KEY);
  storage.remove(CLOUD_SYNC_KEY);
  storage.sessionRemove(CART_KEY);
  if (!keepSession) saveCloudSession(null);
  try { await storage.flush(); } catch (e) { /* ignore */ }
  location.reload();
}

/* ============================================================
   REPORTS
   ============================================================ */
const REPORT_LABELS = { today: 'Today', yesterday: 'Yesterday', '7d': 'Last 7 days', '30d': 'Last 30 days' };

function reportRangesForRole() {
  if (isHeadManager()) return ['today', 'yesterday', '7d', '30d'];
  return ['today', 'yesterday', '7d'];
}
function clampReportRange() {
  if (!reportRangesForRole().includes(reportRange)) reportRange = 'today';
}

function reportOrders(range) {
  if (range === 'yesterday') {
    const start = startOfYesterday();
    const end = startOfToday();
    return state.orders.filter((o) => {
      const d = new Date(o.createdAt);
      return d >= start && d < end;
    });
  }
  const start = rangeStart(range);
  return state.orders.filter((o) => new Date(o.createdAt) >= start);
}

function reportBucketData(range, orders) {
  const buckets = [];
  if (range === 'today' || range === 'yesterday') {
    const labels = ['12a', '3a', '6a', '9a', '12p', '3p', '6p', '9p'];
    for (let i = 0; i < 8; i++) buckets.push({ label: labels[i], fullLabel: labels[i], value: 0 });
    orders.forEach((o) => {
      const h = new Date(o.createdAt).getHours();
      buckets[Math.min(7, Math.floor(h / 3))].value += o.total;
    });
  } else if (range === '7d') {
    const start = startOfToday();
    start.setDate(start.getDate() - 6);
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      buckets.push({
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        fullLabel: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
        value: 0,
        day: d.getTime()
      });
    }
    orders.forEach((o) => {
      const od = new Date(o.createdAt);
      od.setHours(0, 0, 0, 0);
      const diff = Math.round((od.getTime() - start.getTime()) / 86400000);
      if (diff >= 0 && diff < 7) buckets[diff].value += o.total;
    });
  } else {
    const start = startOfToday();
    start.setDate(start.getDate() - 29);
    for (let i = 0; i < 10; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i * 3);
      const end = new Date(d);
      end.setDate(end.getDate() + 2);
      buckets.push({
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        fullLabel: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' – ' + end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        value: 0,
        day: d.getTime()
      });
    }
    orders.forEach((o) => {
      const od = new Date(o.createdAt);
      od.setHours(0, 0, 0, 0);
      const diff = Math.round((od.getTime() - start.getTime()) / 86400000);
      const idx = Math.floor(diff / 3);
      if (idx >= 0 && idx < 10) buckets[idx].value += o.total;
    });
  }
  buckets.forEach((b) => { b.value = round2(b.value); });
  return buckets;
}

function renderReportsPage() {
  const page = $('#reportsPage');
  if (!page) return;
  clampReportRange();
  const allInRange = reportOrders(reportRange);
  const paid = allInRange.filter((o) => !o.refunded);
  const refunded = allInRange.filter((o) => o.refunded);
  const revenue = round2(paid.reduce((sum, o) => sum + o.total, 0));
  const itemsSold = paid.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.qty, 0), 0);
  const avg = paid.length ? revenue / paid.length : 0;
  const refundTotal = round2(refunded.reduce((sum, o) => sum + o.total, 0));
  const buckets = reportBucketData(reportRange, paid);
  const maxBucket = Math.max(0, ...buckets.map((b) => b.value));
  const chartEmpty = buckets.every((b) => b.value === 0);
  const cashOrders = paid.filter((o) => o.payment && o.payment.method === 'cash');
  const cardOrders = paid.filter((o) => !o.payment || o.payment.method === 'card');
  const abaOrders = paid.filter((o) => o.payment && o.payment.method === 'aba');
  const cashTotal = round2(cashOrders.reduce((s, o) => s + o.total, 0));
  const cardTotal = round2(cardOrders.reduce((s, o) => s + o.total, 0));
  const abaTotal = round2(abaOrders.reduce((s, o) => s + o.total, 0));
  const mixTotal = cashTotal + cardTotal + abaTotal;
  const cashPct = mixTotal ? Math.round(cashTotal / mixTotal * 100) : 0;
  const cardPct = mixTotal ? Math.round(cardTotal / mixTotal * 100) : 0;
  const abaPct = Math.max(0, 100 - cashPct - cardPct);
  const mixGradient = mixTotal
    ? `conic-gradient(var(--accent) 0 ${cashPct}%, var(--teal) ${cashPct}% ${cashPct + cardPct}%, var(--pink) ${cashPct + cardPct}% 100%)`
    : 'conic-gradient(var(--surface-3) 0 100%)';

  const productMap = new Map();
  paid.forEach((o) => o.items.forEach((i) => {
    const key = i.productId || i.name;
    const entry = productMap.get(key) || { productId: i.productId || null, name: i.name, emoji: i.emoji, color: i.color, qty: 0, revenue: 0 };
    entry.name = i.name;
    entry.qty += i.qty;
    entry.revenue += i.price * i.qty;
    productMap.set(key, entry);
  }));
  const topProducts = Array.from(productMap.values()).sort((a, b) => b.qty - a.qty).slice(0, 5);

  const staffMap = new Map();
  paid.forEach((o) => {
    const key = o.staff ? o.staff.id || o.staff.name : 'unknown';
    const entry = staffMap.get(key) || { name: o.staff ? o.staff.name : 'Unknown', revenue: 0, count: 0, id: o.staff ? o.staff.id : null };
    entry.revenue += o.total;
    entry.count += 1;
    staffMap.set(key, entry);
  });
  const staffRank = Array.from(staffMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  const maxStaff = staffRank.length ? staffRank[0].revenue : 0;
  const lowStock = state.products.filter((p) => p.stock !== null && p.stock !== undefined && Number(p.stock) <= LOW_STOCK)
    .sort((a, b) => Number(a.stock) - Number(b.stock)).slice(0, 6);

  page.innerHTML = `
    <div class="page-toolbar">
      <div><h2>Store performance</h2><p>${REPORT_LABELS[reportRange]} · ${paid.length} paid order${paid.length === 1 ? '' : 's'}${refunded.length ? ' · ' + refunded.length + ' refunded' : ''}</p></div>
      <div class="toolbar-actions">
        <div class="segmented" aria-label="Report range">
          ${reportRangesForRole().map((range) => `<button class="${reportRange === range ? 'active' : ''}" data-action="report-range" data-range="${range}">${range === '7d' ? '7 days' : range === '30d' ? '30 days' : REPORT_LABELS[range]}</button>`).join('')}
        </div>
        <button class="btn btn-ghost btn-sm" data-action="report-export">${ICONS.download} Export</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="card kpi-card">
        <span class="kpi-icon">${ICONS.wallet}</span>
        <span class="kpi-label">Net sales</span>
        <strong class="kpi-value">${money(revenue)}</strong>
        <span class="kpi-sub">${refunded.length ? money(refundTotal) + ' refunded' : 'No refunds this period'}</span>
      </div>
      <div class="card kpi-card">
        <span class="kpi-icon green">${ICONS.receipt}</span>
        <span class="kpi-label">Paid orders</span>
        <strong class="kpi-value">${paid.length}</strong>
        <span class="kpi-sub">${refunded.length ? refunded.length + ' refunded order' + (refunded.length === 1 ? '' : 's') : 'All orders completed'}</span>
      </div>
      <div class="card kpi-card">
        <span class="kpi-icon amber">${ICONS.trend}</span>
        <span class="kpi-label">Average order</span>
        <strong class="kpi-value">${money(avg)}</strong>
        <span class="kpi-sub">Per paid order</span>
      </div>
      <div class="card kpi-card">
        <span class="kpi-icon pink">${ICONS.package}</span>
        <span class="kpi-label">Items sold</span>
        <strong class="kpi-value">${itemsSold}</strong>
        <span class="kpi-sub">Across ${paid.length} order${paid.length === 1 ? '' : 's'}</span>
      </div>
    </div>

    <div class="reports-grid">
      <div class="card chart-card">
        <div class="card-head">
          <div><h3>Revenue</h3><p>${REPORT_LABELS[reportRange]} · ${buckets.length} intervals</p></div>
          <div class="chart-total"><span>Total</span>${money(revenue)}</div>
        </div>
        <div class="bar-chart">
          ${buckets.map((b) => {
            const h = maxBucket ? Math.max(2, b.value / maxBucket * 100) : 0;
            return `<div class="chart-col" title="${esc(b.fullLabel)} — ${esc(money(b.value))}">
              <div class="chart-bar-wrap"><div class="chart-bar ${b.value ? '' : 'zero'}" style="height:${h}%" data-value="${esc(money(b.value))}"></div></div>
              <span class="chart-label">${esc(b.label)}</span>
            </div>`;
          }).join('')}
          ${chartEmpty ? '<div class="chart-empty">No sales in this period yet</div>' : ''}
        </div>
      </div>

      <div class="card chart-card">
        <div class="card-head"><div><h3>Payment mix</h3><p>How customers paid</p></div></div>
        <div class="donut-wrap">
          <div class="donut" style="background:${mixGradient}">
            <div class="donut-center"><span>Total</span><strong>${money(mixTotal)}</strong></div>
          </div>
          <div class="legend">
            <div class="legend-row"><span class="legend-dot" style="background:var(--accent)"></span><span class="legend-name">Cash · ${cashOrders.length}</span><span class="legend-val">${money(cashTotal)}</span><span class="legend-pct">${cashPct}%</span></div>
            <div class="legend-row"><span class="legend-dot" style="background:var(--teal)"></span><span class="legend-name">Card · ${cardOrders.length}</span><span class="legend-val">${money(cardTotal)}</span><span class="legend-pct">${cardPct}%</span></div>
            <div class="legend-row"><span class="legend-dot" style="background:var(--pink)"></span><span class="legend-name">ABA · ${abaOrders.length}</span><span class="legend-val">${money(abaTotal)}</span><span class="legend-pct">${abaPct}%</span></div>
          </div>
        </div>
        <p class="field-hint" style="margin-top:16px">Refunded orders are excluded from these totals.</p>
      </div>
    </div>

    <div class="reports-grid-2">
      <div class="card chart-card">
        <div class="card-head"><div><h3>Top products</h3><p>Best sellers by units</p></div><span class="count-pill">${topProducts.length}</span></div>
        ${topProducts.length ? `<div class="rank-list">
          ${topProducts.map((p, i) => {
            const liveProduct = p.productId ? getProduct(p.productId) : null;
            const photo = liveProduct && liveProduct.photo ? liveProduct.photo : '';
            return `<div class="rank-item">
            <span class="rank-num">${i + 1}</span>
            <div class="rank-main">
              <div class="rank-top"><span class="rank-name">${photo ? `<span class="rank-thumb"><img src="${esc(photo)}" alt="" loading="lazy" /></span>` : `${esc(p.emoji || '')} `}${esc(p.name)}</span><span class="rank-meta"><b>${p.qty}</b> sold · ${money(p.revenue)}</span></div>
              <div class="progress"><i style="width:${Math.round(p.qty / topProducts[0].qty * 100)}%"></i></div>
            </div>
          </div>`;
          }).join('')}
        </div>` : '<div class="mini-empty">No products sold in this period yet.<br>Sales will rank here automatically.</div>'}
      </div>

      <div class="card chart-card">
        <div class="card-head"><div><h3>Team performance</h3><p>Sales by staff member</p></div><span class="count-pill">${staffRank.length}</span></div>
        ${staffRank.length ? `<div class="rank-list">
          ${staffRank.map((s) => {
            const member = s.id ? getStaff(s.id) : null;
            return `<div class="rank-item staff-rank">
              ${staffAvatarHTML(member || { name: s.name, color: '#6366f1' }, 'avatar')}
              <div class="rank-main">
                <div class="rank-top"><span class="rank-name">${esc(s.name)}</span><span class="rank-meta"><b>${money(s.revenue)}</b> · ${s.count} order${s.count === 1 ? '' : 's'}</span></div>
                <div class="progress"><i style="width:${maxStaff ? Math.max(4, Math.round(s.revenue / maxStaff * 100)) : 0}%"></i></div>
              </div>
            </div>`;
          }).join('')}
        </div>` : '<div class="mini-empty">No team sales in this period yet.</div>'}
      </div>
    </div>

    <div class="card chart-card">
      <div class="card-head">
        <div><h3>Low stock</h3><p>Items at ${LOW_STOCK} units or fewer</p></div>
        <button class="btn btn-ghost btn-sm" data-action="goto-products">${ICONS.package} Manage products</button>
      </div>
      ${lowStock.length ? `<div class="low-stock-list">
        ${lowStock.map((p) => `<div class="low-stock-row">
          ${productThumbHTML('p-emoji', { photo: p.photo, emoji: p.emoji || '📦', color: p.color })}
          <span class="ls-name">${esc(p.name)}</span>
          <span class="ls-count ${Number(p.stock) <= 0 ? 'out' : ''}">${Number(p.stock) <= 0 ? 'Sold out' : p.stock + ' left'}</span>
        </div>`).join('')}
      </div>` : '<div class="mini-empty">All tracked products are well stocked. 🎉</div>'}
    </div>

    ${cupReportsCardHTML(reportRange)}

    ${isHeadManager() ? cupTypeSalesCardHTML(reportRange) : ''}

    ${expenseReportsCardHTML(reportRange)}

    ${isHeadManager() ? salaryCardHTML() : ''}`;
}

// Head-manager report of products sold as only-small, only-large or hot cup.
function cupTypeSalesCardHTML(range) {
  const orders = reportOrders(range).filter((o) => !o.refunded);
  const counts = { small: 0, large: 0, hot: 0 };
  orders.forEach((o) => (o.items || []).forEach((i) => {
    const live = i.productId ? getProduct(i.productId) : null;
    // Small & Large products count by the size that was sold.
    const variant = String(i.variantId || i.variantLabel || '').toLowerCase();
    let type = '';
    if (variant.startsWith('small')) type = 'small';
    else if (variant.startsWith('large')) type = 'large';
    else if (CUP_TYPES.includes(String(i.cupType))) type = String(i.cupType);
    else if (live) type = productCupType(live);
    if (counts[type] !== undefined) counts[type] += Number(i.qty) || 0;
  }));
  const total = counts.small + counts.large + counts.hot;
  return `<div class="card chart-card" id="cupTypeSalesCard">
    <div class="card-head">
      <div><h3>Cup type sales</h3><p>${REPORT_LABELS[range] || 'This period'} · small, large and hot cups sold</p></div>
      <span class="count-pill">${total} cup${total === 1 ? '' : 's'}</span>
    </div>
    <div class="cup-type-stats">
      <div class="cup-type-stat"><span class="cts-icon">🥤</span><span class="cts-label">Only small</span><strong>${counts.small}</strong></div>
      <div class="cup-type-stat"><span class="cts-icon">🥤</span><span class="cts-label">Only large</span><strong>${counts.large}</strong></div>
      <div class="cup-type-stat"><span class="cts-icon">☕</span><span class="cts-label">Hot cup</span><strong>${counts.hot}</strong></div>
    </div>
    <p class="field-hint" style="margin:14px 0 0">Counted from every sale. Only the head manager sees this report.</p>
  </div>`;
}

/* ============================================================
   DAILY OPERATIONS (cup counts + checklist)
   ============================================================ */
function personName(person, fallback) {
  if (person && person.name) return person.name;
  return fallback === undefined ? 'Staff' : fallback;
}

function dailyHistoryDays() {
  return Object.values(state.daily.days)
    .filter((d) => d && d.cups && d.cups.openingSmall !== null && d.cups.openingSmall !== undefined && d.cups.openingLarge !== null && d.cups.openingLarge !== undefined)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function taskListHTML(phaseId) {
  const day = state.daily.days[todayKey()];
  const tasks = state.daily.checklist.filter((t) => t.phase === phaseId);
  if (!tasks.length) {
    return `<div class="task-empty">
      <span>${isManager() ? 'No tasks in this phase yet.' : 'No tasks have been added for this phase yet.'}</span>
      ${isManager() ? `<button type="button" class="link-btn" data-action="checklist-manage">Add tasks</button>` : ''}
    </div>`;
  }
  return `<div class="task-list">${tasks.map((task) => {
    const entry = day && day.tasks ? day.tasks[task.id] : null;
    const done = Boolean(entry);
    return `<button type="button" class="task-row ${done ? 'done' : ''}" data-action="toggle-task" data-id="${esc(task.id)}" role="checkbox" aria-checked="${done ? 'true' : 'false'}">
      <span class="task-check">${ICONS.check}</span>
      <span class="task-body">
        <span class="task-text">${esc(task.text)}</span>
        ${done
          ? `<span class="task-meta">Ticked by ${esc(personName(entry.by))}${entry.at ? ' · ' + esc(formatTime(entry.at)) : ''}</span>`
          : '<span class="task-meta task-meta-idle">Tap to tick when finished</span>'}
      </span>
    </button>`;
  }).join('')}</div>`;
}

function phaseCardHTML(phase) {
  const key = todayKey();
  const day = state.daily.days[key];
  const cups = day && day.cups;
  const math = cups ? cupMath(cups) : null;
  const tasks = state.daily.checklist.filter((t) => t.phase === phase.id);
  const doneCount = tasks.filter((t) => day && day.tasks && day.tasks[t.id]).length;
  const icon = phase.id === 'opening' ? ICONS.sun : phase.id === 'handover' ? ICONS.swap : ICONS.moon;
  let note = '';
  if (phase.id === 'opening') {
    note = cups ? `Opening count recorded: ${math.opening} cups (${math.openingSmall} small · ${math.openingLarge} large · ${math.openingHot} hot)` : 'Opening cup count not recorded yet';
  } else if (phase.id === 'closing') {
    note = !cups
      ? 'Closing unlocks once the opening count is saved'
      : (math.closed ? `Closing count recorded: ${math.closing} cups · ${math.used} cups used` : 'Closing cup count not recorded yet');
  }
  return `<div class="card phase-card" data-phase="${esc(phase.id)}">
    <div class="phase-head">
      <div class="phase-title">
        <span class="phase-icon phase-icon-${esc(phase.id)}">${icon}</span>
        <div><h3>${esc(phase.label)}</h3><p>${esc(phase.hint)}</p></div>
      </div>
      <span class="phase-count ${tasks.length && doneCount === tasks.length ? 'done' : ''}">${doneCount}/${tasks.length}</span>
    </div>
    <div class="phase-note">${esc(note)}</div>
    ${taskListHTML(phase.id)}
  </div>`;
}

function cupOpeningFormHTML(cups, editing) {
  const smallVal = dailyState.drafts.openingSmall !== null ? dailyState.drafts.openingSmall : (cups ? cups.openingSmall : '');
  const largeVal = dailyState.drafts.openingLarge !== null ? dailyState.drafts.openingLarge : (cups ? cups.openingLarge : '');
  const hotVal = dailyState.drafts.openingHot !== null ? dailyState.drafts.openingHot : (cups ? cups.openingHot : '');
  return `<form data-form="cup-opening" class="cup-form" autocomplete="off">
    <div class="cup-form-head">
      <span class="cup-step">1</span>
      <div><strong>${editing ? 'Edit opening count' : 'Record opening count'}</strong><p>${editing ? 'Correct a mistake before closing. Every change is logged.' : 'Count every cup on hand before the first sale of the day.'}</p></div>
    </div>
    <div class="cup-count-fields">
      <div class="field">
        <label for="cupOpeningSmall">Small cups</label>
        <input class="input" id="cupOpeningSmall" name="openingSmall" type="number" inputmode="numeric" min="0" step="1" placeholder="0" value="${esc(smallVal)}" autofocus />
      </div>
      <div class="field">
        <label for="cupOpeningLarge">Large cups</label>
        <input class="input" id="cupOpeningLarge" name="openingLarge" type="number" inputmode="numeric" min="0" step="1" placeholder="0" value="${esc(largeVal)}" />
      </div>
      <div class="field">
        <label for="cupOpeningHot">Hot cups</label>
        <input class="input" id="cupOpeningHot" name="openingHot" type="number" inputmode="numeric" min="0" step="1" placeholder="0" value="${esc(hotVal)}" />
      </div>
    </div>
    <div class="cup-live-preview" id="cupOpeningPreview"></div>
    <p class="form-error" id="cupOpeningError"></p>
    <div class="cup-form-actions">
      ${editing ? '<button type="button" class="btn btn-ghost" data-action="cup-cancel-edit-opening">Cancel</button>' : ''}
      <button type="submit" class="btn btn-primary" style="flex:1">${ICONS.check} ${editing ? 'Save changes' : 'Save opening count'}</button>
    </div>
  </form>`;
}

function cupCardHTML(key, cups) {
  const manager = isManager();
  if (!cups || dailyState.editingOpening) {
    return `<div class="card cup-card" id="cupCard">
      <div class="cup-card-head">
        <div><h3>Cup count</h3><p>Count small, large and hot cups separately.</p></div>
        <span class="badge badge-neutral">${cups ? 'Editing' : 'Not opened'}</span>
      </div>
      ${cupOpeningFormHTML(cups, Boolean(cups))}
    </div>`;
  }
  const m = cupMath(cups);
  const openTime = cups.openingAt ? formatTime(cups.openingAt) : '';
  const closeTime = cups.closingAt ? formatTime(cups.closingAt) : '';
  const logs = Array.isArray(cups.log) ? cups.log.slice().reverse() : [];
  return `<div class="card cup-card" id="cupCard">
    <div class="cup-card-head">
      <div><h3>Cup count</h3><p>Small, large and hot cups, counted separately.</p></div>
      <span class="badge ${m.closed ? 'badge-ok' : 'badge-low'}">${m.closed ? 'Closed' : 'Open'}</span>
    </div>
    <div class="cup-summary">
      <div class="cup-row"><span>Opening · small</span><b>${m.openingSmall}</b></div>
      <div class="cup-row"><span>Opening · large</span><b>${m.openingLarge}</b></div>
      <div class="cup-row"><span>Opening · hot</span><b>${m.openingHot}</b></div>
      <div class="cup-row subtotal"><span>Total available</span><b>${m.opening}</b></div>
      <div class="cup-row"><span>Closing · small</span><b>${m.closed ? '−' + m.closingSmall : '—'}</b></div>
      <div class="cup-row"><span>Closing · large</span><b>${m.closed ? '−' + m.closingLarge : '—'}</b></div>
      <div class="cup-row"><span>Closing · hot</span><b>${m.closed ? '−' + m.closingHot : '—'}</b></div>
      <div class="cup-row total"><span>Cups used</span><b>${m.closed ? m.used : '—'}</b></div>
    </div>
    <div class="cup-audit">
      ${cups.openingBy ? `<span>${ICONS.cup} Opened by <b>${esc(personName(cups.openingBy))}</b>${openTime ? ' at ' + esc(openTime) : ''}</span>` : ''}
      ${m.closed && cups.closingBy ? `<span>${ICONS.check} Closed by <b>${esc(personName(cups.closingBy))}</b>${closeTime ? ' at ' + esc(closeTime) : ''}</span>` : ''}
      ${cups.editedBy ? `<span>${ICONS.edit} Corrected by <b>${esc(personName(cups.editedBy))}</b>${cups.editedAt ? ' at ' + esc(formatDateTime(cups.editedAt)) : ''}</span>` : ''}
    </div>
    ${logs.length ? `<details class="cup-activity">
      <summary>Activity log <span class="count-pill">${logs.length}</span></summary>
      <div class="cup-log">
        ${logs.map((entry) => `<div class="cup-log-row">
          <span>${esc(entry.text)}</span>
          <small>${esc(personName(entry.by))}${entry.at ? ' · ' + esc(formatDateTime(entry.at)) : ''}</small>
        </div>`).join('')}
      </div>
    </details>` : ''}
    ${!m.closed ? `
      <div class="cup-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-action="cup-edit-opening">${ICONS.edit} Edit opening</button>
      </div>
      <form data-form="cup-closing" class="cup-closing" autocomplete="off">
        <div class="cup-form-head">
          <span class="cup-step">2</span>
          <div><strong>Record closing count</strong><p>Cups left on hand at the end of the day.</p></div>
        </div>
        <div class="cup-count-fields">
          <div class="field">
            <label for="cupClosingSmall">Small cups</label>
            <input class="input" id="cupClosingSmall" name="closingSmall" type="number" inputmode="numeric" min="0" step="1" placeholder="e.g. 66" value="${esc(dailyState.drafts.closingSmall !== null ? dailyState.drafts.closingSmall : '')}" />
          </div>
          <div class="field">
            <label for="cupClosingLarge">Large cups</label>
            <input class="input" id="cupClosingLarge" name="closingLarge" type="number" inputmode="numeric" min="0" step="1" placeholder="e.g. 30" value="${esc(dailyState.drafts.closingLarge !== null ? dailyState.drafts.closingLarge : '')}" />
          </div>
          <div class="field">
            <label for="cupClosingHot">Hot cups</label>
            <input class="input" id="cupClosingHot" name="closingHot" type="number" inputmode="numeric" min="0" step="1" placeholder="e.g. 6" value="${esc(dailyState.drafts.closingHot !== null ? dailyState.drafts.closingHot : '')}" />
          </div>
        </div>
        <div class="cup-live-preview" id="cupClosingPreview"></div>
        <p class="form-error" id="cupClosingError"></p>
        <button type="submit" class="btn btn-primary btn-block">${ICONS.check} Save closing count</button>
        <p class="field-hint">Counts lock once closing is saved. Until then you can still correct the opening count.</p>
      </form>` : `
      <div class="cup-locked-note">${ICONS.lock}<span>Closing saved — today's cup counts are locked.${manager ? ' You can correct them as a manager.' : ' Ask a manager if something needs correcting.'}</span></div>
      ${manager ? `<button type="button" class="btn btn-ghost btn-block" data-action="cup-manager-edit" data-date="${esc(key)}">${ICONS.edit} Edit counts (manager)</button>` : ''}`}
  </div>`;
}

function cupHistoryHTML() {
  const manager = isManager();
  const allDays = dailyHistoryDays();
  const totalRecorded = allDays.length;
  const windowKeys = new Set();
  for (let i = 0; i < 7; i++) windowKeys.add(dateKey(localDateOffset(i)));
  const weekDays = allDays.filter((d) => windowKeys.has(d.date) && cupMath(d.cups).closed);
  const weekTotal = weekDays.reduce((sum, d) => sum + cupMath(d.cups).used, 0);
  const weekAvg = weekDays.length ? Math.round(weekTotal / weekDays.length) : 0;
  const visible = dailyState.showAllHistory ? allDays : allDays.slice(0, HISTORY_PAGE);

  const row = (d) => {
    const m = cupMath(d.cups);
    const opener = personName(d.cups.openingBy);
    const closer = m.closed ? personName(d.cups.closingBy) : '';
    const byText = closer && closer !== opener ? opener + ' → ' + closer : opener;
    return `<div class="cup-history-row ${m.closed ? '' : 'open'}">
      <div class="ch-date">
        <strong>${esc(formatDateKey(d.date))}</strong>
        <span class="ch-status ${m.closed ? 'closed' : 'open'}">${m.closed ? 'Closed' : 'Open'}</span>
        <span class="ch-mobile-meta">${m.closed ? 'Used ' + m.used + ' cups' : 'Closing not recorded'} · Opened by ${esc(opener)}${closer ? ' · Closed by ' + esc(closer) : ''}</span>
      </div>
      <div class="ch-cell"><span>Opening small</span><b>${m.openingSmall}</b></div>
      <div class="ch-cell"><span>Opening large</span><b>${m.openingLarge}</b></div>
      <div class="ch-cell"><span>Opening hot</span><b>${m.openingHot}</b></div>
      <div class="ch-cell"><span>Closing small</span><b>${m.closed ? m.closingSmall : '—'}</b></div>
      <div class="ch-cell"><span>Closing large</span><b>${m.closed ? m.closingLarge : '—'}</b></div>
      <div class="ch-cell"><span>Closing hot</span><b>${m.closed ? m.closingHot : '—'}</b></div>
      <div class="ch-cell ch-used"><span>Cups used</span><b>${m.closed ? m.used : '—'}</b></div>
      <div class="ch-cell ch-by"><span>Recorded by</span><b>${esc(byText)}</b></div>
      <div class="ch-actions">${manager ? `<button type="button" class="row-btn" data-action="cup-manager-edit" data-date="${esc(d.date)}" title="Edit cup counts" aria-label="Edit cup counts for ${esc(d.date)}">${ICONS.edit}</button>` : ''}</div>
    </div>`;
  };

  return `<div class="card cup-history-card">
    <div class="data-card-head">
      <div><h3>Cup count history</h3><p>Daily usage from opening to closing.</p></div>
      ${manager ? `<button type="button" class="btn btn-ghost btn-sm" data-action="export-cup-history">${ICONS.download} Export CSV</button>` : ''}
    </div>
    <div class="history-stats">
      <div class="history-stat"><span>Last 7 days</span><strong>${weekTotal} <small>cups</small></strong></div>
      <div class="history-stat"><span>Daily average</span><strong>${weekAvg} <small>cups</small></strong></div>
      <div class="history-stat"><span>Days recorded</span><strong>${totalRecorded}</strong></div>
    </div>
    ${allDays.length ? `<div class="cup-history">
      <div class="cup-history-head">
        <span>Date</span><span>Open small</span><span>Open large</span><span>Open hot</span><span>Close small</span><span>Close large</span><span>Close hot</span><span>Used</span><span>Recorded by</span><span></span>
      </div>
      ${visible.map(row).join('')}
    </div>
    ${allDays.length > HISTORY_PAGE ? `<div class="history-foot">
      <span>Showing ${visible.length} of ${allDays.length} recorded days</span>
      <button type="button" class="btn btn-ghost btn-sm" data-action="daily-history-toggle">${dailyState.showAllHistory ? 'Show recent only' : 'Show all ' + allDays.length + ' days'}</button>
    </div>` : ''}` : `<div class="empty-state cup-history-empty">
      <div class="empty-icon">${ICONS.cup}</div>
      <h3>No cup counts recorded yet</h3>
      <p>Record today's opening count and your daily usage history will build up here.</p>
    </div>`}
  </div>`;
}

/* ============================================================
   EXPENSES
   ============================================================ */
// Salary expenses are private to the head manager.
function expenseVisibleToMe(expense) {
  return !expense || expense.kind !== 'salary' || isHeadManager();
}
function expensesForDay(date) {
  const d = date || todayKey();
  return (state.expenses || []).filter((e) => e.date === d && expenseVisibleToMe(e)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
function expensesInRange(range) {
  let start = new Date(0);
  let end = null;
  if (range === 'yesterday') {
    start = startOfYesterday();
    end = startOfToday();
  } else if (range !== 'all') {
    start = rangeStart(range);
  }
  return (state.expenses || []).filter((e) => {
    if (!expenseVisibleToMe(e)) return false;
    const d = new Date(e.createdAt);
    return d >= start && (!end || d < end);
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
function expenseTotal(list) {
  return round2((list || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0));
}
function expenseRowHTML(expense) {
  const amount = Number.isFinite(Number(expense.amount)) ? money(expense.amount) : '—';
  const receipt = cleanProductPhoto(expense.receipt);
  const canDelete = isManager();
  return `<div class="expense-row">
    ${receipt
      ? `<button type="button" class="expense-receipt has-photo" data-action="expense-view-receipt" data-id="${esc(expense.id)}" aria-label="View receipt"><img src="${esc(receipt)}" alt="Receipt" loading="lazy" draggable="false" /></button>`
      : `<span class="expense-receipt">${ICONS.receipt}</span>`}
    <div class="expense-main">
      <div class="expense-note">${expense.note ? esc(expense.note) : '<span class="cell-muted">No note</span>'}</div>
      <div class="expense-meta">
        <span class="expense-method ${expense.method === 'aba' ? 'aba' : 'cash'}">${expense.method === 'aba' ? 'ABA' : 'Cash'}</span>
        ${esc(expense.by ? expense.by.name : 'Staff')} · ${esc(formatDateTime(expense.createdAt))}
      </div>
    </div>
    <div class="expense-side">
      <strong class="expense-amount">${amount}</strong>
      ${canDelete ? `<button type="button" class="row-btn danger" data-action="expense-delete" data-id="${esc(expense.id)}" title="Delete expense" aria-label="Delete expense">${ICONS.trash}</button>` : ''}
    </div>
  </div>`;
}
function expenseDailyCardHTML() {
  const list = expensesForDay(todayKey());
  const total = expenseTotal(list);
  const head = isHeadManager();
  return `<div class="card chart-card">
    <div class="card-head">
      <div><h3>Expenses</h3><p>${list.length} recorded today</p></div>
      ${head ? `<span class="expense-total">Total today ${money(total)}</span>` : ''}
    </div>
    <div class="expense-list">
      ${list.length ? list.map(expenseRowHTML).join('') : `<div class="mini-empty">No expenses recorded today yet.</div>`}
    </div>
    <div class="expense-foot">
      <button type="button" class="btn btn-primary btn-sm" data-action="expense-add">${ICONS.plus} Add expense</button>

    </div>
  </div>`;
}
function expenseReportsCardHTML(range) {
  const list = expensesInRange(range);
  const total = expenseTotal(list);
  const head = isHeadManager();
  const cashTotal = round2(list.filter((e) => e.method !== 'aba').reduce((sum, e) => sum + (Number(e.amount) || 0), 0));
  const abaTotal = round2(list.filter((e) => e.method === 'aba').reduce((sum, e) => sum + (Number(e.amount) || 0), 0));
  return `<div class="card chart-card">
    <div class="card-head">
      <div><h3>Expenses</h3><p>${REPORT_LABELS[range] || 'This period'} · ${list.length} recorded</p></div>
      <div class="chart-total"><span>Total spend</span>${head ? money(total) : '••••'}</div>
    </div>
    ${list.length ? `<div class="expense-list">${list.map(expenseRowHTML).join('')}</div>
    <div class="expense-report-foot">
      <span class="expense-foot-item"><span class="expense-method cash">Cash</span><b>${head ? money(cashTotal) : '••••'}</b></span>
      <span class="expense-foot-item"><span class="expense-method aba">ABA</span><b>${head ? money(abaTotal) : '••••'}</b></span>
    </div>` : `<div class="mini-empty">No expenses in this period yet.</div>`}
    ${head ? '' : '<p class="field-hint" style="margin:14px 0 0">Only the head manager can see the expense totals.</p>'}
  </div>`;
}
/* ---------- head manager salary ---------- */
const PAYROLL_WORK_DAYS = 26;

function payrollRound(n) {
  return Math.round((Number(n) || 0) * 1e5) / 1e5;
}

function payrollMath(p) {
  const daily = Math.max(0, Number(p && p.dailySalary) || 0);
  const rate = Math.max(0, Number(p && p.dayOffRate) || 0);
  const daysOff = Math.max(-31, Math.min(31, Math.floor(Number(p && p.daysOff) || 0)));
  const otRate = Math.max(0, Number(p && p.otRate) || 0);
  const otDays = Math.max(0, Math.floor(Number(p && p.otDays) || 0));
  const attRate = Math.max(0, Number(p && p.attRate) || 0);
  const attDays = Math.max(0, Math.floor(Number(p && p.attDays) || 0));
  const salary = payrollRound(daily * PAYROLL_WORK_DAYS);
  const dayOffPaid = payrollRound(rate * daysOff);
  const otPaid = payrollRound(otRate * otDays);
  const attBonus = payrollRound(attRate * attDays);
  return { daily, rate, daysOff, otRate, otDays, attRate, attDays, salary, dayOffPaid, otPaid, attBonus, total: payrollRound(salary + dayOffPaid + otPaid + attBonus) };
}

// Salary amounts keep up to 5 decimals (e.g. $5.11111) instead of the 2 used elsewhere.
function payrollMoney(value) {
  const n = Number(value) || 0;
  const cur = state.settings.currency || '$';
  const sign = n < 0 ? '-' : '';
  const trimmed = Math.abs(n).toFixed(5).replace(/\.?0+$/, '');
  const parts = trimmed.split('.');
  const intFmt = (parts[0] || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const formatted = parts[1] ? intFmt + '.' + parts[1] : intFmt;
  const base = sign + cur + formatted;
  const riel = moneyRielStr(n);
  return riel ? base + ' · ' + riel : base;
}

function salaryResultHTML(m) {
  return `<div class="salary-row"><span>Salary <small>${payrollMoney(m.daily)} × ${PAYROLL_WORK_DAYS} days</small></span><b>${payrollMoney(m.salary)}</b></div>
    <div class="salary-row"><span>Day-off pay <small>${payrollMoney(m.rate)} × ${m.daysOff} day${m.daysOff === 1 ? '' : 's'}${m.daysOff < 0 ? ' (deducted)' : ''}</small></span><b>${payrollMoney(m.dayOffPaid)}</b></div>
    <div class="salary-row"><span>Overtime pay <small>${payrollMoney(m.otRate)} × ${m.otDays} day${m.otDays === 1 ? '' : 's'}</small></span><b>${payrollMoney(m.otPaid)}</b></div>
    <div class="salary-row"><span>Attendance bonus <small>${payrollMoney(m.attRate)} × ${m.attDays} day${m.attDays === 1 ? '' : 's'}</small></span><b>${payrollMoney(m.attBonus)}</b></div>
    <div class="salary-row salary-total"><span>Total pay</span><b>${payrollMoney(m.total)}</b></div>`;
}

function salaryCardHTML() {
  const p = state.payroll || { dailySalary: 0, dayOffRate: 0, daysOff: 0, otRate: 0, otDays: 0, attRate: 0, attDays: 0 };
  const m = payrollMath(p);
  const cur = esc(state.settings.currency);
  const val = (v) => (v ? String(v) : '');
  return `<div class="card chart-card" id="salaryCard">
    <div class="card-head">
      <div><h3>Head manager salary</h3><p>Calculated over ${PAYROLL_WORK_DAYS} working days. Only the head manager can see this.</p></div>
      <span class="count-pill">${PAYROLL_WORK_DAYS} days</span>
    </div>
    <form data-form="salary" class="salary-form" autocomplete="off">
      <div class="salary-fields">
        <div class="field">
          <label for="salaryDaily">Salary per day</label>
          <div class="input-affix"><span class="affix">${cur}</span><input class="input" id="salaryDaily" name="dailySalary" type="number" inputmode="decimal" min="0" step="any" value="${esc(val(p.dailySalary))}" placeholder="0.00" /></div>
        </div>
        <div class="field">
          <label for="salaryDayOffRate">Pay per day off</label>
          <div class="input-affix"><span class="affix">${cur}</span><input class="input" id="salaryDayOffRate" name="dayOffRate" type="number" inputmode="decimal" min="0" step="any" value="${esc(val(p.dayOffRate))}" placeholder="0.00" /></div>
        </div>
        <div class="field">
          <label for="salaryDaysOff">Days off <span class="field-hint" style="font-weight:400">(minus = deduct)</span></label>
          <input class="input" id="salaryDaysOff" name="daysOff" type="number" inputmode="numeric" min="-31" max="31" step="1" value="${esc(val(p.daysOff))}" placeholder="0" />
        </div>
        <div class="field">
          <label for="salaryOtRate">OT pay per day</label>
          <div class="input-affix"><span class="affix">${cur}</span><input class="input" id="salaryOtRate" name="otRate" type="number" inputmode="decimal" min="0" step="any" value="${esc(val(p.otRate))}" placeholder="0.00" /></div>
        </div>
        <div class="field">
          <label for="salaryOtDays">OT days</label>
          <input class="input" id="salaryOtDays" name="otDays" type="number" inputmode="numeric" min="0" max="31" step="1" value="${esc(val(p.otDays))}" placeholder="0" />
        </div>
        <div class="field">
          <label for="salaryAttRate">Attendance bonus per day</label>
          <div class="input-affix"><span class="affix">${cur}</span><input class="input" id="salaryAttRate" name="attRate" type="number" inputmode="decimal" min="0" step="any" value="${esc(val(p.attRate))}" placeholder="0.00" /></div>
        </div>
        <div class="field">
          <label for="salaryAttDays">Attendance days</label>
          <input class="input" id="salaryAttDays" name="attDays" type="number" inputmode="numeric" min="0" max="31" step="1" value="${esc(val(p.attDays))}" placeholder="0" />
        </div>
      </div>
      <div class="salary-result" id="salaryResult">${salaryResultHTML(m)}</div>
      <p class="field-hint" style="margin:0">Saving also records the total pay as this month's salary expense, so it shows in Expenses.</p>
      <div class="salary-actions">
        <p class="form-error" id="salaryError"></p>
        <button type="submit" class="btn btn-primary btn-sm">${ICONS.check} Save salary</button>
      </div>
    </form>
  </div>`;
}

function updateSalaryPreview() {
  const result = $('#salaryResult');
  if (!result) return;
  const read = (id) => {
    const el = $('#' + id);
    return el ? el.value : '';
  };
  const m = payrollMath({
    dailySalary: read('salaryDaily'),
    dayOffRate: read('salaryDayOffRate'),
    daysOff: read('salaryDaysOff'),
    otRate: read('salaryOtRate'),
    otDays: read('salaryOtDays'),
    attRate: read('salaryAttRate'),
    attDays: read('salaryAttDays')
  });
  result.innerHTML = salaryResultHTML(m);
}

function saveSalary(form) {
  if (!isHeadManager()) { toast('Head manager access required.', 'error'); return; }
  const fd = new FormData(form);
  const payroll = normalizePayroll({
    dailySalary: fd.get('dailySalary'),
    dayOffRate: fd.get('dayOffRate'),
    daysOff: fd.get('daysOff'),
    otRate: fd.get('otRate'),
    otDays: fd.get('otDays'),
    attRate: fd.get('attRate'),
    attDays: fd.get('attDays')
  });
  state.payroll = payroll;
  recordSalaryExpense(payroll);
  persistState();
  renderReportsPage();
  toast('Salary saved', 'success');
}

// Keeps one salary expense per month so the Expenses report tracks what was paid.
function recordSalaryExpense(payroll) {
  if (!Array.isArray(state.expenses)) state.expenses = [];
  const total = payrollMath(payroll).total;
  const month = todayKey().slice(0, 7);
  const existing = state.expenses.find((e) => e.kind === 'salary' && e.month === month);
  if (!(total > 0)) {
    if (existing) state.expenses = state.expenses.filter((e) => e !== existing);
    return;
  }
  const monthLabel = parseDateKey(month + '-01').toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const note = 'Head manager salary · ' + monthLabel;
  if (existing) {
    existing.amount = round2(total);
    existing.note = note;
    existing.date = todayKey();
    existing.createdAt = new Date().toISOString();
    existing.by = session.staff ? { id: session.staff.id, name: session.staff.name } : existing.by;
  } else {
    state.expenses.push({
      id: uid('exp'),
      date: todayKey(),
      createdAt: new Date().toISOString(),
      amount: round2(total),
      note,
      receipt: '',
      by: session.staff ? { id: session.staff.id, name: session.staff.name } : null,
      method: 'cash',
      kind: 'salary',
      month
    });
  }
}

function cupDaysInRange(range) {
  const startKey = range === 'all' ? '0000-00-00' : dateKey(rangeStart(range));
  return dailyHistoryDays()
    .filter((d) => d.date >= startKey)
    .sort((a, b) => b.date.localeCompare(a.date));
}
function cupReportsCardHTML(range) {
  const days = cupDaysInRange(range);
  const closed = days.filter((d) => cupMath(d.cups).closed);
  const totals = closed.reduce((acc, d) => {
    const m = cupMath(d.cups);
    acc.small += m.usedSmall;
    acc.large += m.usedLarge;
    acc.hot += m.usedHot;
    acc.used += m.used;
    acc.opening += m.opening;
    return acc;
  }, { small: 0, large: 0, hot: 0, used: 0, opening: 0 });
  const avg = closed.length ? Math.round(totals.used / closed.length) : 0;
  return `<div class="card chart-card">
    <div class="card-head">
      <div><h3>Cup counts</h3><p>${REPORT_LABELS[range] || 'This period'} · ${days.length} day${days.length === 1 ? '' : 's'} recorded${closed.length !== days.length ? ' · ' + (days.length - closed.length) + ' still open' : ''}</p></div>
      <div class="chart-total"><span>Total cups used</span>${totals.used}</div>
    </div>
    ${days.length ? `<div class="cup-report">
      <div class="cup-report-head"><span>Date</span><span>Opening</span><span>Closing</span><span>Used</span></div>
      ${days.map((d) => {
        const m = cupMath(d.cups);
        return `<div class="cup-report-row ${m.closed ? '' : 'open'}">
          <div class="cr-date"><strong>${esc(formatDateKey(d.date))}</strong><span class="ch-status ${m.closed ? 'closed' : 'open'}">${m.closed ? 'Closed' : 'Open'}</span></div>
          <div class="cr-cell"><span class="cr-label">Opening</span><b>${m.openingSmall} + ${m.openingLarge} + ${m.openingHot}</b></div>
          <div class="cr-cell"><span class="cr-label">Closing</span><b>${m.closed ? m.closingSmall + ' + ' + m.closingLarge + ' + ' + m.closingHot : '—'}</b></div>
          <div class="cr-cell cr-used"><span class="cr-label">Used</span><b>${m.closed ? m.used : '—'}</b>${m.closed ? `<small>${m.usedSmall} small · ${m.usedLarge} large · ${m.usedHot} hot</small>` : ''}</div>
        </div>`;
      }).join('')}
    </div>
    <div class="cup-report-foot">
      <span>Small used <b>${totals.small}</b></span>
      <span>Large used <b>${totals.large}</b></span>
      <span>Hot used <b>${totals.hot}</b></span>
      <span>Daily average <b>${avg}</b></span>
    </div>` : `<div class="mini-empty">No cup counts in this period yet.</div>`}
  </div>`;
}
function openExpenseModal() {
  receiptPhotoDraft = '';
  receiptPhotoBusy = false;
  receiptPhotoJob += 1;
  openModal(modalShell('Add expense', `
    <form data-form="expense">
      <div class="modal-body">
        <div class="form-stack">
          <div class="field">
            <label for="expenseAmount">Amount</label>
            <div class="input-affix"><span class="affix">${esc(state.settings.currency)}</span><input class="input" id="expenseAmount" name="amount" type="number" min="0" step="0.01" placeholder="0.00" autofocus required /></div>
          </div>
          <div class="field">
            <label for="expenseNote">What did you buy? <span class="field-hint" style="font-weight:400">(note)</span></label>
            <textarea class="textarea" id="expenseNote" name="note" rows="2" maxlength="200" placeholder="e.g. Ice, milk and cups for the morning shift"></textarea>
          </div>
          <div class="field">
            <label>Paid with</label>
            <div class="expense-methods" role="radiogroup" aria-label="Paid with">
              <label class="expense-method-choice">
                <input type="radio" name="method" value="cash" checked />
                <span>${ICONS.cash} Cash</span>
              </label>
              <label class="expense-method-choice">
                <input type="radio" name="method" value="aba" />
                <span>${ICONS.aba} ABA</span>
              </label>
            </div>
          </div>
          <div class="field">
            <label>Receipt photo <span class="field-hint" style="font-weight:400">(optional)</span></label>
            <div class="photo-field" id="expenseReceiptField">
              <div class="photo-preview receipt-photo-preview${receiptPhotoDraft ? ' has-photo' : ''}" id="expenseReceiptPreview" aria-hidden="true"></div>
              <div class="photo-controls">
                <div class="photo-actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-action="expense-receipt-pick">${ICONS.camera || ICONS.plus}<span id="expenseReceiptPickLabel">Upload receipt</span></button>
                  <button type="button" class="btn btn-ghost btn-sm photo-remove" id="expenseReceiptRemove" data-action="expense-receipt-remove" hidden>Remove</button>
                </div>
                <p class="field-hint photo-hint" id="expenseReceiptHint">JPG, PNG, WebP or GIF up to 15 MB. The receipt is compressed on this device.</p>
                <p class="form-error" id="expenseReceiptError" role="alert"></p>
                <input type="file" id="expenseReceiptInput" class="photo-input" accept="image/*" hidden />
              </div>
            </div>
          </div>
          <p class="form-error" id="expenseFormError"></p>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${ICONS.plus} Add expense</button>
      </div>
    </form>`), 'modal-md');
  syncReceiptPhotoPreview();
}
function setReceiptPhotoError(message) {
  const el = $('#expenseReceiptError');
  if (el) el.textContent = message || '';
}
function setReceiptPhotoHint(message) {
  const el = $('#expenseReceiptHint');
  if (el) el.textContent = message || 'JPG, PNG, WebP or GIF up to 15 MB. The receipt is compressed on this device.';
}
function syncReceiptPhotoPreview() {
  const preview = $('#expenseReceiptPreview');
  if (!preview) return;
  const photo = cleanProductPhoto(receiptPhotoDraft);
  preview.classList.toggle('has-photo', !!photo);
  if (photo) {
    preview.removeAttribute('style');
    preview.innerHTML = `<img src="${esc(photo)}" alt="Receipt preview" />`;
  } else {
    preview.style.background = 'var(--surface-3)';
    preview.style.color = 'var(--text-3)';
    preview.textContent = '🧾';
  }
  const remove = $('#expenseReceiptRemove');
  if (remove) remove.hidden = !photo;
  const label = $('#expenseReceiptPickLabel');
  if (label) label.textContent = photo ? 'Change receipt' : 'Upload receipt';
}
function clearReceiptPhotoDraft() {
  receiptPhotoJob += 1;
  receiptPhotoBusy = false;
  receiptPhotoDraft = '';
  const field = $('#expenseReceiptField');
  if (field) field.classList.remove('is-busy');
  const input = $('#expenseReceiptInput');
  if (input) input.value = '';
  setReceiptPhotoError('');
  setReceiptPhotoHint('');
  syncReceiptPhotoPreview();
}
async function handleReceiptPhotoFile(file) {
  if (!file) return;
  const job = ++receiptPhotoJob;
  const field = $('#expenseReceiptField');
  const input = $('#expenseReceiptInput');
  setReceiptPhotoError('');
  const problem = productPhotoFileError(file);
  if (problem) {
    setReceiptPhotoError(problem);
    if (input) input.value = '';
    return;
  }
  receiptPhotoBusy = true;
  if (field) field.classList.add('is-busy');
  setReceiptPhotoHint('Optimizing receipt…');
  try {
    const photo = await compressReceiptPhoto(file);
    if (job !== receiptPhotoJob) return;
    receiptPhotoDraft = photo;
    receiptPhotoBusy = false;
    if (field) field.classList.remove('is-busy');
    syncReceiptPhotoPreview();
    const sizeKb = Math.max(1, Math.round(photo.length / 1024));
    setReceiptPhotoHint('Receipt ready (~' + sizeKb + ' KB). Save to add it.');
  } catch (err) {
    if (job !== receiptPhotoJob) return;
    receiptPhotoBusy = false;
    if (field) field.classList.remove('is-busy');
    setReceiptPhotoHint('');
    setReceiptPhotoError(err && err.message ? err.message : 'That receipt could not be processed. Try another image.');
  } finally {
    if (input && job === receiptPhotoJob) input.value = '';
  }
}
function saveExpense(form) {
  const amountRaw = String(form.elements['amount'] && form.elements['amount'].value || '').trim();
  const amount = Number(amountRaw);
  const note = String((form.elements['note'] && form.elements['note'].value) || '').trim();
  const methodRaw = String((form.elements['method'] && form.elements['method'].value) || 'cash');
  const method = methodRaw === 'aba' ? 'aba' : 'cash';
  const error = $('#expenseFormError');
  if (receiptPhotoBusy) { if (error) error.textContent = 'Please wait for the receipt to finish processing.'; return; }
  if (!Number.isFinite(amount) || amount <= 0) { if (error) error.textContent = 'Enter the amount spent.'; return; }
  if (amount > 999999) { if (error) error.textContent = 'That amount looks too large.'; return; }
  const rawReceipt = String(receiptPhotoDraft || '').trim();
  const receipt = rawReceipt ? cleanProductPhoto(rawReceipt) : '';
  if (rawReceipt && !receipt) { if (error) error.textContent = 'That receipt is not valid. Remove it and upload it again.'; return; }
  const expense = {
    id: uid('exp'),
    date: todayKey(),
    createdAt: new Date().toISOString(),
    amount: round2(amount),
    note,
    receipt,
    by: session.staff ? { id: session.staff.id, name: session.staff.name } : null,
    method
  };
  state.expenses.push(expense);
  const saved = persistState();
  if (!saved) {
    state.expenses = state.expenses.filter((e) => e.id !== expense.id);
    if (error) error.textContent = isQuotaError(storage.lastError)
      ? 'There is not enough browser storage to save this receipt. Remove an older product photo or use a smaller image.'
      : 'Could not save because browser storage is unavailable.';
    return;
  }
  receiptPhotoDraft = '';
  closeModal();
  if (currentView === 'daily') renderDailyPage();
  toast('Expense recorded', 'success');
}
function openReceiptViewer(expenseId) {
  const expense = (state.expenses || []).find((e) => e.id === expenseId);
  if (!expense || !cleanProductPhoto(expense.receipt)) return;
  openModal(modalShell('Receipt', `
    <div class="modal-body">
      <div class="receipt-viewer"><img src="${esc(expense.receipt)}" alt="Receipt" /></div>
      <div class="receipt-viewer-meta">
        <strong>${esc(expense.note || 'Expense')}</strong>
        <span>${money(expense.amount)} · ${esc(expense.by ? expense.by.name : 'Staff')} · ${esc(formatDateTime(expense.createdAt))}</span>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-primary" data-action="close-modal">Close</button></div>`), 'modal-md');
}
function deleteExpense(expenseId) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const expense = (state.expenses || []).find((e) => e.id === expenseId);
  if (!expense) return;
  confirmDialog({
    title: 'Delete this expense?',
    message: 'This removes the ' + (expense.note ? '<b>' + esc(expense.note) + '</b> entry' : 'expense entry') + (Number.isFinite(Number(expense.amount)) ? ' for <b>' + money(expense.amount) + '</b>' : '') + '.',
    confirmText: 'Delete expense',
    onConfirm: () => {
      state.expenses = state.expenses.filter((e) => e.id !== expenseId);
      persistState();
      if (currentView === 'daily') renderDailyPage();
      else if (currentView === 'reports') renderReportsPage();
      toast('Expense deleted', 'info');
    }
  });
}

function renderDailyPage() {
  const page = $('#dailyPage');
  if (!page) return;
  const key = todayKey();
  const day = state.daily.days[key] || null;
  const cups = day ? day.cups : null;
  const math = cups ? cupMath(cups) : null;
  const manager = isManager();
  const checklist = state.daily.checklist;
  const doneCount = checklist.filter((t) => day && day.tasks && day.tasks[t.id]).length;
  const pct = checklist.length ? Math.round(doneCount / checklist.length * 100) : 0;

  let statusTitle = 'Shop not opened yet';
  let statusText = 'Record the opening cup count to start today’s routine and unlock closing.';
  let statusTone = 'idle';
  if (cups && !math.closed) {
    statusTone = 'open';
    statusTitle = 'Shop is open';
    const openTime = cups.openingAt ? ' at ' + formatTime(cups.openingAt) : '';
    statusText = personName(cups.openingBy) + ' recorded the opening count' + openTime + ' — ' + math.opening + ' cups available today (' + math.openingSmall + ' small · ' + math.openingLarge + ' large · ' + math.openingHot + ' hot). Closing count still to do.';
  } else if (cups && math.closed) {
    statusTone = 'closed';
    statusTitle = 'Day closed';
    const closeTime = cups.closingAt ? ' at ' + formatTime(cups.closingAt) : '';
    statusText = personName(cups.closingBy) + ' recorded the closing count' + closeTime + ' — ' + math.used + ' cups used today.';
  }
  const longDate = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  page.innerHTML = `
    <div class="page-toolbar">
      <div><h2>Daily operations</h2><p>Count cups, follow the routine and keep every shift consistent.</p></div>
      <div class="toolbar-actions">
        ${manager ? `<button type="button" class="btn btn-primary" data-action="checklist-manage">${ICONS.edit} Manage checklist</button>` : ''}
      </div>
    </div>

    <div class="card daily-banner daily-banner-${statusTone}">
      <div class="daily-banner-main">
        <p class="eyebrow">Today · ${esc(longDate)}</p>
        <h2 class="daily-status-title">${esc(statusTitle)}</h2>
        <p class="daily-status-text">${esc(statusText)}</p>
      </div>
      <div class="daily-banner-side">
        <div class="daily-progress-head"><span>Daily checklist</span><b>${doneCount} / ${checklist.length} done</b></div>
        <div class="progress daily-progress"><i style="width:${pct}%"></i></div>
        <span class="daily-progress-note">${checklist.length === 0
          ? (manager ? 'No checklist tasks yet — add the first ones with Manage checklist.' : 'No checklist tasks have been added yet.')
          : (pct === 100 ? 'Every task is ticked off — great shift!' : 'Tick each task as your team finishes it.')}</span>
      </div>
    </div>

    <div class="daily-grid">
      <div class="daily-col">
        ${CHECKLIST_PHASES.map(phaseCardHTML).join('')}
      </div>
      <div class="daily-col">
        ${cupCardHTML(key, cups)}
      </div>
    </div>

    ${expenseDailyCardHTML()}

    ${cupHistoryHTML()}
  `;
  updateCupLivePreview();
}

function updateCupLivePreview() {
  const openingSmallEl = $('#cupOpeningSmall');
  const openingLargeEl = $('#cupOpeningLarge');
  const openingHotEl = $('#cupOpeningHot');
  const openingPrev = $('#cupOpeningPreview');
  if (openingSmallEl && openingLargeEl && openingHotEl && openingPrev) {
    const small = parseWholeNumber(openingSmallEl.value);
    const large = parseWholeNumber(openingLargeEl.value);
    const hot = parseWholeNumber(openingHotEl.value);
    let warn = false;
    if (small === null && large === null && hot === null) {
      openingPrev.textContent = 'Enter the small, large and hot cup counts to see cups available today.';
    } else if (small === null || large === null || hot === null) {
      openingPrev.textContent = 'Enter all three cup counts as whole numbers.';
      warn = true;
    } else {
      openingPrev.textContent = small + ' small + ' + large + ' large + ' + hot + ' hot = ' + (small + large + hot) + ' cups available today';
    }
    openingPrev.classList.toggle('warn', warn);
  }

  const closingSmallEl = $('#cupClosingSmall');
  const closingLargeEl = $('#cupClosingLarge');
  const closingHotEl = $('#cupClosingHot');
  const closingPrev = $('#cupClosingPreview');
  if (closingSmallEl && closingLargeEl && closingHotEl && closingPrev && state.daily) {
    const day = state.daily.days[todayKey()];
    const cups = day && day.cups;
    if (cups) {
      const m = cupMath(cups);
      const cS = parseWholeNumber(closingSmallEl.value);
      const cL = parseWholeNumber(closingLargeEl.value);
      const cH = parseWholeNumber(closingHotEl.value);
      let text = 'Available: ' + m.opening + ' cups (' + m.openingSmall + ' small · ' + m.openingLarge + ' large · ' + m.openingHot + ' hot). Enter closing counts to see cups used.';
      let warn = false;
      const anyClosing = closingSmallEl.value.trim() !== '' || closingLargeEl.value.trim() !== '' || closingHotEl.value.trim() !== '';
      if (anyClosing) {
        if (cS === null || cL === null || cH === null) {
          text = 'Enter all three closing counts as whole numbers.';
          warn = true;
        } else if (cS > m.openingSmall || cL > m.openingLarge || cH > m.openingHot) {
          text = 'Closing is more than the cups available (' + m.openingSmall + ' small · ' + m.openingLarge + ' large · ' + m.openingHot + ' hot).';
          warn = true;
        } else {
          text = 'Used ' + (m.openingSmall - cS) + ' small + ' + (m.openingLarge - cL) + ' large + ' + (m.openingHot - cH) + ' hot = ' + (m.opening - cS - cL - cH) + ' cups used';
        }
      }
      closingPrev.textContent = text;
      closingPrev.classList.toggle('warn', warn);
    }
  }

  const editSmallEl = $('#cupEditOpeningSmall');
  const editLargeEl = $('#cupEditOpeningLarge');
  const editHotEl = $('#cupEditOpeningHot');
  const editPrev = $('#cupEditPreview');
  if (editSmallEl && editLargeEl && editHotEl && editPrev) {
    const oS = parseWholeNumber(editSmallEl.value);
    const oL = parseWholeNumber(editLargeEl.value);
    const oH = parseWholeNumber(editHotEl.value);
    const cSEl = $('#cupEditClosingSmall');
    const cLEl = $('#cupEditClosingLarge');
    const cHEl = $('#cupEditClosingHot');
    const cSRaw = cSEl ? cSEl.value.trim() : '';
    const cLRaw = cLEl ? cLEl.value.trim() : '';
    const cHRaw = cHEl ? cHEl.value.trim() : '';
    const cS = cSRaw === '' ? null : parseWholeNumber(cSRaw);
    const cL = cLRaw === '' ? null : parseWholeNumber(cLRaw);
    const cH = cHRaw === '' ? null : parseWholeNumber(cHRaw);
    let text = '';
    let warn = false;
    const closingBlank = cSRaw === '' && cLRaw === '' && cHRaw === '';
    if (oS === null || oL === null || oH === null || (!closingBlank && (cS === null || cL === null || cH === null))) {
      text = 'Enter whole numbers for the cup counts.';
      warn = true;
    } else {
      const available = oS + oL + oH;
      if (closingBlank) {
        text = available + ' cups available · leaving closing blank keeps the day open.';
      } else if (cS > oS || cL > oL || cH > oH) {
        text = 'Closing is more than the cups available (' + oS + ' small · ' + oL + ' large · ' + oH + ' hot).';
        warn = true;
      } else {
        text = 'Used ' + (oS - cS) + ' small + ' + (oL - cL) + ' large + ' + (oH - cH) + ' hot = ' + (available - cS - cL - cH) + ' cups used';
      }
    }
    editPrev.textContent = text;
    editPrev.classList.toggle('warn', warn);
  }
}

/* ---------- daily operations actions ---------- */
function snapshotCupDrafts() {
  const smallEl = $('#cupOpeningSmall');
  if (smallEl) dailyState.drafts.openingSmall = smallEl.value;
  const largeEl = $('#cupOpeningLarge');
  if (largeEl) dailyState.drafts.openingLarge = largeEl.value;
  const hotEl = $('#cupOpeningHot');
  if (hotEl) dailyState.drafts.openingHot = hotEl.value;
  const cSmallEl = $('#cupClosingSmall');
  if (cSmallEl) dailyState.drafts.closingSmall = cSmallEl.value;
  const cLargeEl = $('#cupClosingLarge');
  if (cLargeEl) dailyState.drafts.closingLarge = cLargeEl.value;
  const cHotEl = $('#cupClosingHot');
  if (cHotEl) dailyState.drafts.closingHot = cHotEl.value;
}

function toggleDailyTask(taskId) {
  const task = state.daily.checklist.find((t) => t.id === taskId);
  if (!task) { toast('That task is no longer on the checklist.', 'error'); renderDailyPage(); return; }
  snapshotCupDrafts();
  const key = todayKey();
  const day = ensureDailyDay(key);
  if (day.tasks[taskId]) {
    delete day.tasks[taskId];
    persistState();
    renderDailyPage();
    toast('Task reopened', 'info');
  } else {
    day.tasks[taskId] = { at: new Date().toISOString(), by: { id: session.staff.id, name: session.staff.name } };
    persistState();
    renderDailyPage();
    toast('Task ticked off', 'success');
  }
}

function startEditOpening() {
  const key = todayKey();
  const day = state.daily.days[key];
  const cups = day && day.cups;
  if (!cups) return;
  if (cups.closingSmall !== null && cups.closingSmall !== undefined) { toast('Today is closed. A manager can edit the counts.', 'error'); return; }
  dailyState.editingOpening = true;
  dailyState.drafts = { openingSmall: null, openingLarge: null, openingHot: null, closingSmall: null, closingLarge: null, closingHot: null };
  renderDailyPage();
  const input = $('#cupOpeningSmall');
  if (input) input.focus();
}

function cancelEditOpening() {
  dailyState.editingOpening = false;
  dailyState.drafts.openingSmall = null;
  dailyState.drafts.openingLarge = null;
  renderDailyPage();
}

function saveCupOpening(form) {
  const key = todayKey();
  const dayBefore = state.daily.days[key];
  const existing = dayBefore && dayBefore.cups ? dayBefore.cups : null;
  const editing = Boolean(existing);
  const error = $('#cupOpeningError');
  const fd = new FormData(form);
  const openingSmall = parseWholeNumber(String(fd.get('openingSmall') || '').trim());
  const openingLarge = parseWholeNumber(String(fd.get('openingLarge') || '').trim());
  const openingHot = parseWholeNumber(String(fd.get('openingHot') || '').trim());
  if (editing && existing.closingSmall !== null && existing.closingSmall !== undefined) {
    if (error) error.textContent = 'Today’s closing count is already saved. Ask a manager to edit the counts.';
    return;
  }
  if (openingSmall === null) { if (error) error.textContent = 'Enter the number of small cups as a whole number (for example 120).'; return; }
  if (openingLarge === null) { if (error) error.textContent = 'Enter the number of large cups as a whole number (for example 60).'; return; }
  if (openingHot === null) { if (error) error.textContent = 'Enter the number of hot cups as a whole number (0 or more).'; return; }
  if (openingSmall > 100000 || openingLarge > 100000 || openingHot > 100000) { if (error) error.textContent = 'Each cup count cannot be more than 100,000.'; return; }
  const now = new Date().toISOString();
  const by = { id: session.staff.id, name: session.staff.name };
  const day = ensureDailyDay(key);
  if (!existing) {
    const cups = {
      openingSmall, openingLarge, openingHot, closingSmall: null, closingLarge: null, closingHot: null,
      openingBy: by, openingAt: now, closingBy: null, closingAt: null, editedBy: null, editedAt: null, log: []
    };
    addCupLog(cups, 'Recorded opening count: ' + openingSmall + ' small + ' + openingLarge + ' large + ' + openingHot + ' hot = ' + (openingSmall + openingLarge + openingHot) + ' cups', by, now);
    day.cups = cups;
  } else {
    const changes = [];
    if (existing.openingSmall !== openingSmall) changes.push('small ' + existing.openingSmall + ' → ' + openingSmall + ' cups');
    if (existing.openingLarge !== openingLarge) changes.push('large ' + existing.openingLarge + ' → ' + openingLarge + ' cups');
    if ((existing.openingHot || 0) !== openingHot) changes.push('hot ' + (existing.openingHot || 0) + ' → ' + openingHot + ' cups');
    if (!changes.length) {
      dailyState.editingOpening = false;
      dailyState.drafts.openingSmall = null;
      dailyState.drafts.openingLarge = null;
      dailyState.drafts.openingHot = null;
      renderDailyPage();
      toast('No changes to save', 'info');
      return;
    }
    existing.openingSmall = openingSmall;
    existing.openingLarge = openingLarge;
    existing.openingHot = openingHot;
    existing.openingBy = by;
    existing.openingAt = now;
    addCupLog(existing, 'Updated ' + changes.join(' · '), by, now);
  }
  dailyState.editingOpening = false;
  dailyState.drafts.openingSmall = null;
  dailyState.drafts.openingLarge = null;
  dailyState.drafts.openingHot = null;
  persistState();
  renderDailyPage();
  toast(editing ? 'Opening updated' : 'Opening count saved', 'success');
}

function saveCupClosing(form) {
  const key = todayKey();
  const day = state.daily.days[key];
  const cups = day && day.cups;
  const error = $('#cupClosingError');
  if (!cups) { toast('Record the opening count first.', 'error'); renderDailyPage(); return; }
  if (cups.closingSmall !== null && cups.closingSmall !== undefined) { toast('Today is already closed.', 'error'); renderDailyPage(); return; }
  const fd = new FormData(form);
  const closingSmall = parseWholeNumber(String(fd.get('closingSmall') || '').trim());
  const closingLarge = parseWholeNumber(String(fd.get('closingLarge') || '').trim());
  const closingHot = parseWholeNumber(String(fd.get('closingHot') || '').trim());
  if (closingSmall === null) { if (error) error.textContent = 'Enter the number of small cups left as a whole number (for example 66).'; return; }
  if (closingLarge === null) { if (error) error.textContent = 'Enter the number of large cups left as a whole number (for example 30).'; return; }
  if (closingHot === null) { if (error) error.textContent = 'Enter the number of hot cups left as a whole number (0 or more).'; return; }
  if (closingSmall > 100000 || closingLarge > 100000 || closingHot > 100000) { if (error) error.textContent = 'Each closing count cannot be more than 100,000.'; return; }
  const m = cupMath(cups);
  if (closingSmall > m.openingSmall || closingLarge > m.openingLarge || closingHot > m.openingHot) {
    if (error) error.textContent = 'Closing count cannot be more than the cups available (' + m.openingSmall + ' small · ' + m.openingLarge + ' large · ' + m.openingHot + ' hot). Double-check the count.';
    return;
  }
  const now = new Date().toISOString();
  const by = { id: session.staff.id, name: session.staff.name };
  const used = (m.openingSmall - closingSmall) + (m.openingLarge - closingLarge) + (m.openingHot - closingHot);
  cups.closingSmall = closingSmall;
  cups.closingLarge = closingLarge;
  cups.closingHot = closingHot;
  cups.closingBy = by;
  cups.closingAt = now;
  addCupLog(cups, 'Recorded closing count: ' + closingSmall + ' small + ' + closingLarge + ' large + ' + closingHot + ' hot — ' + used + ' cups used', by, now);
  dailyState.editingOpening = false;
  dailyState.drafts.closingSmall = null;
  dailyState.drafts.closingLarge = null;
  dailyState.drafts.closingHot = null;
  persistState();
  renderDailyPage();
  toast('Closing count saved — ' + used + ' cups used', 'success');
}

function openCupEditModal(key) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const day = state.daily.days[key];
  const cups = day && day.cups;
  if (!cups) { toast('There is no cup count to edit for that day.', 'error'); return; }
  const isToday = key === todayKey();
  const cSVal = cups.closingSmall === null || cups.closingSmall === undefined ? '' : String(cups.closingSmall);
  const cLVal = cups.closingLarge === null || cups.closingLarge === undefined ? '' : String(cups.closingLarge);
  const cHVal = cups.closingHot === null || cups.closingHot === undefined ? '' : String(cups.closingHot);
  openModal(modalShell('Edit cup counts', `
    <form data-form="cup-edit" data-date="${esc(key)}" autocomplete="off">
      <div class="modal-body">
        <div class="form-stack">
          <p class="field-hint" style="margin:0">${isToday ? 'Today' : esc(formatDateKey(key, { weekday: 'long', month: 'long', day: 'numeric' }))} · Manager corrections are saved in the activity log with your name and the time.</p>
          <div class="cup-count-fields">
            <div class="field">
              <label for="cupEditOpeningSmall">Opening · small</label>
              <input class="input" id="cupEditOpeningSmall" name="openingSmall" type="number" inputmode="numeric" min="0" step="1" value="${esc(cups.openingSmall)}" autofocus />
            </div>
            <div class="field">
              <label for="cupEditOpeningLarge">Opening · large</label>
              <input class="input" id="cupEditOpeningLarge" name="openingLarge" type="number" inputmode="numeric" min="0" step="1" value="${esc(cups.openingLarge)}" />
            </div>
            <div class="field">
              <label for="cupEditOpeningHot">Opening · hot</label>
              <input class="input" id="cupEditOpeningHot" name="openingHot" type="number" inputmode="numeric" min="0" step="1" value="${esc(cups.openingHot || 0)}" />
            </div>
          </div>
          <div class="cup-count-fields">
            <div class="field">
              <label for="cupEditClosingSmall">Closing · small <span class="field-hint" style="font-weight:400">(blank keeps day open)</span></label>
              <input class="input" id="cupEditClosingSmall" name="closingSmall" type="number" inputmode="numeric" min="0" step="1" placeholder="Not recorded" value="${esc(cSVal)}" />
            </div>
            <div class="field">
              <label for="cupEditClosingLarge">Closing · large <span class="field-hint" style="font-weight:400">(blank keeps day open)</span></label>
              <input class="input" id="cupEditClosingLarge" name="closingLarge" type="number" inputmode="numeric" min="0" step="1" placeholder="Not recorded" value="${esc(cLVal)}" />
            </div>
            <div class="field">
              <label for="cupEditClosingHot">Closing · hot <span class="field-hint" style="font-weight:400">(blank keeps day open)</span></label>
              <input class="input" id="cupEditClosingHot" name="closingHot" type="number" inputmode="numeric" min="0" step="1" placeholder="Not recorded" value="${esc(cHVal)}" />
            </div>
          </div>
          <div class="cup-live-preview" id="cupEditPreview"></div>
          <p class="form-error" id="cupEditError"></p>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${ICONS.check} Save corrections</button>
      </div>
    </form>`));
  updateCupLivePreview();
}

function saveCupEdit(form) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const key = form.dataset.date;
  const day = state.daily.days[key];
  const cups = day && day.cups;
  const error = $('#cupEditError');
  if (!cups) { closeModal(); toast('Cup count not found.', 'error'); return; }
  const fd = new FormData(form);
  const openingSmall = parseWholeNumber(String(fd.get('openingSmall') || '').trim());
  const openingLarge = parseWholeNumber(String(fd.get('openingLarge') || '').trim());
  const openingHotRaw = String(fd.get('openingHot') || '').trim();
  const openingHot = openingHotRaw === '' ? 0 : parseWholeNumber(openingHotRaw);
  const cSRaw = String(fd.get('closingSmall') || '').trim();
  const cLRaw = String(fd.get('closingLarge') || '').trim();
  const cHRaw = String(fd.get('closingHot') || '').trim();
  const closingSmall = cSRaw === '' ? null : parseWholeNumber(cSRaw);
  const closingLarge = cLRaw === '' ? null : parseWholeNumber(cLRaw);
  const closingHot = cHRaw === '' ? null : parseWholeNumber(cHRaw);
  if (openingSmall === null) { if (error) error.textContent = 'Enter the opening small cup count as a whole number.'; return; }
  if (openingLarge === null) { if (error) error.textContent = 'Enter the opening large cup count as a whole number.'; return; }
  if (openingHot === null) { if (error) error.textContent = 'Enter the opening hot cup count as a whole number (0 or more).'; return; }
  if (openingSmall > 100000 || openingLarge > 100000 || openingHot > 100000) { if (error) error.textContent = 'Each opening count cannot be more than 100,000.'; return; }
  if ((cSRaw !== '' && closingSmall === null) || (cLRaw !== '' && closingLarge === null) || (cHRaw !== '' && closingHot === null)) { if (error) error.textContent = 'Enter closing cup counts as whole numbers, or leave them blank.'; return; }
  const closingAny = closingSmall !== null || closingLarge !== null || closingHot !== null;
  const closingAll = closingSmall !== null && closingLarge !== null && closingHot !== null;
  if (closingAny && !closingAll) { if (error) error.textContent = 'Enter all three closing counts together, or leave them blank to keep the day open.'; return; }
  if (closingAll && (closingSmall > openingSmall || closingLarge > openingLarge || closingHot > openingHot)) {
    if (error) error.textContent = 'Closing count cannot be more than the cups available (' + openingSmall + ' small · ' + openingLarge + ' large · ' + openingHot + ' hot).';
    return;
  }
  const wasClosed = cups.closingSmall !== null && cups.closingSmall !== undefined;
  const changes = [];
  if (cups.openingSmall !== openingSmall) changes.push('small opening ' + cups.openingSmall + ' → ' + openingSmall + ' cups');
  if (cups.openingLarge !== openingLarge) changes.push('large opening ' + cups.openingLarge + ' → ' + openingLarge + ' cups');
  if ((cups.openingHot || 0) !== openingHot) changes.push('hot opening ' + (cups.openingHot || 0) + ' → ' + openingHot + ' cups');
  const prevC = wasClosed ? cups.closingSmall : null;
  const prevL = wasClosed ? cups.closingLarge : null;
  const prevH = wasClosed ? (cups.closingHot || 0) : null;
  if (prevC !== closingSmall || prevL !== closingLarge || prevH !== closingHot) {
    if (!wasClosed && closingAll) changes.push('closing recorded (' + closingSmall + ' small · ' + closingLarge + ' large · ' + closingHot + ' hot)');
    else if (wasClosed && !closingAny) changes.push('closing cleared (day reopened)');
    else changes.push('closing ' + prevC + '/' + prevL + '/' + prevH + ' → ' + closingSmall + '/' + closingLarge + '/' + closingHot);
  }
  if (!changes.length) { closeModal(); toast('No changes to save', 'info'); return; }
  const now = new Date().toISOString();
  const by = { id: session.staff.id, name: session.staff.name };
  cups.openingSmall = openingSmall;
  cups.openingLarge = openingLarge;
  cups.openingHot = openingHot;
  if (!closingAny) {
    cups.closingSmall = null;
    cups.closingLarge = null;
    cups.closingHot = null;
    cups.closingBy = null;
    cups.closingAt = null;
  } else {
    if (!wasClosed) {
      cups.closingBy = by;
      cups.closingAt = now;
    }
    cups.closingSmall = closingSmall;
    cups.closingLarge = closingLarge;
    cups.closingHot = closingHot;
  }
  cups.editedBy = by;
  cups.editedAt = now;
  addCupLog(cups, 'Manager correction: ' + changes.join(' · '), by, now);
  dailyState.editingOpening = false;
  dailyState.drafts = { openingSmall: null, openingLarge: null, openingHot: null, closingSmall: null, closingLarge: null, closingHot: null };
  persistState();
  closeModal();
  if (currentView === 'daily') renderDailyPage();
  toast('Cup counts updated', 'success');
}

function checklistErrorText(phase, text, ignoreId) {
  if (!CHECKLIST_PHASES.some((p) => p.id === phase)) return 'Choose a valid routine phase.';
  if (!text) return 'Enter a task for staff.';
  if (text.length > 90) return 'Keep the task under 90 characters.';
  const duplicate = state.daily.checklist.some((t) => t.id !== ignoreId && t.phase === phase && t.text.toLowerCase() === text.toLowerCase());
  if (duplicate) return 'That task is already in ' + (CHECKLIST_PHASES.find((p) => p.id === phase) || {}).label + '.';
  return '';
}

function openChecklistManageModal() {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const phaseChoice = CHECKLIST_PHASES.some((p) => p.id === checklistCtx.phase) ? checklistCtx.phase : 'opening';
  const groups = CHECKLIST_PHASES.map((phase) => {
    const items = state.daily.checklist.filter((t) => t.phase === phase.id);
    return `<div class="checklist-admin-group">
      <div class="checklist-admin-head"><h4>${esc(phase.label)}</h4><span>${items.length} task${items.length === 1 ? '' : 's'}</span></div>
      ${items.length ? items.map((task, index) => `<div class="checklist-admin-row">
        <span class="checklist-admin-text">${esc(task.text)}</span>
        <div class="row-actions">
          <button type="button" class="row-btn" data-action="checklist-move" data-id="${esc(task.id)}" data-dir="-1" ${index === 0 ? 'disabled' : ''} title="Move up" aria-label="Move task up">&#8593;</button>
          <button type="button" class="row-btn" data-action="checklist-move" data-id="${esc(task.id)}" data-dir="1" ${index === items.length - 1 ? 'disabled' : ''} title="Move down" aria-label="Move task down">&#8595;</button>
          <button type="button" class="row-btn" data-action="checklist-edit" data-id="${esc(task.id)}" title="Edit task" aria-label="Edit task">${ICONS.edit}</button>
          <button type="button" class="row-btn danger" data-action="checklist-delete" data-id="${esc(task.id)}" title="Delete task" aria-label="Delete task">${ICONS.trash}</button>
        </div>
      </div>`).join('') : '<p class="checklist-admin-empty">No tasks in this phase yet.</p>'}
    </div>`;
  }).join('');
  openModal(modalShell('Manage daily checklist', `
    <div class="modal-body">
      <form data-form="checklist-add" class="checklist-add-form" autocomplete="off">
        <div class="form-stack">
          <div class="checklist-add-row">
            <div class="field">
              <label for="newTaskPhase">Routine phase</label>
              <select class="select" id="newTaskPhase" name="phase">
                ${CHECKLIST_PHASES.map((p) => `<option value="${esc(p.id)}">${esc(p.label)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="newTaskText">New task</label>
              <input class="input" id="newTaskText" name="text" maxlength="90" placeholder="e.g. Restock the napkins" autofocus />
            </div>
            <button type="submit" class="btn btn-primary">${ICONS.plus} Add task</button>
          </div>
          <p class="form-error" id="checklistFormError"></p>
        </div>
      </form>
      <div class="checklist-admin">${groups}</div>
      <p class="field-hint" style="margin-top:12px">Tasks repeat every day and ticks reset each morning. Staff can only tick the tasks listed here — they cannot add, edit or delete them.</p>
    </div>
    <div class="modal-foot">
      <button type="button" class="btn btn-primary" data-action="close-modal">Done</button>
    </div>`, '', { subtitle: 'Build the opening, handover and closing routine your team follows every day.' }), 'modal-lg');
  const phaseSelect = $('#newTaskPhase');
  if (phaseSelect) phaseSelect.value = phaseChoice;
}

function openChecklistItemModal(itemId) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const item = state.daily.checklist.find((t) => t.id === itemId);
  if (!item) { toast('That task no longer exists.', 'error'); return; }
  openModal(modalShell('Edit task', `
    <form data-form="checklist-item" data-id="${esc(item.id)}" autocomplete="off">
      <div class="modal-body">
        <div class="form-stack">
          <div class="field">
            <label for="editTaskPhase">Routine phase</label>
            <select class="select" id="editTaskPhase" name="phase">
              ${CHECKLIST_PHASES.map((p) => `<option value="${esc(p.id)}" ${item.phase === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="editTaskText">Task</label>
            <input class="input" id="editTaskText" name="text" maxlength="90" value="${esc(item.text)}" autofocus />
          </div>
          <p class="form-error" id="checklistItemError"></p>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-action="checklist-manage" style="margin-right:auto">Back to checklist</button>
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Save task</button>
      </div>
    </form>`), 'modal-sm');
}

function saveChecklistAdd(form) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const fd = new FormData(form);
  const phase = String(fd.get('phase') || 'opening');
  const text = String(fd.get('text') || '').trim().replace(/\s+/g, ' ');
  const error = $('#checklistFormError');
  const msg = checklistErrorText(phase, text, null);
  if (msg) { if (error) error.textContent = msg; return; }
  state.daily.checklist.push({ id: uid('chk'), phase, text });
  checklistCtx.phase = phase;
  persistState();
  openChecklistManageModal();
  if (currentView === 'daily') renderDailyPage();
  toast('Task added to ' + (CHECKLIST_PHASES.find((p) => p.id === phase) || {}).label, 'success');
}

function saveChecklistItem(form) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const item = state.daily.checklist.find((t) => t.id === form.dataset.id);
  const error = $('#checklistItemError');
  if (!item) { closeModal(); toast('That task no longer exists.', 'error'); return; }
  const fd = new FormData(form);
  const phase = String(fd.get('phase') || 'opening');
  const text = String(fd.get('text') || '').trim().replace(/\s+/g, ' ');
  const msg = checklistErrorText(phase, text, item.id);
  if (msg) { if (error) error.textContent = msg; return; }
  item.phase = phase;
  item.text = text;
  checklistCtx.phase = phase;
  persistState();
  openChecklistManageModal();
  if (currentView === 'daily') renderDailyPage();
  toast('Task updated', 'success');
}

function deleteChecklistItem(itemId) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const item = state.daily.checklist.find((t) => t.id === itemId);
  if (!item) { openChecklistManageModal(); return; }
  checklistCtx.phase = item.phase;
  confirmDialog({
    title: 'Delete this task?',
    message: '“<b>' + esc(item.text) + '</b>” will be removed from the daily checklist for staff. Past completion records are not affected.',
    confirmText: 'Delete task',
    onConfirm: () => {
      state.daily.checklist = state.daily.checklist.filter((t) => t.id !== itemId);
      persistState();
      openChecklistManageModal();
      if (currentView === 'daily') renderDailyPage();
      toast('Task deleted', 'info');
    }
  });
}

function moveChecklistItem(itemId, dir) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const list = state.daily.checklist;
  const index = list.findIndex((t) => t.id === itemId);
  if (index < 0) return;
  const phase = list[index].phase;
  let target = -1;
  if (dir < 0) {
    for (let i = index - 1; i >= 0; i--) { if (list[i].phase === phase) { target = i; break; } }
  } else {
    for (let i = index + 1; i < list.length; i++) { if (list[i].phase === phase) { target = i; break; } }
  }
  if (target < 0) { openChecklistManageModal(); return; }
  const tmp = list[index];
  list[index] = list[target];
  list[target] = tmp;
  checklistCtx.phase = phase;
  persistState();
  openChecklistManageModal();
  if (currentView === 'daily') renderDailyPage();
}

function exportCupHistoryCSV() {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const days = dailyHistoryDays().slice().sort((a, b) => a.date.localeCompare(b.date));
  const rows = [
    ['Date', 'Opening Small', 'Opening Large', 'Opening Hot', 'Total Available', 'Closing Small', 'Closing Large', 'Closing Hot', 'Cups Used', 'Status', 'Opened By', 'Opened At', 'Closed By', 'Closed At', 'Last Corrected By', 'Last Corrected At'],
    ...days.map((d) => {
      const m = cupMath(d.cups);
      return [
        d.date,
        m.openingSmall,
        m.openingLarge,
        m.openingHot,
        m.opening,
        m.closed ? m.closingSmall : '',
        m.closed ? m.closingLarge : '',
        m.closed ? m.closingHot : '',
        m.closed ? m.used : '',
        m.closed ? 'Closed' : 'Open',
        personName(d.cups.openingBy, ''),
        d.cups.openingAt ? formatDateTime(d.cups.openingAt) : '',
        m.closed ? personName(d.cups.closingBy, '') : '',
        m.closed && d.cups.closingAt ? formatDateTime(d.cups.closingAt) : '',
        d.cups.editedBy ? personName(d.cups.editedBy, '') : '',
        d.cups.editedAt ? formatDateTime(d.cups.editedAt) : ''
      ];
    })
  ];
  const csv = '\ufeff' + rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
  downloadFile(csv, 'mn-pos-cup-counts-' + todayKey() + '.csv', 'text/csv;charset=utf-8');
  toast('Cup count history exported', 'success');
}

/* ============================================================
   ATTENDANCE & CASHIER REVIEW
   ============================================================ */
function staffShift(staff) {
  const start = cleanTimeHHMM(staff && staff.shiftStart);
  const end = cleanTimeHHMM(staff && staff.shiftEnd);
  return start && end ? { start, end } : null;
}

function formatShiftRange(staff) {
  const shift = staffShift(staff);
  return shift ? shift.start + '–' + shift.end : 'No shift hours set';
}

function formatMinutes(total) {
  if (total === null || total === undefined) return '—';
  const mins = Math.max(0, Math.round(total));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h && m) return h + 'h ' + m + 'm';
  if (h) return h + 'h';
  return m + 'm';
}

function attendanceEntry(date, staffId) {
  const day = state.attendance.days[date];
  return day && day[staffId] ? day[staffId] : null;
}

function ensureAttendanceEntry(date, staffId) {
  if (!state.attendance || typeof state.attendance !== 'object') state.attendance = { days: {} };
  if (!state.attendance.days || typeof state.attendance.days !== 'object') state.attendance.days = {};
  if (!state.attendance.days[date] || typeof state.attendance.days[date] !== 'object') state.attendance.days[date] = {};
  let entry = state.attendance.days[date][staffId];
  if (!entry || typeof entry !== 'object') {
    entry = {
      clockIn: null,
      clockOut: null,
      rating: null,
      attendanceConfirmed: false,
      checklistConfirmed: false,
      confirmedBy: null,
      confirmedAt: null,
      notes: [],
      edits: []
    };
    state.attendance.days[date][staffId] = entry;
  }
  if (!Array.isArray(entry.notes)) entry.notes = [];
  if (!Array.isArray(entry.edits)) entry.edits = [];
  return entry;
}

function pruneAttendanceEntry(date, staffId) {
  const day = state.attendance.days[date];
  const entry = day && day[staffId];
  if (!entry) return;
  if (!entry.clockIn && !entry.clockOut && !entry.rating && !entry.attendanceConfirmed && !entry.checklistConfirmed && !(entry.notes && entry.notes.length) && !(entry.edits && entry.edits.length)) {
    delete day[staffId];
    if (!Object.keys(day).length) delete state.attendance.days[date];
  }
}

function attendanceEntriesForStaff(staffId) {
  const list = [];
  Object.keys(state.attendance.days).forEach((date) => {
    const entry = state.attendance.days[date][staffId];
    if (entry) list.push({ date, entry });
  });
  return list.sort((a, b) => b.date.localeCompare(a.date));
}

function allAttendanceEntries() {
  const list = [];
  Object.keys(state.attendance.days).forEach((date) => {
    const day = state.attendance.days[date] || {};
    Object.keys(day).forEach((staffId) => {
      if (day[staffId]) list.push({ date, staffId, entry: day[staffId] });
    });
  });
  return list.sort((a, b) => b.date.localeCompare(a.date) || a.staffId.localeCompare(b.staffId));
}

function attendanceShiftBounds(date, staff) {
  const shift = staffShift(staff);
  if (!shift) return null;
  const parts = String(date || '').split('-').map(Number);
  const [sh, sm] = shift.start.split(':').map(Number);
  const [eh, em] = shift.end.split(':').map(Number);
  const start = new Date(parts[0], parts[1] - 1, parts[2], sh, sm, 0, 0);
  const end = new Date(parts[0], parts[1] - 1, parts[2], eh, em, 0, 0);
  if (end <= start) end.setDate(end.getDate() + 1);
  return { start, end };
}

function suggestedAttendanceRating(staff, entry, date) {
  if (!entry || !entry.clockIn) return date && date < todayKey() ? 'absent' : null;
  const bounds = attendanceShiftBounds(date, staff);
  if (!bounds) return null;
  const grace = ATTENDANCE_GRACE * 60000;
  const inAt = new Date(entry.clockIn).getTime();
  const late = inAt > bounds.start.getTime() + grace;
  let early = false;
  if (entry.clockOut) early = new Date(entry.clockOut).getTime() < bounds.end.getTime() - grace;
  if (late && early) return 'late-early';
  if (late) return 'late';
  if (early) return 'early';
  if (!entry.clockOut) return null;
  return 'on-time';
}

function attendanceRatingMeta(id) {
  return ATTENDANCE_RATINGS.find((r) => r.id === id) || null;
}

function attendanceEffective(staff, entry, date) {
  if (entry && entry.rating) return { rating: entry.rating, suggested: false };
  const suggestion = suggestedAttendanceRating(staff, entry, date);
  return { rating: suggestion, suggested: Boolean(suggestion) };
}

function attendanceRatingBadge(rating, opts = {}) {
  const meta = attendanceRatingMeta(rating);
  if (!meta) return '<span class="att-badge att-badge-pending">Not rated</span>';
  return `<span class="att-badge att-badge-${esc(rating)}${opts.suggested ? ' suggested' : ''}">${esc(meta.label)}${opts.suggested ? ' · suggested' : ''}</span>`;
}

function attendanceWorked(entry) {
  if (!entry || !entry.clockIn || !entry.clockOut) return null;
  const diff = (new Date(entry.clockOut).getTime() - new Date(entry.clockIn).getTime()) / 60000;
  return diff > 0 ? diff : null;
}

function timeInputFromIso(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function isoFromDateTime(date, hhmm) {
  const clean = cleanTimeHHMM(hhmm);
  if (!clean) return null;
  const parts = String(date || '').split('-').map(Number);
  const [h, m] = clean.split(':').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2], h, m, 0, 0).toISOString();
}

function checklistProgressFor(date) {
  const day = state.daily.days[date];
  const tasks = state.daily.checklist;
  const done = tasks.filter((t) => day && day.tasks && day.tasks[t.id]).length;
  return { done, total: tasks.length, pct: tasks.length ? Math.round(done / tasks.length * 100) : 0 };
}

function noteToneLabel(tone) {
  const found = ATTENDANCE_TONES.find((t) => t.id === tone);
  return found ? found.label : 'Note';
}

function notesAboutStaff(staffId) {
  const notes = [];
  attendanceEntriesForStaff(staffId).forEach(({ date, entry }) => {
    (Array.isArray(entry.notes) ? entry.notes : []).forEach((note) => notes.push({ date, note }));
  });
  return notes.sort((a, b) => String(b.note.at || '').localeCompare(String(a.note.at || '')));
}

function attendanceNoteHTML(note, opts = {}) {
  const tone = ATTENDANCE_TONES.some((t) => t.id === note.tone) ? note.tone : 'neutral';
  return `<div class="att-note att-note-${tone}" data-note-id="${esc(note.id || '')}">
    <div class="att-note-top">
      <span class="att-tone att-tone-${tone}">${esc(noteToneLabel(tone))}</span>
      <small>${note.by ? esc(personName(note.by, 'Manager')) : 'Manager'}${note.at ? ' · ' + esc(formatDateTime(note.at)) : ''}</small>
      ${opts.removeButton || ''}
    </div>
    <p>${esc(note.text)}</p>
  </div>`;
}
function attendanceEditHTML(edit) {
  const field = edit.field === 'clockOut' ? 'Clock out' : 'Clock in';
  const from = edit.from || '—';
  const to = edit.to || '—';
  const by = edit.by && edit.by.name ? edit.by.name : 'Manager';
  return `<div class="att-edit">
    <span class="att-edit-icon">${ICONS.clock}</span>
    <div class="att-edit-body"><strong>${esc(field)} changed by ${esc(by)}</strong><span>${esc(from)} → ${esc(to)}${edit.at ? ' · ' + esc(formatDateTime(edit.at)) : ''}</span></div>
  </div>`;
}
function attendanceEditsHTML(entry) {
  const edits = Array.isArray(entry && entry.edits) ? entry.edits : [];
  if (!edits.length) return '';
  return `<details class="att-note-details att-edit-details"${edits.length <= 2 ? ' open' : ''}><summary>${ICONS.clock} ${edits.length} time edit${edits.length === 1 ? '' : 's'}</summary><div class="att-edits-list">${edits.map(attendanceEditHTML).join('')}</div></details>`;
}

/* ---------- attendance actions (clock in / out) ---------- */
function clockInNow() {
  if (!session.staff) return;
  const date = todayKey();
  const existing = attendanceEntry(date, session.staff.id);
  if (existing && existing.clockIn) { toast('You are already clocked in today.', 'info'); return; }
  const entry = ensureAttendanceEntry(date, session.staff.id);
  entry.clockIn = new Date().toISOString();
  entry.clockOut = null;
  persistState();
  if (currentView === 'attendance') renderAttendancePage();
  const bounds = attendanceShiftBounds(date, session.staff);
  const grace = ATTENDANCE_GRACE * 60000;
  const lateMs = bounds ? new Date(entry.clockIn).getTime() - (bounds.start.getTime() + grace) : 0;
  if (lateMs > 0) {
    showShiftWarning('late', Math.round(lateMs / 60000), session.staff);
  } else {
    toast('Clocked in at ' + formatTime(entry.clockIn), 'success');
  }
}

function clockOutNow() {
  if (!session.staff) return;
  const date = todayKey();
  const entry = attendanceEntry(date, session.staff.id);
  if (!entry || !entry.clockIn) { toast('Clock in first before clocking out.', 'error'); return; }
  if (entry.clockOut) { toast('You have already clocked out today.', 'info'); return; }
  entry.clockOut = new Date().toISOString();
  persistState();
  if (currentView === 'attendance') renderAttendancePage();
  const bounds = attendanceShiftBounds(date, session.staff);
  const grace = ATTENDANCE_GRACE * 60000;
  const earlyMs = bounds ? bounds.end.getTime() - new Date(entry.clockOut).getTime() : 0;
  if (earlyMs > grace) {
    showShiftWarning('early', Math.round((earlyMs - grace) / 60000), session.staff);
  } else {
    const worked = attendanceWorked(entry);
    toast('Clocked out' + (worked !== null ? ' — ' + formatMinutes(worked) + ' worked' : ''), 'success');
  }
}

function showShiftWarning(kind, minutes, staff) {
  const shift = staffShift(staff);
  const shiftText = shift ? ' Your shift is ' + shift.start + '–' + shift.end + '.' : '';
  const first = (staff && staff.name ? staff.name.split(' ')[0] : 'there');
  const isLate = kind === 'late';
  const title = isLate ? 'You clocked in late' : 'You are clocking out early';
  const main = isLate
    ? 'You started ' + minutes + ' minute' + (minutes === 1 ? '' : 's') + ' after your shift began (including the ' + ATTENDANCE_GRACE + '-minute grace period).' + shiftText
    : 'You are leaving ' + minutes + ' minute' + (minutes === 1 ? '' : 's') + ' before your shift ends.' + shiftText;
  const motivation = isLate
    ? 'Arriving a few minutes early gives you time to count the drawer, check the cups and start smoothly. Tomorrow is a fresh start — you\'ve got this, ' + first + '! 💪'
    : 'If you must leave early, let a manager know first so someone can cover the counter. Thanks for the hard work today, ' + first + '! 🙌';
  openModal(modalShell(title, `
    <div class="modal-body">
      <div class="shift-warning shift-warning-${isLate ? 'late' : 'early'}">
        <span class="shift-warning-icon">${isLate ? ICONS.clock : ICONS.alert}</span>
        <div>
          <p class="shift-warning-main">${esc(main)}</p>
          <p class="shift-warning-motivation">${esc(motivation)}</p>
        </div>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-primary" data-action="close-modal">Got it</button></div>`, { closable: true }), 'modal-sm');
}

/* ---------- sales target motivation ---------- */
const SALES_TARGET_STEP = 50;
function todayNetSales() {
  const start = startOfToday();
  return round2(state.orders
    .filter((o) => !o.refunded && new Date(o.createdAt) >= start)
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0));
}
function maybeCelebrateTarget(before, after) {
  const step = SALES_TARGET_STEP;
  const prev = Math.floor((Number(before) || 0) / step);
  const next = Math.floor((Number(after) || 0) / step);
  if (next <= prev) return;
  const milestone = next * step;
  const messages = [
    'Every cup counts. Keep the momentum going!',
    'The team is on fire today. Keep it up!',
    'Great pace! Push for the next target.',
    'Nice work! Serve each customer with a smile.',
    'You are beating the target. Keep it rolling!'
  ];
  const message = messages[(next - 1) % messages.length];
  celebratePop(money(milestone) + ' target hit!', message + ' Today\'s sales: ' + money(after));
}
function celebratePop(title, message) {
  const el = document.createElement('div');
  el.className = 'celebrate-pop';
  el.innerHTML = `<div class="celebrate-card" role="status">
    <span class="celebrate-emoji">🎉</span>
    <div class="celebrate-text"><strong>${esc(title)}</strong><span>${esc(message)}</span></div>
    <button type="button" class="celebrate-close" aria-label="Dismiss">${ICONS.close}</button>
  </div>`;
  document.body.appendChild(el);
  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    el.classList.add('out');
    setTimeout(() => el.remove(), 320);
  };
  const close = el.querySelector('.celebrate-close');
  if (close) close.addEventListener('click', remove);
  el.addEventListener('click', (e) => { if (e.target === el) remove(); });
  setTimeout(remove, 6000);
}

/* ---------- attendance page rendering ---------- */
function myShiftCardHTML() {
  const staff = session.staff;
  const date = todayKey();
  const entry = attendanceEntry(date, staff.id);
  const shift = staffShift(staff);
  const checked = checklistProgressFor(date);
  const effective = attendanceEffective(staff, entry, date);
  const worked = attendanceWorked(entry);
  const attendanceConfirmed = Boolean(entry && entry.attendanceConfirmed);
  const checklistConfirmed = Boolean(entry && entry.checklistConfirmed);
  const confirmer = entry && entry.confirmedBy ? personName(entry.confirmedBy, 'Manager') : '';
  let statusClass = 'idle';
  let statusText = 'Not clocked in yet';
  if (entry && entry.clockIn && !entry.clockOut) { statusClass = 'live'; statusText = 'On shift since ' + formatTime(entry.clockIn); }
  else if (entry && entry.clockIn && entry.clockOut) { statusClass = 'done'; statusText = 'Clocked out at ' + formatTime(entry.clockOut); }
  const longDate = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  let clockAction = '';
  if (!entry || !entry.clockIn) {
    clockAction = `<button type="button" class="btn btn-primary att-clock-btn" data-action="attendance-clock-in">${ICONS.clock} Clock in now</button>`;
  } else if (!entry.clockOut) {
    clockAction = `<button type="button" class="btn btn-soft att-clock-btn" data-action="attendance-clock-out">${ICONS.clock} Clock out now</button>`;
  }
  const noShiftNote = staff.role === 'cashier'
    ? 'No shift hours set — ask a manager to add them on the Staff page.'
    : 'No scheduled shift hours.';
  return `<div class="card att-card att-my-card" id="myShiftCard">
    <div class="att-card-head">
      <div class="att-card-title">
        ${staffAvatarHTML(staff, 'avatar att-avatar')}
        <div>
          <p class="eyebrow">My shift · ${esc(longDate)}</p>
          <h3>${esc(staff.name)} <span class="att-role-pill">${esc(roleLabel(staff.role))}</span></h3>
          <p class="att-sub">${ICONS.clock} ${shift ? 'Scheduled ' + esc(shift.start) + ' – ' + esc(shift.end) : esc(noShiftNote)}</p>
        </div>
      </div>
      <span class="att-status att-status-${statusClass}">${esc(statusText)}</span>
    </div>
    <div class="att-metrics">
      <div class="att-metric"><span>Clock in</span><strong>${entry && entry.clockIn ? esc(formatTime(entry.clockIn)) : '—'}</strong></div>
      <div class="att-metric"><span>Clock out</span><strong>${entry && entry.clockOut ? esc(formatTime(entry.clockOut)) : '—'}</strong></div>
      <div class="att-metric"><span>Hours worked</span><strong>${esc(formatMinutes(worked))}</strong></div>
      <div class="att-metric"><span>Timeliness</span><strong>${attendanceRatingBadge(effective.rating, { suggested: effective.suggested })}</strong></div>
    </div>
    <div class="att-checks">
      <div class="att-check ${attendanceConfirmed ? 'ok' : ''}">
        <span class="att-check-icon">${attendanceConfirmed ? ICONS.check : ICONS.clock}</span>
        <div>
          <strong>Work hours ${attendanceConfirmed ? 'confirmed' : 'not confirmed yet'}</strong>
          <span>${attendanceConfirmed ? 'Confirmed by ' + esc(confirmer) + (entry.confirmedAt ? ' · ' + esc(formatDateTime(entry.confirmedAt)) : '') : 'A head manager or manager confirms your clock-in and clock-out.'}</span>
        </div>
      </div>
      <div class="att-check ${checklistConfirmed ? 'ok' : ''}">
        <span class="att-check-icon">${checklistConfirmed ? ICONS.check : ICONS.clipboard}</span>
        <div>
          <strong>Daily checklist ${checklistConfirmed ? 'confirmed' : 'not confirmed yet'}</strong>
          <span>${checked.done} of ${checked.total} task${checked.total === 1 ? '' : 's'} ticked today${checklistConfirmed ? ' · confirmed by ' + esc(confirmer) : ''}.</span>
        </div>
      </div>
    </div>
    <div class="att-progress-row">
      <div class="att-progress-head"><span>Today's checklist</span><b>${checked.done}/${checked.total}</b></div>
      <div class="progress att-progress"><i style="width:${checked.pct}%"></i></div>
    </div>
    <div class="att-actions">
      ${clockAction}
      <button type="button" class="btn btn-ghost" data-nav="daily">${ICONS.clipboard} Open daily checklist</button>
    </div>
  </div>`;
}

function myNotesCardHTML() {
  const staff = session.staff;
  if (staff.role !== 'cashier') return '';
  const notes = notesAboutStaff(staff.id);
  return `<div class="card att-card" id="myNotesCard">
    <div class="att-card-head">
      <div class="att-card-title">
        <span class="att-icon-box">${ICONS.comment}</span>
        <div><h3>Notes from your managers</h3><p class="att-sub">Praise and complaints left by head managers and managers after reviewing your shifts.</p></div>
      </div>
      <span class="count-pill">${notes.length}</span>
    </div>
    ${notes.length
      ? `<div class="att-notes-list">${notes.map(({ note }) => attendanceNoteHTML(note)).join('')}</div>`
      : `<div class="att-empty-inline">${ICONS.comment}<span>No notes yet. Praise or complaints from your managers will show up here.</span></div>`}
  </div>`;
}

function cashierTeamCardHTML(date) {
  const cashiers = state.staff.filter((s) => s.role === 'cashier' && (s.active !== false || attendanceEntry(date, s.id)));
  const checked = checklistProgressFor(date);
  const rows = cashiers.map((s) => {
    const entry = attendanceEntry(date, s.id);
    const eff = attendanceEffective(s, entry, date);
    const clockIn = entry && entry.clockIn ? formatTime(entry.clockIn) : '';
    const clockOut = entry && entry.clockOut ? formatTime(entry.clockOut) : '';
    const status = clockIn ? (clockOut ? 'Clocked out ' + clockOut : 'On shift since ' + clockIn) : 'Not clocked in yet';
    return `<div class="att-team-row">
      <div class="att-row-person">
        ${staffAvatarHTML(s)}
        <div><strong>${esc(s.name)}${s.id === session.staff.id ? ' <span class="cell-muted">(you)</span>' : ''}</strong><small>${esc(formatShiftRange(s))}</small></div>
      </div>
      <div class="att-team-status"><span>${esc(status)}</span><small>${checked.done}/${checked.total} checklist tasks ticked</small></div>
      <div>${attendanceRatingBadge(eff.rating, { suggested: eff.suggested })}</div>
    </div>`;
  }).join('');
  return `<div class="card att-card" id="teamTodayCard">
    <div class="att-card-head">
      <div class="att-card-title">
        <span class="att-icon-box">${ICONS.users}</span>
        <div><h3>Cashiers today</h3><p class="att-sub">Read-only overview of who is on shift. Managers review and confirm each shift.</p></div>
      </div>
      <span class="count-pill">${cashiers.length}</span>
    </div>
    ${cashiers.length ? `<div class="att-team-list">${rows}</div>` : `<div class="att-empty-inline">${ICONS.users}<span>No cashier accounts yet.</span></div>`}
  </div>`;
}

function attendanceReviewCardHTML(date) {
  const today = todayKey();
  const cashiers = state.staff.filter((s) => s.role === 'cashier' && (s.active !== false || attendanceEntry(date, s.id)));
  const dateLabel = date === today ? 'today' : formatDateKey(date, { weekday: 'long', month: 'long', day: 'numeric' });
  const checked = checklistProgressFor(date);
  let present = 0, onTime = 0, issues = 0, complete = 0;
  cashiers.forEach((s) => {
    const entry = attendanceEntry(date, s.id);
    const eff = attendanceEffective(s, entry, date);
    if (entry && entry.clockIn) present += 1;
    if (eff.rating === 'on-time') onTime += 1;
    if (eff.rating && eff.rating !== 'on-time') issues += 1;
    if (entry && entry.attendanceConfirmed && entry.checklistConfirmed && entry.rating) complete += 1;
  });
  const rows = cashiers.map((s) => {
    const entry = attendanceEntry(date, s.id);
    const eff = attendanceEffective(s, entry, date);
    const worked = attendanceWorked(entry);
    const notesCount = entry && Array.isArray(entry.notes) ? entry.notes.length : 0;
    const attOk = Boolean(entry && entry.attendanceConfirmed);
    const listOk = Boolean(entry && entry.checklistConfirmed);
    const done = Boolean(attOk && listOk && entry.rating);
    return `<div class="att-row ${done ? 'reviewed' : ''}" data-staff-id="${esc(s.id)}">
      <div class="att-row-top">
        <div class="att-row-person">
          ${staffAvatarHTML(s)}
          <div><strong>${esc(s.name)}</strong><small>${esc(formatShiftRange(s))}</small></div>
        </div>
        ${attendanceRatingBadge(eff.rating, { suggested: eff.suggested })}
      </div>
      <div class="att-row-details">
        <div class="att-row-cell"><span>Clock in</span><b>${entry && entry.clockIn ? esc(formatTime(entry.clockIn)) : '—'}</b></div>
        <div class="att-row-cell"><span>Clock out</span><b>${entry && entry.clockOut ? esc(formatTime(entry.clockOut)) : '—'}</b></div>
        <div class="att-row-cell"><span>Worked</span><b>${esc(formatMinutes(worked))}</b></div>
        <div class="att-row-cell"><span>Checklist</span><b>${checked.done}/${checked.total}</b></div>
      </div>
      <div class="att-row-foot">
        <div class="att-row-chips">
          <span class="att-chip ${attOk ? 'ok' : ''}">${attOk ? ICONS.check + ' Hours confirmed' : 'Hours unconfirmed'}</span>
          <span class="att-chip ${listOk ? 'ok' : ''}">${listOk ? ICONS.check + ' Checklist confirmed' : 'Checklist unconfirmed'}</span>
          ${notesCount ? `<span class="att-chip note">${ICONS.comment} ${notesCount} note${notesCount === 1 ? '' : 's'}</span>` : ''}
        </div>
        <div class="att-row-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="attendance-review" data-date="${esc(date)}" data-id="${esc(s.id)}">${ICONS.userCheck} Review</button>
        </div>
      </div>
    </div>`;
  }).join('');
  return `<div class="card att-card" id="attendanceReviewCard">
    <div class="att-card-head">
      <div class="att-card-title">
        <span class="att-icon-box">${ICONS.userCheck}</span>
        <div><h3>Cashier attendance review</h3><p class="att-sub">Confirm work hours and checklist completion, rate timeliness and write notes for ${esc(dateLabel)}.</p></div>
      </div>
      <div class="att-date-picker">
        <label for="attendanceDate">Review date</label>
        <div class="att-date-controls">
          <input class="input" type="date" id="attendanceDate" value="${esc(date)}" max="${esc(today)}" />
          ${date !== today ? `<button type="button" class="btn btn-ghost btn-sm" data-action="attendance-date-today">Today</button>` : ''}
        </div>
      </div>
    </div>
    <div class="att-review-stats">
      <div class="att-stat"><span>Present</span><strong>${present}<small> / ${cashiers.length}</small></strong></div>
      <div class="att-stat"><span>On time</span><strong>${onTime}<small> / ${cashiers.length}</small></strong></div>
      <div class="att-stat"><span>Not on time</span><strong>${issues}</strong></div>
      <div class="att-stat"><span>Signed off</span><strong>${complete}<small> / ${cashiers.length}</small></strong></div>
    </div>
    ${cashiers.length
      ? `<div class="att-review-list">${rows}</div>`
      : `<div class="att-empty-inline">${ICONS.users}<span>No cashier accounts yet. Add cashiers on the Staff page to start tracking attendance.</span></div>`}
  </div>`;
}

function attendanceHistoryCardHTML() {
  const today = todayKey();
  const all = allAttendanceEntries();
  const visible = attendanceState.showAllHistory ? all : all.slice(0, ATTENDANCE_HISTORY_PAGE);
  const rows = visible.map(({ date, staffId, entry }) => {
    const member = getStaff(staffId) || { name: 'Former staff', role: 'cashier', color: '#94a3b8' };
    const eff = attendanceEffective(member, entry, date);
    const worked = attendanceWorked(entry);
    const notes = Array.isArray(entry.notes) ? entry.notes : [];
    return `<div class="att-hist-row">
      <div class="att-hist-date"><strong>${esc(formatDateKey(date))}</strong><span>${date === today ? 'Today' : esc(formatDateKey(date, { weekday: 'long' }))}</span></div>
      <div class="att-hist-person">
        ${staffAvatarHTML(member, 'avatar att-avatar-sm')}
        <div><strong>${esc(member.name)}</strong><small>${entry.clockIn ? esc(formatTime(entry.clockIn)) : 'No clock-in'} – ${entry.clockOut ? esc(formatTime(entry.clockOut)) : '—'}${worked !== null ? ' · ' + esc(formatMinutes(worked)) : ''}</small></div>
      </div>
      <div class="att-hist-rating">${attendanceRatingBadge(eff.rating, { suggested: eff.suggested })}</div>
      <div class="att-row-chips">
        <span class="att-chip ${entry.attendanceConfirmed ? 'ok' : ''}">${entry.attendanceConfirmed ? ICONS.check + ' Hours' : 'Hours —'}</span>
        <span class="att-chip ${entry.checklistConfirmed ? 'ok' : ''}">${entry.checklistConfirmed ? ICONS.check + ' Checklist' : 'Checklist —'}</span>
      </div>
      <div class="att-hist-notes">${notes.length
        ? `<details class="att-note-details"><summary>${ICONS.comment} ${notes.length} note${notes.length === 1 ? '' : 's'}</summary><div class="att-notes-list">${notes.map((note) => attendanceNoteHTML(note)).join('')}</div></details>`
        : '<span class="att-muted">No notes</span>'}${attendanceEditsHTML(entry)}</div>
      <div class="att-hist-actions"><button type="button" class="row-btn" data-action="attendance-review" data-date="${esc(date)}" data-id="${esc(staffId)}" title="Review attendance" aria-label="Review ${esc(member.name)} on ${esc(date)}">${ICONS.edit}</button></div>
    </div>`;
  }).join('');
  return `<div class="card att-history-card" id="attendanceHistoryCard">
    <div class="data-card-head">
      <div><h3>Attendance history</h3><p>Every recorded shift, newest first. Expand a row to read its notes.</p></div>
      <span class="count-pill">${all.length} entr${all.length === 1 ? 'y' : 'ies'}</span>
    </div>
    ${all.length
      ? `<div class="att-hist-list">${rows}</div>${all.length > ATTENDANCE_HISTORY_PAGE ? `<div class="history-foot"><span>Showing ${visible.length} of ${all.length} entries</span><button type="button" class="btn btn-ghost btn-sm" data-action="attendance-history-toggle">${attendanceState.showAllHistory ? 'Show recent only' : 'Show all ' + all.length + ' entries'}</button></div>` : ''}`
      : `<div class="empty-state att-history-empty"><div class="empty-icon">${ICONS.clock}</div><h3>No attendance recorded yet</h3><p>Cashier clock-ins and manager reviews will appear here.</p></div>`}
  </div>`;
}

function myAttendanceHistoryCardHTML() {
  const staff = session.staff;
  const today = todayKey();
  const all = attendanceEntriesForStaff(staff.id);
  const visible = attendanceState.showAllHistory ? all : all.slice(0, ATTENDANCE_HISTORY_PAGE);
  const rows = visible.map(({ date, entry }) => {
    const eff = attendanceEffective(staff, entry, date);
    const worked = attendanceWorked(entry);
    const notes = Array.isArray(entry.notes) ? entry.notes : [];
    const day = state.daily.days[date];
    const ticks = day && day.tasks ? Object.keys(day.tasks).length : 0;
    const attOk = Boolean(entry.attendanceConfirmed);
    const listOk = Boolean(entry.checklistConfirmed);
    return `<div class="att-hist-row att-hist-mine no-actions">
      <div class="att-hist-date"><strong>${esc(formatDateKey(date))}</strong><span>${date === today ? 'Today' : esc(formatDateKey(date, { weekday: 'long' }))}</span></div>
      <div class="att-hist-person">
        <div><strong>${entry.clockIn ? esc(formatTime(entry.clockIn)) + ' – ' + (entry.clockOut ? esc(formatTime(entry.clockOut)) : 'still on shift') : 'No clock-in'}</strong><small>${worked !== null ? esc(formatMinutes(worked)) + ' worked · ' : ''}${ticks} checklist task${ticks === 1 ? '' : 's'} ticked</small></div>
      </div>
      <div class="att-hist-rating">${attendanceRatingBadge(eff.rating, { suggested: eff.suggested })}</div>
      <div class="att-row-chips">
        <span class="att-chip ${attOk ? 'ok' : ''}">${attOk ? ICONS.check + ' Hours' : 'Hours —'}</span>
        <span class="att-chip ${listOk ? 'ok' : ''}">${listOk ? ICONS.check + ' Checklist' : 'Checklist —'}</span>
      </div>
      <div class="att-hist-notes">${notes.length
        ? `<details class="att-note-details" open><summary>${ICONS.comment} ${notes.length} note${notes.length === 1 ? '' : 's'}</summary><div class="att-notes-list">${notes.map((note) => attendanceNoteHTML(note)).join('')}</div></details>`
        : '<span class="att-muted">No notes for this shift</span>'}${attendanceEditsHTML(entry)}</div>
    </div>`;
  }).join('');
  return `<div class="card att-history-card" id="myAttendanceHistoryCard">
    <div class="data-card-head">
      <div><h3>My attendance history</h3><p>Your recorded shifts, ratings, confirmations and notes.</p></div>
      <span class="count-pill">${all.length} shift${all.length === 1 ? '' : 's'}</span>
    </div>
    ${all.length
      ? `<div class="att-hist-list">${rows}</div>${all.length > ATTENDANCE_HISTORY_PAGE ? `<div class="history-foot"><span>Showing ${visible.length} of ${all.length} shifts</span><button type="button" class="btn btn-ghost btn-sm" data-action="attendance-history-toggle">${attendanceState.showAllHistory ? 'Show recent only' : 'Show all ' + all.length + ' shifts'}</button></div>` : ''}`
      : `<div class="empty-state att-history-empty"><div class="empty-icon">${ICONS.clock}</div><h3>No attendance recorded yet</h3><p>Clock in from this page at the start of your shift. Your history will build up here.</p></div>`}
  </div>`;
}

function renderAttendancePage() {
  const page = $('#attendancePage');
  if (!page) return;
  const manager = isManager();
  const today = todayKey();
  let date = attendanceState.date && /^\d{4}-\d{2}-\d{2}$/.test(attendanceState.date) ? attendanceState.date : today;
  if (date > today) date = today;
  attendanceState.date = date;
  page.innerHTML = `
    <div class="page-toolbar">
      <div>
        <h2>Attendance</h2>
        <p>${manager
          ? 'Review cashier shifts, confirm work hours and checklist completion, rate each shift late, early or on time, and write notes for the cashier.'
          : 'Clock in and out for your shift, follow your checklist and read the notes your managers write about you.'}</p>
      </div>
      <div class="toolbar-actions">
        ${manager ? `<button type="button" class="btn btn-ghost btn-sm" data-action="export-attendance">${ICONS.download} Export CSV</button>` : ''}
      </div>
    </div>
    <div class="att-grid">
      <div class="att-col">
        ${myShiftCardHTML()}
        ${myNotesCardHTML()}
      </div>
      <div class="att-col">
        ${manager ? attendanceReviewCardHTML(date) : cashierTeamCardHTML(today)}
      </div>
    </div>
    ${manager ? attendanceHistoryCardHTML() : myAttendanceHistoryCardHTML()}
  `;
}

/* ---------- attendance review modal ---------- */
function renderAttendanceReviewNotes(date, staffId) {
  const wrap = $('#attReviewNotes');
  if (!wrap) return;
  const entry = attendanceEntry(date, staffId);
  const notes = entry && Array.isArray(entry.notes) ? entry.notes : [];
  wrap.innerHTML = notes.length
    ? notes.map((note) => attendanceNoteHTML(note, {
      removeButton: `<button type="button" class="row-btn danger att-note-del" data-action="attendance-note-delete" data-date="${esc(date)}" data-id="${esc(staffId)}" data-note="${esc(note.id)}" title="Delete note" aria-label="Delete note">${ICONS.trash}</button>`
    })).join('')
    : `<div class="att-empty-inline">${ICONS.comment}<span>No notes yet for this shift.</span></div>`;
}

function openAttendanceReviewModal(date, staffId) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) || date > todayKey()) { toast('Pick a valid review date.', 'error'); return; }
  const member = getStaff(staffId);
  if (!member) { toast('That staff member no longer exists.', 'error'); return; }
  const entry = attendanceEntry(date, staffId);
  const shift = staffShift(member);
  const suggested = suggestedAttendanceRating(member, entry, date);
  const checked = checklistProgressFor(date);
  const clockInVal = entry ? timeInputFromIso(entry.clockIn) : '';
  const clockOutVal = entry ? timeInputFromIso(entry.clockOut) : '';
  const ratingVal = entry && entry.rating ? entry.rating : (suggested || '');
  const dateLabel = date === todayKey() ? 'Today' : formatDateKey(date, { weekday: 'long', month: 'long', day: 'numeric' });
  const suggestionText = suggested
    ? (suggested === 'absent' && !(entry && entry.clockIn)
      ? 'No clock-in was recorded for this past date, so the suggested rating is Absent. You can still pick a different rating.'
      : shift
        ? 'Suggested from shift ' + shift.start + '–' + shift.end + ' and a ' + ATTENDANCE_GRACE + '-minute grace period: ' + attendanceRatingMeta(suggested).label + '. You can still pick a different rating.'
        : 'No shift hours are set, so the rating is a suggestion until you save one.')
    : (entry && entry.clockIn
      ? 'Add a clock-out time to finish the automatic suggestion, or pick a rating yourself.'
      : 'No automatic suggestion — set the rating based on the shift.');
  const worked = attendanceWorked(entry);
  const workedText = worked !== null ? ' (' + formatMinutes(worked) + ' worked)' : '';
  openModal(modalShell('Review attendance', `
    <form data-form="attendance-review" data-date="${esc(date)}" data-id="${esc(staffId)}" data-auto-rating="${esc(suggested || '')}" autocomplete="off">
      <div class="modal-body">
        <div class="form-stack">
          <div class="att-review-person">
            ${staffAvatarHTML(member)}
            <div><strong>${esc(member.name)}</strong><span>${esc(roleLabel(member.role))} · ${esc(dateLabel)} · ${shift ? 'Shift ' + esc(shift.start) + '–' + esc(shift.end) : 'No shift hours set'}</span></div>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="attReviewClockIn">Clock in</label>
              <input class="input" id="attReviewClockIn" name="clockIn" type="time" value="${esc(clockInVal)}" />
            </div>
            <div class="field">
              <label for="attReviewClockOut">Clock out</label>
              <input class="input" id="attReviewClockOut" name="clockOut" type="time" value="${esc(clockOutVal)}" />
            </div>
          </div>
          ${entry && Array.isArray(entry.edits) && entry.edits.length ? `<div class="field"><label>Time edit history</label>${attendanceEditsHTML(entry)}</div>` : ''}
          <div class="field">
            <label for="attReviewRating">Timeliness rating</label>
            <select class="select" id="attReviewRating" name="rating">
              <option value="">Not rated yet</option>
              ${ATTENDANCE_RATINGS.map((r) => `<option value="${r.id}" ${ratingVal === r.id ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}
            </select>
            <p class="field-hint" id="attRatingHint">${esc(suggestionText)}</p>
          </div>
          <div class="att-confirm-box">
            <label class="checkbox"><input type="checkbox" id="attReviewAttendance" name="attendanceConfirmed" ${entry && entry.attendanceConfirmed ? 'checked' : ''} /> <span><b>Confirm work hours</b> — ${esc(member.name.split(' ')[0])} attended the recorded shift${esc(workedText)}.</span></label>
            <label class="checkbox"><input type="checkbox" id="attReviewChecklist" name="checklistConfirmed" ${entry && entry.checklistConfirmed ? 'checked' : ''} /> <span><b>Confirm daily checklist</b> — ${checked.done} of ${checked.total} task${checked.total === 1 ? '' : 's'} ticked for ${esc(dateLabel)}.</span></label>
          </div>
          <p class="form-error" id="attReviewError"></p>
          <div class="att-note-compose">
            <div class="att-note-compose-head"><strong>${ICONS.comment} Manager note</strong><span class="field-hint">Visible to ${esc(member.name.split(' ')[0])} and managers</span></div>
            <textarea class="textarea" id="attReviewNoteText" rows="3" maxlength="240" placeholder="Explain what was done well or what needs to improve…" aria-label="Manager note"></textarea>
            <div class="att-note-compose-row">
              <select class="select" id="attReviewNoteTone" aria-label="Note type">
                ${ATTENDANCE_TONES.map((t) => `<option value="${t.id}" ${t.id === 'positive' ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
              </select>
              <button type="button" class="btn btn-soft btn-sm" data-action="attendance-note-add">${ICONS.plus} Add note</button>
            </div>
            <p class="form-error" id="attNoteError"></p>
          </div>
          <div class="att-notes-list" id="attReviewNotes"></div>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${ICONS.check} Save review</button>
      </div>
    </form>`), 'modal-lg');
  renderAttendanceReviewNotes(date, staffId);
}

function updateAttendanceSuggestionFromDom() {
  const form = $('form[data-form="attendance-review"]');
  if (!form) return;
  const date = form.dataset.date;
  const member = getStaff(form.dataset.id);
  if (!member) return;
  const error = $('#attReviewError');
  if (error) error.textContent = '';
  const inEl = $('#attReviewClockIn');
  const outEl = $('#attReviewClockOut');
  const inClean = cleanTimeHHMM(inEl ? inEl.value : '');
  const outClean = cleanTimeHHMM(outEl ? outEl.value : '');
  const draft = {
    clockIn: inClean ? isoFromDateTime(date, inClean) : null,
    clockOut: outClean ? isoFromDateTime(date, outClean) : null
  };
  const suggested = suggestedAttendanceRating(member, draft, date);
  const shift = staffShift(member);
  const hint = $('#attRatingHint');
  if (hint) {
    if (suggested) {
      const label = attendanceRatingMeta(suggested).label;
      if (suggested === 'absent' && !draft.clockIn) {
        hint.textContent = 'No clock-in was recorded for this past date, so the suggested rating is Absent. You can still pick a different rating.';
      } else if (shift) {
        hint.textContent = 'Suggested from shift ' + shift.start + '–' + shift.end + ' and a ' + ATTENDANCE_GRACE + '-minute grace period: ' + label + '. You can still pick a different rating.';
      } else {
        hint.textContent = 'No shift hours set — suggested rating: ' + label + '. You can still pick a different rating.';
      }
    } else {
      hint.textContent = draft.clockIn
        ? 'Add a clock-out time to finish the automatic suggestion, or pick a rating yourself.'
        : 'No automatic suggestion — set the rating based on the shift.';
    }
  }
  const select = $('#attReviewRating');
  if (select) {
    const prev = form.dataset.autoRating || '';
    if (suggested && (select.value === '' || select.value === prev)) select.value = suggested;
    form.dataset.autoRating = suggested || '';
  }
}

function addAttendanceNoteFromModal() {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const form = $('form[data-form="attendance-review"]');
  if (!form) return;
  const date = form.dataset.date;
  const staffId = form.dataset.id;
  if (!getStaff(staffId) || !/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return;
  const textEl = $('#attReviewNoteText');
  const toneEl = $('#attReviewNoteTone');
  const err = $('#attNoteError');
  const text = String(textEl ? textEl.value : '').trim().slice(0, 240);
  if (!text) {
    if (err) err.textContent = 'Write a note before adding it.';
    if (textEl) textEl.focus();
    return;
  }
  if (err) err.textContent = '';
  const entry = ensureAttendanceEntry(date, staffId);
  const tone = toneEl && ATTENDANCE_TONES.some((t) => t.id === toneEl.value) ? toneEl.value : 'neutral';
  entry.notes.push({ id: uid('note'), text, tone, by: { id: session.staff.id, name: session.staff.name }, at: new Date().toISOString() });
  if (entry.notes.length > 30) entry.notes = entry.notes.slice(-30);
  persistState();
  if (textEl) textEl.value = '';
  renderAttendanceReviewNotes(date, staffId);
  if (currentView === 'attendance') renderAttendancePage();
  toast(tone === 'positive' ? 'Praise added' : tone === 'issue' ? 'Complaint added' : 'Note added', 'success');
}

function deleteAttendanceNote(date, staffId, noteId) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const entry = attendanceEntry(date, staffId);
  if (!entry || !Array.isArray(entry.notes)) return;
  const before = entry.notes.length;
  entry.notes = entry.notes.filter((n) => n.id !== noteId);
  if (entry.notes.length === before) return;
  pruneAttendanceEntry(date, staffId);
  persistState();
  if ($('#attReviewNotes')) renderAttendanceReviewNotes(date, staffId);
  if (currentView === 'attendance') renderAttendancePage();
  toast('Note removed', 'info');
}

function saveAttendanceReview(form) {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const date = form.dataset.date;
  const staffId = form.dataset.id;
  const member = getStaff(staffId);
  const error = $('#attReviewError');
  if (!member || !/^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) || date > todayKey()) {
    closeModal();
    toast('Attendance record not found.', 'error');
    return;
  }
  const fd = new FormData(form);
  const inRaw = String(fd.get('clockIn') || '').trim();
  const outRaw = String(fd.get('clockOut') || '').trim();
  const inClean = cleanTimeHHMM(inRaw);
  const outClean = cleanTimeHHMM(outRaw);
  if ((inRaw && !inClean) || (outRaw && !outClean)) {
    if (error) error.textContent = 'Enter clock times as HH:MM.';
    return;
  }
  if (outClean && !inClean) {
    if (error) error.textContent = 'Add a clock-in time before adding a clock-out time.';
    return;
  }
  const clockIn = inClean ? isoFromDateTime(date, inClean) : null;
  const clockOut = outClean ? isoFromDateTime(date, outClean) : null;
  if (clockIn && clockOut && new Date(clockOut).getTime() <= new Date(clockIn).getTime()) {
    if (error) error.textContent = 'Clock-out must be after clock-in on the same day.';
    return;
  }
  if (clockIn && date === todayKey() && new Date(clockIn).getTime() > Date.now() + 60000) {
    if (error) error.textContent = 'Clock-in cannot be in the future.';
    return;
  }
  const ratingRaw = String(fd.get('rating') || '');
  const rating = ATTENDANCE_RATINGS.some((r) => r.id === ratingRaw) ? ratingRaw : null;
  const attendanceConfirmed = fd.get('attendanceConfirmed') === 'on';
  const checklistConfirmed = fd.get('checklistConfirmed') === 'on';
  if (attendanceConfirmed && !clockIn) {
    if (error) error.textContent = 'Record a clock-in time before confirming work hours.';
    return;
  }
  const entry = ensureAttendanceEntry(date, staffId);
  const prevIn = entry.clockIn ? timeInputFromIso(entry.clockIn) : null;
  const prevOut = entry.clockOut ? timeInputFromIso(entry.clockOut) : null;
  const newIn = inClean || null;
  const newOut = outClean || null;
  const inChanged = prevIn !== null && newIn !== prevIn;
  const outChanged = prevOut !== null && newOut !== prevOut;
  if (inChanged || outChanged) {
    const editor = { id: session.staff.id, name: session.staff.name };
    const nowIso = new Date().toISOString();
    if (inChanged) {
      entry.edits.push({ id: uid('attedit'), field: 'clockIn', from: prevIn, to: newIn, by: editor, at: nowIso });
    }
    if (outChanged) {
      entry.edits.push({ id: uid('attedit'), field: 'clockOut', from: prevOut, to: newOut, by: editor, at: nowIso });
    }
    if (entry.edits.length > 50) entry.edits = entry.edits.slice(-50);
  }
  entry.clockIn = clockIn;
  entry.clockOut = clockOut;
  entry.rating = rating;
  entry.attendanceConfirmed = attendanceConfirmed;
  entry.checklistConfirmed = checklistConfirmed;
  if (attendanceConfirmed || checklistConfirmed) {
    entry.confirmedBy = { id: session.staff.id, name: session.staff.name };
    entry.confirmedAt = new Date().toISOString();
  } else {
    entry.confirmedBy = null;
    entry.confirmedAt = null;
  }
  pruneAttendanceEntry(date, staffId);
  persistState();
  closeModal();
  if (currentView === 'attendance') renderAttendancePage();
  toast('Attendance review saved', 'success');
}

function exportAttendanceCSV() {
  if (!isManager()) { toast('Manager access required.', 'error'); return; }
  const rows = [
    ['Date', 'Cashier', 'Shift', 'Clock In', 'Clock Out', 'Hours Worked', 'Rating', 'Hours Confirmed', 'Checklist Confirmed', 'Confirmed By', 'Confirmed At', 'Notes']
  ];
  allAttendanceEntries().slice().sort((a, b) => a.date.localeCompare(b.date) || a.staffId.localeCompare(b.staffId)).forEach(({ date, staffId, entry }) => {
    const member = getStaff(staffId) || { name: 'Former staff' };
    const eff = attendanceEffective(member, entry, date);
    const worked = attendanceWorked(entry);
    const notes = (Array.isArray(entry.notes) ? entry.notes : []).map((n) => noteToneLabel(n.tone) + ': ' + n.text + (n.by && n.by.name ? ' — ' + n.by.name : '')).join(' | ');
    rows.push([
      date,
      member.name,
      staffShift(member) ? formatShiftRange(member) : '',
      entry.clockIn ? formatTime(entry.clockIn) : '',
      entry.clockOut ? formatTime(entry.clockOut) : '',
      worked !== null ? formatMinutes(worked) : '',
      eff.rating ? attendanceRatingMeta(eff.rating).label + (eff.suggested ? ' (suggested)' : '') : '',
      entry.attendanceConfirmed ? 'Yes' : 'No',
      entry.checklistConfirmed ? 'Yes' : 'No',
      entry.confirmedBy ? personName(entry.confirmedBy, '') : '',
      entry.confirmedAt ? formatDateTime(entry.confirmedAt) : '',
      notes
    ]);
  });
  const csv = '\ufeff' + rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
  downloadFile(csv, 'mn-pos-attendance-' + todayKey() + '.csv', 'text/csv;charset=utf-8');
  toast('Attendance history exported', 'success');
}

/* ============================================================
   EVENT HANDLERS
   ============================================================ */
const MANAGER_ONLY_ACTIONS = new Set([
  'product-add', 'product-edit', 'product-delete', 'product-photo-pick', 'product-photo-remove',
  'categories-manage', 'category-add', 'category-delete',
  'staff-add', 'staff-edit', 'staff-photo-pick', 'staff-photo-remove', 'app-logo-pick', 'app-logo-remove',
  'expense-delete', 'clear-attendance', 'clear-cup-counts',
  'export-backup', 'import-backup', 'clear-sales', 'factory-reset',
  'report-range', 'report-export', 'goto-products', 'clear-products-filter',
  'checklist-manage', 'checklist-edit', 'checklist-delete', 'checklist-move',
  'cup-manager-edit', 'export-cup-history',
  'attendance-review', 'attendance-note-add', 'attendance-note-delete', 'export-attendance'
]);

function handleDocumentClick(e) {
  const navEl = e.target.closest('[data-nav]');
  if (navEl && !$('#app').hidden) {
    e.preventDefault();
    closeSideMenu();
    navigate(navEl.dataset.nav);
    return;
  }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (MANAGER_ONLY_ACTIONS.has(action) && !isManager()) {
    toast('Manager access required.', 'error');
    return;
  }
  switch (action) {
    case 'close-modal': closeModal(); break;
    case 'help': openHelp(); break;

    case 'sync-now':
      if (cloudSession) {
        startCloudSync();
        flushCloud({ silent: false });
      } else {
        toast('This phone is not connected to the shared store.', 'error');
        if (isManager()) navigate('settings');
      }
      break;
    case 'cloud-use-local': useCloudLocalMode(); break;
    case 'cloud-bootstrap': handleCloudBootstrap(); break;
    case 'cloud-back': showCloudScreen(); break;
    case 'cloud-connect': connectSharedStore(); break;
    case 'disconnect-store': disconnectSharedStore(); break;

    case 'set-category':
      posCategory = el.dataset.category || 'all';
      renderCategoryChips();
      renderProductGrid();
      break;
    case 'clear-pos-search':
      $('#productSearch').value = '';
      posQuery = '';
      renderCategoryChips();
      renderProductGrid();
      $('#productSearch').focus();
      break;
    case 'add-to-cart': addToCart(el.dataset.id); break;
    case 'choose-size':
      if (addToCart(el.dataset.id, el.dataset.variant)) closeModal();
      break;
    case 'cart-inc': updateCartQty(el.dataset.id, 1); break;
    case 'cart-dec': updateCartQty(el.dataset.id, -1); break;
    case 'cart-remove': removeCartItem(el.dataset.id); break;
    case 'charge': openPayment(); break;
    case 'open-discount': openDiscount(); break;
    case 'remove-discount': removeDiscount(); break;
    case 'save-order': openSaveOrder(); break;
    case 'held-orders': openHeldOrders(); break;
    case 'resume-order': resumeHeldOrder(el.dataset.id); break;
    case 'delete-held-order': deleteHeldOrder(el.dataset.id); break;
    case 'remove-discount-modal': removeDiscount(); break;
    case 'open-note': openOrderNote(); break;
    case 'remove-note': removeOrderNote(); break;
    case 'discount-type': setDiscountType(el.dataset.type); break;
    case 'apply-discount': applyDiscount(); break;

    case 'pay-method': selectPaymentMethod(el.dataset.method); break;
    case 'tender-key': pressTender(el.dataset.key); break;
    case 'quick-tender': setTender(el.dataset.value); break;
    case 'tender-clear':
      if (paymentCtx) { paymentCtx.tender = ''; updatePaymentUI(); }
      break;
    case 'confirm-payment': completeSale(); break;

    case 'print-receipt': printReceipt(); break;
    case 'print-bluetooth': printReceiptBluetooth(); break;
    case 'edit-order': openOrderEditModal(el.dataset.id); break;
    case 'confirm-payment-received': confirmPaymentReceived(el.dataset.id); break;
    case 'orders-select-all': toggleSelectAllOrders(); break;
    case 'orders-confirm-selected': confirmSelectedPayments(); break;
    case 'printer-connect': connectPrinter(); break;
    case 'printer-disconnect': disconnectPrinter(); break;
    case 'printer-test': testPrint(); break;
    case 'view-order':
      openReceipt(state.orders.find((o) => o.id === el.dataset.id));
      break;
    case 'refund-order': requestRefund(el.dataset.id); break;

    case 'order-range':
      ordersState.range = el.dataset.range || 'today';
      clampOrdersRange();
      renderOrdersPage();
      break;
    case 'clear-orders-search':
      ordersState.search = '';
      renderOrdersPage();
      break;
    case 'goto-pos': navigate('pos'); break;
    case 'goto-products': navigate('products'); break;
    case 'export-orders': exportOrdersCSV(ordersInRange(ordersState.range), ordersState.range); break;

    case 'toggle-task': toggleDailyTask(el.dataset.id); break;
    case 'cup-edit-opening': startEditOpening(); break;
    case 'cup-cancel-edit-opening': cancelEditOpening(); break;
    case 'cup-manager-edit': openCupEditModal(el.dataset.date); break;
    case 'checklist-manage': openChecklistManageModal(); break;
    case 'checklist-edit': openChecklistItemModal(el.dataset.id); break;
    case 'checklist-delete': deleteChecklistItem(el.dataset.id); break;
    case 'checklist-move': moveChecklistItem(el.dataset.id, Number(el.dataset.dir) || 0); break;
    case 'export-cup-history': exportCupHistoryCSV(); break;
    case 'daily-history-toggle':
      dailyState.showAllHistory = !dailyState.showAllHistory;
      renderDailyPage();
      break;

    case 'attendance-clock-in': clockInNow(); break;
    case 'attendance-clock-out': clockOutNow(); break;
    case 'attendance-review': openAttendanceReviewModal(el.dataset.date, el.dataset.id); break;
    case 'attendance-note-add': addAttendanceNoteFromModal(); break;
    case 'attendance-note-delete': deleteAttendanceNote(el.dataset.date, el.dataset.id, el.dataset.note); break;
    case 'attendance-date-today':
      attendanceState.date = todayKey();
      renderAttendancePage();
      break;
    case 'attendance-history-toggle':
      attendanceState.showAllHistory = !attendanceState.showAllHistory;
      renderAttendancePage();
      break;
    case 'export-attendance': exportAttendanceCSV(); break;

    case 'product-add': openProductModal(); break;
    case 'product-edit': openProductModal(el.dataset.id); break;
    case 'product-delete': requestDeleteProduct(el.dataset.id); break;
    case 'product-photo-pick': {
      const input = $('#productPhotoInput');
      if (input) input.click();
      break;
    }
    case 'product-photo-remove': clearProductPhotoDraft(); break;
    case 'staff-photo-pick': {
      const input = $('#staffPhotoInput');
      if (input) input.click();
      break;
    }
    case 'staff-photo-remove': clearStaffPhotoDraft(); break;
    case 'categories-manage': openCategoriesModal(); break;
    case 'category-add': addCategory(); break;
    case 'category-delete': deleteCategory(el.dataset.id); break;
    case 'pick-emoji': {
      const input = $('#productEmoji');
      if (input) input.value = el.dataset.emoji || '🛍️';
      const preview = $('#productEmojiPreview');
      if (preview) preview.textContent = el.dataset.emoji || '🛍️';
      syncProductPhotoPreview();
      break;
    }
    case 'pick-color': {
      const hidden = $('#productColor');
      if (hidden) hidden.value = el.dataset.color;
      $$('.color-btn').forEach((b) => b.classList.toggle('active', b === el));
      const preview = $('#productEmojiPreview');
      if (preview) preview.style.background = hexToRgba(el.dataset.color, 0.14);
      syncProductPhotoPreview();
      break;
    }
    case 'pick-staff-color': {
      const hidden = $('#staffColor');
      if (hidden) hidden.value = el.dataset.color;
      $$('.color-btn').forEach((b) => b.classList.toggle('active', b === el));
      syncStaffPhotoPreview();
      break;
    }
    case 'clear-products-filter':
      productsState = { search: '', category: 'all' };
      renderProductsPage();
      break;

    case 'staff-add': openStaffModal(); break;
    case 'staff-edit': openStaffModal(el.dataset.id); break;

    case 'expense-add': openExpenseModal(); break;
    case 'expense-receipt-pick': {
      const input = $('#expenseReceiptInput');
      if (input) input.click();
      break;
    }
    case 'expense-receipt-remove': clearReceiptPhotoDraft(); break;
    case 'expense-view-receipt': openReceiptViewer(el.dataset.id); break;
    case 'expense-delete': deleteExpense(el.dataset.id); break;
    case 'shop-logo-pick': {
      const input = $('#shopLogoInput');
      if (input) input.click();
      break;
    }
    case 'shop-logo-remove': clearShopLogoDraft(); break;
    case 'app-logo-pick': {
      const input = $('#appLogoInput');
      if (input) input.click();
      break;
    }
    case 'app-logo-remove': clearAppLogoDraft(); break;

    case 'report-range':
      reportRange = el.dataset.range || 'today';
      clampReportRange();
      renderReportsPage();
      break;
    case 'report-export': {
      const start = rangeStart(reportRange);
      const orders = state.orders.filter((o) => new Date(o.createdAt) >= start)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      exportOrdersCSV(orders, reportRange);
      break;
    }

    case 'export-backup': exportBackup(); break;
    case 'import-backup': $('#importFile').click(); break;
    case 'clear-sales':
      if (!isHeadManager()) { toast('Head manager access required.', 'error'); break; }
      confirmDialog({
        title: 'Clear all sales history?',
        message: 'This permanently deletes <b>' + state.orders.length + ' order' + (state.orders.length === 1 ? '' : 's') + '</b> and resets receipt numbers to #1001. Products, staff, settings, cup counts, checklists, attendance and manager notes are kept. Export a backup first if you want to keep a copy.' + (cloudSession ? ' Clearing sales updates the shared store, so every phone sees the change.' : ''),
        confirmText: 'Clear sales history',
        onConfirm: () => performClearSales()
      });
      break;
    case 'clear-attendance':
      if (!isHeadManager()) { toast('Head manager access required.', 'error'); break; }
      confirmDialog({
        title: 'Clear attendance history?',
        message: 'This permanently deletes <b>' + allAttendanceEntries().length + ' attendance entr' + (allAttendanceEntries().length === 1 ? 'y' : 'ies') + '</b>, including clock-in/out times, ratings, confirmations and every manager note attached to them. Staff accounts, sales, cup counts and checklists stay. Export a backup first if you want to keep a copy.',
        confirmText: 'Clear attendance',
        onConfirm: () => performClearData('attendance')
      });
      break;
    case 'clear-cup-counts':
      if (!isHeadManager()) { toast('Head manager access required.', 'error'); break; }
      confirmDialog({
        title: 'Clear cup count history?',
        message: 'This permanently deletes every recorded cup count (' + dailyHistoryDays().length + ' day' + (dailyHistoryDays().length === 1 ? '' : 's') + '), including today\'s opening and closing counts. Checklist ticks, attendance, sales and products stay. Export a backup first if you want to keep a copy.',
        confirmText: 'Clear cup counts',
        onConfirm: () => performClearData('cups')
      });
      break;
    case 'factory-reset':
      confirmDialog({
        title: 'Reset this phone?',
        message: cloudSession
          ? 'This wipes this phone\'s local copy of the store and re-downloads the latest data from the shared store. Nothing in the shared store is deleted.'
          : 'This wipes everything on this phone, including products, staff, settings and sales. It will start fresh.',
        confirmText: 'Reset this phone',
        onConfirm: () => performFactoryReset()
      });
      break;
    default: break;
  }
}

function handleDocumentSubmit(e) {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;
  const type = form.dataset.form;
  if (!type) return;
  e.preventDefault();
  if (type === 'product') saveProduct(form);
  else if (type === 'staff') saveStaff(form);
  else if (type === 'settings') saveSettings(form);
  else if (type === 'order-note') saveOrderNote(form);
  else if (type === 'manager-auth') submitManagerAuth(form);
  else if (type === 'cup-opening') saveCupOpening(form);
  else if (type === 'cup-closing') saveCupClosing(form);
  else if (type === 'cup-edit') saveCupEdit(form);
  else if (type === 'checklist-add') saveChecklistAdd(form);
  else if (type === 'checklist-item') saveChecklistItem(form);
  else if (type === 'attendance-review') saveAttendanceReview(form);
  else if (type === 'hold-order') saveHeldOrder(form);
  else if (type === 'order-edit') saveOrderEdit(form);
  else if (type === 'expense') saveExpense(form);
  else if (type === 'salary') saveSalary(form);
}

function handleDocumentInput(e) {
  const target = e.target;
  if (target.id === 'ordersSearchInput') {
    ordersState.search = target.value;
    renderOrdersBody();
  } else if (target.id === 'productAdminSearch') {
    productsState.search = target.value;
    renderProductsBody();
  } else if (target.id === 'discountValue') {
    updateDiscountPreview();
  } else if (['cupOpeningSmall', 'cupOpeningLarge', 'cupOpeningHot'].includes(target.id)) {
    dailyState.drafts[target.id.replace('cupOpening', 'opening')] = target.value;
    updateCupLivePreview();
  } else if (['cupClosingSmall', 'cupClosingLarge', 'cupClosingHot'].includes(target.id)) {
    dailyState.drafts[target.id.replace('cupClosing', 'closing')] = target.value;
    updateCupLivePreview();
  } else if (['cupEditOpeningSmall', 'cupEditOpeningLarge', 'cupEditOpeningHot', 'cupEditClosingSmall', 'cupEditClosingLarge', 'cupEditClosingHot'].includes(target.id)) {
    updateCupLivePreview();
  } else if (['salaryDaily', 'salaryDayOffRate', 'salaryDaysOff', 'salaryOtRate', 'salaryOtDays', 'salaryAttRate', 'salaryAttDays'].includes(target.id)) {
    updateSalaryPreview();
  } else if (target.id === 'attReviewClockIn' || target.id === 'attReviewClockOut') {
    updateAttendanceSuggestionFromDom();
  } else if (target.id === 'attReviewNoteText') {
    const noteError = $('#attNoteError');
    if (noteError) noteError.textContent = '';
  }
}

function handleDocumentChange(e) {
  const target = e.target;
  if (target.id === 'productPhotoInput') {
    const file = target.files && target.files[0];
    if (file) handleProductPhotoFile(file);
  } else if (target.id === 'staffPhotoInput') {
    const file = target.files && target.files[0];
    if (file) handleStaffPhotoFile(file);
  } else if (target.id === 'expenseReceiptInput') {
    const file = target.files && target.files[0];
    if (file) handleReceiptPhotoFile(file);
  } else if (target.id === 'shopLogoInput') {
    const file = target.files && target.files[0];
    if (file) handleShopLogoFile(file);
  } else if (target.id === 'appLogoInput') {
    const file = target.files && target.files[0];
    if (file) handleAppLogoFile(file);
  } else if (target.id === 'productCategoryFilter') {
    productsState.category = target.value;
    renderProductsBody();
  } else if (target.id === 'attReviewClockIn' || target.id === 'attReviewClockOut') {
    updateAttendanceSuggestionFromDom();
  } else if (target.id === 'ordersPaymentFilter') {
    ordersState.payment = ['cash', 'aba', 'card'].includes(target.value) ? target.value : 'all';
    renderOrdersPage();
  } else if (target.classList && target.classList.contains('order-select')) {
    if (target.checked) ordersSelection.add(target.dataset.id);
    else ordersSelection.delete(target.dataset.id);
    renderOrdersPage();
  } else if (target.id === 'setReceiptLayout' || target.id === 'setReceiptShowLogo') {
    updateReceiptPreview();
  } else if (target.name === 'theme') {
    state.settings.theme = target.value === 'dark' ? 'dark' : 'light';
    applyTheme(state.settings.theme);
    persistState();
  } else if (target.id === 'attendanceDate') {
    const value = String(target.value || '');
    attendanceState.date = /^\d{4}-\d{2}-\d{2}$/.test(value) && value <= todayKey() ? value : todayKey();
    attendanceState.showAllHistory = false;
    if (currentView === 'attendance') renderAttendancePage();
  }
}

/* ============================================================
   BOOT
   ============================================================ */
async function init() {
  await storage.ready();
  const hadLocalRaw = Boolean(storage.get(STORAGE_KEY));
  state = loadState();
  cloudHadLocalData = hadLocalRaw;
  cloudSession = loadCloudSession();
  loadSyncState();
  applyTheme(state.settings.theme);
  applyBranding();
  bindEvents();
  tickClock();
  setInterval(tickClock, 15000);
  if (lastDataWarning) {
    setTimeout(() => toast('Saved data could not be read — demo data restored.', 'error'), 500);
  }
  if (!storage.available) {
    setTimeout(() => toast('Browser storage is blocked. Sales will not persist on this device.', 'error'), 1100);
  }

  if (CLOUD_ENABLED && cloudSession) {
    pullStoreOnBoot();
  } else if (CLOUD_ENABLED && !cloudHadLocalData) {
    showCloudScreen();
  } else {
    updateSyncUi('local');
    renderLogin();
  }
}

init().catch((err) => { console.error('MN POS: failed to start', err); });
