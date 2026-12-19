import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GROUP_COLORS } from "../data/mockGameState";

// 7x7 perimeter mapping (24 tiles, row & col from 0..6)
export const TILE_GRID_COORDS = [
  [6, 6], [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [5, 0], [4, 0], [3, 0], [2, 0], [1, 0], [0, 0],
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
];

export const TILE_SIZE = 1.98;
export const TILE_GAP = 0.12;
export const BOARD_STEP = TILE_SIZE + TILE_GAP;
export const TILE_HEIGHT = 0.28;

export function getTileCenterXZ(tileIndex) {
  const [row, col] = TILE_GRID_COORDS[tileIndex];
  return {
    x: (col - 3) * BOARD_STEP,
    z: (row - 3) * BOARD_STEP,
    row,
    col,
  };
}

export function getTileWorldPosition(tileIndex, occupantIndex = 0, occupantCount = 1) {
  const { x, z } = getTileCenterXZ(tileIndex);

  let ox = 0;
  let oz = 0;
  if (occupantCount === 2) {
    ox = occupantIndex === 0 ? -0.36 : 0.36;
  } else if (occupantCount >= 3) {
    const angle = (occupantIndex / occupantCount) * Math.PI * 2 - Math.PI / 2;
    ox = Math.cos(angle) * 0.4;
    oz = Math.sin(angle) * 0.4;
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
  const w = 256;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const isSpecial = ["start", "jail", "parking", "gotojail", "chance", "chest", "tax"].includes(tile.type);
  const bg =
    tile.type === "start" ? "#F4C95D" :
    tile.type === "gotojail" ? "#E63946" :
    tile.type === "jail" ? "#CBD5E1" :
    tile.type === "parking" ? "#2EC4B6" :
    tile.type === "chance" ? "#FDE68A" :
    tile.type === "chest" ? "#99F6E4" :
    "#F7F1E3";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Monopoly Group Color Band on top
  if (tile.group && GROUP_COLORS[tile.group]) {
    ctx.fillStyle = GROUP_COLORS[tile.group];
    ctx.fillRect(0, 0, w, 46);
    ctx.strokeStyle = "#1B1E2E";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 46);
    ctx.lineTo(w, 46);
    ctx.stroke();
  }

  // Outer comic border
  ctx.strokeStyle = "#1B1E2E";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  // Title text
  ctx.fillStyle = tile.type === "gotojail" ? "#FFF7F0" : "#1B1E2E";
  ctx.font = "700 28px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const words = tile.name.split(" ");
  const baseY = isSpecial ? 76 : 80;
  if (words.length >= 2) {
    ctx.fillText(words[0], w / 2, baseY);
    ctx.fillText(words.slice(1).join(" "), w / 2, baseY + 32);
  } else {
    ctx.fillText(tile.name, w / 2, baseY + 14);
  }

  // Price or region label at bottom
  ctx.font = "700 22px 'Space Grotesk', system-ui, sans-serif";
  ctx.fillStyle = tile.type === "gotojail" ? "#FFE5E7" : "#475569";
  if (tile.price > 0) {
    ctx.fillText(`Rp${tile.price}rb`, w / 2, h - 32);
  } else if (tile.region) {
    ctx.fillText(tile.region, w / 2, h - 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.7, 6, 12),
    new THREE.MeshStandardMaterial({ color: "#FF8A3D", roughness: 0.4, flatShading: true })
  );
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;
  group.add(body);

  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.35, 0.08),
    new THREE.MeshStandardMaterial({ color: "#1B1E2E" })
  );
  tail.position.set(-0.58, 0.14, 0);
  group.add(tail);

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#F7F1E3";
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "#1B1E2E";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = "#1B1E2E";
  ctx.font = "700 32px 'Space Grotesk', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("WISATA JAWA TIMUR", 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.85),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  banner.position.set(-2.65, 0, 0);
  group.add(banner);

  group.position.set(6, 5.2, -5.5);
  return group;
}

// ---------- Full Wide East Java Monopoly Island ----------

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

  const sand = new THREE.Mesh(
    new THREE.CylinderGeometry(15.2, 16.4, 0.9, 18),
    new THREE.MeshStandardMaterial({ color: "#E8CFA0", roughness: 0.95, flatShading: true })
  );
  sand.position.y = -0.78;
  sand.receiveShadow = true;
  group.add(sand);

  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(12.8, 14.2, 0.72, 18),
    new THREE.MeshStandardMaterial({ color: "#68B058", roughness: 0.9, flatShading: true })
  );
  grass.position.y = -0.42;
  grass.receiveShadow = true;
  group.add(grass);

  const boardWidth = BOARD_STEP * 7 + 0.55;
  const frameMesh = new THREE.Mesh(
    new RoundedBoxGeometry(boardWidth, 0.42, boardWidth, 2, 0.14),
    new THREE.MeshStandardMaterial({ color: "#1B1E2E", roughness: 0.85 })
  );
  frameMesh.position.y = -0.02;
  frameMesh.receiveShadow = true;
  frameMesh.castShadow = true;
  group.add(frameMesh);

  const plazaSize = BOARD_STEP * 5 - 0.1;
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(plazaSize, TILE_HEIGHT, plazaSize),
    new THREE.MeshStandardMaterial({ color: "#DDE7D2", roughness: 0.85 })
  );
  plaza.position.y = TILE_HEIGHT / 2;
  plaza.receiveShadow = true;
  group.add(plaza);

  // 24 perimeter tiles + individual 3D miniature asset on each tile!
  tiles.forEach((tile, idx) => {
    const { x, z } = getTileCenterXZ(idx);

    const sideMat = new THREE.MeshStandardMaterial({ color: "#1B1E2E", roughness: 0.7 });
    const topMat = new THREE.MeshStandardMaterial({
      map: createTileTexture(tile),
      roughness: 0.5,
    });

    const tileMesh = new THREE.Mesh(
      new THREE.BoxGeometry(TILE_SIZE, TILE_HEIGHT, TILE_SIZE),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    tileMesh.position.set(x, TILE_HEIGHT / 2, z);
    tileMesh.receiveShadow = true;
    tileMesh.castShadow = true;
    group.add(tileMesh);

    // Build & place unique 3D miniature asset on top of this tile
    const mini = createTileMiniature(tile.assetKind);
    mini.position.set(x + 0.42, TILE_HEIGHT, z - 0.36);
    mini.scale.setScalar(0.85);
    group.add(mini);
  });

  // Plaza centerpiece props
  group.add(createDiagonalBanner());
  group.add(createCardDeck("DANA UMUM", "#2EC4B6", "#F4C95D", -2.7, -2.2, -0.22));
  group.add(createCardDeck("KESEMPATAN", "#F4C95D", "#E63946", 2.7, 2.0, 0.24));

  const treeCoords = [
    [-10.2, -6.8, 1.1],
    [-10.8, 2.2, 0.95],
    [-9.2, 8.6, 1.05],
    [10.2, -5.8, 1.0],
    [10.8, 3.0, 1.15],
    [9.4, 8.4, 0.92],
    [-2.5, -10.4, 1.0],
    [3.8, -10.0, 1.08],
  ];
  for (const [tx, tz, ts] of treeCoords) {
    group.add(createStylizedTree(tx, tz, ts));
  }

  return group;
}
