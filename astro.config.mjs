// SPDX-License-Identifier: AGPL-3.0-or-later
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// A static site: every page is built to HTML, and GitHub Pages serves dist/.
export default defineConfig({
  site: 'https://drusite.dev',
  // sitemap-index.xml for search engines; public/robots.txt points to it and to the docs' own.
  integrations: [sitemap()],
  output: 'static',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
