# Roadmap

- [x] Fix and verify Pay From logos using existing bank records for three banks
- [x] Check reported `use-mobile.tsx` and `src/lib/utils.ts` diagnostics against current source and compiler output
- [x] Redesign the read-only Manage Accounts list and add account details
- [x] Add staged, admin-only account edits and user-visible field controls
- [x] Add five persistent, selectable TRXN INT receipt layouts based on the uploaded references
- [ ] Verify account list data, primary selection, admin saves, and all receipt presets through authenticated app flows
- [x] Add the persistent NAAAVII UI preset and app-wide five-tab navigation
- [x] Add NAAAVII-specific transaction history and detail screens with accessible motion
- [x] Test NAAAVII tabs, history controls, receipt details, reduced motion, and mobile/desktop layouts
- [x] Add the persistent PURE PHONE-STYLE preset with Admin controls, reset, and Home Designer preview
- [x] Apply phone-style presentation to home, saved-transaction history/details, simulated receipts, and shared five-tab navigation
- [x] Verify PURE PHONE-STYLE transaction navigation, receipt sharing, and desktop/mobile layouts in the running preview with a browser-local demo fixture
- [ ] Verify PURE PHONE-STYLE Admin save in the running preview (requires an authenticated administrator session)
- [x] Rebuild PURE PHONE-STYLE home, History, transaction details, and receipts to match the latest reference screenshots
- [x] Load all owner transactions through stable pages; retain search, status filters, month totals, saved IDs, and bank logos
- [x] Verify History-to-details navigation, receipt download, demo labeling, and phone layout with a temporary browser-only transaction
- [ ] Verify the signed-in user's saved transaction rows and bank logos in the running preview (no authenticated session was available)
