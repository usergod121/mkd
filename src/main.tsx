import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, useNavigate, useLocation } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { art, rooms, routeNames, stops } from "./story";
import { camera } from "./camera";
import { atmosphere } from "./air";
import { toggle, sceneSound, hush, ring } from "./sound";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "./type.css";
import "./style.css";
import { Reading } from "./Reading";

import { Workshop } from "./Workshop";
gsap.registerPlugin(ScrollTrigger);
const calm = matchMedia("(prefers-reduced-motion:reduce)");
const compact = matchMedia("(max-width:720px)");
const names = [
  "Prologue",
  "Chapter I",
  "Chapter II",
  "Chapter III",
  "Epilogue",
];
const limit = (v: number) => Math.min(4, Math.max(0, v));
const routes = routeNames;
function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      className={back ? "reverse" : ""}
      width="27"
      height="16"
      viewBox="0 0 32 16"
      fill="none"
      aria-hidden="true"
    >
      <path d="M1 8h29m-7-6 7 6-7 6" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}
function Mark() {
  return (
    <svg
      width="41"
      height="38"
      viewBox="0 0 58 50"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      aria-hidden="true"
    >
      {[1, -1].map((k) => (
        <g key={k} transform={k === 1 ? "" : "translate(58 0) scale(-1 1)"}>
          <path d="M28 28C25 17 13 7 3 5c0 15 4 24 19 25C7 28 8 44 15 43c6 0 11-6 13-15Zm0 0C19 24 13 18 3 5m25 23L13 41M28 22q-1-9-7-13" />
          <path d="M29 23v11M5 14l11 9m-6 1 11 3" />
        </g>
      ))}
    </svg>
  );
}

