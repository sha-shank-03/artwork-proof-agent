// The two tools on the desk: a wooden stamp and a brass magnifier.
import * as THREE from "../vendor/three/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/three/RoundedBoxGeometry.js";
import { canvasOf, textureOf, wood } from "./textures.js";
import { drawMark } from "./proof-sheet.js";

const WALNUT = ["#3c1d0c", "#8a4c22", "#c98448"];
export const LENS_RADIUS = 0.78;
const LENS_RINGS = 12;
const LENS_SIDES = 64;
/** The rim of the glass bends the picture a little more than its middle. */
const BARREL = 0.16;
const HANDLE = [
  [0, 0],
  [0.075, 0],
  [0.085, -0.12],
  [0.1, -0.5],
  [0.125, -1.05],
  [0.13, -1.45],
  [0.1, -1.72],
  [0.05, -1.82],
  [0, -1.83],
];
const STAMP_HANDLE = [
  [0, 3.62],
  [0.2, 3.61],
  [0.42, 3.52],
  [0.56, 3.34],
  [0.6, 3.1],
  [0.55, 2.84],
  [0.42, 2.56],
  [0.31, 2.24],
  [0.27, 1.9],
  [0.29, 1.55],
  [0.36, 1.26],
  [0.44, 1.12],
];
const STAMP_RING = [
  [0.44, 1.14],
  [0.54, 1.12],
  [0.56, 1.06],
  [0.52, 1.0],
  [0.56, 0.94],
  [0.72, 0.86],
  [0.76, 0.8],
  [0.76, 0.74],
];

const points = (list) => list.map(([x, y]) => new THREE.Vector2(x, y));
const brass = () =>
  new THREE.MeshStandardMaterial({
    color: "#d9ab5a",
    metalness: 1,
    roughness: 0.24,
  });

function walnut() {
  const grain = wood(1024, 7, WALNUT);
  return {
    grain,
    material: new THREE.MeshPhysicalMaterial({
      map: textureOf(grain, { repeat: [2, 1] }),
      bumpMap: textureOf(grain, { color: false, repeat: [2, 1] }),
      bumpScale: 1.4,
      roughness: 0.46,
      clearcoat: 0.35,
      clearcoatRoughness: 0.4,
    }),
  };
}

function addTo(group) {
  return (shape, material, y = 0) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.y = y;
    group.add(mesh);
    return mesh;
  };
}

/** The rubber face, with the mark cut into it the wrong way round. */
function stampFace(mark) {
  const letters = canvasOf(1024, 579, (g, w, h) => {
    g.translate(w, 0);
    g.scale(-1, 1);
    drawMark(g, w, h, "#e9e1d4", mark);
  });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.244),
    new THREE.MeshStandardMaterial({
      map: textureOf(letters),
      transparent: true,
      bumpMap: textureOf(letters, { color: false }),
      bumpScale: 6,
      roughness: 0.6,
      color: "#c96f55",
    }),
  );
  face.rotation.x = Math.PI / 2;
  face.position.y = 0.008;
  return face;
}

export const STAMP_FACE_WIDTH = 2.2;
export function makeStamp(mark) {
  const stamp = new THREE.Group(),
    add = addTo(stamp),
    { grain, material } = walnut();
  const handle = new THREE.SplineCurve(points(STAMP_HANDLE)).getPoints(90);
  add(new THREE.LatheGeometry(handle, 96), material);
  add(new THREE.LatheGeometry(points(STAMP_RING), 96), brass());
  const side = material.clone();
  side.map = textureOf(grain, { repeat: [1, 1] });
  side.map.rotation = Math.PI / 2;
  side.bumpMap = null;
  const rubber = new THREE.MeshStandardMaterial({
    color: "#3a1a16",
    roughness: 0.75,
  });
  add(new RoundedBoxGeometry(2.5, 0.52, 1.5, 6, 0.1), side, 0.48);
  add(new RoundedBoxGeometry(2.42, 0.1, 1.42, 3, 0.03), brass(), 0.19);
  add(new RoundedBoxGeometry(2.3, 0.14, 1.3, 3, 0.03), rubber, 0.08);
  stamp.add(stampFace(mark));
  return stamp;
}

