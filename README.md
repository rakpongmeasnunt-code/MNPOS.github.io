# MN POS

A modern, offline-first point of sale for your staff. It runs entirely in the browser — no installation or build step required — and can sync all your phones to one shared store so everyone sees the same products, sales and attendance.

## Open the app

Double-click one of these files in this folder:

- **`Open POS.bat`** — opens MN POS in your default browser.
- **`Open POS (App Mode).bat`** — opens a clean app window in Microsoft Edge, without browser tabs or the address bar. If Edge is not installed, it falls back to your default browser.

You can also open `index.html` directly.

Your store data is saved in the browser on this computer. Use the same browser and the same Windows user each day. For the best experience, add the app to your taskbar or desktop shortcut after opening it.

**On iPhone and iPad:** open the site in Safari and use **Share → Add to Home Screen** to get a full-screen app icon. The layout adapts to the iPhone and iPad screens with finger-sized buttons, safe-area spacing for the notch and home bar, and a bottom tab bar on phones. The **☰ menu** at the top-left opens a desktop-style side menu with every page, your account and sign out.

## Demo sign-in

| Role | PIN |
| --- | --- |
| Head Manager — Maya Chen | `3333` |
| Manager — Alex Morgan | `1234` |
| Cashier — Sam Rivera | `1111` |
| Cashier — Jordan Lee | `2222` |

Change PINs and add real staff in **Staff** (head manager / manager only). The demo PINs are shown on the sign-in screen until you turn that hint off in **Settings → Demo access**.

## What staff can do

### Point of Sale
- Tap a product to add it to the order, tap again for another quantity.
- Products sold in **Small & Large** sizes ask for the size first, then use that size's price. Stock is shared across both sizes.
- Search by name, category or SKU/barcode, then press **Enter** to add the first match.
- Choose a category chip to filter the grid. Sold-out products are disabled automatically.
- Add a percentage or fixed-amount discount.
- Add an **order note** for special requests, pickup details or anything the kitchen or cashier should see. Notes print on the receipt and appear in sales history.
- Take **cash**, **card** or **ABA** payment. Cash shows quick-tender buttons, a keypad and exact change; card and ABA are confirmed once the payment is approved.
- Print or reprint a receipt after checkout.
- Every time today's sales pass a new $50 milestone, a motivational popup celebrates the target and encourages the team to keep going.
- The current order, including its note, survives a page refresh. Signing out clears it.

### Orders
- Search by order number, staff member, payment method, note or product.
- Filter by date range: cashiers see **Today** and **Yesterday**, managers see **Today** and **7 days**, and the head manager sees **Today, Yesterday, 7 days, 30 days and All**.
- View and reprint any receipt, including its order note.
- Refund an order (stock is restored automatically). Cashiers need a manager PIN for refunds.
- Export the filtered list to CSV for spreadsheets, with payment method and note columns.

### Daily operations (everyone on shift)
- **Cup counts:** at opening, record how many **small**, **large** and **hot** cups are on hand.
- At closing, record the remaining small, large and hot cups. MN POS calculates **Cups Used = total opening − total closing (per cup type)**, shows who opened and closed the shop and when, and locks the day's counts once closing is saved.
- Before closing, staff can correct a mistyped opening count; every change is time-stamped in the day's activity log. After closing, only a manager can edit the counts, and each correction is recorded.
- **Cup count history** lists every recorded day with opening and closing small/large counts, cups used and who recorded it, plus last-7-days usage and daily average. Managers can export the history to CSV.
- **Daily checklist:** tasks are grouped into **Opening**, **Shift Handover** and **Closing**. Staff tick tasks off as they finish them, and every tick shows who did it and when. Ticks reset automatically each morning.
- Staff cannot add, edit, reorder or delete checklist tasks — only managers can.
- **Expenses:** anyone on shift can record what they bought (ice, milk, restock, etc.) with the **amount**, a **note**, whether it was paid by **Cash or ABA**, and an optional **receipt photo** (JPG, PNG, WebP or GIF). Entries are time-stamped with who recorded them, and managers can delete mistakes. Only the **head manager** can see the daily and period **total** spend (with a Cash / ABA breakdown); everyone else sees the entries without the running totals.

