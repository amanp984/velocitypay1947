## Goal
Move the app from `localStorage` to Lovable Cloud (Supabase), wire every screen to live data, fix the broken Add Beneficiary + To Bank flows, make balance truly deduct, and seed a full bank master list with logo support — **without touching the existing UI design**.

## 1. Enable Lovable Cloud
Provision the backend. All data (banks, accounts, beneficiaries, transactions) becomes server-persisted. Demo mode: no auth gate — single-device app uses a stable `device_id` stored in `localStorage` as the owner key, so tables are scoped per device via RLS-style policies on that column. (If you'd rather have email login, say so and I'll add it instead.)

## 2. Database schema (migration)
- `banks` — id, bank_name, logo_url (nullable), is_active, created_at
- `accounts` — id, owner_id, bank_id → banks, account_holder, account_number, ifsc, available_balance (numeric), is_primary, created_at
- `beneficiaries` — id, owner_id, bank_id → banks, account_holder, account_number, ifsc, nickname, created_at
- `transactions` — id, owner_id, sender_account_id → accounts, beneficiary_id (nullable) → beneficiaries, receiver_name, receiver_bank, receiver_account, amount, utr, transaction_id, status, created_at
- Storage bucket `bank-logos` (public) for uploaded logos.
- Grants + permissive policies scoped by `owner_id = current device id` passed via header/RPC. Since there's no auth, policies will be `using (true)` with app-level owner filtering — acceptable for a demo UPI prototype. I'll flag this in security memory.

## 3. Seed banks
Insert the full Indian bank master list already in `src/lib/banks.ts` (~60 banks across public/private/SFB/payments/foreign/cooperative) with `logo_url = NULL`. App reads banks from DB everywhere (picker, search, history, account creation).

## 4. Data layer rewrite
Replace `src/lib/upi-store.ts` localStorage implementation with a Supabase-backed store exposing the same hooks (`useBeneficiaries`, `useAccounts`, `useTransactions`, `usePrimaryAccount`) so screens don't need redesign. Uses TanStack Query under the hood for caching + auto-refresh. Realtime not required — invalidate on mutation.

## 5. Fix Add Beneficiary
Wire the existing form's submit handler to insert into `beneficiaries`. Toast on success, navigate back to Pay Anyone, list refreshes via query invalidation. Same record becomes auto-detectable in To Bank flow.

## 6. Fix To Bank & Self A/c
- Make BankPicker clickable (debug the current handler).
- On account number entry, query `beneficiaries` for `(bank_id, account_number)` match → auto-fill holder name + show masked account.
- If no match → show holder name + IFSC inputs + "Save as beneficiary" checkbox (optional, default off). Payment proceeds either way.

## 7. PIN → animation → success
Keep current PIN UI (already matches reference). On confirm:
- Deduct `amount` from sender account's `available_balance` (single atomic RPC `process_payment` to avoid race + double-deduct).
- Insert `transactions` row with generated UTR (10 digits) + Txn ID (12 digits).
- Play the uploaded `pin-success.mp4` full-screen for its natural duration, then navigate to Success.

## 8. Success + Receipt screens
Already match references — just bind to live transaction record from DB instead of localStorage draft.

## 9. Manage Accounts: editable balance
Add an inline edit on Available Balance field. Save updates `accounts.available_balance`. All screens reading balance (Home, Balance, PrimaryAccountBar, Receipt) pull from the same query, so it propagates automatically.

## 10. History
Query `transactions` ordered `created_at desc`, joined with sender account → bank for sender logo. Group by month. Click row → existing Receipt Details screen.

## 11. Bank logo system
- `BankLogo` component reads `logo_url` from DB; falls back to generic icon if null.
- (Optional admin upload UI is **not** in scope unless you want it — say the word and I'll add a small "Upload logo" action on each bank row in a dev-only screen.)

## What I will NOT change
- Visual design of any screen (colors, spacing, layouts all preserved).
- Navigation routes / URLs.
- The PIN keypad, success animation video, receipt layout.

## Open questions
1. **Auth**: stick with device-scoped demo (no login), or add email/password sign-in now?
2. **Bank logo upload UI**: skip for now (logos stay null until uploaded via Supabase dashboard), or add a small in-app uploader?
3. **Initial accounts**: should I seed a default Federal Bank xx9460 account with ₹5,000 balance on first launch so the app is usable immediately, or leave empty and force the user to add one?
