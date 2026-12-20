import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { BOARD_TILES, GROUP_COLORS } from "../data/mockGameState";
import destinationPhotos from "../data/destinationPhotos.json";
import fontData from "../data/helvetiker_bold.typeface.json";

const boardFont = new FontLoader().parse(fontData);
const textMaterial = new THREE.MeshStandardMaterial({ color: "#182b26", roughness: 0.65 });
const titleMaterial = new THREE.MeshStandardMaterial({ color: "#fff4dd", roughness: 0.55 });

function raisedText(text, size, maxWidth, material = textMaterial) {
  const safeText = String(text).replace(/[^\x20-\x7e]/g, "").toUpperCase();
  if (!safeText.trim()) return new THREE.Group();
  const geometry = new TextGeometry(safeText, { font: boardFont, size, depth: size * 0.18, curveSegments: 2, bevelEnabled: false });
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const width = box.max.x - box.min.x;
  geometry.translate(-(box.min.x + box.max.x) / 2, 0, 0);
  const mesh = new THREE.Mesh(geometry, material);
  if (width > maxWidth) mesh.scale.x = maxWidth / width;
  mesh.rotation.x = -Math.PI / 2;
  mesh.castShadow = true;
  return mesh;
}

function splitTileName(name) {
  const words = name.split(" ");
  if (name.length <= 16 || words.length === 1) return [name];
  let split = 1;
  for (let i = 1; i < words.length; i++) {
    if (Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length) <
        Math.abs(words.slice(0, split).join(" ").length - words.slice(split).join(" ").length)) split = i;
  }
  return [words.slice(0, split).join(" "), words.slice(split).join(" ")];
}

function createCornerOrnament(kind) {
  const group = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: "#26343a", roughness: 0.75 });
  const cream = new THREE.MeshStandardMaterial({ color: "#fff2d2", roughness: 0.75 });
  const red = new THREE.MeshStandardMaterial({ color: "#db493b", roughness: 0.65 });
  const gold = new THREE.MeshStandardMaterial({ color: "#f2c34f", roughness: 0.65 });
  const addBox = (size, position, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...position);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  if (kind === "soundHoreg") {
    for (const x of [-0.22, 0.22]) {
      addBox([0.35, 0.65, 0.25], [x, 0.33, 0], dark);
      for (const y of [0.19, 0.43]) {
        const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.025, 12), red);
        speaker.rotation.x = Math.PI / 2;
        speaker.position.set(x, y, 0.14);
        group.add(speaker);
      }
    }
    addBox([0.9, 0.08, 0.38], [0, 0.04, 0], gold);
  } else if (kind === "parkingLiar") {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 12), red);
    cone.position.y = 0.275;
    group.add(cone);
    addBox([0.48, 0.07, 0.48], [0, 0.035, 0], dark);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.1, 12), cream);
    band.position.y = 0.27;
    group.add(band);
  } else if (kind === "ormas") {
    addBox([0.6, 0.52, 0.42], [0, 0.26, 0], cream);
    addBox([0.7, 0.11, 0.52], [0, 0.56, 0], red);
    addBox([0.24, 0.3, 0.025], [0, 0.25, 0.225], dark);
    addBox([0.06, 0.6, 0.06], [0.46, 0.3, 0], dark);
    const barrier = addBox([0.6, 0.07, 0.07], [0.68, 0.37, 0], red);
    barrier.rotation.z = 0.35;
  } else {
    for (const x of [-0.31, 0.31]) addBox([0.1, 0.65, 0.1], [x, 0.32, 0], red);
    addBox([0.72, 0.14, 0.15], [0, 0.62, 0], gold);
  }
  return group;
}

// Three-dimensional scenes for the three penalty corners.
function createPenaltyBuilding(kind) {
  const scene = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: "#26343a", roughness: 0.8 });
  const cream = new THREE.MeshStandardMaterial({ color: "#f2e2c0", roughness: 0.85 });
  const red = new THREE.MeshStandardMaterial({ color: "#c94432", roughness: 0.75 });
  const roofMaterial = new THREE.MeshStandardMaterial({ color: "#804a38", roughness: 0.9 });
  const yellow = new THREE.MeshStandardMaterial({ color: "#f1bd46", roughness: 0.75 });
  const blue = new THREE.MeshStandardMaterial({ color: "#428c97", roughness: 0.65 });
  const add = (size, x, y, z, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const sign = (label, y, z, width = 1.7) => {
    add([width, 0.35, 0.08], 0, y, z, dark);
    const geo = new TextGeometry(label, { font: boardFont, size: 0.17, depth: 0.02, curveSegments: 2 });
    geo.computeBoundingBox();
    const bounds = geo.boundingBox;
    const textWidth = bounds.max.x - bounds.min.x;
    geo.translate(-(bounds.max.x + bounds.min.x) / 2, -(bounds.max.y + bounds.min.y) / 2, 0);
    const text = new THREE.Mesh(geo, titleMaterial);
    text.position.set(0, y, z + 0.05);
    if (textWidth > width - 0.12) text.scale.x = (width - 0.12) / textWidth;
    scene.add(text);
  };

  if (kind === "soundHoreg") {
    // Covered roadside sound-system stage and clearly visible speaker towers.
    add([2.65, 0.16, 1.65], 0, 0.08, 0, dark);
    add([2.25, 0.1, 1.4], 0, 0.2, 0, roofMaterial);
    for (const x of [-1.05, 1.05]) {
      add([0.1, 1.95, 0.1], x, 1.14, -0.48, dark);
      add([0.62, 1.45, 0.55], x * 0.66, 0.96, 0.18, dark);
      for (const y of [0.5, 0.94, 1.38]) {
        const speaker = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 16), y === 0.94 ? red : blue);
        speaker.rotation.x = Math.PI / 2;
        speaker.position.set(x * 0.66, y, 0.47);
        scene.add(speaker);
      }
    }
    add([2.5, 0.16, 1.2], 0, 2.16, -0.22, red);
    sign("SOUND HOREG", 2.36, 0.3, 2.05);
    for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) {
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), x === 0 ? yellow : blue);
      light.position.set(x, 2.03, 0.4);
      scene.add(light);
    }
  } else {
    // Roadside booth with a pitched roof, window, counter and barrier.
    const isParking = kind === "parkingLiar";
    add([2.2, 0.14, 1.85], 0, 0.07, 0, dark);
    add([1.75, 1.3, 1.18], -0.15, 0.79, -0.12, cream);
    add([1.9, 0.16, 1.32], -0.15, 1.5, -0.12, roofMaterial);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.58, 4), roofMaterial);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-0.15, 1.86, -0.12);
    roof.castShadow = true;
    scene.add(roof);
    add([0.9, 0.52, 0.04], -0.15, 0.92, 0.49, blue);
    add([1.15, 0.12, 0.32], -0.15, 0.63, 0.6, isParking ? yellow : red);
    sign(isParking ? "POS PARKIR" : "POS JAGA", 1.46, 0.57, 1.65);
    add([0.12, 0.9, 0.12], 1.05, 0.52, 0.6, dark);
    const barrier = add([1.3, 0.12, 0.12], 1.56, 1.02, 0.6, cream);
    barrier.rotation.z = Math.PI / 8;
    for (const offset of [0, 0.35, 0.7, 1.05]) {
      const stripe = add([0.17, 0.13, 0.13], 1.08 + offset * Math.cos(Math.PI / 8), 0.83 + offset * Math.sin(Math.PI / 8), 0.6, red);
      stripe.rotation.z = Math.PI / 8;
    }
    if (isParking) {
      for (const x of [-1.12, 1.65]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.45, 10), red);
        cone.position.set(x, 0.3, 0.9);
        scene.add(cone);
      }
    } else {
      add([0.07, 1.7, 0.07], -1.15, 0.85, -0.1, dark);
      add([0.58, 0.32, 0.06], -0.88, 1.52, -0.1, red);
    }
  }
  return scene;
}

