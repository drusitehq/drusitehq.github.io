// SPDX-License-Identifier: AGPL-3.0-or-later
import { defineConfig } from 'astro/config';

// A static site: every page is built to HTML, and GitHub Pages serves dist/.
export default defineConfig({
  site: 'https://drusite.dev',
  output: 'static',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
