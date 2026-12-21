# sealanco.blog

**Linux, código e liberdade.** The personal blog of [Sérgio A. A. Coutinho](https://github.com/sealanco) — a 45-year-old GNU/Linux user from Portugal, writing about GNU/Linux, Emacs, Bash, GNU, C, Python, open source and the craft of programming.

A fast, dark, responsive static blog built with [Astro](https://astro.build). No trackers, no cookies, no database, no runtime to patch.

## Highlights

- **Dark, editorial design** — hand-written CSS, self-hosted variable fonts (Space Grotesk, Newsreader, JetBrains Mono), procedural cover art, subtle motion and a terminal-inspired hero.
- **Responsive everywhere** — built for phones, tablets, laptops and desktops, with reduced-motion and keyboard-accessibility support.
- **Markdown posts** — one file per post in `src/content/posts/`, validated frontmatter, draft support, reading time, tags and related posts.
- **Easy publishing** — `pnpm new "Post title"` scaffolds a ready-to-edit post.
- **Built-in search** — a lightweight client-side index (`/search.json`) with a `Ctrl K` / `⌘ K` search dialog. No third-party service.
- **Reading experience** — table of contents with scroll spy, reading-progress bar, copy-code buttons, copy-link button, previous/next navigation and related posts.
- **Publishing plumbing** — RSS feed, sitemap, robots.txt, canonical URLs, Open Graph/Twitter metadata, social preview image, favicons and web manifest.
- **License** — writing under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), code snippets and site source under [MIT](LICENSE-CODE).

## Quick start

Requires Node.js 20.3+ (Node 22 recommended) and [pnpm](https://pnpm.io) 9.

```bash
pnpm install
pnpm dev
```

Open <http://localhost:4321/blog/>. The blog is served under `/blog/` because that is the GitHub Pages project-site path.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the development server with hot reload at `/blog/` |
| `pnpm build` | Build the production site into `dist/` |
| `pnpm preview` | Preview the production build locally |
| `pnpm check` | Run Astro's TypeScript/diagnostics check (after `pnpm add -D @astrojs/check typescript`) |
| `pnpm new "Title"` | Create a new post in `src/content/posts/` |
| `pnpm og` | Regenerate `public/og.png` and the PNG icons from the SVG definitions |

## Writing a new post

```bash
pnpm new -- "Why I still love Make"
```

That creates `src/content/posts/why-i-still-love-make.md`, pre-filled with valid frontmatter and a small skeleton. Edit the file, run `pnpm dev`, and it is live in the preview.

More examples:

```bash
# With tags, a custom description and a custom slug
pnpm new -- "Emacs completion, part 2" \
  --slug emacs-completion-part-2 \
  --tags emacs,programming \
  --description "A follow-up on Vertico, Consult and keeping completion boring."

# Start as a hidden draft, schedule a date, or feature it on the homepage
pnpm new -- "A post for next month" --draft --date 2027-01-15
pnpm new -- "My best post" --tags c,linux --featured
```

Or simply add a Markdown file yourself:

```markdown
---
title: "My new post"
description: "One or two sentences that appear on cards, in search and in RSS."
pubDate: 2026-12-21
tags: [emacs, linux, programming]
# updatedDate: 2026-12-28   # optional
# featured: true            # optional — shown in the homepage "Start here" slot
# draft: true               # optional — hidden from the site until removed
---

Your post starts here. Use normal Markdown. Fenced code blocks get syntax
highlighting and a copy button automatically.
```

### Frontmatter reference

| Field | Required | Notes |
| --- | --- | --- |
| `title` | yes | 3–140 characters. Used for the page title, cards, RSS and search. |
| `description` | yes | 20–320 characters. Used for cards, meta description, social previews, RSS and search. |
| `pubDate` | yes | `YYYY-MM-DD`. Posts are ordered newest first. |
| `tags` | yes | 1–6 lowercase tags, e.g. `[emacs, linux]`. The **first tag** determines the post's primary topic, colour and cover art. |
| `updatedDate` | no | `YYYY-MM-DD`. Shown in the article header and sitemap. |
| `featured` | no | `true` puts the post in the homepage "Editor's pick" slot. |
| `draft` | no | `true` hides the post from pages, RSS, sitemap and search. |

Built-in topics with their own colour, glyph and topic page: `linux`, `emacs`, `bash`, `gnu`, `c`, `python`, `open-source`, `programming`. Any other tag still works: it automatically gets a generated color, glyph and its own page under `/topics/<tag>/`.

### Markdown and components

- Write standard Markdown (GFM tables, lists, images). Code fences are highlighted at build time with the Vesper theme.
- Use `##` and `###` headings; they are collected into the article's table of contents automatically.
- Use `> **Label.** Text…` for callout-style notes powered by styled blockquotes.
- Internal links inside posts should be relative (`../../writing/`) or point to the deployed `/blog/...` path so they keep working with the base path.
- Cover images are generated procedurally from the primary tag — no image upload is needed for a normal post.

## Project structure

```text
blog/
├── .github/workflows/deploy.yml   # Build and deploy to GitHub Pages
├── public/                        # Static assets: favicons, og.png, manifest
├── scripts/
│   ├── generate-og.mjs            # Social card + PNG icon generator
│   └── new-post.mjs               # `pnpm new` scaffolding script
├── src/
│   ├── components/                # Header, Footer, SearchModal, CoverArt, cards…
│   ├── content.config.ts          # Post collection schema (Zod)
│   ├── content/posts/             # ← Your Markdown posts live here
│   ├── layouts/
│   │   ├── BaseLayout.astro       # Fonts, CSS, header/footer, search, reveal
│   │   └── PostLayout.astro       # Article header, TOC, prose, pager, related
│   ├── lib/
│   │   ├── posts.ts               # Sorting, dates, reading time, base-aware href()
│   │   ├── site.ts                # Site metadata, author, nav, licenses
│   │   └── topics.ts              # Topic colours, glyphs, blurbs, fallbacks
│   ├── pages/
│   │   ├── index.astro            # Homepage
│   │   ├── writing/               # Archive + [slug].astro article pages
│   │   ├── topics/                # Topic overview + [tag].astro pages
│   │   ├── about.astro, license.astro, 404.astro
│   │   ├── rss.xml.js, sitemap.xml.ts, robots.txt.ts, search.json.ts
│   ├── styles/                    # global.css, home.css, pages.css
│   └── content/posts/…            # Eight starter articles
├── astro.config.mjs               # site/base, Shiki theme, trailing slashes
├── package.json, pnpm-lock.yaml
├── LICENSE                        # CC BY-SA 4.0 (writing)
└── LICENSE-CODE                   # MIT (code snippets & site source)
```

## Configuration

Edit `src/lib/site.ts` for the site name, author, tagline, description, GitHub/repository links and licenses. Edit `src/lib/topics.ts` to change topic names, descriptions, colors, glyphs or terminal commands.

### Base path and site URL

By default the site is configured for GitHub Pages at:

- `site`: `https://sealanco.github.io`
- `base`: `/blog`

You can override both at build time:

```bash
SITE_URL=https://blog.example.com BASE_PATH=/ pnpm build
```

- If you move the repo to `sealanco.github.io`, use `BASE_PATH=/`.
- If you attach a custom domain, set `SITE_URL=https://your.domain` and `BASE_PATH=/`, add `public/CNAME` containing the domain, and update the deployment workflow if needed.
- Internal links in Astro components use the `href()` helper from `src/lib/posts.ts`, so they follow `base` automatically. Markdown posts are the one exception: prefer relative links or update hard-coded `/blog/` paths if you change the base.

## Deployment

`.github/workflows/deploy.yml` builds the site with pnpm and deploys `dist/` to GitHub Pages on every push to `main` (and on manual dispatch).

One-time setup on GitHub:

1. Push the repository to GitHub.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` or run the **Deploy to GitHub Pages** workflow manually.
4. The site appears at <https://sealanco.github.io/blog/>.

## License

- **Writing** (all posts and editorial content): [Creative Commons Attribution-ShareAlike 4.0 International](LICENSE) — see <https://creativecommons.org/licenses/by-sa/4.0/>.
- **Code** (snippets in posts and the site's source code): [MIT](LICENSE-CODE).

Attribution example: “Article title” by Sérgio A. A. Coutinho, licensed under CC BY-SA 4.0. Changes were made.

## Colophon

- [Astro](https://astro.build) 5 — static site generator (MIT)
- [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk), [Newsreader](https://fonts.google.com/specimen/Newsreader), [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) — self-hosted via Fontsource (SIL OFL 1.1)
- [@astrojs/rss](https://docs.astro.build/en/guides/rss/) — feed generation
- Sharp — OG image and icon generation
- No analytics, no cookies, no third-party requests.
