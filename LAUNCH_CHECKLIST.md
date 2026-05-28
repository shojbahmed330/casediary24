# CaseDiary — Launch Checklist

Run through each item before going live.

## Supabase Production
- [ ] Project on a paid plan (free has request + storage limits)
- [ ] Daily database backups enabled
- [ ] Bengali email templates customized (welcome, password reset)
- [ ] Custom SMTP configured (not Supabase default sender)
- [ ] Rate limiting enabled on auth endpoints
- [ ] All RLS policies verified (Section E1 — clients/invoices/documents)
- [ ] All performance indexes applied (Section F3 SQL run)

## Domain & Hosting
- [ ] Custom domain configured (`casediary.app`)
- [ ] HTTPS enforced, valid SSL
- [ ] `www` ↔ apex redirect chosen and live
- [ ] DNS propagated globally

## App Configuration
- [ ] Production env has correct `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY`
- [ ] `manifest.json` `start_url` is production URL
- [ ] `/og-image.png` present and reachable
- [ ] All PWA icon sizes present in `/public/icons/`
- [ ] `/offline.html` renders standalone

## Functional QA
- [ ] Register firm (all 3 steps)
- [ ] Email/password login
- [ ] Google OAuth login
- [ ] Create case → add hearing → record outcome
- [ ] Upload document → open in viewer
- [ ] Create invoice → record payment
- [ ] Client portal: invite → OTP login → view case
- [ ] AI Assistant: Q&A + draft document
- [ ] Push notification permission granted + notification received
- [ ] PWA installs on Android
- [ ] PWA installs on iOS (manual steps shown)
- [ ] Offline mode shows cached data

## Mobile QA
- [ ] iPhone SE (375px) — no horizontal scroll
- [ ] iPhone 14 Pro (Dynamic Island, safe areas)
- [ ] Samsung Galaxy A series
- [ ] Bottom nav clears safe-area-inset-bottom
- [ ] Keyboard never covers focused input
- [ ] Swipe gestures + pull-to-refresh work

## Performance
- [ ] Lighthouse ≥ 85 on all categories (dashboard route)
- [ ] FCP < 2s, TTI < 4s
- [ ] Initial JS < 500KB gzipped
- [ ] No `console.error` in production build

## Security
- [ ] No secrets in frontend code (`rg -i "secret|private_key" src/`)
- [ ] RLS verified per Section E1 SQL
- [ ] Every authenticated route under `_authenticated/` layout
- [ ] Portal routes isolated from lawyer routes via PortalGuard
- [ ] All forms validated client + server (RLS as backstop)
- [ ] No `dangerouslySetInnerHTML` with user data

## Content
- [ ] Bengali strings reviewed for accuracy
- [ ] No placeholder/TODO text in production
- [ ] All toasts go through `showToast` utilities

## Legal
- [ ] `/privacy` page reviewed with real content
- [ ] `/terms` page reviewed with real content
- [ ] Footer links to both
- [ ] Data retention policy documented

## Final
- [ ] Tested on a real Android device
- [ ] Tested on a real iOS device
- [ ] All 17 implementation steps shipped — CaseDiary is launch-ready 🚀