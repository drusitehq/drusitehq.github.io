// SPDX-License-Identifier: AGPL-3.0-or-later
//
// A bed of crystals along the bottom of the hero, grown with p5.js (https://p5js.org) and never
// the same twice. It is shaded as an engraving is, with fine lines on the faces turned from the
// light, and the light is the reader's pointer. It draws only while something changes.

import p5 from 'p5/core';
import accessibility from 'p5/accessibility';
import shape from 'p5/shape';
import color from 'p5/color';
import math from 'p5/math';
import { hull } from './crystals';

// p5's core calls on this part whenever the canvas changes size.
accessibility(p5);
shape(p5);
color(p5);
math(p5);

interface Crystal {
  x: number;
  base: number;
  /** From upright, in radians. */
  lean: number;
  radius: number;
  length: number;
  tip: number;
  /** The turn of its six sides, in radians. */
  turn: number;
  /** When it starts to grow, on the sketch's clock. */
  from: number;
  /** How much longer the pointer has drawn it. */
  reach: number;
  /** How far up each shading line runs, so they don't end in a row. */
  runs: number[];
  /** One for a finished task or a download: solid amethyst, where the rest are drawn in line. */
  gem?: boolean;
}

type Point = [number, number];

const GROWTH = 1100;
const SIDES = 6;
const DEPTH = 0.3;
/** Crystals that can come from finished tasks and downloads, before the bed is full. */
const MOST_ADDED = 14;

