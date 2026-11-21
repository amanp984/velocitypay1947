# Name & Branding and top spacing

## User-facing changes
- Add a **NAME & BRANDING** Admin tab immediately beside **HOME**.
- Provide a draft-based editor for the application name, tagline, logo and favicon uploads, logo visibility/size/position, header text position/alignment, brand/header colors, typography, and spacing. Include selection handles, drag/resize, instant preview, undo/redo, reset, and Save/Discard.
- Keep previews isolated from customer data. Saving uses the current Admin-protected settings path and existing global settings record; confirmed settings update live screens and survive reloads.
- Apply the shared brand settings to existing customer headers and relevant Home, History, transaction, payment, scan, navigation, and loading surfaces without changing their payment/data behavior. Browser favicon can update at runtime; a native installed APK launcher icon may require rebuilding the package and will be reported as a platform limitation if it cannot be updated dynamically.
- Remove duplicated top safe-area spacing at its source, applying the Android top inset once while preserving bottom gesture/navigation insets and desktop spacing.

## Technical approach
- Extend the normalized shared `app_settings` settings object with a versioned branding subdocument; reuse existing `appName`, `appLogoUrl`, and Admin save/realtime flows rather than adding a database table or modifying transaction records.
- Store uploaded user-provided brand files in a public app-branding storage bucket. Restrict upload creation to the existing server-validated Admin password session; allow public reads for customer screens. Do not generate or alter visual assets.
- Add a focused `BrandingManager` next to HOME in Admin navigation, sharing the saved-settings baseline and publishing only confirmed changes. Keep editor drag/resize and undo/redo state local until Save.
- Trace the current `.app-screen` and `.pt-safe` rules and route headers, consolidate top safe-area ownership, and leave bottom safe-area rules intact.

## Verification
- Add focused tests for branding normalization, bounded editor values, and undo/redo or save isolation where practical.
- Run project typechecking and the preview build; exercise desktop and multiple phone widths for Admin tab layout, preview changes, saved-state refresh, and header spacing. Verify public screens even if the existing Admin password gate prevents an authenticated Admin session.
- Confirm no transaction/payment/account records are written or changed. Note separately that this environment cannot validate a packaged Android APK unless one is available.
