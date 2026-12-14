// Metres, +Y down, +Z along the optical axis. Each room has its own
// principal point in the reference photograph, allowing an off-axis lens.
export const aspect = 16 / 9;
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export function smooth(a: number, b: number, t: number) {
  const p = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return p * p * (3 - 2 * p);
}
export type V = [number, number, number];
export type Point = [number, number];
export const axes: Point[] = [
  [0.5, 0.5],
  [0.819, 0.63],
  [0.498, 0.53],
  [0.824, 0.277],
  [0.5, 0.467],
  [0.881, 0.305],
  [0.5, 0.5],
];
export const lengthZ = [1.55, 6, 4.8, 3.15, 5, 3.25, 1.55];
export const artIndex = [0, 1, 5, 2, 6, 3, 4];
export const mainSet = [0, 1, 3, 5, 6];
export const oak = 7,
  stone = 8,
  tree = 9,
  palm = 10,
  grove = 11,
  linen = 12;
type Tint = number | V;
const white: V = [1, 1, 1];
const color = (t: Tint, f = 1): V =>
  typeof t === "number"
    ? [t * f, t * f, t * f]
    : [t[0] * f, t[1] * f, t[2] * f];
export type Part = { id: number; kind: number; data: Float32Array };
export const columnX = (portrait: boolean) => (portrait ? 0.855 : 1.27);
export const leftColumnX = (portrait: boolean) => (portrait ? 0.036 : -1.13);
export function setGeometry(n: number, portrait: boolean) {
  const [u, v] = axes[n],
    Z = lengthZ[n],
    img = artIndex[n];
  const groups = new Map<number, number[]>();
  // Homogeneous UVs preserve the perspective of the original camera across
  // sloping ground, tabletop and walls, even when they meet at an oblique angle.
  function face(
    id: number,
    a: V,
    b: V,
    c: V,
    d: V,
    tint: Tint = 1,
    kind = 0,
    repeat: Point = [1, 1],
  ) {
    const key = id + kind * 20;
    if (!groups.has(key)) groups.set(key, []);
    const data = groups.get(key)!,
      rgb = color(tint);
    function point(p: V, s: number, t: number) {
      const [x, y, z] = p;
      if (kind === 1 && (n === 1 || n === 2 || n === 4) && z < 0) {
        // Beyond the near edge of the photograph, keep the paving UVs
        // continuous without projecting through the optical singularity.
        const edge = y / (1 - v);
        // Project the street extension from the veranda entry point.
        // At z=edge both projections agree. Keep lamp reflections vertical.
        const depth = n === 1 ? (edge * (z + 0.49)) / (edge + 0.49) : edge;
        const shift = n === 1 ? 0.14 * (1 - depth / edge) : 0;
        data.push(
          x,
          y,
          z,
          (x + shift) / aspect + u * depth,
          depth + (edge - z) * (n === 1 ? 0.125 : 0.24),
          depth,
          ...rgb,
        );
      } else if (kind === 1 || kind === 2 || kind === 5 || kind === 7)
        data.push(x, y, z, x / aspect + u * z, y + v * z, z, ...rgb);
      else data.push(x, y, z, s * repeat[0], t * repeat[1], 1, ...rgb);
    }
    point(a, 0, 0);
    point(b, 1, 0);
    point(c, 1, 1);
    point(a, 0, 0);
    point(c, 1, 1);
    point(d, 0, 1);
  }
  const at = (x: number, y: number, z = Z): V => [
    (x - u) * aspect * z,
    (y - v) * z,
    z,
  ];
  function wall(
    l: number,
    t: number,
    r: number,
    b: number,
    z = Z,
    tint: Tint = 1,
    kind = 1,
  ) {
    face(img, at(l, t, z), at(r, t, z), at(r, b, z), at(l, b, z), tint, kind);
  }
  // Closed solids with separate texture coordinates and baked illumination
  // on every side. The dark return and the wet top are visible on a truck.
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    t: Tint,
    id = oak,
    slope = 0,
  ) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y + h / 2,
      a = y - h / 2,
      f = z - d / 2,
      k = z + d / 2;
    const p: V = [l, a, f],
      q: V = [r, a, f],
      s: V = [r, b, f],
      m: V = [l, b, f];
    const P: V = [l, a + slope, k],
      Q: V = [r, a + slope, k],
      S: V = [r, b + slope, k],
      M: V = [l, b + slope, k];
    const uv: Point = [Math.max(0.13, w * 0.72), Math.max(0.14, h * 0.7)];
    face(id, p, q, s, m, t, 0, uv);
    face(id, Q, P, M, S, color(t, 0.66), 0, uv);
    face(id, P, p, m, M, color(t, 1.19), 0, [d, h * 0.7]);
    face(id, q, Q, S, s, color(t, 0.63), 0, [d, h * 0.7]);
    face(id, P, Q, q, p, color(t, 1.54), 0, [w, d]);
    face(id, m, s, S, M, color(t, 0.39), 0, [w, d]);
  }
  const timber: V = [0.57, 0.436, 0.304],
    teal: V = [0.25, 0.46, 0.41];
  function canopy(
    left: number,
    top: number,
    z: number,
    width: number,
    height: number,
    shade: number,
    id = tree,
    tilt = 0.05,
  ) {
    sheet(id, 4, left, top, z, width, height, tilt, [
      shade * 0.81,
      shade * 0.96,
      shade * 0.97,
    ]);
  }
  // Subdivide the surface so the leading edge can stay pinned while the tips bend.
  function sheet(
    id: number,
    kind: number,
    left: number,
    top: number,
    z: number,
    width: number,
    height: number,
    tilt: number,
    tint: V,
  ) {
    const cols = kind === 6 ? 36 : n === 1 ? 22 : 12,
      rows = kind === 6 ? 34 : n === 1 ? 22 : 10;
    const data: number[] = [];
    function node(i: number, j: number) {
      const a = i / cols,
        b = j / rows;
      const depth = z + tilt * a + (kind === 6 ? 0.024 * Math.sin(31 * a) : 0);
      data.push(
        ...at(left + width * a, top + height * b, depth),
        a,
        b,
        1,
        ...tint,
      );
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        node(i, j);
        node(i + 1, j);
        node(i + 1, j + 1);
        node(i, j);
        node(i + 1, j + 1);
        node(i, j + 1);
      }
    const key = kind * 20 + id;
    groups.set(key, (groups.get(key) ?? []).concat(data));
  }
  if (n === 0 || n === 6) {
    const x = columnX(portrait);
    wall(
      -1,
      -1,
      2,
      2,
      13,
      n === 6 ? [0.83, 0.92, 0.94] : white,
      n === 0 ? 2 : 1,
    );
    // Veranda: turned balusters, rails, post, mouldings and projecting lintel.
    const z = 1.55;
    const dark: V = [0.34, 0.29, 0.235];
    block(-0.75, 0.632, z, 2 * (x + 0.75), 0.066, 0.096, timber);
    block(-0.75, 0.597, z, 2 * (x + 0.75), 0.022, 0.127, [0.48, 0.455, 0.36]);
    block(-0.75, 0.684, z, 2 * (x + 0.75), 0.04, 0.068, dark);
    for (let j = 0; j < 19; j++) {
      const a = x - 0.19 - j * 0.157;
      block(a, 0.94, z, 0.041, 0.52, 0.045, dark);
      block(a, 0.748, z, 0.068, 0.045, 0.067, timber);
      block(a, 0.795, z, 0.056, 0.055, 0.055, dark);
    }
    for (const a of [x, leftColumnX(portrait)]) {
      block(a, 0, z, 0.144, 3.1, 0.172, timber);
      for (const [y, w, h] of [
        [0.58, 0.18, 0.08],
        [0.53, 0.209, 0.036],
        [0.49, 0.171, 0.04],
        [-0.6, 0.19, 0.052],
        [-0.66, 0.235, 0.082],
      ]) {
        block(a, y, z, w, h, w + 0.024, dark);
      }
      block(
        a - 0.062,
        -0.023,
        z - 0.09,
        0.014,
        1.05,
        0.025,
        [0.69, 0.54, 0.39],
      );
    }
    block(-0.58, -0.766, z, 3.9, 0.165, 0.27, dark);
    if (n === 0) {
      // Deep roof eaves and another post beyond the corner, looking onto the street.
      block(x + 0.86, -0.723, 1.77, 2.06, 0.15, 0.66, dark);
      block(x + 0.72, -0.625, 1.97, 1.59, 0.102, 0.144, timber);
      block(x + 0.14, 0, 1.82, 0.086, 1.56, 0.107, dark);
      block(x + 0.14, -0.529, 1.82, 0.158, 0.098, 0.155, timber);
      canopy(
        portrait ? 0.737 : 0.93,
        -0.25,
        1.67,
        -0.392,
        0.58,
        0.54,
        palm,
        -0.07,
      );
    }
    canopy(
      portrait ? 1.085 : 1.13,
      -0.238,
      1.02,
      -0.427,
      0.465,
      0.43,
      palm,
      -0.13,
    );
    canopy(0.1, -0.228, 1.27, 0.44, 0.421, 0.36, palm);
  } else if (n === 1) {
    // The road and the two rows of houses meet at the vanishing point.
    const l = 0.37,
      r = 0.927,
      b = 0.754;
    const L = at(l, 0)[0],
      R = at(r, 0)[0],
      Y = at(l, b)[1];
    wall(l, -2, r, b);
    for (const k of [L, R]) {
      face(img, [k, -14, Z], [k, -14, 0.14], [k, Y, 0.14], [k, Y, Z], 1, 1);
    }
    const edgeZ = Y / (1 - v);
    face(img, [L, Y, Z], [R, Y, Z], [R, Y, edgeZ], [L, Y, edgeZ], 1, 1);
    face(img, [L, Y, edgeZ], [R, Y, edgeZ], [R, Y, -0.1], [L, Y, -0.1], 1, 1);
    // The tree uses its own silhouette at the front of the house. It shares
    // the original projection only at rest. A separate plate fills in behind it.
    // Keep the trunk vertical, then carry its roots onto the paving.
    const root = 0.898;
    const treePoint = (a: number, h: number) =>
      at(
        a,
        h,
        h >= root
          ? (Y - 0.003) / (h - v)
          : mix(1.82, (Y - 0.003) / (root - v), smooth(0.57, root, h)),
      );
    const strips = [-0.8, 0.57, 0.66, 0.73, 0.79, 0.84, 0.88, root, 0.94, 0.99];
    for (let j = 1; j < strips.length; j++) {
      const a = strips[j - 1],
        b = strips[j];
      face(
        grove,
        treePoint(-0.18, a),
        treePoint(0.591, a),
        treePoint(0.591, b),
        treePoint(-0.18, b),
        1,
        5,
      );
    }
    // The facade supplies the outer stonework. Build only the inner vault.
    const rad = 0.54,
      spring = 0.18,
      back = Z + 1.02;
    for (let j = 0; j < 30; j++) {
      const arc = (m: number, d: number, r: number): V => [
        -Math.cos((m * Math.PI) / 30) * r,
        spring - Math.sin((m * Math.PI) / 30) * r,
        d,
      ];
      const a = arc(j, Z, rad),
        d = arc(j + 1, Z, rad);
      face(
        stone,
        a,
        d,
        arc(j + 1, back, rad),
        arc(j, back, rad),
        color([0.38, 0.34, 0.29], 0.78 + 0.085 * Math.cos(j * 11)),
        0,
        [0.19, 0.65],
      );
    }
    for (const k of [-rad, rad]) {
      face(
        stone,
        [k, spring, Z],
        [k, spring, back],
        [k, Y, back],
        [k, Y, Z],
        [0.36, 0.33, 0.28],
      );
    }
    // The courtyard floor continues under this vault, at the same height.
    canopy(0.58, -0.26, 1.13, -0.46, 0.492, 0.44, palm, -0.05);
    if (portrait) canopy(0.579, -0.226, 1.28, 0.197, 0.501, 0.46, palm, 0.032);
    canopy(1.17, -0.25, 1.24, -0.42, 0.495, 0.66, palm, -0.2);
  } else if (n === 2 || n === 4) {
    const alley = n === 4;
    const l = alley ? 0.429 : 0.425,
      r = alley ? 0.572 : 0.57,
      t = alley ? 0.31 : 0.306,
      b = alley ? 0.608 : 0.754;
    const ground = alley ? 0.81 : b,
      left = alley ? -0.3 : 0.287,
      right = alley ? 1.3 : 0.74;
    const L = at(left, 0)[0],
      R = at(right, 0)[0],
      Y = at(l, ground)[1];
    wall(left, -2, l, ground);
    wall(r, -2, right, ground);
    wall(l, -2, r, t);
    // Leave the alley window open. Its painted shelves would double the
    // real pigeonholes as the eye moves across the street.
    if (!alley) wall(l, t, r, b, Z, 1, 7);
    if (ground > b) wall(l, b, r, ground);
    for (const k of [L, R])
      face(img, [k, -14, Z], [k, -14, 0.08], [k, Y, 0.08], [k, Y, Z], 1, 1);
    const edgeZ = Y / (1 - v);
    face(img, [L, Y, Z], [R, Y, Z], [R, Y, edgeZ], [L, Y, edgeZ], 1, 1);
    face(img, [L, Y, edgeZ], [R, Y, edgeZ], [R, Y, -5], [L, Y, -5], 1, 1);
    const x = at(l, t)[0],
      q = at(r, t)[0],
      y = at(l, t)[1],
      h = (b - t) * Z;
    for (const [a, k] of [
      [x, -1],
      [q, 1],
    ]) {
      if (!alley) {
        block(
          a + k * 0.044,
          y + h / 2,
          Z + 0.19,
          0.096,
          h + 0.17,
          0.41,
          [0.24, 0.29, 0.22],
        );
        continue;
      }
      block(a + k * 0.046, y + h / 2, Z + 0.1, 0.104, h + 0.17, 0.32, teal);
      block(
        a + k * 0.074,
        y + h * 0.51,
        Z - 0.08,
        0.035,
        h + 0.23,
        0.088,
        timber,
      );
      if (alley) {
        for (let j = 0; j < 12; j++)
          block(
            a + k * 0.217,
            y + 0.033 + (j * h) / 12,
            Z - 0.075,
            0.258,
            0.046,
            0.09,
            teal,
            oak,
            0.049,
          );
      }
    }
    block((x + q) / 2, y - 0.049, Z + 0.18, q - x + 0.27, 0.1, 0.54, timber);
    block(
      (x + q) / 2,
      y + h + 0.047,
      Z + 0.17,
      q - x + 0.35,
      0.104,
      0.63,
      timber,
    );
  } else {
    const mail = n === 5,
      l = mail ? 0.79 : 0.672,
      r = mail ? 0.974 : 1.049,
      b = mail ? 0.596 : 0.481;
    // The desk is a separate receding surface, the envelope remains on it.
    const edge = mail ? 0.743 : 0.71;
    wall(-2, -2, l, edge);
    wall(r, -2, 3, edge);
    wall(l, b, r, edge);
    const Y = at(l, edge)[1];
    const lip = mail ? 0.16 : Y / (1 - v);
    face(img, [-15, Y, Z], [15, Y, Z], [15, Y, lip], [-15, Y, lip], 1, 1);
    if (mail) {
      // Continue the desk below its near edge while entering the window.
      face(
        oak,
        [-15, Y, lip],
        [15, Y, lip],
        [15, Y + 6, lip],
        [-15, Y + 6, lip],
        [0.14, 0.106, 0.078],
        0,
        [18, 4],
      );
    } else {
      // At the door the viewer sees below the bench. Continue the wood
      // down from the last row of the plate, rather than mirroring the tools.
      const front: V = [0.31, 0.245, 0.18];
      block(-1.7, Y + 0.102, lip + 0.085, 8, 0.21, 0.17, front);
      block(-1.7, Y + 0.236, lip + 0.168, 8, 0.064, 0.1, [0.18, 0.134, 0.085]);
      for (const leg of [-2.96, -0.42, 1.7])
        block(leg, Y + 1.37, lip + 0.32, 0.21, 2.44, 0.24, [0.2, 0.155, 0.109]);
      block(0, Y + 4.5, lip + 1.89, 32, 9, 0.18, [0.13, 0.106, 0.082]);
    }
    const x = at(l, b)[0],
      q = at(r, b)[0],
      y = at(l, b)[1];
    for (const [a, k] of [
      [x, -1],
      [q, 1],
    ]) {
      block(
        a + k * 0.042,
        y - 1.63,
        Z + 0.104,
        0.089,
        3.36,
        0.366,
        mail ? teal : timber,
      );
      block(
        a + k * 0.064,
        y - 1.63,
        Z - 0.085,
        0.023,
        3.36,
        0.065,
        [0.51, 0.47, 0.338],
      );
    }
    block((x + q) / 2, y + 0.047, Z + 0.06, q - x + 0.31, 0.093, 0.485, timber);
    block(
      (x + q) / 2,
      y + 0.098,
      Z - 0.102,
      q - x + 0.36,
      0.043,
      0.205,
      [0.31, 0.29, 0.24],
    );
    if (mail) {
      sheet(
        linen,
        6,
        0.592,
        -0.185,
        2.07,
        0.217,
        0.865,
        0.048,
        [0.71, 0.756, 0.765],
      );
      for (let i = 0; i < 21; i++)
        block(
          x - 0.122,
          y - 0.075 - i * 0.126,
          Z - 0.139,
          0.213,
          0.046,
          0.148,
          teal,
          oak,
          0.071,
        );
      block(x - 0.248, y - 1.44, Z - 0.131, 0.041, 2.95, 0.205, teal);
    } else {
      block(x - 0.232, y - 0.94, Z - 0.114, 0.039, 1.9, 0.175, timber);
      for (let j = 0; j < 3; j++)
        block(
          x - 0.134,
          y - 0.144 - j * 0.77,
          Z - 0.16,
          0.265,
          0.049,
          0.121,
          timber,
        );
    }
  }
  return [...groups].map(
    ([key, data]): Part => ({
      id: key % 20,
      kind: Math.floor(key / 20),
      data: new Float32Array(data),
    }),
  );
}
