import * as T from "three";
import type { Build } from "./build";
import { center, halfWidth, path } from "./route";
const V = T.Vector3,
  { sin, cos, PI } = Math;
export function trees(b: Build, world: T.Group) {
  const { random: r, beam, solid, ball } = b;
  const patches = new Map<string, { points: number[]; colors: number[] }>();
  const col = new T.Color();
  function leaf(a: T.Vector3, end: T.Vector3, w: number, c: string, l: number) {
    const key = Math.floor(a.x / 12) + "," + Math.floor(a.z / 12);
    if (!patches.has(key)) patches.set(key, { points: [], colors: [] });
    const { points, colors } = patches.get(key)!;
    const mid = a.clone().lerp(end, 0.46),
      right = new V(end.z - a.z, 0, a.x - end.x).normalize().multiplyScalar(w);
    mid.y += w * 0.46;
    const left = mid.clone().sub(right);
    mid.add(right);
    col.set(c).multiplyScalar(l);
    for (const v of [a, mid, end, end, left, a]) {
      points.push(v.x, v.y, v.z);
      colors.push(col.r, col.g, col.b);
    }
  }
  const plots = b.solids.filter(
    (o) => o.name === "house" || o.name === "chapel",
  );
  const clear = (x: number, z: number, margin: number) =>
    !plots.some((o) => o.box.distanceToPoint(new V(x, 1, z)) < margin);
  function palm(x: number, z: number, h: number) {
    if (!clear(x, z, 0.32)) return;
    let p = new V(x, -0.32, z);
    const tilt = r() * 1.3 - 0.65;
    solid("palm", x, h * 0.5, z, 1.4, h, 1.2);
    for (let k = 1; k <= 10; k++) {
      const q = new V(x + tilt * sin(k * 0.17), h * k * 0.1, z);
      beam(p, q, 0.38 - k * 0.014, "bark", "#e2c09d");
      p = q;
    }
    for (let k = 0; k < 15; k++) {
      const theta = 2.4 * k,
        span = (0.3 + r() * 0.19) * h,
        drop = 0.48 + r() * 0.82;
      const d = new V(cos(theta), 0, sin(theta)),
        side = new V(-d.z, 0, d.x);
      function at(t: number) {
        return p
          .clone()
          .addScaledVector(d, span * t)
          .addScaledVector(new V(0, 1, 0), span * (1.18 * t - drop * t * t));
      }
      for (let j = 0; j < 4; j++)
        beam(
          at(j * 0.25),
          at((j + 1) * 0.25),
          0.047 - j * 0.007,
          "wood",
          "#ded390",
        );
      const light = 0.6 + r() * 0.72;
      for (let j = 0; j < 30; j++) {
        const t = 0.021 + j * 0.032,
          root = at(t);
        for (const s of [-1, 1]) {
          const w = (0.49 + r() * 0.29) * sin(PI * t) ** 0.54;
          const q = root
            .clone()
            .addScaledVector(side, w * s)
            .addScaledVector(d, 0.24 + 0.14 * t);
          q.y -= w * (0.41 + 0.71 * t + r() * 0.39);
          leaf(root, q, 0.078, "#708239", light * (0.74 + r() * 0.41));
        }
      }
    }
  }
  function bush(x: number, y: number, z: number, size: number, count: number) {
    const base = new V(x, y, z);
    for (let n = 0; n < count; n++) {
      const a = r() * 6.28,
        h = r() * 0.95;
      const dir = new V(sin(a), h * 1.4 - 0.35, cos(a))
        .normalize()
        .multiplyScalar(size);
      const from = base
        .clone()
        .addScaledVector(dir, r() * (y < 1 ? 0.09 : 0.49));
      const end = base.clone().addScaledVector(dir, 0.65 + r() * 0.48);
      leaf(
        from,
        end,
        size * (0.05 + r() * 0.097),
        n % 3 ? "#536125" : "#81903a",
        (0.49 + 0.79 * h) * (0.5 + r() * 0.65),
      );
    }
  }
  function tree(x: number, z: number, h: number) {
    if (
      !clear(x, z, h * 0.074) ||
      (Math.abs(x - center(z)) < halfWidth(z) + 0.7 && Math.abs(z) < 26)
    )
      return;
    const p = new V(x, h * 0.54, z);
    beam(new V(x, -0.28, z), p, h * 0.056, "bark", "#b5a38a");
    solid("tree", x, h * 0.3, z, h * 0.102, h * 0.6, h * 0.102);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        d = h * (0.18 + r() * 0.22),
        q = new V(x + d * cos(a), h * (0.64 + r() * 0.39), z + d * sin(a));
      beam(p, q, h * 0.028, "bark", "#c8aa8c");
      for (let j = 0; j < 4; j++) {
        const m = q
          .clone()
          .add(new V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(h * 0.32));
        beam(q, m, h * 0.011, "bark", "#c8aa8c");
        bush(m.x, m.y, m.z, h * 0.107, 38);
      }
    }
  }
  const palms = [
    [4.52, 8.9, 9],
    [-4.36, 9.55, 10],
    [-7.6, 6.45, 7.9],
    [8.9, 6.66, 8.73],
    [3.38, -4.1, 8.2],
    [-3.45, -4.42, 8.92],
    [-3.3, -15.1, 9.6],
    [3.58, -15.5, 9],
    [4, -25.49, 9.9],
    [-5.54, -26.3, 10.9],
    [12.6, -24.6, 9.1],
    [23, -20, 10.9],
    [17.52, -16, 9.6],
    [24, -9.7, 9.4],
    [17.45, -5.79, 10.8],
    [24, 1, 8],
    [17.5, 5.7, 10.6],
    [21.5, 13.5, 9],
    [6.25, 21.58, 11.5],
    [0.3, 30.6, 11],
    [-5, 20, 9],
    [-5.6, 15, 10],
  ];
  for (const [x, z, h] of palms) palm(x, z, h);
  for (const [x, z, h] of [
    [9, 11, 8],
    [-13, 5, 12],
    [13, -16, 9.6],
    [23, -21, 9],
    [17.6, -6.1, 9],
    [24.4, 1.1, 9],
    [15, 6, 8],
    [17.1, 21.3, 10],
    [7.2, 30, 11],
    [-6.1, 20, 11],
    [-5.45, 15, 12.6],
    [5.7, 14.6, 8],
    [-7, -26, 12],
    [3.3, -25, 9],
  ])
    tree(x, z, h);
  for (let i = 0; i < 47; i++) {
    const a = i * 2.4,
      rad = 36 + r() * 12;
    tree(9 + rad * cos(a), 1 + rad * sin(a), 9 + r() * 11);
  }
  const samples = path.getSpacedPoints(160);
  const free = (x: number, z: number) =>
    !samples.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 3.7);
  for (let i = 0; i < 470; i++) {
    const z = r() * 51 - 24,
      s = r() > 0.5 ? 1 : -1;
    const x =
      i % 2
        ? center(z) + s * (halfWidth(z) + 0.13 + r() * 0.77)
        : 20.5 + s * (2.51 + r() * 0.93);
    if (!free(x, z) || (z > 4.2 && z < 7.6) || (x > 15 && r() < 0.45)) continue;
    const scale = 0.14 + r() ** 2 * 0.84;
    bush(x, 0.04, z, scale, 46);
    if (i % 4 === 0)
      for (let j = 0; j < 7; j++)
        ball(
          "dark",
          i % 3 ? "#c56126" : "#eee0be",
          x + r() * 0.5 - 0.25,
          scale * 0.76 * r() + 0.15,
          z + r() * 0.6 - 0.3,
          0.067,
          0.08,
          0.064,
        );
  }
  for (let i = 0; i < 210; i++) {
    const a = i * 2.4,
      rad = 23 + 9 * r(),
      x = 9 + rad * cos(a),
      z = 1 + rad * sin(a);
    if (
      free(x, z) &&
      clear(x, z, 0.5) &&
      (Math.abs(z) > 27 || Math.abs(x - center(z)) > halfWidth(z) + 1.3)
    )
      bush(x, 0.096, z, 0.61 + r() * 0.91, 86);
  }
  const mat = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  const breeze = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze;
    shader.vertexShader =
      "uniform float breeze;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 transformed.x+=min(position.y*.007,.06)*sin(position.z*.64+position.x*.85+breeze);`,
      );
  };
  // Thickets mark the far bank and the bend back into town.
  for (let j = 0; j < 180; j++) {
    const x = 2 + r() * 29,
      z = 17 + r() * 15;
    if (!clear(x, z, 0.2) || !free(x, z) || x < halfWidth(z) + 1) continue;
    bush(x, 0.047, z, 0.35 + r() * 1.1, 72);
  }
  for (const [x, z, h] of [
    [14, 31, 9],
    [16, 27, 9.3],
    [24, 21.9, 11],
    [-6.6, 31, 10.5],
    [20.7, 20.6, 8],
    [4.3, 30.4, 8.5],
    [6.2, 20.7, 8.4],
    [17.4, 10, 8.3],
    [13.3, 13.8, 8.9],
  ]) {
    if (free(x, z)) palm(x, z, h);
  }
  // River reeds and clumps of grass along the lane.
  for (let j = 0; j < 1500; j++) {
    const z = r() * 44 - 24,
      sign = r() > 0.5 ? 1 : -1;
    const x =
      j % 2
        ? center(z) + (halfWidth(z) + 0.5 + r() * 0.82) * sign
        : 20.6 + sign * (2.28 + r() * 1.68);
    if (!free(x, z)) continue;
    for (let k = 0; k < 8; k++) {
      const root = new V(x + r() * 0.19, 0, z + r() * 0.19);
      leaf(
        root,
        root
          .clone()
          .add(new V(r() * 0.19 - 0.1, 0.06 + r() * 0.27, r() * 0.14 - 0.07)),
        0.017,
        "#858048",
        0.55 + r() * 0.81,
      );
    }
  }
  for (const { points, colors } of patches.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const canopy = new T.Mesh(g, mat);
    canopy.receiveShadow = canopy.castShadow = true;
    world.add(canopy);
  }
  return breeze;
}
