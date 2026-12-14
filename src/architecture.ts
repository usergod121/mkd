import * as T from "three";
import type { Build } from "./build";
const V = T.Vector3,
  pi = Math.PI;
export function village(b: Build) {
  const { box, cyl, ball, place, add, solid, beam, random: r, pick } = b;
  const timber = "#bc956e",
    iron = "#352a20",
    oak = "#866247";
  const arched = new T.Shape();
  arched.moveTo(-0.5, 0);
  arched.lineTo(-0.5, 1.35);
  arched.absarc(0, 1.35, 0.5, pi, 0, true);
  arched.lineTo(0.5, 0);
  arched.closePath();
  const opening = new T.ExtrudeGeometry(arched, {
    depth: 1,
    bevelEnabled: false,
  });
  const ring = new T.TorusGeometry(0.5, 0.04, 6, 24, pi);
  const gable = new T.Shape();
  gable.moveTo(-0.5, 0);
  gable.lineTo(0, 1);
  gable.lineTo(0.5, 0);
  gable.closePath();
  const end = new T.ExtrudeGeometry(gable, { depth: 1, bevelEnabled: false });
  const tower = new T.ConeGeometry(1, 1, 4);
  function arch(x: number, y: number, z: number, w: number, color: string) {
    add(opening, "dark", "#160f0a", x, y, z, w, w, 0.04);
    add(ring, "paint", color, x, y + 1.35 * w, z + 0.06, w, w, w);
    for (const s of [-1, 1])
      box(
        "paint",
        color,
        x + s * w * 0.51,
        y + w * 0.67,
        z + 0.05,
        w * 0.09,
        w * 1.36,
        0.13,
      );
  }
  function lamp(x: number, y: number, z: number) {
    box("metal", iron, x, y + 0.34, z + 0.16, 0.045, 0.04, 0.42);
    cyl("metal", iron, x, y + 0.26, z + 0.35, 0.035, 0.22, 0.035);
    add(
      tower,
      "metal",
      iron,
      x,
      y + 0.18,
      z + 0.35,
      0.27,
      0.16,
      0.27,
      0,
      pi / 4,
    );
    box("light", "#ffca78", x, y, z + 0.35, 0.21, 0.29, 0.21);
    for (const s of [-1, 1])
      box("metal", iron, x + s * 0.107, y, z + 0.46, 0.02, 0.3, 0.02);
    box("metal", iron, x, y - 0.16, z + 0.35, 0.29, 0.045, 0.29);
  }
  function windowFrame(
    x: number,
    y: number,
    z: number,
    color: string,
    shutter: boolean,
  ) {
    box("dark", "#150f0b", x, y, z, 1.22, 1.74, 0.06);
    for (const s of [-1, 1]) {
      box("wood", timber, x + s * 0.64, y, z + 0.042, 0.105, 1.86, 0.11);
      box("wood", timber, x, y + s * 0.88, z + 0.04, 1.41, 0.11, 0.14);
      if (shutter) {
        const xx = x + s * 0.98;
        box("wood", color, xx, y, z + 0.072, 0.56, 1.72, 0.09);
        for (let k = 0; k < 9; k++)
          box(
            "wood",
            color,
            xx,
            y - 0.74 + k * 0.18,
            z + 0.133,
            0.48,
            0.13,
            0.068,
            -0.32,
          );
      }
    }
    for (let k = -3; k <= 3; k++)
      box("metal", iron, x + k * 0.166, y, z + 0.1, 0.027, 1.66, 0.04);
    for (const dy of [-0.47, 0.47])
      box("wood", color, x, y + dy, z + 0.133, 1.26, 0.068, 0.061);
    box("stone", "#dec8ad", x, y - 0.97, z + 0.07, 1.63, 0.14, 0.34);
  }
  function house(
    x: number,
    z: number,
    a: number,
    w: number,
    floors = 1,
    main = 0,
  ) {
    place(x, z, a);
    const d = 5.2,
      h = 3.55 + (floors - 1) * 3.14,
      front = d / 2;
    const color =
      main === 1
        ? "#efc689"
        : main === 2
          ? "#efeee0"
          : pick([
              "#fee3b0",
              "#f0e6d0",
              "#ecd6ac",
              "#dac2a5",
              "#ddad80",
              "#e1dfce",
            ]);
    const trim =
      main === 2
        ? "#85aea3"
        : pick(["#a78062", "#668b85", "#836242", "#b5855f", "#92492c"]);
    const roof = pick(["#bf9b87", "#c8afa2", "#e1baa2", "#b89e94"]);
    const pitch = 0.395,
      rise = front * Math.tan(pitch);
    solid("house", 0, (h + rise) * 0.5, 0.56, w + 0.85, h + rise, d + 2.18);
    box(main || floors === 2 ? "lime" : "paint", color, 0, h * 0.5, 0, w, h, d);
    box("stone", "#b69a79", 0, 0.31, 0, w + 0.1, 0.63, d + 0.1);
    box("paint", color, 0, 0.67, 0, w + 0.145, 0.08, d + 0.14);
    add(end, "lime", color, -w / 2, h - 0.015, 0, d, rise, w, 0, pi / 2);
    for (const s of [-1, 1]) {
      const ext = s === 1 ? 1.58 : 0.58;
      const span = front + ext;
      box(
        "roof",
        roof,
        0,
        h + rise - span * 0.5 * Math.tan(pitch) + 0.07,
        s * span * 0.5,
        w + 0.9,
        0.14,
        span / Math.cos(pitch),
        s * pitch,
      );
      box(
        "wood",
        oak,
        0,
        h - ext * Math.tan(pitch) - 0.07,
        s * span,
        w + 0.96,
        0.19,
        0.12,
      );
      for (let j = -w / 2; j <= w / 2 + 0.01; j += 0.5) {
        box(
          "wood",
          timber,
          j,
          h - 0.14 - ext * 0.52 * Math.tan(pitch),
          s * (front + ext * 0.52),
          0.11,
          0.14,
          ext * 1.24,
          s * pitch,
        );
      }
      box("wood", timber, 0, h - 0.17, s * (front + 0.04), w + 0.55, 0.2, 0.2);
      for (let k = 0; k < floors; k++) {
        windowFrame(s * w * 0.297, 1.85 + 3.13 * k, front + 0.018, trim, true);
        windowFrame(s * w * 0.28, 1.87 + 3.13 * k, -front - 0.008, trim, false);
      }
      // A recessed side opening and sun-faded shutters facing the river.
      for (let j = 0; j < floors; j++) {
        const y = 1.85 + j * 3.13;
        box("dark", "#241b11", s * (w / 2 + 0.015), y, 0, 0.07, 1.72, 1.42);
        for (let k = -4; k <= 4; k++)
          box(
            "metal",
            iron,
            s * (w / 2 + 0.11),
            y,
            k * 0.15,
            0.06,
            1.68,
            0.026,
          );
        for (let k of [-1, 1]) {
          box("wood", trim, s * (w / 2 + 0.11), y, k * 1.1, 0.15, 1.72, 0.69);
          box(
            "wood",
            timber,
            s * (w / 2 + 0.1),
            y + k * 0.89,
            0,
            0.25,
            0.14,
            1.69,
          );
        }
      }
    }
    cyl(
      "roof",
      "#b18666",
      0,
      h + rise + 0.136,
      0,
      0.23,
      w + 1,
      0.22,
      0,
      0,
      pi / 2,
    );
    box("stone", "#c2ad91", 0, 0.11, front + 0.74, w + 0.24, 0.22, 1.55);
    box("stone", "#d0b492", 0, 0.057, front + 1.7, 2.4, 0.116, 0.46);
    for (let j = 0; j <= 3; j++) {
      const u = (j / 3 - 0.5) * (w - 0.42);
      box(
        "wood",
        trim,
        u,
        (h - 0.5) * 0.5,
        front + 1.26,
        0.168,
        h - 0.5,
        0.168,
      );
      box("stone", "#cbba97", u, 0.46, front + 1.26, 0.33, 0.58, 0.33);
      box("wood", trim, u, h - 0.77, front + 1.26, 0.34, 0.25, 0.34);
      for (const s of [-1, 1])
        if (j + s >= 0 && j + s <= 3)
          box(
            "wood",
            trim,
            u + s * 0.275,
            h - 1.01,
            front + 1.26,
            0.105,
            0.84,
            0.112,
            0,
            0,
            -s * 0.79,
          );
    }
    box("wood", timber, 0, h - 0.64, front + 1.26, w + 0.45, 0.22, 0.21);
    for (let k = 0; k < floors; k++) {
      const y = 0.22 + k * 3.14;
      box("dark", "#1c1109", 0, y + 1.25, front + 0.05, 1.69, 2.53, 0.11);
      for (let j of [-1, 1]) {
        const cx = j * 0.366;
        box("wood", trim, cx, y + 1.2, front + 0.119, 0.704, 2.38, 0.052);
        for (let off of [0.25, 1.1, 2.16])
          box("wood", timber, cx, y + off, front + 0.153, 0.68, 0.112, 0.055);
        box(
          "wood",
          timber,
          j * 0.839,
          y + 1.27,
          front + 0.1,
          0.145,
          2.65,
          0.24,
        );
        ball(
          "metal",
          "#ce9b53",
          j * 0.14,
          y + 1.1,
          front + 0.217,
          0.106,
          0.106,
          0.106,
        );
      }
      box("wood", timber, 0, y + 2.54, front + 0.1, 1.98, 0.18, 0.27);
      if (k) {
        box("wood", timber, 0, y - 0.062, front + 0.74, w + 0.54, 0.19, 1.68);
        for (let j = 0; j <= w * 7; j++)
          box(
            "wood",
            trim,
            j / 7 - w * 0.5,
            y + 0.5,
            front + 1.49,
            0.049,
            1,
            0.052,
          );
        for (const dy of [0.16, 1])
          box("wood", timber, 0, y + dy, front + 1.5, w + 0.32, 0.093, 0.14);
      }
    }
    lamp(-1.04, 2.36, front);
    if (main === 1) {
      box("stone", "#b5815c", -2, h + 0.82, -0.4, 0.84, 2.37, 0.8);
      box("stone", "#955c41", -2, h + 2, -0.4, 1.04, 0.25, 1.04);
      box("light", "#ffc75a", 0, 1.41, front + 0.15, 0.033, 2.32, 0.021);
    } else if (main === 2) {
      box("wood", timber, -2.08, 0.75, 4.36, 0.13, 1.5, 0.14);
      box("metal", "#8f3221", -2.08, 1.48, 4.36, 0.61, 0.52, 0.43);
      box("metal", "#461f14", -2.08, 1.76, 4.36, 0.68, 0.07, 0.48);
      box("dark", "#160d09", -2.08, 1.56, 4.58, 0.42, 0.055, 0.025);
    }
    if (!main && r() > 0.35) {
      for (let j = 0; j < 3; j++) {
        const u = w * 0.38 - j * 0.56;
        cyl("roof", "#b07850", u, 0.51, 3.57, 0.59, 0.59, 0.59);
        cyl("dark", "#413721", u, 0.817, 3.57, 0.48, 0.03, 0.48);
      }
    }
  }
  house(-6.7, 0, 0.025, 7, 1, 1);
  house(6.7, 0, -0.025, 7, 1, 2);
  house(-7.35, -9.8, pi / 2, 8.3, 2);
  house(7.85, -9.8, -pi / 2, 8.4, 1);
  house(-7.9, -20, pi / 2, 8.7, 1);
  house(6.85, -29.95, 0, 7.8, 1);
  house(16.11, -29.62, -0.13, 8.8, 2);
  house(25, -26, -0.59, 7.3);
  house(27.68, -15, -pi / 2, 8.5, 1);
  house(27.4, -4.6, -pi / 2, 9.4, 2);
  house(28.14, 5.4, -pi / 2, 8.12);
  house(27.94, 15.8, -2.15, 8.6, 2);
  house(13.79, -10.84, pi / 2, 8.9, 2);
  house(13.67, -0.28, pi / 2, 8.9);
  house(10.38, 8.74, pi * 0.56, 6.8);
  house(7.58, 15.96, pi * 0.98, 6.3);
  house(21.75, 26.68, -2.36, 7.6);
  house(9, 35, pi, 8.3, 1);
  house(-1, 34.3, pi, 8.4, 2);
  house(-9.9, 27, 2.03, 7.1);
  house(-11.54, 12.8, 1.01, 8.15, 2);
  // Church, colonnaded front, belfry and copper cross.
  place(-0.6, -32);
  solid("chapel", 0, 4, 0, 8.6, 8, 8);
  box("paint", "#f4ead1", 0, 3.2, 0, 8.6, 6.4, 7.7);
  add(end, "paint", "#efdeba", 0, 6.39, 3.56, 8.6, 2.25, 0.33);
  for (let j of [-1, 1]) {
    box(
      "roof",
      "#b1846b",
      j * 2.29,
      7.53,
      0,
      5.27,
      0.27,
      8.4,
      0,
      0,
      -j * 0.483,
    );
    for (let x of [1.89, 3.97]) {
      box("paint", "#f5e9c9", j * x, 3.2, 3.99, 0.37, 6.38, 0.47);
      box("stone", "#c99764", j * x, 0.62, 4, 0.62, 1.22, 0.72);
    }
    arch(j * 2.89, 1.56, 3.863, 1.03, "#f9e5be");
  }
  arch(0, 0.39, 3.89, 2.34, "#e6ae72");
  for (const s of [-1, 1]) {
    box("wood", timber, s * 0.536, 1.97, 3.97, 1.04, 3.06, 0.08);
    for (const y of [1, 2.66])
      box("wood", oak, s * 0.536, y, 4.04, 0.97, 0.109, 0.091);
  }
  for (let k = 0; k < 4; k++)
    box(
      "stone",
      "#dfc7a7",
      0,
      0.06 + 0.128 * k,
      5 - k * 0.29,
      8.82 - k * 0.2,
      0.13,
      1.06,
    );
  box("paint", "#fee5b9", 0, 6.21, 3.94, 8.88, 0.34, 0.61);
  box("lime", "#fff0d5", 0, 9.22, 1.7, 3.1, 5.78, 3.18);
  for (const y of [8.77, 9.13, 12])
    box("paint", "#eadbbf", 0, y, 1.7, 3.65, 0.21, 3.79);
  arch(0, 9.4, 3.32, 1.26, "#fff3d7");
  for (let j of [-1, 1])
    box("dark", "#30261d", 1.56 * j, 10.44, 1.7, 0.08, 2.17, 1.42);
  add(tower, "roof", "#826253", 0, 13.85, 1.7, 2.87, 3.56, 2.87, 0, pi / 4);
  box("metal", iron, 0, 16.11, 1.7, 0.092, 1.81, 0.091);
  box("metal", iron, 0, 16.36, 1.7, 0.97, 0.086, 0.11);
  place();
  // River crossing and shaded eaves.
  for (let i = -16; i <= 16; i++) {
    const x = i * 0.209;
    box(
      "wood",
      timber,
      x,
      0.23 + 0.19 * Math.cos(x * 0.48),
      5.8,
      0.199,
      0.152,
      1.93 + r() * 0.09,
      0,
      0,
      -0.09 * Math.sin(x * 0.48),
    );
  }
  solid("bridge", 0, 0.74, 5.8, 6.98, 1.78, 2.23);
  for (const z of [4.89, 6.71])
    for (let k = -2; k <= 2; k++) {
      const x = k * 1.62,
        at = (n: number) => new V(n, 1.24 + 0.19 * Math.cos(n * 0.48), z);
      cyl("wood", timber, x, 0.33, z, 0.145, 2.51, 0.145);
      if (k < 2) {
        beam(at(x), at(x + 1.62), 0.093);
        box("wood", oak, x + 0.81, 0.062, z, 1.65, 0.22, 0.21);
      }
    }
  // Sagging service wires frame the lane above the camera.
  for (let j = 0; j < 6; j++) {
    const x = j % 2 ? 23.95 : 17.94,
      z = j * 6.1 - 17.2;
    solid("pole", x, 3.9, z, 0.2, 7.8, 0.2);
    cyl("bark", "#d6bc99", x, 3.81, z, 0.19, 7.62, 0.19);
    box("wood", timber, x, 7.23, z, 1.57, 0.15, 0.16);
    lamp(x, 4.1, z);
    if (j === 5) continue;
    for (let f of [-0.59, 0.59]) {
      const at = (t: number) =>
        new V(
          x + f + (j % 2 ? -6.01 : 6.01) * t,
          7.33 - 3.63 * t * (1 - t),
          z + t * 6.1,
        );
      for (let n = 0; n < 12; n++)
        beam(at(n / 12), at((n + 1) / 12), 0.019, "metal", iron);
    }
  }
}
