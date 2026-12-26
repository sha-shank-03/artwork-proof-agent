// Every surface is painted in code, so the page carries no stock pictures.
import * as THREE from "../vendor/three/three.module.min.js";

const ANISOTROPY = 8;
const CLOUD_LAYERS = [
  [4, 0.6],
  [9, 0.45],
  [24, 0.35],
  [80, 0.25],
];
const FINE_GRAIN = 0.18;

/** The same "random" numbers on every visit (mulberry32). */
export function randomFrom(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasOf(width, height, paint = () => {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  return canvas;
}

export function textureOf(
  canvas,
  { color = true, repeat, mirror = false } = {},
) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = ANISOTROPY;
  if (repeat) {
    // Mirrored, the seams between two copies don't show.
    texture.wrapS = texture.wrapT = mirror
      ? THREE.MirroredRepeatWrapping
      : THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  return texture;
}

const speckle = (size, random) =>
  canvasOf(size, size, (g) => {
    const data = g.createImageData(size, size);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = random() * 255;
      data.data.set([v, v, v, 255], i);
    }
    g.putImageData(data, 0, 0);
  });

/** Cloudy grey noise: a few layers of speckle, from very large to very fine. */
export function clouds(
  size,
  seed,
  layers = [...CLOUD_LAYERS, [size, FINE_GRAIN]],
) {
  const random = randomFrom(seed);
  return canvasOf(size, size, (g) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, size, size);
    g.imageSmoothingQuality = "high";
    layers.forEach(([cells, alpha]) => {
      g.globalAlpha = alpha;
      g.drawImage(speckle(cells, random), 0, 0, size, size);
    });
  });
}

/** Straight-grained wood in the colours given, from dark to light. The grain runs downwards. */
export function wood(size, seed, [dark, middle, light], strength = 0.2) {
  const random = randomFrom(seed);
  return canvasOf(size, size, (g) => {
    g.fillStyle = middle;
    g.fillRect(0, 0, size, size);
    for (let i = 0; i < size * 0.9; i++) {
      const x = random() * size,
        sway = (random() - 0.5) * 26;
      g.strokeStyle = random() > 0.45 ? dark : light;
      g.globalAlpha = 0.04 + random() * strength;
      g.lineWidth = 0.5 + random() * 2.6;
      g.beginPath();
      g.moveTo(x, -10);
      g.bezierCurveTo(
        x + sway,
        size * 0.3,
        x - sway,
        size * 0.7,
        x + sway * 0.4,
        size + 10,
      );
      g.stroke();
    }
    g.globalAlpha = 0.28;
    g.globalCompositeOperation = "overlay";
    g.drawImage(clouds(256, seed + 1), 0, 0, size, size);
  });
}

/** Blurs by shrinking and stretching, which works in every browser. */
export function soften(canvas, to) {
  const small = canvasOf(to, to, (g) => {
    g.imageSmoothingQuality = "high";
    g.drawImage(canvas, 0, 0, to, to);
  });
  return canvasOf(canvas.width, canvas.height, (g, w, h) => {
    g.imageSmoothingQuality = "high";
    g.drawImage(small, 0, 0, w, h);
  });
}
