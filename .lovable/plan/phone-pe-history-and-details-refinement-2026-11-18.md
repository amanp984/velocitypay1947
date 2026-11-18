# PHONE PE History and Details Refinement

## Goal
Refine the existing PHONE PE transaction History and Details screens to match the supplied reference, without changing other interface presets, payment behavior, or saved transaction records.

## Work
- Keep History connected to all existing saved transactions, grouped by month with totals, search, filters, recipient/source bank logos, masked account numbers, dates, amounts, and statuses.
- Refine the existing details view to show available recipient and source account/bank information, consistent masked numbers, amount, transaction ID, simulated reference, date/time, payment method, and status. Clearly identify demo-only verification and simulated payments; do not invent missing banking data or imply bank confirmation.
- Keep the existing powered-by logo and include matching transaction information and simulation disclosure in the downloadable receipt.
- Extend the PHONE PE-only Admin editor controls for relevant detail-field visibility, labels, typography, spacing, colors, icons/actions, and footer branding; preserve existing per-screen saved configuration and live preview.
- Verify TypeScript/build output, relevant tests, and the existing public History/details behavior where preview data permits. Do not modify `utils.ts` unless the diagnostic is reproduced.

## Technical boundaries
- Reuse the existing transaction store, bank lookup/logo components, receipt generator, and versioned PHONE PE settings.
- Keep changes isolated to PHONE PE presentation, its Admin controls, and supporting tests; no migrations or transaction writes.
