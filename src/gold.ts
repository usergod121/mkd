export type Point = { x: number; y: number };
export type Hit = Point & { heat: number; grain: number };
export type Phase = "forge" | "tail" | "eye" | "carve" | "done" | "melt";
export type Work = {
  version: number;
  day: string;
  count: number;
  phase: Phase;
  heat: number;
  grain: number;
  hits: Hit[];
  tail: Point;
  eye: Point | null;
  text: string;
  meltAt: number;
  id?: string;
  completedAt?: number;
};
export const key = "macondo.gold.v1",
  duration = 3600;
export const dayOf = (t = Date.now()) => {
  const d = new Date(t);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
};
export const blank = (): Work => ({
  phase: "forge",
  heat: 54,
  grain: 1,
  hits: [],
  tail: { x: 563, y: 180 },
  eye: null,
  text: "",
  day: dayOf(),
  count: 0,
  version: 0,
  meltAt: 0,
});
export const progress = (f: Work) =>
  Math.min(
    1,
    f.hits.reduce((v, h) => v + (h.heat < 35 ? 1 : h.heat < 70 ? 2 : 3), 0) /
      20,
  );
export function strike(f: Work, p: Point): Work {
  const next = {
    ...f,
    hits: [...f.hits, { ...p, heat: f.heat, grain: f.grain }],
  };
  if (progress(next) >= 1) next.phase = "tail";
  return next;
}
type FishRecord = {
  id: string;
  completedAt: number;
  day: string;
  count: number;
};
// Future adapter. The inscription never leaves the workbench.
export async function insertFishRecord(_record: FishRecord): Promise<void> {}
export function normalize(w: Work, now = Date.now()) {
  const day = dayOf(now);
  const current = w.day === day ? w : { ...w, day, count: 0 };
  if (current.phase === "melt" && now >= current.meltAt + duration)
    return {
      ...blank(),
      day,
      count: current.count,
      version: current.version,
      heat: w.heat,
      grain: w.grain,
    };
  return current;
}
let memory: Work | undefined;
export function read(): Work {
  if (memory) return memory;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const w = JSON.parse(raw);
      if (
        Array.isArray(w.hits) &&
        w.tail &&
        typeof w.version === "number" &&
        ["forge", "tail", "eye", "carve", "done", "melt"].includes(w.phase)
      )
        return w;
    }
  } catch {
    memory = blank();
  }
  return memory ?? blank();
}
export const temporary = () => !!memory;
type Edit = (current: Work) => Work;
export async function update(version: number, phase: Phase, edit: Edit) {
  const commit = () => {
    const raw = read(),
      now = Date.now(),
      w = normalize(raw, now);
    let next = w;
    if (raw.version === version && w.phase === phase) {
      next = edit(w);
      if (w.phase === "carve" && next.phase === "done") {
        const record = {
          id: crypto.randomUUID?.() ?? now + "-" + Math.random(),
          completedAt: now,
          day: w.day,
          count: w.count + 1,
        };
        next = { ...next, ...record };
      }
    }
    if (next !== raw) {
      next = { ...next, version: raw.version + 1 };
      try {
        if (memory) memory = next;
        else localStorage.setItem(key, JSON.stringify(next));
      } catch {
        memory = next;
      }
      if (next.phase === "done" && w.phase === "carve") {
        const { id, completedAt, day, count } = next;
        void insertFishRecord({
          id: id!,
          completedAt: completedAt!,
          day,
          count,
        }).catch(() => {});
      }
    }
    return next;
  };
  return navigator.locks ? navigator.locks.request(key, commit) : commit();
}
