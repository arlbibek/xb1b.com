# Architecture

## Stack

- Next.js App Router (static-friendly personal site)
- React 19
- Tailwind CSS for utility classes on error/404 surfaces
- Custom CSS for the landing composition (viewport lock, glow layers, name scale)

## Structure

- `app/` — routes only. Root `/` is the landing page. Shared layout, 404, and error UI live here.
- `components/LandingFloatingIcons.tsx` — server-rendered sky: one static layer of point stars plus ~80 tool/technology icons that drift and twinkle. Animation is pure CSS; there is no client JS on the landing.
- `lib/landing-floating-icons.ts` — the icon list (only tools from `bibek - skills.md`; Simple Icons plus four authored marks in `components/icons/`), each with a magnitude (1 = few large bright stars, 3 = many faint ones), and the seeded placement/twinkle config.
- `components/FootLinks.tsx` — the foot of the page: Projects and Support links.
- `app/(listen)/` — route group for /projects, /support and /ne/support (URLs unchanged). Its layout mounts `components/MusicPlayer.tsx`, so the song keeps playing while moving between those pages; the landing sits outside the group and still ships no client JS.
- `components/MusicPlayer.tsx` — compact music pill at the top right of the page column (part of the page, scrolls with it; `.listen` in the layout is the scroll container): The Kinks' "Supersonic Rocket Ship" via the YouTube IFrame API at volume 12/100, looping. The YouTube player is a 200x200 invisible iframe (YouTube won't play smaller ones); if the first upload refuses embedding it falls back to other uploads of the song. It tries to start on load; browsers block sound until the visitor interacts with the site, so then it starts on the first tap or key press. The chevron minimizes it to a CD that spins while playing (remembered for the session); tapping the CD brings the pill back.
- `app/(listen)/projects` — the full projects list (`components/support/Projects.tsx`); /support shows the same projects as a carousel. /contact redirects to the email at the foot of /support.
- `lib/site.ts` — the single source of facts about the site and its owner (title, description, summary, expertise, projects, email). Metadata, JSON-LD, `llms.txt` and the foot links all read from it.
- SEO / GEO: `app/layout.tsx` holds the metadata; `app/page.tsx` emits JSON-LD (WebSite, ProfilePage, Person, the two projects) and one screen-reader-only summary paragraph; `app/sitemap.ts`, `app/robots.ts` and `app/llms.txt/route.ts` generate `/sitemap.xml`, `/robots.txt` (AI crawlers allowed by name) and `/llms.txt`.
- `styles/globals.css` — landing visual system (black night sky, left-to-right Milky Way lavender band, sky drift/twinkle keyframes, project links, Helvetica Neue stack, viewport sizing).
- `public/` — static assets: favicon and app icons generated from the profile portrait (`images/bibek.webp`), social card (`images/og.png`), web manifest.
- `next.config.js` — short-link redirects (`/github`, `/resume`, etc.).

## Key decisions

- **No database.** The support page has a server endpoint for Turnstile verification and private bank details; the landing remains static. Do not introduce a data store without an explicit product decision.
- **Landing and support.** The landing stays viewport locked. /support and /ne/support are scrollable support pages; /api/support verifies human access. Other former routes (projects, echo, click) were removed.
- **Viewport-fit landing.** The page uses `100dvh` / `100svh` with `overflow: hidden` so it never scrolls on any screen size.
- **Name-first.** Typography fills most of the viewport. Brand is the entire composition; everything else stays quiet.
- **Icons as stars.** Each icon rests almost dark, then slowly lights up and goes out on its own clock (negative animation delays, so they never pulse in unison). Placement is seeded best-candidate sampling: irregular like a sky, never clumped, identical on server and client. The sky is masked by an ellipse that tracks the name's footprint, so icons never sit over the type.
- **Projects as two named stars.** Small letterspaced links at the bottom centre; a one-line description appears on hover/focus, and sits permanently under the name on touch devices (`@media (hover: none)`). They link out to subdomains — no `/projects` route.
- **Font.** Helvetica Neue is proprietary and not redistributed. The site uses the system stack `"Helvetica Neue", Helvetica, Arial, sans-serif` so Apple devices get Neue and others fall back cleanly.
