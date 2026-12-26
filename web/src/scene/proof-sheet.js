// The proof on the desk: the recorded artwork, printed, with room for a stamp below it.
import * as THREE from "../vendor/three/three.module.min.js";
import { canvasOf, clouds, randomFrom, textureOf } from "./textures.js";

/** The sheet in scene units, and the canvas it is painted on. */
export const SHEET = [3.5, 4.4];
const CANVAS = [1500, 1886];
const UNIT = CANVAS[0] / SHEET[0];
/** The artwork on the sheet, in canvas pixels. */
const ART = { x: 150, y: 150, size: 1200 };
const STAMP = { x: 1035, y: 1655, width: 560, turn: -0.05 };
const STAMP_INK = "#1f6b3f";
const PENCIL = "#b8371f";
const FONT = '"Instrument Sans", sans-serif';
const MARK = [1024, 579];
const RING = { size: 512, width: 1.5, steps: 40 };
/** Where the last letters disappear, as shares of the artwork. */
export const CUT_OFF = [0.885, 0.54];

/** A point on the sheet, in scene units from its middle, from shares of the artwork. */
export const onArt = ([x, y]) => [
  (ART.x + x * ART.size - CANVAS[0] / 2) / UNIT,
  -(ART.y + y * ART.size - CANVAS[1] / 2) / UNIT,
];
export const stampSpot = [
  (STAMP.x - CANVAS[0] / 2) / UNIT,
  -(STAMP.y - CANVAS[1] / 2) / UNIT,
];
export const STAMP_WIDTH = STAMP.width / UNIT;
/** The size of one dot of the artwork, in scene units. */
export const dotSize = (pixels) => ART.size / pixels / UNIT;

/** The words on the stamp. They say who really decided. */
export function drawMark(g, w, h, color, { word, by }) {
  g.strokeStyle = g.fillStyle = color;
  g.lineWidth = w * 0.016;
  g.beginPath();
  g.roundRect(w * 0.035, h * 0.06, w * 0.93, h * 0.88, w * 0.05);
  g.stroke();
  g.lineWidth = w * 0.005;
  g.beginPath();
  g.roundRect(w * 0.062, h * 0.107, w * 0.876, h * 0.786, w * 0.036);
  g.stroke();
  g.textAlign = "center";
  g.font = `700 ${w * 0.147}px ${FONT}`;
  g.fillText(word.toUpperCase(), w / 2, h * 0.53);
  g.font = `400 ${w * 0.053}px ${FONT}`;
  g.fillText(by, w / 2, h * 0.76);
}

/** The same mark as worn ink: some of it never reached the paper. */
const inked = (mark) =>
  canvasOf(...MARK, (g, w, h) => {
    drawMark(g, w, h, STAMP_INK, mark);
    g.globalCompositeOperation = "destination-out";
    g.globalAlpha = 0.5;
    const random = randomFrom(3);
    for (let i = 0; i < 1500; i++)
      g.fillRect(
        random() * w,
        random() * h,
        1 + random() * 4,
        1 + random() * 4,
      );
  });

function drawCaption(g, story) {
  const say = (text, y, size, color, weight = 400) => {
    g.fillStyle = color;
    g.font = `${weight} ${size}px ${FONT}`;
    g.textAlign = "left";
    g.fillText(text, ART.x, y);
  };
  say(story.name, 1462, 46, "#2a2119", 700);
  say(`${story.inches} × ${story.inches} in print`, 1530, 38, "#5b4f42");
  say(`File ${story.file}`, 1640, 31, "#5b4f42");
  say(`Report ${story.report}`, 1688, 31, "#5b4f42");
  g.strokeStyle = "#b9ab97";
  g.lineWidth = 3;
  g.setLineDash([16, 12]);
  g.strokeRect(712, 1412, 638, 424);
  g.setLineDash([]);
  g.fillStyle = "#6f6152";
  g.font = `400 31px ${FONT}`;
  g.fillText("Approval", 736, 1460);
}

