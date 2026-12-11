import * as THREE from 'three';
import { createToonMaterial } from './ToonMaterial';
import { addOutlinesToGroup } from './OutlineMesh';
import { COLLECTIBLE_ITEMS, type CollectibleItem } from '../game/collectiblesLogic';

interface CollectibleVisual {
  item: CollectibleItem;
  group: THREE.Group;
  model: THREE.Group;
  ring: THREE.Mesh;
  collected: boolean;
}

interface PickupBurst {
  group: THREE.Group;
  puffs: THREE.Mesh[];
  age: number;
  duration: number;
}

export interface CollectiblesSystemHandles {
  root: THREE.Group;
  markCollected: (id: string) => void;
  reset: () => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

export function createCollectiblesSystem(): CollectiblesSystemHandles {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const visuals: CollectibleVisual[] = [];
  const visualsById = new Map<string, CollectibleVisual>();
  const activeBursts: PickupBurst[] = [];

  const ringMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfffdf8,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const burstStarMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf2b84b,
      transparent: true,
      opacity: 0.95,
    })
  );
  const burstAquaMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x7fd1d8,
      transparent: true,
      opacity: 0.95,
    })
  );

  const ringGeo = track(new THREE.RingGeometry(0.24, 0.36, 18));
  const puffGeo = track(new THREE.OctahedronGeometry(0.11, 0));

  for (const item of COLLECTIBLE_ITEMS) {
    const group = new THREE.Group();
    group.position.set(item.x, item.y, item.z);

    // Flat sand shimmer ring (no outline)
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    ring.userData.skipOutline = true;
    group.add(ring);

    const model = new THREE.Group();
    model.rotation.y = item.rotY;

    const primaryMat = track(
      createToonMaterial({
        color: item.color,
        emissive: item.color,
        emissiveIntensity: 0.14,
      })
    );
    const accentMat = track(
      createToonMaterial({
        color: item.accentColor,
      })
    );

    if (item.shape === 'scallop') {
      // Composite Scallop Shell: fan body + raised ribs + hinge ear + pearl glint
      const fan = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.32, 0.12, 0.09, 7)),
        primaryMat
      );
      fan.scale.set(1.15, 0.7, 1.0);
      fan.position.y = 0.16;
      fan.castShadow = true;
      model.add(fan);

      for (const rAngle of [-0.35, 0, 0.35]) {
        const rib = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.05, 0.08, 0.34)),
          accentMat
        );
        rib.position.set(Math.sin(rAngle) * 0.12, 0.19, Math.cos(rAngle) * 0.05);
        rib.rotation.y = rAngle;
        model.add(rib);
      }

      const umbo = new THREE.Mesh(track(new THREE.SphereGeometry(0.1, 8, 8)), accentMat);
      umbo.position.set(0, 0.14, -0.18);
      model.add(umbo);

      const pearl = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.055, 8, 8)),
        track(createToonMaterial({ color: 0xffffff, emissive: 0xfff5e0, emissiveIntensity: 0.4 }))
      );
      pearl.position.set(0.05, 0.23, 0.02);
      model.add(pearl);
    } else if (item.shape === 'conch') {
      // Composite Spiral Conch: tapered spire + stepped spiral rings + aperture lip
      const spire = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.18, 0.5, 8)),
        primaryMat
      );
      spire.rotation.z = Math.PI * 0.36;
      spire.position.set(0, 0.2, 0);
      spire.castShadow = true;
      model.add(spire);

      for (let w = 0; w < 2; w++) {
        const whorl = new THREE.Mesh(
          track(new THREE.TorusGeometry(0.13 - w * 0.03, 0.032, 6, 12)),
          accentMat
        );
        whorl.rotation.y = Math.PI / 2;
        whorl.rotation.x = 0.35;
        whorl.position.set(-0.08 - w * 0.09, 0.22 + w * 0.03, 0);
        model.add(whorl);
      }

      const lip = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 8, 8)), accentMat);
      lip.scale.set(0.7, 1.1, 0.9);
      lip.position.set(0.15, 0.16, 0.03);
      model.add(lip);
    } else {
      // Vintage Glass Float (Ukidama): tinted glass orb + crossed rope twine + rope knot
      const orb = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 14, 12)), primaryMat);
      orb.position.y = 0.32;
      orb.castShadow = true;
      model.add(orb);

      const glint = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.06, 6, 6)),
        track(new THREE.MeshBasicMaterial({ color: 0xffffff }))
      );
      glint.position.set(0.1, 0.44, 0.16);
      glint.userData.skipOutline = true;
      model.add(glint);

      const ropeGeo = track(new THREE.TorusGeometry(0.285, 0.028, 6, 16));
      const bandA = new THREE.Mesh(ropeGeo, accentMat);
      bandA.position.y = 0.32;
      bandA.rotation.y = 0.4;
      model.add(bandA);

      const bandB = new THREE.Mesh(ropeGeo, accentMat);
      bandB.position.y = 0.32;
      bandB.rotation.x = Math.PI / 2;
      bandB.rotation.y = 0.3;
      model.add(bandB);

      const bandC = new THREE.Mesh(ropeGeo, accentMat);
      bandC.position.y = 0.32;
      bandC.rotation.y = Math.PI / 2 + 0.4;
      model.add(bandC);

      const knot = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 8, 8)), accentMat);
      knot.position.y = 0.61;
      model.add(knot);
      model.rotation.z = 0.18;
    }

    addOutlinesToGroup(model, 0.018);
    group.add(model);
    root.add(group);

    const vis: CollectibleVisual = {
      item,
      group,
      model,
      ring,
      collected: false,
    };
    visuals.push(vis);
    visualsById.set(item.id, vis);
  }

  const spawnBurst = (item: CollectibleItem) => {
    const burstGroup = new THREE.Group();
    burstGroup.position.set(item.x, item.y + 0.35, item.z);
    const puffs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(puffGeo, i % 2 === 0 ? burstStarMat : burstAquaMat);
      m.userData.skipOutline = true;
      burstGroup.add(m);
      puffs.push(m);
    }
    root.add(burstGroup);
    activeBursts.push({ group: burstGroup, puffs, age: 0, duration: 0.55 });
  };

  return {
    root,
    markCollected: (id: string) => {
      const vis = visualsById.get(id);
      if (!vis || vis.collected) return;
      vis.collected = true;
      vis.group.visible = false;
      spawnBurst(vis.item);
    },
    reset: () => {
      for (const vis of visuals) {
        vis.collected = false;
        vis.group.visible = true;
      }
      for (const b of activeBursts) {
        root.remove(b.group);
      }
      activeBursts.length = 0;
    },
    update: (elapsed: number, dt: number) => {
      for (let i = 0; i < visuals.length; i++) {
        const v = visuals[i];
        if (v.collected) continue;
        const phase = i * 0.9;
        v.model.position.y = 0.08 + Math.sin(elapsed * 2.4 + phase) * 0.06;
        v.model.rotation.y = v.item.rotY + elapsed * 0.75;
        const pulse = 0.92 + Math.sin(elapsed * 3.2 + phase) * 0.12;
        v.ring.scale.setScalar(pulse);
      }

      for (let i = activeBursts.length - 1; i >= 0; i--) {
        const b = activeBursts[i];
        b.age += dt;
        const t = Math.min(1, b.age / b.duration);
        for (let p = 0; p < b.puffs.length; p++) {
          const ang = (p / b.puffs.length) * Math.PI * 2 + t * 2.5;
          const rad = t * 1.15;
          b.puffs[p].position.set(
            Math.cos(ang) * rad,
            Math.sin(t * Math.PI) * 0.95,
            Math.sin(ang) * rad
          );
          b.puffs[p].scale.setScalar(Math.max(0.01, 1 - t));
        }
        if (t >= 1) {
          root.remove(b.group);
          activeBursts.splice(i, 1);
        }
      }
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
