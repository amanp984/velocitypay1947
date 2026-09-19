# Manage Accounts redesign

## What will change

### User-facing account list
- Restyle the existing **My Accounts** page to match the uploaded mobile reference: compact header, clear introduction, and clean tappable account cards.
- Each active account card will show its existing uploaded bank logo, bank name, masked account number, holder name, account type, balance, and Primary badge where applicable.
- Keep the page read-only. Remove primary-selection actions from the user view; account status remains controlled by the administrator.
- Hide inactive accounts from the customer list and provide a clear empty state if none are active.

### Account details
- Add a dedicated `/manage-accounts/:accountId` view opened by tapping a card.
- Show the selected account’s logo, bank name, holder, account type, full and masked account numbers, IFSC, primary/secondary status, active status, and existing balance.
- Use only the existing account and bank records—no sample values or new imagery.
- Include a reliable Back action and a not-found state for missing or inactive accounts.

### Admin account workflow
- Convert **Admin Panel → Accounts** to draft editing: bank, holder, account number, IFSC, balance, account type, primary/secondary status, and active/inactive status remain local until **Save Changes**.
- Stage account additions and deletions as drafts too, so no account change is applied early.
- On save, validate required values and ensure at most one primary account, apply the batch through the existing admin-protected server path, refresh account data, show confirmation, then return Home.
- Continue resolving the selected bank against the existing Bank Database so its uploaded logo appears automatically everywhere.

## Responsive and visual behavior
- Follow the reference proportions, hierarchy, typography, borders, and spacing without embedding the screenshots.
- Use mobile-first grid sizing, shrink-safe text, and fixed logo/badge dimensions to prevent overflow on small Android screens.
- Keep the centered phone-width presentation on larger screens while allowing a natural full-width layout on tablets and desktop.
- Preserve safe-area support, theme tokens, and the existing global size/layout controls.

## Safety boundaries
- No account reseeding or data deletion during implementation.
- No changes to payment processing, beneficiaries, transactions/history, receipts, authentication, or bank-logo storage.
- No database schema changes are required.

## Verification
- Run the project checks after implementation.
- Test at mobile and desktop widths: Home → Manage Accounts → account card → Account Details → Back.
- Confirm the selected account’s real logo, holder, type, account number, IFSC, status, and balance match the existing data.
- Confirm admin edits remain unapplied before Save, persist after Save, refresh in the user view, and do not introduce horizontal overflow.