// 13x13 perimeter mapping, including all four corner tiles (48 total).
export const BOARD_DIMENSION = 13;
export const TILE_GRID_COORDS = [
  ...Array.from({ length: BOARD_DIMENSION }, (_, i) => [BOARD_DIMENSION - 1, BOARD_DIMENSION - 1 - i]),
  ...Array.from({ length: BOARD_DIMENSION - 1 }, (_, i) => [BOARD_DIMENSION - 2 - i, 0]),
  ...Array.from({ length: BOARD_DIMENSION - 1 }, (_, i) => [0, i + 1]),
  ...Array.from({ length: BOARD_DIMENSION - 2 }, (_, i) => [i + 1, BOARD_DIMENSION - 1]),
];

export const TILE_SIZE = 1.98;
export const CORNER_TILE_SIZE = 2.95;
export const TILE_GAP = 0;
export const BOARD_STEP = TILE_SIZE + TILE_GAP;
export const TILE_HEIGHT = 0.28;

export function getTileCenterXZ(tileIndex) {
  const [row, col] = TILE_GRID_COORDS[tileIndex];
  const outerShift = (CORNER_TILE_SIZE - TILE_SIZE) / 2;
  const center = (BOARD_DIMENSION - 1) / 2;
  return {
    x: (col - center) * BOARD_STEP + (col === 0 || col === BOARD_DIMENSION - 1 ? Math.sign(col - center) * outerShift : 0),
    z: (row - center) * BOARD_STEP + (row === 0 || row === BOARD_DIMENSION - 1 ? Math.sign(row - center) * outerShift : 0),
    row,
    col,
  };
}

export function getTileWorldPosition(tileIndex, occupantIndex = 0, occupantCount = 1) {
  const { x, z, row, col } = getTileCenterXZ(tileIndex);

  let ox = 0;
  let oz = 0;
  if (occupantCount === 2) {
    ox = occupantIndex === 0 ? -0.36 : 0.36;
  } else if (occupantCount >= 3) {
    const angle = (occupantIndex / occupantCount) * Math.PI * 2 - Math.PI / 2;
    ox = Math.cos(angle) * 0.4;
    oz = Math.sin(angle) * 0.4;
  }

  // Keep pawns toward the near edge when a penalty building occupies the corner.
  if (BOARD_TILES[tileIndex]?.type === "trap") {
    const rotation = row === BOARD_DIMENSION - 1 ? 0 : col === 0 ? -Math.PI / 2 : row === 0 ? Math.PI : Math.PI / 2;
    const offset = new THREE.Vector3(0, 0, 0.9).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
    ox = offset.x + ox * 0.55;
    oz = offset.z + oz * 0.55;
  }

  return new THREE.Vector3(x + ox, TILE_HEIGHT + 0.02, z + oz);
}

// ---------- Dice Textures & Builder ----------

const PIP_LAYOUTS = {
  1: [[0.5, 0.5]],
  2: [[0.28, 0.28], [0.72, 0.72]],
  3: [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]],
  6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
};

function createDiceFaceTexture(value) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#F7F1E3";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#1B1E2E";
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  ctx.fillStyle = value === 1 ? "#E63946" : value === 6 ? "#FF8A3D" : "#1B1E2E";
  for (const [px, py] of PIP_LAYOUTS[value]) {
    ctx.beginPath();
    ctx.arc(px * size, py * size, value === 1 ? 30 : 22, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDiceObject() {
  const faceValues = [3, 4, 1, 6, 2, 5];
  const materials = faceValues.map(
    (v) =>
      new THREE.MeshStandardMaterial({
        map: createDiceFaceTexture(v),
        roughness: 0.35,
        metalness: 0.05,
      })
  );

  const geo = new RoundedBoxGeometry(1.18, 1.18, 1.18, 3, 0.16);
  const mesh = new THREE.Mesh(geo, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.position.set(0, TILE_HEIGHT + 0.6, 2.3);
  return mesh;
}

export function getDiceTargetRotation(value) {
  switch (value) {
    case 1: return { x: 0, z: 0 };
    case 6: return { x: Math.PI, z: 0 };
    case 2: return { x: -Math.PI / 2, z: 0 };
    case 5: return { x: Math.PI / 2, z: 0 };
    case 3: return { x: 0, z: Math.PI / 2 };
    case 4: return { x: 0, z: -Math.PI / 2 };
    default: return { x: 0, z: 0 };
  }
}

// ---------- Pawn Builder ----------

export function createPawnObject(colorHex) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.08 });
  const baseMat = new THREE.MeshStandardMaterial({ color: "#F7F1E3", roughness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1B1E2E", roughness: 0.5 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.12, 20), baseMat);
  base.position.y = 0.06;
  base.castShadow = true;
  group.add(base);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, 0.54, 20), bodyMat);
  body.position.y = 0.39;
  body.castShadow = true;
  group.add(body);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.038, 10, 20), darkMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.64;
  group.add(collar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), bodyMat);
  head.position.y = 0.85;
  head.castShadow = true;
  group.add(head);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.08, 16), darkMat);
  cap.position.y = 1.03;
  cap.castShadow = true;
  group.add(cap);

  return group;
}

// ---------- Procedural 3D Miniature Asset for EVERY Tile ----------

