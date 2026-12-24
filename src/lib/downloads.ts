// SPDX-License-Identifier: AGPL-3.0-or-later
//
// The movement in the downloads, with Motion: cards spring in as they're reached and lean towards
// the pointer, each system's logo moves in its own way, and a download that starts says what to
// do next. Everything here is an addition: the links work without it.

import { inView, spring } from 'motion';
import { animate } from 'motion/mini';

const SPRING = { type: spring, visualDuration: 0.45, bounce: 0.3 };

/** How each logo moves when its card is pointed at. */
const MOVES: Record<string, string[]> = {
  mac: ['rotate(0deg)', 'rotate(-10deg)', 'rotate(7deg)', 'rotate(0deg)'],
  // He waddles.
  linux: ['rotate(0deg)', 'translate(-3px, 0px) rotate(-9deg)', 'translate(3px, 0px) rotate(9deg)', 'translate(-2px, 0px) rotate(-5deg)', 'rotate(0deg)'],
  android: ['translateY(0px)', 'translateY(-9px)', 'translateY(0px)', 'translateY(-4px)', 'translateY(0px)'],
  ios: ['scale(1)', 'scale(0.86)', 'scale(1.08)', 'scale(1)'],
  web: ['rotateY(0deg)', 'rotateY(360deg)'],
};
/** Windows opens: each pane goes to its own corner, and back. */
const PANES = ['-2px, -2px', '2px, -2px', '-2px, 2px', '2px, 2px'];

export function downloads() {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [...document.querySelectorAll<HTMLElement>('.platform, .host-card')];

  // Only what is still out of sight is set back, so nothing seen ever disappears.
  if (!still.matches) {
    for (const card of cards) {
      if (card.getBoundingClientRect().top < innerHeight) continue;
      card.style.opacity = '0';
      const row = [...card.parentElement!.children].indexOf(card);
      inView(
        card,
        () => {
          animate(card, { opacity: [0, 1] }, { duration: 0.3, delay: (row % 3) * 0.07 });
          animate(card, { translate: ['0px 48px', '0px 0px'], scale: [0.95, 1] }, { ...SPRING, delay: (row % 3) * 0.07 });
        },
        { amount: 0.15 },
      );
    }
  }

  for (const card of document.querySelectorAll<HTMLElement>('.platform')) {
    const logo = card.querySelector<SVGElement>('.platform-logo svg')!;
    const figure = card.querySelector<HTMLElement>('[data-figure]');

    card.addEventListener('pointerenter', (e) => {
      if (still.matches || e.pointerType !== 'mouse') return;
      if (card.dataset.platform === 'windows') {
        logo.querySelectorAll('path').forEach((pane, i) => {
          animate(pane, { transform: ['translate(0px, 0px)', `translate(${PANES[i]})`, 'translate(0px, 0px)'] }, { duration: 0.6 });
        });
      } else animate(logo, { transform: MOVES[card.dataset.platform!] }, { duration: 0.7, ease: 'easeInOut' });
    });

    card.addEventListener('pointermove', (e) => {
      if (still.matches || e.pointerType !== 'mouse') return;
      const box = card.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = (e.clientY - box.top) / box.height - 0.5;
      // A wide card needs less of a turn to look as tilted.
      const most = Math.min(6, 2200 / box.width);
      card.style.setProperty('--turn-x', `${-y * most}deg`);
      card.style.setProperty('--turn-y', `${x * most}deg`);
      // The drawing in the reader's own card answers from anywhere on it.
      if (figure?.childElementCount && !figure.contains(e.target as Node)) {
        const seen = figure.getBoundingClientRect();
        const within = (v: number, from: number, size: number) => Math.min(from + size - 2, Math.max(from + 2, v));
        figure.dispatchEvent(
          new PointerEvent('pointermove', {
            pointerType: 'mouse',
            clientX: within(e.clientX, seen.left, seen.width),
            clientY: within(e.clientY, seen.top, seen.height),
          }),
        );
      }
    });

    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--turn-x');
      card.style.removeProperty('--turn-y');
      figure?.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    });
  }

  // The browser downloads the file; this says so, and what comes after.
  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLElement>('a[data-next]');
    if (!link) return;
    const status = link.closest('.platform, .hero-text')?.querySelector<HTMLElement>('[data-status]');
    if (status) {
      status.textContent = `Your download is starting. ${link.dataset.next}`;
      status.classList.add('started');
      if (!still.matches) animate(status, { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0px)'] }, SPRING);
    }
    const box = link.getBoundingClientRect();
    link.dispatchEvent(new CustomEvent('bed:gem', { bubbles: true, detail: box.left + box.width / 2 }));
    if (still.matches) return;
    link.classList.remove('dropping');
    void link.offsetWidth;
    link.classList.add('dropping');
  });
}
