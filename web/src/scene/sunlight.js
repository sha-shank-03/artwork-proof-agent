// The sun, shining through leaves and a window bar that move a little in the wind.
import * as THREE from "../vendor/three/three.module.min.js";
import { canvasOf, randomFrom, soften, textureOf } from "./textures.js";

const SIZE = 512;
const LEAVES = 13;
const SHADOW_MAP = 2048;
/** Each branch layer: picture, size, darkness, where it hangs, its lean, and how it sways. */
const LAYERS = [
  {
    seed: 4,
    branches: 5,
    blur: 90,
    size: 2.9,
    dark: 0.9,
    x: -0.25,
    lean: 0.35,
  },
  {
    seed: 9,
    branches: 5,
    blur: 130,
    size: 2.5,
    dark: 0.8,
    x: 0.35,
    lean: -0.3,
  },
  {
    seed: 21,
    branches: 3,
    blur: 30,
    size: 3.4,
    dark: 0.55,
    x: 0.05,
    lean: 0.1,
  },
];

function drawLeaf(g, x, y, angle, random) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.beginPath();
  g.ellipse(34, 0, 36 + random() * 14, 10 + random() * 6, 0, 0, 7);
  g.fill();
  g.restore();
}

function drawBranch(g, random) {
  const x0 = random() * SIZE,
    lean = (random() - 0.5) * 300,
    length = 260 + random() * 260;
  g.lineWidth = 3 + random() * 3;
  g.beginPath();
  g.moveTo(x0, -20);
  g.quadraticCurveTo(x0 + lean * 0.3, length * 0.5, x0 + lean, length);
  g.stroke();
  for (let leaf = 0; leaf < LEAVES; leaf++) {
    const t = 0.15 + leaf / 14,
      side = leaf % 2 ? 1 : -1;
    const angle = side * (0.7 + random() * 0.5) + Math.PI / 2 - 0.3;
    drawLeaf(g, x0 + lean * t * t, length * t, angle, random);
  }
}

function branches({ seed, branches: count, blur }) {
  const random = randomFrom(seed);
  const sharp = canvasOf(SIZE, SIZE, (g) => {
    g.fillStyle = g.strokeStyle = "#000";
    for (let i = 0; i < count; i++) drawBranch(g, random);
  });
  return textureOf(soften(sharp, blur), { color: false });
}

const shadeOf = (map, opacity) =>
  new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    opacity,
    depthTest: false,
    toneMapped: false,
  });

/** The upright of a window frame, soft on both sides. */
function windowBar() {
  const shade = canvasOf(64, 64, (g) => {
    const fade = g.createLinearGradient(0, 0, 64, 0);
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(0.5, "#000");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 64, 64);
  });
  const bar = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 3),
    shadeOf(textureOf(shade, { color: false }), 0.55),
  );
  bar.position.set(-0.16, 0, 0.1);
  return bar;
}

/** What the sun shines through, drawn as a small picture that the light then projects. */
function makeLeaves(renderer) {
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 4);
  camera.position.z = 2;
  scene.background = new THREE.Color(1, 1, 1);
  const layers = LAYERS.map((layer) => {
    const shape = new THREE.PlaneGeometry(layer.size, layer.size);
    const mesh = new THREE.Mesh(
      shape.translate(0, -layer.size / 2, 0),
      shadeOf(branches(layer), layer.dark),
    );
    scene.add(mesh);
    return mesh;
  });
  scene.add(windowBar());
  const sway = (time) =>
    layers.forEach((mesh, i) => {
      const { x, lean } = LAYERS[i];
      mesh.position.x = x + Math.sin(time * 0.31 + i * 2) * 0.05;
      mesh.position.y = 1.22 + Math.sin(time * 0.23 + i) * 0.03;
      mesh.rotation.z =
        lean + Math.sin(time * (0.42 + i * 0.13) + i * 1.7) * 0.075;
    });
  return {
    texture: target.texture,
    draw(time) {
      sway(time);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
    },
  };
}

export function makeSunlight(renderer) {
  const leaves = makeLeaves(renderer);
  const light = new THREE.SpotLight("#ffe0b4", 1500, 60, 0.46, 0.7, 2);
  light.position.set(-8.5, 7.8, 10.5);
  light.target.position.set(0.8, 1.4, 0.4);
  light.map = leaves.texture;
  light.castShadow = true;
  light.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
  light.shadow.radius = 7;
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.03;
  light.shadow.camera.near = 4;
  light.shadow.camera.far = 32;
  return { light, draw: leaves.draw };
}
