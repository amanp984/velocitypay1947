# Secure Hidden Admin Panel

A hidden, password-protected admin area to manage banks, accounts, beneficiaries, transactions, balances, UTRs, theme, and receipt settings — all writing to the backend and reflecting live in the user app via Realtime. No existing user screen, navigation, or payment logic changes.

## How access works

- A tiny, low-contrast "Admin" text link is added to the **bottom-right corner of the home screen only**. It does not alter layout or existing controls.
- Clicking it routes to `/admin` → an Admin Login screen.
- Password is **never** in client code. A server function compares the typed password (timing-safe) against an `ADMIN_PASSWORD` secret and, on success, sets an **encrypted session cookie** (`SESSION_SECRET`). Every admin route + every admin write server function re-checks that session server-side. Regular users hitting `/admin/*` without the session are bounced to the login screen.

```text
Home (tiny "Admin" link) → /admin (login) → verify password on server
   → encrypted session cookie set → /admin/dashboard (9 sections)
```

## The data model reality (important)

Your app uses anonymous per-device auth: accounts/beneficiaries/transactions are owned by the device's anon user and protected by RLS (`owner_id = auth.uid()`). The Admin Panel runs **in the same browser session**, so it shares that anon identity and edits the very same rows the user app shows — RLS passes and no data leaks between devices. The `banks` table is global and currently write-locked; logo/bank edits go through an admin-only server function using elevated access after the password check.

## Realtime

- Enable Realtime on `banks`, `accounts`, `beneficiaries`, `transactions`.
- The store (`src/lib/upi-store.ts`) gains channel subscriptions (filtered by `owner_id` for the user tables, global for `banks`) that update the in-memory cache and re-emit — so admin edits appear instantly in Pay Anyone, To Bank, Manage Accounts, History, Receipt, Bank Picker, etc., with no publish.

## Sections to build

1. **Bank Logo Manager / Bank Database** — list all 71+ banks (search, activate/deactivate), upload/replace logo to a new `bank-logos` storage bucket, preview, save → updates `banks.logo_url`, live everywhere.
2. **Account Manager** — edit bank, holder, account number, IFSC, balance, type, active, primary.
3. **Beneficiary Manager** — add/edit/delete; bank and UPI beneficiary types.
4. **Transaction Manager** — edit amount, credit/debit, date/time, UTR, banks, accounts, status, remarks.
5. **UTR Generator** — auto 12-digit unique UTR + manual edit, uniqueness checked against existing transactions.
6. **Theme Manager** — light/dark + accent presets (Blue/Green/Purple/Orange/Red); applied instantly via CSS variables, persisted.
7. **Balance Manager** — increase / decrease / set exact balance per account.
8. **Receipt Settings** — Powered-By text, footer, bank name, receipt theme, success message; stored and consumed by the receipt/success screens.

## Backend changes

- Migration: enable Realtime on the four tables; create `app_settings` table (theme + receipt settings, single global row) with appropriate grants/policies; create `bank-logos` public storage bucket.
- New secrets: `ADMIN_PASSWORD` (you provide), `SESSION_SECRET` (auto-generated).
- Server functions (`*.functions.ts`): `adminLogin`, `adminLogout`, `adminCheck`, and admin-gated writes for bank logo/bank fields (elevated access). Account/beneficiary/transaction edits reuse the existing RLS-scoped client paths plus new admin edit helpers in the store.

## Technical notes

- New routes under `src/routes/admin.*` (login + dashboard with section tabs). No edits to existing routes except adding the single corner link in `src/routes/index.tsx`.
- Theme + receipt settings read at app root so they apply globally without touching individual screens' logic.
- Existing payment RPC, balance deduction, history, UTR generation, beneficiary flow remain untouched.

## What I need from you

- The **admin password** value (I'll request it securely via the secret form — never pasted in chat/code).

Once you approve, I'll request the password secret, run the migration, then build the routes, store realtime wiring, and admin sections.