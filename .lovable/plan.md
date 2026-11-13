# NAAAVII Interface Preset

## Goal
Add NAAAVII as a selectable, persistent UI preset in Appearance & Theme. The preset applies a reference-inspired white, green and dark-text visual system across the existing app, with refreshed transaction history/details and a fixed five-destination bottom bar. Keep existing transaction, bank, account, beneficiary and payment records unchanged; no payment/database behavior changes.

## User experience
- Add a NAAAVII choice alongside existing appearance presets. Selecting it previews a cohesive mobile-first style; admin controls retain color, radius, font, text scale, navigation and animation choices, and admins can switch away without losing saved NAAAVII configuration.
- NAAAVII transaction history follows the uploaded reference: prominent title, searchable/filterable list, export action, month groups and totals, payee/description/time/status/amount rows, and sticky navigation.
- Transaction details show status, date/time, amount, recipient and masked identifier, source account with its existing bank record logo, transaction/reference IDs, payment method, further details, and Pay Again / Share Demo Receipt actions. Existing transaction objects and history links remain the data source.
- Navigation uses Home, Recharge & Bills, Explore, Insurance, and History. Existing routes are reused where present; only add lightweight UI destinations where the named tab has no existing page. Payment outcomes and receipts remain clearly simulated.
- Add restrained route/status transitions that follow the uploaded video references and disable motion for reduced-motion preferences.

## Technical approach
- Extend the existing `UI_PRESETS`, shared `applyTheme`, and Appearance & Theme persistence in `app_settings.extras`; keep the preset definition and its customizable NAAAVII styling together, with an explicit active/available state so removal from the selector does not erase its saved configuration.
- Introduce a small shared NAAAVII navigation component and use it on the requested customer screens; maintain TanStack links and the existing route tree.
- Branch the existing History and Transaction Details renderers only for NAAAVII; preserve current rendering for all other presets. Reuse existing search/filter, transaction data, receipt actions, bank-logo lookup and status utilities where possible.
- Add only theme/design configuration in the client; do not modify database schema, payment processing, account records or transaction persistence.
- Update root `AGENTS.md` with the reusable design/navigation architecture rule.

## Validation
- Typecheck and check the preview build.
- Test at mobile and desktop widths: appearance selection/save/reload/switch-away, history search/filter/export and monthly grouping, transaction details actions and return navigation, fixed tab destinations, reduced-motion behavior, and no horizontal overflow.
- Confirm no bank data or transaction data is changed and no payment outcome claims a real transfer.

## Scope boundary
The separate pasted TS2322 at `src/lib/utils.ts` does not match the current file or fresh typecheck; no change to that helper is planned unless a reproducible compiler diagnostic points to different code.
