import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  WORLD_CONSTANTS,
  clipCameraAgainstBuildings,
  getRoadHeightAt,
  getGroundHeightAt,
  getWalkableSurface,
  getBeachHeightAt,
  getBeachStairHeightAt,
  isInsideSecretAlley,
  resolveCircleAABB,
  stepPlayerSimulation,
  projectWorldToScreen,
  type PlayerSimState,
} from './worldLogic';
import {
  INITIAL_QUEST_STATE,
  applyQuestEffect,
  getInitialNodeId,
  getQuestObjectiveText,
} from './questLogic';

test('camera pulls in before clipping inside building walls', () => {
  const clipped = clipCameraAgainstBuildings(-9.5, -28.0, -14.0, -24.0);
  assert.ok(clipped.x >= -10.8);
  assert.ok(clipped.x > -14.0);
});

test('hillside slope rises smoothly from lower plaza to coastal promenade', () => {
  assert.equal(getRoadHeightAt(27), 0);
  assert.equal(getRoadHeightAt(26), 0);
  const mid = getRoadHeightAt(5);
  assert.ok(mid > 2.5 && mid < 3.5);
  assert.equal(getRoadHeightAt(-16), WORLD_CONSTANTS.PROMENADE_Y);
  assert.equal(getRoadHeightAt(-30), WORLD_CONSTANTS.PROMENADE_Y);
});

test('sidewalks sit cleanly above the asphalt road by SIDEWALK_STEP', () => {
  const roadY = getGroundHeightAt(0, 10);
  const sidewalkY = getGroundHeightAt(-6, 10);
  assert.ok(Math.abs(sidewalkY - roadY - WORLD_CONSTANTS.SIDEWALK_STEP) < 1e-6);
});

test('overpass stairs and deck transition smoothly without colliding with street below', () => {
  const underBridge = getWalkableSurface(0, 0, 3.64, false);
  assert.equal(underBridge.onOverpass, false);
  assert.ok(Math.abs(underBridge.height - getRoadHeightAt(0)) < 1e-6);

  const midStair = getWalkableSurface(7.2, 5.0, 5.2, false);
  assert.equal(midStair.onOverpass, true);
  assert.ok(midStair.height > 4.5 && midStair.height < WORLD_CONSTANTS.OVERPASS_DECK_Y);

  const onDeck = getWalkableSurface(0, 0, 7.4, true);
  assert.equal(onDeck.onOverpass, true);
  assert.equal(onDeck.height, WORLD_CONSTANTS.OVERPASS_DECK_Y);
});

test('east beach stairs descend smoothly from promenade to sandy shore', () => {
  assert.equal(getBeachStairHeightAt(WORLD_CONSTANTS.BEACH_STAIR_X_TOP), WORLD_CONSTANTS.PROMENADE_Y);
  assert.ok(Math.abs(getBeachStairHeightAt(WORLD_CONSTANTS.BEACH_STAIR_X_BOT) - WORLD_CONSTANTS.BEACH_BASE_Y) < 1e-6);
  const mid = getBeachStairHeightAt(25.15);
  assert.ok(mid > 2.0 && mid < 3.5);

  const eastShore = getBeachHeightAt(39.0, -20.0);
  assert.ok(eastShore < WORLD_CONSTANTS.BEACH_BASE_Y);
  const pierDeck = getBeachHeightAt(4.5, -39.0);
  assert.equal(pierDeck, -0.58);
});

test('west building gap opens into Secret Bamboo Alley', () => {
  assert.equal(isInsideSecretAlley(-15.0, 1.5), true);
  let state: PlayerSimState = {
    x: -10.5,
    y: WORLD_CONSTANTS.SECRET_ALLEY_Y,
    z: 1.5,
    vy: 0,
    yaw: Math.PI / 2,
    grounded: true,
    onOverpass: false,
    distanceTraveled: 0,
    squashY: 1,
  };

  for (let i = 0; i < 40; i++) {
    state = stepPlayerSimulation(
      state,
      { forward: 1, right: 0, sprint: true, jumpPressed: false, cameraYaw: Math.PI / 2 },
      1 / 60
    );
  }
  assert.ok(state.x < -14.0, 'player should walk freely west into the secret bamboo alley');
  assert.ok(state.z > -3.0 && state.z < 6.0);
});

