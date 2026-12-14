import { progress, duration, type Work, type Point } from "./gold";
const { sin, cos, PI, pow } = Math;
export const clamp = (n: number, l: number, h: number) =>
  Math.min(h, Math.max(l, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
const tau = PI * 2;
const eye = { x: 203, y: 161 };
export function socket(p: Point) {
  const dx = p.x - eye.x,
    dy = p.y - eye.y;
  const r = Math.hypot(dx / 39, dy / 25);
  return { x: eye.x + dx / Math.max(1, r), y: eye.y + dy / Math.max(1, r) };
}
export const tailPoint = (p: Point) => ({
  x: clamp(p.x, 559, 744),
  y: clamp(p.y, 135, 225),
});
function profile(f: Work) {
  const t = progress(f),
    n = Math.max(1, f.hits.length);
  const heat = f.hits.reduce((a, b) => a + b.heat, 0) / n;
  const spread = f.hits.reduce((a, b) => a + (b.y - 180), 0) / n;
  const left = mix(213, 117, t),
    right = mix(587, 548, t);
  function edge(x: number, s: number) {
    const a = clamp((x - left) / (right - left), 0, 1);
    const round = pow(Math.max(0, sin(PI * a)), 0.32);
    const height =
      pow(Math.max(0, sin(PI * a)), 0.68) *
      (1.36 - 1.04 * a) *
      (116 - heat * 0.32);
    return (
      180 +
      mix(
        s * round * 64,
        s * (height + 13 * a) + spread * 0.24 * sin(PI * a) - 7 * sin(tau * a),
        t,
      ) +
      (sin(39 * a + s) + sin(21 * a) + 0.6 * sin(84 * a)) * (1 - t) * 2.1
    );
  }
  const path = new Path2D();
  for (const s of [-1, 1])
    for (let i = 0; i <= 112; i++) {
      const x = mix(left, right, s === 1 ? 1 - i / 112 : i / 112);
      path.lineTo(x, edge(x, s));
    }
  path.closePath();
  return { left, right, path, edge, t, heat };
}
export function hitTest(f: Work, p: Point) {
  const { left, right, edge } = profile(f);
  return (
    p.x >= left && p.x <= right && p.y >= edge(p.x, -1) && p.y <= edge(p.x, 1)
  );
}
let texture: HTMLCanvasElement;
// Reuse a seeded field of tool facets. No bitmap readbacks in the render loop.
function facets() {
  if (texture) return texture;
  texture = document.createElement("canvas");
  texture.width = 560;
  texture.height = 320;
  const g = texture.getContext("2d")!;
  let seed = 723;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16500; i++) {
    const x = rand() * 560,
      y = rand() * 320,
      r = rand() ** 4 * 7 + 0.32;
    g.fillStyle = rand() < 0.55 ? "rgba(58,18,3,.18)" : "rgba(255,255,192,.24)";
    g.beginPath();
    g.ellipse(x, y, r, r * 0.65, rand() * PI, 0, tau);
    g.fill();
  }
  return texture;
}
export function drawGold(
  canvas: HTMLCanvasElement,
  f: Work,
  aim: Point | null,
  age: number,
  reduce: boolean,
  layer = false,
) {
  const g = canvas.getContext("2d")!;
  g.setTransform(canvas.width / 800, 0, 0, canvas.height / 360, 0, 0);
  if (!layer) g.clearRect(0, 0, 800, 360);
  const { path, left, right, edge, t, heat } = profile(f);
  const melting = f.phase === "melt";
  const time = melting ? clamp((Date.now() - f.meltAt) / duration, 0, 1) : 0;
  const collapse = smooth((time - 0.18) / 0.55);
  const last = f.hits.at(-1);
  const shock = reduce ? 0 : Math.max(0, 1 - age / 220);
  function gradient(
    x: number,
    y: number,
    a: number,
    b: number,
    colors: string[],
  ) {
    const gr = g.createLinearGradient(x, y, a, b);
    colors.forEach((v, i) => gr.addColorStop(i / (colors.length - 1), v));
    return gr;
  }
  const metal = gradient(0, 72, 16, 291, [
    "#8e4c1c",
    "#ffde83",
    "#875024",
    "#e8ab46",
    "#fff4ac",
    "#cd8430",
    "#854217",
    "#57240d",
    "#b16618",
    "#fff6ae",
  ]);
  const outline = gradient(0, 67, 15, 280, [
    "#fff8c8",
    "#d89440",
    "#6f2d09",
    "#ffe898",
    "#945017",
  ]);
  function stroke(
    p: Path2D | string,
    c: string | CanvasGradient,
    width: number,
  ) {
    g.lineWidth = width;
    g.strokeStyle = c;
    g.stroke(typeof p === "string" ? new Path2D(p) : p);
  }
  function oval(
    x: number,
    y: number,
    r: number,
    h: number,
    c: string | CanvasGradient,
  ) {
    g.beginPath();
    g.ellipse(x, y, r, h, 0, 0, tau);
    g.fillStyle = c;
    g.fill();
  }
  function bead(x: number, y: number, r: number) {
    const glow = g.createRadialGradient(
      x - r * 0.31,
      y - r * 0.47,
      0.1,
      x,
      y,
      r,
    );
    ["#fffed8", "#ffcf4c", "#d65e0e", "#722800", "#ffc454"].forEach((v, i) =>
      glow.addColorStop(i / 4, v),
    );
    oval(x, y, r, r, glow);
  }
  function ring(p: Point, r: number) {
    g.save();
    g.lineWidth = 1.55;
    g.strokeStyle = "#fff2be";
    g.shadowColor = "#301404";
    g.shadowBlur = 3;
    g.beginPath();
    g.arc(p.x, p.y, r, 0, tau);
    g.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      g.beginPath();
      g.moveTo(p.x + (r - 4) * cos(a), p.y + (r - 4) * sin(a));
      g.lineTo(p.x + (r + 7) * cos(a), p.y + (r + 7) * sin(a));
      g.stroke();
    }
    g.restore();
  }
  // A scribed pattern on the anvil shows where the unfinished gold will go.
  if (t < 1) {
    g.save();
    g.globalAlpha *= 0.54 * (1 - t);
    g.setLineDash([3, 5]);
    stroke(
      "M117 180 Q229 3 522 162 Q622 101 708 93 Q684 131 637 180 Q685 230 708 267 Q615 251 522 198 Q243 353 117 180Z",
      "#f7db9e",
      1.5,
    );
    g.restore();
  }
  g.save();
  g.translate(400, 180 + shock * 4 * sin(age * 0.078) + collapse * 49);
  g.scale(1 - collapse * 0.58, 1 - collapse * 0.88);
  g.translate(-400, -180);
  g.globalAlpha *= 1 - smooth((time - 0.53) / 0.17);
  if (melting) {
    // An uneven meniscus consumes the fine work from the belly upwards.
    const boundary = new Path2D();
    boundary.moveTo(0, -200);
    boundary.lineTo(800, -200);
    for (let i = 800; i >= 0; i -= 4)
      boundary.lineTo(
        i,
        360 -
          collapse * 350 +
          collapse * (sin(i * 0.057 + time * 12) * 19 + sin(i * 0.15) * 8),
      );
    boundary.closePath();
    g.clip(boundary);
  }
  g.save();
  g.shadowOffsetY = 10;
  g.shadowBlur = 18;
  g.shadowColor = "#030100ee";
  g.fillStyle = "#321204";
  g.fill(path);
  g.restore();
  function fan(
    root: Point,
    tip: Point,
    base: number,
    span: number,
    curve: number,
    count: number,
  ) {
    const dx = tip.x - root.x,
      dy = tip.y - root.y;
    g.save();
    g.translate(root.x, root.y);
    g.rotate(Math.atan2(dy, dx));
    const len = Math.hypot(dx, dy);
    function ray(i: number) {
      const h = i * 2 - 1;
      const x =
          len * (0.62 + 0.38 * pow(Math.abs(h), 1.25) + 0.08 * sin(h * 3.9)),
        y = h * span + curve * Math.cos(i * PI);
      return [
        h * base,
        len * 0.32,
        h * base + curve,
        len * 0.55,
        y * 0.65 + curve,
        x,
        y,
      ];
    }
    const p = new Path2D();
    for (let i = 0; i <= count; i++) {
      const [b, u, v, w, k, x, y] = ray(i / count);
      if (!i) {
        p.moveTo(0, b);
        p.bezierCurveTo(u, v, w, k, x, y);
      } else if (i === count) {
        p.lineTo(x, y);
        p.bezierCurveTo(w, k, u, v, 0, b);
      } else p.lineTo(x, y + sin(i * 1.7) * 1.5);
    }
    p.closePath();
    g.fillStyle = gradient(0, -span, len, span, [
      "#8a4712",
      "#ffdc70",
      "#844315",
      "#cf8a2e",
      "#fff1a8",
      "#8b460a",
    ]);
    g.fill(p);
    stroke(p, "#462107", 4);
    stroke(p, "#ffce62", 1.8);
    for (let i = 1; i < count; i++) {
      const [b, u, v, w, k, x, y] = ray(i / count);
      const line = new Path2D();
      line.moveTo(0, b);
      line.bezierCurveTo(u, v, w, k, x, y);
      stroke(line, "#482006a8", 2.25);
      g.translate(0, 1.2);
      stroke(line, "#ffe794d9", 1.1);
      g.translate(0, -1.2);
    }
    g.restore();
  }
  if (t > 0.22) {
    g.save();
    g.globalAlpha *= smooth((t - 0.22) / 0.7);
    fan({ x: 315, y: 125 }, { x: 406, y: 49 }, 48, 51, 13, 24);
    fan({ x: 354, y: 227 }, { x: 438, y: 278 }, 32, 31, -8, 14);
    fan(
      { x: 515, y: 180 },
      { x: Math.max(575, f.tail.x), y: f.tail.y + collapse * 75 },
      16,
      24 + (f.tail.x - 559) * 0.46,
      8,
      34,
    );
    g.restore();
  }
  g.save();
  g.translate(0, 6);
  g.fillStyle = "#693209";
  g.fill(path);
  stroke(path, "#2b1005", 3);
  g.restore();
  g.fillStyle = metal;
  g.fill(path);
  stroke(path, outline, 5);
  g.save();
  g.clip(path);
  g.save();
  g.globalAlpha *= 0.57;
  g.drawImage(facets(), 65, 20);
  g.restore();
  // Each column of scales follows the changing dorsal and ventral edges.
  if (t > 0.08) {
    g.save();
    g.globalAlpha *= smooth(t * 1.6);
    g.clip(new Path2D("M232 80 Q335 152 249 265 L215 330 H600 V10 H205 Z"));
    const size = [13, 19, 26][f.grain];
    for (let x = right, j = 0; x > 207; x -= size * 0.86, j++) {
      const ht = (edge(x, 1) - edge(x, -1)) / 2;
      const cy = edge(x, 1) - ht;
      for (let i = -10; i <= 10; i++) {
        const y = cy + (i + (j % 2) * 0.5) * size * 1.24;
        if (Math.abs(y - cy) > ht + size) continue;
        const p = new Path2D();
        p.moveTo(x - size * 0.33, y - size * 0.65);
        p.bezierCurveTo(
          x + size * 0.94,
          y - size * 0.53,
          x + size * 0.92,
          y + size * 0.5,
          x - size * 0.33,
          y + size * 0.65,
        );
        g.fillStyle = gradient(
          x - size * 0.15,
          y - size * 0.63,
          x + size * 0.2,
          y + size * 0.54,
          ["#50200299", "#ffcf5766", "#ffef9daa", "#732d0099"],
        );
        g.fill(p);
        stroke(p, "#421500aa", 2);
        g.translate(-1, -1);
        stroke(p, "#ffec97cc", 1.1);
        g.translate(1, 1);
      }
    }
    g.restore();
  }
  for (const h of f.hits) {
    const r = [8, 14, 22][h.grain] * (0.78 + h.heat / 150);
    const d = g.createLinearGradient(h.x, h.y - r * 0.7, h.x, h.y + r * 0.7);
    d.addColorStop(0, "#371103bb");
    d.addColorStop(0.5, "#a7681422");
    d.addColorStop(1, "#fff2aace");
    oval(h.x, h.y, r, r * 0.7, d);
  }
  if (t > 0.16) {
    g.save();
    g.globalAlpha *= smooth((t - 0.16) / 0.65);
    for (const p of [
      "M221 79 Q322 142 237 264",
      "M232 80 Q335 152 249 265",
      "M122 184 Q151 194 172 183",
      "M164 154 Q181 119 216 126",
    ]) {
      stroke(p, "#7c360b", 4);
      g.translate(1, 2);
      stroke(p, "#ffdf80", 2);
      g.translate(-1, -2);
    }
    g.restore();
  }
  if (f.phase === "forge" || melting) {
    const a = melting ? smooth(time / 0.4) : (f.heat / 100) * 0.69;
    g.fillStyle = gradient(left, 85, right, 215, [
      "rgba(255,55,5," + a + ")",
      "rgba(245,59,0," + a * 0.56 + ")",
      "rgba(255,185,54," + a * 0.77 + ")",
    ]);
    g.fill(path);
  }
  if (aim && f.phase === "done" && !reduce) {
    const x = aim.x,
      y = aim.y;
    const light = g.createRadialGradient(x, y, 1, x, y, 107);
    light.addColorStop(0, "#fff4b16a");
    light.addColorStop(1, "#ffdf9100");
    g.globalCompositeOperation = "screen";
    g.fillStyle = light;
    g.fill(path);
    g.globalCompositeOperation = "source-over";
  }
  if (f.text && !melting) {
    g.save();
    const width = Math.min(158, Array.from(f.text).length * 20 + 10);
    g.fillStyle = gradient(0, 189, 0, 216, [
      "#7e4314",
      "#efbc62",
      "#ebaf50",
      "#bc7822",
    ]);
    g.beginPath();
    g.roundRect(375 - width / 2, 189, width, 27, 10);
    g.fill();
    g.font = "19px serif";
    g.textAlign = "center";
    g.fillStyle = "#ffe690";
    g.fillText(f.text, 375, 210, width - 8);
    g.fillStyle = "#3b1806";
    g.fillText(f.text, 375, 208.5, width - 8);
    g.restore();
  }
  g.restore();
  if (t >= 0.65) {
    g.save();
    g.globalAlpha *= smooth((t - 0.65) / 0.35);
    fan({ x: 268, y: 184 }, { x: 323, y: 252 }, 13, 26, 3, 13);
    g.restore();
  }
  if (f.eye) {
    const { x, y } = f.eye;
    oval(x, y, 17, 17, "#592408");
    bead(x, y, 15);
    oval(x, y, 9, 9, "#211209");
    oval(x - 3, y - 4, 3.2, 3.2, "#fff8c4");
  }
  if (f.phase === "eye") ring(f.eye ?? eye, 23);
  if (f.phase === "tail") {
    ring(f.tail, 22);
    if (f.tail.x < 600)
      stroke("M598 180 L693 180 M681 170 L693 180 L681 190", "#f1d49a", 2);
  }
  if (aim && f.phase === "forge" && hitTest(f, aim)) ring(aim, 18);
  if (last && age < 510 && !reduce) {
    g.save();
    g.globalAlpha *= 1 - age / 510;
    for (let i = 0; i < 13; i++) {
      const dt = age / 510,
        a = i * 2.4;
      oval(
        last.x + cos(a) * dt * 125,
        last.y + sin(a) * dt * 98 + 70 * dt * dt,
        2.6,
        1.6,
        "#fff4a1",
      );
    }
    g.restore();
  }
  g.restore();
  if (melting) {
    const v = smooth((time - 0.31) / 0.35),
      k = smooth((time - 0.74) / 0.26);
    if (v > 0 && k < 1) {
      g.save();
      g.globalAlpha = 1 - k;
      g.translate(400, 255 - 75 * k);
      g.scale((1.62 + 1.08 * k) * v, (0.72 + 0.25 * k) * v);
      g.shadowBlur = 25;
      g.shadowColor = "#ff5b10";
      bead(0, 0, 67);
      g.restore();
      for (let i = 0; i < 8; i++) {
        const r = (9 + 5 * sin(i * 3.75)) * sin(v * PI);
        bead(
          400 + cos(i * 4) * (1 - v) * 210,
          255 - (1 - v) * (64 + sin(i * 4) * 44),
          Math.max(0.01, r),
        );
      }
    }
    if (k > 0) {
      g.save();
      g.globalAlpha = k;
      drawGold(
        canvas,
        { ...f, phase: "forge", hits: [], eye: null, text: "" },
        null,
        1000,
        true,
        true,
      );
      g.restore();
    }
  }
}
