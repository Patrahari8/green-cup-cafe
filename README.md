# The Green Cup Cafe — QR ordering

Mobile-first dine-in ordering for **The Green Cup Cafe**, Budharaja, Sambalpur.
Two screens: **customers** scan the cafe's single QR, order with their name (no account) and follow
the order live; **reception** sees orders arrive, confirms them (and tells the chef), marks them
ready, records cash/UPI/card payments. The admin manages the menu, the QR poster, staff, settings
and daily reports. There are no numbered tables — orders are called out by name + `GC-XXXX`.

**Stack:** React 19 + Vite 6 + TypeScript (strict) · Tailwind CSS 4 · React Router 7 · Zustand ·
React Hook Form + Zod · Firebase (Auth, Cloud Firestore, Hosting) · Vitest.
No servers, no Cloud Functions — built to run on the Firebase **Spark (no-cost)** plan.

- Design system: [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) and the live page `/design-system`.

## Two builds from one codebase

| | **Static site** (live first) | **Full app** (in progress) |
| --- | --- | --- |
| Build | `npm run build:static` | `npm run build` |
| Hosting | GitHub Pages (free) | Firebase Hosting or GitHub Pages |
| Backend | none | Firebase Auth + Firestore |
| Ordering | cart → **“Send order on WhatsApp”** to 9437218856 | live orders on the reception screen, payments, reports |
| QR | **one QR for the whole cafe** → `…/#/menu` (print at `/#/qr`); order identified by **name (required) + order number** like `GC-K7Q2` | one QR with a secret token (Admin → QR code); same name + `GC-XXXX` |

The static build never bundles Firebase. It deploys automatically on every push to `main`
(`.github/workflows/pages.yml`: lint → unit tests → build → Pages). One-time setup: repo
Settings → Pages → Source: **GitHub Actions**.

Local preview of the static site: `npm run dev:static` → <http://localhost:5173/#/menu>.
- Progress, decisions, limitations: [`PROJECT_STATUS.md`](PROJECT_STATUS.md).

---

## 1. Run it locally (no real Firebase needed)

Requirements: Node 22, Java 21+ (for the Firebase emulators — `brew install openjdk@21`).

```bash
npm install

# terminal 1 — Auth + Firestore emulators (demo project, nothing leaves your machine)
export PATH="/opt/homebrew/opt/openjdk@21/bin:$PATH"
npx firebase emulators:start --only auth,firestore --project demo-green-cup-cafe

# terminal 2 — real menu from the PDF, 6 demo tables, 3 test staff logins
npm run seed:emulator
npm run dev            # http://localhost:5173
```

The seed prints the cafe QR link. Emulator-only test staff (password `greencup123`):
`admin@greencup.test`, `reception@greencup.test` → sign in at `/staff/login`.

Tip: open the customer side on `localhost:5173` and staff on `127.0.0.1:5173` — different origins
keep the guest and staff sessions apart in one browser.

Phones on the same Wi-Fi can open `http://<your-LAN-IP>:5173` (the emulators must then listen on
`0.0.0.0` — add `"host": "0.0.0.0"` to the auth/firestore entries in `firebase.json` locally).

Ports: Firestore emulator **8181** (8080 is often taken), Auth 9099, emulator UI 4000.

## 2. Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server (uses emulators via `.env.development`) |
| `npm run build` | Type-check + production build (uses `.env`) |
| `npm run lint` | ESLint over the whole repo |
| `npm test` | Unit tests (pricing, cart, reports, status rules, money) |
| `npm run test:rules` | Firestore security-rules tests (starts its own emulator) |
| `npm run seed:emulator` / `seed:prod` | Load the menu + settings (+ demo data on the emulator) |
| `npm run set-role -- --prod <email> ADMIN "Name"` | Trusted bootstrap of a staff role |
| `npm run backup -- --prod` / `npm run restore -- …` | Manual JSON backup / restore |

## 3. Firebase project setup (`the-green-cup-cafe`)

The web config is in `.env` (git-ignored; template in `.env.example`). These values are public by
design — **Firestore Security Rules and App Check are the security boundary**, not secrecy.

One-time, in the Firebase Console:

1. **Firestore** → Create database → *production mode*. Region: pick one close to Odisha, e.g.
   `asia-south1` (Mumbai). The location **cannot be changed later**.
2. **Authentication** → Sign-in method → enable **Email/Password** (staff) and **Anonymous** (guests).
   Do not enable phone auth (SMS costs money).
