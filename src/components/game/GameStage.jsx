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
import { playSfx, setAudioCamera } from "../../audio/soundManager";

export function GameStage({
  players,
  tileOwners = {},
  pendingMove,
  onAnimationDone,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({
    scene: null,
    pawns: new Map(),
    ownerMarkers: new Map(),
    dice: null,
    drone: null,
    diceAnim: null,
    pawnAnim: null,
    players,
    onAnimationDone,
    camera: null,
    controls: null,
    cameraReturn: null,
    cameraRestoring: false,
  });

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
    scene.fog = new THREE.Fog("#8CCBE8", 65, 110);
    stateRef.current.scene = scene;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.set(0, 33, 36);
    setAudioCamera(camera); // the audio listener ("ears") moves with the camera

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap; // PCF-filtered shadows (PCFSoftShadowMap was removed in three r187)
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    stateRef.current.camera = camera;
    stateRef.current.controls = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.minPolarAngle = Math.PI / 8;
    controls.minDistance = 12;
    controls.maxDistance = 65;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.panSpeed = 1;
    controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    controls.mouseButtons.MIDDLE = THREE.MOUSE.DOLLY;
    controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
    controls.touches.ONE = THREE.TOUCH.ROTATE;
    controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
    controls.target.set(0, 0.2, 0.4);
    const cancelCameraReturn = () => { stateRef.current.cameraRestoring = false; stateRef.current.cameraReturn = null; };
    controls.addEventListener("start", cancelCameraReturn);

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
    const timer = new THREE.Timer(); // replaces the deprecated THREE.Clock

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      timer.update();
      const elapsed = timer.getElapsed();

      controls.autoRotate = false;

      boardGroup.userData.waves.forEach((wave) => {
        const cycle = (elapsed * 0.24 + wave.userData.phase) % (Math.PI * 2);
        wave.scale.setScalar(0.8 + 0.28 * (0.5 + 0.5 * Math.sin(cycle)));
        wave.position.y = wave.userData.baseY + 0.025 * Math.sin(cycle);
      });
      boardGroup.userData.lavaDrops.forEach((drop) => {
        const t = (elapsed * 0.5 + drop.userData.phase) % 1;
        const spread = 0.65 * t;
        drop.position.set(-0.8 + Math.cos(drop.userData.angle) * spread, TILE_HEIGHT + 4.1 + 3 * t * (1 - t), -7 + Math.sin(drop.userData.angle) * spread);
        drop.scale.setScalar(0.55 + 0.45 * Math.sin(Math.PI * t));
      });
      if (boardGroup.userData.boat) {
        const boat = boardGroup.userData.boat;
        const angle = elapsed * 0.045;
        const radius = 31.5;
        boat.position.set(Math.cos(angle) * radius, -0.55 + Math.sin(elapsed * 1.2) * 0.08, Math.sin(angle) * radius);
        boat.rotation.y = -angle - Math.PI / 2;
        boat.rotation.x = Math.sin(elapsed * 0.8) * 0.035;
        boat.rotation.z = Math.sin(elapsed * 0.9) * 0.025;
      }

      // Flying partner drone circling the island
      if (stateRef.current.drone) {
        const angle = elapsed * 0.28;
        const rx = 11.2;
        const rz = 9.4;
        const dx = Math.cos(angle) * rx;
        const dz = Math.sin(angle) * rz;
        stateRef.current.drone.position.set(dx, 8.5 + Math.sin(elapsed * 1.4) * 0.25, dz);
        stateRef.current.drone.rotation.y = -angle - Math.PI / 2;
        stateRef.current.drone.userData.propeller.rotation.x = elapsed * 18;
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
            playSfx("step", pawn); // 3D sound at the pawn's position
            if (toIdx === 0) playSfx("gain"); // passing MULAI pays the salary
            pAnim.stepIndex += 1;
            pAnim.stepStartTime = now;
            if (pAnim.stepIndex >= pAnim.path.length - 1) {
              const finishPayload = pAnim.payload;
              stateRef.current.pawnAnim = null;
              stateRef.current.cameraRestoring = true;
              stateRef.current.onAnimationDone?.(finishPayload);
            }
          }
        }
      }

      // Focus on the dice first, then follow the pawn; restore the user's view.
      const focusObject = stateRef.current.diceAnim ? stateRef.current.dice :
        stateRef.current.pawnAnim ? stateRef.current.pawns.get(stateRef.current.pawnAnim.playerId) : null;
      if (focusObject) {
        controls.enabled = false;
        const target = focusObject.position.clone();
        target.y += stateRef.current.diceAnim ? 0.1 : 0.5;
        const offset = stateRef.current.diceAnim ? new THREE.Vector3(0, 6, 8) : new THREE.Vector3(0, 7, 9);
        camera.position.lerp(target.clone().add(offset), 0.13);
        controls.target.lerp(target, 0.13);
      } else if (stateRef.current.cameraRestoring && stateRef.current.cameraReturn) {
        controls.enabled = true;
        camera.position.lerp(stateRef.current.cameraReturn.position, 0.1);
        controls.target.lerp(stateRef.current.cameraReturn.target, 0.1);
        if (camera.position.distanceTo(stateRef.current.cameraReturn.position) < 0.05 && controls.target.distanceTo(stateRef.current.cameraReturn.target) < 0.05) {
          camera.position.copy(stateRef.current.cameraReturn.position);
          controls.target.copy(stateRef.current.cameraReturn.target);
          stateRef.current.cameraRestoring = false;
          stateRef.current.cameraReturn = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      timer.dispose();
      resizeObserver.disconnect();
      controls.removeEventListener("start", cancelCameraReturn);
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
    if (!pendingMove) {
      if (stateRef.current.diceAnim || stateRef.current.pawnAnim) {
        stateRef.current.diceAnim = null;
        stateRef.current.pawnAnim = null;
        stateRef.current.cameraRestoring = Boolean(stateRef.current.cameraReturn);
      }
      return;
    }
    if (!stateRef.current.dice) return;

    if (!stateRef.current.cameraReturn && stateRef.current.camera && stateRef.current.controls) {
      stateRef.current.cameraReturn = { position: stateRef.current.camera.position.clone(), target: stateRef.current.controls.target.clone() };
    }
    stateRef.current.cameraRestoring = false;

    const { playerId, fromPos, dice: value } = pendingMove;
    const path = [fromPos];
    for (let i = 1; i <= value; i++) {
      path.push((fromPos + i) % BOARD_TILES.length);
    }

    const diceMesh = stateRef.current.dice;
    const target = getDiceTargetRotation(value);
    playSfx("diceRoll", diceMesh); // 3D sound at the dice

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
