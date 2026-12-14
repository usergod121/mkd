import { details } from "./details";
import type { Shot } from "./lens";
import { weather } from "./weather";
import { mix, smooth } from "./lens";

const tau = Math.PI * 2;
const { cos, sin } = Math;
const clamp = (a: number, b: number, n: number) => Math.max(a, Math.min(b, n));
// A low-resolution fractal density field, computed once. Drift two overlapping
// samples across the valley instead of re-evaluating noise for every pixel.
function mistField() {
  const fog = document.createElement("canvas");
  fog.width = 240;
  fog.height = 112;
  const ctx = fog.getContext("2d")!,
    p = ctx.createImageData(240, 112);
  const noise = Float32Array.from({ length: 4096 }, () => Math.random());
  const at = (x: number, y: number) => noise[(x & 63) + (y & 63) * 64];
  function field(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y);
    const u = x - i,
      v = y - j;
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    );
  }
  for (let y = 0; y < 112; y++)
    for (let x = 0; x < 240; x++) {
      let f = 0;
      for (let k = 1; k < 32; k *= 2)
        f += field(x * k * 0.032, y * k * 0.091) / k;
      const alpha =
        Math.max(0, f - 0.48) *
        155 *
        Math.sin((y / 112) * Math.PI) ** 2 *
        Math.sin((x / 240) * Math.PI);
      p.data.set([189, 210, 206, Math.min(255, alpha)], (y * 240 + x) * 4);
    }
  ctx.putImageData(p, 0, 0);
  return fog;
}

