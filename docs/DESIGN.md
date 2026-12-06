# DESIGN.md: Nubra SLBM Page & Lending Journey

Design system for the SLBM prototype (see `Nubra_SLBM_PRD.md` and `Nubra_SLBM_Tech_Stack.md`).
**Source:** the reference design brief's look (warm paper ground, sharp square geometry, IBM Plex pairing, one rare blue accent). Everything the reference states is kept as written. Anything I had to add for this product (status colours, in-app type scale, trust components) is marked **[added]** so you can tell what came from the reference and what is new.

---

## 1. Design idea

**"A ledger you can trust."** SLBM's problem is trust, not UI. The look is warm, plain and exact, like a printed statement: paper-coloured ground, black ink, square edges, monospaced figures that line up. No gloss, no rounded-friendly fintech softness. The rupee figures and the honest "what you give up" card are the heroes; colour is rare so that when it appears it means something.

Principles:
1. **Numbers in mono, claims in sans.** Every ₹ figure, quantity, date and fee sits in IBM Plex Mono so columns align and figures feel like arithmetic.
2. **Sharp and square.** 0px corners on every surface, control, button, input and tag. No pills, no soft shadows.
3. **Colour is rationed.** Neutral text and controls everywhere. The blue accent has one job (see §3.3). Status colours **[added]** appear only on order states.
4. **Tight sections, generous heroes.** Tight vertical rhythm between bands; real breathing room around the hero and the order ticket.
5. **Risk sits next to reward**, at equal visual weight.

---

## 2. Tokens

### 2.1 Colour (from reference starting values)

| Token | Value | Role |
|---|---|---|
| `--ground` | `#f4f1ea` | Page ground (paper) |
| `--ground-alt` | `#b9dbfd` | Alternate band ground (hero, process, FAQ) |
| `--ground-inverse` | `#141314` | Inverse band ground (logo row, testimonials, closing) |
| `--surface` | `#ebe8e2` | Inset cards, inputs, sheets |
| `--hairline` | `#d5d2cc` | Input borders and table rules only; **no section dividers** |
| `--text` | `#000000` | Primary text |
| `--text-2` | `#323232` | Secondary text |
| `--text-3` | `#4c4c4c` | Muted text |
| `--text-inverse` | `#fcfcfd` | Text on inverse ground and on buttons |
| `--accent` | `#0068ad` | Single recurring accent (§3.3) |
| `--action` | `#0f0f0e` | Primary button fill |
| `--action-label` | `#fcfcfd` | Primary button label |

**Status colours [added]** (the reference has none; the SLBM journey needs them for rejected, unmatched and matched states):

| Token | Text/icon on `--ground` / `--surface` | Tint for banner fill | Used for |
|---|---|---|---|
| `--status-error` | `#a61b1b` | `#f1dcd6` | F1 Order rejected, F4 shares unavailable |
| `--status-warn` | `#7a4a00` | `#efe2c4` | F2 Expired/unmatched, F3 Partial match |
| `--status-ok` | `#1f6b3a` | `#d9e8dc` | Matched, Active, fee credited |

Rule: status is **never colour alone**. Each pairs with an icon and a text label ("Rejected", "No borrower yet", "Matched").

### 2.2 Contrast notes (computed WCAG 2 ratios, approximate; verify with a tool at build)

| Pairing | Ratio | Verdict |
|---|---|---|
| `--text` on `--ground` | ≈ 19:1 | Pass |
| `--text-3` on `--ground` | ≈ 7.6:1 | Pass |
| `--accent` on `--ground` | ≈ 5.2:1 | Pass for text ≥ 16px |
| `--accent` on `--ground-alt` | ≈ 4.1:1 | **Fail for normal text. Never put accent text on the alt ground.** Use `--text` there |
| `--text-3` on `--ground-alt` | ≈ 6.0:1 | Pass |
| `--status-error` on `--ground` | ≈ 6.7:1 | Pass |
| `--status-warn` on `--ground` | ≈ 6.6:1 | Pass |
| `--status-ok` on `--ground` | ≈ 5.8:1 | Pass |

APCA Lc targets from the reference (Lc 75 body, Lc 60 larger content, Lc 45 display) must also be measured on rendered pairs; the status colours **[added]** have not been APCA-tested yet. Report WCAG 2 and APCA separately.

### 2.3 Typography

| Role | Face | Weights actually used | Notes |
|---|---|---|---|
| Display / headings | **IBM Plex Sans** | 500 (display), 600 (small headings) | Sans carries claims and headings |
| Body, figures, labels, buttons | **IBM Plex Mono** | 400 body, 500 labels/buttons | Reference sets body in Mono; use `font-variant-numeric: tabular-nums` |

