import * as THREE from 'three';
import { createContactShadowTexture, createToonMaterial } from './ToonMaterial';
import { addOutlinesToGroup } from './OutlineMesh';
import { NPC_DEFINITIONS, type NPCDefinition } from '../game/questLogic';

export interface NPCActor {
  def: NPCDefinition;
  group: THREE.Group;
  headAnchor: THREE.Vector3;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  torso: THREE.Group;
}

export interface NPCSystemHandles {
  root: THREE.Group;
  actors: NPCActor[];
  update: (elapsed: number, playerPos: THREE.Vector3) => NPCActor | null;
  dispose: () => void;
}

export function createNPCSystem(): NPCSystemHandles {
  const root = new THREE.Group();
  const actors: NPCActor[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const shadowTex = track(createContactShadowTexture());
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  const matSkin = track(createToonMaterial({ color: 0xffe0cc }));
  const matEye = track(createToonMaterial({ color: 0x1d222b }));
  const matWhite = track(createToonMaterial({ color: 0xffffff }));
  const matDark = track(createToonMaterial({ color: 0x2c3440 }));

  for (const def of NPC_DEFINITIONS) {
    const g = new THREE.Group();
    g.position.set(def.position.x, def.position.y, def.position.z);
    g.rotation.y = def.facingYaw;

    const matShirt = track(createToonMaterial({ color: def.shirtColor }));
    const matHair = track(createToonMaterial({ color: def.hairColor }));
    const matAccent = track(createToonMaterial({ color: def.accentColor }));

    const shadow = new THREE.Mesh(track(new THREE.CircleGeometry(0.52, 14)), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    shadow.userData.skipOutline = true;
    g.add(shadow);

    // Legs
    for (const lx of [-0.13, 0.13]) {
      const leg = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.095, 0.48, 5, 8)), matDark);
      leg.position.set(lx, 0.42, 0);
      leg.castShadow = true;
      g.add(leg);
    }

    // Torso group
    const torso = new THREE.Group();
    torso.position.y = 1.1;
    g.add(torso);

    const chest = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.23, 0.58, 12)), matShirt);
    chest.castShadow = true;
    torso.add(chest);

    if (def.style === 'chef') {
      const apron = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.68, 0.08)), matAccent);
      apron.position.set(0, -0.14, 0.21);
      torso.add(apron);
    } else if (def.style === 'traveler') {
      const pack = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.44, 0.22)), matAccent);
      pack.position.set(0, 0.02, -0.24);
      torso.add(pack);
    } else if (def.style === 'student') {
      const collar = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.12, 0.34)), matAccent);
      collar.position.set(0, 0.24, 0);
      torso.add(collar);
    } else if (def.style === 'daughter') {
      const sash = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.34, 0.38, 12)), matShirt);
      sash.position.set(0, -0.34, 0);
      torso.add(sash);
    } else if (def.style === 'beachcomber') {
      const scarf = new THREE.Mesh(track(new THREE.TorusGeometry(0.18, 0.05, 6, 12)), matAccent);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 0.27, 0);
      torso.add(scarf);
    } else if (def.style === 'keeper') {
      const vest = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.52, 0.1)), matAccent);
      vest.position.set(0, 0, 0.19);
      torso.add(vest);
    }

    // Arms
    const makeArm = (ax: number) => {
      const arm = new THREE.Group();
      arm.position.set(ax, 0.2, 0);
      const limb = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.075, 0.32, 5, 8)), matShirt);
      limb.position.y = -0.2;
      limb.castShadow = true;
      arm.add(limb);
      const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.07, 8, 8)), matSkin);
      hand.position.y = -0.4;
      arm.add(hand);
      torso.add(arm);
      return arm;
    };
    const leftArm = makeArm(-0.26);
    const rightArm = makeArm(0.26);

    // Head
    const head = new THREE.Group();
    head.position.set(0, 0.45, 0);
    torso.add(head);

    const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.23, 14, 12)), matSkin);
    skull.position.y = 0.07;
    skull.castShadow = true;
    head.add(skull);

    // Eyes facing +Z in NPC local space
    for (const ex of [-0.08, 0.08]) {
      const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.03, 8, 8)), matEye);
      eye.scale.set(0.9, 1.3, 0.6);
      eye.position.set(ex, 0.06, 0.205);
      eye.userData.skipOutline = true;
      head.add(eye);

      const glint = new THREE.Mesh(track(new THREE.SphereGeometry(0.01, 6, 6)), matWhite);
      glint.position.set(ex + 0.01, 0.08, 0.22);
      glint.userData.skipOutline = true;
      head.add(glint);
    }

    const hair = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65)),
      matHair
    );
    hair.position.set(0, 0.1, -0.02);
    hair.rotation.x = -0.25;
    head.add(hair);

    if (def.style === 'daughter') {
      // Teal ribbon & ponytail
      const ribbon = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.08, 0.08)), matAccent);
      ribbon.position.set(0, 0.18, -0.24);
      head.add(ribbon);
      const tail = new THREE.Mesh(track(new THREE.ConeGeometry(0.09, 0.34, 8)), matHair);
      tail.position.set(0, 0.0, -0.28);
      tail.rotation.x = -0.45;
      head.add(tail);
    } else if (def.style === 'beachcomber') {
      // Straw sun hat
      const brim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.44, 0.05, 14)), matShirt);
      brim.position.set(0, 0.25, 0);
      head.add(brim);
      const crown = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 12)), matAccent);
      crown.position.set(0, 0.34, 0);
      head.add(crown);
    } else if (def.style === 'keeper') {
      // Lighthouse keeper peaked cap
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.25, 0.15, 12)), matShirt);
      cap.position.set(0, 0.26, 0);
      head.add(cap);
      const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.04, 0.16)), matDark);
      visor.position.set(0, 0.2, 0.22);
      head.add(visor);
    }

    addOutlinesToGroup(g, 0.02);
    root.add(g);

    actors.push({
      def,
      group: g,
      headAnchor: new THREE.Vector3(def.position.x, def.position.y + 2.05, def.position.z),
      rightArm,
      leftArm,
      torso,
    });
  }

  return {
    root,
    actors,
    update: (elapsed: number, playerPos: THREE.Vector3) => {
      let nearest: NPCActor | null = null;
      let nearestDist = 3.5;

      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const breath = Math.sin(elapsed * 2.1 + i * 1.3);
        a.torso.position.y = 1.1 + breath * 0.015;

        if (a.def.style === 'chef') {
          // Chef Sato wiping the cafe counter
          a.rightArm.rotation.x = -0.95;
          a.rightArm.rotation.z = -0.25 + Math.sin(elapsed * 5.2) * 0.35;
          a.leftArm.rotation.x = -0.45;
        } else if (a.def.style === 'daughter') {
          // Mina gentle wave / looking at sea
          a.leftArm.rotation.z = 0.12 + breath * 0.04;
          a.rightArm.rotation.z = -0.12 - breath * 0.04;
        } else if (a.def.style === 'beachcomber') {
          // Kaito scanning shoreline with raised hand
          a.rightArm.rotation.x = -0.8 + Math.sin(elapsed * 1.4) * 0.12;
          a.leftArm.rotation.z = 0.15;
        } else if (a.def.style === 'keeper') {
          // Taro attentive harbor watch
          a.leftArm.rotation.x = -0.22 + breath * 0.04;
          a.rightArm.rotation.x = 0.08;
        } else {
          a.leftArm.rotation.x = breath * 0.05;
          a.rightArm.rotation.x = -breath * 0.05;
        }

        const dx = playerPos.x - a.def.position.x;
        const dy = playerPos.y - a.def.position.y;
        const dz = playerPos.z - a.def.position.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = a;
        }
      }

      return nearest;
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
