// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Dragging cards on the hero's board. Motion's springs move everything that has to make room, and
// settle the card where it's dropped. Once, if nobody has touched it, a card moves by itself, to
// show that they can. A card that reaches Done tells the hero, and a crystal grows (lib/bed.ts).

import { spring } from 'motion';
import { animate } from 'motion/mini';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const SPRING = { type: spring, visualDuration: 0.32, bounce: 0.22 };

export function board(root: HTMLElement) {
  const columns = [...root.querySelectorAll<HTMLElement>('[data-column]')];
  let held: { card: HTMLElement; ghost: HTMLElement; from: HTMLElement; dx: number; dy: number } | null = null;
  let touched = false;

  /** The board is drawn at the picture's scale: what a length on the screen is on the board. */
  const scale = () => root.getBoundingClientRect().width / root.offsetWidth || 1;

  const cardsOf = (column: HTMLElement) => [...column.querySelectorAll<HTMLElement>('.board-card')];

  /** Changes the board, then slides whatever moved from where it was seen to where it now is. */
  function rearrange(change: () => void, except: HTMLElement) {
    const parts = [...root.querySelectorAll<HTMLElement>('.board-card, .board-new')].filter((el) => el !== except && !el.dataset.ghost);
    const before = new Map(parts.map((el) => [el, el.getBoundingClientRect()]));
    parts.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    change();
    if (still.matches) return;
    const by = scale();
    for (const el of parts) {
      const was = before.get(el)!;
      const now = el.getBoundingClientRect();
      const [x, y] = [(was.left - now.left) / by, (was.top - now.top) / by];
      if (Math.abs(x) + Math.abs(y) < 0.5) continue;
      animate(el, { transform: [`translate(${x}px, ${y}px)`, 'translate(0px, 0px)'] }, SPRING);
    }
  }

  function count() {
    for (const column of columns) {
      const label = column.querySelector<HTMLElement>('.board-count')!;
      const now = String(cardsOf(column).length);
      if (label.textContent === now) continue;
      label.textContent = now;
      if (!still.matches) animate(label, { transform: ['translateY(-40%)', 'translateY(0%)'], opacity: [0, 1] }, SPRING);
    }
  }

  /** Puts the held card's place in the column and at the height its ghost is over. */
  function place(card: HTMLElement, x: number, y: number) {
    const column = columns.reduce((best, c) => {
      const off = (el: HTMLElement) => {
        const box = el.getBoundingClientRect();
        return Math.abs(box.left + box.width / 2 - x);
      };
      return off(c) < off(best) ? c : best;
    });
    // Against where the cards rest, not where a spring has them now, or the place would flicker.
    const top = (y - column.getBoundingClientRect().top) / scale();
    const next = cardsOf(column).find((c) => c !== card && c.offsetTop + c.offsetHeight / 2 > top) ?? column.querySelector<HTMLElement>('.board-new')!;
    if (card.nextElementSibling === next || (card.parentElement === column && next === card)) return;
    rearrange(() => column.insertBefore(card, next), card);
  }

  function lift(card: HTMLElement) {
    const column = card.parentElement!;
    const ghost = card.cloneNode(true) as HTMLElement;
    ghost.dataset.ghost = 'true';
    ghost.classList.add('board-ghost');
    Object.assign(ghost.style, {
      left: `${column.offsetLeft + card.offsetLeft}px`,
      top: `${column.offsetTop + card.offsetTop}px`,
      width: `${card.offsetWidth}px`,
    });
    root.append(ghost);
    card.classList.add('board-place');
    return ghost;
  }

  async function settle(card: HTMLElement, ghost: HTMLElement, from: HTMLElement) {
    const [seen, to] = [ghost.getBoundingClientRect(), card.getBoundingClientRect()];
    // The ghost is tilted, so its middle is what lines up.
    const by = scale();
    const x = (to.left + to.width / 2 - (seen.left + seen.width / 2)) / by;
    const y = (to.top + to.height / 2 - (seen.top + seen.height / 2)) / by;
    const at = new DOMMatrix(getComputedStyle(ghost).transform);
    if (!still.matches) {
      await animate(ghost, { transform: [`translate(${at.e}px, ${at.f}px) rotate(2deg)`, `translate(${at.e + x}px, ${at.f + y}px) rotate(0deg)`] }, SPRING);
    }
    ghost.remove();
    card.classList.remove('board-place');
    count();
    const column = card.parentElement!;
    if (column !== from && column.dataset.column === 'done') {
      root.dispatchEvent(new CustomEvent('bed:gem', { bubbles: true, detail: to.left + to.width / 2 }));
    }
  }

  root.addEventListener('pointerdown', (e) => {
    const card = (e.target as Element).closest<HTMLElement>('.board-card');
    if (!card || held || e.button !== 0 || root.querySelector('.board-ghost')) return;
    touched = true;
    e.preventDefault();
    root.setPointerCapture(e.pointerId);
    held = { card, ghost: lift(card), from: card.parentElement!, dx: e.clientX, dy: e.clientY };
    held.ghost.style.transform = 'translate(0px, 0px) rotate(2deg)';
    root.classList.add('holding');
  });

  root.addEventListener('pointermove', (e) => {
    if (!held) return;
    const by = scale();
    held.ghost.style.transform = `translate(${(e.clientX - held.dx) / by}px, ${(e.clientY - held.dy) / by}px) rotate(2deg)`;
    const box = held.ghost.getBoundingClientRect();
    place(held.card, box.left + box.width / 2, box.top + box.height / 2);
  });

  function drop() {
    if (!held) return;
    const { card, ghost, from } = held;
    held = null;
    root.classList.remove('holding');
    void settle(card, ghost, from);
  }
  root.addEventListener('pointerup', drop);
  root.addEventListener('pointercancel', drop);

  /** Moves one card along by itself, with an arrow to say whose hand it is. */
  async function show() {
    if (touched || still.matches || document.hidden || root.offsetParent === null) return;
    const box = root.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const inSight = columns[2].getBoundingClientRect().right <= innerWidth + 8;
    const [from, to] = inSight ? [columns[1], columns[2]] : [columns[0], columns[1]];
    const card = cardsOf(from)[0];
    const start = card.getBoundingClientRect();
    const ghost = lift(card);
    ghost.insertAdjacentHTML('beforeend', '<svg class="board-hand" viewBox="0 0 16 16"><path d="M2 1.5 14 7l-5.2 1.4L6.6 14z" /></svg>');
    rearrange(() => to.insertBefore(card, cardsOf(to)[0] ?? null), card);
    const end = card.getBoundingClientRect();
    const by = scale();
    const [x, y] = [(end.left - start.left) / by, (end.top - start.top) / by];
    await animate(
      ghost,
      { transform: ['translate(0px, 0px) rotate(0deg)', `translate(${x * 0.5}px, ${y * 0.5 + 18}px) rotate(3deg)`, `translate(${x}px, ${y + 6}px) rotate(2deg)`] },
      { duration: 1, ease: [0.45, 0, 0.2, 1] },
    );
    await settle(card, ghost, from);
  }
  addEventListener('load', () => setTimeout(show, 2600), { once: true });
}
