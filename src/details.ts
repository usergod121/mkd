import { vapor } from "./smoke";
import { ring } from "./sound";
import type { Shot } from "./lens";
import { mix, smooth, type Point } from "./set";

type Drop = { x: number; y: number; vx: number; start: number; size: number };
const windows = [
  [0.608, 0.582],
  [0.635, 0.569],
  [0.68, 0.582],
  [0.707, 0.586],
  [0.742, 0.618],
  [0.8, 0.603],
  [0.851, 0.611],
];

// The same projected points drive hit testing and illumination. No DOM
// hotspots are placed over the camera, so normal drags still reach it.
export function details(g: CanvasRenderingContext2D) {
  let shot: Shot | undefined,
    w = 1,
    h = 1,
    time = 0;
  const smoke = vapor(g);
  const response = new Float32Array(4);
  let leavesAt = -10,
    paperAt = -10,
    direction = 1,
    strike = false;
  type Prop = "leaves" | "paper" | "pen" | "hammer" | "fire" | "smoke";
  let active: Prop | undefined, touched: Prop | undefined;
  let penAt = -10,
    hammerAt = -10,
    warmth = 0;
  const brush = new Float32Array(4);
  let pointer: Point | undefined,
    lastTap = -10,
    entered = -10,
    pulse = -10;
  let hovered = false,
    latched = false,
    drops: Drop[] = [],
    lastDrop = -2,
    speed = 0,
    force = 0;
  let x = 0,
    y = 0,
    vx = 0,
    lastX = 0;
  function clear() {
    active = touched = undefined;
    penAt = hammerAt = -10;
    warmth = 0;
    pointer = undefined;
    brush.fill(0);
    response.fill(0);
    strike = false;
    leavesAt = paperAt = -10;
    drops = [];
    speed = force = vx = 0;
    hovered = latched = false;
    lastTap = entered = pulse = -10;
  }
  function projected(u: number, v: number): Point {
    const p = shot!.detailAt(u, v);
    return [p[0] * w, p[1] * h];
  }
  function onProp(px: number, py: number): Prop | undefined {
    if (!shot || (shot.scene !== 2 && shot.scene !== 3)) return;
    const scale =
      Math.abs(projected(0.5, 0.56)[1] - projected(0.5, 0.06)[1]) * 2;
    function along(u: number, v: number, a: number, b: number, width: number) {
      const [ox, oy] = projected(u, v),
        [sx, sy] = projected(a, b);
      const dx = sx - ox,
        dy = sy - oy;
      const k = Math.max(
        0,
        Math.min(1, ((px - ox) * dx + (py - oy) * dy) / (dx * dx + dy * dy)),
      );
      return (
        Math.hypot(px - ox - dx * k, py - oy - dy * k) <
        Math.max(15, scale * width)
      );
    }
    if (shot.scene === 3) {
      if (along(0.701, 0.828, 0.811, 0.787, 0.027)) return "pen";
      if (along(0.264, 0.732, 0.414, 0.718, 0.025)) return "paper";
      if (
        along(0.352, 0.061, 0.341, 0.464, 0.061) ||
        along(0.422, 0.08, 0.439, 0.143, 0.042)
      )
        return "leaves";
      return;
    }
    if (along(0.528, 0.89, 0.577, 0.772, 0.047)) return "hammer";
    if (along(0.36, 0.56, 0.32, 0.21, 0.118)) return "smoke";
    if (along(0.14, 0.45, 0.205, 0.444, 0.069)) return "fire";
  }
  function hit(px: number, py: number) {
    if (!shot || shot.scene < 0) return false;
    const scene = shot.scene;
    if (scene === 1) {
      if (shot.inside(px / w, py / h)) return false;
      const [l, top] = projected(0.412, 0),
        [r, bottom] = projected(0.412, 1);
      const depth = (py - top) / (bottom - top);
      const trunk =
        mix(l, r, depth) +
        (0.06 * smooth(0.58, 0.89, depth) +
          0.048 * (1 - smooth(0.12, 0.4, depth))) *
          (projected(1, 0.3)[0] - projected(0, 0.3)[0]);
      return (
        (px < trunk && depth < 0.904) ||
        (py < h * 0.236 && (px < w * 0.51 || px > w * 0.78))
      );
    }
    const [u, v, a, b] =
      scene === 2
        ? [0.687, 0.603, 0.077, 0.053]
        : scene === 3
          ? [0.594, 0.839, 0.101, 0.054]
          : [0.739, 0.459, 0.031, 0.071];
    const [cx, cy] = projected(u, v);
    const rx = Math.max(24, Math.abs(projected(u + a, v)[0] - cx));
    const ry = Math.max(26, Math.abs(projected(u, v + b)[1] - cy));
    return ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 < 1;
  }
  function sprinkle(px: number, py: number, count: number) {
    for (let i = 0; i < count && drops.length < 26; i++) {
      const size = 0.65 + Math.random() * 1.1;
      drops.push({
        x: px + (Math.random() - 0.5) * 56,
        y: py - 17 + Math.random() * 22,
        vx: vx * 46 + Math.random() * 47 - 24,
        start: time + Math.random() * 0.135,
        size,
      });
    }
    lastDrop = time;
  }
  function rippleLeaves(dt: number, over: boolean) {
    speed += ((over ? 0.61 : 0) - force) * dt * 84;
    speed *= Math.exp(-dt * 7.2);
    force += speed * dt;
    if (
      over &&
      time - lastDrop > 0.26 &&
      (Math.abs(vx) > 0.13 || time - lastDrop > 1.14)
    )
      sprinkle(x, y, 3);
    vx *= Math.exp(-dt * 4.8);
    brush[3] = mix(brush[3], vx, 1 - Math.exp(-dt * 12));
    drops = drops.filter((d) => time - d.start < 0.69);
    for (const d of drops) {
      const age = time - d.start;
      if (age < 0) continue;
      const a = d.x + d.vx * age,
        b = d.y + age * (32 + age * 840);
      g.globalAlpha = (1 - smooth(0.22, 0.69, age)) * 0.8;
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(a - d.vx * 0.006, b - d.size * (1 + age * 13));
      g.strokeStyle = "#d5eeee";
      g.lineWidth = d.size;
      g.stroke();
      g.fillStyle = "#fcfff8";
      g.beginPath();
      g.arc(a, b, d.size * 0.97, 0, Math.PI * 2);
      g.fill();
    }
  }
  function pool(
    u: number,
    v: number,
    radius: number,
    color: string,
    opacity: number,
  ) {
    const [a, b] = projected(u, v);
    if (a < -radius || a > w + radius || opacity <= 0) return;
    const glow = g.createRadialGradient(a, b, 0, a, b, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(0.29, color + "88");
    glow.addColorStop(1, color + "00");
    g.globalAlpha = opacity;
    g.fillStyle = glow;
    g.fillRect(a - radius, b - radius, 2 * radius, 2 * radius);
  }
  function lights(over: boolean) {
    const elapsed = time - pulse;
    if (over && !latched && time - entered >= 0.18 && elapsed > 4) {
      pulse = time;
      latched = true;
    }
    const age = time - pulse;
    const peak = smooth(0, 0.53, age) * (1 - smooth(0.63, 2.6, age));
    const scale = Math.min(1.32, h / 780);
    g.globalCompositeOperation = "screen";
    pool(0.739, 0.453, 51 * scale, "#ffc166", peak * 0.76);
    pool(0.739, 0.453, 12 * scale, "#fff0bb", peak * 0.96);
    brush[3] = shot!.scene === 4 && age < 4.4 ? age : 0;
    if (!brush[3]) return;
    windows.forEach(([u, v], i) => {
      const t = age - i * 0.26;
      g.globalCompositeOperation = "screen";
      pool(
        u,
        v,
        24 * scale,
        "#ffa948",
        smooth(0.9, 1.58, t) * (1 - smooth(1.6, 2.74, t)) * 0.68,
      );
    });
  }
  function props(dt: number, hand?: Point) {
    const next = hand ? onProp(...hand) : undefined;
    if (next !== active) {
      if (next === "leaves" && time - leavesAt > 1.65) {
        leavesAt = time;
        direction = vx < 0 ? -1 : 1;
      }
      if (next === "paper" && time - paperAt > 1.49) paperAt = time;
      if (next === "hammer" && time - hammerAt > 0.68) hammerAt = time;
      if (next === "pen" && time - penAt > 1.27) penAt = time;
      active = next;
    }
    const unit =
      2 * Math.abs(projected(0.5, 0.56)[1] - projected(0.5, 0.06)[1]);
    if (shot!.scene === 2) {
      warmth = mix(warmth, next === "fire" ? 1 : 0, 1 - Math.exp(-6 * dt));
      smoke(projected(0.361, 0.558), unit, time, dt, hand, vx, shot!.plume);
      vx *= Math.exp(-7 * dt);
      fire();
      const age = time - hammerAt;
      response[0] =
        age < 0.24
          ? smooth(0, 0.24, age)
          : age < 0.4
            ? 1 - ((age - 0.24) / 0.16) ** 2
            : age < 0.68
              ? 0.15 *
                Math.abs(Math.sin((age - 0.4) * 22)) *
                (1 - smooth(0.4, 0.68, age))
              : 0;
      if (strike && age >= 0.4) {
        strike = false;
        ring();
      }
      return;
    }
    const flutter = time - leavesAt,
      page = time - paperAt;
    response[2] = flutter < 1.65 ? direction * flutter : 0;
    response[3] = smooth(0, 0.45, page) * (1 - smooth(0.45, 1.49, page));
    const age = time - penAt;
    response[1] =
      smooth(0, 0.36, age) * (1 - smooth(0.36, 1.27, age));
    if (age >= 2.45) return;
    const [px, py] = projected(0.696, 0.828);
    const s = smooth(0.7, 1.44, age);
    if (!s) return;
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = (1 - smooth(1.48, 2.45, age)) * 0.92;
    g.translate(px, py + unit * 0.01 * s);
    g.rotate(-0.184);
    g.scale(1, 0.47);
    g.fillStyle = "#07131a";
    g.beginPath();
    g.arc(0, 0, unit * 0.013 * s, 0, 7);
    g.fill();
    g.fillStyle = "#a8bdbe";
    g.beginPath();
    g.ellipse(
      -unit * 0.004 * s,
      -unit * 0.006 * s,
      unit * 0.004 * s,
      unit * 0.0018 * s,
      0,
      0,
      7,
    );
    g.fill();
  }
  function fire() {
    const f =
      0.56 +
      warmth * 0.82 +
      0.086 * Math.sin(time * 3.8) +
      0.081 * Math.sin(time * 8.2) +
      0.063 * Math.cos(time * 13);
    g.globalCompositeOperation = "screen";
    pool(0.174, 0.448, Math.min(150, h * 0.18), "#da5814", f * 0.73);
    pool(0.188, 0.46, 38, "#ff8a28", f * 0.56);
  }
  return {
    brush,
    response,
    get moving() {
      return time - hammerAt < 0.76;
    },
    clear,
    view(s?: Shot) {
      if (s?.scene !== shot?.scene) clear();
      shot = s;
    },
    move(px: number, py: number) {
      vx = Math.min(1, Math.max(-1, (px - lastX) / 14));
      lastX = px;
      pointer = [px, py];
      return !!onProp(px, py) || hit(px, py);
    },
    leave() {
      pointer = undefined;
    },
    tap(px: number, py: number) {
      touched = onProp(px, py);
      if (touched) {
        x = px;
        y = py;
        lastTap = time;
        active = undefined;
        if (touched === "hammer") {
          strike = true;
          if (time - hammerAt > 0.68) hammerAt = time;
        }
        return "prop";
      }
      if (!hit(px, py)) return false;
      x = px;
      y = py;
      lastTap = time;
      if (shot!.scene === 1) {
        sprinkle(x, y, 7);
        speed = 6;
      }
      if ((shot!.scene === 0 || shot!.scene === 4) && time - pulse > 4) {
        pulse = time;
        latched = true;
      }
      return true;
    },
    render(width: number, height: number, t: number) {
      const dt = Math.min(0.065, t - time);
      time = t;
      w = width;
      h = height;
      if (!shot) return;
      if (shot.scene < 0) {
        if (shot.plume > 0) {
          const unit =
            2 * Math.abs(projected(0.5, 0.56)[1] - projected(0.5, 0.06)[1]);
          smoke(
            projected(0.361, 0.558),
            unit,
            time,
            dt,
            undefined,
            0,
            shot.plume,
          );
        }
        return;
      }
      const scene = shot.scene;
      const tap = time - lastTap < 0.52;
      const hand: Point | undefined = tap ? [x, y] : pointer;
      const over = tap
        ? !touched
        : !!(pointer && !onProp(...pointer) && hit(...pointer));
      if (over && !hovered) entered = time;
      if (!over) latched = false;
      hovered = over;
      if (over && !tap && pointer) {
        [x, y] = pointer;
      }
      g.save();
      if (scene === 0 || scene === 4) lights(over);
      else {
        if (scene === 1) rippleLeaves(dt, over);
        else {
          force = mix(force, over ? 1 : 0, 1 - Math.exp(-dt * 8.7));
          props(dt, hand);
        }
        const k = 1 - Math.exp(-dt * 17);
        brush[0] = mix(brush[0], x / w, Math.abs(brush[2]) < 0.012 ? 1 : k);
        brush[1] = mix(brush[1], y / h, Math.abs(brush[2]) < 0.012 ? 1 : k);
        brush[2] = force;
      }
      g.restore();
    },
  };
}
