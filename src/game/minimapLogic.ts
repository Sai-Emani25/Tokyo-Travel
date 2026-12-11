import {
  NPC_DEFINITIONS,
  type NPCDefinition,
  type QuestProgressState,
} from './questLogic';
import { WORLD_CONSTANTS } from './worldLogic';

export interface MiniMapPoint {
  x: number;
  y: number;
}

export interface MiniMapRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MiniMapNPCPin {
  id: NPCDefinition['id'];
  name: string;
  initial: string;
  x: number;
  y: number;
  isQuestTarget: boolean;
  isSideTarget: boolean;
}

export const MINIMAP_VIEWBOX_SIZE = 160;

// Expanded 4-zone world bounds mapped with uniform 1:1 scale (North -Z is UP)
const WORLD_MIN_X = -42;
const WORLD_MAX_X = 45; // 87m span
const WORLD_MIN_Z = -58;
const WORLD_MAX_Z = 29; // 87m span
const WORLD_SPAN = WORLD_MAX_X - WORLD_MIN_X; // 87m
const MAP_PADDING = 5;
const INNER_SIZE = MINIMAP_VIEWBOX_SIZE - MAP_PADDING * 2; // 150px
const MAP_SCALE = INNER_SIZE / WORLD_SPAN; // ~1.724 px/m
const WORLD_CENTER_X = (WORLD_MIN_X + WORLD_MAX_X) * 0.5; // +1.5
const WORLD_CENTER_Z = (WORLD_MIN_Z + WORLD_MAX_Z) * 0.5; // -14.5

export function worldToMiniMap(worldX: number, worldZ: number): MiniMapPoint {
  const x = MINIMAP_VIEWBOX_SIZE * 0.5 + (worldX - WORLD_CENTER_X) * MAP_SCALE;
  const y = MINIMAP_VIEWBOX_SIZE * 0.5 + (worldZ - WORLD_CENTER_Z) * MAP_SCALE;
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
  };
}

export function worldRectToMiniMap(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number
): MiniMapRect {
  const topLeft = worldToMiniMap(minX, minZ);
  const bottomRight = worldToMiniMap(maxX, maxZ);
  return {
    x: Number(topLeft.x.toFixed(2)),
    y: Number(topLeft.y.toFixed(2)),
    width: Number((bottomRight.x - topLeft.x).toFixed(2)),
    height: Number((bottomRight.y - topLeft.y).toFixed(2)),
  };
}

/**
 * Converts Three.js player yaw (where 0 faces -Z North and -PI/2 faces +X East)
 * to SVG clockwise degrees (where 0 deg points UP / North).
 */
export function getMiniMapPlayerArrowDeg(yaw: number): number {
  const deg = (-yaw * 180) / Math.PI;
  return deg === 0 ? 0 : deg;
}

export function getMiniMapQuestTargetId(
  state: QuestProgressState
): NPCDefinition['id'] | null {
  switch (state.main) {
    case 'not_started':
      return 'sato';
    case 'searching_mina':
      return 'mina';
    case 'report_sato':
      return 'sato';
    case 'deliver_tea':
      return 'taro';
    case 'completed':
      return null;
  }
}

export function getMiniMapNPCPins(state: QuestProgressState): MiniMapNPCPin[] {
  const targetId = getMiniMapQuestTargetId(state);
  return NPC_DEFINITIONS.map((npc) => {
    const pt = worldToMiniMap(npc.position.x, npc.position.z);
    const isSideTarget =
      (npc.id === 'kaito' && state.beachcomber === 'active') ||
      (npc.id === 'ren' && state.postcards === 'check_ren') ||
      (npc.id === 'aoi' && state.postcards === 'report_aoi');
    return {
      id: npc.id,
      name: npc.name,
      initial: npc.id === 'sato' ? 'S' : npc.id === 'taro' ? 'T' : npc.name.charAt(0),
      x: pt.x,
      y: pt.y,
      isQuestTarget: npc.id === targetId,
      isSideTarget,
    };
  });
}

