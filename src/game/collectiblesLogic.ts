import { WORLD_CONSTANTS, getBeachHeightAt, getRoadHeightAt } from './worldLogic';

export type CollectibleKind = 'shell' | 'float';
export type CollectibleShape = 'scallop' | 'conch' | 'float';

export interface CollectibleItem {
  id: string;
  kind: CollectibleKind;
  shape: CollectibleShape;
  label: string;
  x: number;
  y: number;
  z: number;
  color: number;
  accentColor: number;
  rotY: number;
}

export type LandmarkId = 'postbox' | 'secret_shrine';

export interface LandmarkDef {
  id: LandmarkId;
  label: string;
  promptAction: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

const rawCollectibles: Array<Omit<CollectibleItem, 'y'>> = [
  // 8 Colorful Seashells across Crescent Sandy Beach & North Tidepool Beach
  {
    id: 'shell_1',
    kind: 'shell',
    shape: 'scallop',
    label: 'CORAL SCALLOP SHELL',
    x: 24.4,
    z: -20.5,
    color: 0xf28482,
    accentColor: 0xfff5e0,
    rotY: 0.4,
  },
  {
    id: 'shell_2',
    kind: 'shell',
    shape: 'conch',
    label: 'SUNSET CONCH SHELL',
    x: 31.2,
    z: -29.4,
    color: 0xf2b84b,
    accentColor: 0xfff8ee,
    rotY: 1.9,
  },
  {
    id: 'shell_3',
    kind: 'shell',
    shape: 'scallop',
    label: 'LAVENDER FAN SHELL',
    x: 36.8,
    z: -19.2,
    color: 0xb89ee6,
    accentColor: 0xfffdf8,
    rotY: 2.7,
  },
  {
    id: 'shell_4',
    kind: 'shell',
    shape: 'conch',
    label: 'SEAFOAM SPIRAL SHELL',
    x: 28.6,
    z: -9.8,
    color: 0x7fd1d8,
    accentColor: 0xfffdf8,
    rotY: 0.9,
  },
  {
    id: 'shell_5',
    kind: 'shell',
    shape: 'scallop',
    label: 'PEACH TIDE SCALLOP',
    x: 35.4,
    z: -2.6,
    color: 0xf59e7a,
    accentColor: 0xfff8ee,
    rotY: 4.1,
  },
  {
    id: 'shell_6',
    kind: 'shell',
    shape: 'conch',
    label: 'ROSE HARBOR CONCH',
    x: 16.5,
    z: -36.4,
    color: 0xf28482,
    accentColor: 0xffe8d6,
    rotY: 3.3,
  },
  {
    id: 'shell_7',
    kind: 'shell',
    shape: 'scallop',
    label: 'GOLD COVE SCALLOP',
    x: -2.2,
    z: -36.8,
    color: 0xf2b84b,
    accentColor: 0xfffdf8,
    rotY: 5.0,
  },
  {
    id: 'shell_8',
    kind: 'shell',
    shape: 'conch',
    label: 'PERIWINKLE TIDE SHELL',
    x: -11.8,
    z: -35.8,
    color: 0x9aa9e8,
    accentColor: 0xfffdf8,
    rotY: 1.2,
  },

  // 6 Vintage Glass Floats (Ukidama) washed ashore
  {
    id: 'float_1',
    kind: 'float',
    shape: 'float',
    label: 'SEA-GREEN GLASS FLOAT',
    x: 33.4,
    z: -34.2,
    color: 0x6fd4b2,
    accentColor: 0xb88b58,
    rotY: 0.3,
  },
  {
    id: 'float_2',
    kind: 'float',
    shape: 'float',
    label: 'COBALT FISHER FLOAT',
    x: 38.2,
    z: -23.6,
    color: 0x3b82c4,
    accentColor: 0xb88b58,
    rotY: 1.5,
  },
  {
    id: 'float_3',
    kind: 'float',
    shape: 'float',
    label: 'AMBER SUNSET FLOAT',
    x: 37.6,
    z: -11.4,
    color: 0xf0a840,
    accentColor: 0xb88b58,
    rotY: 2.6,
  },
  {
    id: 'float_4',
    kind: 'float',
    shape: 'float',
    label: 'TURQUOISE DRIFT FLOAT',
    x: 24.5,
    z: -2.0,
    color: 0x4cc4cf,
    accentColor: 0xb88b58,
    rotY: 4.0,
  },
  {
    id: 'float_5',
    kind: 'float',
    shape: 'float',
    label: 'EMERALD HARBOR FLOAT',
    x: 11.4,
    z: -39.1,
    color: 0x52c493,
    accentColor: 0xb88b58,
    rotY: 2.1,
  },
  {
    id: 'float_6',
    kind: 'float',
    shape: 'float',
    label: 'SAPPHIRE TIDE FLOAT',
    x: -4.6,
    z: -39.4,
    color: 0x458cd1,
    accentColor: 0xb88b58,
    rotY: 5.4,
  },
];

export const COLLECTIBLE_ITEMS: CollectibleItem[] = rawCollectibles.map((item) => ({
  ...item,
  y: getBeachHeightAt(item.x, item.z),
}));

export const TOTAL_SHELLS = COLLECTIBLE_ITEMS.filter((c) => c.kind === 'shell').length;
export const TOTAL_FLOATS = COLLECTIBLE_ITEMS.filter((c) => c.kind === 'float').length;

export const LANDMARK_DEFS: LandmarkDef[] = [
  {
    id: 'postbox',
    label: 'POSTBOX',
    promptAction: 'MAIL',
    x: 5.5,
    y: getRoadHeightAt(16.0) + WORLD_CONSTANTS.SIDEWALK_STEP,
    z: 16.0,
    radius: 3.2,
  },
  {
    id: 'secret_shrine',
    label: 'FOX SHRINE',
    promptAction: 'RING',
    x: -18.8,
    y: WORLD_CONSTANTS.SECRET_ALLEY_Y,
    z: 1.5,
    radius: 4.2,
  },
];

export function findCollectiblesInRange(
  playerX: number,
  playerY: number,
  playerZ: number,
  collectedIds: ReadonlySet<string>,
  radius = 1.55
): CollectibleItem[] {
  const hits: CollectibleItem[] = [];
  for (let i = 0; i < COLLECTIBLE_ITEMS.length; i++) {
    const item = COLLECTIBLE_ITEMS[i];
    if (collectedIds.has(item.id)) continue;
    if (Math.abs(playerY - item.y) > 1.8) continue;
    const dist = Math.hypot(playerX - item.x, playerZ - item.z);
    if (dist <= radius) {
      hits.push(item);
    }
  }
  return hits;
}

export function findNearbyLandmark(
  playerX: number,
  playerY: number,
  playerZ: number
): LandmarkDef | null {
  let closest: LandmarkDef | null = null;
  let closestDist = Infinity;

  for (let i = 0; i < LANDMARK_DEFS.length; i++) {
    const lm = LANDMARK_DEFS[i];
    if (Math.abs(playerY - lm.y) > 2.2) continue;
    const d = Math.hypot(playerX - lm.x, playerZ - lm.z);
    if (d <= lm.radius && d < closestDist) {
      closest = lm;
      closestDist = d;
    }
  }
  return closest;
}

export function countCollectiblesByKind(collectedIds: ReadonlySet<string>): {
  shells: number;
  floats: number;
  totalShells: number;
  totalFloats: number;
} {
  let shells = 0;
  let floats = 0;
  for (let i = 0; i < COLLECTIBLE_ITEMS.length; i++) {
    const item = COLLECTIBLE_ITEMS[i];
    if (!collectedIds.has(item.id)) continue;
    if (item.kind === 'shell') shells++;
    else floats++;
  }
  return {
    shells,
    floats,
    totalShells: TOTAL_SHELLS,
    totalFloats: TOTAL_FLOATS,
  };
}
