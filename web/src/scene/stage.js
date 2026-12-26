// The 3D stage: one canvas, and one loop that stops when nobody can see it.
import * as THREE from "../vendor/three/three.module.min.js";
import { RoomEnvironment } from "../vendor/three/RoomEnvironment.js";

const SLOW_FRAME = 1 / 38;
const FRAMES_TO_JUDGE = 50;
/** The scene's own clock never jumps further than this in one frame. */
const LONGEST_STEP = 0.05;
/** What glides to a goal goes by real time, so a slow computer gets there just as soon. */
const LONGEST_GLIDE = 1;
const POINTER_SPEED = 4;

export const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
/** How far `p` has got between two points, eased at both ends. */
export const span = (p, from, to) => {
  const t = clamp((p - from) / (to - from));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;
export const damp = (now, goal, speed, dt) =>
  mix(now, goal, 1 - Math.exp(-speed * dt));

/** A value that travels through stops: [[0, [x, y, z]], [0.4, [x, y, z]], …]. */
export function track(stops) {
  return (p) => {
    const next = stops.findIndex(([at]) => at > p);
    if (next === -1) return stops.at(-1)[1];
    if (next === 0) return stops[0][1];
    const [[from, a], [to, b]] = [stops[next - 1], stops[next]];
    const t = span(p, from, to);
    return a.map((n, i) => mix(n, b[i], t));
  };
}

function makeRenderer(canvas, exposure) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

/** Follows the pointer softly, as shares from -1 to 1. */
function followPointer(still) {
  const goal = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  const note = (event) => {
    goal.x = (event.clientX / innerWidth) * 2 - 1;
    goal.y = (event.clientY / innerHeight) * 2 - 1;
  };
  const names = still ? [] : ["pointermove", "pointerdown"];
  names.forEach((name) => addEventListener(name, note, { passive: true }));
  return {
    now,
    step(dt) {
      now.x = damp(now.x, goal.x, POINTER_SPEED, dt);
      now.y = damp(now.y, goal.y, POINTER_SPEED, dt);
    },
    stop: () => names.forEach((name) => removeEventListener(name, note)),
  };
}

/** Calls `frame` while the canvas is on screen and the tab is open. */
function sleepingLoop(canvas, frame) {
  let request = 0,
    last = 0,
    onScreen = true;
  const tick = (now) => {
    request = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, LONGEST_GLIDE);
    last = now;
    frame(dt);
  };
  const wake = () => {
    cancelAnimationFrame(request);
    request = 0;
    if (!onScreen || document.hidden) return;
    last = performance.now();
    request = requestAnimationFrame(tick);
  };
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    wake();
  });
  seen.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  return () => {
    cancelAnimationFrame(request);
    seen.disconnect();
    document.removeEventListener("visibilitychange", wake);
  };
}

/** Lowers the resolution when half of the recent frames were slow. */
function resolutionJudge(maxDpr, onDrop) {
  let dpr = Math.min(devicePixelRatio, maxDpr),
    frames = 0,
    slow = 0;
  return {
    dpr: () => dpr,
    note(dt) {
      frames += 1;
      if (dt > SLOW_FRAME) slow += 1;
      if (frames < FRAMES_TO_JUDGE) return;
      const drop = slow > FRAMES_TO_JUDGE / 2 && dpr > 1;
      frames = 0;
      slow = 0;
      if (!drop) return;
      dpr = Math.max(1, dpr - 0.5);
      onDrop();
    },
  };
}

/** Keeps the drawing as big as its canvas, and less sharp where the computer is slow. */
function makeFitter({ canvas, renderer, camera, maxDpr }) {
  const judge = resolutionJudge(maxDpr, () => fit());
  let onSize = () => {},
    changed = true;
  const fit = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(judge.dpr());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    onSize(w, h, judge.dpr());
    camera.updateProjectionMatrix();
    changed = true;
  };
  const watcher = new ResizeObserver(fit);
  return {
    note: judge.note,
    start(size) {
      onSize = size ?? onSize;
      fit();
      watcher.observe(canvas);
    },
    /** True once after every change of size. */
    hasChanged() {
      const was = changed;
      changed = false;
      return was;
    },
    stop: () => watcher.disconnect(),
  };
}

/** `still`: the reader prefers less movement, so time stands still and only changes are drawn. */
export function createStage(
  host,
  { exposure = 1, maxDpr = 2, fov = 30, still = false },
) {
  const canvas = document.createElement("canvas");
  host.append(canvas);
  const renderer = makeRenderer(canvas, exposure);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  const pointer = followPointer(still);
  const fitter = makeFitter({ canvas, renderer, camera, maxDpr });
  let time = 0,
    held = false,
    endLoop = () => {};
  const draw = () => renderer.render(scene, camera);
  return {
    renderer,
    scene,
    camera,
    canvas,
    /** `frame` returns false when nothing moved since the last one. */
    start(frame, { size, render = draw } = {}) {
      fitter.start(size);
      endLoop = sleepingLoop(canvas, (dt) => {
        fitter.note(dt);
        if (!still && !held) time += Math.min(dt, LONGEST_STEP);
        pointer.step(dt);
        const moved = frame({ dt, time, pointer: pointer.now });
        const resized = fitter.hasChanged();
        if (still && moved === false && !resized) return;
        render();
      });
    },
    /** Stops what moves by itself. Scrolling and dragging still work. */
    hold(on) {
      held = on;
    },
    stop() {
      endLoop();
      fitter.stop();
      pointer.stop();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

/** Soft studio reflections, made in code. */
export function softReflections(stage, intensity) {
  const maker = new THREE.PMREMGenerator(stage.renderer);
  stage.scene.environment = maker.fromScene(
    new RoomEnvironment(),
    0.04,
  ).texture;
  stage.scene.environmentIntensity = intensity;
  maker.dispose();
}

const FOLLOW_SPEED = 7;
const JUMP = 0.6;
/** How far a tall section has been scrolled through, 0 to 1, following the scroll softly. */
export function followScroll(section, still) {
  let now = 0;
  return (dt) => {
    const box = section.getBoundingClientRect();
    const goal = clamp(-box.top / Math.max(1, box.height - innerHeight));
    const direct = still || Math.abs(goal - now) > JUMP;
    now = direct ? goal : damp(now, goal, FOLLOW_SPEED, dt);
    return now;
  };
}