// Precomputed expanded 4-zone town geometry in mini-map SVG coordinates
export const MINIMAP_GEOMETRY = {
  // Zone B Promenade
  promenade: worldRectToMiniMap(-20.2, 21.3, -33.4, WORLD_CONSTANTS.SLOPE_END_Z),
  // Zone D West Sunset Lighthouse Cape
  lighthousePoint: worldRectToMiniMap(
    WORLD_CONSTANTS.LIGHTHOUSE_MIN_X,
    WORLD_CONSTANTS.LIGHTHOUSE_MAX_X,
    WORLD_CONSTANTS.LIGHTHOUSE_MIN_Z,
    WORLD_CONSTANTS.LIGHTHOUSE_MAX_Z
  ),
  lighthouseTower: worldToMiniMap(-33.5, -29.0),
  // Zone C Crescent Sandy Beach & North Lower Tidepool Beach & Stairs
  northBeach: worldRectToMiniMap(-14.5, 22.0, -41.2, -33.4),
  eastBeach: worldRectToMiniMap(21.6, 40.8, -38.5, 1.8),
  beachStairs: worldRectToMiniMap(
    WORLD_CONSTANTS.BEACH_STAIR_X_TOP,
    WORLD_CONSTANTS.BEACH_STAIR_X_BOT,
    WORLD_CONSTANTS.BEACH_STAIR_Z_MIN,
    WORLD_CONSTANTS.BEACH_STAIR_Z_MAX
  ),
  pier: worldRectToMiniMap(2.9, 6.1, -44.5, -33.6),
  // Secret Bamboo Alley & Fox Shrine (only displayed once discovered)
  secretAlley: worldRectToMiniMap(
    WORLD_CONSTANTS.SECRET_ALLEY_MIN_X,
    -10.0,
    WORLD_CONSTANTS.SECRET_ALLEY_MIN_Z,
    WORLD_CONSTANTS.SECRET_ALLEY_MAX_Z
  ),
  secretShrine: worldToMiniMap(-19.2, 1.5),
  postbox: worldToMiniMap(5.5, 16.0),
  // Zone A Street
  sidewalks: worldRectToMiniMap(-10.0, 10.0, WORLD_CONSTANTS.SLOPE_END_Z, WORLD_CONSTANTS.SLOPE_START_Z + 0.5),
  road: worldRectToMiniMap(
    -WORLD_CONSTANTS.ROAD_HALF_WIDTH,
    WORLD_CONSTANTS.ROAD_HALF_WIDTH,
    WORLD_CONSTANTS.SLOPE_END_Z,
    WORLD_CONSTANTS.SLOPE_START_Z + 0.5
  ),
  crosswalk: worldRectToMiniMap(-3.2, 3.2, 16.9, 18.1),
  overpassDeck: worldRectToMiniMap(
    -WORLD_CONSTANTS.OVERPASS_STAIR_X_MAX,
    WORLD_CONSTANTS.OVERPASS_STAIR_X_MAX,
    -WORLD_CONSTANTS.OVERPASS_Z_HALF,
    WORLD_CONSTANTS.OVERPASS_Z_HALF
  ),
  overpassStairWest: worldRectToMiniMap(
    -WORLD_CONSTANTS.OVERPASS_STAIR_X_MAX,
    -WORLD_CONSTANTS.OVERPASS_STAIR_X_MIN,
    WORLD_CONSTANTS.OVERPASS_STAIR_Z_TOP,
    WORLD_CONSTANTS.OVERPASS_STAIR_Z_BOTTOM
  ),
  overpassStairEast: worldRectToMiniMap(
    WORLD_CONSTANTS.OVERPASS_STAIR_X_MIN,
    WORLD_CONSTANTS.OVERPASS_STAIR_X_MAX,
    WORLD_CONSTANTS.OVERPASS_STAIR_Z_TOP,
    WORLD_CONSTANTS.OVERPASS_STAIR_Z_BOTTOM
  ),
  harborCafe: worldRectToMiniMap(-19.6, -10.8, -27.0, -19.4),
  harborCounter: worldRectToMiniMap(-9.1, -7.7, -25.5, -20.9),
  buildings: [
    // West hillside row
    { ...worldRectToMiniMap(-17.0, -10.2, 15.8, 23.2), accent: 'slate' as const },
    { ...worldRectToMiniMap(-17.0, -10.2, 6.7, 14.5), accent: 'gold' as const },
    { ...worldRectToMiniMap(-17.0, -10.2, -11.6, -3.4), accent: 'slate' as const },
    // East hillside row
    { ...worldRectToMiniMap(10.2, 17.0, 14.3, 21.7), accent: 'warm' as const },
    { ...worldRectToMiniMap(10.2, 17.0, 4.9, 12.1), accent: 'slate' as const },
    { ...worldRectToMiniMap(10.2, 17.0, -12.4, -4.6), accent: 'gold' as const },
  ],
  boats: [
    worldRectToMiniMap(-8.6, -6.4, -49.5, -45.5),
    worldRectToMiniMap(12.8, 15.0, -56.5, -52.5),
  ],
};
