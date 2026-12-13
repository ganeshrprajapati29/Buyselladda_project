# Buyselladda_project

**BuySellAdda** (Buy • Sell • Connect — *Har Deal, Ek Nayi Shuruaat*) is a classifieds marketplace for buying and selling cars, bikes, mobiles, property, jobs, electronics, furniture and more.

| Part | Folder | Tech |
|------|--------|------|
| Backend API | `backend/` | Node.js, Express 5, MongoDB (Mongoose), Socket.io, JWT |
| Website | `web/` | React 19, Vite, Tailwind CSS 4 |
| Admin panel | `admin/` | React 19, Vite, Tailwind CSS 4 (served at `/admin`) |
| Mobile app | `mobile/` | Flutter (Android + iOS) |
| Deployment | `deploy/` | nginx, PM2, Let's Encrypt |

## Features

**Users (website + app)**
- Login with phone OTP or email/password, profile with photo, about and location
- 12 categories with sub-categories and category-specific fields (brand, year, fuel, KM, BHK…)
- Post ad: pick category, fill details, upload up to 12 photos (choose the cover photo), price, location
- Search with filters: keyword, city, category, budget, condition, category fields; sort by date, price or views
- Ad page: photo gallery, details, description, seller card, show number, share, favourite, report, related ads
- Real-time chat between buyer and seller: quick replies, **make offer**, photos, typing indicator, read receipts
- My Ads: active / under review / sold / inactive / rejected / expired; edit, mark sold, deactivate, republish, delete
- **Sell faster**: feature an ad with a paid package (shown on top with a FEATURED badge)
- Favourites, follow sellers, public seller profiles, notifications

**Admin panel** (`/admin`)
- Dashboard: users, ads, live, pending, reports, revenue, 14-day charts, ads by category
- Ads moderation: approve, reject with reason, feature, delete
- Users: search, ban/unban, verify, make admin, delete
- Categories: create/edit sub-categories and custom form fields (text, number, options)
- Reports: deactivate ad, ban user, dismiss
- Featured packages, homepage banners, transactions
- Settings: auto-approve ads, ad expiry days, max photos; broadcast notification to all users

## Run locally

```bash
# 1. API (uses an in-memory MongoDB + demo data when USE_MEMORY_DB=true)
cd backend && npm install
USE_MEMORY_DB=true SEED_DEMO=true npm run dev      # http://localhost:5055

# 2. Website
cd web && npm install && npm run dev               # http://localhost:5173

# 3. Admin
cd admin && npm install && npm run dev             # http://localhost:5174/admin

# 4. Mobile
cd mobile && flutter pub get && flutter run --dart-define=API_URL=http://10.0.2.2:5055
```

Default admin (local): `admin@buyselladda.com` / `Admin@12345`. Demo seller: `demo@buyselladda.com` / `Demo@123`.

## Deploy to a VPS (test.buyselladda.com)

1. In your DNS add an **A record**: `test` → your VPS IP.
2. On the VPS (as root):
   ```bash
   git clone https://github.com/ganeshrprajapati29/Buyselladda_project.git /var/www/buyselladda
   cd /var/www/buyselladda
   bash deploy/deploy.sh
   ```
   The script prints the admin password at the end.
   Add demo content (7 sellers, 48 ads, banners, chats) with `cd backend && npm run seed`.
   It only touches the demo accounts (`demo@buyselladda.com`, `*@demo.buyselladda.com`, password `Demo@123`), so it is safe to re-run.
3. To update later: `bash /var/www/buyselladda/deploy/update.sh`

The installer is made for servers that already run other sites. It:
- keeps everything inside `/var/www/buyselladda`
- uses its own MongoDB database (`buyselladda`) and reuses MongoDB if it is already installed
- runs the API as a separate PM2 process `buyselladda-api` on port **5055** (stops if that port is busy; choose another with `PORT=5066 bash deploy/deploy.sh`)
- adds one nginx file for `test.buyselladda.com` only, checks it with `nginx -t` and **reloads** nginx (never restarts it)
- gets a free SSL certificate with certbot once DNS points to the server

## Turn on real OTP SMS (Fast2SMS)
```bash
cd /var/www/<app-folder> && bash deploy/setup-otp.sh '<FAST2SMS_API_KEY>' CITGDN 199510
```
The key is written only to `backend/.env` on the server (never to git) and the API is restarted.

## Integrations (all set from Admin → Integrations, no code changes)
| Service | What to enter | Status check |
|---|---|---|
| **OTP SMS – Fast2SMS** | API key, route (DLT or OTP), Sender ID and DLT template ID | Wallet balance check + "Send test OTP" |
| **Push – Firebase** | 1) Service account JSON (server) 2) `google-services.json` for package `com.buyselladda.buyselladda` (app) 3) Web `firebaseConfig` + VAPID key (website) | Google token check + "Send test push" |
| **Google Maps** | API key with Maps Embed, Static Maps and Geocoding APIs enabled | "Test key" |
| **Email – Hostinger** | Any number of accounts (smtp.hostinger.com, port 465, email + password); choose which one sends OTP, invoices, support replies and campaigns | SMTP login check + "Send test email" |

Banners & ads (home top/middle/bottom, search results, ad page, popup), festival animations, logo and the app splash screen are managed from **Admin → Banners & ads** and **Admin → Logo, splash & festival**. The app reads them on start, so no new APK is needed.

## Before going live
- **OTP**: until an SMS provider is connected in Admin → Integrations, `OTP_DEV_MODE=true` shows the OTP on screen (testing only). After connecting Fast2SMS set `OTP_DEV_MODE=false` in `backend/.env` and restart (`pm2 restart buyselladda-api`).
- **Payments**: switch Admin → Settings → Payment gateway from Test mode to Razorpay and add your keys + webhook.
- **Mobile**: the release keystore (`mobile/android/app/buyselladda-release.jks` + `mobile/android/key.properties`) is not in git. Keep a safe backup; Play Store updates must be signed with the same key. Build with `flutter build appbundle --dart-define=API_URL=https://test.buyselladda.com`.

## Credits
Demo photos in `backend/seed/images` come from Wikimedia Commons under free licenses; see `backend/seed/images/CREDITS.txt`.
