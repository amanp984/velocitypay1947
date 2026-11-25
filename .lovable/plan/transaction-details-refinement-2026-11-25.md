# Transaction Details Refinement

## What will change
- Refine the existing active PURE PHONE-STYLE transaction-details screen to follow the supplied reference: compact status header, recipient and amount row, expandable transfer information, four actions, and a support row.
- Keep the configured app branding, existing bank-logo source, status text, account masking, transaction IDs, references, and saved transaction data intact.
- Preserve existing action behavior and failure routing; do not add or alter transaction records or visual assets.

## Technical approach
- Make focused changes in the existing transaction-details presenter and reuse its current bank, copy, navigation, receipt-share, support, and safe-area behavior.
- Validate in desktop and phone-sized browser previews with temporary in-memory data, and run the relevant project checks. APK verification remains unavailable without an APK/device.