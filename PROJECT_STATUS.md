# Project status — 3 Dec 2026

## State

- **Static site (GitHub Pages)** — live at https://patrahari8.github.io/green-cup-cafe/. Menu,
  cart, “Send order on WhatsApp”, design system. The cafe has no numbered tables (two 4-seaters
  + a long wall counter), so it uses **one QR** (`/#/qr`) and identifies orders by **required
  name + order number** (`GC-XXXX`).
- **Open for the owner:** confirm 9437218856 is the right WhatsApp number for orders.
- **Firebase full app** — adapted to how the cafe works (4 Dec): **two screens** (customer +
  reception; no kitchen screen — reception tells the chef), **one QR**, required name + `GC-XXXX`
  order numbers, no tables/sessions; orders close when served and paid. Admin can import the
  printed menu from the app. Tested end to end on the emulators. Not deployed yet.
- **Printable bill/receipt:** waiting for a sample of how the cafe bills today (GST or not).

## Independent review (3 Dec) — findings and fixes

| Finding | Fix |
| --- | --- |
| Malformed guest `items` crashed reception/customer screens | Rules check every line's shape; orders converter sanitises lines; route error screen |
| Guest order flood could push real orders off the board / burn quota | Reception split into 3 bounded listeners (only “New” floodable), newest-first; “Reject all”; doc size bounded by line rules. Still needs App Check enforced before launch |
| Order payment fields could change without a payment doc; 2 payment docs per change | `lastPaymentId` pairs exactly one new payment doc with each change (both directions in rules) |
| Served-unpaid and ₹0 orders never left the board | Walk-out write-off (SERVED→CANCELLED when nothing paid); ₹0 orders close when served |
| Two sessions per table on concurrent accepts | `tables.currentSessionId` + transaction; rules allow one live session per table |
| Options from inactive groups priced | Rejected in verification and not published |
| History rows forgeable | Rules require history to match the transition in the same batch |
| Unused index; session docs without shape check | Removed / `hasOnly` + table check |
| Per-line validation hit Firestore’s 1,000-expression limit from ~8 lines | Lines stored as one string checked by one regex; 20 lines × 4 choices verified by a rules test |

## Asset mapping

| Source (kept untouched) | Used as |
| --- | --- |
| `~/Downloads/FINAL GCC MENU.pdf` p.1–8 | `src/data/menuSource.ts` — 4 categories, 72 items, prices verbatim |
| PDF p.1 engraved badge (300 dpi render) | `public/images/logo/logo-{forest,cream,classic}.webp`, app icons |
| PDF line art (p.2–8) | `public/images/illustrations/{beans,iced-coffee,mojito,sandwich,pasta,bread,juice,flowers}.webp` |
| PDF coffee-stain raster | `public/images/illustrations/coffee-stain.webp` |
| PDF VEG mark | all items `isVegetarian: true`; `VegMark` component |
| Instagram screenshots (green badge, posts) | Forest green palette and poster lockup ("The GREEN CUP CAFE · EST. 2026") |
| Menu footer / Instagram bio | Phone 9437218856, `@the_greencupcafe`, address "Sahajog Nagar Chowk, Budharaja, Sambalpur" |

## Milestones

| # | Milestone | Status |
| --- | --- | --- |
| 0 | Workspace & asset audit | ✅ |
| 1 | Vite/React/TS/Tailwind foundation, env validation | ✅ |
| 2 | Auth (staff email/password, guest anonymous), role guards, rules + emulator tests | ✅ 41 rules tests |
| 3 | Admin menu: categories, items, availability, customisation groups/options, auto-publish | ✅ |
| 4 | Tables & QR: opaque tokens, print cards, PNG download, deactivate, rotate | ✅ |
| 5 | Customer ordering: menu, item, cart, checkout, idempotent order, live status, cancel | ✅ |
| 6 | Reception: live queue, price verification, accept/reject, bill & help requests | ✅ |
| 7 | Kitchen display | removed 4 Dec — two screens only (owner’s decision) |
| 8 | Payments (cash/UPI/card, partial, refund), table sessions, reports + CSV | ✅ |
| 9 | Deploy to Firebase, App Check, real-phone QR test | ⏳ waiting for the owner's go-ahead |
| — | Design system (`DESIGN_SYSTEM.md`, `/design-system`) | ✅ |

## Verified in the browser (emulator, 3 Dec)

Customer: landing, QR entry, invalid/deactivated QR, menu search & category jump, add/stepper,
cart, checkout with name + note, **double-tap Place order → exactly 1 order**, live status
timeline, cancel before acceptance, rejection reason shown, sold-out item greyed with no Add,
"not taking orders" switch, required customisation (Add disabled until chosen, price +₹20),
bill request, call staff.

Reception: wrong-password error, live new-order card + tab title, verify table, accept → session
opened, **part payment ₹100 cash then ₹105 UPI**, mark served, requests resolved, close table only
when settled, sold-out item blocks Accept + reject with reason, 5% tax line (₹70 → ₹73.50),
cancel a paid order → stays on board → refund by card.

Kitchen screen: removed 4 Dec (owner: reception tells the chef). Reception now marks orders ready.

Admin: reports (value ₹205 vs collected ₹205 split UPI/Cash, item-wise, order list), menu search +
sold-out toggle, item editor, customisation group/option, tables add/deactivate/re-activate, QR
cards, staff list (own role locked), settings save.

Automated: `npm test` 33 unit tests · `npm run test:rules` 41 rules tests · `npm run lint` clean ·
`npm run build` OK (customer JS ≈ 245 kB gzip incl. Firebase SDK).

## Bugs found and fixed while testing

- Admin tabs used relative links (`/admin/reports/menu`).
- Payment amount didn't reset to the new balance after a part payment.
- Two-tap buttons wrapped onto two lines when armed, so the second tap missed.
- An invalid/deactivated QR kept the previous table in the cart.
- Cancelling a paid order hid it from the board, so the refund could never be recorded
  (rules + service changed, rules test added).
- Refund was hard-coded to cash; "Paid in full — closes once served" showed on cancelled orders.
- Two text colours failed WCAG AA (ink-faint 3.2:1, amber 3.8:1) → darkened to 4.7:1 / 5.2:1.

## Questions for the owner

1. **Menu spellings** — kept exactly as printed: "Panner Cheese Sandwich", "White/Red/Mixed Sause
   Pasta", "Hezelnut Coffee", "Water melon Mojito", "Cold Coffee With ice Cream". Correct them?
2. **Tax/GST** — off by default; the menu doesn't say whether prices include tax.
3. **Logo file** — the app recolours the engraved logo from the PDF. An original PNG/SVG of the
   green badge would let us use exact colours.
4. **Item photos** — none supplied; line illustrations stand in.
5. **Firestore region** — suggest `asia-south1` (Mumbai); permanent once chosen.
6. **Number of tables** and their labels.

## Known limitations

- Pricing is verified by reception in the browser, not by a server (see README §4).
- No rate limiting of guest orders/requests without a backend; App Check helps.
- "Close table only when settled" is enforced in the UI, not atomically in rules.
- Guests lose access to their order history if they clear browser data.
- WhatsApp notifications, online payment: deferred (need paid backend/provider).

## Next steps

1. Owner answers the questions above.
2. Enable Firestore + Auth providers in the console; deploy rules/indexes; seed; bootstrap admin.
3. Deploy hosting; print QR cards from the live domain; test on real phones (Android + iPhone).
4. Push to GitHub (personal account, `HariPatra` identity).
