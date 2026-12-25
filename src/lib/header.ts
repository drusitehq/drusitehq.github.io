// SPDX-License-Identifier: AGPL-3.0-or-later
//
// The header follows the reader: a highlight slides to the link that's pointed at, and rests on the
// section being read. The links work without it.

/** The section each part of the home page belongs to, for the links that lead to one. */
const SECTIONS: Record<string, string> = { features: 'features', screens: 'features', 'self-host': 'self-host' };

export function header(bar: HTMLElement) {
  const nav = bar.querySelector<HTMLElement>('[data-nav]')!;
  const links = [...nav.querySelectorAll('a')];
  let current: HTMLElement | undefined;

  const show = (link: HTMLElement | undefined) => {
    if (link?.offsetWidth) {
      // From nowhere, it appears in place rather than sliding in from the last link.
      const fresh = !nav.classList.contains('marked');
      if (fresh) nav.classList.add('fresh');
      nav.style.setProperty('--mark-x', `${link.offsetLeft}px`);
      nav.style.setProperty('--mark-w', `${link.offsetWidth}px`);
      if (fresh) {
        void nav.offsetWidth;
        nav.classList.remove('fresh');
      }
    }
    nav.classList.toggle('marked', !!link?.offsetWidth);
  };

  for (const link of links) {
    link.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && show(link));
  }
  nav.addEventListener('pointerleave', () => show(current));
  addEventListener('resize', () => show(current));

  // The section that crosses a line a third of the way down the window is the one being read.
  const reading = new Set<Element>();
  const sections = [...document.querySelectorAll('main > section')];
  const watch = new IntersectionObserver(
    (entries) => {
      for (const e of entries) e.isIntersecting ? reading.add(e.target) : reading.delete(e.target);
      const id = sections.findLast((s) => reading.has(s))?.id ?? '';
      const link = links.find((a) => SECTIONS[id] && a.hash === `#${SECTIONS[id]}`);
      if (link === current) return;
      current?.removeAttribute('aria-current');
      link?.setAttribute('aria-current', 'true');
      current = link;
      // A link that's pointed at keeps the highlight, if it has it.
      if (!nav.matches(':hover') || !nav.classList.contains('marked')) show(current);
    },
    { rootMargin: '-33% 0px -66% 0px' },
  );
  for (const s of sections) watch.observe(s);

  // The hero has its own download button, so the header's stays quiet until that one has gone by.
  const hero = document.querySelector('[data-actions]');
  if (hero) {
    new IntersectionObserver(([e]) => bar.classList.toggle('past-hero', !e.isIntersecting), {
      rootMargin: `-${Math.ceil(bar.getBoundingClientRect().bottom)}px 0px 0px 0px`,
    }).observe(hero);
  }
}
