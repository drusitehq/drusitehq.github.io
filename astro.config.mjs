// SPDX-License-Identifier: AGPL-3.0-or-later
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import quietP5 from './quiet-p5.mjs';

// A static site: every page is built to HTML, and GitHub Pages serves dist/.
export default defineConfig({
  site: 'https://drusite.dev',
  // sitemap-index.xml for search engines; public/robots.txt points to it and to the docs' own.
  integrations: [sitemap()],
  output: 'static',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  // The dev server bundles packages by itself, so it needs the plugin in both places.
  vite: { plugins: [quietP5()], optimizeDeps: { rolldownOptions: { plugins: [quietP5()] } } },
});
