# TRXN INT Failed Transaction Designer

## Goal
Add six independent failure and incomplete-transaction layouts to the existing TRXN INT designer, and render the selected layout consistently on transaction details and shared receipts. Keep transaction outcomes, saved records, payment behavior, successful layouts, accounts, and existing assets unchanged.

## Plan
1. Extend the persisted TRXN INT settings with six named failed presets, each with its own normalized style, visibility, copy, and element-position settings. Keep success presets and selection separate; store everything in the existing settings record.
2. Add a failed-preset section to the Admin designer with sample-only live previews, color/type/spacing/visibility controls, direct positioning handles, and independent select/save/discard/reset behavior. Reuse registered icons and existing branding; create no visual assets.
3. Add a dedicated status-driven failure presenter for failed and incomplete/pending/processing transactions. Show recipient and sender details, amount, timestamp, transaction/reference IDs, payment mode, remarks/reason, expandable details, and working retry/history/details/support actions. A retry begins a new attempt and never edits the original transaction.
4. Route TRXN INT transaction details, payment-result screens, and downloadable/shareable receipt images through the failure presenter whenever the stored status is not success. Preserve existing success rendering and use the stored status as the only outcome source.
5. Add focused tests for all six preset defaults/normalization and failed versus incomplete status handling, then verify sample previews and customer screens at desktop and phone widths without creating or editing saved transaction data.

## Technical details
- Persist additive settings under `trxnInt` in `app_settings.extras`; no schema migration or transaction-row edits are needed.
- Extend status presentation to recognize `incomplete` while retaining existing `success`, `failed`, `pending`, and `processing` semantics.
- Keep failed layout code isolated from the successful receipt variants. Use existing Lucide icons and semantic app branding only.

## Verification limits
Admin persistence requires an authorized Admin session; installed Android WebView testing requires an APK/device. If either is unavailable, verify the available browser paths and report the remaining check clearly.