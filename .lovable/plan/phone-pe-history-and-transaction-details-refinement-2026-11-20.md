# PHONE PE History and Transaction Details Refinement

## User-facing changes
- Rework the existing PHONE PE History and transaction-details screens to match the uploaded references, keeping the app's own identity and truthful simulated-payment disclosure.
- Keep recipient, sender, amount, date/time, IDs, bank names, and logos sourced from one existing saved transaction; use the existing bank-logo presentation and shared account masking.
- Keep receipt sharing consistent with the selected transaction and provide PHONE PE-only Admin controls with live preview and existing save behavior.
- Add the requested support and security information without implying biometric security is active. Reuse existing assets only; omit newly created visual assets as the uploaded instructions prohibit them.

## Verification
- Check TypeScript and focused PHONE PE tests.
- Exercise History → Details → Share Receipt → History against a real saved record without writing or changing any transaction.
- Verify the presentation at mobile and desktop sizes and inspect PHONE PE Admin settings if the authenticated session and saved records are available. Clearly report any environment-limited checks.

## Technical approach
- Make presentation-only changes to the existing PHONE PE presenter, its isolated normalized settings, and the Admin designer; preserve payment logic, transaction persistence, bank logos, and sibling presets.
- Use the current selected transaction object for every screen and receipt value; do not seed or fabricate records for verification.