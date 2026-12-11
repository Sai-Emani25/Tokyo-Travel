import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ANIME_PALETTE } from './ToonMaterial';
import { buildWorldEnvironment } from './WorldEnvironment';
import { createPlayerCharacter, type OutfitVariant } from './PlayerController';
import { createNPCSystem, type NPCActor } from './NPCSystem';
import { createCollectiblesSystem } from './CollectiblesSystem';
import {
  WORLD_CONSTANTS,
  clipCameraAgainstBuildings,
  getGroundHeightAt,
  isInsideSecretAlley,
  projectWorldToScreen,
  stepPlayerSimulation,
  type PlayerSimState,
} from '../game/worldLogic';
import {
  findCollectiblesInRange,
  findNearbyLandmark,
  type CollectibleItem,
  type LandmarkDef,
  type LandmarkId,
} from '../game/collectiblesLogic';
import { CUTSCENE_DEFS, type CutsceneId } from '../game/questLogic';
import { computeCoastalProximity } from '../audio/coastalAudioLogic';
import { soundEngine } from '../audio/SoundEngine';

export type GamePhase = 'title' | 'playing' | 'paused';

export interface SceneHUDState {
  nearbyNpcId: NPCActor['def']['id'] | null;
  nearbyNpcName: string | null;
  nearbyNpcRole: string | null;
  nearbyLandmarkId: LandmarkId | null;
  nearbyLandmarkLabel: string | null;
  nearbyLandmarkAction: string | null;
  promptScreenX: number;
  promptScreenY: number;
  promptVisible: boolean;
  activeBubbleX: number;
  activeBubbleY: number;
  activeBubbleVisible: boolean;
  zoneLabel: string;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cutsceneId: CutsceneId | null;
}

export interface SceneCallbacks {
  onHUDUpdate: (hud: SceneHUDState) => void;
  onTalkTrigger: (npcId: NPCActor['def']['id']) => void;
  onLandmarkTrigger: (landmarkId: LandmarkId) => void;
  onCollectiblePickup: (item: CollectibleItem) => void;
  onCutsceneEnd: (cutsceneId: CutsceneId) => void;
  onPauseToggle: () => void;
  onJumpSFX: () => void;
}

export interface SceneController {
  setPhase: (phase: GamePhase) => void;
  setOutfit: (variant: OutfitVariant) => void;
  setPhotoMode: (enabled: boolean) => void;
  setActiveDialogueNpc: (npcId: NPCActor['def']['id'] | null) => void;
  setVirtualStick: (x: number, y: number) => void;
  setLighthouseLit: (lit: boolean) => void;
  triggerShrineBell: () => void;
  startCutscene: (id: CutsceneId) => void;
  skipCutscene: () => void;
  resetCollectibles: () => void;
  resetPlayerToSpawn: () => void;
  captureScreenshot: () => string | null;
  dispose: () => void;
}

