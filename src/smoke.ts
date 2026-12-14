import type { Point } from "./set";

// Advect short-lived wisps in vessel-local coordinates. The vessel follows
// the lens; a change of camera position must not act as a gust.
export function vapor(g: CanvasRenderingContext2D) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 72;
  const c = sprite.getContext("2d")!;
  const tex = c.createImageData(72, 72);
  for (let i = 0; i < 72 * 72; i++) {
    const x = ((i % 72) - 36) / 36,
      y = (Math.floor(i / 72) - 36) / 36;
    const edge = Math.max(0, 1 - x * x - y * y);
    const whorl =
      Math.sin(6 * x + 3 * Math.sin(y * 3) + y * 2) +
      0.5 * Math.sin(14 * y + Math.cos(11 * x));
    tex.data.set(
      [209, 215, 211, Math.round(115 * edge * edge * (1 + 0.56 * whorl))],
      i * 4,
    );
  }
  c.putImageData(tex, 0, 0);
  const trail = Array.from({ length: 58 }, (_, i) => ({
    age: i / 58,
    x: 0,
    dx: 0,
    angle: i * 2.4,
  }));
  let previous = -1;
  function draw(
    origin: Point,
    unit: number,
    now: number,
    dt: number,
    hand: Point | undefined,
    speed: number,
    strength: number,
  ) {
    if (origin[0] < -unit * 0.2) return;
    const [ox, oy] = origin;
    const hx = hand ? (hand[0] - ox) / unit : 2,
      hy = hand ? (hand[1] - oy) / unit : 2;
    g.save();
    g.translate(ox, oy);
    g.scale(unit, unit);
    g.globalCompositeOperation = "screen";
    for (const p of trail) {
      if (now - previous > 0.22 || previous < 0) {
        p.x = p.dx = 0;
      }
      p.age += dt * 0.285;
      if (p.age > 1) {
        p.age -= 1;
        p.x = p.dx = 0;
      }
      const a = p.age,
        swirl = Math.sin(now * 2.3 - 9 * a);
      const x =
        p.x -
        0.057 * a * a +
        (0.005 + 0.028 * a) * swirl +
        Math.sin(p.angle + 8 * a) * (0.003 + 0.018 * a);
      const y = -0.415 * a;
      const rx = x - hx,
        ry = y - hy;
      const push = Math.max(0, 1 - (rx * rx + ry * ry) * 62);
      p.dx += (push * (rx * 9 + speed * 0.66 + 0.12 * swirl) - 2.2 * p.x) * dt;
      p.dx *= Math.exp(-dt * 3.5);
      p.x += dt * p.dx;
      g.save();
      g.translate(x, y);
      g.rotate(0.52 * swirl + p.angle + now * 0.4);
      const radius = 0.012 + 0.078 * a;
      g.globalAlpha =
        0.038 *
        strength *
        (1 - a * a) *
        (1 - 0.63 * push) *
        Math.min(1, 28 * a);
      g.drawImage(sprite, -radius, -radius * 1.33, 2 * radius, 2.66 * radius);
      g.restore();
    }
    g.restore();
    previous = now;
  }
  return draw;
}
