import type { Shot } from "./lens";
import { mix, smooth, type Point } from "./set";
const { sin, cos } = Math;
export type Environment = {
  time: number;
  lift: number;
  hem: number;
  waves: Float32Array;
};
// Hand traced banks of the photographed river. The same boundaries are used
// for picking and for clipping the two speeds of surface current.
const banks = [
  [0.565, 0.55, 0.57],
  [0.587, 0.526, 0.565],
  [0.607, 0.49, 0.56],
  [0.629, 0.475, 0.533],
  [0.642, 0.478, 0.511],
  [0.657, 0.514, 0.556],
  [0.676, 0.555, 0.65],
  [0.692, 0.57, 0.72],
  [0.725, 0.594, 0.81],
  [0.751, 0.618, 0.861],
  [0.77, 0.598, 0.863],
  [0.795, 0.569, 0.835],
  [0.82, 0.531, 0.783],
  [0.855, 0.505, 0.735],
  [0.898, 0.484, 0.711],
  [0.935, 0.562, 0.705],
];
export function channel(y: number): Point {
  const j = banks.findIndex((p) => p[0] >= y);
  if (j < 1) return [0, 0];
  const a = banks[j - 1],
    b = banks[j],
    q = (y - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], q), mix(a[2], b[2], q)];
}
type Mark = { x: number; y: number; time: number };
// A coarse, double-buffered density field. Backtrace the wind before adding
// moisture again, so the wake travels with the fog after the hand has left.
function fogFlow(g: CanvasRenderingContext2D, seed: HTMLCanvasElement) {
  const W = 172,
    H = 90,
    size = W * H;
  const veil = document.createElement("canvas");
  veil.width = W;
  veil.height = H;
  const ctx = veil.getContext("2d")!;
  ctx.drawImage(seed, 0, 0, W, H);
  const pixels = ctx.getImageData(0, 0, W, H);
  const base = Float32Array.from(
    { length: size },
    (_, i) => pixels.data[i * 4 + 3],
  );
  for (let i = 0; i < size; i++) {
    pixels.data[4 * i] = 188;
    pixels.data[4 * i + 1] = 206;
    pixels.data[4 * i + 2] = 203;
  }
  let current = base.slice(),
    next = new Float32Array(size);
  let last: Point | undefined,
    vx = 0,
    vy = 0;
  function sample(values: Float32Array, x: number, y: number) {
    x = Math.max(0, Math.min(W - 1.01, x));
    y = Math.max(0, Math.min(H - 1.01, y));
    const j = x | 0,
      k = y | 0,
      n = j + k * W;
    return mix(
      mix(values[n], values[n + 1], x - j),
      mix(values[n + W], values[n + W + 1], x - j),
      y - k,
    );
  }
  return (
    t: number,
    dt: number,
    w: number,
    h: number,
    alpha: number,
    point?: Point,
  ) => {
    const mx = point ? ((point[0] / w + 0.16) * W) / 1.32 : -500,
      my = point ? ((point[1] / h - 0.056) * H) / 0.83 : -500;
    const ratio = (w * H) / (h * W);
    vx = mix(
      vx,
      last && point ? Math.max(-42, Math.min(42, (mx - last[0]) * 6)) : 0,
      0.24,
    );
    vy = mix(
      vy,
      last && point ? Math.max(-26, Math.min(26, (my - last[1]) * 6)) : 0,
      0.24,
    );
    last = point ? [mx, my] : undefined;
    for (let j = 0; j < H; j++) {
      const flow =
        2.6 + 1.7 * sin(j * 0.22 + t * 0.47) + 1.7 * cos(0.55 * t - j * 0.1);
      for (let i = 0; i < W; i++) {
        const index = i + j * W,
          dx = (i - mx) * ratio,
          dy = j - my;
        const dist = dx * dx + dy * dy;
        const wake = dist < 900 ? Math.exp(-dist / 136) : 0;
        const twist = sin(i * 0.17 + j * 0.22 + t * 0.86);
        const u = flow + twist + wake * (vx + (1.66 * dx) / ratio - 1.36 * dy);
        const v =
          0.68 * sin(i * 0.086 - t * 0.36) +
          0.57 * twist +
          wake * (vy + 1.6 * dy + 1.35 * dx);
        const adv = sample(current, i - dt * u, j - dt * v);
        const source = sample(
          base,
          i + 8 * sin(0.26 * t + j * 0.08) + twist * 1.5,
          j + 2 * sin(0.39 * t + i * 0.098),
        );
        const value = adv + dt * ((source - adv) * 0.74 - wake * adv * 2.7);
        next[index] = value;
        // Keep the ridge mist denser than the foreground water.
        const ridge = 1 - smooth(0.04, 0.35, Math.abs(j / H - 0.446));
        pixels.data[4 * index + 3] = Math.min(
          167,
          value * (1.32 + 0.53 * ridge),
        );
      }
    }
    const temp = current;
    current = next;
    next = temp;
    ctx.putImageData(pixels, 0, 0);
    g.globalAlpha = alpha;
    g.drawImage(veil, -w * 0.16, 0.056 * h, w * 1.32, h * 0.83);
  };
}
export function weather(g: CanvasRenderingContext2D, fog: HTMLCanvasElement) {
  let shot: Shot | undefined,
    w = 1,
    h = 1,
    time = 0;
  let cursor: Point | undefined,
    trail: Mark[] = [],
    ripples: (Mark & { strength: number })[] = [];
  let hem = 0,
    lift = 0,
    velocity = 0,
    touched = -1,
    lastWave = -1,
    prev = 0;
  const drops = Array.from({ length: 294 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
  ]);
  const waves = new Float32Array(20);
  const haze = fogFlow(g, fog);
  const project = (u: number, v: number): Point => {
    const p = shot?.project(u, v) ?? [u, v];
    return [p[0] * w, p[1] * h];
  };
  // Undo the local optical projection numerically to keep ripples on water
  // when the eye moves after a tap.
  function riverPoint(x: number, y: number) {
    let u = 0.65,
      v = 0.74;
    for (let iter = 0; iter < 3; iter++) {
      const [px, py] = project(u, v);
      u += (0.01 * (x - px)) / Math.max(0.01, project(u + 0.01, v)[0] - px);
      v += (0.01 * (y - py)) / Math.max(0.01, project(u, v + 0.01)[1] - py);
    }
    const [l, r] = channel(v);
    if (u > l && u < r) return { x: u, y: v, time };
  }
  function nearCurtain(x: number, y: number) {
    if (!shot?.fabric) return false;
    const [l, top] = project(0.603 - 0.075 * lift, -0.03),
      [r, bottom] = project(0.791, 0.67);
    return x >= l && x <= r && y > top && y < bottom;
  }
  function outsidePorch(x: number, y: number) {
    if (!shot?.porch.length) return true;
    const corners = shot.porch;
    return corners.some(([u, v], i) => {
      const [a, b] = corners[(i + 1) % 4];
      return (a - u) * (y / h - v) < (b - v) * (x / w - u);
    });
  }
  function contact(x: number, y: number, tap: boolean) {
    if (nearCurtain(x, y)) {
      if (tap) {
        touched = time;
        velocity += 1.14;
      }
      return true;
    }
    if (!shot?.valley || shot.scene < 0 || outsidePorch(x, y)) return false;
    if (tap) trail = [{ x, y, time }];
    const point = riverPoint(x, y);
    if (point && (tap || time - lastWave > 0.245)) {
      lastWave = time;
      ripples.push({ ...point, strength: tap ? 1 : 0.48 });
      if (ripples.length > 5) ripples.shift();
    }
    return !!point;
  }
  function mist(alpha: number, dt: number) {
    const lastTap = trail[0];
    const point =
      lastTap && time - lastTap.time < 0.38
        ? ([lastTap.x, lastTap.y] as Point)
        : cursor;
    haze(
      time,
      dt,
      w,
      h,
      alpha,
      point && !outsidePorch(...point) ? point : undefined,
    );
    waves.fill(0);
    ripples = ripples.filter((m) => time - m.time < 1.6);
    ripples.forEach((m, i) => {
      const t = time - m.time;
      waves.set(
        [
          m.x,
          m.y,
          t,
          m.strength * smooth(0, 0.12, t) * (1 - smooth(0.1, 1.6, t)),
        ],
        i * 4,
      );
    });
  }
  function rain(alpha: number) {
    if (alpha < 0.001) return;
    g.save();
    if (shot?.window.length && alpha < 1) {
      g.beginPath();
      for (const [x, y] of shot.window) g.lineTo(x * w, y * h);
      g.closePath();
      g.clip();
    }
    g.strokeStyle = "#c5d7d5";
    const count = w < 650 ? 118 : drops.length;
    for (let j = 0; j < 3; j++) {
      g.globalAlpha = (alpha || 0.76) * (0.087 + j * 0.037);
      g.lineWidth = 0.53 + j * 0.22;
      g.beginPath();
      for (let i = j; i < count; i += 3) {
        const [a, b, k] = drops[i],
          speed = 0.64 + 0.12 * k + j * 0.29,
          v = (b + speed * time) % 1;
        const py = v * h,
          px = ((a + 2 - v * 0.055 + 0.013 * sin(time * 0.9 + i)) % 1) * w;
        const len = (7 + 9 * k) * (1 + j * 0.54);
        g.moveTo(px, py);
        g.lineTo(px - len * (0.095 + 0.038 * sin(time * 0.86)), py + len);
      }
      g.stroke();
    }
    g.restore();
  }
  function curtain(dt: number) {
    const target =
      time - touched < 0.5 || (cursor && nearCurtain(...cursor)) ? 1 : 0;
    velocity += (target - lift) * dt * 23;
    velocity *= Math.exp(-dt * 5.7);
    lift += velocity * dt;
    hem += (lift - hem) * (1 - Math.exp(-dt * 5.6));
  }
  return {
    environment: (): Environment => ({ time, lift, hem, waves }),
    overCloth: nearCurtain,
    view(s?: Shot) {
      shot = s;
      if (!s?.valley) {
        waves.fill(0);
        ripples = [];
        trail = [];
      }
      if (!s?.fabric) lift = hem = velocity = 0;
    },
    point(x: number, y: number, tap = false) {
      if (!tap) cursor = [x, y];
      return contact(x, y, tap);
    },
    leave() {
      cursor = undefined;
    },
    render(width: number, height: number, now: number) {
      w = width;
      h = height;
      time = now;
      const dt = Math.min(0.065, time - prev);
      prev = time;
      if (!shot) return;
      g.save();
      if (shot.valley > 0.01) {
        g.save();
        g.beginPath();
        for (const [x, y] of shot.porch) g.lineTo(x * w, y * h);
        g.closePath();
        g.clip();
        mist(shot.valley, dt);
        g.restore();
      }
      rain(shot.rain || (shot.window.length ? 0.66 : 0));
      if (shot.fabric > 0.01) curtain(dt);
      g.restore();
    },
  };
}
