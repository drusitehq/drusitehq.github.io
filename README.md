# drusite.dev

The website for [Drusite](https://github.com/drusitehq/drusite), served at
[drusite.dev](https://drusite.dev) by GitHub Pages. The documentation is a separate site,
[docs.drusite.dev](https://docs.drusite.dev), built from the `docs/` folder of the app's repository.

One page, built with [Astro](https://astro.build) as static HTML and CSS: no analytics, cookies or
web fonts, and nothing loaded from another site. JavaScript is only for:

- what moves: the hero's board, whose cards can be dragged, the crystals under it, the line drawings,
  which answer the pointer, and the cards further down;
- the header's highlight, which rests on the section being read;
- picking out the reader's own system in the downloads, which never leaves their browser;
- the copy buttons.

Without it the page reads the same, and the hero's button leads to all the downloads. The band
under the hero and the screenshot tour are CSS, the tour scroll-driven where the browser has it. Everything stands still for readers who ask for
reduced motion.

## Working on it

```bash
npm ci
npm run dev       # http://localhost:4321, reloading as you edit
npm run build     # type-checks, then builds dist/
npm run preview   # serves dist/
```

| What | Where |
|---|---|
| The page | `src/pages/index.astro` |
| Header, footer, `<head>` | `src/layouts/Base.astro`, with `src/lib/header.ts` for the header's highlight |
| The hero's board | `src/components/Board.astro` and `src/lib/board.ts`, with [Motion](https://motion.dev). It lies over the same board in `board-light.webp` and `board-dark.webp`: change them together |
| The hero's crystals | `src/components/Bed.astro` and `src/lib/bed.ts`, with [p5.js](https://p5js.org). It's large (133 KB compressed), so it loads after the page has |
| Keeping p5.js off a CDN | `quiet-p5.mjs` |
| The download button and cards | `platforms` in `src/pages/index.astro`; `src/lib/system.ts` tells which system the reader is on, `src/lib/downloads.ts` moves them |
| The server's commands | `src/components/Recipe.astro`, with `src/lib/copy.ts` for the copy buttons. They're the docs' own commands: change them together |
| Logos of systems and tools | `src/components/Logo.astro` ([Simple Icons](https://simpleicons.org), CC0) |
| The drawings beside the features | `src/components/Figure.astro`, from [Hairline](https://hairline.lucasmarkes.com) |
| The crystals above the footer | `src/components/Crystals.astro`, drawn by `src/lib/crystals.ts` |
| Styles | `src/styles/global.css`, with the app's colour tokens (`ui/src/styles/tokens.css` in the app) |
| Download links, and the header's star count | `src/lib/release.ts` |
| Screenshots | `src/assets/screens/`, a light and a dark one of each |
| Icons | `src/components/Icon.astro` (Lucide, ISC) |
| Deploying | `.github/workflows/deploy.yml` |

## Download links

Release files have the version in their names, so the build reads the latest release from
GitHub's API and links to its files. If the API can't be reached, the buttons lead to the
releases page instead, and the build still succeeds.

The number of stars beside GitHub's mark in the header is read the same way. It's left out while
there are none, on narrow phones, and if the API can't be reached.

The site is rebuilt every day at 06:17 UTC, and on every push to `main`. To pick up a release
straight away, run the **Deploy** workflow by hand (Actions → Deploy → Run workflow).

## Screenshots

They come from a throwaway workspace with made-up content (a community garden), on a server
started from `deploy/compose` and opened in the web app with Playwright at 2× scale, once with
the system in light mode and once in dark. Keep real notes, names and addresses out of them.

## Licence

[AGPL-3.0-or-later](LICENSE), like the app. The icons are from [Lucide](https://lucide.dev)
(ISC); the notice is in `src/components/Icon.astro`. The logos are from
[Simple Icons](https://simpleicons.org) (CC0) and belong to their owners. The drawings beside the features are from
[Hairline](https://github.com/lucasmarkes/hairline) (MIT), and the hero uses
[Motion](https://github.com/motiondivision/motion) (MIT) and
[p5.js](https://github.com/processing/p5.js) (LGPL-2.1); the notices are in `public/third-party.txt`.
