// SPDX-License-Identifier: AGPL-3.0-or-later
//
// As soon as it loads, p5.js asks a public CDN for translations of its error messages, and keeps
// them in local storage. This site asks nothing of other sites and stores nothing, so the module
// that does it is replaced with one that says nothing. If a new p5 moves it, the build stops here
// rather than sending the request.

const MESSAGES = /[\\/]p5[\\/]dist[\\/]fes-[\w-]+\.js$/;
const CDN = 'cdn.jsdelivr.net';

const silent = `
const say = () => Object.assign(() => {}, { message: '', styleStrings: [] });
class Text { static tl() { return new Text(); } static addTranslations() {} toString() { return ''; } }
class Styled {}
const FES = { log: say, warn: say, error: say, disableFriendlyErrors: true };
const install = (p5) => { p5.FES = FES; };
const none = '';
export { none as a, none as c, none as i, none as l, Styled as n, install as o, Text as r, none as s, FES as t, none as u };
`;

/** @returns {import('vite').Plugin} */
export default function quietP5() {
  return {
    name: 'quiet-p5',
    enforce: 'pre',
    load(id) {
      if (MESSAGES.test(id.split('?')[0])) return silent;
    },
    generateBundle(_, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type === 'chunk' && file.code.includes(CDN)) this.error(`${file.fileName} would load from ${CDN}: see quiet-p5.mjs`);
      }
    },
  };
}
