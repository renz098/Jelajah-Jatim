import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { BOARD_TILES } from "../../data/mockGameState";
import {
  TILE_HEIGHT,
  createBoardGroup,
  createDiceObject,
  createOwnershipMarker,
  createPartnerDrone,
  createPawnObject,
  getDiceTargetRotation,
  getTileCenterXZ,
  getTileWorldPosition,
} from "../../scene/buildBoardObjects";

export function GameStage({
  mode = "game",
  players,
  tileOwners = {},
  pendingMove,
  onAnimationDone,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({
    mode,
    scene: null,
    pawns: new Map(),
    ownerMarkers: new Map(),
    dice: null,
    drone: null,
    diceAnim: null,
    pawnAnim: null,
    players,
    onAnimationDone,
  });

  useEffect(() => {
    stateRef.current.mode = mode;
  }, [mode]);

  useEffect(() => {
    stateRef.current.onAnimationDone = onAnimationDone;
  }, [onAnimationDone]);

  useEffect(() => {
    stateRef.current.players = players;
  }, [players]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#63B4D9");
    scene.fog = new THREE.Fog("#8CCBE8", 28, 62);
    stateRef.current.scene = scene;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.set(0, 17.5, 19.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.minPolarAngle = Math.PI / 8;
    controls.minDistance = 12;
    controls.maxDistance = 34;
    controls.enablePan = false;
    controls.target.set(0, 0.2, 0.4);

    // Bright daylight lighting for crisp low-poly clarity
    const hemi = new THREE.HemisphereLight("#E8F7FF", "#5F9E50", 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight("#FFF8E7", 1.75);
    sun.position.set(14, 24, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 60;
    const d = 16;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    scene.add(sun);

    // Board, props, flying partner drone, dice, and pawns
    const boardGroup = createBoardGroup(BOARD_TILES);
    scene.add(boardGroup);

    const drone = createPartnerDrone();
    scene.add(drone);
    stateRef.current.drone = drone;

    const dice = createDiceObject();
    scene.add(dice);
    stateRef.current.dice = dice;

    const pawnMap = new Map();
    stateRef.current.players.forEach((p, idx) => {
      const pawn = createPawnObject(p.color);
      const pos = getTileWorldPosition(p.position, idx, stateRef.current.players.length);
      pawn.position.copy(pos);
      scene.add(pawn);
      pawnMap.set(p.id, pawn);
    });
    stateRef.current.pawns = pawnMap;

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = null;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const elapsed = clock.getElapsedTime();

      // Gentle camera auto-rotate on landing screen
      if (stateRef.current.mode === "landing") {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.65;
        controls.target.set(-2.2, 0.2, 0);
      } else {
        controls.autoRotate = false;
        controls.target.set(0, 0.2, 0.4);
      }

      // Flying partner drone circling the island
      if (stateRef.current.drone) {
        const angle = elapsed * 0.28;
        const rx = 11.2;
        const rz = 9.4;
        const dx = Math.cos(angle) * rx;
        const dz = Math.sin(angle) * rz;
        stateRef.current.drone.position.set(dx, 5.4 + Math.sin(elapsed * 1.4) * 0.35, dz);
        stateRef.current.drone.rotation.y = -angle - Math.PI / 2;
      }

      // Dice roll animation
      const dAnim = stateRef.current.diceAnim;
      if (dAnim && stateRef.current.dice) {
        const t = Math.min(1, (now - dAnim.startTime) / dAnim.duration);
        const eased = 1 - Math.pow(1 - t, 3);

        const bounce =
          Math.sin(t * Math.PI) * 3.1 +
          (t > 0.72 ? Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.45 : 0);

        stateRef.current.dice.position.set(
          dAnim.baseX + Math.sin(t * Math.PI * 2) * 0.25 * (1 - t),
          TILE_HEIGHT + 0.6 + Math.max(0, bounce),
          dAnim.baseZ
        );

        stateRef.current.dice.rotation.x = THREE.MathUtils.lerp(dAnim.startX, dAnim.targetX, eased);
        stateRef.current.dice.rotation.y = THREE.MathUtils.lerp(dAnim.startY, dAnim.targetY, eased);
        stateRef.current.dice.rotation.z = THREE.MathUtils.lerp(dAnim.startZ, dAnim.targetZ, eased);

        if (t >= 1) {
          stateRef.current.dice.position.set(dAnim.baseX, TILE_HEIGHT + 0.6, dAnim.baseZ);
          stateRef.current.dice.rotation.set(dAnim.targetX, dAnim.targetY, dAnim.targetZ);
          const nextPawnAnim = dAnim.nextPawnAnim;
          stateRef.current.diceAnim = null;
          if (nextPawnAnim) {
            stateRef.current.pawnAnim = { ...nextPawnAnim, stepStartTime: now };
          }
        }
      }

      // Step-by-step pawn hopping animation
      const pAnim = stateRef.current.pawnAnim;
      if (pAnim) {
        const pawn = stateRef.current.pawns.get(pAnim.playerId);
        if (pawn) {
          const stepDuration = 280;
          const t = Math.min(1, (now - pAnim.stepStartTime) / stepDuration);
          const fromIdx = pAnim.path[pAnim.stepIndex];
          const toIdx = pAnim.path[pAnim.stepIndex + 1];

          const fromPos = getTileWorldPosition(fromIdx, 0, 1);
          const toPos = getTileWorldPosition(toIdx, 0, 1);

          pawn.position.x = THREE.MathUtils.lerp(fromPos.x, toPos.x, t);
          pawn.position.z = THREE.MathUtils.lerp(fromPos.z, toPos.z, t);
          pawn.position.y = TILE_HEIGHT + 0.02 + Math.sin(t * Math.PI) * 1.1;

          if (t >= 1) {
            pAnim.stepIndex += 1;
            pAnim.stepStartTime = now;
            if (pAnim.stepIndex >= pAnim.path.length - 1) {
              const finishPayload = pAnim.payload;
              stateRef.current.pawnAnim = null;
              stateRef.current.onAnimationDone?.(finishPayload);
            }
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync 3D ownership flags & upgrade buildings (Homestay/Villa/Resor)
  useEffect(() => {
    const scene = stateRef.current.scene;
    if (!scene) return;

    // Clear previous markers
    stateRef.current.ownerMarkers.forEach((marker) => scene.remove(marker));
    stateRef.current.ownerMarkers.clear();

    Object.entries(tileOwners).forEach(([tileIdStr, info]) => {
      if (!info) return;
      const tileId = Number(tileIdStr);
      const owner = players.find((p) => p.id === info.ownerId);
      if (!owner) return;

      const marker = createOwnershipMarker(owner.color, info.level || 0);
      const { x, z } = getTileCenterXZ(tileId);
      marker.position.set(x, TILE_HEIGHT, z);
      scene.add(marker);
      stateRef.current.ownerMarkers.set(tileId, marker);
    });
  }, [tileOwners, players]);

  // Re-sync pawns cleanly when idle
  useEffect(() => {
    if (pendingMove || stateRef.current.diceAnim || stateRef.current.pawnAnim) return;
    const pawns = stateRef.current.pawns;
    if (!pawns.size) return;

    const grouped = new Map();
    players.forEach((p) => {
      if (!grouped.has(p.position)) grouped.set(p.position, []);
      grouped.get(p.position).push(p.id);
    });

    players.forEach((p) => {
      const pawn = pawns.get(p.id);
      if (!pawn) return;
      const list = grouped.get(p.position) || [p.id];
      const slot = list.indexOf(p.id);
      pawn.position.copy(getTileWorldPosition(p.position, slot, list.length));
    });
  }, [players, pendingMove]);

  // Trigger roll + hop sequence
  useEffect(() => {
    if (!pendingMove || !stateRef.current.dice) return;

    const { playerId, fromPos, dice: value } = pendingMove;
    const path = [fromPos];
    for (let i = 1; i <= value; i++) {
      path.push((fromPos + i) % BOARD_TILES.length);
    }

    const diceMesh = stateRef.current.dice;
    const target = getDiceTargetRotation(value);

    stateRef.current.diceAnim = {
      startTime: performance.now(),
      duration: 850,
      baseX: 0,
      baseZ: 2.3,
      startX: diceMesh.rotation.x,
      startY: diceMesh.rotation.y,
      startZ: diceMesh.rotation.z,
      targetX: target.x + Math.PI * 2 * 2,
      targetY: 0,
      targetZ: target.z + Math.PI * 2,
      nextPawnAnim: {
        playerId,
        path,
        stepIndex: 0,
        payload: pendingMove,
      },
    };
  }, [pendingMove]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 w-screen h-screen cursor-grab active:cursor-grabbing"
    />
  );
}