test('west promenade gate opens into Sunset Lighthouse Point without falling', () => {
  let state: PlayerSimState = {
    x: -19.0,
    y: WORLD_CONSTANTS.PROMENADE_Y,
    z: -24.5,
    vy: 0,
    yaw: Math.PI / 2,
    grounded: true,
    onOverpass: false,
    distanceTraveled: 0,
    squashY: 1,
  };

  for (let i = 0; i < 60; i++) {
    state = stepPlayerSimulation(
      state,
      { forward: 1, right: 0, sprint: true, jumpPressed: false, cameraYaw: Math.PI / 2 },
      1 / 60
    );
  }
  assert.ok(state.x < -25.0, 'player should cross west gate into Sunset Lighthouse Point');
  assert.equal(state.y, WORLD_CONSTANTS.PROMENADE_Y);
});

test('AABB collision prevents walking through buildings and vending machines', () => {
  const res = resolveCircleAABB(-9.9, 12.9, 0.42, {
    id: 'test_box',
    minX: -9.85,
    maxX: -8.65,
    minZ: 12.1,
    maxZ: 13.7,
  });
  assert.equal(res.hit, true);
  assert.ok(res.x <= -9.85 - 0.419);
});

test('player moves uphill along sloped road when holding forward', () => {
  let state: PlayerSimState = {
    x: WORLD_CONSTANTS.SPAWN_X,
    y: WORLD_CONSTANTS.SPAWN_Y,
    z: WORLD_CONSTANTS.SPAWN_Z,
    vy: 0,
    yaw: 0,
    grounded: true,
    onOverpass: false,
    distanceTraveled: 0,
    squashY: 1,
  };

  for (let i = 0; i < 30; i++) {
    state = stepPlayerSimulation(
      state,
      { forward: 1, right: 0, sprint: true, jumpPressed: false, cameraYaw: 0 },
      1 / 60
    );
  }

  assert.ok(state.z < WORLD_CONSTANTS.SPAWN_Z - 2.0);
  assert.ok(state.y > WORLD_CONSTANTS.SPAWN_Y + 0.25);
  assert.equal(state.grounded, true);
});

test('world-to-screen projection guards points behind camera', () => {
  const cam = new THREE.PerspectiveCamera(50, 1440 / 900, 0.1, 200);
  cam.position.set(0, 2, 10);
  cam.lookAt(0, 2, 0);
  cam.updateMatrixWorld();

  const front = projectWorldToScreen(new THREE.Vector3(0, 2, 0), cam, 1440, 900);
  assert.equal(front.visible, true);
  assert.ok(Math.abs(front.x - 720) < 2);

  const behind = projectWorldToScreen(new THREE.Vector3(0, 2, 20), cam, 1440, 900);
  assert.equal(behind.visible, false);
});

test('multi-step main quest and side quests progress cleanly', () => {
  let state = INITIAL_QUEST_STATE;
  state = applyQuestEffect(state, 'start_main');
  assert.equal(state.main, 'searching_mina');
  assert.equal(getInitialNodeId('sato', state), 'sato_waiting');

  state = applyQuestEffect(state, 'found_mina');
  assert.equal(state.main, 'report_sato');
  assert.equal(getInitialNodeId('sato', state), 'sato_reunion');

  state = applyQuestEffect(state, 'give_tea');
  assert.equal(state.main, 'deliver_tea');
  assert.equal(getInitialNodeId('taro', state), 'taro_deliver_tea');

  state = applyQuestEffect(state, 'complete_main');
  assert.equal(state.main, 'completed');
  assert.match(getQuestObjectiveText(state).title, /LIGHTHOUSE/);

  // Beachcomber side quest checks collected items
  state = applyQuestEffect(state, 'start_beachcomber');
  assert.equal(getInitialNodeId('kaito', state, { shells: 2, floats: 1 }), 'kaito_waiting');
  assert.equal(getInitialNodeId('kaito', state, { shells: 4, floats: 3 }), 'kaito_complete');
  state = applyQuestEffect(state, 'complete_beachcomber');
  assert.equal(state.beachcomber, 'completed');
});
