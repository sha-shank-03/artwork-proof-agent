// Daylight: a proof, a magnifier and a stamp on a desk, in sunlight that moves through leaves.
import * as THREE from "../vendor/three/three.module.min.js";
import {
  createStage,
  followScroll,
  mix,
  softReflections,
  span,
  track,
} from "./stage.js";
import { canvasOf, clouds, textureOf, wood } from "./textures.js";
import { makeSunlight } from "./sunlight.js";
import {
  CUT_OFF,
  dotSize,
  makeProofSheet,
  onArt,
  SHEET,
  STAMP_WIDTH,
  stampSpot,
} from "./proof-sheet.js";
import {
  lookThrough,
  makeLoupe,
  makeStamp,
  STAMP_FACE_WIDTH,
} from "./props.js";

const FLAT = -Math.PI / 2;
const DESK_Z = 3.4;
const RULER_DOTS = 10;
const STAMP_SCALE = STAMP_WIDTH / STAMP_FACE_WIDTH;
const PRESSED = 0.93;
/** The narrow, tall shape of a phone. */
const NARROW = 0.9;
const NARROW_BACK = 1.75;
/** From this shape on, everything on the desk fits without stepping back. */
const WIDE = 1.62;
const FONTS = ['700 40px "Instrument Sans"', '400 40px "Instrument Sans"'];

/** A point of the sheet lying on the desk, from its own units. The sheet is turned a little. */
const TURN = 0.05;
const onDesk = ([x, y], height) => [
  x * Math.cos(TURN) - y * Math.sin(TURN),
  height,
  DESK_Z - (x * Math.sin(TURN) + y * Math.cos(TURN)),
];
const GLASS_HEIGHT = 0.55;
/** Where to hold the glass, so that this eye sees `spot` in the middle of it. */
const between = (spot, [ex, ey, ez]) => {
  const [x, , z] = onDesk(onArt(spot), 0),
    share = GLASS_HEIGHT / ey;
  return [mix(x, ex, share), GLASS_HEIGHT, mix(z, ez, share)];
};
const LETTERS = between([0.4, 0.55], [0, 7.3, 7.3]);
const EDGE = between(CUT_OFF, [0, 7.2, 7.4]);
const BOX = onDesk(stampSpot, 0);
const above = ([x, , z], y) => [x, y, z];

const eye = track([
  [0, [0, 2.2, 12.2]],
  [0.1, [0.2, 2.4, 11.8]],
  [0.24, [0, 7.4, 7.4]],
  [0.36, [0, 7.2, 7.2]],
  [0.48, [0, 11.4, 8.6]],
  [0.62, [0, 11, 8.4]],
  [0.72, [0, 7.4, 7.5]],
  [0.81, [0, 7.1, 7.3]],
  [0.92, [0, 8.4, 9.2]],
  [1, [0.1, 8, 9]],
]);
const aim = track([
  [0, [0, 2.05, 0]],
  [0.1, [0, 2.05, 0]],
  [0.24, [0, 0, 3]],
  [0.36, [0, 0, 3]],
  [0.48, [0, 0, 3.3]],
  [0.62, [0, 0, 3.3]],
  [0.72, [0, 0, 3.15]],
  [0.81, [0, 0, 3.15]],
  [0.92, [0, 0, 4]],
  [1, [0, 0, 4]],
]);
const sheetAt = track([
  [0.08, [1.1, 2.17, -2.05, -0.17, -0.03]],
  [0.24, [0, 0.014, DESK_Z, FLAT, TURN]],
]);
const loupeAt = track([
  [0.06, [0.52, 2.5, -0.95, -0.02, 0.6]],
  [0.24, [...LETTERS, FLAT, 0.62]],
  [0.37, [...LETTERS, FLAT, 0.62]],
  [0.47, [2.75, 0.12, 4.3, FLAT, 0.5]],
  [0.63, [2.75, 0.12, 4.3, FLAT, 0.5]],
  [0.72, [...EDGE, FLAT, 0.75]],
  [0.82, [...EDGE, FLAT, 0.75]],
  [0.89, [4.4, 0.12, 5, FLAT, 0.55]],
]);
const stampAt = track([
  [0.08, [2.95, 0, 0.7, 0, -0.25, 0]],
  [0.2, [5.6, 0, 1.2, 0, -0.25, 0]],
  [0.82, [5.2, 1.6, 4.4, 0, 0.3, -0.15]],
  [0.895, [...above(BOX, 1.5), 0, TURN, 0]],
  [PRESSED, [...above(BOX, 0.03), 0, TURN, 0]],
  [0.945, [...above(BOX, 0.03), 0, TURN, 0]],
  [1, [2.75, 0, 2.1, 0, 0.5, 0]],
]);
const zoomAt = track([
  [0.06, [2]],
  [0.24, [3.3]],
  [0.63, [2.4]],
  [0.72, [2.7]],
]);
/** On a phone the scene moves up instead, as a share of the screen. */
const upAt = track([
  [0.12, [-0.015]],
  [0.24, [0.16]],
  [0.36, [0.16]],
  [0.48, [0.33]],
  [0.62, [0.33]],
  [0.72, [0.22]],
  [0.82, [0.22]],
  [0.92, [0.16]],
]);
/** How far the scene moves to the right, to leave room for the words. */
const asideAt = track([
  [0, [0.09]],
  [0.24, [0.2]],
  [0.62, [0.2]],
  [0.72, [0.215]],
  [0.82, [0.215]],
  [0.92, [0.2]],
]);