3. Do **not** enable Analytics, and do **not** upgrade to Blaze or attach billing.

Then from this folder:

```bash
npx firebase login
npx firebase deploy --only firestore:rules,firestore:indexes --project the-green-cup-cafe
```

### First admin (no public sign-up exists)

1. Console → Authentication → Users → **Add user** (owner's email + strong password).
2. Create a service-account key: Project settings → Service accounts → *Generate new private key*.
   Store it **outside the repo** (e.g. `~/keys/gcc-admin.json`). Never commit it.
3. Grant the role **without any key file**: Firestore console → Start collection `users` →
   Document ID = the User UID → fields `displayName` (string), `email` (string),
   `role` = `ADMIN` (string), `active` = `true` (boolean).
   Then sign in at `/staff/login` → Admin → Menu → **Import printed menu**.
   (A service-account key + `npm run seed:prod` / `set-role` also works, but isn't needed.)

### Other staff

Console → Authentication → Add user → copy the **User UID** → Admin → *Staff* → *Link a staff login*.
Deactivate by unticking *Active* (the rules lock them out immediately). Nobody can edit their own role.

### Deploy

```bash
npm run build
npx firebase deploy --only hosting,firestore --project the-green-cup-cafe
```

Then Admin → *Menu* → **Import printed menu**, and Admin → *QR code* → **Create QR** → *Print poster*.
The QR link uses the domain the admin page is opened on, so print it from the **deployed** site.

### App Check (recommended)

Create a reCAPTCHA v3 key for the hosting domain, register it in Console → App Check, put the
site key in `VITE_APPCHECK_RECAPTCHA_SITE_KEY`, rebuild, watch the metrics, then enforce for
Firestore. App Check reduces scripted abuse; it does not replace the rules.

## 4. Security model and limits of a no-backend design

- Guests sign in **anonymously**; their UID scopes which orders they can read. Clearing browser
  data loses access to past orders on that phone (the counter still sees them).
- Customers can only create `PLACED`/`UNPAID` orders for the **active** cafe QR token, with a name
  (2–40 chars) and order lines as one compact string (`cappuccino*2:milk-oat;nachos*1`) that the
  rules check with a single regex — ids + quantities only, max 20 lines × 4 choices. They can
  cancel their own order before it is confirmed. They can never set
  status, totals, payment fields or timestamps.
- **Pricing is verified by reception, in the staff browser.** Rules cannot price an arbitrary list
  of items, so the accept screen re-prices every order against the live menu and flags unknown,
  sold-out or invalid lines. This is a business control, not a tamper-proof server check.
- Payments: a `payments` doc and the order's `paidPaise` must change in the same batch (checked
  with `getAfter`). No card numbers, CVVs or UPI PINs are ever stored.
- Not solvable without a backend (documented, not hidden): rate-limiting order/request spam
  (mitigations: App Check, the secret QR token, “Pause ordering”, reception “Reject all”), and
  pushing WhatsApp messages.

## 5. Free-tier notes

Verify current numbers on <https://firebase.google.com/pricing> before launch — quotas change and
were not re-checked while building this. Design choices that keep usage low:

- Customers read **one** document for the whole menu (`publicMenu/current`, rebuilt on every admin
  edit) instead of ~80 item docs.
- Listeners are narrow and bounded (new / in-progress / to-settle orders, open requests) and
  unsubscribe on unmount; reports page through date ranges (max 2,000 docs per run).
- Firestore offline cache keeps the menu usable on flaky mobile data.

If a daily quota is exceeded, Firestore stops serving until the daily quota resets — orders would
fail until then. Watch usage in Console → Firestore → Usage.

## 6. Backups (Spark has no automatic backups)

```bash
export GOOGLE_APPLICATION_CREDENTIALS=~/keys/gcc-admin.json
npm run backup -- --prod                      # → backups/the-green-cup-cafe-<timestamp>.json
npm run restore -- --emulator backups/<file>.json   # rehearse on the emulator first
npm run restore -- --prod backups/<file>.json --yes
```

Run weekly (daily in busy periods) and copy the file somewhere off this laptop. Retention: export
then delete orders older than ~6 months to keep reports fast and storage small.

## 7. Deferred (needs a paid plan or provider — not faked)

WhatsApp order notifications, online payments, SMS, server-side pricing. Each needs a trusted
backend (Cloud Functions on Blaze or a small server) and an account with the provider; costs to be
estimated with the owner before building.
