
Root cause I found
1) `lovable.auth.signInWithOAuth()` always redirects top-level pages to `/~oauth/initiate` (auth bridge) when not in iframe, so any native detection miss sends users to the bridge.
2) In `src/pages/Login.tsx`, native OAuth currently starts manually, but there is no native callback listener to pull the user back from browser into the app.
3) `package.json` has Capacitor version mismatch (`@capacitor/core` v6 with Android/iOS/CLI v8), which can make native platform detection unreliable.
4) `capacitor.config.ts` uses a live `server.url`, which makes the APK behave like a website wrapper (common reason users end up in web after OAuth).

Implementation plan
1) Stabilize native detection
- Create one shared helper (or hook update) that uses `Capacitor.getPlatform()` + bridge presence fallback.
- Replace ad-hoc checks in `Login.tsx` so native path is always chosen in installed APK.

2) Build a proper native OAuth return flow
- Keep web flow on `lovable.auth.signInWithOAuth(...)`.
- For native flow, keep `supabase.auth.signInWithOAuth(..., { skipBrowserRedirect: true })`, but:
  - validate returned OAuth URL host before redirecting,
  - open provider intentionally for native flow,
  - use a callback handoff URL strategy that does not require non-https allow-list entries.

3) Add app re-entry handling
- In app bootstrap (`App.tsx` or `AuthContext.tsx`), add native URL-open listener (`@capacitor/app`).
- Parse callback URL (`code` or tokens), set/exchange session via auth client, then route to `/`.
- Ensure cleanup of listener on unmount.

4) Add callback bridge route/page
- Add a lightweight `/oauth-callback` page/handler that can:
  - run in browser after provider redirect,
  - forward auth payload into app deep link,
  - gracefully continue on web if app is not installed.

5) Fix Capacitor package/config reliability
- Align Capacitor versions (upgrade `@capacitor/core` to match v8 stack).
- Add required native plugins (`@capacitor/app`, optionally browser plugin if used).
- Prepare production config path without hardcoded live `server.url` for Play Store builds.

6) Validate end-to-end before release
- Test matrix:
  - Android APK Google login from signed-out state
  - App goes to provider, then returns to app (not stuck in browser)
  - Session persists after app restart
  - Web login on published URL still works (no regression)

Technical details (concise)
```text
Current:
App -> OAuth click -> auth bridge / browser -> callback to web URL -> stays web

Target:
App -> native OAuth start (skip auto redirect) -> provider ->
callback handler -> deep-link/appUrlOpen -> setSession -> app home
```

Files planned for update
- `src/pages/Login.tsx` (native/web OAuth split hardening)
- `src/contexts/AuthContext.tsx` or `src/App.tsx` (native URL callback listener)
- `src/App.tsx` + new callback page component (route handling)
- `src/hooks/use-platform.ts` (robust detection helper)
- `package.json` (Capacitor version alignment + plugins)
- `capacitor.config.ts` (release-safe config strategy)

No database schema/RLS changes are needed for this fix.