Only name axes the faces carry: **weight** (and italic for Mono). There is no optical-size axis, so do not specify one. Load both from Google Fonts or self-host with a fallback stack: `"IBM Plex Sans", system-ui, sans-serif` and `"IBM Plex Mono", ui-monospace, monospace`.

**Scale (reference):** headline = **7 × body**.

| Token | 1440 px | 390 px | Use |
|---|---|---|---|
| `--fs-display` | 112px / line-height 0.98, weight 500, tracking −0.02em | 84px / 0.98 | Landing hero headline only; decide every line break by hand |
| `--fs-body` | 16px / 1.55 | 16px / 1.55 | Body, labels, buttons |

**In-app scale [added]** (the 7× display size is too large for ticket, status and list screens; keep it to the marketing landing hero):

| Token | Size | Use |
|---|---|---|
| `--fs-h1` | 40px / 1.05, Sans 500 | Section titles on the landing page |
| `--fs-h2` | 24px / 1.2, Sans 600 | Screen titles, card titles |
| `--fs-figure` | 32px / 1.1, Mono 500 | Hero ₹ earnings figure, earned-to-date |
| `--fs-small` | 13px / 1.4, Mono 400 | Captions, disclosures. **Minimum size; never smaller** |

At 390px, headlines must not orphan a word or break inside a name or figure. Check the thin Mono strokes at 16px on a phone; do not rely on contrast ratios alone.

### 2.4 Shape, spacing, layout

| Token | Value |
|---|---|
| Surface corner | `0px` |
| Control corner | `0px` (square buttons, inputs, checkboxes, chips) |
| Page width | Full width; content container `1440px` max |
| Page margin | `24px`, same on both sides at every width |
| Band padding, desktop | top `64px`, bottom `43px` |
| Band padding, mobile (≤390) | top `43px`, bottom `32px` |
| Section spacing | **Tight** (no extra gaps between bands beyond padding) |
| Section dividers | **None.** Grounds change instead of lines |
| Cards | **Inset**: `--surface` fill on `--ground`, no border, no shadow |
| Shadows | None at rest. If a sheet must lift (order ticket bottom sheet), use one light source (top-left) and one shadow value, `0 -8px 0 0 #00000014` |
| Hairlines | Only inside tables and input borders |

Section backgrounds follow the reference's **repeating palette**: a small set of grounds repeated, text and controls stay neutral across them.

---

## 3. Components

### 3.1 Buttons
- **Primary:** fill `--action`, label `--action-label`, Mono 500, 16px, padding `14px 24px`, square. Hover: fill `#2a2a28`. Active: fill `#000`. Disabled: fill `#8a8884`, label `#f4f1ea` + `aria-disabled`. Loading: label replaced by "Placing order…" with a static 3-dot indicator.
- **Secondary:** transparent fill, `1px --text` border, same type. Hover: `--surface` fill.
- **On inverse ground:** swap to `--text-inverse` fill with `--ground-inverse` label (reference: closing band uses inverted colours).
- **Focus (all controls):** `2px` solid `--accent` outline with `2px` offset (use `#fcfcfd` outline on inverse ground). Visible keyboard focus is mandatory.

### 3.2 Inputs [added]
Stepper (quantity in lots), tenure chips, fee toggle, consent checkbox.
- Fill `--surface`, `1px --hairline` border, square. Selected state: `2px --text` border plus a check glyph (not colour alone).
- Visible labels always above the field; placeholders are never the only label.
- Error: `--status-error` border, icon, and message in text below.
- Tenure presets are a square segmented control, three equal cells, recommended preset labelled "Recommended".

### 3.3 Accent usage (one job)
`#0068ad` marks **the one recommended choice on a screen** (the "Recommended" tag on tenure/fee, and the recommended plan marker). It also serves as the focus ring colour. It is not used for links, headlines, icons or decoration. Reference note: "Brand colour use: None" means the accent is not spread across headings or backgrounds.

### 3.4 Inset cards
`--surface` fill, 24px padding, no border. Used for: Safety card, "Earn / Give up" card, eligible stock rows, order summary, My Lending items.

### 3.5 Status banner [added]
Full-width inside the screen, square, tint fill from §2.1, 1px bottom rule in the status colour is **not** used (no dividers). Left icon, bold Sans 600 title, Mono body, one primary action and one text action. Examples: F1 "Order rejected: 12 of your 100 shares are pledged" + **Adjust to 88 shares**; F2 "No borrower yet. This is normal." + **Lower fee to 1.4%**.

### 3.6 Order status timeline [added]
Vertical, square nodes (not circles), connected by a 2px `--text` line: Submitted → Pending → Matched → Active. Completed nodes filled `--text`; current node `--surface` with 2px border and a "now" label; failed node uses the status colour plus an icon.

