# PHONE PE Interface

## Build
- Add a separate PHONE PE preset with its own versioned configuration stored under the existing global settings `extras`; selecting it must not edit the NAAAVII, PURE PHONE-STYLE, or standard preset configuration.
- Create one dedicated Admin designer with the requested subsections, live device preview, section enable/disable controls, editable copy/layout/colors/typography/media settings, Save Changes, and Reset to Default.
- Render PHONE PE-specific Home, History, transaction details, payment success, receipt, and bottom navigation while reusing existing routes, owner transaction records, bank records/logos, and payment behavior.
- Keep receipts clearly marked simulated; never imply PhonePe affiliation, actual payment confirmation, or official bank issuance. Use supplied references for layout only and do not create or alter visual assets.

## Verify
- Reproduce the existing Admin selection and save flow; verify configuration survives refresh and switching presets leaves other preset settings intact.
- Exercise Home → History → existing transaction details → receipt sharing and payment success details using saved/demo app data, including mobile and desktop viewports.
- Run existing tests, type checking, and preview checks; report any published/authenticated flows that cannot be verified.

## Technical details
- Extend typed `AppSettings` with an independently normalized `phonePeConfig`; persist only through existing Admin-authorized settings save functions.
- Keep transaction access on the existing paged owner-scoped store. Do not introduce a transaction table, change payment processing, or generate/modify visual assets.