/** A CSS colour as numbers p5 takes, whatever way the stylesheet wrote it. */
function numbers(css: string): [number, number, number] {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  c.fillStyle = css;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export function grow(host: HTMLElement, hero: HTMLElement) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const words = hero.querySelector('.hero-text');

  new p5((p: p5) => {
    let seed = Math.floor(Math.random() * 1e6);
    let bed: Crystal[] = [];
    let added: { at: number; from: number }[] = [];
    let ink = { plate: [0, 0, 0], shade: [0, 0, 0], line: [0, 0, 0], lit: [0, 0, 0], gem: [0, 0, 0] };
    let visible = true;
    // The light starts high on the left, and eases towards the pointer.
    const light = { x: 0, y: 0, toX: 0, toY: 0, held: false };

    const clock = () => performance.now();

    function colours() {
      const probe = document.createElement('i');
      host.append(probe);
      const read = (name: string) => {
        probe.style.color = `var(${name})`;
        return numbers(getComputedStyle(probe).color);
      };
      ink = { plate: read('--plate'), shade: read('--accent-soft'), line: read('--line'), lit: read('--accent-text'), gem: read('--accent') };
      probe.remove();
    }

    /** How tall crystals may be at x: low under the words, tall beside and behind the app. */
    function room(x: number) {
      if (!words || p.width < 960) return 0.8;
      const edge = words.getBoundingClientRect().right - host.getBoundingClientRect().left;
      return p.map(x, edge - 60, edge + 90, 0.5, 1, true);
    }

    function make(x: number, length: number, lean: number, base: number, from: number): Crystal {
      const radius = Math.max(3.5, length * p.random(0.1, 0.15));
      return {
        x, base, lean, radius, length, from,
        tip: radius * p.random(1.3, 1.9),
        turn: p.random(0, Math.PI / 3),
        reach: 0,
        runs: Array.from({ length: 16 }, () => p.random(0.45, 1)),
      };
    }

    /** Clusters that fan out from one point, as druse does, over a crust of small shards. */
    function plant(started: number) {
      p.randomSeed(seed);
      const origin = p.width * 0.5;
      const after = (x: number) => started + Math.abs(x - origin) * 0.7 + p.random(0, 260);
      const back: Crystal[] = [];
      const front: Crystal[] = [];
      const shards: Crystal[] = [];
      for (let x = p.random(0, 50); x < p.width + 40; x += p.random(95, 175)) {
        const tall = p.height * room(x) * p.random(0.6, 0.92);
        back.push(make(x, tall, p.random(-0.07, 0.07), p.height + 6, after(x)));
        for (const side of [-1, 1]) {
          const count = Math.floor(p.random(1, 3.9));
          for (let i = 1; i <= count; i++) {
            const lean = side * (0.14 + i * p.random(0.13, 0.2));
            const at = x + side * i * tall * 0.13;
            (i % 2 ? back : front).push(make(at, tall * p.random(0.42, 0.78) * (1 - i * 0.1), lean, p.height + 8, after(at)));
          }
        }
      }
      for (let x = -8; x < p.width + 8; x += p.random(9, 20)) {
        shards.push(make(x, p.random(16, 40), p.random(-0.55, 0.55), p.height + 9, after(x) + 150));
      }
      // One for each task the reader has finished, and for a download, short enough to stand clear of the app above it.
      const gems = added.map(({ at, from }) => ({
        ...make(at * p.width + p.random(-46, 46), p.height * p.random(0.36, 0.54), p.random(-0.3, 0.3), p.height + 6, from),
        gem: true,
      }));
      bed = [...back, ...front, ...gems, ...shards];
    }

    function drawCrystal(c: Crystal, now: number) {
      const t = p.constrain((now - c.from) / GROWTH, 0, 1);
      if (t === 0) return;
      const grown = (1 - (1 - t) ** 4) * (1 + c.reach);
      const length = c.length * grown;
      const tip = Math.min(c.tip, length * 0.6);
      const up: Point = [Math.sin(c.lean), -Math.cos(c.lean)];
      const across: Point = [Math.cos(c.lean), Math.sin(c.lean)];
      const corner = (k: number, h: number): Point => {
        const a = c.turn + (k * Math.PI * 2) / SIDES;
        const o = Math.cos(a) * c.radius;
        return [c.x + across[0] * o + up[0] * h, c.base + across[1] * o + up[1] * h + Math.sin(a) * c.radius * DEPTH];
      };
      const foot = Array.from({ length: SIDES }, (_, k) => corner(k, 0));
      const head = Array.from({ length: SIDES }, (_, k) => corner(k, length - tip));
      const peak: Point = [c.x + up[0] * length, c.base + up[1] * length];

      const [lx, ly, lz] = [light.x - peak[0], peak[1] - light.y, 150];
      const far = Math.hypot(lx, ly, lz);
      /** From 0, facing the light, to 1, turned away from it. */
      const shadeOf = (angle: number, rise: number) => {
        const flat = Math.sqrt(1 - rise * rise);
        const facing = (Math.cos(angle) * flat * lx + rise * ly + Math.sin(angle) * flat * lz) / far;
        return p.constrain(0.92 - facing, 0, 1);
      };

      const lit = light.held && Math.abs(light.x - c.x) < c.radius * 2.2 && c.length > 60;
      p.noStroke();
      p.fill(ink.plate);
      p.beginShape();
      for (const [x, y] of hull([...foot, ...head, peak])) p.vertex(x, y);
      p.endShape(p.CLOSE);

      for (let k = 0; k < SIDES; k++) {
        const next = (k + 1) % SIDES;
        const angle = c.turn + ((k + 0.5) * Math.PI * 2) / SIDES;
        if (Math.sin(angle) <= 0.02) continue;
        const [a, b, d, e] = [foot[k], foot[next], head[next], head[k]];
        const wide = Math.abs((b[0] - a[0]) * across[0] + (b[1] - a[1]) * across[1]);
        const count = Math.min(16, Math.floor(wide / 2.4));
        const faces: { shade: number; corners: Point[] }[] = [
          { shade: shadeOf(angle, 0), corners: [a, b, d, e] },
          { shade: shadeOf(angle, 0.55), corners: [e, d, peak] },
        ];
        faces.forEach(({ shade, corners }, tipFace) => {
          p.noStroke();
          if (c.gem) p.fill(ink.gem[0], ink.gem[1], ink.gem[2], 105 + shade * 150);
          else p.fill(ink.shade[0], ink.shade[1], ink.shade[2], shade * 235);
          p.beginShape();
          for (const [x, y] of corners) p.vertex(x, y);
          p.endShape(p.CLOSE);
          // Each line has its own darkness to appear at, so shade gathers a line at a time.
          p.strokeWeight(0.7);
          for (let j = 0; j < count; j++) {
            const wants = 0.25 + (((j * 5) % count) / count) * 0.6;
            const strength = p.constrain((shade - wants) * 5, 0, 1);
            if (strength < 0.04) continue;
            const f = (j + 0.5) / count;
            const run = c.runs[(j + k * 3) % 16];
            p.stroke(ink.line[0], ink.line[1], ink.line[2], strength * 190);
            const low: Point = [p.lerp(a[0], b[0], f), p.lerp(a[1], b[1], f)];
            const high: Point = [p.lerp(e[0], d[0], f), p.lerp(e[1], d[1], f)];
            if (tipFace) p.line(high[0], high[1], p.lerp(high[0], peak[0], run * 0.8), p.lerp(high[1], peak[1], run * 0.8));
            else p.line(low[0], low[1], p.lerp(low[0], high[0], run), p.lerp(low[1], high[1], run));
          }
        });
        const edge = lit || c.gem ? ink.lit : ink.line;
        p.stroke(edge[0], edge[1], edge[2]);
        p.strokeWeight(lit && !c.gem ? 1.4 : 1);
        p.line(a[0], a[1], e[0], e[1]);
        p.line(b[0], b[1], d[0], d[1]);
        p.line(e[0], e[1], d[0], d[1]);
        p.line(e[0], e[1], peak[0], peak[1]);
        p.line(d[0], d[1], peak[0], peak[1]);
      }
    }

    function wake() {
      if (visible) p.loop();
    }

    function regrow() {
      seed = Math.floor(Math.random() * 1e6);
      added = [];
      plant(clock());
      wake();
    }

    p.setup = () => {
      p.pixelDensity(Math.min(2, devicePixelRatio));
      p.createCanvas(host.clientWidth, host.clientHeight);
      p.strokeJoin(p.ROUND);
      p.strokeCap(p.ROUND);
      light.x = light.toX = p.width * 0.3;
      light.y = light.toY = -140;
      colours();
      plant(still.matches ? -1e9 : clock());

      hero.addEventListener('pointermove', (e) => {
        if (still.matches) return;
        const box = host.getBoundingClientRect();
        light.toX = e.clientX - box.left;
        light.toY = e.clientY - box.top;
        light.held = true;
        wake();
      });
      hero.addEventListener('pointerleave', () => {
        light.held = false;
        light.toX = p.width * 0.3;
        light.toY = -140;
        wake();
      });
      host.addEventListener('click', () => {
        if (!still.matches) regrow();
      });
      hero.addEventListener('bed:gem', (e) => {
        const box = host.getBoundingClientRect();
        added = [...added, { at: ((e as CustomEvent<number>).detail - box.left) / box.width, from: still.matches ? -1e9 : clock() + 120 }].slice(-MOST_ADDED);
        plant(-1e9);
        wake();
      });
      dark.addEventListener('change', () => {
        colours();
        wake();
      });
      let wide = host.clientWidth;
      new ResizeObserver(() => {
        if (host.clientWidth === wide) return;
        wide = host.clientWidth;
        p.resizeCanvas(wide, host.clientHeight);
        plant(-1e9);
        wake();
      }).observe(host);
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) p.loop();
        else p.noLoop();
      }).observe(host);
    };

    p.draw = () => {
      const now = clock();
      light.x += (light.toX - light.x) * 0.14;
      light.y += (light.toY - light.y) * 0.14;
      let moving = Math.abs(light.toX - light.x) + Math.abs(light.toY - light.y) > 0.6;
      p.clear();
      for (const c of bed) {
        // Those by the pointer lean out a little further towards it.
        const near = light.held && light.y > -160 ? Math.exp(-(((light.x - c.x) / 70) ** 2)) * 0.14 : 0;
        c.reach += (near - c.reach) * 0.14;
        if (Math.abs(near - c.reach) > 0.002 || now < c.from + GROWTH) moving = true;
        drawCrystal(c, now);
      }
      if (!moving) p.noLoop();
    };
  }, host);
}
