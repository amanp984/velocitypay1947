# Complete the existing PHONE PE experience

## Goal
Implement the missing pieces of prompt-29 inside the existing app. Keep the current app name and branding settings, transaction records, payment outcomes, uploaded logos, other interface presets, and simulation disclosures unchanged. Do not create or edit visual assets.

## Existing functionality to preserve
PHONE PE already has its own saved configuration, Home/History/details/success/receipt screens, a live Admin preview, responsive preview sizes, and a database-backed Save Changes path. The current editor supports selecting, moving, hiding, duplicating, and numerically resizing layers. History reads existing transactions. Payment details and receipts show saved transaction/reference data.

## Changes
1. Complete the PHONE PE Home header with the requested search and notification shortcuts, using existing app destinations and branding. Do not invent a customer name or avatar image; no customer profile name is configured in the project.
2. Complete the PHONE PE visual editor for selected layers: expose the remaining per-layer appearance controls and add direct resize handles. Keep draft/undo/redo/reset/save behavior and store changes only in the PHONE PE editor settings.
3. Add six independently selected PHONE PE failure layouts in the PHONE PE Admin section. Persist their selection and presentation settings inside the PHONE PE configuration, route failed/incomplete PHONE PE results and details through that selection, and keep global TRXN INT settings untouched. Preserve the actual transaction status and failure reason; never display failure as success.
4. After the ID-format question is answered, generate a fresh random display ID in that format for each details-screen visit. Keep it display-only; never write it into a saved transaction.
5. Check the reported `utils.ts` diagnostic against source and the current build. Make no unrelated change if it remains absent.

## Verification
Add focused tests for PHONE PE failure-preset isolation/routing and the chosen ID format. Run relevant existing tests and the production build. Use temporary browser-only transaction fixtures for desktop and phone checks; do not submit a payment or modify saved transactions. Android APK/device checks remain unavailable unless supplied.

## Technical approach
Keep settings in the existing normalized `phonePeConfig` document and use the existing Admin save path; no new database table or migration. Reuse shared failure presentation logic where possible, but pass PHONE PE-owned settings so changes do not affect sibling presets.
