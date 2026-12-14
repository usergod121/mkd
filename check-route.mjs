import { createServer } from "vite";
import { Vector3, Group } from "three";
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
const { builder } = await server.ssrLoadModule("/src/build.ts");
const { village } = await server.ssrLoadModule("/src/architecture.ts");
const { trees } = await server.ssrLoadModule("/src/trees.ts");
const { sample, duration, length } =
  await server.ssrLoadModule("/src/route.ts");
await server.close();
const b = builder({});
village(b);
trees(b, new Group());
const pos = new Vector3(),
  dir = new Vector3(),
  last = new Vector3(),
  lastDir = new Vector3(),
  p0 = new Vector3(),
  d0 = new Vector3();
let speed = [Infinity, 0],
  yaw = 0,
  clearance = 100,
  near;
for (let i = 0; i <= duration * 60; i++) {
  sample(i / 60, pos, dir);
  if (i === 0) {
    p0.copy(pos);
    d0.copy(dir);
  }
  if (i > 0) {
    const v = last.distanceTo(pos) * 60;
    speed = [Math.min(speed[0], v), Math.max(speed[1], v)];
    yaw = Math.max(yaw, (lastDir.angleTo(dir) * 60 * 180) / Math.PI);
  }
  for (const a of b.solids) {
    const distance = a.box.distanceToPoint(pos);
    if (distance < clearance) {
      clearance = distance;
      near = [i / 60, a.name, a.box.min.toArray(), a.box.max.toArray()];
    }
  }
  last.copy(pos);
  lastDir.copy(dir);
}
console.log({
  length,
  clearance,
  near,
  speed,
  yaw,
  loop: pos.distanceTo(p0),
  heading: d0.distanceTo(dir),
});
if (
  clearance < 0.6 ||
  pos.distanceTo(p0) > 0.001 ||
  d0.distanceTo(dir) > 0.001 ||
  speed[1] / speed[0] > 1.02
)
  process.exitCode = 1;