function plasterMaterial() {
  const plaster = clouds(1024, 12);
  const tinted = canvasOf(1024, 1024, (g) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 1024, 1024);
    g.globalAlpha = 0.3;
    g.globalCompositeOperation = "multiply";
    g.drawImage(plaster, 0, 0);
  });
  return new THREE.MeshStandardMaterial({
    color: "#b6aea2",
    map: textureOf(tinted, { repeat: [3, 1.5] }),
    bumpMap: textureOf(plaster, { color: false, repeat: [3, 1.5] }),
    bumpScale: 7,
    roughness: 0.95,
  });
}

function deskMaterial() {
  const oak = wood(1024, 33, ["#7d5533", "#a97c4e", "#c39a68"], 0.07);
  const settings = { repeat: [1.6, 2.4], mirror: true };
  const map = textureOf(oak, settings),
    bumpMap = textureOf(oak, { ...settings, color: false });
  [map, bumpMap].forEach((texture) => {
    texture.rotation = Math.PI / 2;
  });
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.8,
    roughness: 0.66,
  });
}

function makeRoom() {
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 22),
    plasterMaterial(),
  );
  wall.position.set(0, 8, -2.7);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(44, 24), deskMaterial());
  desk.rotation.x = FLAT;
  desk.position.z = 9.3;
  wall.receiveShadow = desk.receiveShadow = true;
  const sky = new THREE.HemisphereLight("#d9e2ee", "#5b4733", 0.85);
  return [wall, desk, sky];
}

/** Moves the camera for this moment of the story. */
function aimCamera(camera, p, pointer) {
  const [x, y, z] = eye(p),
    [ax, ay, az] = aim(p),
    narrow = camera.aspect < NARROW,
    back = narrow ? NARROW_BACK : Math.max(1, WIDE / camera.aspect);
  camera.position.set(
    ax + (x - ax) * back + pointer.x * 0.35,
    ay + (y - ay) * back - pointer.y * 0.18,
    az + (z - az) * back,
  );
  camera.lookAt(ax, ay, az);
  const w = innerWidth,
    h = innerHeight,
    side = narrow ? 0 : asideAt(p)[0];
  const up = narrow ? upAt(p)[0] * h : 0;
  camera.setViewOffset(w, h, -side * w, up, w, h);
  camera.updateMatrixWorld();
}

function placeLoupe(tool, p, pointer) {
  const [x, y, z, tilt, turn] = loupeAt(p);
  // Over the print, the glass follows the reader's hand a little.
  const free = span(p, 0.2, 0.26) * (1 - span(p, 0.37, 0.42));
  tool.loupe.position.set(
    x + pointer.x * 0.5 * free,
    y,
    z + pointer.y * 0.4 * free,
  );
  tool.loupe.rotation.set(tilt, 0, turn);
}

