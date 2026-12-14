import * as T from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
const V = T.Vector3;
export function loadMaterials() {
  const loader = new T.TextureLoader();
  const texture = (key: string, data = false) => {
    const t = loader.load("/materials/" + key + (data ? "_n" : "") + ".jpg");
    if (!data) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 2;
    return t;
  };
  const pbr = (key: string, repeat: number, normal = 0.7) => {
    const map = texture(key),
      normalMap = texture(key, true);
    map.repeat.setScalar(repeat);
    normalMap.repeat.setScalar(repeat);
    return new T.MeshStandardMaterial({
      map,
      normalMap,
      roughness: 0.89,
      normalScale: new T.Vector2(normal, normal),
    });
  };
  const sky = new RGBELoader().load("/materials/afternoon.hdr");
  sky.mapping = T.EquirectangularReflectionMapping;
  const mats = {
    lime: pbr("worn_plaster_wall", 0.213, 0.54),
    stone: pbr("old_stone_wall_02", 0.39),
    roof: pbr("clay_roof_tiles_02", 0.32, 0.93),
    wood: pbr("wood_planks_grey", 0.46),
    bark: pbr("palm_bark", 0.47),
    paint: pbr("plastered_wall_02", 0.34),
    metal: new T.MeshStandardMaterial({ roughness: 0.48, metalness: 0.42 }),
    dark: new T.MeshStandardMaterial({ roughness: 1 }),
    light: new T.MeshBasicMaterial({ color: 0xffd893 }),
  };
  for (const mat of Object.values(mats)) {
    if (!("normalMap" in mat) || !mat.normalMap) continue;
    // Repeat the scan per metre along each face, regardless of instance dimensions.
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        "#include <uv_vertex>",
        `
 #include <uv_vertex>
 #ifdef USE_INSTANCING
 vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec3 n=abs(normal);
 vec2 size=n.y>.7?dim.xz:(n.x>.7?dim.zy:dim.xy);
 vec2 tiled=uv*size+fract(instanceMatrix[3].xz*.51);
 vMapUv=(mapTransform*vec3(tiled,1.)).xy;
 vNormalMapUv=vMapUv;
 #endif
 `,
      );
    };
  }
  return { sky, mats, pbr };
}
export type Materials = ReturnType<typeof loadMaterials>;
export type Kind = keyof Materials["mats"];
export function builder({ mats }: Materials) {
  let seed = 316;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = <T>(xs: T[]) => xs[Math.floor(random() * xs.length)];
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.44, 0.5, 1, 12),
    sphere = new T.SphereGeometry(0.5, 10, 7);
  const batches = new Map<
    string,
    {
      shape: T.BufferGeometry;
      kind: Kind;
      matrices: T.Matrix4[];
      colors: T.Color[];
    }
  >();
  const o = new T.Object3D(),
    base = new T.Matrix4();
  const solids: { name: string; box: T.Box3 }[] = [];
  function place(x = 0, z = 0, angle = 0, y = 0) {
    base.makeRotationY(angle).setPosition(x, y, z);
  }
  function add(
    shape: T.BufferGeometry,
    kind: Kind,
    tint: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const sector =
      kind === "bark" ||
      shape === sphere ||
      shape.type === "IcosahedronGeometry"
        ? Math.floor(x / 22) + "," + Math.floor(z / 22)
        : "";
    const k = shape.uuid + kind + sector;
    if (!batches.has(k))
      batches.set(k, { shape, kind, matrices: [], colors: [] });
    const b = batches.get(k)!;
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz, "YXZ");
    o.scale.set(w, h, d);
    o.updateMatrix();
    b.matrices.push(o.matrix.clone().premultiply(base));
    b.colors.push(new T.Color(tint));
  }
  function solid(
    name: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const p = new V(x, y, z),
      a = new V(w / 2, h / 2, d / 2);
    solids.push({
      name,
      box: new T.Box3(p.clone().sub(a), p.clone().add(a)).applyMatrix4(base),
    });
  }
  const box = add.bind(null, cube),
    cyl = add.bind(null, round),
    ball = add.bind(null, sphere);
  function beam(
    a: T.Vector3,
    b: T.Vector3,
    width: number,
    kind: Kind = "wood",
    color = "#b78a61",
  ) {
    const dir = b.clone().sub(a),
      p = a.clone().lerp(b, 0.5);
    const r = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new V(0, 1, 0),
        dir.clone().normalize(),
      ),
      "YXZ",
    );
    cyl(
      kind,
      color,
      p.x,
      p.y,
      p.z,
      width,
      dir.length() + 0.01,
      width,
      r.x,
      r.y,
      r.z,
    );
  }
  function finish(world: T.Group) {
    for (const b of batches.values()) {
      const m = new T.InstancedMesh(b.shape, mats[b.kind], b.matrices.length);
      b.matrices.forEach((matrix, i) => {
        m.setMatrixAt(i, matrix);
        m.setColorAt(i, b.colors[i]);
      });
      m.castShadow = b.kind !== "light";
      m.receiveShadow = true;
      world.add(m);
    }
  }
  return {
    box,
    cyl,
    ball,
    add,
    solid,
    place,
    beam,
    pick,
    random,
    finish,
    solids,
  };
}
export type Build = ReturnType<typeof builder>;
