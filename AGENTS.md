<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Resolve sender-bank presentation by account bankId through useBankRecord and render BankLogo; its bank-store subscription keeps uploaded logos current without changing payment logic.
- Keep customer account-field visibility in the shared `src/lib/account-config.ts` configuration so admin controls and account screens use one normalized policy.
- Isolate interface-preset presentation behind persisted `uiPreset` settings; keep shared customer navigation in the root shell and PURE PHONE-STYLE transaction grouping in its shared helper, so appearance changes never fork transaction logic.
- Keep Admin gated by a server-held password session bound to the uniquely assigned existing administrator role, rechecking that role in every privileged server function; do not create user accounts for the shared-password Admin flow.
- Guard the Admin dashboard and each section with explicit loading, authorization, and error states so failed checks or render errors never leave a blank screen.
- Store each independently selectable interface's configuration in its own normalized settings object and route presenter; shared screens consume the active preset without mutating sibling presets or transaction data.
- Resolve the active customer interface from the saved global `uiPreset` across screens; use legacy transaction-interface selection only when PHONE PE is not globally active, so design selection never changes payment logic or records.
- Keep PHONE PE editor state as a versioned, normalized `phonePeConfig` subdocument; register child elements by stable IDs and apply edits only to the selected element through the existing protected settings save path.
- Keep PHONE PE failure headings and six layout presets inside `phonePeConfig`, routing them through the shared failure presenter only when PHONE PE is selected, so global TRXN INT layouts remain isolated.
- Keep PHONE PE account-display masking in the shared `src/lib/pure-phone-history.ts` helper so History, details, and receipts present consistent masks without mutating stored transaction records.
- Treat the database settings row as authoritative: gate customer screens until hydration, publish confirmed Admin saves to the shared settings store, and persist only changed settings keys so independent designers cannot overwrite each other.
- Keep TRXN INT designer previews on fixed in-memory sample transactions so layout checks never read or mutate customer transaction records.
- Keep QR payload UPI IDs, QR names, and editable recipient names separate; write the existing recipient fields plus a nullable payment-method field so older transaction rows remain readable.
- Keep app branding in the normalized shared settings record, with Admin-authorized uploads to private storage and signed public display URLs; apply the Android top inset once at the screen boundary while preserving bottom safe areas.
- Keep TRXN INT failure and incomplete presentation in a dedicated status-selected presenter, so failure presets stay independent and never mutate saved transaction outcomes.
- Keep application transaction references unique and database-generated for new transactions; preserve legacy rows, and display PhonePe-branded IDs only as explicitly non-persisted visual samples.
- Keep PAYTM in versioned normalized `paytmConfig` with its own designer and presenter; only global `uiPreset` activates it, and PAYTM edits never change `phonePeConfig` or transaction records.
- Keep shared visual-designer undo/redo primitives in `src/lib/designer-history.ts` and the sticky save toolbar in `src/components/admin/DesignerSaveBar.tsx`, so editors standardize controls while retaining independent drafts.
- Deliver transaction change notices through private owner-scoped Realtime broadcasts rather than row payload streams, because transaction rows contain account details and scheduled jobs update them.