const MIN_OPACITY = 0.16;
/** Shows the enlarged print in the glass, and the ruler while the file is measured. */
function useLoupe(tool, sheet, camera, p, dot) {
  const [zoom] = zoomAt(p);
  const { enlarged, x, y } = lookThrough(tool, sheet, camera, zoom, SHEET);
  const over = Math.max(Math.abs(x) - SHEET[0] / 2, Math.abs(y) - SHEET[1] / 2);
  tool.glass.material.opacity = mix(1, MIN_OPACITY, span(over, -0.15, 0.25));
  const { ruler, loupe } = tool;
  ruler.material.opacity = span(p, 0.22, 0.27) * (1 - span(p, 0.36, 0.39));
  ruler.visible = ruler.material.opacity > 0;
  ruler.rotation.z = TURN - loupe.rotation.z;
  ruler.scale.setScalar(dot * RULER_DOTS * enlarged);
  const drop = -0.3;
  ruler.position.x = Math.sin(loupe.rotation.z) * drop;
  ruler.position.y = Math.cos(loupe.rotation.z) * drop;
}

/** What the stamp says. The recordings were approved by the script that made them. */
const markOf = ({ decision, day }) => ({
  word: decision?.word ?? "Waiting",
  by: decision ? `by a test script, ${day}` : "for a person to decide",
});

async function furnish(stage, story) {
  softReflections(stage, 0.34);
  const mark = markOf(story);
  const sheet = await makeProofSheet(story, mark);
  const sun = makeSunlight(stage.renderer),
    stamp = makeStamp(mark),
    tool = makeLoupe(sheet.map, RULER_DOTS);
  stamp.scale.setScalar(STAMP_SCALE);
  sheet.mesh.rotation.order = "XYZ";
  stage.scene.add(...makeRoom(), sun.light, sun.light.target);
  stage.scene.add(sheet.mesh, stamp, tool.loupe);
  return { sheet, sun, stamp, tool };
}

/** Puts everything where it belongs at this point of the story. */
function poser(stage, { sheet, stamp, tool }, story) {
  const dot = dotSize(story.pixels);
  return (p, pointer) => {
    const [x, y, z, tilt, turn] = sheetAt(p);
    sheet.mesh.position.set(x, y, z);
    sheet.mesh.rotation.set(tilt, 0, turn);
    sheet.ring(span(p, 0.81, 0.87));
    // Nobody's stamp comes down on a recording that was never decided.
    const at = story.decision ? p : Math.min(p, 0.82);
    const [sx, sy, sz, ...turned] = stampAt(at);
    stamp.position.set(sx, sy, sz);
    stamp.rotation.set(...turned);
    sheet.stampOn(at >= PRESSED);
    aimCamera(stage.camera, p, pointer);
    placeLoupe(tool, p, pointer);
    useLoupe(tool, sheet.mesh, stage.camera, p, dot);
  };
}

async function setTheScene(
  stage,
  { story, section, still, settle, onProgress },
) {
  const things = await furnish(stage, story);
  const progress = followScroll(section, still),
    pose = poser(stage, things, story);
  let last = -1;
  stage.start(
    ({ dt, time, pointer }) => {
      const scrolled = progress(dt),
        p = still ? settle(scrolled) : scrolled;
      onProgress(p);
      if (still && p === last) return false;
      last = p;
      pose(p, pointer);
      things.sun.draw(time);
      return true;
    },
    {
      size: () => {
        last = -1;
      },
    },
  );
}

export async function openDaylight(host, options) {
  await Promise.all(FONTS.map((font) => document.fonts.load(font)));
  const stage = createStage(host, {
    exposure: 0.92,
    fov: 27,
    still: options.still,
  });
  try {
    await setTheScene(stage, options);
  } catch (error) {
    stage.stop();
    throw error;
  }
  return { hold: stage.hold, stop: stage.stop };
}