export function createTileMiniature(assetKind) {
  const g = new THREE.Group();

  const matDark = new THREE.MeshStandardMaterial({ color: "#1B1E2E", roughness: 0.6 });
  const matCream = new THREE.MeshStandardMaterial({ color: "#F7F1E3", roughness: 0.5 });
  const matRed = new THREE.MeshStandardMaterial({ color: "#E63946", roughness: 0.45 });
  const matGold = new THREE.MeshStandardMaterial({ color: "#F4C95D", roughness: 0.35, metalness: 0.2 });
  const matTosca = new THREE.MeshStandardMaterial({ color: "#2EC4B6", roughness: 0.45 });
  const matOrange = new THREE.MeshStandardMaterial({ color: "#FF8A3D", roughness: 0.45 });
  const matWater = new THREE.MeshStandardMaterial({ color: "#38BDF8", roughness: 0.25 });
  const matStone = new THREE.MeshStandardMaterial({ color: "#64748B", roughness: 0.85, flatShading: true });
  const matGreen = new THREE.MeshStandardMaterial({ color: "#3F9E68", roughness: 0.8, flatShading: true });
  const matWood = new THREE.MeshStandardMaterial({ color: "#7C5238", roughness: 0.85 });

  switch (assetKind) {
    case "start": {
      const coin1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 14), matGold);
      coin1.position.set(0.22, 0.04, 0.15);
      const coin2 = coin1.clone();
      coin2.position.set(0.22, 0.12, 0.15);
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 4), matRed);
      arrow.rotation.z = Math.PI / 2;
      arrow.position.set(-0.12, 0.16, -0.1);
      g.add(coin1, coin2, arrow);
      break;
    }
    case "bridge": {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.24), matStone);
      deck.position.y = 0.12;
      const tower1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.22), matCream);
      tower1.position.set(-0.24, 0.28, 0);
      const tower2 = tower1.clone();
      tower2.position.set(0.24, 0.28, 0);
      const water = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.03, 0.46), matWater);
      water.position.y = 0.015;
      g.add(water, deck, tower1, tower2);
      break;
    }
    case "volcano": {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.54, 7), matStone);
      cone.position.y = 0.27;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 7), matOrange);
      rim.position.y = 0.52;
      g.add(cone, rim);
      break;
    }
    case "savanna": {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 10), matGold);
      base.position.y = 0.02;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.36, 6), matWood);
      trunk.position.y = 0.2;
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.08, 0.12, 8), matGreen);
      canopy.position.y = 0.4;
      g.add(base, trunk, canopy);
      break;
    }
    case "waterfall": {
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.36), matStone);
      cliff.position.set(0, 0.24, -0.1);
      const fall = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.46, 0.08), matWater);
      fall.position.set(0, 0.23, 0.1);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 12), matWater);
      pool.position.set(0, 0.02, 0.18);
      g.add(cliff, fall, pool);
      break;
    }
    case "beach": {
      const sand = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.42), matGold);
      sand.position.set(0, 0.025, -0.12);
      const sea = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 0.35), matWater);
      sea.position.set(0, 0.02, 0.22);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 6), matWood);
      trunk.position.set(-0.2, 0.22, -0.15);
      trunk.rotation.z = -0.18;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 6), matGreen);
      leaves.position.set(-0.14, 0.44, -0.15);
      g.add(sand, sea, trunk, leaves);
      break;
    }
    case "lake": {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.08, 12), matGreen);
      rim.position.y = 0.04;
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 12), matWater);
      water.position.y = 0.045;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.32), matWood);
      pier.position.set(0, 0.1, 0.22);
      g.add(rim, water, pier);
      break;
    }
    case "temple": {
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.68), matStone);
      s1.position.y = 0.07;
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.48), matStone);
      s2.position.y = 0.22;
      const s3 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.28), matStone);
      s3.position.y = 0.39;
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 4), matStone);
      top.rotation.y = Math.PI / 4;
      top.position.y = 0.58;
      g.add(s1, s2, s3, top);
      break;
    }
    case "ferris": {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 18), matGold);
      ring.position.y = 0.38;
      const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), matCream);
      leg1.position.set(-0.14, 0.21, 0);
      leg1.rotation.z = -0.3;
      const leg2 = leg1.clone();
      leg2.position.set(0.14, 0.21, 0);
      leg2.rotation.z = 0.3;
      g.add(ring, leg1, leg2);
      break;
    }
    case "colorful": {
      const colors = [matRed, matGold, matTosca];
      [-0.24, 0, 0.24].forEach((hx, i) => {
        const house = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22 + (i % 2) * 0.08, 0.22), colors[i]);
        house.position.set(hx, 0.11 + (i % 2) * 0.04, 0);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 4), matDark);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(hx, 0.28 + (i % 2) * 0.08, 0);
        g.add(house, roof);
      });
      break;
    }
    case "train": {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.28), matTosca);
      body.position.y = 0.15;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.28), matDark);
      cab.position.set(-0.2, 0.34, 0);
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), matRed);
      chimney.position.set(0.2, 0.32, 0);
      g.add(body, cab, chimney);
      break;
    }
    case "plane": {
      const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.5, 4, 8), matCream);
      fuselage.rotation.z = Math.PI / 2;
      fuselage.position.y = 0.24;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.72), matOrange);
      wing.position.y = 0.24;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.04), matRed);
      tail.position.set(-0.26, 0.34, 0);
      g.add(fuselage, wing, tail);
      break;
    }
    case "ship": {
      const sea = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.44), matWater);
      sea.position.y = 0.02;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.26), matRed);
      hull.position.y = 0.12;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.2), matCream);
      cabin.position.y = 0.28;
      g.add(sea, hull, cabin);
      break;
    }
    case "jail": {
      const booth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.36), matStone);
      booth.position.set(-0.2, 0.21, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), matRed);
      bar.position.set(0.16, 0.24, 0.15);
      bar.rotation.z = 0.25;
      g.add(booth, bar);
      break;
    }
    case "gotojail": {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 10), matOrange);
      cone.position.y = 0.22;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.1, 10), matCream);
      stripe.position.y = 0.22;
      g.add(cone, stripe);
      break;
    }
    case "parking": {
      const car = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.28), matTosca);
      car.position.set(0, 0.1, 0.1);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.24), matCream);
      roof.position.set(0, 0.24, 0.1);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), matDark);
      pole.position.set(-0.3, 0.22, -0.2);
      g.add(car, roof, pole);
      break;
    }
    case "chance": {
      const box = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.36, 0.36, 2, 0.05), matGold);
      box.position.y = 0.22;
      box.rotation.y = Math.PI / 5;
      g.add(box);
      break;
    }
    case "chest": {
      const chest = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.3, 0.32, 2, 0.05), matTosca);
      chest.position.y = 0.15;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.34), matGold);
      band.position.y = 0.22;
      g.add(chest, band);
      break;
    }
    case "tax": {
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), matGold);
      c1.position.set(-0.12, 0.04, 0);
      const c2 = c1.clone();
      c2.position.set(-0.12, 0.13, 0);
      const c3 = c1.clone();
      c3.position.set(0.18, 0.04, 0.1);
      g.add(c1, c2, c3);
      break;
    }
    default:
      break;
  }

  g.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return g;
}

// ---------- Ownership Flag & Upgrade Buildings (Homestay/Villa/Resor) ----------

export function createOwnershipMarker(colorHex, level = 0) {
  const group = new THREE.Group();

  // Owner Flag Pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.65, 8),
    new THREE.MeshStandardMaterial({ color: "#1B1E2E" })
  );
  pole.position.set(-0.62, 0.32, 0.55);
  pole.castShadow = true;
  group.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.18, 0.04),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4 })
  );
  flag.position.set(-0.48, 0.54, 0.55);
  flag.castShadow = true;
  group.add(flag);

  // Level 1..2: Homestay/Villa houses, Level 3: Tall Resor Hotel
  if (level >= 1 && level <= 2) {
    for (let i = 0; i < level; i++) {
      const house = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, 0.24),
        new THREE.MeshStandardMaterial({ color: "#2EC4B6", roughness: 0.4 })
      );
      house.position.set(-0.2 + i * 0.3, 0.11, 0.62);
      house.castShadow = true;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.12, 4),
        new THREE.MeshStandardMaterial({ color: "#1B1E2E" })
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.set(-0.2 + i * 0.3, 0.28, 0.62);
      group.add(house, roof);
    }
  } else if (level >= 3) {
    const hotel = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.48, 0.3),
      new THREE.MeshStandardMaterial({ color: "#E63946", roughness: 0.35 })
    );
    hotel.position.set(0.05, 0.24, 0.62);
    hotel.castShadow = true;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.08, 0.34),
      new THREE.MeshStandardMaterial({ color: "#F4C95D" })
    );
    roof.position.set(0.05, 0.5, 0.62);
    group.add(hotel, roof);
  }

  return group;
}