### 3.7 Figures and tables
All ₹ values, quantities, dates and fee % in Mono with tabular numerals, right-aligned in columns. Earnings always show as a **range** with an "estimate, not guaranteed" label and a data timestamp.

### 3.8 Menu / navigation
Header: wordmark left, 4 links, primary action right. At narrow widths a square "Menu" button opens a full-width list. Sticky header uses `--ground`, no shadow, no bottom rule.

---

## 4. Imagery

The reference calls for **photos, full bleed** across the page and a **screenshot in a browser frame** in the hero.
- **Hero:** a real screenshot of the SLBM landing page / order ticket in a square-cornered browser frame (thin `--text` frame, three square dots), on the `--ground-alt` band.
- **Features rows:** full-bleed photography **or** product screenshots. **No photos are supplied, and none should be invented or generated to look real.** Use clearly labelled placeholder panels (`--surface` fill, caption "Placeholder: photo to come") or screenshots of the prototype itself. Honest placeholders beat stock imagery that implies fake customers.
- **Logo cloud:** six marks under a caption, one cap height, one treatment (monochrome `--text-inverse` on inverse ground). **No real partner logos are available.** Use neutral text-wordmark placeholders and label them as placeholders; do not imply endorsement by exchanges or depositories.
- Avatars in testimonials are placeholders; mark all testimonial copy and names as **fictional sample content**.

---

## 5. Page map for the SLBM landing page

Follows the reference section order and grounds. Copy comes from PRD §2.4 (FR2).

| # | Section | Ground | Arrangement | SLBM content |
|---|---|---|---|---|
| 1 | Header | `--ground` | Wordmark, 4 links (Holdings, SLBM, My Lending, Help), primary action "Start lending" | |
| 2 | Hero | `--ground-alt` | Text + 2 actions left, large browser-framed screenshot right; key numbers below | Headline in display type, e.g. **"Earn a fee on shares you already hold."** Actions: "See my eligible shares" / "How it works". Trust caption. Key numbers (illustrative, labelled): est. earnings on your holdings, tenure, shares stay yours |
| 3 | Logo cloud | `--ground-inverse` | One row, caption | "How lending is settled" with 6 placeholder marks (exchange / clearing / depository / broker, as text placeholders) `[VERIFY]` |
| 4 | Features | `--ground` | 3 image+text rows, sides swap | (1) Your numbers first: personalised earnings estimator; (2) Risk next to reward: earn-vs-give-up card; (3) Three decisions only: order ticket with defaults |
| 5 | Process | `--ground-alt` | 3 connected steps with numbers | You lend → Borrower pays a fee → Shares return to you |
| 6 | Testimonials | `--ground-inverse` | 1 large quote + 2 smaller | **Fictional sample quotes**, labelled as such |
| 7 | Pricing | `--ground` | 3 plans, recommended marked with accent tag | Lending charges / tenure tiers `[VERIFY pricing]`; if charges are one flat fee, repurpose as the 3 tenure options (1 / 2 / 3 months) with the recommended one tagged |
| 8 | FAQ | `--ground-alt` | 6 accordions, multi-open | Is it safe? What do I give up? What if no one borrows? Can I get shares back? How is it taxed? Who is the borrower? |
| 9 | Closing | `--ground-inverse` | Full-width banner, title + 2 actions in one row, inverted buttons | "Put idle shares to work." |
| 10 | Footer | `--ground` | Company details, 3 link columns, social links, copyright, risk note | SLBM risk disclosure and "estimates are not guaranteed" |

Consecutive bands must not share the same arrangement unless they are a series (the 3 feature rows and the 3 steps are a series; they are not adjacent). Empty ground must always be answered by something across from it.

---

## 6. In-app journey screens [added]

The reference describes a marketing page; the case needs the order journey. These apply the same system at 390px width.

| Screen | Ground | Key treatment |
|---|---|---|
| Holdings | `--ground` | Rows are inset cards; "Earn on idle shares" chip is square, `--surface` with `1px --text` border |
| SLBM landing (mobile) | Stack of §5 bands | Hero headline at 84px; shorten to ≤ 3 lines with hand-set breaks |
| Order ticket (bottom sheet) | `--surface` sheet over dimmed `--ground` | 3 inputs max; **live summary card** in Mono: shares locked, est. earnings range, lock-in end, "You can't sell these meanwhile" |
| Review + consent | `--ground` | Plain-language summary; required checkbox; primary button disabled until checked |
| Order status | `--ground` | §3.6 timeline; "What happens next" inset card |
| F1 Rejected | `--ground` + error banner | §3.5; one-tap fix button prefilled |
| F2 Expired/unmatched | `--ground` + warn banner | Neutral wording: market state, not an error; fee suggestion with new ₹ estimate |
| F3 Partial match | `--ground` + warn banner | "60 of 100 matched" as a two-bar quantity strip (square) |
| My Lending | `--ground` | Tabs as square segmented control: Active / Pending / Closed |

