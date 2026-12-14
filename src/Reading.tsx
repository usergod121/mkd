import { useEffect, useRef, useState } from "react";
import { stops } from "./story";
import { poem } from "./poem";
import { duck } from "./sound";

type Props = {
  en: boolean;
  scene: number;
  away: boolean;
  go: (n: number) => void;
  next: () => void;
};
export function Reading({ en, scene, away, go, next }: Props) {
  const [opened, open] = useState(false);
  const [playing, play] = useState(false);
  const [line, setLine] = useState(-1);
  const [failed, fail] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const index = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const transcript = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const player = audio.current!;
    function hide() {
      if (document.hidden) player.pause();
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      player.pause();
      duck(false);
    };
  }, []);
  useEffect(() => {
    open(false);
    if (away) audio.current?.pause();
  }, [scene, away]);
  useEffect(() => {
    if (!opened) return;
    function outside(e: Event) {
      if (!index.current?.contains(e.target as Node)) open(false);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        open(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
    };
  }, [opened]);
  function sync() {
    const a = audio.current!;
    if (a.ended || a.error || a.readyState === 0) return;
    let i = 0;
    while (i + 1 < poem.length && a.currentTime >= poem[i + 1][3]) i++;
    setLine(i);
  }
  function unavailable() {
    fail(true);
    play(false);
    duck(false);
    setLine(-1);
    transcript.current?.showModal();
  }
  function toggleVoice() {
    const a = audio.current!;
    if (!a.paused) {
      a.pause();
      return;
    }
    if (failed) {
      a.load();
      fail(false);
    }
    a.play().catch((e) => {
      if (e.name !== "AbortError") unavailable();
    });
  }
  const label = playing
    ? en
      ? "Pause"
      : "暂停"
    : line >= 0
      ? en
        ? "Resume"
        : "续听"
      : failed
        ? en
          ? "Retry"
          : "重试"
        : en
          ? "Listen"
          : "听她说";
  return (
    <>
      <audio
        ref={audio}
        preload="none"
        src="/story/golpecitos-v12.mp3"
        onPlaying={() => {
          if (document.hidden || away) {
            audio.current?.pause();
            return;
          }
          play(true);
          duck(true);
          sync();
        }}
        onPause={() => {
          play(false);
          duck(false);
        }}
        onTimeUpdate={sync}
        onEnded={() => {
          setLine(-1);
          play(false);
          duck(false);
        }}
        onError={unavailable}
      />
      <footer>
        <div
          ref={index}
          className={opened ? "contents expanded" : "contents"}
          onClick={(e) => {
            if (!(e.target as Element).closest("button")) open(false);
          }}
        >
          <button
            ref={trigger}
            className="directory"
            aria-controls="places"
            aria-expanded={opened}
            onClick={() => open(!opened)}
          >
            <svg
              width="16"
              height="14"
              viewBox="0 0 16 14"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path d="M0 2H16M0 7H11M0 12H14" />
            </svg>
            {en ? "Index" : "目录"}
          </button>
          <div
            id="places"
            className="track"
            role="group"
            aria-label={en ? "Contents" : "目录"}
          >
            {stops.map((s, i) => (
              <button
                key={s.zh}
                aria-current={scene === i ? "step" : undefined}
                onClick={() => {
                  if (opened) trigger.current?.focus();
                  open(false);
                  go(i);
                }}
              >
                <svg
                  width="26"
                  height="34"
                  viewBox="0 0 26 34"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="13" cy="17" r="2.1" fill="currentColor" />
                  <path
                    d="M13 17Q11 7 24 3Q24 14 13 17L22 6M13 17Q2 16 2 28Q13 27 13 17L4 26"
                    stroke="currentColor"
                    strokeWidth="1.1"
                  />
                </svg>
                <span>{en ? s.en : s.zh}</span>
              </button>
            ))}
          </div>
        </div>
        <button
          className="listen"
          onClick={toggleVoice}
          aria-pressed={playing}
          title={
            en
              ? "Two little knocks · Spanish narration"
              : "隔壁的锤声 · 西语独白"
          }
        >
          <svg
            width="23"
            height="20"
            viewBox="0 0 24 20"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
          >
            {playing ? (
              <path strokeWidth="2" d="M9 3V17M15 3V17" />
            ) : (
              <path d="M12 5Q8 2 1 3V16Q7 15 12 18Q17 15 23 16V3Q16 2 12 5V18M4 7Q7 6 10 8M4 10Q7 9 10 11M15 8Q17 6 20 7" />
            )}
          </svg>
          {label}
        </button>
        {line >= 0 && (
          <div className="verse" lang="es" data-paused={!playing}>
            <span key={line}>{poem[line][1]}</span>
            <small lang={en ? "en" : "zh-CN"}>{poem[line][en ? 2 : 0]}</small>
          </div>
        )}
        {(line < 0 || scene === 4) && (
          <button className="cue" onClick={next}>
            {scene === 4
              ? en
                ? "Read again"
                : "重新读起"
              : en
                ? "Follow the butterfly"
                : "随蝶而行"}
          </button>
        )}
      </footer>
      <dialog
        className="transcript"
        ref={transcript}
        onClick={(e) => {
          if (e.target === transcript.current) transcript.current.close();
        }}
      >
        <h2>{en ? "Two little knocks" : "隔壁的锤声"}</h2>
        <p>
          {en
            ? "Audio unavailable. Read the monologue below."
            : "朗诵暂时无法播放，仍可阅读全文。"}
        </p>
        <div lang="es">
          {poem.map(([zh, es, english]) => (
            <div key={es}>
              {es}
              <small lang={en ? "en" : "zh-CN"}>{en ? english : zh}</small>
            </div>
          ))}
        </div>
        <form method="dialog">
          <button
            onClick={() => {
              transcript.current?.close();
              toggleVoice();
            }}
            type="button"
          >
            {en ? "Retry" : "重试"}
          </button>
          <button>{en ? "Close" : "关闭"}</button>
        </form>
      </dialog>
    </>
  );
}
