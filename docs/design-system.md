# Design system

One dark world: a black night sky, mist-white type, and a violet accent
taken from the Milky Way band. Everything is quiet; colour and motion are
rare, so they mean something when they appear.

Brand constraints (what must stay true) live in `.cursor/rules/bibeka.mdc`.
This page explains the system that implements them.

## Principles

1. **Subtle above all.** Dim, small and slow by default. Nothing competes with
   the name on the landing page.
2. **Night, not grey.** Neutrals are mist (a cool blue-white) at an opacity,
   never flat greys, so every surface carries the sky's tint.
3. **Violet means "this responds".** The accent marks interaction: hover,
   focus, the current carousel dot, the copied state. It is not decoration.
4. **One easing curve.** Everything eases out with the same exponential curve;
   only duration varies.
5. **Readable when it matters.** Quiet still has to pass contrast: anything a
   person must read uses tertiary text or brighter.

## Tokens

Source of truth: `styles/tokens.json`. Regenerate the CSS after editing:

```sh
npm run tokens   # writes styles/tokens.css (do not edit that file by hand)
```

`app/layout.tsx` loads `tokens.css` before `globals.css`. Three layers:

| Layer | Prefix | Use |
|---|---|---|
| Primitive | `--primitive-*` | Raw values. Use directly only for decorative art (sky, glows, gradients) via `rgba(var(--primitive-rgb-*), a)`. |
| Semantic | `--color-*`, `--text-*`, `--motion-*`, `--radius-*`, `--target-*` | What UI styles reach for. |
| Component | `--card-*`, `--button-*`, `--foot-link-*`, `--focus-ring-*` | One component's decisions, so they change in one place. |

### Colour

| Token | Value | Use |
|---|---|---|
| `--color-bg` / `--color-fg` | #000 / #fff | Page, headings |
| `--color-text-primary` | mist 90% | Values, important text |
| `--color-text-secondary` | mist 75% | Body copy, notes |
| `--color-text-tertiary` | mist 55% (~5:1) | Labels, meta, quiet links. Floor for readable text |
| `--color-text-faint` | mist 30% | Separators and ornaments only |
| `--color-border-subtle` / `default` / `strong` / `control` | mist 14 / 22 / 32 / 65% | Card edge / card / hover / button outline |
| `--color-surface-raised` / `hover` | mist 3 / 6% | Card fill / hover fill |
| `--color-accent-default` / `strong` | violet / 90% | Active marks, copied state |
| `--color-accent-border` / `soft` / `wash` | violet 50 / 12 / 6% | Hover border / hover fill / faint hover fill |
| `--color-accent-selection` | violet 35% | `::selection` |
| `--color-focus` | violet 80% | Focus rings |
| `--color-danger` | #fca5a5 | Errors |

### Type

Font: `--font-sans` (Helvetica Neue, Helvetica, Arial; system only, no font
files). Display sizes are fluid and stay with their components: the name
(`min(27vw, 30vh)`, uppercase, -0.04em) and page titles
(`clamp(32px, 6vw, 48px)`).

| Token | Size | Use |
|---|---|---|
| `--text-micro` | 11px | Labels (uppercase, tracked 0.1em+), meta, foot links |
| `--text-caption` | 13px | Badges, chips |
| `--text-body-sm` | 14px | Default UI text, notes |
| `--text-body` | 16px | Small card titles |
| `--text-lede` | 18px | Intro paragraphs, card titles |
| `--text-title` | 22px | Featured card titles |

### Space, radius, motion

- **Space:** 4px base (`--primitive-space-1` … `-16`: 4, 8, 12, 16, 20, 24,
  32, 40, 56, 64). Tight inside a group, generous between groups.
- **Radius:** `--radius-control` 8px (buttons), `--radius-card` 16px (cards),
  `--radius-pill` (badges, chips). Small inline hit areas use 4–6px.
- **Motion:** `--motion-ease` (`cubic-bezier(0.22, 1, 0.36, 1)`) with
  `--motion-fast` 0.3s (small feedback), `-base` 0.4s (cards), `-slow` 0.5s
  (links, icons), `-slower` 0.7s (carousel cross-fade). Sky drift and the name's
  shine are long, authored loops. Everything honours `prefers-reduced-motion`.
- **Targets:** `--target-min` 44px for links and buttons; carousel dots use a
  24px hit area around a 6px mark.

### Breakpoints

CSS variables cannot be used in media queries, so these are fixed values:

| Width | What changes |
|---|---|
| ≤ 640px | Wide-only sky icons hidden |
| ≤ 600px | Cards and carousel go to one column (also in `ProjectCarousel.tsx`) |
| ≥ 600px | Bank QR sits beside the details |
| ≤ 560px | Foot shows short labels, no dot separators |
| ≤ 480px | Support page padding tightens |
| ≤ 380px | Foot links tighten further |

## Components

States follow one pattern: rest is quiet, hover/focus lifts toward violet,
focus always shows a visible ring (`--focus-ring-*`).

| Component | Rest | Hover / focus | Notes |
|---|---|---|---|
| **Foot link** (`.foot__email`) | `--foot-link-color`, 11px, tracked 0.14em, outline icon at 70% | text white, icon 100% | 44px tall. Icons: 16px grid, 1.25 stroke |
| **Card** (`.pcard`) | `--card-bg`, `--card-border`, `--card-radius` | `--card-hover-bg`, `--card-hover-border`, lifts 2px | Whole card is the link (`::after` overlay). Featured cards add a violet wash and a soft glow |
| **Button** (`.support-button`) | transparent, `--button-border`, `--button-radius` | `--button-hover-bg` | Disabled: 60% opacity, `wait` cursor |
| **Copy value** (`.bank__copy`) | value + copy icon at 40% | accent-soft fill, icon 85% | Copied: violet check + "Copied" for 1.6s, announced politely |
| **Carousel** (`.pcarousel`) | 2-up (1-up ≤ 600px), auto every 5s | pauses on hover/focus | Dots: current is a 16px violet bar. Pause button. Still under reduced motion |
| **Badge** (`.support-badge`) | pill, caption, violet hairline | none | Status only (Archived, Coming soon) |
| **Music player** (`.mplayer`, `.mdisc`) | `--player-*`: pill, dusk glass, blurred album-art wash, CD-style art, rounded-square violet play button, flat track | playing: button morphs to a circle, art spins, played track becomes a moving wave | In the page at the top right of the column, not floating. Minimizes to a 44px spinning CD. Reduced motion: no spin, wave or morph |
| **Section label** (`.support-eyebrow`) | micro, uppercase, tracked | none | Groups lists inside a section; never above a page heading |

## Rules

- Use semantic or component tokens in UI styles. Raw `rgba(...)` is for the
  sky and glows only.
- New neutral? Pick the nearest existing step; add a token only when a real
  role is missing, and add it to `tokens.json`, not `globals.css`.
- Icons are drawn SVG in one family: 16px grid, 1.25 stroke, round caps.
  No emoji or Unicode stand-ins.
- No new fonts, no light theme, no gradient text outside the name.
- Check `node <design-system skill>/scripts/validate-tokens.cjs --dir styles`
  after style changes; it should report no violations.
