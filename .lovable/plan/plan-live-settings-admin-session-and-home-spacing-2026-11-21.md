# Plan: Live Settings, Admin Session, and Home Spacing

## User-visible changes
- Reduce only the Home header’s blank space above the app name and move the content below it upward. Keep the Android top inset applied once and preserve bottom safe areas.
- Keep the existing `app_settings` row authoritative. Apply confirmed settings changes to the shared reactive store immediately, synchronize changes across active devices, and reconcile settings when the app resumes or the network returns.
- Ensure each Admin save reports failures and publishes the server-returned settings to every screen. Keep unsaved designer drafts local and preserve transaction/account records.
- Keep Admin access password-only and server-verified. Preserve the session through navigation, ordinary reloads, and background/resume; clear it on explicit sign-out and use a session-only cookie for app-session expiry. Do not clear on page hide or backgrounding.

## Technical approach
- Reuse the current `app_settings` table, existing Realtime publication, Supabase client, and `useAppSettings` external store. Manage one browser subscription, apply confirmed row events immediately, queue overlapping refreshes, retry/reconcile on connectivity and visibility restoration, and keep the app rendered during background refreshes.
- Repair Admin save handlers that currently omit `applySettingsRecord`, including Size & Layout, B&H, and account-field settings. Invalidate the dedicated settings query key if present; this app currently uses the external store rather than React Query for settings.
- Remove the fixed eight-hour Admin session lifetime and version the server session so existing persistent cookies require one fresh login. Keep the password in the existing server-only secret and preserve role revalidation.
- The web project has no native Android lifecycle bridge. Session-cookie expiry can be implemented here, but process-kill behavior and the required actual APK scenarios must remain unverified until an APK/device is available.

## Verification
- Add focused tests for refresh queuing, server-authoritative settings, and Admin session validity rules where project test patterns allow.
- Check the marked Home layout at phone and desktop sizes, test settings updates/reconnect behavior in the browser, and verify Admin navigation/reload/sign-out without editing real transactions.
- Report any Android lifecycle checks that cannot be run; do not claim APK verification without the APK/device.