### Attendance (everyone signs in; head manager / manager reviews)
- Every staff member gets a **My shift** card. Clock in at the start of a shift and clock out at the end; MN POS records the exact times, hours worked and today's checklist progress.
- If you clock in late (past your shift start plus the grace period) MN POS shows a friendly warning that encourages you to arrive a few minutes early next time. Clocking out early also shows a warning so you can let a manager know first.
- Cashiers have optional scheduled shift hours (**Staff → Edit → Shift start / end**). MN POS uses them to suggest a rating: **On time**, **Late**, **Left early**, **Late & left early** or **Absent**, with a 5-minute grace period.
- Head managers and managers open **Attendance** to pick any date, review each cashier's clock-in/out and checklist completion, adjust the times if needed, and:
  - confirm whether the cashier attended their work hours;
  - confirm whether the daily checklist was completed;
  - set or override the timeliness rating;
  - add **praise** or **complaint** notes explaining what the cashier did right or wrong.
- Each review stores who confirmed it and when. Notes can be deleted by a manager before or after saving.
- **Time edits are audited:** when a manager or head manager changes a cashier's clock-in or clock-out time, the edit is recorded with the old → new time, who changed it and when. The head manager (and the cashier) can see this edit history in the review modal and the attendance history, so any time adjustments stay transparent.
- Cashiers see their own ratings, confirmations, shift history and every note written about them on the Attendance page — notes are never shown to other cashiers.
- Attendance history lists every recorded shift newest first; managers can export the full attendance and notes history to CSV.
- Clearing sales history keeps attendance; restoring a backup or resetting to the demo store replaces it along with everything else.

### Products (manager / head manager)
- Add, edit and delete products, prices, SKUs, icons and tile colors.
- Upload a **product photo** (JPG, PNG, WebP or GIF) instead of an icon. Photos are cropped square and compressed on this device before they are saved, so the register stays fast and offline. Use **Change photo** to replace it or **Remove photo** to go back to the emoji icon and tile color.
- Product photos appear at the register, in the size picker, in the current order, in the product catalog, in the orders list and in reports. Past orders keep working even if a product is deleted later.
- Optionally sell a product in **Small & Large** sizes with a separate price for each. The register shows the lower price as “from”, then asks staff to choose a size.
- Or set the product's **cup type**: **Only small**, **Only large** or **Hot cup**, each with its own price. These products are added in one tap (no size picker), and every sale is counted in the head manager's **Cup type sales** report.
- Track stock or mark a product as unlimited / made to order. Size products share one stock count across both sizes.
- Low-stock and sold-out badges appear at the register and in reports.
- Manage categories. A category can only be deleted once it has no products.
- Product photos count toward browser storage. If storage is full, remove an older photo or use a smaller image; MN POS will show an error instead of losing the change.

### Reports (manager)
- Net sales, paid orders, average order and items sold.
- Revenue chart for today, yesterday, the last 7 days or the last 30 days. Managers can view today, yesterday and 7 days; the head manager can also view 30 days.
- Cash, card and ABA payment mix.
- Top products and team leaderboard.
- Low-stock list with a shortcut to the product catalog.
- **Expenses** for the selected period, with the total spend. The total figure is shown only to the **head manager**; other managers see the entries with the total masked. Salary expenses are private to the head manager.
- **Cup counts** for the selected period: each day's opening/closing small, large and hot counts, cups used per day, plus total cups used, small/large/hot totals and the daily average.
- **Cup type sales** (visible only to the head manager): how many small, large and hot cups were sold in the selected period. Only-small / only-large / hot-cup products count as their cup, and Small &amp; Large products count by the size sold (Small → small cup, Large → large cup).
- **Head manager salary** (visible only to the head manager): enter the daily salary, pay per day off, days off, OT pay per day, OT days, attendance bonus per day and attendance days. Amounts accept up to 5 decimals (e.g. `5.11111`). MN POS calculates **salary = daily salary × 26 working days**, **day-off pay = pay per day off × days off**, **overtime pay = OT pay per day × OT days**, **attendance bonus = bonus per day × attendance days**, and the **total pay**. Days off can be negative to deduct from the salary (e.g. −4 = −4 × pay per day off). Saving also records the total pay as this month's salary expense (one entry per month, updated on each save), so monthly spending in Expenses includes salary. The values are saved and sync with the shared store.
- Export the selected period to CSV.

