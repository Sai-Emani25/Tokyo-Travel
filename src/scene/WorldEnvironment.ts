import * as THREE from 'three';
import {
  ANIME_PALETTE,
  createAwningTexture,
  createCrosswalkTexture,
  createManholeTexture,
  createPlasterWallTexture,
  createRoadSignTexture,
  createRoadTexture,
  createSlidingDoorTexture,
  createToonMaterial,
  createVendingPanelTexture,
} from './ToonMaterial';
import { addOutlinesToGroup } from './OutlineMesh';
import { WORLD_CONSTANTS, getRoadHeightAt } from '../game/worldLogic';

export interface WorldHandles {
  root: THREE.Group;
  setLighthouseLit: (lit: boolean) => void;
  triggerShrineBell: () => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

export function buildWorldEnvironment(anisotropy: number): WorldHandles {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared materials
  const plasterTex = track(createPlasterWallTexture('#f4efe6', anisotropy));
  const roadTex = track(createRoadTexture(anisotropy));
  const crosswalkTex = track(createCrosswalkTexture(anisotropy));
  const manholeTex = track(createManholeTexture(anisotropy));
  const doorTealTex = track(createSlidingDoorTexture('#5c7c89', anisotropy));
  const doorGoldTex = track(createSlidingDoorTexture('#f2b84b', anisotropy));
  const vendingTex = track(createVendingPanelTexture(anisotropy));
  const awningGoldTex = track(createAwningTexture('#f2b84b', '#fff8ee', anisotropy));
  const awningCafeTex = track(createAwningTexture('#4c7c93', '#fff8ee', anisotropy));
  const signCoastTex = track(createRoadSignTexture('COAST', '海岸通り', '#2b7a9b', '#ffffff', anisotropy));
  const signStopTex = track(createRoadSignTexture('STOP', '止まれ', '#d94e43', '#ffffff', anisotropy));

  const matCreamWall = track(createToonMaterial({ color: 0xffffff, map: plasterTex }));
  const matWarmWall = track(createToonMaterial({ color: 0xede2cf }));
  const matRoofSlate = track(createToonMaterial({ color: ANIME_PALETTE.slateRoof }));
  const matRoofWarm = track(createToonMaterial({ color: 0xb85f4c }));
  const matSidewalk = track(createToonMaterial({ color: ANIME_PALETTE.sidewalk }));
  const matPromenade = track(createToonMaterial({ color: 0xe6dfd3 }));
  const matCurb = track(createToonMaterial({ color: 0xb9b4ab }));
  const matWood = track(createToonMaterial({ color: ANIME_PALETTE.woodWarm }));
  const matMetal = track(createToonMaterial({ color: 0x7b8894 }));
  const matRailing = track(createToonMaterial({ color: ANIME_PALETTE.railingBlue }));
  const matPostboxRed = track(createToonMaterial({ color: ANIME_PALETTE.postboxRed }));
  const matGold = track(createToonMaterial({ color: ANIME_PALETTE.awningGold }));
  const matWhite = track(createToonMaterial({ color: 0xfbfaf6 }));
  const matDark = track(createToonMaterial({ color: 0x2c3440 }));
  const matGlass = track(createToonMaterial({ color: 0xa6dde8, emissive: 0x244954, emissiveIntensity: 0.25 }));
  const matTreeLeafA = track(createToonMaterial({ color: ANIME_PALETTE.foliageGreen }));
  const matTreeLeafB = track(createToonMaterial({ color: ANIME_PALETTE.foliageTeal }));
  const matCliff = track(createToonMaterial({ color: 0x7f8b8e }));
  const matHillGrass = track(createToonMaterial({ color: 0x74b588 }));
  const matAwningGold = track(createToonMaterial({ color: 0xffffff, map: awningGoldTex }));
  const matAwningCafe = track(createToonMaterial({ color: 0xffffff, map: awningCafeTex }));

  // =========================================================================
  // 1. SLOPED TERRAIN, ROAD, CROSSWALK, MANHOLE & COASTAL PROMENADE
  // =========================================================================
  const slopeLength = WORLD_CONSTANTS.SLOPE_START_Z - WORLD_CONSTANTS.SLOPE_END_Z; // 42m
  const slopeRise = WORLD_CONSTANTS.PROMENADE_Y; // 5.88m
  const slopeHyp = Math.hypot(slopeLength, slopeRise);
  const slopeAngle = Math.atan2(slopeRise, slopeLength); // ~7.97 deg
  const slopeMidZ = (WORLD_CONSTANTS.SLOPE_START_Z + WORLD_CONSTANTS.SLOPE_END_Z) / 2; // 5
  const slopeMidY = slopeRise / 2; // 2.94

  const roadMat = track(
    createToonMaterial({
      color: 0xffffff,
      map: roadTex,
    })
  );

  // Sloped asphalt road
  const roadGeo = track(new THREE.BoxGeometry(7.0, 0.3, slopeHyp));
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, slopeMidY - 0.15, slopeMidZ);
  roadMesh.rotation.x = slopeAngle;
  roadMesh.receiveShadow = true;
  roadMesh.userData.skipOutline = true;
  root.add(roadMesh);

  // Flat lower road apron (z = 26..30)
  const lowerApronMat = track(createToonMaterial({ color: ANIME_PALETTE.asphalt }));
  const lowerApron = new THREE.Mesh(track(new THREE.BoxGeometry(7.0, 0.3, 4.5)), lowerApronMat);
  lowerApron.position.set(0, -0.155, 28.25);
  lowerApron.receiveShadow = true;
  lowerApron.userData.skipOutline = true;
  root.add(lowerApron);

  // Sidewalks (left and right along slope, flush with Zone B at z = -16)
  const sidewalkW = 7.0;
  const swGeo = track(new THREE.BoxGeometry(sidewalkW, 0.44, slopeHyp));
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(swGeo, matSidewalk);
    sw.position.set(side * (3.5 + sidewalkW / 2), slopeMidY - 0.08, slopeMidZ);
    sw.rotation.x = slopeAngle;
    sw.receiveShadow = true;
    sw.userData.skipOutline = true;
    root.add(sw);