// Draw each wing once, then project the two hinged wings independently.
function wingSurface() {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 380;
  const g = canvas.getContext("2d")!;
  g.scale(4, 4);
  g.translate(4, 54);
  const fore = new Path2D(
    "M1 1 C4 -13 27 -39 57 -48 Q77 -56 71 -34 C66 -18 61 -11 56 -9 Q53 -3 47 -2 Q42 4 33 3 Q26 7 1 1",
  );
  const back = new Path2D(
    "M1 0 Q32 -16 49 -2 Q60 6 49 11 Q49 18 41 20 Q38 28 32 26 Q25 34 19 29 Q9 33 4 19Z",
  );
  for (const p of [back, fore]) {
    const ink = g.createRadialGradient(5, 4, 1, 22, -10, 58);
    ink.addColorStop(0, "#b45b06");
    ink.addColorStop(0.3, "#ffb114");
    ink.addColorStop(0.68, "#ffdf42");
    ink.addColorStop(0.91, "#ffe875");
    ink.addColorStop(1, "#9e5608");
    g.fillStyle = ink;
    g.fill(p);
    g.lineWidth = 1.12;
    g.strokeStyle = "#8d4d12";
    g.stroke(p);
    g.save();
    g.clip(p);
    for (let j = 0; j < 12; j++) {
      const a = -1.27 + j * 0.23;
      g.lineWidth = 0.46;
      g.strokeStyle = "rgba(138,69,0,.45)";
      g.beginPath();
      g.moveTo(1, 3);
      g.quadraticCurveTo(
        30 * cos(a),
        24 * sin(a) - 1,
        89 * cos(a + 0.1),
        78 * sin(a + 0.1),
      );
      g.stroke();
    }
    g.lineWidth = 3.4;
    g.strokeStyle = "#6b3413";
    g.stroke(p);
    for (let n = 0; n < 650; n++) {
      g.fillStyle = n % 2 ? "#fff5b546" : "#793d041f";
      g.fillRect(Math.random() * 75, Math.random() * 85 - 50, 0.45, 0.62);
    }
    g.restore();
  }
  for (let j = 0; j < 6; j++) {
    g.fillStyle = "#693c15";
    g.beginPath();
    g.ellipse(67 - j * 1.78, -37 + j * 4.05, 1.26, 1.92, 0.4, 0, tau);
    g.fill();
  }
  return canvas;
}
export function atmosphere(el: HTMLElement) {
  const canvas = el.querySelector<HTMLCanvasElement>("canvas.air")!,
    g = canvas.getContext("2d")!;
  const insect = el.querySelector<HTMLButtonElement>(".butterfly")!;
  const wings = insect.querySelector("canvas")!,
    c = wings.getContext("2d")!;
  const wing = wingSurface(),
    fog = mistField();
  const climate = weather(g, fog);
  const objects = details(g);
  let w = 0,
    h = 0,
    t = 0,
    last = 0,
    id = 0,
    chapter = 0,
    reduced = false,
    active = true;
  let lastAnchor = "";
  let travel = 0;
  const pos = { x: 0.576, y: 0.452, flight: 0 },
    aim = { x: 0, y: 0 },
    mouse = { x: 0, y: 0 };
  let bursts: { x: number; y: number; vx: number; vy: number; age: number }[] =
    [];
  const dust = Array.from({ length: 88 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.35 + Math.random() ** 3 * 2.2,
    k: Math.random(),
  }));
  const glow = document.createElement("canvas");
  glow.width = glow.height = 96;
  const pen = glow.getContext("2d")!,
    grad = pen.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, "#fffad6");
  grad.addColorStop(0.11, "#ffe597");
  grad.addColorStop(0.36, "#ffce6377");
  grad.addColorStop(1, "#ffb63500");
  pen.fillStyle = grad;
  pen.fillRect(0, 0, 96, 96);
  const small = () => w < 690 || w < h * 0.95;
  function resize() {
    w = el.clientWidth;
    h = el.clientHeight;
    const density = Math.min(1, 940 / w, 650 / h);
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    g.setTransform(density, 0, 0, density, 0, 0);
  }
  const landings = () =>
    small()
      ? [
          [0.62, 0.33],
          [0.68, 0.315],
          [0.55, 0.29],
          [0.62, 0.32],
          [0.66, 0.34],
        ]
      : [
          [0.555, 0.438],
          [0.634, 0.485],
          [0.657, 0.513],
          [0.703, 0.58],
          [0.581, 0.424],
        ];
  function drawButterfly(x: number, y: number) {
    const phase = t * 5.1 + 0.7 * sin(t * 2.6) + travel;
    const wave = reduced ? 0.14 : sin(phase + sin(phase) * 0.32);
    const bank = -0.36 + 0.24 * sin(t * 1.1) + pos.flight * 0.51;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 400, 400);
    c.translate(200, 209);
    const scale = 2.42 * (1 - 0.51 * pos.flight);
    c.scale(scale, scale);
    c.rotate(bank);
    for (const side of [-1, 1]) {
      const angle = 0.72 + 0.58 * wave + side * 0.18;
      c.save();
      c.transform(
        side * (0.15 + 0.85 * cos(angle)),
        -sin(angle) * 0.44,
        0,
        1,
        side * 1.4,
        0,
      );
      c.drawImage(wing, -4, -54, 90, 95);
      c.restore();
    }
    c.fillStyle = "#472c0b";
    c.beginPath();
    c.ellipse(0, 3, 2.6, 15, 0, 0, tau);
    c.fill();
    c.lineWidth = 1;
    c.strokeStyle = "#362010";
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, -8);
      c.quadraticCurveTo(side * 3, -24, side * 11, -28);
      c.stroke();
    }
    const dx = pos.x * w,
      dy = pos.y * h;
    const anchor =
      "translate3d(" + dx + "px," + dy + "px,0) translate(-50%,-50%)";
    if (anchor !== lastAnchor) {
      insect.style.transform = anchor;
      lastAnchor = anchor;
    }
    wings.style.transform = "translate(" + (x - dx) + "px," + (y - dy) + "px)";
  }
  function render() {
    const mx = mouse.x,
      my = mouse.y;

    const bx =
        pos.x * w +
        (reduced ? 0 : (sin(t * 0.78) * 10 + mx * 14) * (1 - pos.flight)),
      by =
        pos.y * h +
        (reduced ? 0 : (sin(t * 1.55) * 8 + my * 10) * (1 - pos.flight));
    drawButterfly(bx, by);
    g.clearRect(0, 0, w, h);
    if (reduced) return;
    const smallScreen = small(),
      size = smallScreen ? 44 : 65;
    climate.render(w, h, t);
    objects.render(w, h, t);
    if (pos.flight > 0.08)
      bursts.push({
        x: bx,
        y: by,
        vx: Math.random() * 44 - 22,
        vy: Math.random() * 18 - 43,
        age: 0,
      });

    g.globalAlpha = 0.24;
    g.drawImage(glow, bx - size, by - size, size * 2, size * 2);
    for (let n = 0; n < (smallScreen ? 10 : 17); n++) {
      const p = dust[n],
        k = p.k;
      let x = (p.x * w + t * (1 + k * 4) + mx * 34 * k) % w,
        y = (p.y * h - t * (4 + k * 7) + h * 12 + my * k * 30) % h;
      x += 8 * sin(t * k + n);
      let a = 0.18 + 0.45 * (0.5 + 0.5 * sin(n + t * 0.77));
      if (chapter === 2 && n % 3 === 0) {
        x = w * 0.178 + sin(t + n) * w * 0.076;
        y = h * (0.62 - ((t * 0.088 + k) % 0.52));
        a *= 0.8;
      }
      const radius = p.r * (2.4 + k);
      g.globalAlpha = a;
      g.drawImage(glow, x - radius, y - radius, radius * 2, radius * 2);
    }
    for (const p of bursts) {
      const u = p.age;
      g.globalAlpha = Math.max(0, (1 - u) * 0.92);
      g.drawImage(
        glow,
        p.x + p.vx * u - 5,
        p.y + p.vy * u + 85 * u * u - 5,
        10,
        10,
      );
    }
    g.globalAlpha = 1;
  }
  function frame(now: number) {
    id = requestAnimationFrame(frame);
    if (now - last < 1000 / (small() ? 24 : 32) - 1) return;
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    t += dt;

    travel += dt * pos.flight * 15;
    mouse.x += (aim.x - mouse.x) * (1 - Math.exp(-dt * 3.1));
    mouse.y += (aim.y - mouse.y) * (1 - Math.exp(-dt * 3.1));
    bursts = bursts.filter((p) => (p.age += dt) < 1);
    render();
  }
  function resume() {
    cancelAnimationFrame(id);
    if (document.hidden) objects.clear();
    if (!document.hidden && active && !reduced) {
      last = performance.now();
      id = requestAnimationFrame(frame);
    } else if (!document.hidden) render();
  }
  function pointer(e: PointerEvent) {
    if (reduced || !active) return;
    climate.point(e.clientX, e.clientY);
    if (e.pointerType === "touch") return;
    aim.x = clamp(-1, 1, (e.clientX / w) * 2 - 1);
    aim.y = clamp(-1, 1, (e.clientY / h) * 2 - 1);
  }
  function reset() {
    objects.leave();
    climate.leave();
    aim.x = aim.y = 0;
  }
  function reflow() {
    resize();
    const [x, y] = landings()[chapter];
    Object.assign(pos, { x, y });
    render();
  }
  const observer = new ResizeObserver(reflow);
  observer.observe(el);
  reflow();
  window.addEventListener("pointermove", pointer, { passive: true });
  document.documentElement.addEventListener("pointerleave", reset);
  window.addEventListener("touchend", reset);
  document.addEventListener("visibilitychange", resume);
  return {
    environment: climate.environment,
    overCloth: climate.overCloth,
    objects,
    view(s?: Shot) {
      climate.view(s);
      objects.view(s);
    },
    touch: (x: number, y: number) => climate.point(x, y, true),
    set(i: number, short: boolean, room: boolean) {
      objects.clear();
      climate.leave();
      chapter = i;

      active = !room;
      reduced = short;
      if (short || room) {
        reset();
        mouse.x = mouse.y = 0;
      }
      const [x, y] = landings()[i];
      Object.assign(pos, { x, y, flight: 0 });
      resume();
    },
    fly(from: number, to: number, p: number, exit: { x: number; y: number }) {
      const u = from < to ? p : 1 - p;
      const [ax, ay] = landings()[Math.min(from, to)],
        [bx, by] = landings()[Math.max(from, to)];
      const approach = smooth(0, 0.41, u),
        arrival = smooth(0.53, 1, u);
      const px = clamp(0.28, 0.86, exit.x),
        py = clamp(0.14, 0.76, exit.y);
      pos.x =
        mix(mix(ax, px, approach), bx, arrival) +
        0.023 * sin(2 * tau * u) * sin(Math.PI * u);
      pos.y =
        mix(mix(ay, py, approach), by, arrival) -
        0.103 * sin(approach * Math.PI) +
        0.075 * sin(arrival * Math.PI * 2);
      pos.flight = sin(Math.PI * u);
    },
    land() {
      const [x, y] = landings()[chapter];
      Object.assign(pos, { x, y, flight: 0 });
    },
    destroy() {
      cancelAnimationFrame(id);
      observer.disconnect();
      window.removeEventListener("pointermove", pointer);
      window.removeEventListener("touchend", reset);
      document.documentElement.removeEventListener("pointerleave", reset);
      document.removeEventListener("visibilitychange", resume);
    },
  };
}