function Room({
  i,
  en,
  leave,
  sound,
  remember,
}: {
  i: number;
  en: boolean;
  leave: () => void;
  sound: boolean;
  remember: () => void;
}) {
  const [open, reveal] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  const lang = Number(en),
    entry = rooms[i];
  const label = open ? (en ? "Return to town" : "回到小镇") : entry.label[lang];
  function act() {
    if (open) {
      leave();
      return;
    }
    if (sound) ring(i === 1);
    remember();
    reveal(true);
  }
  useLayoutEffect(() => {
    el.current
      ?.querySelector<HTMLButtonElement>(open ? ".room-copy .go" : ".return")
      ?.focus({ preventScroll: true });
  }, [open]);
  return (
    <div
      className={"room " + (i ? "mail" : "smith") + (open ? " revealed" : "")}
      ref={el}
      role="dialog"
      aria-modal="true"
      aria-label={en ? entry.title : entry.zh}
    >
      <div
        className="room-image"
        style={{ backgroundImage: "url(" + art(i + 2, compact.matches) + ")" }}
      />
      <button className="return" onClick={leave}>
        <Arrow back />
        {en ? "Town" : "小镇"}
      </button>
      <div className="object">
        {!open && (
          <button
            className="hotspot"
            aria-label={entry.label[lang]}
            onClick={act}
          >
            <span />
          </button>
        )}
      </div>
      <div className="room-copy">
        <p className="kicker">{en ? "Macondo" : entry.title}</p>
        <h2>{en ? entry.title : entry.zh}</h2>
        <p aria-live="polite" className="letter">
          {(open ? entry.reveal : entry.hint)[lang]}
        </p>
        <button className="go" onClick={act}>
          {label}
          <Arrow />
        </button>
      </div>
    </div>
  );
}
function App() {
  const [en, language] = useState(() => {
    try {
      if (localStorage.lang) return localStorage.lang === "en";
    } catch {}
    return !navigator.language.startsWith("zh");
  });
  const [sound, setSound] = useState(false);
  const [short, setShort] = useState(calm.matches);
  const [scene, setScene] = useState(0);
  const [found, remember] = useState([false, false]);
  const [sm, small] = useState(compact.matches);
  const location = useLocation(),
    nav = useNavigate();
  const room = routes.indexOf(location.pathname);
  const el = useRef<HTMLDivElement>(null);
  const from = useRef<HTMLElement | null>(null);
  const main = useRef<HTMLDivElement>(null);
  const air = useRef<ReturnType<typeof atmosphere> | null>(null);
  const lens = useRef<ReturnType<typeof camera> | null>(null);
  const previous = useRef(-1);
  const current = useRef(0);
  const enId = Number(en);
  const story = stops[scene];
  const end = scene === 4;
  const line = (
    scene === 2 && found[0]
      ? [
          "十七号信箱的钥匙，我一向搁在盐罐里。\n那是他每天非得来一趟的地方。",
          "I kept the key to box seventeen in the salt jar.\nThat way he had to come in once a day.",
        ]
      : scene === 3 && found[1]
        ? [
            "信寄出去的第二天，我就死了。\n也不知隔壁后来住了些什么人。",
            "I died the day after I posted it.\nI never did find out who moved in next door.",
          ]
        : end && found[1]
          ? [
              "我敲了两下。\n方才那孩子，管我叫什么来着？",
              "I knocked twice.\nWhat was it that boy called me?",
            ]
          : story.text
  )[enId];
  const go = (n: number) => {
    if (room >= 0 || limit(n) === current.current) return;
    if (current.current === 4 && n === 0) remember([false, false]);
    const chapter = el.current?.querySelector("main:not(.leaving)");
    if (chapter && !calm.matches) {
      const ghost = chapter.cloneNode(true) as HTMLElement;
      ghost.inert = true;
      ghost.setAttribute("aria-hidden", "true");
      ghost.classList.add("leaving");
      chapter.after(ghost);
      gsap.to(ghost, {
        opacity: 0,
        y: "-=12",
        duration: 0.22,
        onComplete: () => ghost.remove(),
      });
    }
    current.current = limit(n);
    setScene(current.current);
  };
  function enter(i: number) {
    from.current = document.activeElement as HTMLElement;
    nav(routes[i], { state: { story: true, scene } });
  }
  const leave = () => {
    if (location.state?.story) nav(-1);
    else nav("/", { replace: true });
  };
  useEffect(() => {
    const onReduce = () => setShort(calm.matches);
    const onSize = () => small(compact.matches);
    const onHide = () => hush(document.hidden || !sound);
    calm.addEventListener("change", onReduce);
    compact.addEventListener("change", onSize);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      calm.removeEventListener("change", onReduce);
      compact.removeEventListener("change", onSize);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [sound]);
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "zh-CN";
    document.title = "Yellow Afternoon · " + (en ? "Macondo" : "马孔多");
  }, [en]);
  useLayoutEffect(() => {
    air.current = atmosphere(el.current!);
    lens.current = camera(el.current!, air.current);
    return () => {
      lens.current?.destroy();
      air.current?.destroy();
    };
  }, []);
  useEffect(() => {
    if (room === -1 && from.current) {
      const last = from.current;
      if (last.isConnected) last.focus({ preventScroll: true });
      from.current = null;
    }
    const key = (ev: KeyboardEvent) => {
      if (
        document.querySelector("dialog[open]") ||
        ev.altKey ||
        ev.metaKey ||
        ev.ctrlKey
      )
        return;
      if (room >= 0) {
        if (ev.key === "Escape") leave();
        return;
      }
      const keys: Record<string, number> = {
        ArrowDown: 1,
        ArrowRight: 1,
        PageDown: 1,
        ArrowUp: -1,
        ArrowLeft: -1,
        PageUp: -1,
      };
      if (ev.key === "Home" || ev.key === "End") {
        ev.preventDefault();
        go(ev.key === "Home" ? 0 : 4);
        return;
      }
      if (
        ev.key in keys ||
        (ev.key === " " && !(ev.target instanceof HTMLButtonElement))
      ) {
        ev.preventDefault();
        if (!ev.repeat) go(current.current + (keys[ev.key] ?? 1));
      }
    };
    window.addEventListener("keydown", key);
    if (room >= 0) return () => window.removeEventListener("keydown", key);
    // A wheel burst belongs to a single gesture. Inertia must not skip the next page.
    let last = 0,
      amount = 0,
      taken = false,
      dir = 0;
    const wheel = (e: WheelEvent) => {
      if (
        document.querySelector("dialog[open]") ||
        e.ctrlKey ||
        e.metaKey ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
        !e.deltaY
      )
        return;
      const now = performance.now(),
        sign = Math.sign(e.deltaY);
      if (sign !== dir || now - last > 175) {
        taken = false;
        amount = 0;
      }
      dir = sign;
      last = now;
      if (taken || lens.current?.advancing(sign)) return;
      amount +=
        Math.abs(e.deltaY) *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (amount >= 28) {
        taken = true;
        go(current.current + sign);
      }
    };
    window.addEventListener("wheel", wheel, { passive: true });
    let multiple = false;
    const swipe = ScrollTrigger.observe({
      target: main.current!,
      type: "touch",
      ignore: "dialog,dialog *,footer,footer *",
      lockAxis: true,
      dragMinimum: 9,
      onPress: () => {
        multiple = false;
      },
      onRelease: (o) => {
        const dx = o.x! - o.startX!,
          dy = o.y! - o.startY!;
        if (!multiple && Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx))
          go(current.current - Math.sign(dy));
      },
    });
    const multi = (ev: TouchEvent) => {
      if (ev.touches.length > 1) multiple = true;
    };
    window.addEventListener("touchstart", multi, { passive: true });
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", multi);
      swipe.kill();
    };
  }, [location.key]);
  useEffect(
    () => sceneSound(room === -1 ? scene : room + 2, sound),
    [sound, room, scene],
  );
  useLayoutEffect(() => {
    const stage = el.current!;
    const old = previous.current;
    previous.current = scene;
    const layers = Array.from(stage.querySelectorAll<HTMLElement>(".plate"));
    const frames = stage.querySelectorAll("main:not(.leaving) .reveal");
    air.current?.set(scene, short, room !== -1);
    const duration = lens.current?.set(scene, short, room !== -1) ?? 0;
    const direct = !duration && old !== scene && old >= 0;
    layers.forEach((layer, n) => layer.classList.toggle("live", scene === n));
    gsap.killTweensOf([...frames, ...layers]);
    gsap.set(layers, { autoAlpha: 0, clearProps: "zIndex" });
    gsap.set(layers[scene], { autoAlpha: 1 });
    if (direct && !stage.classList.contains("spatial")) {
      gsap.set(layers[old], { autoAlpha: 1, zIndex: 1 });
      gsap.set(layers[scene], { zIndex: 2 });
      gsap.fromTo(
        layers[scene],
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          duration: short ? 0.12 : 0.34,
          onComplete: () => {
            gsap.set(layers[old], { autoAlpha: 0 });
          },
        },
      );
    }
    const sign = old > scene ? -1 : 1;
    const verses = stage.querySelectorAll<HTMLElement>(
      "main:not(.leaving) .copy span",
    );
    const reveal = gsap.timeline({
      paused: !!duration,
      delay: short || duration ? 0 : 0.12,
    });
    reveal.fromTo(
      frames,
      { autoAlpha: 0, y: short ? 0 : 16 * sign },
      {
        autoAlpha: 1,
        y: 0,
        duration: short ? 0.12 : 0.62,
        stagger: short ? 0 : 0.08,

        ease: "power3.out",
      },
    );
    reveal.fromTo(
      verses,
      {
        autoAlpha: 0,
        filter: short ? "none" : "blur(3px)",
        y: short ? 0 : 5 * sign,
      },
      {
        autoAlpha: 1,
        filter: short ? "none" : "blur(0px)",
        y: 0,
        duration: short ? 0.12 : 0.78,
        stagger: short ? 0 : 0.18,
        ease: "power2.out",
        clearProps: "filter,transform",
      },
      short ? 0 : 0.25,
    );
    if (duration) lens.current?.whenArriving(() => reveal.play());
    return () => {
      reveal.kill();
    };
  }, [scene, short, room]);
  const next = () => go(end ? 0 : scene + 1);
  const nextTitle = end
    ? en
      ? "Read again"
      : "重新读起"
    : en
      ? "Follow the butterfly"
      : "跟随蝴蝶";
  return (
    <>
      <div ref={main} className="story" inert={room >= 0}>
        <div
          ref={el}
          className="stage"
          onPointerMove={(e) => {
            if (short || e.pointerType === "touch") return;
            const copy = e.currentTarget.querySelector<HTMLElement>(
              "main:not(.leaving) .copy",
            );
            if (!copy) return;
            const box = copy.getBoundingClientRect();
            copy.style.setProperty(
              "--ink",
              e.clientY >= box.top - 15 && e.clientY <= box.bottom + 15
                ? e.clientX - box.left + "px"
                : "-150px",
            );
          }}
          onPointerLeave={(e) =>
            e.currentTarget
              .querySelector<HTMLElement>(".copy")
              ?.style.removeProperty("--ink")
          }
        >
          {stops.map((s, i) => (
            <div key={i} className={"plate plate" + i} aria-hidden="true">
              <img
                src={art(i, sm)}
                alt=""
                draggable="false"
                fetchPriority={i === 0 ? "high" : "low"}
                style={{ objectPosition: s.x + "% " + s.y + "%" }}
              />
              <div className="light" />
            </div>
          ))}
          <canvas className="lens" aria-hidden="true" />
          <div className="shade" />

          <canvas className="air" aria-hidden="true" />
          <button className="butterfly" onClick={next} aria-label={nextTitle}>
            <canvas width="400" height="400" />
          </button>
          <main key={scene} className={"chapter ch" + scene} aria-live="polite">
            <div className="kicker reveal">
              <i />
              {en ? names[scene] : story.zh}
            </div>
            <h1 lang="en">
              <span className="reveal">{story.title}</span>
              <em className="reveal">{story.accent}</em>
            </h1>
            <p className="copy">
              {line.split("\n").map((s, i) => (
                <span key={i}>{s}</span>
              ))}
            </p>
            {(scene === 2 || scene === 3) && (
              <button className="go reveal" onClick={() => enter(scene - 2)}>
                {en ? "Enter the " + story.en.toLowerCase() : "进入" + story.zh}
                <Arrow />
              </button>
            )}
          </main>
        </div>
        <header>
          <button
            className="brand"
            onClick={() => go(0)}
            aria-label={en ? "Back to prologue" : "回到序章"}
          >
            <Mark />
            MACONDO
          </button>
          <nav>
            {rooms.map((s, i) => (
              <button key={i} onClick={() => enter(i)}>
                {en ? s.title : s.zh}
              </button>
            ))}
            <i />
            <button
              className="sound"
              aria-pressed={sound}
              aria-label={
                en
                  ? sound
                    ? "Mute ambience"
                    : "Enable ambience"
                  : sound
                    ? "关闭环境音"
                    : "开启环境音"
              }
              title={
                en
                  ? sound
                    ? "Mute ambience"
                    : "Enable ambience"
                  : sound
                    ? "关闭环境音"
                    : "开启环境音"
              }
              onClick={() => {
                toggle(!sound);
                setSound(!sound);
              }}
            >
              {[6, 13, 20, 10, 16, 8].map((h, i) => (
                <b
                  key={i}
                  style={{ height: h, animationDelay: -i * 0.22 + "s" }}
                />
              ))}
            </button>
            <button
              className="lang"
              onClick={() => {
                language(!en);
                try {
                  localStorage.lang = en ? "zh" : "en";
                } catch {}
              }}
            >
              {en ? "中文" : "EN"}
            </button>
          </nav>
        </header>
        <Reading en={en} away={room >= 0} scene={scene} go={go} next={next} />
      </div>
      {room === 0 && (
        <Workshop
          en={en}
          sound={sound}
          reduce={short}
          leave={leave}
          audio={() => {
            toggle(!sound);
            setSound(!sound);
          }}
          remember={() => remember((old) => [true, old[1]])}
        />
      )}
      {room === 1 && (
        <Room
          remember={() => remember((old) => old.map((v, i) => v || room === i))}
          key={room}
          i={room}
          en={en}
          leave={leave}
          sound={sound}
        />
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <HashRouter>
    <App />
  </HashRouter>,
);
