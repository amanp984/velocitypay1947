# PHONE PE global interface and element-level designer

## Audit findings
- `HomeScreenRenderer` already follows `uiPreset` for PHONE PE, but History, transaction details, and payment results select their layouts through the separate `transactionInterface` setting and `trxnInt.enabled` toggle. That can leave them outside the globally selected PHONE PE interface.
- Scan, Pay Anyone, bank/self-transfer, account, payment amount/PIN, balance/statement, beneficiary, alerts, recharge, explore, travel, and insurance screens use shared or legacy layouts rather than a PHONE PE screen presentation. The root shell applies global colors/fonts and can show PHONE PE navigation, but that does not make these pages use the PhonePe design.
- B&H, RECEIPT, HOME, and TRXN INT have their own saved designers and previews. They must retain their saved configurations; PHONE PE activation should change customer presentation, not mutate their settings or transaction behavior.
- The existing settings row, protected Admin save, hydration, and realtime subscription already support cross-device settings delivery. The gap is inconsistent screen selection, not missing persistence infrastructure.
- `src/lib/utils.ts` currently contains only the `cn()` helper; it has no number-to-string assignment matching the reported TS2322. Leave it unchanged unless the diagnostic is reproduced after the work.
- The PHONE PE designer currently wraps grouped sections such as a whole recipient block or transaction list; child labels, values, and logos are not independently selectable.

## Build scope
- Keep the existing app, route structure, database settings row, Admin authorization, transaction records, payment workflows, and independently saved interface presets.
- Use `uiPreset` as the global customer-interface choice. Add an explicit complete preview and Activate Interface action, plus a separate Reset to Default action. Save the active choice through the existing protected settings path; keep all preset-specific configurations intact.
- Route the global PHONE PE choice consistently through Home, History, transaction details/success/failure/receipt, scan, Pay Anyone, bank/self-transfer, account and bank selection, payment amount/PIN confirmation, balance/statement, beneficiaries, alerts, recharge/explore, and bottom navigation. Reuse existing routes and payment logic; provide PHONE PE presentation instead of duplicating flows. Keep legacy transaction-interface selection available when PHONE PE is not globally active.
- Upgrade the PHONE PE designer to a left element tree/search/layer panel, center interactive preview, and right-side inspector. Replace grouped-only targets with stable IDs for the individual visible text, icons, logos, values, controls, rows, and cards on Home, History, details/results, receipts, and navigation.
- Give each registered element independent text/label, font, size, weight, color, spacing, alignment, decoration/case, position, dimensions, margin/padding, rotation, stacking, visibility, lock, and pointer-based move/resize controls. Use responsive normalized positions and keep dynamic transaction values connected to their records; presentation edits must never write transaction data.
- Keep sender and recipient logos tied to existing authorized bank records, with independent presentation placement, sizing, fit, radius, and background controls. Do not generate, create, replace, or edit visual assets; do not add upload controls because the request also forbids visual-asset work.
- Keep each preset's configuration isolated; PHONE PE changes must not alter other preset settings, B&H/RECEIPT/TRXN INT drafts, payment outcomes, or settled/saved transaction fields.

## Verification
- Add focused tests for global interface routing, selected-preset precedence, independent child edits, editor normalization, and preset isolation.
- Verify Admin preview/activation and settings readback where the available session permits; exercise every listed customer screen with temporary browser-only data, and check phone/desktop overflow and console errors.
- Confirm the `utils.ts` diagnostic against source and preview diagnostics without changing unrelated utility code. Android APK/device checks remain blocked unless those are provided.

## Technical notes
- Reuse `uiPreset`, `phonePeConfig`, `adminSaveAllSettings`, and the existing app-settings hydration/realtime store; avoid a second settings system or database migration unless inspection proves the current settings shape cannot represent a required value.
- Record any new architecture rule in root `AGENTS.md`; keep all presentation edits separate from payment/transaction mutations.