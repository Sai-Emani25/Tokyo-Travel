import * as THREE from 'three';
import { ANIME_PALETTE, createContactShadowTexture, createToonMaterial } from './ToonMaterial';
import { addOutlinesToGroup } from './OutlineMesh';
import { WORLD_CONSTANTS, type PlayerSimState } from '../game/worldLogic';

export type OutfitVariant = 'cream' | 'yellow';

export interface PlayerRig {
  root: THREE.Group;
  setOutfit: (variant: OutfitVariant) => void;
  updateVisuals: (sim: PlayerSimState, elapsed: number, isMoving: boolean) => void;
  dispose: () => void;
}

export function createPlayerCharacter(): PlayerRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const matSkin = track(createToonMaterial({ color: 0xffe0cc }));
  const matHair = track(createToonMaterial({ color: 0x1f2430 }));
  const matSweater = track(createToonMaterial({ color: ANIME_PALETTE.creamWall }));
  const matShorts = track(createToonMaterial({ color: 0x2a3140 }));
  const matSneaker = track(createToonMaterial({ color: 0x3b9aa6 }));
  const matSole = track(createToonMaterial({ color: 0xf7f5ef }));
  const matBag = track(createToonMaterial({ color: ANIME_PALETTE.postboxRed }));
  const matWhite = track(createToonMaterial({ color: 0xffffff }));
  const matEye = track(createToonMaterial({ color: 0x1d222b }));
  const matBlush = track(createToonMaterial({ color: 0xf49b9b }));

  // Contact shadow disc
  const shadowTex = track(createContactShadowTexture());
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  const shadowDisc = new THREE.Mesh(track(new THREE.CircleGeometry(0.54, 16)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  shadowDisc.userData.skipOutline = true;
  root.add(shadowDisc);

  // Legs (hip pivots at y = 0.76)
  const makeLeg = (xOffset: number) => {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0.76, 0);

    const thigh = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.1, 0.34, 6, 10)), matSkin);
    thigh.position.y = -0.24;
    thigh.castShadow = true;
    hip.add(thigh);

    const shoe = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.16, 0.34)), matSneaker);
    shoe.position.set(0, -0.64, -0.04);
    shoe.castShadow = true;
    hip.add(shoe);

    const sole = new THREE.Mesh(track(new THREE.BoxGeometry(0.21, 0.05, 0.35)), matSole);
    sole.position.set(0, -0.73, -0.04);
    hip.add(sole);

    bodyPivot.add(hip);
    return hip;
  };

  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);

  // Dark shorts / skirt
  const skirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.23, 0.29, 0.32, 12)), matShorts);
  skirt.position.y = 0.84;
  skirt.castShadow = true;
  bodyPivot.add(skirt);

  // Torso sweater
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.2;
  bodyPivot.add(torsoGroup);

  const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.24, 0.56, 12)), matSweater);
  torso.castShadow = true;
  torsoGroup.add(torso);

  const collar = new THREE.Mesh(track(new THREE.TorusGeometry(0.12, 0.038, 6, 14)), matSweater);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.27;
  torsoGroup.add(collar);

  // Red shoulder messenger bag + custom curved strap + white emblem
  const strapCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.25, -0.14, 0.04),
      new THREE.Vector3(0.08, 0.08, 0.255),
      new THREE.Vector3(-0.14, 0.295, 0.08),
      new THREE.Vector3(-0.18, 0.285, -0.08),
      new THREE.Vector3(-0.02, 0.08, -0.245),
      new THREE.Vector3(0.22, -0.14, -0.08),
    ],
    true
  );
  const bagStrap = new THREE.Mesh(
    track(new THREE.TubeGeometry(strapCurve, 24, 0.025, 6, true)),
    matBag
  );
  torsoGroup.add(bagStrap);

  const bagBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.3, 0.36)), matBag);
  bagBody.position.set(0.28, -0.18, 0.04);
  bagBody.rotation.z = -0.12;
  bagBody.castShadow = true;
  torsoGroup.add(bagBody);

  const bagEmblem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 10)), matWhite);
  bagEmblem.rotation.z = Math.PI / 2;
  bagEmblem.position.set(0.355, -0.16, 0.04);
  torsoGroup.add(bagEmblem);

  // Arms (shoulder pivots)
  const makeArm = (xOffset: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOffset, 0.22, 0);

    const sleeve = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.085, 0.26, 6, 10)), matSweater);
    sleeve.position.y = -0.18;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 10, 8)), matSkin);
    hand.position.y = -0.38;
    shoulder.add(hand);

    torsoGroup.add(shoulder);
    return shoulder;
  };

  const leftArm = makeArm(-0.26);
  const rightArm = makeArm(0.26);

  // Head + Dark Bob Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.44, 0);
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 16, 14)), matSkin);
  headMesh.position.y = 0.08;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Eyes (facing -Z forward)
  for (const ex of [-0.085, 0.085]) {
    const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 8, 8)), matEye);
    eye.scale.set(0.9, 1.35, 0.6);
    eye.position.set(ex, 0.07, -0.215);
    eye.userData.skipOutline = true;
    headGroup.add(eye);

    const glint = new THREE.Mesh(track(new THREE.SphereGeometry(0.011, 6, 6)), matWhite);
    glint.position.set(ex + 0.012, 0.09, -0.232);
    glint.userData.skipOutline = true;
    headGroup.add(glint);

    const blush = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.022, 0.01)), matBlush);
    blush.position.set(ex * 1.35, 0.015, -0.225);
    blush.userData.skipOutline = true;
    headGroup.add(blush);
  }

  // Bob hair cap & side locks
  const hairBack = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.265, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68)),
    matHair
  );
  hairBack.position.set(0, 0.11, 0.02);
  hairBack.rotation.x = 0.25;
  hairBack.castShadow = true;
  headGroup.add(hairBack);

  const bobSkirt = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.255, 0.295, 0.25, 14, 1, false, -0.65 * Math.PI, Math.PI * 1.3)),
    matHair
  );
  bobSkirt.position.set(0, -0.02, 0.03);
  bobSkirt.rotation.y = Math.PI;
  headGroup.add(bobSkirt);

  const bangs = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.11, 0.14)), matHair);
  bangs.position.set(0, 0.21, -0.175);
  bangs.rotation.x = -0.2;
  headGroup.add(bangs);

  for (const lx of [-0.21, 0.21]) {
    const lock = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.055, 0.18, 4, 8)), matHair);
    lock.position.set(lx, 0.0, -0.12);
    lock.rotation.z = lx < 0 ? 0.12 : -0.12;
    headGroup.add(lock);
  }

  addOutlinesToGroup(bodyPivot, 0.02);

  root.position.set(WORLD_CONSTANTS.SPAWN_X, WORLD_CONSTANTS.SPAWN_Y, WORLD_CONSTANTS.SPAWN_Z);

  return {
    root,
    setOutfit: (variant: OutfitVariant) => {
      matSweater.color.setHex(
        variant === 'cream' ? ANIME_PALETTE.creamWall : ANIME_PALETTE.awningGold
      );
    },
    updateVisuals: (sim: PlayerSimState, elapsed: number, isMoving: boolean) => {
      root.position.set(sim.x, sim.y, sim.z);
      root.rotation.y = sim.yaw;

      const sy = sim.squashY;
      const sxz = 1 / Math.sqrt(Math.max(0.5, sy));
      bodyPivot.scale.set(sxz, sy, sxz);

      if (isMoving && sim.grounded) {
        const phase = sim.distanceTraveled * 3.2;
        const swing = Math.sin(phase) * 0.72;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.82;
        rightArm.rotation.x = swing * 0.82;
        leftArm.rotation.z = 0.12;
        rightArm.rotation.z = -0.12;
        bodyPivot.position.y = Math.abs(Math.sin(phase)) * 0.065;
        torsoGroup.rotation.x = 0.09;
      } else if (!sim.grounded) {
        leftLeg.rotation.x = 0.35;
        rightLeg.rotation.x = -0.25;
        leftArm.rotation.x = -0.4;
        rightArm.rotation.x = -0.4;
        leftArm.rotation.z = 0.32;
        rightArm.rotation.z = -0.32;
        torsoGroup.rotation.x = 0.04;
        bodyPivot.position.y = 0;
      } else {
        // Gentle idle breathing
        const breath = Math.sin(elapsed * 2.4);
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        leftArm.rotation.x = breath * 0.04;
        rightArm.rotation.x = -breath * 0.04;
        leftArm.rotation.z = 0.1 + breath * 0.02;
        rightArm.rotation.z = -0.1 - breath * 0.02;
        torsoGroup.rotation.x = 0;
        bodyPivot.position.y = breath * 0.018;
      }
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