const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _playerWorldPos = new THREE.Vector3();
const _landmarkAnchor = new THREE.Vector3();
const _cutPosA = new THREE.Vector3();
const _cutPosB = new THREE.Vector3();
const _cutLookA = new THREE.Vector3();
const _cutLookB = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function mountAnimeWorldScene(
  container: HTMLElement,
  callbacksRef: { current: SceneCallbacks }
): SceneController {
  const isSoftwareGl = detectSoftwareWebGL();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(ANIME_PALETTE.sky);
  scene.fog = new THREE.Fog(ANIME_PALETTE.fog, 42, 165);

  // Studio environment reflection via PMREMGenerator
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmremGenerator.dispose();

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 280);

  // Lighting: Warm sunlight + cool sky hemisphere fill
  const hemiLight = new THREE.HemisphereLight(
    ANIME_PALETTE.hemiSky,
    ANIME_PALETTE.hemiGround,
    0.95
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(ANIME_PALETTE.sunlight, 2.2);
  sunLight.position.set(24, 42, 26);
  sunLight.target.position.set(0, 3, -6);
  scene.add(sunLight.target);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 125;
  const d = 46;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);

  // World, Player, NPCs, Collectibles
  const anisotropy = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const world = buildWorldEnvironment(anisotropy);
  scene.add(world.root);

  const playerRig = createPlayerCharacter();
  scene.add(playerRig.root);

  const npcSystem = createNPCSystem();
  scene.add(npcSystem.root);

  const collectiblesSystem = createCollectiblesSystem();
  scene.add(collectiblesSystem.root);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Mutable simulation state
  let phase: GamePhase = 'title';
  let photoMode = false;
  let activeDialogueNpcId: NPCActor['def']['id'] | null = null;
  let nearestNpc: NPCActor | null = null;
  let nearestLandmark: LandmarkDef | null = null;
  const collectedIds = new Set<string>();
  let activeCutscene: { id: CutsceneId; elapsed: number } | null = null;

  const createSpawnState = (): PlayerSimState => ({
    x: WORLD_CONSTANTS.SPAWN_X,
    y: WORLD_CONSTANTS.SPAWN_Y,
    z: WORLD_CONSTANTS.SPAWN_Z,
    vy: 0,
    yaw: WORLD_CONSTANTS.SPAWN_YAW,
    grounded: true,
    onOverpass: false,
    distanceTraveled: 0,
    squashY: 1,
  });

  let simState = createSpawnState();
  let cameraYaw = 0; // 0 looks toward -Z (uphill!)
  let cameraPitch = 0.24;
  let cameraDist = 5.4;
  let virtualStick = { x: 0, y: 0 };

  const heldKeys = new Set<string>();
  let jumpJustPressed = false;
  let talkJustPressed = false;
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  // Initial camera framing for title screen
  camera.position.set(2.6, 8.2, 25.0);
  camera.lookAt(-1.2, 4.0, -10);
  renderer.render(scene, camera);

  const finishCutscene = () => {
    if (!activeCutscene) return;
    const endedId = activeCutscene.id;
    activeCutscene = null;
    lastHudEmit = 0;
    callbacksRef.current.onCutsceneEnd(endedId);
  };

  // Input listeners on window
  const onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (phase === 'playing') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (activeCutscene) {
        if ((code === 'Space' || code === 'Escape' || code === 'Enter') && !e.repeat) {
          finishCutscene();
        }
        return;
      }
      if (code === 'Space' && !heldKeys.has(code)) {
        jumpJustPressed = true;
      }
      if (code === 'KeyE' && !heldKeys.has(code)) {
        talkJustPressed = true;
      }
      if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
        callbacksRef.current.onPauseToggle();
      }
    } else if (phase === 'paused') {
      if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
        callbacksRef.current.onPauseToggle();
      }
    }
    heldKeys.add(code);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    heldKeys.delete(e.code);
  };

  const clearInputs = () => {
    heldKeys.clear();
    isDragging = false;
    virtualStick = { x: 0, y: 0 };
  };

  const onPointerDown = (e: PointerEvent) => {
    if (phase !== 'playing' || activeCutscene) return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isDragging || phase !== 'playing' || activeCutscene) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    cameraYaw -= dx * 0.0065;
    cameraPitch = Math.max(-0.08, Math.min(0.78, cameraPitch + dy * 0.005));
  };

  const onPointerUp = () => {
    isDragging = false;
  };

  const onWheel = (e: WheelEvent) => {
    if (phase !== 'playing' || activeCutscene) return;
    cameraDist = Math.max(3.2, Math.min(11.0, cameraDist + e.deltaY * 0.004));
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', clearInputs);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

  // ResizeObserver
  const handleResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.render(scene, camera);
  };
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(container);

  // Main Animation Loop (GPU: rAF, Software WebGL: afterDraw)
  let frameId = 0;
  let disposed = false;
  let lastTime = performance.now();
  let elapsed = 0;
  let lastHudEmit = 0;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  };

  const tick = () => {
    if (disposed) return;

    const now = performance.now();
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (phase !== 'paused') {
      elapsed += dt;
      world.update(elapsed, dt);
      collectiblesSystem.update(elapsed, dt);
    }

    if (phase === 'title') {
      const panX = 2.6 + Math.sin(elapsed * 0.25) * 1.4;
      const panZ = 25.0 + Math.cos(elapsed * 0.2) * 1.2;
      camera.position.set(panX, 8.2 + Math.sin(elapsed * 0.35) * 0.25, panZ);
      camera.lookAt(-1.2, 4.0, -10);
      playerRig.root.visible = true;
      playerRig.updateVisuals(simState, elapsed, false);
      npcSystem.update(elapsed, _playerWorldPos.set(simState.x, simState.y, simState.z));
    } else if (phase === 'playing') {
      if (activeCutscene) {
        // Cinematic Cutscene Camera Path
        activeCutscene.elapsed += dt;
        const def = CUTSCENE_DEFS[activeCutscene.id];
        const totalRatio = Math.min(1, activeCutscene.elapsed / def.durationSec);
        const segCount = Math.max(1, def.keyframes.length - 1);
        const scaled = totalRatio * segCount;
        const segIdx = Math.min(segCount - 1, Math.floor(scaled));
        const localT = scaled - segIdx;
        const smoothT = localT * localT * (3 - 2 * localT);

        const kA = def.keyframes[segIdx];
        const kB = def.keyframes[Math.min(def.keyframes.length - 1, segIdx + 1)];
        _cutPosA.set(kA.pos[0], kA.pos[1], kA.pos[2]);
        _cutPosB.set(kB.pos[0], kB.pos[1], kB.pos[2]);
        _cutLookA.set(kA.lookAt[0], kA.lookAt[1], kA.lookAt[2]);
        _cutLookB.set(kB.lookAt[0], kB.lookAt[1], kB.lookAt[2]);

        camera.position.lerpVectors(_cutPosA, _cutPosB, smoothT);
        _camTarget.lerpVectors(_cutLookA, _cutLookB, smoothT);
        camera.lookAt(_camTarget);
        playerRig.root.visible = true;
        playerRig.updateVisuals(simState, elapsed, false);
        npcSystem.update(elapsed, _playerWorldPos.set(simState.x, simState.y, simState.z));

        if (activeCutscene.elapsed >= def.durationSec) {
          finishCutscene();
        }
      } else {
        // Normal Playable Movement & Camera
        let fwd = 0;
        let right = 0;
        if (!activeDialogueNpcId) {
          if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) fwd += 1;
          if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) fwd -= 1;
          if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) right += 1;
          if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) right -= 1;
          if (!photoMode && (Math.abs(virtualStick.x) > 0.08 || Math.abs(virtualStick.y) > 0.08)) {
            fwd += -virtualStick.y;
            right += virtualStick.x;
          }
        }

        const sprint = heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight');
        const wantsJump = jumpJustPressed && !activeDialogueNpcId;
        jumpJustPressed = false;

        if (wantsJump && simState.grounded) {
          callbacksRef.current.onJumpSFX();
        }

        const prevX = simState.x;
        const prevZ = simState.z;
        simState = stepPlayerSimulation(
          simState,
          {
            forward: Math.max(-1, Math.min(1, fwd)),
            right: Math.max(-1, Math.min(1, right)),
            sprint,
            jumpPressed: wantsJump,
            cameraYaw,
          },
          dt
        );

        const moved = Math.hypot(simState.x - prevX, simState.z - prevZ) > 0.002;
        playerRig.updateVisuals(simState, elapsed, moved);

        // Collectible walkover check
        const pickups = findCollectiblesInRange(simState.x, simState.y, simState.z, collectedIds);
        if (pickups.length > 0) {
          for (const item of pickups) {
            collectedIds.add(item.id);
            collectiblesSystem.markCollected(item.id);
            callbacksRef.current.onCollectiblePickup(item);
          }
        }

        if (!isDragging && !activeDialogueNpcId && Math.abs(right) > 0.2 && Math.abs(fwd) < 0.2) {
          cameraYaw -= right * dt * 0.12;
        }

        // Third-person damped follow camera with wall pull-in
        _playerWorldPos.set(simState.x, simState.y, simState.z);
        const horizDist = Math.cos(cameraPitch) * cameraDist;
        const rawCamX = simState.x + Math.sin(cameraYaw) * horizDist;
        const rawCamZ = simState.z + Math.cos(cameraYaw) * horizDist;
        const clipped = clipCameraAgainstBuildings(
          simState.x,
          simState.z,
          rawCamX,
          rawCamZ,
          0.36,
          simState.y
        );
        const effDist = cameraDist * Math.max(0.25, clipped.t);
        const vertOffset = Math.sin(cameraPitch) * effDist + 1.48;
        const groundAtCam = getGroundHeightAt(clipped.x, clipped.z, simState.y);
        const desiredY = Math.max(groundAtCam + 0.7, simState.y + vertOffset);

        _desiredCamPos.set(clipped.x, desiredY, clipped.z);
        const camDamp = 1 - Math.exp(-10 * dt);
        camera.position.lerp(_desiredCamPos, camDamp);

        _camTarget.set(simState.x, simState.y + 1.35, simState.z);
        camera.lookAt(_camTarget);
        playerRig.root.visible = camera.position.distanceTo(_camTarget) > 0.8;

        // Update NPCs & landmark proximity
        nearestNpc = npcSystem.update(elapsed, _playerWorldPos);
        nearestLandmark = nearestNpc
          ? null
          : findNearbyLandmark(simState.x, simState.y, simState.z);

        if (talkJustPressed) {
          talkJustPressed = false;
          if (!activeDialogueNpcId && nearestNpc) {
            callbacksRef.current.onTalkTrigger(nearestNpc.def.id);
          } else if (!activeDialogueNpcId && nearestLandmark) {
            callbacksRef.current.onLandmarkTrigger(nearestLandmark.id);
          }
        }
      }
    }

    renderer.render(scene, camera);

    // Throttled HUD projection & mini-map update (~15Hz)
    if (phase === 'playing' && now - lastHudEmit > 65) {
      lastHudEmit = now;
      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;

      let promptProj = { x: 0, y: 0, visible: false };
      if (!activeCutscene && !activeDialogueNpcId) {
        if (nearestNpc) {
          promptProj = projectWorldToScreen(nearestNpc.headAnchor, camera, cw, ch);
        } else if (nearestLandmark) {
          _landmarkAnchor.set(nearestLandmark.x, nearestLandmark.y + 1.95, nearestLandmark.z);
          promptProj = projectWorldToScreen(_landmarkAnchor, camera, cw, ch);
        }
      }

      let bubbleProj = { x: 0, y: 0, visible: false };
      if (activeDialogueNpcId) {
        const activeActor = npcSystem.actors.find((a) => a.def.id === activeDialogueNpcId);
        if (activeActor) {
          bubbleProj = projectWorldToScreen(activeActor.headAnchor, camera, cw, ch);
        }
      }

      let zoneLabel = 'ZONE A · HILLSIDE STREET';
      if (simState.onOverpass) {
        zoneLabel = 'OVERPASS BRIDGE';
      } else if (isInsideSecretAlley(simState.x, simState.z) && simState.y > 2.5) {
        zoneLabel = 'SECRET · BAMBOO SHRINE';
      } else if (simState.y < 2.6 && (simState.x >= 21.3 || simState.z <= -33.2)) {
        zoneLabel =
          simState.z <= -33.4 && simState.x < 21.5
            ? 'ZONE C · TIDEPOOL SHORE'
            : 'ZONE C · CRESCENT BEACH';
      } else if (simState.z <= WORLD_CONSTANTS.SLOPE_END_Z && simState.x < -20.0) {
        zoneLabel = 'ZONE D · LIGHTHOUSE POINT';
      } else if (simState.z <= WORLD_CONSTANTS.SLOPE_END_Z) {
        zoneLabel = 'ZONE B · COASTAL OVERLOOK';
      }

      const proximity =
        simState.y < 2.6
          ? 1.0
          : computeCoastalProximity(simState.z);
      soundEngine.setCoastalProximity(proximity);

      callbacksRef.current.onHUDUpdate({
        nearbyNpcId: nearestNpc ? nearestNpc.def.id : null,
        nearbyNpcName: nearestNpc ? nearestNpc.def.name : null,
        nearbyNpcRole: nearestNpc ? nearestNpc.def.role : null,
        nearbyLandmarkId: nearestLandmark ? nearestLandmark.id : null,
        nearbyLandmarkLabel: nearestLandmark ? nearestLandmark.label : null,
        nearbyLandmarkAction: nearestLandmark ? nearestLandmark.promptAction : null,
        promptScreenX: promptProj.x,
        promptScreenY: promptProj.y,
        promptVisible: promptProj.visible,
        activeBubbleX: bubbleProj.x,
        activeBubbleY: bubbleProj.y,
        activeBubbleVisible: bubbleProj.visible,
        zoneLabel,
        playerX: simState.x,
        playerZ: simState.z,
        playerYaw: simState.yaw,
        cutsceneId: activeCutscene ? activeCutscene.id : null,
      });
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  if (isSoftwareGl) {
    frameId = window.setTimeout(tick, 16);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  return {
    setPhase: (nextPhase: GamePhase) => {
      phase = nextPhase;
      clearInputs();
      if (nextPhase === 'playing') {
        lastTime = performance.now();
        lastHudEmit = 0;
      }
    },
    setOutfit: (variant: OutfitVariant) => {
      playerRig.setOutfit(variant);
    },
    setPhotoMode: (enabled: boolean) => {
      photoMode = enabled;
    },
    setActiveDialogueNpc: (npcId: NPCActor['def']['id'] | null) => {
      activeDialogueNpcId = npcId;
      clearInputs();
    },
    setVirtualStick: (x: number, y: number) => {
      virtualStick = { x, y };
    },
    setLighthouseLit: (lit: boolean) => {
      world.setLighthouseLit(lit);
    },
    triggerShrineBell: () => {
      world.triggerShrineBell();
    },
    startCutscene: (id: CutsceneId) => {
      activeCutscene = { id, elapsed: 0 };
      activeDialogueNpcId = null;
      lastHudEmit = 0;
      clearInputs();
      soundEngine.playCutsceneChime();
    },
    skipCutscene: () => {
      finishCutscene();
    },
    resetCollectibles: () => {
      collectedIds.clear();
      collectiblesSystem.reset();
    },
    resetPlayerToSpawn: () => {
      simState = createSpawnState();
      cameraYaw = 0;
      cameraPitch = 0.24;
      cameraDist = 5.4;
      activeDialogueNpcId = null;
      activeCutscene = null;
      playerRig.root.visible = true;
      lastHudEmit = 0;
      clearInputs();
    },
    captureScreenshot: () => {
      renderer.render(scene, camera);
      try {
        return renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);

      world.dispose();
      playerRig.dispose();
      npcSystem.dispose();
      collectiblesSystem.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}
