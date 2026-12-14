import { CatmullRomCurve3, Vector3 } from "three";
export const duration = 72;
export const path = new CatmullRomCurve3(
  [
    [0, 4.25, 18],
    [-0.32, 3.36, 10],
    [0.04, 2.75, 4],
    [0.46, 2.54, -3],
    [-0.58, 2.43, -10],
    [-0.78, 2.58, -16],
    [1.55, 2.67, -20.4],
    [7.4, 2.54, -22.2],
    [14.4, 2.36, -21.8],
    [19.7, 2.04, -17.2],
    [20.8, 1.89, -10.2],
    [19.85, 1.91, -3.2],
    [20.6, 2.24, 3.6],
    [20, 2.82, 9.4],
    [16.65, 3.65, 16],
    [13.1, 4.25, 22.3],
    [8, 4.87, 26.75],
    [2.76, 4.96, 25.68],
  ].map((v) => new Vector3(...v)),
  true,
  "centripetal",
);
path.arcLengthDivisions = 36000;
path.updateArcLengths();
export const length = path.getLength();
const ahead = new Vector3(),
  behind = new Vector3();
export function sample(seconds: number, position: Vector3, forward: Vector3) {
  const u = (seconds / duration) % 1;
  path.getPointAt(u, position);
  path.getPointAt((u + 3.4 / length) % 1, ahead);
  path.getPointAt((1 + u - 1.4 / length) % 1, behind);
  forward.subVectors(ahead, behind).normalize();
  forward.y = forward.y * 0.54 - 0.047;
  forward.normalize();
}
export const center = (z: number) => 0.52 * Math.sin(-0.32 * z);
export const halfWidth = (z: number) =>
  2.38 + Math.min(2.4, Math.max(0, z - 5) * 0.13);