// ---------- Crisp Monopoly Tile Texture ----------

function createTileTexture(tile) {
  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const bg =
    tile.type === "start" ? "#F4C95D" :
    tile.type === "gotojail" ? "#E63946" :
    tile.type === "jail" ? "#CBD5E1" :
    tile.type === "parking" ? "#2EC4B6" :
    tile.type === "chance" ? "#FDE68A" :
    tile.type === "chest" ? "#99F6E4" :
    tile.type === "misfortune" ? "#F5A5A0" :
    "#F7F1E3";

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const photo = destinationPhotos[tile.name];
  const draw = (image = null) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = tile.group ? GROUP_COLORS[tile.group] : "#273b39";
    ctx.fillRect(12, 12, 488, 48);
    ctx.strokeStyle = "#26312f";
    ctx.lineWidth = 9;
    ctx.strokeRect(8, 8, 496, 496);

    if (tile.type === "property" || tile.type === "transport") {
      // Never draw the generic icon behind a destination photograph.
      ctx.fillStyle = "#d3ded6";
      ctx.fillRect(36, 76, 440, 238);
      if (image) {
        const scale = Math.max(440 / image.width, 238 / image.height);
        ctx.save();
        ctx.beginPath();
        ctx.rect(36, 76, 440, 238);
        ctx.clip();
        ctx.drawImage(image, 256 - image.width * scale / 2, 195 - image.height * scale / 2, image.width * scale, image.height * scale);
        ctx.restore();
      } else if (!photo) {
        ctx.fillStyle = "#344e47";
        ctx.font = "bold 27px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("FOTO BELUM TERSEDIA", 256, 195, 410);
      }
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 7;
      ctx.strokeRect(36, 76, 440, 238);
    } else {
      ctx.save();
      ctx.translate(64, -5);
      ctx.scale(1.5, 1.5);
      drawTileIllustration(ctx, tile.assetKind);
      ctx.restore();
    }

    tex.needsUpdate = true;
  };
  draw();
  if (photo) {
    const image = new Image();
    image.onload = () => draw(image);
    image.src = `${import.meta.env.BASE_URL}images/destinasi/${photo.file}`;
  }
  return tex;
}

function createPlazaTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#DDE7D2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Printed center banner and card illustrations keep the whole board surface flat.
  ctx.save();
  ctx.translate(512, 512);
  ctx.rotate(-Math.PI / 10);
  ctx.fillStyle = "#E63946";
  ctx.fillRect(-410, -86, 820, 172);
  ctx.strokeStyle = "#1B1E2E";
  ctx.lineWidth = 18;
  ctx.strokeRect(-410, -86, 820, 172);
  ctx.restore();

  const drawCard = (x, y, label, color, accent) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.08);
    ctx.fillStyle = color;
    ctx.fillRect(-145, -86, 290, 172);
    ctx.strokeStyle = "#1B1E2E";
    ctx.lineWidth = 14;
    ctx.strokeRect(-145, -86, 290, 172);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-88, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawCard(230, 220, "MUSIBAH", "#E97F79", "#F4C95D");
  drawCard(790, 805, "KESEMPATAN", "#F4C95D", "#E63946");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function drawTileIllustration(ctx, kind) {
  ctx.save();
  ctx.translate(128, 154);
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#1B1E2E";
  ctx.fillStyle = "#2EC4B6";

  const line = (x1, y1, x2, y2, color = "#1B1E2E", width = 7) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const circle = (x, y, radius, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1B1E2E";
    ctx.lineWidth = 5;
    ctx.stroke();
  };

  switch (kind) {
    case "bridge":
      ctx.fillStyle = "#38BDF8";
      ctx.fillRect(-88, 23, 176, 25);
      ctx.fillStyle = "#64748B";
      ctx.fillRect(-78, -3, 156, 14);
      ctx.fillStyle = "#F7F1E3";
      ctx.fillRect(-55, -54, 12, 56);
      ctx.fillRect(43, -54, 12, 56);
      line(-68, -48, -49, -4);
      line(68, -48, 49, -4);
      break;
    case "volcano":
      ctx.fillStyle = "#64748B";
      ctx.beginPath(); ctx.moveTo(-84, 48); ctx.lineTo(-23, -42); ctx.lineTo(5, -7); ctx.lineTo(35, -54); ctx.lineTo(88, 48); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#E63946";
      ctx.beginPath(); ctx.ellipse(35, -48, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
      line(35, -59, 25, -72, "#64748B", 5); line(42, -59, 50, -72, "#64748B", 5);
      break;
    case "waterfall":
      ctx.fillStyle = "#64748B";
      ctx.beginPath(); ctx.moveTo(-88, 48); ctx.lineTo(-70, -42); ctx.lineTo(56, -42); ctx.lineTo(88, 48); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#38BDF8"; ctx.fillRect(-24, -34, 48, 70);
      ctx.beginPath(); ctx.ellipse(0, 43, 73, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      line(-10, -25, -10, 26, "#F7F1E3", 4); line(10, -25, 10, 26, "#F7F1E3", 4);
      break;
    case "beach":
      circle(57, -42, 19, "#F4C95D");
      ctx.fillStyle = "#38BDF8"; ctx.beginPath(); ctx.moveTo(-88, 22); ctx.quadraticCurveTo(-42, 4, 0, 22); ctx.quadraticCurveTo(44, 40, 88, 20); ctx.lineTo(88, 50); ctx.lineTo(-88, 50); ctx.closePath(); ctx.fill();
      line(-48, 28, -37, -30, "#7C5238", 8);
      line(-38, -30, -64, -48, "#3F9E68", 8); line(-38, -30, -26, -57, "#3F9E68", 8); line(-38, -30, -9, -44, "#3F9E68", 8);
      break;
    case "lake":
      ctx.fillStyle = "#3F9E68"; ctx.beginPath(); ctx.ellipse(0, 11, 86, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#38BDF8"; ctx.beginPath(); ctx.ellipse(0, 11, 65, 27, 0, 0, Math.PI * 2); ctx.fill();
      line(-35, 5, -5, 5, "#F7F1E3", 4); line(10, 18, 40, 18, "#F7F1E3", 4);
      break;
    case "temple":
      ctx.fillStyle = "#64748B";
      for (let i = 0; i < 3; i++) {
        const width = 150 - i * 42; const y = 44 - i * 30;
        ctx.beginPath(); ctx.moveTo(-width / 2, y); ctx.lineTo(0, y - 27); ctx.lineTo(width / 2, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillRect(-width / 2 + 10, y, width - 20, 12);
      }
      break;
    case "savanna":
      ctx.fillStyle = "#F4C95D"; ctx.beginPath(); ctx.ellipse(0, 46, 86, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#7C5238"; ctx.fillRect(-8, -24, 16, 66); ctx.strokeRect(-8, -24, 16, 66);
      circle(0, -34, 43, "#3F9E68"); circle(-34, -22, 27, "#5CC07E"); circle(32, -20, 28, "#5CC07E");
      break;
    case "ferris":
      ctx.beginPath(); ctx.arc(0, -12, 52, 0, Math.PI * 2); ctx.stroke();
      line(-38, 27, -17, 57); line(38, 27, 17, 57); line(-17, 57, 17, 57);
      for (const [x, y] of [[0, -64], [50, -12], [0, 40], [-50, -12]]) circle(x, y, 9, "#F4C95D");
      break;
    case "colorful":
      for (const [x, color, height] of [[-57, "#E63946", 46], [0, "#F4C95D", 61], [57, "#2EC4B6", 40]]) {
        ctx.fillStyle = color; ctx.fillRect(x - 23, 43 - height, 46, height); ctx.strokeRect(x - 23, 43 - height, 46, height);
        ctx.beginPath(); ctx.moveTo(x - 31, 43 - height); ctx.lineTo(x, 17 - height); ctx.lineTo(x + 31, 43 - height); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#F7F1E3"; ctx.fillRect(x - 6, 21, 12, 16);
      }
      break;
    case "train":
      ctx.fillStyle = "#2EC4B6"; ctx.fillRect(-75, -25, 130, 57); ctx.strokeRect(-75, -25, 130, 57);
      ctx.fillStyle = "#1B1E2E"; ctx.fillRect(34, -50, 43, 82); ctx.strokeRect(34, -50, 43, 82);
      ctx.fillStyle = "#F7F1E3"; ctx.fillRect(-58, -13, 24, 19); ctx.fillRect(-18, -13, 24, 19);
      circle(-46, 39, 13, "#1B1E2E"); circle(42, 39, 13, "#1B1E2E");
      break;
    case "plane":
      ctx.fillStyle = "#F7F1E3"; ctx.beginPath(); ctx.moveTo(-87, -8); ctx.lineTo(54, -8); ctx.lineTo(84, 0); ctx.lineTo(54, 9); ctx.lineTo(-87, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FF8A3D"; ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(14, -53); ctx.lineTo(36, -53); ctx.lineTo(23, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-15, 8); ctx.lineTo(15, 48); ctx.lineTo(34, 48); ctx.lineTo(24, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      break;
    case "ship":
      ctx.fillStyle = "#38BDF8"; ctx.fillRect(-88, 29, 176, 23);
      ctx.fillStyle = "#E63946"; ctx.beginPath(); ctx.moveTo(-73, -4); ctx.lineTo(72, -4); ctx.lineTo(47, 33); ctx.lineTo(-45, 33); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#F7F1E3"; ctx.fillRect(-23, -39, 55, 35); ctx.strokeRect(-23, -39, 55, 35);
      line(1, -43, 1, -69, "#1B1E2E", 5);
      break;
    case "chance":
    case "chest":
      ctx.fillStyle = kind === "chance" ? "#F4C95D" : "#2EC4B6";
      ctx.fillRect(-58, -48, 116, 94); ctx.strokeRect(-58, -48, 116, 94);
      ctx.fillStyle = "#F7F1E3"; ctx.fillRect(-40, -30, 80, 22);
      ctx.fillStyle = "#E63946"; ctx.fillRect(-40, 8, 80, 22);
      if (kind === "chest") { ctx.fillStyle = "#F4C95D"; ctx.fillRect(-12, -8, 24, 29); ctx.strokeRect(-12, -8, 24, 29); }
      else { circle(0, 20, 8, "#F4C95D"); }
      break;
    case "tax":
      for (const [x, y] of [[-39, 15], [0, -9], [39, 15]]) {
        ctx.fillStyle = "#F4C95D"; ctx.beginPath(); ctx.ellipse(x, y, 28, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        line(x - 17, y - 10, x - 17, y - 17, "#1B1E2E", 3); line(x + 17, y - 10, x + 17, y - 17, "#1B1E2E", 3);
      }
      break;
    case "soundHoreg":
      ctx.fillStyle = "#E63946"; ctx.fillRect(-66, -38, 52, 83); ctx.strokeRect(-66, -38, 52, 83);
      ctx.fillRect(14, -38, 52, 83); ctx.strokeRect(14, -38, 52, 83);
      circle(-40, -10, 10, "#1B1E2E"); circle(-40, 20, 17, "#1B1E2E");
      circle(40, -10, 10, "#1B1E2E"); circle(40, 20, 17, "#1B1E2E");
      line(-5, -22, 9, -22, "#F4C95D", 5); line(1, -34, 1, -10, "#F4C95D", 5);
      break;
    case "parkingLiar":
      ctx.fillStyle = "#F7F1E3"; ctx.fillRect(-42, -48, 84, 96); ctx.strokeRect(-42, -48, 84, 96);
      ctx.fillStyle = "#E63946"; ctx.font = "700 72px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("P", 0, 0);
      line(-74, 50, 74, 50, "#1B1E2E", 5);
      break;
    case "ormas":
      ctx.fillStyle = "#F4C95D"; ctx.beginPath(); ctx.moveTo(0, -61); ctx.lineTo(63, -37); ctx.lineTo(52, 26); ctx.lineTo(0, 59); ctx.lineTo(-52, 26); ctx.lineTo(-63, -37); ctx.closePath(); ctx.fill(); ctx.stroke();
      line(-27, 0, 27, 0); line(0, -27, 0, 27);
      break;
    default:
      circle(0, 0, 38, "#2EC4B6");
      break;
  }

  ctx.restore();
}

// ---------- Center Plaza Props ----------

function createDiagonalBanner() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#E63946";
  ctx.fillRect(0, 0, 768, 160);
  ctx.strokeStyle = "#1B1E2E";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 754, 146);

  ctx.fillStyle = "#F7F1E3";
  ctx.font = "700 72px 'Space Grotesk', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("JELAJAH JATIM", 384, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 0.14, 1.48),
    [
      new THREE.MeshStandardMaterial({ color: "#1B1E2E" }),
      new THREE.MeshStandardMaterial({ color: "#1B1E2E" }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }),
      new THREE.MeshStandardMaterial({ color: "#1B1E2E" }),
      new THREE.MeshStandardMaterial({ color: "#1B1E2E" }),
      new THREE.MeshStandardMaterial({ color: "#1B1E2E" }),
    ]
  );
  mesh.position.set(0, TILE_HEIGHT + 0.08, 0);
  mesh.rotation.y = Math.PI / 6;
  mesh.scale.setScalar(1.7);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

function createCardDeck(label, bgHex, accentHex, x, z, rotY) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = "#1B1E2E";
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 244, 148);

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(46, 80, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1B1E2E";
  ctx.font = "700 26px 'Space Grotesk', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 80, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const sideMat = new THREE.MeshStandardMaterial({ color: "#F7F1E3", roughness: 0.6 });
  const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.46, 1.5),
    [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
  );
  deck.position.set(x, TILE_HEIGHT + 0.23, z);
  deck.rotation.y = rotY;
  deck.scale.setScalar(1.65);
  deck.castShadow = true;
  deck.receiveShadow = true;
  return deck;
}

function createStylizedTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: "#6E4B32", roughness: 0.9, flatShading: true });
  const leafMat = new THREE.MeshStandardMaterial({ color: "#3F9E68", roughness: 0.75, flatShading: true });
  const leafLight = new THREE.MeshStandardMaterial({ color: "#5CC07E", roughness: 0.75, flatShading: true });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 1.8, 6), trunkMat);
  trunk.position.y = 0.9;
  trunk.castShadow = true;
  tree.add(trunk);

  const canopy1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), leafMat);
  canopy1.position.set(0, 2.25, 0);
  canopy1.castShadow = true;
  tree.add(canopy1);

  const canopy2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), leafLight);
  canopy2.position.set(0.45, 2.75, -0.2);
  canopy2.castShadow = true;
  tree.add(canopy2);

  tree.position.set(x, -0.1, z);
  tree.scale.setScalar(scale);
  return tree;
}

