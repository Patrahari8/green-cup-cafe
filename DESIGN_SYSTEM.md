# Green Cup design system

Live version: run the app and open **`/design-system`** — every swatch and component there is
the real token/component the app uses.

## Principles

1. **The logo leads.** The engraved badge from the printed menu is the hero, recoloured into the
   forest green of the Instagram identity.
2. **Menu paper for reading, forest for action.** Long lists sit on the cream "paper" of the
   printed menu; green is reserved for actions, highlights and brand bands.
3. **Borrow from the printed menu.** Dotted price leaders, sepia line illustrations, letter-spaced
   labels (`O U R  M E N U`) and the VEG mark all come from the PDF. Menu sections use a centred
   italic terracotta title between fine fading rules, with the section's line drawing above.
4. **Calm and legible.** Large touch targets (≥ 44 px), body text ≥ 4.5:1 contrast, minimal motion
   (respects `prefers-reduced-motion`).

## Logo

| File | Use |
| --- | --- |
| `public/images/logo/logo-forest.webp` | Default — forest engraving on a cream disc, for paper/light surfaces |
| `public/images/logo/logo-cream.webp` | Cream engraving on a forest disc — hero bands, kitchen (dark) screen, app icon |
| `public/images/logo/logo-classic.webp` | Original grey engraving — monochrome print |

All three are generated from page 1 of `FINAL GCC MENU.pdf` (300 dpi render, duotone recolour,
circular disc mask). Clear space: ¼ of the logo width. Don't stretch, rotate, outline or add effects.
When the owner supplies the original vector/PNG logo, replace these files and keep the names.

## Colour tokens (`src/index.css` → `@theme`)

| Token | Hex | Role |
| --- | --- | --- |
| `forest-900` | `#163319` | Deepest shade |
| `forest-800` | `#1F4423` | Logo ink, hero band, `green-deep` |
| `forest-700` | `#24502A` | **Primary** (`green`) — buttons, active tabs |
| `forest-600` | `#2F6B34` | Hero glow, hover |
| `sage-300` | `#A9C29A` | Secondary text on forest |
| `sage-100` | `#E2EADB` | Tints, selected states (`green-tint`) |
| `cream` | `#F7F2E8` | Logo disc, text on forest |
| `paper` | `#EFE8DE` | App background — sampled from the menu PDF |
| `paper-deep` | `#E4D9CA` | Desktop backdrop |
| `card` | `#FBF8F3` | Cards, inputs |
| `line` | `#DDD2C4` | Borders |
| `ink` / `ink-soft` / `ink-faint` | `#1E1B17` / `#5E5448` / `#6F6558` | Text (14.1 / 6.1 / 4.7 : 1 on paper) |
| `sepia` | `#A88B6C` | Line art, icons |
| `coffee` | `#6B4A2E` | Warm accent, sparingly |
| `terracotta` | `#A5552F` | Poster/hero headlines — “Hungry? Thirsty?” (4.5:1 on cream) |
| `veg` | `#007F00` | VEG mark only |
| `amber` / `danger` | `#8A5409` / `#A23B2A` | Waiting / errors (≥ 5:1 on their tints) |

Measured contrast: white on forest-700 **9.3:1**, cream on forest-800 **9.9:1**, ink on paper **14.1:1**.

## Typography

| Family | Use |
| --- | --- |
| **Fraunces** (variable, + italic) | Headlines, item names, prices, order references |
| **Marcellus** caps, `letter-spacing: .32em` (`.caps-title`) | Section titles, echoing the printed menu |
| **DM Sans** (variable) | UI and body text |

Fonts are self-hosted through `@fontsource` (no Google Fonts requests). The printed menu uses
commercial Canva fonts (The Seasons, EDLavonia, Loubag); these open-licence families are the
closest legal equivalents.

## Components (`src/components`, utilities in `src/index.css`)

- Buttons: `btn-primary`, `btn-secondary`, `btn-ghost`, `btn-danger` (rounded-full, 46 px tall).
- `ConfirmButton` — two-tap confirmation for money and destructive actions.
- `card`, `field`, `label`, `chip`, `leader` (dotted price leader), `caps-title`, `paper-texture`.
- `Logo`, `VegMark`, `QuantityStepper`, `OrderStatusBadge`, `PaymentBadge`, `Modal` (bottom sheet
  on phones), `EmptyState`, `Spinner`, `OfflineBanner`, `Toaster`.

## QR poster (`/#/qr`)

One QR for the whole cafe, after the owner's “Garden Arch” reference: forest frame, cream arch,
forest logo, the menu's line “Crafted for your perfect food experience”, **Hungry? Thirsty?**
(terracotta) **Both?** (forest), “Our Menu”, a forest-on-cream QR (9.4:1, verified to decode),
“Scan · Choose · Order”, and “Pay at the counter · Cash · UPI · Card”. Sized in container units
so the preview prints edge-to-edge on A5.

## Illustration

Only the menu's own sepia line art (`public/images/illustrations/*`): beans, iced coffee, mojito,
sandwich, pasta, bread, juice, flowers, coffee stain. They stand in for item photos until real
photos exist (`public/images/menu/`). Don't recolour them green.

## Voice

Warm, short, local — like the person at the counter.
"Ready — it will be at your table shortly." not "Order status updated to READY."
