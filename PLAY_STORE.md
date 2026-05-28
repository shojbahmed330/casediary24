# Publishing CaseDiary to Google Play Store (TWA)

CaseDiary ships as a **Trusted Web Activity** (TWA) — a thin Android wrapper
around the production PWA. No native code, no separate codebase.

## 1. Prerequisites

- Production HTTPS domain (e.g. `https://casediary.lovable.app`)
- Web App Manifest at `/manifest.json` (already shipped)
- Service Worker at `/sw.js` (already shipped)
- Google Play Console developer account (one-time $25 USD)

## 2. Generate the Android project

Use Google's **Bubblewrap CLI** which reads `twa-manifest.json` at the repo root.

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest=./twa-manifest.json
bubblewrap build
```

Outputs:
- `app-release-bundle.aab` — upload this to Play Console
- `app-release-signed.apk` — for sideload testing
- `assetlinks.json` — fingerprint info for Digital Asset Links

## 3. Wire Digital Asset Links

Replace the placeholder fingerprint in `public/.well-known/assetlinks.json`
with the **SHA-256 cert fingerprint** Bubblewrap prints. After Play Console
enrolls your app in App Signing, retrieve the production fingerprint from
**Setup → App integrity** and update this file.

Verify with: https://developers.google.com/digital-asset-links/tools/generator

## 4. Required Play Store assets

| Asset                    | Size           | Count |
|--------------------------|----------------|-------|
| App icon                 | 512×512 PNG    | 1     |
| Feature graphic          | 1024×500 PNG   | 1     |
| Phone screenshots        | 1080×1920 PNG  | 4–8   |
| 7" tablet screenshots    | 1200×1920 PNG  | 2     |
| 10" tablet screenshots   | 1600×2560 PNG  | 2     |

Capture screenshots in Chrome DevTools (Pixel 5 viewport) or on a real device
and drop them in `play-assets/phone/`, `play-assets/tablet7/`, `play-assets/tablet10/`.

## 5. Store listing copy

- **Short description (80 chars):** Complete case management for Bangladeshi lawyers.
- **Category:** Business
- **Content rating:** Everyone
- **Privacy policy URL:** `https://casediary.lovable.app/privacy`

## 6. Upload & roll out

1. Create a new app in Play Console.
2. Upload `.aab` to Internal Testing first.
3. Test the install flow on a real device.
4. Promote to Production when stable.

## 7. Updating the app

Web updates ship instantly — no Play Store review needed because TWA serves
the live URL. Re-publish to Play only when changing themeColor, splash, icon,
shortcuts, or bumping `minSdkVersion`.