export function createPartnerDrone() {
  const group = new THREE.Group();
  const ivory = new THREE.MeshStandardMaterial({ color: "#f5ead0", roughness: 0.45, metalness: 0.1 });
  const accent = new THREE.MeshStandardMaterial({ color: "#d34b35", roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: "#253943", roughness: 0.45 });
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 1.25, 6, 16), ivory
  );
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;
  group.add(body);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 3.2), ivory);
  wing.position.set(0.12, 0.05, 0);
  const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 3.22), accent);
  wingStripe.position.set(0.26, 0.06, 0);
  const tailplane = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 1.35), ivory);
  tailplane.position.set(-0.82, 0.16, 0);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.08), accent);
  tail.position.set(-0.82, 0.34, 0);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 10), dark);
  cockpit.scale.set(1.35, 0.65, 0.9);
  cockpit.position.set(-0.08, 0.21, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), accent);
  nose.position.set(0.9, 0, 0);
  group.add(wing, wingStripe, tailplane, tail, cockpit, nose);

  const propeller = new THREE.Group();
  propeller.position.set(1.12, 0, 0);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.25, 0.11), dark);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), accent);
  propeller.add(blade, hub);
  group.add(propeller);
  group.userData.propeller = propeller;

  const wheelGeometry = new THREE.TorusGeometry(0.12, 0.055, 8, 12);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6), dark);
    leg.position.set(-0.15, -0.31, side * 0.31);
    leg.rotation.x = side * 0.4;
    const wheel = new THREE.Mesh(wheelGeometry, dark);
    wheel.position.set(-0.15, -0.49, side * 0.4);
    group.add(leg, wheel);
  }

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#F7F1E3";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#1B1E2E";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 118);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 1.1),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  banner.position.set(-4.3, 0, 0);
  group.add(banner);
  const sloganGeometry = new TextGeometry("JER BASUKI MAWA BEYA", { font: boardFont, size: 0.25, depth: 0.035, curveSegments: 2 });
  sloganGeometry.computeBoundingBox();
  const sloganBox = sloganGeometry.boundingBox;
  const sloganWidth = sloganBox.max.x - sloganBox.min.x;
  sloganGeometry.translate(-(sloganBox.min.x + sloganBox.max.x) / 2, -(sloganBox.min.y + sloganBox.max.y) / 2, 0);
  for (const side of [-1, 1]) {
    const slogan = new THREE.Mesh(sloganGeometry, textMaterial);
    slogan.position.set(-4.3, 0, side * 0.015);
    if (side < 0) slogan.rotation.y = Math.PI;
    if (sloganWidth > 4.4) slogan.scale.x = 4.4 / sloganWidth;
    group.add(slogan);
  }
  const rope = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.05, 0, 0), new THREE.Vector3(-1.9, 0.42, 0), new THREE.Vector3(-1.9, -0.42, 0), new THREE.Vector3(-1.05, 0, 0)]),
    new THREE.LineBasicMaterial({ color: "#e3d4b4" })
  );
  group.add(rope);

  group.position.set(6, 5.2, -5.5);
  return group;
}

// ---------- Full Wide East Java Monopoly Island ----------

function createGroundTexture(base, flecks) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  // Deterministic speckles avoid changing the island on each render.
  let seed = 7349;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1700; i++) {
    ctx.fillStyle = flecks[i % flecks.length];
    ctx.globalAlpha = 0.12 + random() * 0.18;
    const x = random() * 256, y = random() * 256;
    ctx.fillRect(x, y, 1 + random() * 3, 1 + random() * 3);
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(9, 9);
  return texture;
}

function createMountain(radius, height, seed) {
  const segments = 48, rings = 12;
  const vertices = [], colors = [], indices = [];
  const low = new THREE.Color("#506f4a"), rock = new THREE.Color("#827f6d"), ridge = new THREE.Color("#c1bbaa");
  for (let ring = 0; ring <= rings; ring++) {
    const t = ring / rings;
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2;
      const ridgeNoise = 1 + 0.15 * Math.sin(angle * 5 + seed) + 0.08 * Math.cos(angle * 9 - seed);
      const r = radius * (1 - t * 0.96) * ridgeNoise;
      const variation = (Math.sin(angle * 7 + seed) + Math.cos(angle * 11 - seed)) * 0.07 * (1 - t);
      const y = Math.max(0, height * (Math.pow(t, 0.8) + variation * Math.sin(Math.PI * t)));
      vertices.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const color = low.clone().lerp(rock, Math.min(1, Math.max(0, (t - 0.28) * 1.5))).lerp(ridge, Math.max(0, (t - 0.75) * 2.1));
      color.multiplyScalar(0.87 + 0.13 * Math.sin(angle * 3 + seed));
      colors.push(color.r, color.g, color.b);
      if (ring < rings && i < segments) {
        const a = ring * (segments + 1) + i, b = a + segments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mountain = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  mountain.castShadow = true;
  mountain.receiveShadow = true;
  return mountain;
}

function createFishingBoat() {
  const boat = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#a94a31", roughness: 0.8 });
  const trim = new THREE.MeshStandardMaterial({ color: "#f1c450", roughness: 0.65 });
  const deckMaterial = new THREE.MeshStandardMaterial({ color: "#b98a58", roughness: 0.9 });
  const cabinMaterial = new THREE.MeshStandardMaterial({ color: "#f7edce", roughness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: "#245c6a", roughness: 0.6 });
  const ropeMaterial = new THREE.LineBasicMaterial({ color: "#e7d1a3" });

  // A broad stern and a pointed bow form the silhouette of a fishing boat.
  const outline = [[-1.65, -0.53], [0.65, -0.53], [1.65, -0.2], [1.95, 0], [1.65, 0.2], [0.65, 0.53], [-1.65, 0.53]];
  const vertices = [];
  outline.forEach(([x, z]) => vertices.push(x, 0.24, z));
  outline.forEach(([x, z]) => vertices.push(x * 0.86, -0.28, z * 0.58));
  const faces = [];
  for (let i = 0; i < outline.length; i++) {
    const next = (i + 1) % outline.length;
    faces.push(i, next, outline.length + i, next, outline.length + next, outline.length + i);
  }
  for (let i = 1; i < outline.length - 1; i++) faces.push(0, i, i + 1);
  const hullGeometry = new THREE.BufferGeometry();
  hullGeometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  hullGeometry.setIndex(faces);
  hullGeometry.computeVertexNormals();
  wood.side = THREE.DoubleSide;
  const hull = new THREE.Mesh(hullGeometry, wood);
  hull.castShadow = true;
  boat.add(hull);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.92), deckMaterial);
  deck.position.set(-0.15, 0.28, 0);
  boat.add(deck);
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.09, 0.045), trim);
    stripe.position.set(-0.5, 0.13, side * 0.48);
    boat.add(stripe);
  }

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.66, 0.68), cabinMaterial);
  cabin.position.set(-0.7, 0.64, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.84), dark);
  roof.position.set(-0.7, 1.03, 0);
  boat.add(cabin, roof);
  for (const side of [-1, 1]) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.025), dark);
    window.position.set(-0.7, 0.7, side * 0.35);
    boat.add(window);
    const float = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 20), trim);
    float.position.set(-1.3, 0.34, side * 0.54);
    boat.add(float);
  }

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.7, 8), deckMaterial);
  mast.position.set(0.35, 1.18, 0);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), deckMaterial);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(0.85, 1.65, 0);
  boat.add(mast, boom);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.23), new THREE.MeshBasicMaterial({ color: "#e63d3d", side: THREE.DoubleSide }));
  flag.position.set(0.56, 1.95, 0);
  boat.add(flag);

  const lines = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.45, 0.38, 0), new THREE.Vector3(0.35, 1.95, 0),
    new THREE.Vector3(0.35, 1.95, 0), new THREE.Vector3(1.65, 0.35, 0),
    new THREE.Vector3(1.5, 1.65, 0), new THREE.Vector3(1.5, 0.42, 0.4),
  ]);
  boat.add(new THREE.LineSegments(lines, ropeMaterial));
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.42), dark);
  crate.position.set(0.8, 0.46, 0.1);
  boat.add(crate);
  const net = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshStandardMaterial({ color: "#608a79", roughness: 1, wireframe: true }));
  net.scale.set(1.2, 0.6, 0.85);
  net.position.set(0.25, 0.39, -0.26);
  boat.add(net);
  boat.scale.setScalar(1.25);
  return boat;
}