### Staff (manager)
- Add staff, change names, roles, scheduled shift hours and 4-digit PINs.
- Upload a **profile photo** for any staff member (JPG, PNG, WebP or GIF). It replaces their initials in the top bar, shift card, staff list, reports and attendance pages. Use **Change photo** to replace it or **Remove photo** to go back to colored initials.
- Roles: **Cashier** (POS, Orders, Daily, Attendance), **Manager** (full store access plus attendance review) and **Head Manager** (full store access plus attendance sign-off).
- Deactivate someone who leaves: they can no longer sign in, but their sales history, attendance and notes stay intact.
- At least one active head manager or manager account is always required.

### Daily checklist management (manager)
- Open **Daily → Manage checklist** to add tasks to Opening, Shift Handover or Closing, edit wording, reorder tasks within a phase, or delete tasks staff no longer need.
- Changes apply to every day going forward; past tick records are kept.
- Correct or reopen locked cup counts from the day's card or any row in cup history.

### Settings (manager)
- Store name, address, phone, currency symbol and tax rate.
- **Shop profile photo** (head manager only): upload a logo that replaces the letter on receipts. Use **Change logo** to replace it or **Remove logo** to go back to the letter.
- **POS app logo** (head manager only): upload your own logo to replace the MN mark in the sidebar, sign-in screen, side menu and the browser/app icon (including Add to Home Screen).
- **Dual currency (USD + Riel):** enter the **Riel exchange rate** (1 $ = ? ៛) and every dollar amount automatically shows its Riel equivalent alongside — in the register, cart, totals, receipts and reports. Leave the rate blank for a single currency.
- Receipt footer and demo PIN hints.
- Light or dark theme.
- Export a full JSON backup, restore a backup, or reset this phone. Clearing sales history, attendance history or cup-count history is reserved for the head manager.
- Connect or disconnect this phone from the shared store, and see its sync status.

## Roles at a glance

| | Cashier | Manager | Head Manager |
| --- | --- | --- | --- |
| Point of Sale | Yes | Yes | Yes |
| Orders, receipts, CSV export | Yes | Yes | Yes |
| Daily checklist — tick tasks | Yes | Yes | Yes |
| Cup counts - opening &amp; closing (small + large) | Yes | Yes | Yes |
| Attendance — clock in / out, own history and notes | Yes | Yes | Yes |
| Review cashier attendance, confirm hours & checklist, rate, add notes | — | Yes | Yes |
| Manage checklist tasks, edit locked cup counts, export cup history & attendance | — | Yes | Yes |
| Refunds | With manager PIN | Yes | Yes |
| Products & categories | — | Yes | Yes |
| Reports | — | Yes | Yes |
| Staff | — | Yes | Yes |
| Settings, backups, reset | - | Yes | Yes |
| Clear sales, attendance or cup-count history | - | - | Yes |
| Head manager salary calculator | - | - | Yes |

## Data and backups

The store is saved in the browser's `localStorage` under `novapos.v1`; the current cart uses `sessionStorage`. When the shared store is connected, that same data is also kept in the cloud and every phone stays in sync.

- **Back up regularly:** Settings → Data & backup → **Export**. This downloads a JSON file with products (including product photos), staff, orders, settings, the daily checklist, cup-count history, attendance records and manager notes.
- **Clear sales history** deletes orders and resets receipt numbers, but keeps products, staff, settings, the checklist, cup counts, attendance and notes. On a connected phone it updates the shared store, so it needs an internet connection.
- **Restore a backup** replaces everything with the JSON file. On a connected phone it also updates the shared store (internet required). **Reset this phone** wipes this phone's local copy — on a connected phone it then re-downloads the latest data from the shared store.
- The **head manager** can also **clear attendance history** (including its manager notes) or **clear cup count history** from Settings → Data & backup, without touching sales, products or staff.
- **Move to another PC:** export on the old machine, copy the JSON file, open MN POS on the new machine and use **Restore backup**.
- The app works offline, but the browser must allow local storage. If storage is blocked, a warning appears and changes will not survive a refresh.
- Card and ABA payments are recorded for reporting; MN POS does not process real card or ABA transactions. Use your existing card terminal and ABA app alongside it, then confirm the payment in MN POS once it is received.

