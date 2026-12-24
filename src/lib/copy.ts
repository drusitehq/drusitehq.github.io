// SPDX-License-Identifier: AGPL-3.0-or-later
//
// The copy buttons beside the server's commands. A step whose commands have been copied is ticked
// off, so a reader going back and forth to a terminal can see where they are.

import { spring } from 'motion';
import { animate } from 'motion/mini';

export function copying(said: HTMLElement) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pop = { type: spring, visualDuration: 0.3, bounce: 0.45 };

  document.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach((button) => {
    const label = button.querySelector<HTMLElement>('[data-label]');
    const before = label?.textContent ?? '';
    let back = 0;

    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy!);
      } catch {
        // No clipboard here (an old browser, or no permission): select the commands instead.
        const code = button.closest('.step')?.querySelector('code') ?? button.closest('.host-card')!.querySelector('.steps')!;
        getSelection()?.selectAllChildren(code);
        said.textContent = 'Selected. Press Ctrl or Command and C to copy.';
        return;
      }
      said.textContent = 'Copied';
      button.classList.add('copied');
      if (label) label.textContent = 'Copied';

      const steps = 'all' in button.dataset ? [...button.closest('.host-card')!.querySelectorAll('.step')] : [button.closest('.step')!];
      steps.forEach((step) => step.classList.add('ticked'));
      if (!still.matches) {
        animate(button.querySelector('.lucide-check')!, { transform: ['scale(0.2) rotate(-40deg)', 'scale(1) rotate(0deg)'] }, pop);
        steps.forEach((step, i) => {
          const code = step.querySelector('.command');
          if (code) animate(code, { transform: ['scale(0.985)', 'scale(1)'] }, { ...pop, delay: i * 0.06 });
        });
      }
      clearTimeout(back);
      back = window.setTimeout(() => {
        button.classList.remove('copied');
        if (label) label.textContent = before;
        said.textContent = '';
      }, 2000);
    });
  });
}
