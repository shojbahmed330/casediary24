# Play Store TWA (Trusted Web Activity) — Build Pipeline

CaseDiary ships as a PWA. To distribute on Google Play, wrap the published
web app in a TWA using Bubblewrap. This is a one-time setup; subsequent
releases only need a version bump + signed APK rebuild.

## Prerequisites
- Node 18+, Java JDK 17, Android SDK
- `npm i -g @bubblewrap/cli`
- Published HTTPS URL: `https://casediary.lovable.app`
- App signing key (keep `casediary.keystore` safe, never commit)

## 1. Initialize
```bash
bubblewrap init --manifest=https://casediary.lovable.app/manifest.webmanifest
```
Answers:
- Application ID: `app.casediary.twa`
- Display mode: `standalone`
- Orientation: `portrait`
- Status bar color: `#1B3A6B`

## 2. Verify Digital Asset Links
Bubblewrap prints a SHA-256 fingerprint. Add it to
`public/.well-known/assetlinks.json`:
```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": { "namespace": "android_app",
    "package_name": "app.casediary.twa",
    "sha256_cert_fingerprints": ["<PASTE FINGERPRINT>"] }
}]
```
Republish so `https://casediary.lovable.app/.well-known/assetlinks.json` is live.

## 3. Build signed APK / AAB
```bash
bubblewrap build           # produces app-release-signed.apk
bubblewrap build --aab     # for Play Console upload
```

## 4. Release
1. Play Console → Production → Create new release
2. Upload `app-release-bundle.aab`
3. Rollout 100%

## Versioning
Bump `appVersion` + `appVersionCode` in `twa-manifest.json` before each build.

## CI (optional)
GitHub Actions workflow `.github/workflows/twa.yml` can call
`bubblewrap build` on tag push. Store the keystore + password as repo secrets
(`KEYSTORE_BASE64`, `KEYSTORE_PASS`, `KEY_ALIAS`, `KEY_PASS`).