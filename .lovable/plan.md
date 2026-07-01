## Scope

Two big themes bundled into one request:

**A. Mobile responsiveness + Bank admin CRUD + logo everywhere**
**B. Admin panel draft/save system + global theme application**

Both must preserve payment logic, schema, auth, realtime, and receipt generation.

---

## Part A — Responsiveness & Bank Admin

### 1. Payment Success page — fit-in-viewport
File: `src/routes/pay.success.$txnId.tsx`
- Convert outer wrapper to `min-h-[100dvh] flex flex-col` with `pb-[env(safe-area-inset-bottom)]`
- Middle content becomes `flex-1 overflow-y-auto` with compact spacing on `max-h-[820px]` / `max-h-[740px]`
- Share/Done row becomes `sticky bottom-0` (or fixed) with safe-area padding, always visible
- Add responsive tokens: reduce ad card padding, RuPay strip height, gap sizes with `max-[380px]:` and `max-h-[740px]:` variants via arbitrary `@media` in `src/styles.css` utility classes (`.success-compact`)

### 2. Admin Panel responsiveness
Files: `src/routes/admin.dashboard.tsx`, `src/components/admin/*`
- Tabs bar: `overflow-x-auto no-scrollbar flex-nowrap` on mobile
- Grid `sm:grid-cols-2` becomes `grid-cols-1` on mobile (already partially so — audit each manager)
- Buttons wrap; search input `w-full`
- Add horizontal padding scale-down

### 3. Bank Database — Add / Edit / Delete / Activate
File: `src/components/admin/BankManager.tsx`
- Add "+ Add Bank" button opening a modal (`Dialog` from shadcn)
- Modal fields: bank_name, short_name, bank_type (select 7 options), logo upload (existing `image-compress`), is_active toggle
- Edit dialog reusing same form
- Delete confirmation
- Search filters name/short_name/type
- Requires DB columns: `short_name`, `bank_type`, `is_active` on `banks` table → **migration**
- Server functions: `adminUpsertBank`, `adminDeleteBank` in `src/lib/admin.functions.ts`

### 4. Logo & new bank everywhere
- Ensure `useBanks()` filters to `is_active !== false` (default true if column null)
- BankLogo already used — audit `pay-anyone`, `beneficiaries`, `to-bank.index`, etc.

---

## Part B — Draft/Save + Global Theme

### 5. Draft mode for AppearanceManager
File: `src/components/admin/AppearanceManager.tsx` (and other setting managers)
- Introduce local `draft` state seeded from `useAppSettings()`
- All edits mutate draft only; no `optimistic` apply, no per-field server call
- Sticky footer bar: "Unsaved Changes · Discard · Save Changes" with count
- On Save → single batch call to server (`adminSaveAllSettings({ core, extras })`) → toast "✓ Settings Saved Successfully" → 2s → `navigate('/')`
- Unsaved-changes guard using `useBlocker` from TanStack Router
- Add `adminSaveAllSettings` server fn combining `adminUpdateSettings` + `adminPatchExtras` in one transaction

### 6. Global theme application
File: `src/lib/app-settings.ts`, `src/styles.css`, `src/routes/__root.tsx`
- `applyTheme` already writes CSS vars; verify it toggles `.dark` on `document.documentElement`
- Update `src/styles.css` `.dark` tokens for background, card, foreground, muted, border so every semantic-token component (which is all of them) inverts
- Audit hard-coded `bg-white`, `text-black`, `bg-[#...]` in success screen, receipt UI, pay-anyone — replace with `bg-card`, `text-foreground`
- Accent, font, uiPreset already applied via `applyTheme`; verify propagation via CSS vars used across all screens (not just admin)

### 7. Realtime propagation
- `app_settings` realtime subscription already exists in `upi-store.ts` — after Save the settings row updates and every open tab re-applies via `applyTheme`. Verify.

---

## Technical notes

- **Migration:** add `short_name text`, `bank_type text`, `is_active boolean default true` to `public.banks`. No data destruction.
- **Draft state pattern:** lift settings context wrapper for admin routes only — outside admin, `useAppSettings()` still reads live saved values.
- **Save button UX:** sticky bottom bar with safe-area padding, mirrors mobile responsive rules.
- **No schema changes** to accounts/beneficiaries/transactions.
- **No changes** to `process_payment` RPC, `receipt-image.ts`, `pay.pin.tsx` payment logic.

---

## Deliverables (files touched)

- `supabase/migrations/*` — banks columns
- `src/lib/admin.functions.ts` — bank CRUD + batch save
- `src/components/admin/BankManager.tsx` — Add/Edit/Delete UI
- `src/components/admin/AppearanceManager.tsx` — draft mode
- `src/routes/admin.dashboard.tsx` — sticky save bar, unsaved guard, post-save redirect
- `src/routes/pay.success.$txnId.tsx` — fit-in-viewport responsive layout
- `src/styles.css` — dark tokens audit, `.success-compact` helpers, safe-area utils
- `src/lib/app-settings.ts` — ensure `.dark` class toggle + font/preset applied globally
- Audits across `pay-anyone.tsx`, `beneficiaries.index.tsx`, `history.index.tsx` for hard-coded colors

I'll implement in this order: migration → bank CRUD server + UI → responsive pay-success → draft/save system → global dark tokens audit → smoke test.
