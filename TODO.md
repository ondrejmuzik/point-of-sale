# Point of Sale App – To Do

## Every year before the event

- [ ] Set `EVENT_YEAR` in `src/constants/appInfo.js`
- [ ] Check prices in `src/constants/products.js`
- [ ] Bump `version` in `package.json` (shown in Settings on every device)
- [ ] Resume the Supabase project if paused (free tier pauses after 7 days without use)
- [ ] Purge last year's orders (Settings → Vymazat databázi, downloads a CSV backup first)
- [ ] 2026 only: run `sql/2026-12-payment-method.sql` in Supabase before deploying
- [ ] 2026 only: run `sql/2026-12-free-type.sql` in Supabase before deploying
- [ ] Deploy once (Netlify free-tier credits are used by every publish)
- [ ] Check that each phone shows the new version in Settings; reload if not
- [ ] Rehearse on the real phones: QR payment in a banking app, airplane mode,
      an internal 😈 and a PASTELKA 🖍️ order from the second phone, "Právě se objednává…" on the serving
      phone; then delete the test orders

## After the event

- [ ] Export orders (Settings → Exportovat vše)
- [ ] Write the statistics report into `reports/`, then `npm run report -- reports/<report>.md`
- [ ] Pause the Supabase project (the database accepts reads and deletes from anyone with the site)

## Ideas

- [ ] "In the till" figure in Statistics: drinks + deposits taken − deposits returned
- [ ] End-of-evening summary page in the app (would replace `scripts/generate-pdf.js`)
- [ ] Queue close / edit / delete while offline instead of disabling them
- [ ] Open the app without signal (service worker) and add a home-screen icon

## Done

- [x] QR payments (SPAYD) with order number as variable symbol
- [x] Czech texts and CZK formatting
- [x] Netlify deployment
- [x] Supabase database with realtime sync
- [x] Offline orders with sync queue
- [x] Password protection
- [x] CSV export and database purge
- [x] Order numbers assigned by the database (no duplicates) – 2026
- [x] Event name, year and version set in one place – 2026
- [x] Only the used font weights loaded – 2026
- [x] "Právě se objednává…": serving phone sees the cart while it is being built – 2026
- [x] "V pokladně" in Statistics, split into cash and QR payments – 2026
- [x] Two kinds of free orders: internal 😈 and PASTELKA 🖍️, separate in Statistics – 2026

---

_Last updated: 2026-12-04_