export function createBoardGroup(tiles) {
  const group = new THREE.Group();

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(48, 36),
    new THREE.MeshStandardMaterial({
      color: "#2A7FAF",
      roughness: 0.4,
      metalness: 0.08,
      flatShading: true,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.95;
  water.receiveShadow = true;
  group.add(water);

  const foamMaterial = new THREE.MeshBasicMaterial({ color: "#b7eef1", transparent: true, opacity: 0.65 });
  group.userData.waves = [];
  for (let i = 0; i < 25; i++) {
    const angle = i * Math.PI * 2 / 25;
    const radius = 30 + (i % 4) * 2.2;
    const wave = new THREE.Mesh(new THREE.TorusGeometry(0.75 + (i % 3) * 0.25, 0.045, 5, 18, Math.PI * 0.8), foamMaterial);
    wave.rotation.x = -Math.PI / 2;
    wave.rotation.z = angle;
    wave.position.set(Math.cos(angle) * radius, -0.9, Math.sin(angle) * radius);
    wave.userData.phase = i * 0.9;
    wave.userData.baseY = wave.position.y;
    group.userData.waves.push(wave);
    group.add(wave);
  }

  const boat = createFishingBoat();
  boat.position.set(31.5, -0.55, 0);
  boat.rotation.y = -Math.PI / 2;
  group.userData.boat = boat;
  group.add(boat);

  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(27, 28, 0.9, 32),
    new THREE.MeshStandardMaterial({ map: createGroundTexture("#d8bd85", ["#fff3ca", "#9d865c", "#d8c99e"]), roughness: 0.95, flatShading: true })
  );
  sand.position.y = -0.78;
  const shapeShore = (geometry) => {
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getZ(i);
      const angle = Math.atan2(z, x);
      const ripple = 1 + 0.045 * Math.sin(3 * angle) + 0.025 * Math.cos(7 * angle);
      positions.setX(i, x * ripple);
      positions.setZ(i, z * ripple);
    }
    geometry.computeVertexNormals();
  };
  shapeShore(sand.geometry);
  sand.receiveShadow = true;
  group.add(sand);

  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 25, 0.72, 32),
    new THREE.MeshStandardMaterial({ map: createGroundTexture("#699e55", ["#315f37", "#a5c974", "#7cb461"]), roughness: 0.9, flatShading: true })
  );
  grass.position.y = -0.42;
  shapeShore(grass.geometry);
  grass.receiveShadow = true;
  group.add(grass);

  const boardWidth = BOARD_STEP * (BOARD_DIMENSION - 2) + 2 * CORNER_TILE_SIZE;
  const frameMesh = new THREE.Mesh(
    new RoundedBoxGeometry(boardWidth, 0.42, boardWidth, 2, 0.14),
    new THREE.MeshStandardMaterial({ color: "#c7cdbb", roughness: 0.85 })
  );
  frameMesh.position.y = -0.13;
  frameMesh.receiveShadow = true;
  frameMesh.castShadow = true;
  group.add(frameMesh);

  const plazaSize = BOARD_STEP * (BOARD_DIMENSION - 2);
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(plazaSize, TILE_HEIGHT, plazaSize),
    new THREE.MeshStandardMaterial({ map: createPlazaTexture(), roughness: 0.85 })
  );
  plaza.position.y = TILE_HEIGHT / 2;
  plaza.receiveShadow = true;
  group.add(plaza);

  const bannerText = new THREE.Group();
  bannerText.position.set(0, TILE_HEIGHT + 0.02, 0);
  bannerText.rotation.y = Math.PI / 10;
  const title = raisedText("JELAJAH JATIM", 1.18, plazaSize * 0.7, titleMaterial);
  title.position.z = 0.44;
  bannerText.add(title);
  group.add(bannerText);

  for (const [label, x, z] of [["MUSIBAH", -6.0, -6.55], ["KESEMPATAN", 6.45, 6.25]]) {
    const cardText = raisedText(label, 0.53, 4.3);
    cardText.position.set(x, TILE_HEIGHT + 0.025, z);
    group.add(cardText);
  }

  // Low mountain scenery in the center, away from the perimeter and dice.
  const mountains = new THREE.Group();
  for (const [x, z, radius, height, seed] of [[-4,-6.8,2.8,3.0,1],[-0.8,-7.0,3.4,4.1,4],[2.8,-6.8,2.7,2.9,7]]) {
    const peak = createMountain(radius, height, seed);
    peak.position.set(x, TILE_HEIGHT, z);
    mountains.add(peak);
  }
  mountains.position.set(4.4, 0, -1.4);
  mountains.scale.setScalar(0.6);
  const lavaMaterial = new THREE.MeshStandardMaterial({ color: "#ff7a12", emissive: "#ea3305", emissiveIntensity: 1.1, roughness: 0.6 });
  const crater = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 8), lavaMaterial);
  crater.scale.y = 0.35;
  crater.position.set(-0.8, TILE_HEIGHT + 4.1, -7);
  mountains.add(crater);
  const lavaGeometry = new THREE.SphereGeometry(0.085, 8, 6);
  group.userData.lavaDrops = [];
  for (let i = 0; i < 10; i++) {
    const drop = new THREE.Mesh(lavaGeometry, lavaMaterial);
    drop.userData.phase = i / 10;
    drop.userData.angle = i * 2.4;
    group.userData.lavaDrops.push(drop);
    mountains.add(drop);
  }
  group.add(mountains);

  // 48 perimeter tiles around the centered plaza.
  tiles.forEach((tile, idx) => {
    const { x, z, row, col } = getTileCenterXZ(idx);
    const isCorner = (row === 0 || row === BOARD_DIMENSION - 1) && (col === 0 || col === BOARD_DIMENSION - 1);
    const tileSize = isCorner ? CORNER_TILE_SIZE : TILE_SIZE;
    const tileDepth = CORNER_TILE_SIZE;

    const sideMat = new THREE.MeshStandardMaterial({ color: GROUP_COLORS[tile.group] || "#3f5648", roughness: 0.7 });
    const topMat = new THREE.MeshStandardMaterial({
      map: createTileTexture(tile),
      roughness: 0.5,
    });

    const tileMesh = new THREE.Mesh(
      new THREE.BoxGeometry(tileSize, TILE_HEIGHT, tileDepth),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    tileMesh.position.set(x, TILE_HEIGHT / 2, z);
    tileMesh.userData.boardTile = idx;
    tileMesh.rotation.y = row === BOARD_DIMENSION - 1 ? 0 : col === 0 ? -Math.PI / 2 : row === 0 ? Math.PI : Math.PI / 2;
    tileMesh.receiveShadow = true;
    tileMesh.castShadow = true;
    group.add(tileMesh);

    const tileDetails = new THREE.Group();
    tileDetails.position.set(x, TILE_HEIGHT + 0.012, z);
    tileDetails.rotation.y = tileMesh.rotation.y;
    const labelScale = tileSize / TILE_SIZE;
    const depthScale = tileDepth / TILE_SIZE;
    const lines = splitTileName(tile.name);
    lines.forEach((line, index) => {
      const label = raisedText(line, (lines.length > 1 ? 0.12 : 0.14) * labelScale, tileSize - 0.25);
      label.position.z = ((lines.length > 1 ? 0.45 : 0.52) + index * 0.17) * depthScale;
      tileDetails.add(label);
    });
    const price = raisedText(tile.price > 0 ? `Rp${tile.price}rb` : (tile.region || ""), 0.09 * labelScale, tileSize - 0.3);
    price.position.z = 0.85 * depthScale;
    tileDetails.add(price);

    if (isCorner) {
      if (tile.trapKind) {
        const building = createPenaltyBuilding(tile.trapKind);
        // Local -Z points toward the inside of the board on each side.
        // The facade is +Z, so turn it 180 degrees without a diagonal angle.
        building.rotation.y = Math.PI;
        building.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(building);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        // Reserve the near edge for the label and pawn; fit every part of the
        // rotated building inside the square, including signs and barriers.
        const scale = Math.min((tileSize - 0.22) / size.x, 1.68 / size.z, 0.9);
        building.scale.setScalar(scale);
        building.position.set(-center.x * scale, 0, -0.48 - center.z * scale);
        building.userData.penaltyTile = idx;
        tileDetails.add(building);
      } else {
        const corner = createCornerOrnament(tile.assetKind);
        corner.scale.setScalar(0.8);
        corner.position.set(-0.95, 0, -0.95);
        tileDetails.add(corner);
      }
    } else {
      const miniature = createTileMiniature(tile.assetKind);
      miniature.scale.setScalar(0.3);
      miniature.position.set(-0.72, 0, -0.66 * depthScale);
      tileDetails.add(miniature);
    }
    group.add(tileDetails);

    // Raised colored edge gives the card a tangible border without covering its photo.
    const rimColor = GROUP_COLORS[tile.group] || "#526d5f";
    const rim = new THREE.Mesh(new THREE.BoxGeometry(tileSize - 0.12, 0.065, 0.085), new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.65 }));
    const offset = new THREE.Vector3(0, 0, -tileDepth / 2 + 0.07).applyAxisAngle(new THREE.Vector3(0, 1, 0), tileMesh.rotation.y);
    rim.position.set(x + offset.x, TILE_HEIGHT + 0.032, z + offset.z);
    rim.rotation.y = tileMesh.rotation.y;
    group.add(rim);

    // Raised side edges make each destination's photo tile read as a plaque.
    const edgeGeometry = new THREE.BoxGeometry(0.055, 0.045, tileDepth - 0.2);
    const edgeMaterial = new THREE.MeshStandardMaterial({ color: "#eee4c7", roughness: 0.72 });
    for (const side of [-1, 1]) {
      const edge = new THREE.Mesh(edgeGeometry, edgeMaterial);
      const edgeOffset = new THREE.Vector3(side * (tileSize / 2 - 0.055), 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), tileMesh.rotation.y);
      edge.position.set(x + edgeOffset.x, TILE_HEIGHT + 0.025, z + edgeOffset.z);
      edge.rotation.y = tileMesh.rotation.y;
      group.add(edge);
    }

  });

  // Festive fence outside the board, leaving each playing square unobstructed.
  const fence = new THREE.Group();
  const edge = boardWidth / 2 + 0.45;
  const railMaterial = new THREE.MeshStandardMaterial({ color: "#f4ead4" });
  const postGeometry = new THREE.BoxGeometry(0.12, 0.8, 0.12);
  const baubleGeometry = new THREE.SphereGeometry(0.11, 8, 6);
  const baubleMaterials = ["#d83b40", "#f4c95d", "#2ec4b6"].map(color => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25 }));
  for (let side = 0; side < 4; side++) {
    const vertical = side >= 2;
    const fixed = side % 2 ? edge : -edge;
    for (let i = 0; i <= 16; i++) {
      const along = -edge + (2 * edge * i) / 16;
      const post = new THREE.Mesh(postGeometry, railMaterial);
      post.position.set(vertical ? fixed : along, 0.37, vertical ? along : fixed);
      fence.add(post);
      const bauble = new THREE.Mesh(baubleGeometry, baubleMaterials[(i + side) % 3]);
      bauble.position.set(post.position.x, 0.83, post.position.z);
      fence.add(bauble);
    }
    for (const y of [0.2, 0.55]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(vertical ? 0.1 : 2 * edge, 0.08, vertical ? 2 * edge : 0.1), railMaterial);
      rail.position.set(vertical ? fixed : 0, y, vertical ? 0 : fixed);
      fence.add(rail);
    }
  }
  group.add(fence);

  const treeCoords = [
    [-19, -11, 1.05], [-20, 0, 0.95], [-19, 11, 1.0],
    [19, -11, 1.0], [20, 0, 1.08], [19, 11, 0.95],
    [-10, -19, 1.0], [0, -20, 1.08], [10, -19, 0.95],
    [-10, 19, 0.96], [0, 20, 1.05], [10, 19, 1.0],
  ];
  for (const [tx, tz, ts] of treeCoords) {
    group.add(createStylizedTree(tx, tz, ts));
  }

  const rockMaterial = new THREE.MeshStandardMaterial({ color: "#889287", roughness: 1, flatShading: true });
  const rockGeometry = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 28; i++) {
    const angle = i * Math.PI * 2 / 28 + 0.12;
    const distance = 21.2 + (i % 3) * 1.15;
    const rock = new THREE.Mesh(rockGeometry, rockMaterial);
    rock.position.set(Math.cos(angle) * distance, 0.02, Math.sin(angle) * distance);
    rock.scale.set(0.35 + (i % 4) * 0.13, 0.22 + (i % 3) * 0.12, 0.3 + (i % 5) * 0.08);
    rock.rotation.y = angle;
    group.add(rock);
  }

  return group;
}
