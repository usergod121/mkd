import {
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import {
  duration,
  key,
  progress,
  read,
  normalize,
  strike,
  temporary,
  update,
  type Point,
  type Work,
} from "./gold";
import { drawGold, hitTest, tailPoint, socket, clamp } from "./metal";
import { ring } from "./sound";
import "./workshop.css";

type Props = {
  en: boolean;
  leave: () => void;
  sound: boolean;
  audio: () => void;
  remember: () => void;
  reduce: boolean;
};
const start = { x: 400, y: 180 };
const levels = [
  ["温火", "Low"],
  ["中火", "Even"],
  ["旺火", "High"],
];
const steps = {
  forge: ["锻鱼身", "Shape the gold"],
  tail: ["拉尾鳍", "Draw the tail"],
  eye: ["点睛", "Set the eye"],
  carve: ["刻字", "Engrave"],
  done: ["小金鱼", "The little fish"],
  melt: ["回炉", "Into the fire"],
};
const tips = {
  forge: [
    "轻敲金片。火越旺，金子越容易展薄。",
    "Tap the gold. More heat makes it spread thinner.",
  ],
  tail: [
    "捏住金环向右拉，上下移动，给尾尖留一道弯。",
    "Pull the ring to the right. Move up or down to bend the tail.",
  ],
  eye: [
    "轻点鱼头嵌入金珠，拖动可调整位置。",
    "Tap the head to set the bead. Drag to adjust it.",
  ],
  carve: [
    "留几个字在鱼腹上，或让它空着。",
    "Leave a few words on its belly, or leave it bare.",
  ],
  done: [
    "金子只够这一条。要再做，就得把它熔掉。",
    "There is only enough gold for one. Melt it to begin again.",
  ],
  melt: ["刻过字的那一面先化了。", "The side with the engraving went first."],
};
export function Workshop({ en, leave, sound, audio, remember, reduce }: Props) {
  const l = Number(en),
    tr = (a: string, b: string) => (en ? b : a);
  const [work, setWork] = useState(read);
  const state = useRef(work);
  const canvas = useRef<HTMLCanvasElement>(null),
    confirm = useRef<HTMLDialogElement>(null);
  const [aim, point] = useState<Point | null>(null),
    [preview, show] = useState<Point | null>(null);
  const pressed = useRef<number | null>(null),
    impact = useRef(-1000);
  const [notice, note] = useState("");
  const [inspect, examine] = useState(false);
  const noticeTimer = useRef(0);
  const [size, resize] = useState(0);
  const { phase, heat, hits, grain } = work;
  const level = heat < 35 ? 0 : heat < 70 ? 1 : 2;
  function hint(s: string) {
    note(s);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => note(""), 2900);
  }
  function accept(w: Work) {
    state.current = w;
    setWork(w);
  }
  // Fast inputs are visible immediately. Each queued write checks the version
  // inside the shared lock, so another tab cannot finish the same fish twice.
  const queue = useRef(Promise.resolve()),
    serial = useRef(0),
    generation = useRef(0);
  function save(edit: (f: Work) => Work) {
    const old = state.current,
      rev = ++serial.current,
      token = generation.current;
    const next = edit(old);
    accept({ ...next, version: old.version + 1 });
    queue.current = queue.current.then(async () => {
      if (token !== generation.current) return;
      const saved = await update(old.version, old.phase, edit);
      if (token === generation.current && rev === serial.current) accept(saved);
    });
  }
  useEffect(() => {
    const sync = () => {
      const w = read();
      if (w.version !== state.current.version) {
        generation.current++;
        show(null);
        pressed.current = null;
        accept(w);
      }
    };
    const storage = (e: StorageEvent) => {
      if (e.key === key || !e.key) sync();
    };
    const tick = () => {
      const w = state.current;
      if (normalize(w) !== w) {
        const rev = ++serial.current;
        queue.current = queue.current.then(async () => {
          const latest = read();
          const fresh = await update(latest.version, latest.phase, (f) => f);
          if (rev === serial.current) accept(fresh);
        });
      }
    };
    function resume() {
      if (!document.hidden) tick();
    }
    tick();
    window.addEventListener("storage", storage);
    document.addEventListener("visibilitychange", resume);
    const dayTimer = setInterval(tick, 1000);
    return () => {
      window.removeEventListener("storage", storage);
      document.removeEventListener("visibilitychange", resume);
      clearInterval(dayTimer);
      clearTimeout(noticeTimer.current);
    };
  }, []);
  useLayoutEffect(() => {
    const c = canvas.current!;
    const obs = new ResizeObserver(() => resize((s) => s + 1));
    obs.observe(c);
    return () => obs.disconnect();
  }, []);
  useLayoutEffect(() => {
    point(null);
    note("");
    examine(false);
    show(null);
    pressed.current = null;
    if (phase !== "done") confirm.current?.close();
    if (phase === "melt") {
      const timeout = setTimeout(
        () => {
          const w = state.current;
          if (w.phase === "melt") save((f) => normalize({ ...f, meltAt: 0 }));
        },
        reduce ? 0 : Math.max(0, work.meltAt + duration - Date.now() + 10),
      );
      return () => clearTimeout(timeout);
    }
    const target = document.querySelector<HTMLElement>(
      ".goldshop [data-primary]",
    );
    target?.focus({ preventScroll: true });
  }, [phase, reduce]);
  useLayoutEffect(() => {
    const c = canvas.current!;
    const width = Math.min(
      1440,
      Math.max(1, Math.round(c.clientWidth * Math.min(devicePixelRatio, 2))),
    );
    if (c.width !== width) {
      c.width = width;
      c.height = Math.round(width * 0.45);
    }
    let frame = 0;
    const paint = () => {
      const w = preview
        ? phase === "tail"
          ? { ...work, tail: preview }
          : { ...work, eye: preview }
        : work;
      const age = performance.now() - impact.current;
      drawGold(c, w, aim, age, reduce);
      if (
        !reduce &&
        ((phase === "melt" && Date.now() - work.meltAt < duration) || age < 510)
      )
        frame = requestAnimationFrame(paint);
    };
    if (aim || preview) frame = requestAnimationFrame(paint);
    else paint();
    return () => cancelAnimationFrame(frame);
  }, [work, preview, aim, size, reduce]);
  function hammer(p: Point) {
    const f = state.current;
    if (f.phase !== "forge") return;
    if (!hitTest(f, p)) {
      hint(tr("往金片里落锤。", "Strike inside the gold."));
      return;
    }
    if (!f.hits.length) {
      remember();
      hint(
        tr(
          "十七。我在邮局给他租的信箱，也是这个号码。",
          "Seventeen. The number of the box I rented him at the post office.",
        ),
      );
    }
    impact.current = performance.now();
    ring(
      false,
      0.77 +
        (0.28 * f.heat) / 100 +
        (p.x - 300) / 1600 +
        (0.09 - f.grain * 0.045),
    );
    save((w) => strike(w, p));
  }
  function coords(e: PointerEvent<HTMLCanvasElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) / b.width) * 800,
      y: ((e.clientY - b.top) / b.height) * 360,
    };
  }
  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      !["tail", "eye", "forge"].includes(phase)
    )
      return;
    const p = coords(e);
    if (phase === "forge") {
      hammer(p);
      return;
    }
    if (phase === "eye" && Math.hypot((p.x - 203) / 81, (p.y - 161) / 67) > 1) {
      hint(tr("在鱼头的圆环附近落珠。", "Place the bead near the ring."));
      return;
    }
    if (phase === "tail" && p.x < 480) {
      hint(tr("从尾端金环向右拉。", "Pull from the tail ring."));
      return;
    }
    pressed.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    show(phase === "tail" ? tailPoint(p) : socket(p));
  }
  function place(p: Point) {
    if (phase === "tail") save((f) => ({ ...f, tail: tailPoint(p) }));
    if (phase === "eye") save((f) => ({ ...f, eye: socket(p) }));
  }
  function keys(e: KeyboardEvent) {
    if (phase === "forge" && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) hammer(aim ?? start);
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const step = phase === "forge" ? 16 : phase === "eye" ? 3 : 8;
    const p =
      phase === "forge"
        ? (aim ?? start)
        : phase === "tail"
          ? work.tail
          : (work.eye ?? { x: 203, y: 161 });
    const next = {
      x:
        p.x +
        step * (Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft")),
      y:
        p.y +
        step * (Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp")),
    };
    if (phase === "forge") {
      if (hitTest(work, next)) point(next);
    } else place(next);
  }
  const tail = preview ?? work.tail;
  const detail =
    phase === "forge"
      ? tr("第 " + hits.length + " 锤", hits.length + " strikes")
      : phase === "tail"
        ? tr("尾长 ", "Length ") +
          Math.round(((tail.x - 559) / 185) * 100) +
          "%"
        : "";
  const active = ["forge", "eye", "tail"].includes(phase);
  const today = normalize(work).count;
  return (
    <div
      className="room goldshop"
      role="dialog"
      aria-modal="true"
      aria-label={tr("金鱼作坊", "Goldsmith’s workshop")}
      data-phase={phase}
    >
      <div className="bench" />
      <div className="benchbar">
        <button onClick={leave}>←　{tr("小镇", "Town")}</button>
        <span aria-live="polite">
          {tr("今天做了 ", "Today, ")}
          <em>{today}</em>
          {tr(" 条小金鱼", " little fish")}
        </span>
        <button onClick={audio} aria-pressed={sound}>
          {sound ? "♬" : "♪"}　
          {sound ? tr("静音", "Mute") : tr("听雨", "Sound on")}
        </button>
      </div>
      <div className="goldhead">
        <div>Taller de orfebrería</div>
        <h1>{steps[phase][l]}</h1>
      </div>
      <div className="anvil">
        <canvas
          ref={canvas}
          tabIndex={active ? 0 : -1}
          data-primary={active ? "" : undefined}
          role={active ? "application" : "img"}
          aria-label={
            steps[phase][l] +
            (active
              ? tr(
                  "，方向键定位，回车键落锤或用下方按钮确认",
                  ", position with arrows. Enter to strike or use controls below",
                )
              : "")
          }
          onKeyDown={keys}
          onClick={() => {
            if (phase === "done") examine((v) => !v);
          }}
          onPointerDown={down}
          onPointerMove={(e) => {
            if (!e.isPrimary) return;
            if (
              !reduce &&
              (phase === "done" ||
                (phase === "forge" && e.pointerType !== "touch"))
            )
              point(coords(e));
            if (pressed.current === e.pointerId)
              show(phase === "tail" ? tailPoint(coords(e)) : socket(coords(e)));
          }}
          onPointerLeave={() => point(null)}
          onPointerCancel={() => {
            pressed.current = null;
            show(null);
          }}
          onPointerUp={(e) => {
            if (pressed.current !== e.pointerId) return;
            pressed.current = null;
            show(null);
            place(coords(e));
          }}
        />
      </div>
      <div className="instructions" aria-live="polite">
        <p className={inspect ? "inspected" : undefined}>
          {inspect && phase === "done"
            ? work.text.trim() ||
              tr(
                "那么多年，我只替他买过一回金子。",
                "In all those years, I bought him gold just once.",
              )
            : notice || tips[phase][l]}
        </p>
        {detail && (
          <div className="gauge">
            <span
              style={{
                width:
                  (phase === "forge"
                    ? progress(work)
                    : clamp((tail.x - 559) / 185, 0, 1)) *
                    100 +
                  "%",
              }}
            />
            <small>{detail}</small>
          </div>
        )}
      </div>
      <div className="goldcontrols">
        {phase === "forge" && (
          <>
            <label className="furnace">
              <span>
                {tr("火候", "Heat")}　<b>{levels[level][l]}</b>
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={heat}
                aria-valuetext={levels[level][l]}
                onChange={(e) => {
                  const heat = +e.target.value;
                  save((f) => ({ ...f, heat }));
                }}
              />
            </label>
            <div
              className="grains"
              role="group"
              aria-label={tr("錾纹", "Texture")}
            >
              <span>{tr("錾纹", "Grain")}</span>
              {["细", "中", "粗"].map((v, i) => (
                <button
                  key={v}
                  aria-pressed={grain === i}
                  onClick={() => save((f) => ({ ...f, grain: i }))}
                >
                  <i style={{ width: 5 + i * 3, height: 5 + i * 3 }} />
                  {en ? ["Fine", "Mid", "Coarse"][i] : v}
                </button>
              ))}
            </div>
            <button
              className="goldaction"
              onClick={() =>
                hammer({
                  x: 305 + ((hits.length * 61) % 181),
                  y: 180 + Math.sin(hits.length * 2) * 27,
                })
              }
            >
              {tr("落锤", "Strike")}
            </button>
          </>
        )}
        {phase === "tail" && (
          <>
            <button
              onClick={() =>
                place({ x: clamp(work.tail.x + 40, 620, 744), y: work.tail.y })
              }
            >
              {tr("拉长", "Extend")}
            </button>
            <button
              onClick={() => place({ x: work.tail.x - 25, y: work.tail.y })}
            >
              {tr("收短", "Shorten")}
            </button>
            <button
              className="goldaction"
              disabled={work.tail.x < 600}
              onClick={() => save((f) => ({ ...f, phase: "eye" }))}
            >
              {tr("定尾", "Set tail")}
            </button>
          </>
        )}
        {phase === "eye" && (
          <>
            <button onClick={() => place({ x: 203, y: 161 })}>
              {tr("放在正中", "Centre bead")}
            </button>
            <button
              className="goldaction"
              disabled={!work.eye}
              onClick={() => save((f) => ({ ...f, phase: "carve" }))}
            >
              {tr("嵌好金珠", "Set eye")}
            </button>
          </>
        )}
        {phase === "carve" && (
          <>
            <input
              className="carving"
              data-primary
              aria-label={tr("鱼腹刻字", "Inscription")}
              placeholder={tr("可留白 · 至多 20 字", "Optional · up to 20")}
              maxLength={20}
              value={work.text}
              onChange={(e) => {
                const text = e.target.value;
                save((f) => ({ ...f, text }));
              }}
            />
            <button
              className="goldaction"
              onClick={() => {
                note("");
                ring(false, 1.22);
                save((f) => ({ ...f, phase: "done" }));
              }}
            >
              {tr("收锤", "Finish")}
            </button>
          </>
        )}
        {phase === "done" && (
          <>
            <button
              data-primary
              aria-pressed={inspect}
              onClick={() => examine((v) => !v)}
            >
              {inspect
                ? tr("收起", "Close")
                : work.text.trim()
                  ? tr("看刻字", "Read inscription")
                  : tr("翻过来", "Look closer")}
            </button>
            <button
              className="goldaction"
              onClick={() => confirm.current?.showModal()}
            >
              {tr("把鱼熔掉", "Melt the fish")}
            </button>
          </>
        )}
        {phase === "melt" && (
          <span>{tr("金子还在。", "The gold remains.")}</span>
        )}
      </div>
      <p className="goldfoot">
        {temporary()
          ? tr(
              "浏览器无法保存，仅本次有效。",
              "Storage unavailable. This visit only.",
            )
          : tr(
              "工件与今日记录仅留在本浏览器",
              "Work and daily count stay in this browser",
            )}
      </p>
      <dialog
        ref={confirm}
        aria-labelledby="melt-title"
        className="meltConfirm"
      >
        <h2 id="melt-title">
          {tr("让它回到炉里？", "Return it to the fire?")}
        </h2>
        <p>
          {tr(
            "鱼和刻字都会消失，今天做过的条数还在。",
            "The fish and its inscription will be lost. Today’s count stays.",
          )}
        </p>
        <button onClick={() => confirm.current?.close()}>
          {tr("再看一会儿", "Keep looking")}
        </button>
        <button
          className="goldaction"
          onClick={() => {
            confirm.current?.close();
            const meltAt = Date.now() - (reduce ? duration : 0);
            save((f) => ({ ...f, phase: "melt", meltAt, text: "" }));
          }}
        >
          {tr("确认回炉", "Melt")}
        </button>
      </dialog>
    </div>
  );
}
