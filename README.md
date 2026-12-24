# drusite.dev

The website for [Drusite](https://github.com/drusitehq/drusite), served at
[drusite.dev](https://drusite.dev) by GitHub Pages. The documentation is a separate site,
[docs.drusite.dev](https://docs.drusite.dev), built from the `docs/` folder of the app's repository.

One page, built with [Astro](https://astro.build) as static HTML and CSS: no analytics, cookies or
web fonts, and nothing loaded from another site. The only JavaScript is for the line drawings, which
answer the pointer; without it the page reads the same. The band under the hero and the screenshot
tour are CSS animations, scroll-driven where the browser has them, and everything stands still for
readers who ask for reduced motion.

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
| Header, footer, `<head>` | `src/layouts/Base.astro` |
| The drawings beside the features | `src/components/Figure.astro`, from [Hairline](https://hairline.lucasmarkes.com) |
| The crystals above the footer | `src/components/Crystals.astro`, drawn by `src/lib/crystals.ts` |
| Styles | `src/styles/global.css`, with the app's colour tokens (`ui/src/styles/tokens.css` in the app) |
| Download links | `src/lib/release.ts` |
| Screenshots | `src/assets/screens/`, a light and a dark one of each |
| Icons | `src/components/Icon.astro` (Lucide, ISC) |
| Deploying | `.github/workflows/deploy.yml` |

## Download links

Release files have the version in their names, so the build reads the latest release from
GitHub's API and links to its files. If the API can't be reached, the buttons lead to the
releases page instead, and the build still succeeds.

The site is rebuilt every day at 06:17 UTC, and on every push to `main`. To pick up a release
straight away, run the **Deploy** workflow by hand (Actions → Deploy → Run workflow).

## Screenshots

They come from a throwaway workspace with made-up content (a community garden), on a server
started from `deploy/compose` and opened in the web app with Playwright at 2× scale, once with
the system in light mode and once in dark. Keep real notes, names and addresses out of them.

## Licence

[AGPL-3.0-or-later](LICENSE), like the app. The icons are from [Lucide](https://lucide.dev)
(ISC); the notice is in `src/components/Icon.astro`. The drawings beside the features are from
[Hairline](https://github.com/lucasmarkes/hairline) (MIT); the notice is in `public/third-party.txt`.
