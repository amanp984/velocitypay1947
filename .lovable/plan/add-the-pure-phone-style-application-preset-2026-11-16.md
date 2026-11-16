# Add the PURE PHONE-STYLE application preset

## What will change
- Add a selectable, persistent PURE PHONE-STYLE preset beside existing UI presets, with enable/disable and appearance controls in the Admin home-screen designer.
- Create a mobile-first home layout inspired by the supplied phone reference, using existing home settings, routes, and real app actions.
- Give History, transaction details, payment success/receipt, and bottom navigation a consistent phone-style presentation while reusing existing saved transactions and bank-logo records.
- Add a live phone preview, preset reset, configurable accent/background/font/radii/density/banner visibility/app name/logo, and preserve existing preset behavior.
- Keep simulated-payment safeguards explicit; show UTR only when present and do not invent bank confirmations or transaction data.

## Implementation approach
- Extend existing app-settings normalization, persistence, and theme application rather than introducing another settings store or database schema.
- Branch presentation through the persisted UI preset in the existing customer screens and shared root navigation; preserve all existing payment, account, beneficiary, and transaction logic.
- Reuse existing Home Screen Designer controls and preview patterns, adding a focused PURE PHONE-STYLE preview/control panel.
- Add or update small logic checks for preset defaults/normalization and verify the reported `utils.ts` diagnostic against the current source and fresh compiler output.

## Validation
- Run the relevant settings checks and typecheck; inspect the latest preview build diagnostics.
- Use the running preview to check Admin selection/save behavior and the public home/history/details/receipt/navigation flows with existing persisted data where available.
- Check phone and desktop layouts, existing preset fallback, and no fabricated transaction fields. Report any authenticated flows or persistence paths that cannot be exercised with available data/session.
