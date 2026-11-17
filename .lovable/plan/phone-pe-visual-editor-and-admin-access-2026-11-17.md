# PHONE PE Visual Editor and Admin Access

## Confirmed Admin access
- Keep the existing server-verified `user_roles` authorization and passwordless Admin entry.
- The user-designated account (`3790b483-8acc-41d6-876c-ef27a01ff097`) now holds the only Admin role; the former preview account has no Admin role.
- The selected account successfully opened the dashboard and PHONE PE Designer in the signed-in preview. Do not weaken role checks or expose Admin access to other accounts.

## Build the visual editor inside the existing designer
- Upgrade the current PHONE PE Designer live preview in place; do not add a separate editor route or rebuild Admin.
- Add direct pointer/touch selection and drag positioning for registered, editable visual elements on Home, History, Details, Success, Receipt, and Navigation. Show selection outlines and alignment/snap guides.
- Provide contextual, numeric editing for position, size, spacing, alignment, rotation, layer order, and relevant text, image, button, card, and icon styles. Keep normal document flow and responsive layout as the default; store separate mobile/desktop overrides instead of forcing every element into absolute positioning.
- Add a hierarchical layer list with selection, rename, show/hide, lock, reorder/front/back, duplicate, and delete where the element is safely removable. Keep transaction-derived values and required simulated-payment disclosures data-bound and protected from content or financial-data edits.
- Add selectable small/standard/large mobile, tablet, and desktop previews. Changes update the draft preview immediately; save/discard, reset element/screen, and undo/redo operate on that draft.
- Keep screen configurations isolated. Persist normalized PHONE PE-only editor configuration through the existing global settings extras and current Admin-protected save function; do not add a database migration or edit other presets, transactions, payment/PIN logic, bank logos, or assets.

## Validate
- Typecheck and run focused tests for layout normalization and undo/redo invariants.
- In the selected Admin preview account, exercise direct drag/edit, layer selection and visibility, device switching, undo/redo, discard/reset, save, refresh, and PHONE PE-only persistence.
- Verify public/customer routes remain functional and transaction-derived values are unchanged. Test desktop and mobile browsers where available.
- Report the Median APK, logout/login, and production validations as unverified unless those environments and sessions can actually be exercised; do not claim them from preview-only evidence.

## Technical decisions
- Extend `phonePeConfig` with a versioned normalized visual-editor model; keep it in the existing `app_settings.extras` persistence path so access control and unrelated settings remain unchanged.
- Use an allowlisted registry of editable visual elements and responsive layout properties. Functional links, bank data, amount/status values, and payment/receipt disclosures remain supplied by the existing components.