    // Curb edge strip with ink outline
    const curb = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.24, 0.18, slopeHyp)),
      matCurb
    );
    curb.position.set(side * 3.62, slopeMidY + 0.06, slopeMidZ);
    curb.rotation.x = slopeAngle;
    curb.receiveShadow = true;
    root.add(curb);
  }

  // Crosswalk decal on sloped road at z = 17.5 (offset +0.025 along slope normal)
  const crosswalkY = getRoadHeightAt(17.5);
  const crosswalkMat = track(
    createToonMaterial({
      color: 0xffffff,
      map: crosswalkTex,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const crosswalkMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(6.1, 2.4)), crosswalkMat);
  crosswalkMesh.position.set(0, crosswalkY + 0.028, 17.5);
  crosswalkMesh.rotation.x = -Math.PI / 2 + slopeAngle;
  crosswalkMesh.receiveShadow = true;
  crosswalkMesh.userData.skipOutline = true;
  root.add(crosswalkMesh);

  // Manhole cover on sloped road at x = 1.35, z = 11.5
  const manholeY = getRoadHeightAt(11.5);
  const manholeMat = track(
    createToonMaterial({
      color: 0xffffff,
      map: manholeTex,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const manholeMesh = new THREE.Mesh(track(new THREE.CircleGeometry(0.55, 16)), manholeMat);
  manholeMesh.position.set(1.35, manholeY + 0.032, 11.5);
  manholeMesh.rotation.x = -Math.PI / 2 + slopeAngle;
  manholeMesh.receiveShadow = true;
  manholeMesh.userData.skipOutline = true;
  root.add(manholeMesh);

  // Zone B: Coastal Overlook Promenade Deck (z from -16 to -33.6, x from -21 to +22)
  const promenadeGroup = new THREE.Group();
  const promGeo = track(new THREE.BoxGeometry(43, 7.6, 18.0));
  const promMesh = new THREE.Mesh(promGeo, matPromenade);
  promMesh.position.set(0.5, WORLD_CONSTANTS.PROMENADE_Y - 3.8, -24.8);
  promMesh.receiveShadow = true;
  promenadeGroup.add(promMesh);

  // Stone seawall trim along ocean edge
  const seawallTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(43.4, 0.45, 0.7)),
    matCurb
  );
  seawallTrim.position.set(0.5, WORLD_CONSTANTS.PROMENADE_Y - 0.12, -33.6);
  promenadeGroup.add(seawallTrim);

  // Outer hillside cliffs & grassy embankments behind Zone A houses
  // Left hillside split to keep Secret Bamboo Alley open at z = -3.2..+6.2
  const cliffLeftSouth = new THREE.Mesh(track(new THREE.BoxGeometry(26, 12, 23)), matHillGrass);
  cliffLeftSouth.position.set(-29.5, -1.0, 17.7);
  cliffLeftSouth.receiveShadow = true;
  cliffLeftSouth.userData.skipOutline = true;
  root.add(cliffLeftSouth);

  const cliffLeftNorth = new THREE.Mesh(track(new THREE.BoxGeometry(26, 12, 13)), matHillGrass);
  cliffLeftNorth.position.set(-29.5, -1.0, -9.7);
  cliffLeftNorth.receiveShadow = true;
  cliffLeftNorth.userData.skipOutline = true;
  root.add(cliffLeftNorth);

  const cliffLeftBack = new THREE.Mesh(track(new THREE.BoxGeometry(20, 12, 10)), matHillGrass);
  cliffLeftBack.position.set(-31.2, -1.0, 1.5);
  cliffLeftBack.receiveShadow = true;
  cliffLeftBack.userData.skipOutline = true;
  root.add(cliffLeftBack);

  // Right hillside kept south of East Crescent Sandy Beach (z >= 2.2)
  const cliffRight = new THREE.Mesh(track(new THREE.BoxGeometry(22, 12, 27)), matHillGrass);
  cliffRight.position.set(28, -1.0, 15.7);
  cliffRight.receiveShadow = true;
  cliffRight.userData.skipOutline = true;
  root.add(cliffRight);

  const cliffUnder = new THREE.Mesh(track(new THREE.BoxGeometry(44, 9, 46)), matCliff);
  cliffUnder.position.set(-1.5, -5.4, 7);
  cliffUnder.userData.skipOutline = true;
  root.add(cliffUnder);

  addOutlinesToGroup(promenadeGroup, 0.025);
  root.add(promenadeGroup);

  // =========================================================================
  // 2. METAL SAFETY RAILINGS ALONG COASTAL OVERLOOK
  // =========================================================================
  const railingsGroup = new THREE.Group();
  const buildRailingSegment = (x1: number, z1: number, x2: number, z2: number, y: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const seg = new THREE.Group();
    seg.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    seg.rotation.y = angle;

    const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.08, len)), matRailing);
    topBar.position.y = 1.05;
    topBar.castShadow = true;
    seg.add(topBar);

    const midBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.05, len)), matRailing);
    midBar.position.y = 0.56;
    seg.add(midBar);

    const postCount = Math.max(2, Math.round(len / 2.4) + 1);
    const postGeo = track(new THREE.BoxGeometry(0.09, 1.1, 0.09));
    for (let i = 0; i < postCount; i++) {
      const pz = -len / 2 + (i / (postCount - 1)) * len;
      const post = new THREE.Mesh(postGeo, matRailing);
      post.position.set(0, 0.55, pz);
      post.castShadow = true;
      seg.add(post);
    }
    railingsGroup.add(seg);
  };

  const pY = WORLD_CONSTANTS.PROMENADE_Y;
  // North oceanfront railing
  buildRailingSegment(-20.2, -33.4, 21.3, -33.4, pY);
  // East cliff railing (open gate at z = -26.2..-22.2 for Beach Stairs)
  buildRailingSegment(21.3, -33.4, 21.3, -26.2, pY);
  buildRailingSegment(21.3, -22.2, 21.3, -16.0, pY);
  // West cliff railing (open gate at z = -30.5..-21.2 for Sunset Lighthouse Point)
  buildRailingSegment(-20.2, -33.4, -20.2, -30.5, pY);
  buildRailingSegment(-20.2, -21.2, -20.2, -16.0, pY);
  addOutlinesToGroup(railingsGroup, 0.018);
  root.add(railingsGroup);

  // =========================================================================
  // 3. ZONE A BUILDINGS (JAPANESE HOUSES & YELLOW-AWNING STOREFRONT)
  // =========================================================================
  const buildingsGroup = new THREE.Group();

  const createHouseOrShop = (opts: {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    facingRight: boolean;
    roofColor: THREE.Material;
    hasYellowAwning?: boolean;
    doorTex?: THREE.CanvasTexture;
    signColor?: THREE.Material;
  }) => {
    const g = new THREE.Group();
    const baseY = getRoadHeightAt(opts.z) + WORLD_CONSTANTS.SIDEWALK_STEP - 0.35;
    g.position.set(opts.x, baseY, opts.z);
    g.rotation.y = opts.facingRight ? Math.PI / 2 : -Math.PI / 2;

    // 1. Primary silhouette: 2-story plaster body
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(opts.w, opts.h, opts.d)), matCreamWall);
    body.position.y = opts.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // 2. Pitched gable/hipped roof
    const roof = new THREE.Mesh(
      track(new THREE.ConeGeometry(Math.max(opts.w, opts.d) * 0.78, 1.9, 4)),
      opts.roofColor
    );
    roof.position.y = opts.h + 0.95;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(opts.w / Math.max(opts.w, opts.d), 1, opts.d / Math.max(opts.w, opts.d));
    roof.castShadow = true;
    g.add(roof);

    // Roof eaves overhang
    const eaves = new THREE.Mesh(
      track(new THREE.BoxGeometry(opts.w + 0.55, 0.16, opts.d + 0.55)),
      matDark
    );
    eaves.position.y = opts.h + 0.04;
    g.add(eaves);

    // 3. Sliding door storefront / entrance on front (+Z in local space)
    const doorMat = track(
      createToonMaterial({
        color: 0xffffff,
        map: opts.doorTex || doorTealTex,
      })
    );
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 2.2, 0.12)), doorMat);
    door.position.set(0, 1.35, opts.d / 2 + 0.03);
    g.add(door);

    // 4. Upper-floor windows & balcony with railing
    for (const wx of [-opts.w * 0.24, opts.w * 0.24]) {
      const winFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.15, 0.12)), matWood);
      winFrame.position.set(wx, opts.h * 0.72, opts.d / 2 + 0.03);
      g.add(winFrame);

      const winPane = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.95, 0.14)), matGlass);
      winPane.position.set(wx, opts.h * 0.72, opts.d / 2 + 0.04);
      g.add(winPane);
    }

    // Balcony ledge
    const balcFloor = new THREE.Mesh(track(new THREE.BoxGeometry(opts.w * 0.75, 0.14, 0.75)), matWarmWall);
    balcFloor.position.set(0, opts.h * 0.53, opts.d / 2 + 0.35);
    balcFloor.castShadow = true;
    g.add(balcFloor);

    const balcRail = new THREE.Mesh(track(new THREE.BoxGeometry(opts.w * 0.75, 0.65, 0.07)), matMetal);
    balcRail.position.set(0, opts.h * 0.53 + 0.38, opts.d / 2 + 0.69);
    g.add(balcRail);

    // 5. Outdoor AC unit mounted on wall
    const acBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.58, 0.38)), matWhite);
    acBox.position.set(opts.w * 0.34, opts.h * 0.56, opts.d / 2 + 0.2);
    acBox.castShadow = true;
    g.add(acBox);

    const acFan = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12)), matDark);
    acFan.rotation.x = Math.PI / 2;
    acFan.position.set(opts.w * 0.34 - 0.12, opts.h * 0.56, opts.d / 2 + 0.4);
    g.add(acFan);

    // 6. Optional Golden-Yellow Shop Awning
    if (opts.hasYellowAwning) {
      const awning = new THREE.Mesh(
        track(new THREE.BoxGeometry(opts.w * 0.92, 0.18, 1.45)),
        matAwningGold
      );
      awning.position.set(0, 2.85, opts.d / 2 + 0.68);
      awning.rotation.x = 0.28;
      awning.castShadow = true;
      g.add(awning);

      // Vertical shop signboard
      const sign = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.28, 1.5, 0.55)),
        opts.signColor || matGold
      );
      sign.position.set(-opts.w * 0.48, 3.3, opts.d / 2 + 0.4);
      g.add(sign);
    }

    buildingsGroup.add(g);
  };

  // West hillside street buildings (x = -13.6, facing +X toward street)
  createHouseOrShop({
    x: -13.6,
    z: 19.5,
    w: 7.4,
    h: 5.8,
    d: 6.8,
    facingRight: true,
    roofColor: matRoofSlate,
  });
  createHouseOrShop({
    x: -13.6,
    z: 10.6,
    w: 7.8,
    h: 6.0,
    d: 6.8,
    facingRight: true,
    roofColor: matRoofWarm,
    hasYellowAwning: true,
    doorTex: doorGoldTex,
  });
  createHouseOrShop({
    x: -13.6,
    z: -7.5,
    w: 8.2,
    h: 6.2,
    d: 6.8,
    facingRight: true,
    roofColor: matRoofSlate,
  });

  // East hillside street buildings (x = +13.6, facing -X toward street)
  createHouseOrShop({
    x: 13.6,
    z: 18.0,
    w: 7.4,
    h: 5.9,
    d: 6.8,
    facingRight: false,
    roofColor: matRoofWarm,
  });
  createHouseOrShop({
    x: 13.6,
    z: 8.5,
    w: 7.2,
    h: 5.7,
    d: 6.8,
    facingRight: false,
    roofColor: matRoofSlate,
  });
  createHouseOrShop({
    x: 13.6,
    z: -8.5,
    w: 7.8,
    h: 6.0,
    d: 6.8,
    facingRight: false,
    roofColor: matRoofSlate,
    hasYellowAwning: true,
    doorTex: doorGoldTex,
  });

  addOutlinesToGroup(buildingsGroup, 0.028);
  root.add(buildingsGroup);

  // =========================================================================
  // 4. PEDESTRIAN OVERPASS BRIDGE WITH WALKABLE STAIRS (z = 0)
  // =========================================================================
  const overpassGroup = new THREE.Group();
  const deckY = WORLD_CONSTANTS.OVERPASS_DECK_Y;

  // Main deck spanning x from -8.3 to +8.3
  const bridgeDeck = new THREE.Mesh(track(new THREE.BoxGeometry(16.6, 0.36, 2.7)), matPromenade);
  bridgeDeck.position.set(0, deckY - 0.18, 0);
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;
  overpassGroup.add(bridgeDeck);

  // Bridge side safety railings
  const bridgeRailN = new THREE.Mesh(track(new THREE.BoxGeometry(16.6, 1.0, 0.1)), matRailing);
  bridgeRailN.position.set(0, deckY + 0.5, -1.3);
  bridgeRailN.castShadow = true;
  overpassGroup.add(bridgeRailN);

  const bridgeRailS = new THREE.Mesh(track(new THREE.BoxGeometry(12.2, 1.0, 0.1)), matRailing);
  bridgeRailS.position.set(0, deckY + 0.5, 1.3);
  bridgeRailS.castShadow = true;
  overpassGroup.add(bridgeRailS);

  // Support pillars on sidewalks (leaving road clear!)
  const pillarBaseY = getRoadHeightAt(0) + WORLD_CONSTANTS.SIDEWALK_STEP;
  const pillarH = deckY - pillarBaseY;
  const pillarGeo = track(new THREE.CylinderGeometry(0.24, 0.28, pillarH, 10));
  for (const px of [-8.65, 8.65]) {
    for (const pz of [-1.2, 1.2]) {
      const pil = new THREE.Mesh(pillarGeo, matMetal);
      pil.position.set(px, pillarBaseY + pillarH / 2, pz);
      pil.castShadow = true;
      overpassGroup.add(pil);
    }
  }

  // Walkable staircases on West (x = -7.2) and East (x = +7.2) from z = 9.1 up to z = 1.35
  const stairBotY = getRoadHeightAt(WORLD_CONSTANTS.OVERPASS_STAIR_Z_BOTTOM) + WORLD_CONSTANTS.SIDEWALK_STEP;
  const stairSteps = 18;
  const stepWidth = 2.2;
  const zTop = WORLD_CONSTANTS.OVERPASS_STAIR_Z_TOP;
  const zBot = WORLD_CONSTANTS.OVERPASS_STAIR_Z_BOTTOM;
  const stepDepth = (zBot - zTop) / stairSteps;
  const stepRise = (deckY - stairBotY) / stairSteps;

  for (const sx of [-7.2, 7.2]) {
    for (let i = 0; i < stairSteps; i++) {
      const sy = stairBotY + (i + 0.5) * stepRise;
      const sz = zBot - (i + 0.5) * stepDepth;
      const step = new THREE.Mesh(
        track(new THREE.BoxGeometry(stepWidth, stepRise + 0.14, stepDepth + 0.08)),
        matCurb
      );
      step.position.set(sx, sy - 0.05, sz);
      step.castShadow = true;
      step.receiveShadow = true;
      overpassGroup.add(step);
    }

    // Sloped stair handrails
    const runLen = Math.hypot(zBot - zTop, deckY - stairBotY);
    const stairPitch = Math.atan2(deckY - stairBotY, zBot - zTop);
    for (const rx of [sx - stepWidth / 2, sx + stepWidth / 2]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.09, runLen)), matRailing);
      rail.position.set(rx, (stairBotY + deckY) / 2 + 0.92, (zBot + zTop) / 2);
      rail.rotation.x = stairPitch;
      overpassGroup.add(rail);
    }
  }

  addOutlinesToGroup(overpassGroup, 0.024);
  root.add(overpassGroup);

  // =========================================================================
  // 5. JAPANESE STREET PROPS (VENDING MACHINES, RED POSTBOX, POLES, SIGNS)
  // =========================================================================
  const propsGroup = new THREE.Group();

  // Vending machine helper (composite 5-part group)
  const createVendingMachine = (x: number, z: number, rotY: number) => {
    const vm = new THREE.Group();
    const y = getRoadHeightAt(z) + WORLD_CONSTANTS.SIDEWALK_STEP;
    vm.position.set(x, y, z);
    vm.rotation.y = rotY;

    const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 2.05, 0.8)), matWhite);
    body.position.y = 1.025;
    body.castShadow = true;
    vm.add(body);

    const panelMat = track(
      createToonMaterial({
        color: 0xffffff,
        map: vendingTex,
        emissive: 0x8adcf0,
        emissiveMap: vendingTex,
        emissiveIntensity: 0.45,
      })
    );
    const panel = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 1.45)), panelMat);
    panel.position.set(0, 1.15, 0.41);
    panel.userData.skipOutline = true;
    vm.add(panel);

    const sideAccent = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.22, 0.82)), matRailing);
    sideAccent.position.y = 1.96;
    vm.add(sideAccent);

    propsGroup.add(vm);
  };

  createVendingMachine(-9.25, 12.9, Math.PI / 2);
  createVendingMachine(9.25, -6.9, -Math.PI / 2);

  // Vermilion Red Postbox (x = 5.5, z = 16.0)
  {
    const pb = new THREE.Group();
    const y = getRoadHeightAt(16.0) + WORLD_CONSTANTS.SIDEWALK_STEP;
    pb.position.set(5.5, y, 16.0);

    const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.28, 0.55, 12)), matDark);
    ped.position.y = 0.275;
    ped.castShadow = true;
    pb.add(ped);

    const cyl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 14)), matPostboxRed);
    cyl.position.y = 0.95;
    cyl.castShadow = true;
    pb.add(cyl);

    const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)), matPostboxRed);
    cap.position.y = 1.375;
    cap.castShadow = true;
    pb.add(cap);

    const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.1, 0.16)), matPostboxRed);
    visor.position.set(-0.28, 1.18, 0);
    pb.add(visor);

    propsGroup.add(pb);
  }

  // Road Signs
  const createRoadSign = (x: number, z: number, tex: THREE.CanvasTexture, rotY: number) => {
    const sg = new THREE.Group();
    const y = getRoadHeightAt(z) + WORLD_CONSTANTS.SIDEWALK_STEP;
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;

    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.05, 2.4, 8)), matMetal);
    pole.position.y = 1.2;
    pole.castShadow = true;
    sg.add(pole);

    const boardMat = track(createToonMaterial({ color: 0xffffff, map: tex }));
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.75, 0.06)), boardMat);
    board.position.y = 2.35;
    board.castShadow = true;
    sg.add(board);

    propsGroup.add(sg);
  };

  createRoadSign(-4.1, 15.8, signCoastTex, 0.25);
  createRoadSign(4.2, 7.5, signStopTex, -0.3);

  // Utility Poles with overhead catenary wires
  const poleCoords: Array<[number, number]> = [
    [-4.15, 19.0],
    [-4.15, 6.0],
    [-4.15, -9.0],
    [4.15, 12.0],
    [4.15, -4.0],
  ];
  const poleTips: THREE.Vector3[] = [];
  for (const [px, pz] of poleCoords) {
    const pg = new THREE.Group();
    const y = getRoadHeightAt(pz) + WORLD_CONSTANTS.SIDEWALK_STEP;
    pg.position.set(px, y, pz);

    const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.15, 6.0, 8)), matDark);
    shaft.position.y = 3.0;
    shaft.castShadow = true;
    pg.add(shaft);

    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.1, 0.1)), matMetal);
    arm.position.y = 5.65;
    pg.add(arm);

    const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 10)), matMetal);
    drum.position.set(px < 0 ? -0.3 : 0.3, 4.65, 0);
    pg.add(drum);

    propsGroup.add(pg);
    poleTips.push(new THREE.Vector3(px, y + 5.7, pz));
  }

  // Catenary power wires between poles
  const wireMat = track(new THREE.MeshBasicMaterial({ color: ANIME_PALETTE.ink }));
  const wirePairs: Array<[number, number]> = [
    [0, 1],
    [1, 2],
    [3, 4],
    [1, 3],
    [2, 4],
  ];
  for (const [aIdx, bIdx] of wirePairs) {
    for (const offset of [-0.45, 0.45]) {
      const a = poleTips[aIdx].clone().add(new THREE.Vector3(offset, 0, 0));
      const b = poleTips[bIdx].clone().add(new THREE.Vector3(offset, 0, 0));
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.75;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const tube = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 14, 0.022, 5, false)), wireMat);
      tube.userData.skipOutline = true;
      root.add(tube);
    }
  }

  addOutlinesToGroup(propsGroup, 0.02);
  root.add(propsGroup);

  // =========================================================================
  // 6. ZONE B: HARBOR CAFE EXTERIOR, TABLES, PARASOLS & TREES
  // =========================================================================
  const cafeGroup = new THREE.Group();

  // Main Cafe Building
  const cafeBody = new THREE.Mesh(track(new THREE.BoxGeometry(8.8, 4.4, 7.6)), matCreamWall);
  cafeBody.position.set(-15.2, pY + 2.2, -23.2);
  cafeBody.castShadow = true;
  cafeBody.receiveShadow = true;
  cafeGroup.add(cafeBody);

  const cafeRoof = new THREE.Mesh(track(new THREE.ConeGeometry(6.6, 1.9, 4)), matRoofSlate);
  cafeRoof.position.set(-15.2, pY + 5.3, -23.2);
  cafeRoof.rotation.y = Math.PI / 4;
  cafeRoof.castShadow = true;
  cafeGroup.add(cafeRoof);

  // Cafe awning over serving counter (elevated for clear third-person camera sightlines)
  const cafeAwning = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.16, 6.2)), matAwningCafe);
  cafeAwning.position.set(-9.2, pY + 3.55, -23.2);
  cafeAwning.rotation.z = -0.22;
  cafeAwning.castShadow = true;
  cafeGroup.add(cafeAwning);

  // Serving counter where Chef Sato wipes the counter (in front of Sato at x = -8.4)
  const counterBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.05, 4.6)), matWood);
  counterBase.position.set(-8.4, pY + 0.525, -23.2);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  cafeGroup.add(counterBase);

  const counterTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.12, 4.8)), matWhite);
  counterTop.position.set(-8.4, pY + 1.08, -23.2);
  cafeGroup.add(counterTop);

  // Espresso / cup prop on counter
  const espresso = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.48, 0.52)), matPostboxRed);
  espresso.position.set(-8.35, pY + 1.38, -21.8);
  cafeGroup.add(espresso);

  // Cafe sign board
  const cafeSign = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.78, 3.6)), matGold);
  cafeSign.position.set(-10.65, pY + 4.05, -23.2);
  cafeGroup.add(cafeSign);

  // Two Outdoor Wooden Tables + Benches + Parasols
  for (const tz of [-24.1, -20.1]) {
    const tx = -5.5;
    const tableTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.1, 1.4)), matWood);
    tableTop.position.set(tx, pY + 0.78, tz);
    tableTop.castShadow = true;
    cafeGroup.add(tableTop);

    const tableLeg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.16, 0.75, 8)), matDark);
    tableLeg.position.set(tx, pY + 0.375, tz);
    cafeGroup.add(tableLeg);

    for (const bx of [tx - 0.95, tx + 0.95]) {
      const bench = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.44, 1.25)), matWood);
      bench.position.set(bx, pY + 0.22, tz);
      bench.castShadow = true;
      cafeGroup.add(bench);
    }

    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 8)), matWood);
    pole.position.set(tx, pY + 2.1, tz);
    cafeGroup.add(pole);

    const parasol = new THREE.Mesh(track(new THREE.ConeGeometry(1.45, 0.58, 8)), matAwningGold);
    parasol.position.set(tx, pY + 3.55, tz);
    parasol.castShadow = true;
    cafeGroup.add(parasol);
  }

  addOutlinesToGroup(cafeGroup, 0.024);
  root.add(cafeGroup);

  // Stylized Trees along Promenade & Hillside
  const treesGroup = new THREE.Group();
  const buildTree = (x: number, y: number, z: number, scale = 1) => {
    const t = new THREE.Group();
    t.position.set(x, y, z);
    t.scale.setScalar(scale);

    const planter = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.45, 1.5)), matCurb);
    planter.position.y = 0.225;
    planter.castShadow = true;
    t.add(planter);

    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.25, 2.0, 8)), matWood);
    trunk.position.y = 1.2;
    trunk.castShadow = true;
    t.add(trunk);

    const crownA = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1.1, 1)), matTreeLeafA);
    crownA.position.set(0, 2.6, 0);
    crownA.castShadow = true;
    t.add(crownA);

    const crownB = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.8, 1)), matTreeLeafB);
    crownB.position.set(0.65, 2.25, 0.35);
    crownB.castShadow = true;
    t.add(crownB);

    treesGroup.add(t);
  };

  buildTree(-15.8, pY, -30.8, 1.05);
  buildTree(16.8, pY, -21.2, 1.0);
  buildTree(-13.5, 1.6, 25.0, 1.15);
  buildTree(13.5, 1.6, 25.0, 1.1);
  addOutlinesToGroup(treesGroup, 0.026);
  root.add(treesGroup);

  // =========================================================================
  // 7. ZONE C: EAST BEACH STAIRS, CRESCENT SANDY BEACH & NORTH TIDEPOOL BEACH
  // =========================================================================
  const beachGroup = new THREE.Group();
  const matSand = track(createToonMaterial({ color: 0xedd9b4 }));
  const matWetSand = track(createToonMaterial({ color: 0xd9bf94 }));
  const matBamboo = track(createToonMaterial({ color: 0x65a86b }));
  const matMossStone = track(createToonMaterial({ color: 0x9aa49e }));

  // Wooden Beach Stairs descending from East Promenade (x=21.3, y=5.88) to Sand (x=29.0, y=-0.35)
  const bStairSteps = 16;
  const bxTop = WORLD_CONSTANTS.BEACH_STAIR_X_TOP;
  const bxBot = WORLD_CONSTANTS.BEACH_STAIR_X_BOT;
  const bStepRun = (bxBot - bxTop) / bStairSteps;
  const bStepDrop = (pY - WORLD_CONSTANTS.BEACH_BASE_Y) / bStairSteps;
  const bCenterZ = (WORLD_CONSTANTS.BEACH_STAIR_Z_MIN + WORLD_CONSTANTS.BEACH_STAIR_Z_MAX) * 0.5;
  const bStairWidth = WORLD_CONSTANTS.BEACH_STAIR_Z_MAX - WORLD_CONSTANTS.BEACH_STAIR_Z_MIN;

  for (let i = 0; i < bStairSteps; i++) {
    const sx = bxTop + (i + 0.5) * bStepRun;
    const sy = pY - (i + 0.5) * bStepDrop;
    const step = new THREE.Mesh(
      track(new THREE.BoxGeometry(bStepRun + 0.14, bStepDrop + 0.18, bStairWidth)),
      matWood
    );
    step.position.set(sx, sy - 0.06, bCenterZ);
    step.castShadow = true;
    step.receiveShadow = true;
    beachGroup.add(step);
  }

  // Beach stair stringers & safety rails
  const bRunLen = Math.hypot(bxBot - bxTop, pY - WORLD_CONSTANTS.BEACH_BASE_Y);
  const bPitch = Math.atan2(pY - WORLD_CONSTANTS.BEACH_BASE_Y, bxBot - bxTop);
  for (const rz of [WORLD_CONSTANTS.BEACH_STAIR_Z_MIN + 0.08, WORLD_CONSTANTS.BEACH_STAIR_Z_MAX - 0.08]) {
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(bRunLen, 0.09, 0.09)), matRailing);
    rail.position.set((bxTop + bxBot) * 0.5, (pY + WORLD_CONSTANTS.BEACH_BASE_Y) * 0.5 + 0.92, rz);
    rail.rotation.z = -bPitch;
    beachGroup.add(rail);

    for (const frac of [0.1, 0.5, 0.9]) {
      const px = bxTop + (bxBot - bxTop) * frac;
      const py = pY + (WORLD_CONSTANTS.BEACH_BASE_Y - pY) * frac;
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.0, 0.1)), matRailing);
      post.position.set(px, py + 0.48, rz);
      beachGroup.add(post);
    }
  }

  // Sloped Sandy Beach Mesh matching getBeachHeightAt(x, z) and tapering smoothly under sea level (-1.6)
  const sandCols = 34;
  const sandRows = 30;
  const sandGeo = track(new THREE.PlaneGeometry(58, 46, sandCols, sandRows));
  sandGeo.rotateX(-Math.PI / 2);
  const posAttr = sandGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + 14.0; // X spans -15..+43
    const wz = posAttr.getZ(i) - 20.5; // Z spans -43.5..+2.5
    posAttr.setX(i, wx);
    posAttr.setZ(i, wz);
    let sy = WORLD_CONSTANTS.BEACH_BASE_Y;
    const ns = wz < -34.0 ? Math.min(1.85, (-34.0 - wz) / 7.5) : 0;
    const es = wx > 35.5 ? Math.min(1.85, (wx - 35.5) / 6.5) : 0;
    const shoreDrop = Math.hypot(ns, es);
    if (shoreDrop > 0) {
      sy = WORLD_CONSTANTS.BEACH_BASE_Y - Math.min(1.65, shoreDrop * 0.9);
    }
    // Slight dune rise near south cove retaining wall
    if (wx > 22 && wz > -2 && es < 0.8) {
      sy += 0.15 * Math.min(1, (wz + 2) / 4);
    }
    posAttr.setY(i, sy);
  }
  sandGeo.computeVertexNormals();
  const sandMesh = new THREE.Mesh(sandGeo, matSand);
  sandMesh.receiveShadow = true;
  sandMesh.userData.skipOutline = true;
  root.add(sandMesh);

  // Under-sand sub-bed kept tucked safely beneath sea floor
  const sandBase = new THREE.Mesh(track(new THREE.BoxGeometry(51, 1.4, 38)), matWetSand);
  sandBase.position.set(11.5, -1.75, -17.5);
  sandBase.userData.skipOutline = true;
  root.add(sandBase);

  // Retaining stone wall framing South edge of Crescent Beach (z = +2.2)
  const coveWall = new THREE.Mesh(track(new THREE.BoxGeometry(20.5, 4.2, 1.2)), matCliff);
  coveWall.position.set(27.5, 1.4, 2.3);
  beachGroup.add(coveWall);

  // Wooden Surf & Snack Shack (matches beach_shack collider at x=26.3, z=-13.4)
  const shack = new THREE.Group();
  shack.position.set(26.3, WORLD_CONSTANTS.BEACH_BASE_Y, -13.4);
  const shackBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 2.5, 2.6)), matWood);
  shackBody.position.y = 1.25;
  shackBody.castShadow = true;
  shack.add(shackBody);
  const shackRoof = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 0.22, 3.2)), matAwningCafe);
  shackRoof.position.y = 2.6;
  shackRoof.rotation.z = -0.15;
  shackRoof.castShadow = true;
  shack.add(shackRoof);
  const surfboard = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.24, 1.4, 4, 8)), matGold);
  surfboard.scale.set(0.35, 1, 1);
  surfboard.position.set(1.36, 1.0, 0.2);
  surfboard.rotation.z = 0.22;
  shack.add(surfboard);
  beachGroup.add(shack);

  // Striped Beach Umbrella + Beach Towel beside Kaito
  const umbrella = new THREE.Group();
  umbrella.position.set(30.4, WORLD_CONSTANTS.BEACH_BASE_Y, -24.2);
  const uPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 8)), matWhite);
  uPole.position.y = 1.15;
  umbrella.add(uPole);
  const uCanopy = new THREE.Mesh(track(new THREE.ConeGeometry(1.45, 0.55, 8)), matAwningGold);
  uCanopy.position.y = 2.35;
  uCanopy.castShadow = true;
  umbrella.add(uCanopy);
  beachGroup.add(umbrella);

  // Coastal Boulders matching beach_rock_1, beach_rock_2, beach_rock_3
  const rockDefs = [
    { x: 34.6, z: -27.2, s: 1.25, rot: 0.4 },
    { x: 31.9, z: -6.1, s: 1.15, rot: 1.8 },
    { x: -8.0, z: -38.1, s: 1.18, rot: 2.5 },
  ];
  for (const r of rockDefs) {
    const rock = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.15 * r.s, 0)), matCliff);
    rock.position.set(r.x, WORLD_CONSTANTS.BEACH_BASE_Y + 0.35, r.z);
    rock.scale.set(1.15, 0.8, 1.0);
    rock.rotation.y = r.rot;
    rock.castShadow = true;
    beachGroup.add(rock);
  }

  // Driftwood log near cove tide line
  const driftLog = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.28, 3.2, 8)), matWood);
  driftLog.rotation.z = Math.PI / 2;
  driftLog.rotation.y = 0.35;
  driftLog.position.set(24.2, WORLD_CONSTANTS.BEACH_BASE_Y + 0.16, -30.5);
  driftLog.castShadow = true;
  beachGroup.add(driftLog);

  addOutlinesToGroup(beachGroup, 0.022);
  root.add(beachGroup);

  // =========================================================================
  // 8. ZONE D: WEST SUNSET LIGHTHOUSE POINT & SHIOKAZE LIGHTHOUSE
  // =========================================================================
  const lighthouseCapeGroup = new THREE.Group();

  // Stone headland deck connected to West Promenade at x = -20.2
  const capeDeck = new THREE.Mesh(track(new THREE.BoxGeometry(17.8, 7.6, 16.0)), matPromenade);
  capeDeck.position.set(-29.1, pY - 3.8, -25.6);
  capeDeck.receiveShadow = true;
  lighthouseCapeGroup.add(capeDeck);

  const capeTrim = new THREE.Mesh(track(new THREE.BoxGeometry(18.1, 0.45, 16.3)), matCurb);
  capeTrim.position.set(-29.1, pY - 0.12, -25.6);
  lighthouseCapeGroup.add(capeTrim);

  // Cape safety railings around outer perimeter
  const capeRailGroup = new THREE.Group();
  const buildCapeRail = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const seg = new THREE.Group();
    seg.position.set((x1 + x2) / 2, pY, (z1 + z2) / 2);
    seg.rotation.y = angle;
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.08, len)), matRailing);
    bar.position.y = 1.05;
    seg.add(bar);
    const mid = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.05, len)), matRailing);
    mid.position.y = 0.56;
    seg.add(mid);
    const posts = Math.max(2, Math.round(len / 2.4) + 1);
    for (let i = 0; i < posts; i++) {
      const p = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 1.1, 0.09)), matRailing);
      p.position.set(0, 0.55, -len / 2 + (i / (posts - 1)) * len);
      seg.add(p);
    }
    capeRailGroup.add(seg);
  };
  buildCapeRail(-37.5, -33.2, -20.2, -33.2);
  buildCapeRail(-37.5, -33.2, -37.5, -18.0);
  buildCapeRail(-37.5, -18.0, -20.2, -18.0);
  addOutlinesToGroup(capeRailGroup, 0.018);
  root.add(capeRailGroup);

  // Keeper wooden bench (matches lighthouse_bench at x=-26.1, z=-29.9)
  const keeperBench = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 0.48, 0.85)), matWood);
  keeperBench.position.set(-26.1, pY + 0.24, -29.9);
  keeperBench.castShadow = true;
  lighthouseCapeGroup.add(keeperBench);

  // Composite Shiokaze Lighthouse at (-33.5, pY, -29.0)
  const lh = new THREE.Group();
  lh.position.set(-33.5, pY, -29.0);

  const lhBase = new THREE.Mesh(track(new THREE.CylinderGeometry(2.05, 2.35, 1.1, 8)), matCurb);
  lhBase.position.y = 0.55;
  lhBase.castShadow = true;
  lh.add(lhBase);

  const stripeHeights = [2.4, 2.2, 2.2, 1.8];
  const stripeRadii: Array<[number, number]> = [
    [1.55, 1.82],
    [1.36, 1.55],
    [1.18, 1.36],
    [1.04, 1.18],
  ];
  let lhY = 1.1;
  for (let s = 0; s < stripeHeights.length; s++) {
    const h = stripeHeights[s];
    const [rTop, rBot] = stripeRadii[s];
    const seg = new THREE.Mesh(
      track(new THREE.CylinderGeometry(rTop, rBot, h, 14)),
      s % 2 === 0 ? matWhite : matPostboxRed
    );
    seg.position.y = lhY + h / 2;
    seg.castShadow = true;
    lh.add(seg);
    lhY += h;
  }

  // Lighthouse door facing +X toward Taro
  const lhDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 1.75, 0.95)), matRailing);
  lhDoor.position.set(1.88, 1.45, 0);
  lh.add(lhDoor);

  // Gallery deck + circular railing
  const lhDeck = new THREE.Mesh(track(new THREE.CylinderGeometry(1.75, 1.65, 0.28, 14)), matDark);
  lhDeck.position.y = lhY + 0.14;
  lh.add(lhDeck);

  const lhDeckRail = new THREE.Mesh(track(new THREE.TorusGeometry(1.65, 0.055, 6, 18)), matRailing);
  lhDeckRail.rotation.x = Math.PI / 2;
  lhDeckRail.position.y = lhY + 0.72;
  lh.add(lhDeckRail);

  // Lantern core (glows brighter when lit)
  const lhLanternMat = track(
    createToonMaterial({
      color: 0xffe48a,
      emissive: 0xf2b84b,
      emissiveIntensity: 0.35,
    })
  );
  const lhLantern = new THREE.Mesh(track(new THREE.CylinderGeometry(0.88, 0.88, 1.45, 12)), lhLanternMat);
  lhLantern.position.y = lhY + 1.0;
  lh.add(lhLantern);

  const lhCap = new THREE.Mesh(track(new THREE.ConeGeometry(1.22, 1.1, 12)), matPostboxRed);
  lhCap.position.y = lhY + 2.25;
  lhCap.castShadow = true;
  lh.add(lhCap);

  // Rotating volumetric cel-shaded golden light beam (toggled ON by lighthouse_beacon quest/cutscene)
  const beaconPivot = new THREE.Group();
  beaconPivot.position.y = lhY + 1.05;
  beaconPivot.visible = false;

  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffe694,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  for (const dir of [1, -1]) {
    const beam = new THREE.Mesh(track(new THREE.ConeGeometry(2.6, 16.0, 12, 1, true)), beamMat);
    beam.rotation.z = dir * (Math.PI / 2);
    beam.position.x = dir * 8.4;
    beam.userData.skipOutline = true;
    beaconPivot.add(beam);
  }
  lh.add(beaconPivot);

  lighthouseCapeGroup.add(lh);
  addOutlinesToGroup(lighthouseCapeGroup, 0.025);
  root.add(lighthouseCapeGroup);

  // =========================================================================
  // 9. SECRET BAMBOO TORII ALLEY & INARI FOX SHRINE (x=-20.4..-10, z=-2.9..5.9)
  // =========================================================================
  const secretGroup = new THREE.Group();
  const sY = WORLD_CONSTANTS.SECRET_ALLEY_Y;

  // Flagstone courtyard & gentle entrance apron from West sidewalk
  const alleyFloor = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 0.5, 9.0)), matMossStone);
  alleyFloor.position.set(-15.5, sY - 0.25, 1.5);
  alleyFloor.receiveShadow = true;
  secretGroup.add(alleyFloor);

  // Stepping stone path down the center
  for (let st = 0; st < 6; st++) {
    const slab = new THREE.Mesh(track(new THREE.CylinderGeometry(0.62, 0.68, 0.1, 7)), matPromenade);
    slab.position.set(-10.8 - st * 1.35, sY + 0.03, 1.5 + (st % 2 === 0 ? 0.18 : -0.18));
    slab.receiveShadow = true;
    secretGroup.add(slab);
  }

  // Vermilion Torii Gate at x = -13.6, z = 1.5
  const torii = new THREE.Group();
  torii.position.set(-13.6, sY, 1.5);
  for (const tz of [-1.25, 1.25]) {
    const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.17, 3.3, 10)), matPostboxRed);
    pillar.position.set(0, 1.65, tz);
    pillar.castShadow = true;
    torii.add(pillar);
    const foot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.22, 0.35, 10)), matDark);
    foot.position.set(0, 0.175, tz);
    torii.add(foot);
  }
  const lowerLint = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.18, 3.1)), matPostboxRed);
  lowerLint.position.set(0, 2.55, 0);
  torii.add(lowerLint);
  const topLint = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.24, 3.85)), matPostboxRed);
  topLint.position.set(0, 3.25, 0);
  topLint.castShadow = true;
  torii.add(topLint);
  const capLint = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.12, 4.0)), matDark);
  capLint.position.set(0, 3.42, 0);
  torii.add(capLint);
  secretGroup.add(torii);

  // Bamboo Stalks flanking North, South & Back of alley
  const bambooCoords: Array<[number, number, number]> = [
    [-11.2, -2.0, 4.6],
    [-12.6, -2.2, 5.2],
    [-15.2, -2.1, 4.9],
    [-17.4, -2.0, 5.5],
    [-19.5, -1.7, 5.0],
    [-11.4, 5.0, 4.8],
    [-13.8, 5.1, 5.4],
    [-16.4, 5.0, 4.7],
    [-18.8, 4.8, 5.3],
    [-20.4, 0.1, 5.4],
    [-20.4, 3.0, 5.1],
  ];
  for (const [bx, bz, bh] of bambooCoords) {
    const stalk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, bh, 7)), matBamboo);
    stalk.position.set(bx, sY + bh / 2, bz);
    stalk.castShadow = true;
    secretGroup.add(stalk);
    const tuft = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.55, 0)), matTreeLeafA);
    tuft.position.set(bx, sY + bh - 0.1, bz);
    secretGroup.add(tuft);
  }

  // Twin Stone Toro Lanterns with glowing warm core
  const matLanternGlow = track(
    createToonMaterial({ color: 0xf2b84b, emissive: 0xf2b84b, emissiveIntensity: 0.7 })
  );
  for (const lz of [-0.2, 3.2]) {
    const lan = new THREE.Group();
    lan.position.set(-16.8, sY, lz);
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.95, 0.36)), matCurb);
    post.position.y = 0.475;
    lan.add(post);
    const core = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.34, 0.28)), matLanternGlow);
    core.position.y = 1.12;
    lan.add(core);
    const hat = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 0.35, 4)), matDark);
    hat.rotation.y = Math.PI / 4;
    hat.position.y = 1.45;
    lan.add(hat);
    secretGroup.add(lan);
  }

  // Inari Fox Shrine at (-19.2, sY, 1.5) + Swinging Golden Bell
  const shrine = new THREE.Group();
  shrine.position.set(-19.2, sY, 1.5);
  const shrinePed = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.75, 1.5)), matCurb);
  shrinePed.position.y = 0.375;
  shrinePed.castShadow = true;
  shrine.add(shrinePed);
  const shrineHokora = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.95, 1.05)), matWood);
  shrineHokora.position.y = 1.22;
  shrine.add(shrineHokora);
  const shrineRoof = new THREE.Mesh(track(new THREE.ConeGeometry(1.05, 0.65, 4)), matPostboxRed);
  shrineRoof.rotation.y = Math.PI / 4;
  shrineRoof.position.y = 2.02;
  shrineRoof.castShadow = true;
  shrine.add(shrineRoof);

  // Twin stylized white guardian fox statues
  for (const fz of [-0.58, 0.58]) {
    const foxBody = new THREE.Mesh(track(new THREE.ConeGeometry(0.16, 0.42, 6)), matWhite);
    foxBody.position.set(0.55, 0.95, fz);
    shrine.add(foxBody);
    const foxHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 8, 8)), matWhite);
    foxHead.position.set(0.58, 1.22, fz);
    shrine.add(foxHead);
  }

  // Hanging golden bell pivot
  const shrineBellPivot = new THREE.Group();
  shrineBellPivot.position.set(0.62, 1.72, 0);
  const bellMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 10)), matGold);
  bellMesh.position.y = -0.22;
  shrineBellPivot.add(bellMesh);
  const ropeMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6)), matPostboxRed);
  ropeMesh.position.y = -0.52;
  shrineBellPivot.add(ropeMesh);
  shrine.add(shrineBellPivot);
  secretGroup.add(shrine);

  addOutlinesToGroup(secretGroup, 0.022);
  root.add(secretGroup);

  // =========================================================================
  // 10. CEL-SHADED SEA WITH ANIMATED WAVE SPARKLES & HARBOR FISHING BOATS
  // =========================================================================
  const seaMaterial = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color('#1975a8') },
        uMidColor: { value: new THREE.Color('#1f8ac0') },
        uHighlightColor: { value: new THREE.Color('#57b8df') },
        uFoamColor: { value: new THREE.Color('#ffffff') },
        uFogColor: { value: new THREE.Color(ANIME_PALETTE.fog) },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vWorldXZ;
        varying float vWave;
        varying float vFogDepth;

        void main() {
          vec3 pos = position;
          vec4 worldPos = modelMatrix * vec4(pos, 1.0);
          float wave = sin(worldPos.x * 0.28 + uTime * 1.3) * 0.14
                     + cos(worldPos.z * 0.34 - uTime * 1.1) * 0.12;
          pos.y += wave;
          worldPos = modelMatrix * vec4(pos, 1.0);
          vWorldXZ = worldPos.xz;
          vWave = wave;
          vec4 mvPos = viewMatrix * worldPos;
          vFogDepth = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uMidColor;
        uniform vec3 uHighlightColor;
        uniform vec3 uFoamColor;
        uniform vec3 uFogColor;
        varying vec2 vWorldXZ;
        varying float vWave;
        varying float vFogDepth;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          // Stepped cel-shaded wave bands
          float band = smoothstep(-0.18, 0.18, vWave);
          vec3 water = uMidColor;
          if (band < 0.35) water = uDeepColor;
          else if (band > 0.72) water = uHighlightColor;

          // Animated shoreline surf foam wrapping North Tidepool Beach, East Crescent Cove, and West Lighthouse Cape
          float northShoreFoam = step(abs(vWorldXZ.y + 40.4), 1.45 + sin(vWorldXZ.x * 0.75 + uTime * 2.1) * 0.4)
                               * step(-15.5, vWorldXZ.x) * step(vWorldXZ.x, 38.5);
          float eastShoreFoam = step(abs(vWorldXZ.x - 40.8), 1.45 + sin(vWorldXZ.y * 0.75 + uTime * 1.9) * 0.4)
                              * step(-40.5, vWorldXZ.y) * step(vWorldXZ.y, 2.5);
          float capeFoamN = step(abs(vWorldXZ.y + 33.8), 1.35 + sin(vWorldXZ.x * 0.8 + uTime * 2.0) * 0.35)
                          * step(-38.5, vWorldXZ.x) * step(vWorldXZ.x, -15.0);
          float capeFoamW = step(abs(vWorldXZ.x + 38.0), 1.35 + sin(vWorldXZ.y * 0.8 + uTime * 2.0) * 0.35)
                          * step(-34.5, vWorldXZ.y) * step(vWorldXZ.y, -17.5);
          float foamBand = clamp(northShoreFoam + eastShoreFoam + capeFoamN + capeFoamW, 0.0, 1.0);
          water = mix(water, uFoamColor, foamBand * 0.9);

          // Crisp anime specular wave sparkles
          vec2 grid = floor(vec2(vWorldXZ.x * 0.9 + uTime * 0.4, vWorldXZ.y * 1.4 - uTime * 0.25));
          vec2 cell = fract(vec2(vWorldXZ.x * 0.9 + uTime * 0.4, vWorldXZ.y * 1.4 - uTime * 0.25));
          float h = hash(grid);
          float twinkle = sin(uTime * 3.5 + h * 40.0) * 0.5 + 0.5;
          float sparkle = step(0.92, h) * step(0.35, twinkle)
                        * step(abs(cell.x - 0.5), 0.36) * step(abs(cell.y - 0.5), 0.1);
          water = mix(water, uFoamColor, sparkle);

          // Distance fog match
          float fogFactor = smoothstep(55.0, 175.0, vFogDepth);
          vec3 finalCol = mix(water, uFogColor, fogFactor);
          gl_FragColor = vec4(finalCol, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  );

  const seaGeo = track(new THREE.PlaneGeometry(360, 280, 72, 56));
  seaGeo.rotateX(-Math.PI / 2);
  const seaMesh = new THREE.Mesh(seaGeo, seaMaterial);
  seaMesh.position.set(0, -1.6, -135);
  seaMesh.userData.skipOutline = true;
  root.add(seaMesh);

  // Wooden Harbor Pier & Ramp connecting flush with North Tidepool Beach
  const pierGroup = new THREE.Group();
  const pierDeck = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.25, 11.2)), matWood);
  pierDeck.position.set(4.5, -0.7, -39.2);
  pierGroup.add(pierDeck);
  const pierRamp = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 0.18, 1.4)), matWood);
  pierRamp.position.set(4.5, -0.49, -33.7);
  pierRamp.rotation.x = 0.18;
  pierGroup.add(pierRamp);
  for (const px of [3.2, 5.8]) {
    for (const pz of [-36, -40, -44]) {
      const piling = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8)), matWood);
      piling.position.set(px, -1.2, pz);
      pierGroup.add(piling);
    }
  }
  addOutlinesToGroup(pierGroup, 0.02);
  root.add(pierGroup);

  const boats: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const buildBoat = (x: number, z: number, rotY: number, phase: number, hullMat: THREE.Material) => {
    const boat = new THREE.Group();
    boat.position.set(x, -1.35, z);
    boat.rotation.y = rotY;

    const hull = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.7, 4.4)), hullMat);
    hull.position.y = 0.25;
    boat.add(hull);

    const bow = new THREE.Mesh(track(new THREE.ConeGeometry(1.05, 1.5, 4)), hullMat);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.position.set(0, 0.3, -2.7);
    boat.add(bow);

    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.25, 1.0, 1.6)), matWhite);
    cabin.position.set(0, 1.05, 0.35);
    boat.add(cabin);

    const cabinRoof = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.14, 1.8)), matRailing);
    cabinRoof.position.set(0, 1.58, 0.35);
    boat.add(cabinRoof);

    addOutlinesToGroup(boat, 0.024);
    root.add(boat);
    boats.push({ group: boat, baseY: -1.35, phase });
  };

  buildBoat(-7.5, -48, 0.35, 0.0, matWhite);
  buildBoat(14.0, -55, -0.45, 1.7, matPostboxRed);

  // =========================================================================
  // 11. STYLIZED LOW-POLY CLOUDS IN PASTEL TEAL SKY
  // =========================================================================
  const clouds: Array<{ group: THREE.Group; baseX: number; speed: number }> = [];
  const cloudMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      fog: false,
    })
  );
  const cloudDefs = [
    { x: -32, y: 27, z: -70, s: 1.5 },
    { x: 12, y: 31, z: -85, s: 1.9 },
    { x: 46, y: 25, z: -65, s: 1.3 },
    { x: -55, y: 29, z: -50, s: 1.4 },
    { x: 0, y: 34, z: -115, s: 2.3 },
  ];
  for (let i = 0; i < cloudDefs.length; i++) {
    const def = cloudDefs[i];
    const cg = new THREE.Group();
    cg.position.set(def.x, def.y, def.z);
    cg.scale.setScalar(def.s);

    const puffGeo = track(new THREE.IcosahedronGeometry(2.6, 1));
    const p1 = new THREE.Mesh(puffGeo, cloudMat);
    const p2 = new THREE.Mesh(puffGeo, cloudMat);
    p2.position.set(2.3, -0.4, 0.2);
    p2.scale.set(0.85, 0.72, 0.8);
    const p3 = new THREE.Mesh(puffGeo, cloudMat);
    p3.position.set(-2.2, -0.5, -0.2);
    p3.scale.set(0.8, 0.68, 0.8);

    cg.add(p1, p2, p3);
    root.add(cg);
    clouds.push({ group: cg, baseX: def.x, speed: 0.55 + i * 0.1 });
  }

  let lighthouseLit = false;
  let bellSwingTime = 0;

  return {
    root,
    setLighthouseLit: (lit: boolean) => {
      lighthouseLit = lit;
      beaconPivot.visible = lit;
      lhLanternMat.emissiveIntensity = lit ? 1.15 : 0.35;
    },
    triggerShrineBell: () => {
      bellSwingTime = 2.6;
    },
    update: (elapsed: number, dt: number) => {
      seaMaterial.uniforms.uTime.value = elapsed;
      if (lighthouseLit) {
        beaconPivot.rotation.y = elapsed * 0.72;
      }
      if (bellSwingTime > 0) {
        bellSwingTime = Math.max(0, bellSwingTime - dt);
        shrineBellPivot.rotation.z = Math.sin(bellSwingTime * 15) * 0.32 * (bellSwingTime / 2.6);
      } else {
        shrineBellPivot.rotation.z = 0;
      }
      for (const b of boats) {
        b.group.position.y = b.baseY + Math.sin(elapsed * 1.4 + b.phase) * 0.14;
        b.group.rotation.z = Math.sin(elapsed * 1.1 + b.phase) * 0.045;
        b.group.rotation.x = Math.cos(elapsed * 1.3 + b.phase) * 0.03;
      }
      for (const c of clouds) {
        c.group.position.x = ((c.baseX + elapsed * c.speed + 90) % 180) - 90;
      }
    },
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