/** A ruler in the glass that counts the artwork's own dots. */
function makeRuler(dots) {
  const picture = canvasOf(640, 160, (g, w) => {
    const from = 40,
      step = (w - from * 2) / dots;
    g.strokeStyle = g.fillStyle = "#fffaf0";
    g.shadowColor = "rgb(0 0 0 / 0.75)";
    g.shadowBlur = 10;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(from, 60);
    g.lineTo(w - from, 60);
    for (let i = 0; i <= dots; i++) {
      const long = i === 0 || i === dots;
      g.moveTo(from + i * step, long ? 28 : 44);
      g.lineTo(from + i * step, 60);
    }
    g.stroke();
    g.font = '700 48px "Instrument Sans", sans-serif';
    g.textAlign = "center";
    g.fillText(`${dots} dots`, w / 2, 122);
  });
  const material = new THREE.MeshBasicMaterial({
    map: textureOf(picture),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  // One unit wide from the first tick to the last.
  return new THREE.Mesh(
    new THREE.PlaneGeometry(640 / 560, 160 / 560),
    material,
  );
}

/** A disc of glass whose corners look up the sheet below them, one frame at a time. */
function makeGlass(map) {
  const shape = new THREE.RingGeometry(0, LENS_RADIUS, LENS_SIDES, LENS_RINGS);
  const material = new THREE.MeshPhysicalMaterial({
    map,
    transparent: true,
    roughness: 1,
    specularIntensity: 0,
    clearcoat: 0.2,
    clearcoatRoughness: 0.04,
    envMapIntensity: 0.6,
  });
  return new THREE.Mesh(shape, material);
}

export function makeLoupe(map, dots) {
  const loupe = new THREE.Group(),
    add = addTo(loupe),
    metal = brass();
  add(new THREE.TorusGeometry(LENS_RADIUS + 0.03, 0.065, 24, 120), metal);
  const inner = add(
    new THREE.TorusGeometry(LENS_RADIUS - 0.01, 0.022, 12, 120),
    metal,
  );
  inner.position.z = 0.05;
  add(
    new THREE.CylinderGeometry(0.075, 0.09, 0.34, 40),
    metal,
    -LENS_RADIUS - 0.22,
  );
  const handle = new THREE.SplineCurve(points(HANDLE)).getPoints(60).reverse();
  add(
    new THREE.LatheGeometry(handle, 64),
    walnut().material,
    -LENS_RADIUS - 0.36,
  );
  const glass = makeGlass(map),
    ruler = makeRuler(dots);
  ruler.position.z = 0.02;
  loupe.add(glass, ruler);
  return { loupe, glass, ruler };
}

const eyeAt = new THREE.Vector3(),
  spot = new THREE.Vector3(),
  middle = new THREE.Vector3();
/** Where the line from the eye through `point` meets the sheet, in the sheet's own units. */
function throughGlass(point, sheet) {
  sheet.worldToLocal(point);
  const t = eyeAt.z / (eyeAt.z - point.z);
  return point.sub(eyeAt).multiplyScalar(t).add(eyeAt);
}

/** Points every corner of the glass at the right place on the sheet. Returns how much a unit is enlarged. */
export function lookThrough({ loupe, glass }, sheet, camera, zoom, [w, h]) {
  const at = glass.geometry.attributes.position,
    uv = glass.geometry.attributes.uv;
  sheet.updateMatrixWorld();
  loupe.updateMatrixWorld();
  sheet.worldToLocal(eyeAt.copy(camera.position));
  throughGlass(glass.getWorldPosition(middle), sheet);
  let enlarged = 1;
  for (let i = 0; i < at.count; i++) {
    const reach = Math.hypot(at.getX(i), at.getY(i));
    glass.localToWorld(spot.fromBufferAttribute(at, i));
    throughGlass(spot, sheet).sub(middle);
    if (i === at.count - 1) enlarged = (zoom * reach) / spot.length();
    const bend = (1 + BARREL * (reach / LENS_RADIUS) ** 2) / zoom;
    uv.setXY(
      i,
      (middle.x + spot.x * bend) / w + 0.5,
      (middle.y + spot.y * bend) / h + 0.5,
    );
  }
  uv.needsUpdate = true;
  return { enlarged, x: middle.x, y: middle.y };
}