const loadPicture = (source) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The artwork could not be drawn."));
    image.src = source;
  });

function drawPaper(g, art, worn, story) {
  const [w, h] = CANVAS;
  g.fillStyle = "#f8f3ea";
  g.fillRect(0, 0, w, h);
  // Every dot of the file stays a hard square, as it would in print.
  g.imageSmoothingEnabled = false;
  g.drawImage(art, ART.x, ART.y, ART.size, ART.size);
  g.imageSmoothingEnabled = true;
  drawCaption(g, story);
  g.globalCompositeOperation = "multiply";
  g.globalAlpha = 0.08;
  g.drawImage(worn, 0, 0, w, h);
  g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
}

/** Paper is never quite flat: two corners lift a little. */
function curledPaper() {
  const shape = new THREE.PlaneGeometry(...SHEET, 24, 32);
  const at = shape.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i) / SHEET[0],
      y = at.getY(i) / SHEET[1];
    const right = Math.max(0, x * 1.6 + y * 1.2 - 0.95) ** 2 * 0.8;
    const left = Math.max(0, -x * 1.6 - y - 0.95) ** 2 * 0.6;
    at.setZ(i, right + left);
  }
  shape.computeVertexNormals();
  return shape;
}

/** A red pencil ring around the lettering that is cut off, drawn as the reader scrolls. */
function pencilRing() {
  const { size, width, steps } = RING;
  const sheet = canvasOf(size, size),
    g = sheet.getContext("2d"),
    map = textureOf(sheet);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width),
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 1 }),
  );
  mesh.position.set(...onArt(CUT_OFF), 0.004);
  let shown = -1;
  const draw = (progress) => {
    const step = Math.round(progress * steps);
    if (step === shown) return;
    shown = step;
    mesh.visible = step > 0;
    g.clearRect(0, 0, size, size);
    g.strokeStyle = PENCIL;
    g.lineWidth = 9;
    g.lineCap = "round";
    g.beginPath();
    for (let i = 0; i <= step * 4; i++) {
      const turn = (i / (steps * 4)) * Math.PI * 2.25 - 2.1,
        wobble = 1 + Math.sin(turn * 3) * 0.02 + i * 0.0005;
      g.lineTo(
        size / 2 + Math.cos(turn) * size * 0.36 * wobble,
        size / 2 + Math.sin(turn) * size * 0.2 * wobble,
      );
    }
    g.stroke();
    map.needsUpdate = true;
  };
  return { mesh, draw };
}

export async function makeProofSheet(story, mark) {
  const art = await loadPicture(story.picture);
  const canvas = canvasOf(...CANVAS),
    g = canvas.getContext("2d"),
    map = textureOf(canvas);
  const worn = clouds(300, 41, [
    [30, 0.5],
    [120, 0.4],
    [300, 0.4],
  ]);
  const mesh = new THREE.Mesh(
    curledPaper(),
    new THREE.MeshStandardMaterial({
      map,
      roughness: 0.92,
      side: THREE.DoubleSide,
    }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  const ring = pencilRing();
  mesh.add(ring.mesh);
  let shown = null;
  const stampOn = (marked) => {
    if (marked === shown) return;
    shown = marked;
    drawPaper(g, art, worn, story);
    if (marked) {
      const height = (STAMP.width * MARK[1]) / MARK[0];
      g.save();
      g.globalCompositeOperation = "multiply";
      g.globalAlpha = 0.92;
      g.translate(STAMP.x, STAMP.y);
      g.rotate(STAMP.turn);
      g.drawImage(
        inked(mark),
        -STAMP.width / 2,
        -height / 2,
        STAMP.width,
        height,
      );
      g.restore();
    }
    map.needsUpdate = true;
  };
  return { mesh, map, ring: ring.draw, stampOn };
}
