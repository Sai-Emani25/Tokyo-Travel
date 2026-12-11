import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MINIMAP_GEOMETRY,
  MINIMAP_VIEWBOX_SIZE,
  getMiniMapNPCPins,
  getMiniMapPlayerArrowDeg,
  getMiniMapQuestTargetId,
  worldToMiniMap,
} from './minimapLogic';
import { INITIAL_QUEST_STATE } from './questLogic';
import { WORLD_CONSTANTS } from './worldLogic';

test('worldToMiniMap fits all 4 zones, boats, and secret shrine inside viewBox', () => {
  const spawn = worldToMiniMap(WORLD_CONSTANTS.SPAWN_X, WORLD_CONSTANTS.SPAWN_Z);
  const coast = worldToMiniMap(0, -30);
  const lighthouse = worldToMiniMap(-33.5, -29.0);
  const eastBeach = worldToMiniMap(38.0, -20.0);

  assert.ok(coast.y < spawn.y, 'coastal north (-Z) should sit above spawn (+Z)');
  assert.ok(lighthouse.x < coast.x, 'west lighthouse should sit left of center coast');
  assert.ok(eastBeach.x > coast.x, 'east beach should sit right of center coast');

  for (const pt of [spawn, coast, lighthouse, eastBeach, MINIMAP_GEOMETRY.boats[1]]) {
    assert.ok(pt.x > 0 && pt.x < MINIMAP_VIEWBOX_SIZE);
    assert.ok(pt.y > 0 && pt.y < MINIMAP_VIEWBOX_SIZE);
  }
  assert.ok(MINIMAP_GEOMETRY.road.width > 0);
  assert.ok(MINIMAP_GEOMETRY.lighthousePoint.width > 0);
  assert.ok(MINIMAP_GEOMETRY.eastBeach.width > 0);
});

test('player arrow rotation aligns Three.js yaw with North-up mini-map SVG', () => {
  assert.equal(getMiniMapPlayerArrowDeg(0), 0);
  assert.ok(Math.abs(getMiniMapPlayerArrowDeg(-Math.PI / 2) - 90) < 1e-6);
  assert.ok(Math.abs(getMiniMapPlayerArrowDeg(Math.PI / 2) + 90) < 1e-6);
});

test('mini-map quest target marker tracks main quest and side quest NPCs', () => {
  assert.equal(getMiniMapQuestTargetId({ ...INITIAL_QUEST_STATE, main: 'not_started' }), 'sato');
  assert.equal(getMiniMapQuestTargetId({ ...INITIAL_QUEST_STATE, main: 'searching_mina' }), 'mina');
  assert.equal(getMiniMapQuestTargetId({ ...INITIAL_QUEST_STATE, main: 'report_sato' }), 'sato');
  assert.equal(getMiniMapQuestTargetId({ ...INITIAL_QUEST_STATE, main: 'deliver_tea' }), 'taro');
  assert.equal(getMiniMapQuestTargetId({ ...INITIAL_QUEST_STATE, main: 'completed' }), null);

  const pins = getMiniMapNPCPins({
    main: 'deliver_tea',
    beachcomber: 'active',
    postcards: 'check_ren',
    secretFound: false,
  });
  assert.equal(pins.find((p) => p.id === 'taro')?.isQuestTarget, true);
  assert.equal(pins.find((p) => p.id === 'kaito')?.isSideTarget, true);
  assert.equal(pins.find((p) => p.id === 'ren')?.isSideTarget, true);
});
