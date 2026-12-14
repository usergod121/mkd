import { createLens, mix, smooth } from "./lens";
import type { atmosphere } from "./air";

export function camera(stage: HTMLElement, air: ReturnType<typeof atmosphere>) {
  const canvas = stage.querySelector<HTMLCanvasElement>(".lens")!;
  const photos = Array.from(
    stage.querySelectorAll<HTMLImageElement>(".plate img"),
  );
  const bug = stage.querySelector<HTMLButtonElement>(".butterfly")!;
  let target = 0,
    disabled = true,
    frame = 0,
    last = 0;
  let x = 0,
    y = 0,
    lookX = 0,
    lookY = 0,
    lean = 0,
    hover = false,
    focused = false;
  let takeoff = 0,
    held = false;
  let passage: ((x: number, y: number) => boolean) | undefined;
  let onArrival: (() => void) | undefined;
  function arrive() {
    onArrival?.();
    onArrival = undefined;
  }
  function hold(stop: boolean) {
    held = stop;
    stage.classList.toggle("held", stop);
  }
  function isExit(x: number, y: number) {
    return (
      !disabled &&
      !trip &&
      passage?.(x / stage.clientWidth, y / stage.clientHeight) &&
      !air.overCloth(x, y)
    );
  }
  let tapAge = 1,
    tx = 0,
    ty = 0,
    quality = 1,
    flightScale = 1,
    sampleTime = 0,
    samples = 0;
  let pointer: number | null = null,
    dragged = false,
    downX = 0,
    downY = 0;
  let trip: { from: number; to: number; progress: number } | null = null;
  let lens: ReturnType<typeof createLens>;
  function seconds(a: number, b: number) {
    const start = Math.min(a, b);
    return start === 1 ? 5.6 : start === 3 ? 3 : 4;
  }
  function wake() {
    if (!frame && !disabled && !document.hidden) {
      last = performance.now();
      lastPaint = -1000;
      frame = requestAnimationFrame(update);
    }
  }
  let lastPaint = -1000;
  function update(now: number) {
    frame = 0;
    if (disabled || document.hidden || !lens) return;
    const restless =
      !!(trip && !held) ||
      tapAge < 1 ||
      Math.abs(lookX - x) +
        Math.abs(lookY - y) +
        Math.abs(Number(hover || focused) - lean) >
        0.001;
    // Keep ambient geometry on its own lower cadence when the eye is still.
    if (!restless && now - lastPaint < (quality < 0.9 ? 63 : 40)) {
      frame = requestAnimationFrame(update);
      return;
    }
    lastPaint = now;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const ease = 1 - Math.exp(-dt / 0.17);
    const aim = Number(hover || focused);
    x = mix(x, lookX, ease);
    y = mix(y, lookY, ease);
    lean = mix(lean, aim, ease);
    tapAge = Math.min(1, tapAge + dt);
    const tap = smooth(0, 0.38, tapAge) * (1 - smooth(0.38, 1, tapAge));
    let base = target,
      t = 0;
    if (trip) {
      if (!held)
        trip.progress = Math.min(
          1,
          trip.progress + dt / seconds(trip.from, trip.to),
        );
      const { from, to, progress: p } = trip;
      base = Math.min(from, to);
      t = from < to ? p : 1 - p;
      if (p === 1) {
        base = target;
        t = 0;
      }
    }
    const projection = lens.draw(
      base,
      t,
      x,
      y,
      trip && trip.from < trip.to ? takeoff : lean,
      tap,
      tx,
      ty,
      trip && trip.progress < 1
        ? base === 1 || base === 2
          ? flightScale
          : quality
        : 1,
      air.environment(),
      air.objects.brush,
      air.objects.response,
    );
    stage.classList.toggle("spatial", !!projection);
    air.view(projection);
    passage = projection?.inside;
    if (trip) {
      const { from, to, progress: p } = trip;
      if (!projection || (1 - p) * seconds(from, to) <= 0.65) arrive();
      if (projection) air.fly(from, to, p, projection);
      if (!projection || p === 1) {
        trip = null;
        air.land();
        stage.classList.remove("moving");
      }
    }
    if (trip && !held && dt > 0) {
      sampleTime += dt;
      samples++;
      if (sampleTime >= 0.52) {
        if (sampleTime / samples > 0.023 && quality > 0.72) quality *= 0.84;
        sampleTime = samples = 0;
      }
    } else sampleTime = samples = 0;
    if (
      trip ||
      target !== 2 ||
      air.objects.moving ||
      tapAge < 1 ||
      Math.abs(lookX - x) + Math.abs(lookY - y) + Math.abs(aim - lean) > 0.001
    )
      frame = requestAnimationFrame(update);
  }
  function reset() {
    hold(false);
    stage.classList.remove("crossable");
    air.objects.leave();
    lookX = lookY = 0;
    pointer = null;
    hover = false;
    wake();
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary) {
      dragged = true;
      hold(false);
      wake();
      pointer = null;
      return;
    }
    dragged = false;
    if (e.button || disabled) return;
    if (trip && !(e.target as Element).closest("button")) hold(true);
    downX = e.clientX;
    downY = e.clientY;
    pointer = e.pointerId;
    dragged = false;
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary || disabled) return;
    if (e.pointerType !== "touch") {
      const blocked = trip || (e.target as Element).closest("button");
      if (blocked) air.objects.leave();
      const object = !blocked && air.objects.move(e.clientX, e.clientY);
      stage.classList.toggle(
        "crossable",
        !!isExit(e.clientX, e.clientY) || (object && target !== 1),
      );
    }
    const dx = e.clientX - downX,
      dy = e.clientY - downY;
    if (pointer === e.pointerId && Math.hypot(dx, dy) > 8) dragged = true;
    if (e.pointerType === "touch") {
      if (e.pointerId !== pointer || !dragged || Math.abs(dx) < Math.abs(dy))
        return;
      lookX = Math.max(-1, Math.min(1, (-dx * 3) / stage.clientWidth));
    } else {
      lookX = (2 * e.clientX) / stage.clientWidth - 1;
      lookY = (2 * e.clientY) / stage.clientHeight - 1;
    }
    wake();
  }
  function up(e: PointerEvent) {
    if (pointer !== e.pointerId) return;
    pointer = null;
    hold(false);
    if (
      !dragged &&
      !trip &&
      !(e.target as Element).closest("button") &&
      !air.touch(e.clientX, e.clientY)
    ) {
      if (isExit(e.clientX, e.clientY)) {
        bug.click();
        if (e.pointerType === "touch") reset();
        return;
      }
      const action = air.objects.tap(e.clientX, e.clientY);
      if (action) {
        if (action !== "prop" && (target === 2 || target === 3)) {
          const link = stage.querySelector<HTMLButtonElement>(
            "main:not(.leaving) .go",
          );
          link?.focus({ preventScroll: true });
          link?.click();
        }
        if (e.pointerType === "touch") reset();
        wake();
        return;
      }
      tx = (e.clientX / stage.clientWidth) * 2 - 1;
      ty = (e.clientY / stage.clientHeight) * 2 - 1;
      tapAge = 0;
    }
    if (e.pointerType === "touch") reset();
    wake();
  }
  function preventDragClick(e: MouseEvent) {
    if (dragged && e.detail) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
  const abort = new AbortController(),
    opts = { signal: abort.signal };
  stage.addEventListener("pointerdown", down, opts);
  stage.addEventListener("pointermove", move, opts);
  stage.addEventListener("pointerup", up, opts);
  stage.addEventListener("pointercancel", reset, opts);
  stage.addEventListener("pointerleave", reset, opts);
  stage.addEventListener("click", preventDragClick, { ...opts, capture: true });
  bug.addEventListener(
    "pointerenter",
    (e) => {
      hover = e.pointerType !== "touch";
      wake();
    },
    opts,
  );
  bug.addEventListener(
    "pointerleave",
    () => {
      hover = false;
      wake();
    },
    opts,
  );
  bug.addEventListener(
    "focus",
    () => {
      focused = bug.matches(":focus-visible");
      wake();
    },
    opts,
  );
  bug.addEventListener(
    "blur",
    () => {
      focused = false;
      wake();
    },
    opts,
  );
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      lens?.destroy();
      lens = undefined;
      trip = null;
      air.land();
      air.view(undefined);
      passage = undefined;
      hold(false);
      arrive();
      stage.classList.remove("spatial", "moving");
    },
    opts,
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      lens = createLens(canvas, photos, wake);
      wake();
    },
    opts,
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
        hold(false);
      } else wake();
    },
    opts,
  );
  const observer = new ResizeObserver(wake);
  observer.observe(stage);
  return {
    advancing(sign: number) {
      return !!trip && Math.sign(trip.to - trip.from) === sign;
    },
    whenArriving(fn: () => void) {
      if (trip) onArrival = fn;
      else fn();
    },
    set(i: number, short: boolean, room: boolean) {
      hold(false);
      onArrival = undefined;
      passage = undefined;
      stage.classList.remove("crossable");
      const prev = target;
      target = i;
      disabled = short || room;
      if (!disabled && !lens) lens = createLens(canvas, photos, wake);
      const reverse = trip && trip.from === i;
      const travel = !!(
        lens &&
        !disabled &&
        Math.abs(prev - i) === 1 &&
        (!trip || reverse) &&
        photos[prev].naturalWidth &&
        photos[i].naturalWidth
      );
      trip = travel
        ? { from: prev, to: i, progress: reverse ? 1 - trip!.progress : 0 }
        : null;
      if (trip) {
        if (!reverse) flightScale = Math.min(0.95, quality);
        takeoff = lean;
        tapAge = 1;
        hover = false;
      }
      stage.classList.toggle("moving", travel);
      if (!trip) air.land();
      if (disabled || !lens) {
        air.view(undefined);
        hover = false;
        focused = false;
        pointer = null;
        dragged = false;
        cancelAnimationFrame(frame);
        frame = 0;
        stage.classList.remove("spatial");
        x = y = lean = lookX = lookY = 0;
        tapAge = 1;
      } else wake();
      return trip ? (1 - trip.progress) * seconds(trip.from, trip.to) : 0;
    },
    destroy() {
      cancelAnimationFrame(frame);
      abort.abort();
      observer.disconnect();
      lens?.destroy();
    },
  };
}