## Shared store — sync all your phones

MN POS can keep every phone on the same data using a free Supabase project as the shared database. The cloud copy is authoritative: receipt numbers are assigned by the server and stock changes are applied one at a time, so two phones ringing up the same product can never overwrite each other. Each phone keeps its own local copy and an outbox, so sales continue offline and sync later.

### One-time setup (manager)

0. Put your Supabase project URL and publishable key in `config.js` (see the placeholders there). Without them the app simply runs on one phone.
1. Create a free project at [supabase.com](https://supabase.com), open **SQL Editor**, and run the whole contents of `supabase-setup.sql`.
2. In **Authentication → Users**, add one shared store user (for example `store@yourcafe.com`). Enable **Auto Confirm** so no email verification is needed.
3. In **Authentication → Providers → Email**, turn **off** "Allow new users to sign up" so only the account you created can sign in.
4. Open MN POS on the phone that already has your real data, go to **Settings → Connect shared store**, and sign in with the store account. Because that phone already has data, MN POS offers to **Create the shared store** and uploads it once.
5. On each of the other phones, open MN POS and sign in with the same store account. They download the shared store automatically. Staff then sign in with their own PIN as usual.

### How it works

- **Cloud is authoritative.** When a sale is made online, the server assigns the receipt number and adjusts stock transactionally. When offline, the sale is saved on the phone with a temporary number and reconciled once it reconnects.
- **Small, safe updates.** Normal edits (products, prices, photos, attendance, notes) are sent as field-level changes, so phones editing different things never overwrite each other.
- **Sync status.** The chip in the top bar shows **Synced**, **Syncing**, **Offline** or a pending count. Tap it to sync now.
- **First phone wins the empty store.** A phone with no saved data can never create the shared store, so demo data is never accidentally uploaded. Only a phone that already has your data creates the initial store.
- The Supabase **publishable (anon) key is safe to include** in the app; it is used with row-level security and server functions that check store membership. Never put the `service_role` key or the database password in the app.

### Never share these

- The Supabase **`service_role` key** and the **database password** must stay private and never appear in the app files. The app only uses the publishable anon key.

## Printing receipts

After a sale, choose **Print receipt**. The browser print dialog opens with a receipt-sized layout. Select your receipt printer (or "Save as PDF") and print. You can reprint any receipt from **Orders** by opening it.

For a smoother setup, set your receipt printer as the default printer and enable "background printing" in the browser's print settings if available.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `F2` | Focus product search |
| `Enter` in search | Add the first matching product |
| `Ctrl + Enter` | Charge the current order |
| `0–9`, `.`, `Backspace` | Enter cash received during payment |
| `Esc` | Close a dialog or the mobile cart |

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App layout and markup |
| `styles.css` | Themes, responsive layout and print styles |
| `app.js` | Application logic, local data and cloud sync |
| `config.js` | Supabase project URL and publishable key (edit per store) |
| `supabase-setup.sql` | Database schema and functions to run once in Supabase |
| `Open POS.bat` | Launch in the default browser |
| `Open POS (App Mode).bat` | Launch in a dedicated Edge app window |

## Quick troubleshooting

- **Nothing happens when I double-click the launcher:** right-click `index.html` → Open with → your browser.
- **My data disappeared:** check that you are using the same browser and Windows user, and that you did not clear browsing data. Restore your latest backup from Settings.
- **The app opens but says storage is blocked:** allow local storage / cookies for local files in your browser settings, or use Edge/Chrome.
- **PIN lost:** a head manager or manager can set a new PIN in Staff. If the only manager PIN is lost, restore a backup or reset this phone (which erases this phone's copy).
- **Need to start over:** Settings → Reset this phone wipes this phone's local copy. On a connected phone it then re-downloads the shared store; otherwise the phone starts fresh.
