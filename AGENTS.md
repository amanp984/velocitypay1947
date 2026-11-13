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
- Keep NAAAVII rendering isolated behind the persisted `uiPreset` setting, and render shared customer navigation from the root shell so switching presets does not fork route or transaction logic.
