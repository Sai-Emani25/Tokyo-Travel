import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLLECTIBLE_ITEMS,
  TOTAL_FLOATS,
  TOTAL_SHELLS,
  countCollectiblesByKind,
  findCollectiblesInRange,
  findNearbyLandmark,
} from './collectiblesLogic';
import { WORLD_CONSTANTS } from './worldLogic';

test('beach collectibles include 8 seashells and 6 glass floats grounded on sand', () => {
  assert.equal(TOTAL_SHELLS, 8);
  assert.equal(TOTAL_FLOATS, 6);
  assert.equal(COLLECTIBLE_ITEMS.length, 14);
  for (const item of COLLECTIBLE_ITEMS) {
    assert.ok(item.y <= WORLD_CONSTANTS.BEACH_BASE_Y + 0.01);
    assert.ok(item.y >= WORLD_CONSTANTS.BEACH_MIN_Y);
  }
});

test('findCollectiblesInRange respects vertical distance so promenade walk does not grab beach items below', () => {
  const northItem = COLLECTIBLE_ITEMS.find((c) => c.id === 'shell_6')!;
  const aboveOnPromenade = findCollectiblesInRange(
    northItem.x,
    WORLD_CONSTANTS.PROMENADE_Y,
    northItem.z,
    new Set()
  );
  assert.equal(aboveOnPromenade.length, 0);

  const onBeach = findCollectiblesInRange(northItem.x, northItem.y, northItem.z, new Set());
  assert.equal(onBeach.length, 1);
  assert.equal(onBeach[0].id, 'shell_6');

  const alreadyPicked = findCollectiblesInRange(
    northItem.x,
    northItem.y,
    northItem.z,
    new Set(['shell_6'])
  );
  assert.equal(alreadyPicked.length, 0);
});

test('countCollectiblesByKind tallies seashells and glass floats separately', () => {
  const counts = countCollectiblesByKind(new Set(['shell_1', 'shell_2', 'float_1']));
  assert.equal(counts.shells, 2);
  assert.equal(counts.floats, 1);
  assert.equal(counts.totalShells, 8);
  assert.equal(counts.totalFloats, 6);
});

test('findNearbyLandmark detects red postbox and secret Inari fox shrine', () => {
  const shrine = findNearbyLandmark(-17.8, WORLD_CONSTANTS.SECRET_ALLEY_Y, 1.5);
  assert.equal(shrine?.id, 'secret_shrine');

  const postbox = findNearbyLandmark(5.2, 1.54, 16.0);
  assert.equal(postbox?.id, 'postbox');

  const none = findNearbyLandmark(0, 0, 22);
  assert.equal(none, null);
});