---

## 7. Motion

Static is valid. Use motion only for orientation and feedback:
- Bottom sheet slides up 200ms ease-out; status timeline node fills 150ms.
- No continuous or looping effects. No entry animation that suppresses hover, press or focus feedback.
- `prefers-reduced-motion`: disable slides and fills; show the finished state instantly.

---

## 8. Accessibility checklist

- WCAG AA at all sizes and states; APCA Lc 75 for body, Lc 60 larger content, Lc 45 display. Measure rendered pairs, report both instruments separately.
- Visible focus on every control (§3.1). Full keyboard path through ticket and consent.
- Status never by colour alone; icons and text labels present.
- Minimum text 13px; body 16px; tap targets ≥ 44px tall.
- Same 24px margin both sides at all widths; no horizontal scroll.
- Selection, caret, scrollbar and link underline are set deliberately: selection `#0068ad` fill with `#fcfcfd` text (contrast ≈ 5.6:1); links underlined 1px offset 3px; caret `--text`; scrollbar thumb `#4c4c4c` on `--surface` track (native fallback acceptable).
- Numeric columns right-aligned with tabular figures.
- Honest placeholders: fictional data, quotes, logos and estimates are labelled as such.

---

## 9. CSS variables (drop-in)

```css
:root {
  --ground: #f4f1ea;
  --ground-alt: #b9dbfd;
  --ground-inverse: #141314;
  --surface: #ebe8e2;
  --hairline: #d5d2cc;

  --text: #000000;
  --text-2: #323232;
  --text-3: #4c4c4c;
  --text-inverse: #fcfcfd;

  --accent: #0068ad;
  --action: #0f0f0e;
  --action-label: #fcfcfd;

  /* added for the SLBM journey */
  --status-error: #a61b1b;  --status-error-tint: #f1dcd6;
  --status-warn:  #7a4a00;  --status-warn-tint:  #efe2c4;
  --status-ok:    #1f6b3a;  --status-ok-tint:    #d9e8dc;

  --font-display: "IBM Plex Sans", system-ui, sans-serif;
  --font-body: "IBM Plex Mono", ui-monospace, monospace;

  --fs-body: 16px;
  --fs-display: 112px;
  --margin: 24px;
  --radius: 0;
}
@media (max-width: 480px) {
  :root { --fs-display: 84px; }
}
body {
  background: var(--ground);
  color: var(--text);
  font-family: var(--font-body);
  font-size: var(--fs-body);
  line-height: 1.55;
  font-variant-numeric: tabular-nums;
}
h1, h2, h3 { font-family: var(--font-display); font-weight: 500; }
*, *::before, *::after { border-radius: 0; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```

Tailwind: map the same tokens in `tailwind.config` (`colors`, `fontFamily`, `borderRadius: { DEFAULT: '0' }`) and set `rounded-none` as the global default so shadcn/ui components don't reintroduce rounded corners.

---

## 10. How to use this with the prototype prompt

Paste this at the top of the Lovable/Bolt prompt from PRD §5.2:

```text
Follow DESIGN.md exactly: warm paper ground #f4f1ea, alt band #b9dbfd, inverse band
#141314, text #000/#323232/#4c4c4c, one accent #0068ad used only for the recommended
option and focus rings, buttons #0f0f0e with #fcfcfd labels. IBM Plex Sans (weight 500)
for headings, IBM Plex Mono for body, all rupee figures and dates (tabular numerals).
Landing hero headline 112px desktop / 84px mobile; in-app screens use the smaller scale.
0px corners everywhere (override shadcn defaults with rounded-none), square buttons,
inset surface cards (#ebe8e2), no section dividers, no shadows at rest. Status states
use text + icon + tinted banner (error #a61b1b, warn #7a4a00, ok #1f6b3a).
Use labelled placeholders for any photo, logo, avatar and testimonial; never invent
real-looking customers.
```

---

## 11. Open items

1. Confirm the Nubra wordmark/logo asset; none is provided, so use a text placeholder until supplied.
2. Status colours and the in-app type scale are **additions** to the reference. Confirm they're acceptable, then run the APCA check.
3. Decide whether Pricing is real (charges) or repurposed as tenure options `[VERIFY pricing]`.
4. Replace all placeholders (photos, logos, quotes) before any external sharing.
