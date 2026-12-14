import * as T from "three";
import { Water } from "three/examples/jsm/objects/Water.js";
import { village } from "./architecture";
import { builder, loadMaterials } from "./build";
import { trees } from "./trees";
import { center, halfWidth } from "./route";

function ripples() {
  const n = 128,
    values = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = (x * Math.PI * 2) / n,
        b = (y * Math.PI * 2) / n;
      let dx = 0,
        dy = 0;
      for (let k = 1; k <= 10; k++) {
        const phase = Math.cos(
          a * ((k % 4) + 1) + b * (k % 2 ? 2 * k : -k) + k * k,
        );
        dx += phase * ((k % 4) - 1.5) * 2.5;
        dy += phase * (k % 2 ? 9 : -7);
      }
      values.set([128 + dx, 128 + dy, 250, 255], 4 * (y * n + x));
    }
  const t = new T.DataTexture(values, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function town() {
  const world = new T.Group();
  const materials = loadMaterials(),
    b = builder(materials),
    { random: r, box, add } = b;
  village(b);
  const breeze = trees(b, world);
  const rock = new T.IcosahedronGeometry(0.54, 1);
  const position = rock.attributes.position;
  for (let j = 0; j < position.count; j++) {
    const p = new T.Vector3().fromBufferAttribute(position, j);
    p.multiplyScalar(1 + 0.17 * Math.sin(11 * p.x + 7 * p.z + 3 * p.y));
    position.setXYZ(j, p.x, p.y, p.z);
  }
  rock.computeVertexNormals();
  for (const s of [-1, 1]) {
    for (let j = -25; j < 26; j++) {
      const z = j + 0.5,
        x = center(z) + s * halfWidth(z);
      const tangent =
        center(z + 0.5) -
        center(z - 0.5) +
        s * (halfWidth(z + 0.5) - halfWidth(z - 0.5));
      box(
        "stone",
        "#aa9f83",
        x + s * 0.17,
        -0.58,
        z,
        0.49,
        1.22,
        1.073,
        0,
        Math.atan(tangent),
      );
      if (j < 8)
        box(
          "stone",
          "#d9c9ac",
          x + s * 0.17,
          0.074,
          z,
          0.62,
          0.128,
          1.052,
          0,
          Math.atan(tangent),
        );
      for (let k = 0; k < 6; k++) {
        const size = 0.12 + r() * 0.75;
        add(
          rock,
          "stone",
          "#cfbba3",
          x - s * r() * 0.67,
          -0.66,
          z + r() - 0.5,
          size,
          size * 0.83,
          size * 0.93,
          r(),
          r(),
          r(),
        );
      }
    }
  }
  for (let k = 0; k < 490; k++) {
    const z = r() * 40 - 23,
      x = 20 + r() * 6 - 3;
    const f = 0.08 + r() * 0.17;
    add(
      rock,
      "stone",
      "#ae9272",
      x,
      -0.038,
      z,
      f,
      0.067 + r() * 0.04,
      f * 0.83,
      0,
      r() * 3,
    );
  }
  const dirt = materials.pbr("park_dirt", 0.17, 0.61);
  dirt.color.set("#e7c3a0");
  const pavement = materials.pbr("stony_dirt_path", 0.19, 0.46);
  pavement.color.setRGB(1.47, 1.37, 1.22);
  function plane(
    w: number,
    d: number,
    x: number,
    y: number,
    z: number,
    m: T.Material,
  ) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, d), m);
    mesh.position.set(x, y, z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    mesh.geometry.attributes.uv.array.forEach(
      (value, i) =>
        (mesh.geometry.attributes.uv.array[i] = value * (i % 2 ? d : w)),
    );
    world.add(mesh);
  }
  plane(180, 180, 0, -0.87, 0, pavement);
  plane(180, 66, 0, 0, -58, dirt);
  plane(180, 65, 0, 0, 58.5, dirt);
  // Bank meshes follow the contours of the river channel and carry continuous world-space UVs.
  for (const side of [-1, 1]) {
    const pos: number[] = [],
      uv: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 102; i++) {
      const z = i * 0.5 - 25,
        x = center(z) + side * halfWidth(z);
      pos.push(x, 0, z, side * 88, 0, z);
      uv.push(x, -z, side * 88, -z);
      const k = i * 2;
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
    const g = new T.BufferGeometry();
    if (side === 1) indices.reverse();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, dirt);
    mesh.receiveShadow = true;
    world.add(mesh);
  }
  // Irregular, planted ridge encircles the entire camera path.
  const ridge = new T.PlaneGeometry(220, 220, 133, 133);
  const p = ridge.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getY(i),
      dist = Math.hypot(x, z);
    const height =
      17 +
      5 * Math.sin(x * 0.24) +
      5 * Math.cos(z * 0.17) +
      2 * Math.sin(x * 0.68 + z * 0.25) +
      r() * 1.57;
    p.setZ(i, -2 + T.MathUtils.smoothstep(dist, 31, 70) * height);
    ridge.attributes.uv.setXY(i, x * 0.036, z * 0.036);
  }
  ridge.computeVertexNormals();
  const hills = new T.Mesh(
    ridge,
    new T.MeshLambertMaterial({ map: dirt.map, color: "#557246" }),
  );
  hills.rotation.x = -Math.PI / 2;
  hills.position.x = 8;
  world.add(hills);
  // Cap the channel at both ends with stone quay walls, just below ground level.
  box("stone", "#beae97", 0, -0.58, -25.18, 6, 1.15, 0.48);
  box("stone", "#beae97", 0, -0.58, 26.2, 10, 1.15, 0.52);
  for (let i = -5; i <= 5; i++) {
    box("stone", "#d1c9b8", i, 0.04, 26.19, 0.992, 0.16, 0.58);
    if (i % 2 === 0) box("stone", "#b9ab91", i, 0.5, 26.19, 0.36, 1, 0.36);
  }
  box("wood", "#a68662", 0, 0.86, 26.19, 8.4, 0.15, 0.15);
  b.finish(world);
  const sun = new T.DirectionalLight(0xffdfad, 3.05);
  sun.target.position.set(8, 0, 0);
  sun.position.set(-27, 29, 18);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -43,
    right: 43,
    top: 37,
    bottom: -37,
    near: 1,
    far: 105,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.00024;
  world.add(sun, sun.target, new T.HemisphereLight(0xfff2df, 0xc5a487, 1.25));
  const water = new Water(new T.PlaneGeometry(12, 51), {
    waterNormals: ripples(),
    textureWidth: 512,
    textureHeight: 512,
    distortionScale: 0.49,
    sunDirection: sun.position.clone().sub(sun.target.position).normalize(),
    sunColor: 0xffdc9d,
    waterColor: 0x227a71,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.48, 0.5);
  water.material.uniforms.size.value = 23;
  water.material.fragmentShader = water.material.fragmentShader
    .replace("float rf0 = 0.3;", "float rf0 = 0.17;")
    .replace(
      "vec3( 0.1 ) + reflectionSample * 0.9",
      "vec3(0.01,0.07,0.065) + reflectionSample * 0.78",
    );
  const mirror = water.onBeforeRender.bind(water);
  let low = false,
    frame = 0;
  water.onBeforeRender = (...args) => {
    if (!low || frame++ % 3 === 0) mirror(...args);
  };
  world.add(water);
  return {
    world,
    sky: materials.sky,
    water,
    breeze,
    reduceCost() {
      low = true;
    },
  };
}
