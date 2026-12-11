import * as THREE from 'three';

export interface AABBCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

export interface PlayerMoveInput {
  forward: number; // -1..1
  right: number; // -1..1
  sprint: boolean;
  jumpPressed: boolean;
  cameraYaw: number;
}

export interface PlayerSimState {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  grounded: boolean;
  onOverpass: boolean;
  distanceTraveled: number;
  squashY: number;
}

export const WORLD_CONSTANTS = {
  SLOPE_START_Z: 26,
  SLOPE_END_Z: -16,
  SLOPE_GRADE: 0.14,
  PROMENADE_Y: 5.88,
  SIDEWALK_STEP: 0.14,
  ROAD_HALF_WIDTH: 3.5,
  OVERPASS_Z_HALF: 1.35,
  OVERPASS_DECK_Y: 7.4,
  OVERPASS_STAIR_X_MIN: 6.1,
  OVERPASS_STAIR_X_MAX: 8.3,
  OVERPASS_STAIR_Z_TOP: 1.35,
  OVERPASS_STAIR_Z_BOTTOM: 9.1,
  // West Sunset Lighthouse Cape
  LIGHTHOUSE_MIN_X: -37.5,
  LIGHTHOUSE_MAX_X: -20.2,
  LIGHTHOUSE_MIN_Z: -33.2,
  LIGHTHOUSE_MAX_Z: -18.0,
  LIGHTHOUSE_GATE_Z_MIN: -30.5,
  LIGHTHOUSE_GATE_Z_MAX: -21.2,
  // East Beach Stairs & Sandy Beaches
  BEACH_STAIR_X_TOP: 21.3,
  BEACH_STAIR_X_BOT: 29.0,
  BEACH_STAIR_Z_MIN: -26.2,
  BEACH_STAIR_Z_MAX: -22.2,
  BEACH_BASE_Y: -0.35,
  BEACH_MIN_Y: -1.15,
  // Secret Bamboo Alley (West side behind overpass stairs)
  SECRET_ALLEY_Y: 3.57,
  SECRET_ALLEY_MIN_X: -20.4,
  SECRET_ALLEY_MIN_Z: -2.9,
  SECRET_ALLEY_MAX_Z: 5.9,
  // Player physics
  PLAYER_RADIUS: 0.42,
  WALK_SPEED: 5.4,
  SPRINT_SPEED: 8.6,
  GRAVITY: -22.0,
  JUMP_VELOCITY: 7.6,
  SPAWN_X: 0,
  SPAWN_Z: 21.5,
  SPAWN_Y: (26 - 21.5) * 0.14,
  SPAWN_YAW: 0, // Faces -Z (uphill toward overpass and sea)
};

export function getRoadHeightAt(z: number): number {
  if (z >= WORLD_CONSTANTS.SLOPE_START_Z) return 0;
  if (z <= WORLD_CONSTANTS.SLOPE_END_Z) return WORLD_CONSTANTS.PROMENADE_Y;
  return (WORLD_CONSTANTS.SLOPE_START_Z - z) * WORLD_CONSTANTS.SLOPE_GRADE;
}

export function isInsideSecretAlley(x: number, z: number): boolean {
  return (
    x < -9.5 &&
    x >= WORLD_CONSTANTS.SECRET_ALLEY_MIN_X - 0.5 &&
    z >= WORLD_CONSTANTS.SECRET_ALLEY_MIN_Z - 0.3 &&
    z <= WORLD_CONSTANTS.SECRET_ALLEY_MAX_Z + 0.3
  );
}

export function isInsideBeachStairFootprint(x: number, z: number): boolean {
  return (
    x >= WORLD_CONSTANTS.BEACH_STAIR_X_TOP - 0.25 &&
    x <= WORLD_CONSTANTS.BEACH_STAIR_X_BOT + 0.25 &&
    z >= WORLD_CONSTANTS.BEACH_STAIR_Z_MIN &&
    z <= WORLD_CONSTANTS.BEACH_STAIR_Z_MAX
  );
}

export function getBeachStairHeightAt(x: number): number {
  const t = Math.max(
    0,
    Math.min(
      1,
      (x - WORLD_CONSTANTS.BEACH_STAIR_X_TOP) /
        (WORLD_CONSTANTS.BEACH_STAIR_X_BOT - WORLD_CONSTANTS.BEACH_STAIR_X_TOP)
    )
  );
  return WORLD_CONSTANTS.PROMENADE_Y + t * (WORLD_CONSTANTS.BEACH_BASE_Y - WORLD_CONSTANTS.PROMENADE_Y);
}

export function getBeachHeightAt(x: number, z: number): number {
  // Harbor Pier deck sits slightly above wet sand
  if (x >= 2.8 && x <= 6.2 && z <= -33.6 && z >= -44.8) {
    return -0.58;
  }

  let y = WORLD_CONSTANTS.BEACH_BASE_Y;
  // North waterfront slopes gently into shallow surf between z = -34 and z = -41.5
  if (z < -34.0) {
    const northSlope = Math.min(1, (-34.0 - z) / 7.5);
    y = Math.min(y, WORLD_CONSTANTS.BEACH_BASE_Y - northSlope * 0.8);
  }
  // East cove shoreline slopes gently between x = 35.5 and x = 42.0
  if (x > 35.5) {
    const eastSlope = Math.min(1, (x - 35.5) / 6.5);
    y = Math.min(y, WORLD_CONSTANTS.BEACH_BASE_Y - eastSlope * 0.78);
  }
  return Math.max(WORLD_CONSTANTS.BEACH_MIN_Y, y);
}

export function getGroundHeightAt(x: number, z: number, currentY = 6): number {
  // Lower beach zones (East Sandy Cove & North Tidepool Shore)
  if (
    (x >= 21.5 && z <= 2.5 && currentY < 2.8) ||
    (z < -33.4 && currentY < 2.8)
  ) {
    return getBeachHeightAt(x, z);
  }

  // East Beach Stairs transition
  if (isInsideBeachStairFootprint(x, z)) {
    const sy = getBeachStairHeightAt(x);
    if (currentY >= sy - 1.2) {
      return sy;
    }
    return getBeachHeightAt(x, z);
  }

  // Secret Bamboo Alley flat courtyard
  if (isInsideSecretAlley(x, z)) {
    const edgeY = getRoadHeightAt(Math.max(-2.9, Math.min(5.9, z))) + WORLD_CONSTANTS.SIDEWALK_STEP;
    const blend = Math.max(0, Math.min(1, (-9.8 - x) / 1.8));
    return edgeY + blend * (WORLD_CONSTANTS.SECRET_ALLEY_Y - edgeY);
  }

  // Zone B Promenade & West Sunset Lighthouse Cape
  if (z <= WORLD_CONSTANTS.SLOPE_END_Z) {
    return WORLD_CONSTANTS.PROMENADE_Y;
  }

  const base = getRoadHeightAt(z);
  if (Math.abs(x) > WORLD_CONSTANTS.ROAD_HALF_WIDTH) {
    return base + WORLD_CONSTANTS.SIDEWALK_STEP;
  }
  return base;
}

export function getStairHeightAt(z: number): number {
  const zTop = WORLD_CONSTANTS.OVERPASS_STAIR_Z_TOP;
  const zBot = WORLD_CONSTANTS.OVERPASS_STAIR_Z_BOTTOM;
  const t = Math.max(0, Math.min(1, (zBot - z) / (zBot - zTop)));
  const botY = getRoadHeightAt(zBot) + WORLD_CONSTANTS.SIDEWALK_STEP;
  return botY + t * (WORLD_CONSTANTS.OVERPASS_DECK_Y - botY);
}

export function isInsideOverpassStairFootprint(x: number, z: number): boolean {
  const absX = Math.abs(x);
  return (
    absX >= WORLD_CONSTANTS.OVERPASS_STAIR_X_MIN &&
    absX <= WORLD_CONSTANTS.OVERPASS_STAIR_X_MAX &&
    z >= WORLD_CONSTANTS.OVERPASS_STAIR_Z_TOP &&
    z <= WORLD_CONSTANTS.OVERPASS_STAIR_Z_BOTTOM
  );
}

export function isInsideOverpassDeckFootprint(x: number, z: number): boolean {
  return (
    Math.abs(x) <= WORLD_CONSTANTS.OVERPASS_STAIR_X_MAX &&
    Math.abs(z) <= WORLD_CONSTANTS.OVERPASS_Z_HALF
  );
}

export function getWalkableSurface(
  x: number,
  z: number,
  currentY: number,
  currentlyOnOverpass: boolean
): { height: number; onOverpass: boolean } {
  const groundY = getGroundHeightAt(x, z, currentY);

  // Check overpass stairs
  if (isInsideOverpassStairFootprint(x, z)) {
    const stairY = getStairHeightAt(z);
    if (currentlyOnOverpass || currentY >= stairY - 0.9) {
      return { height: stairY, onOverpass: stairY > groundY + 1.2 };
    }
  }

  // Check overpass deck
  if (isInsideOverpassDeckFootprint(x, z)) {
    if (currentlyOnOverpass || currentY >= WORLD_CONSTANTS.OVERPASS_DECK_Y - 1.3) {
      return { height: WORLD_CONSTANTS.OVERPASS_DECK_Y, onOverpass: true };
    }
  }

  return { height: groundY, onOverpass: false };
}

export const WORLD_COLLIDERS: AABBCollider[] = [
  // West hillside building row (split to leave Secret Bamboo Alley open at z = -3.4..+6.4!)
  { id: 'west_house_south', minX: -24, maxX: -10.0, minZ: 15.6, maxZ: 28.0 },
  { id: 'west_shop_mid', minX: -24, maxX: -10.0, minZ: 6.4, maxZ: 14.8 },
  { id: 'west_house_north', minX: -24, maxX: -10.0, minZ: -15.8, maxZ: -3.4 },

  // East hillside building row (Zone A)
  { id: 'east_buildings', minX: 10.0, maxX: 24, minZ: -15.8, maxZ: 28 },

  // Secret Alley Shrine pedestal
  { id: 'secret_shrine_pedestal', minX: -20.2, maxX: -18.4, minZ: 0.7, maxZ: 2.3 },

  // Yellow-awning storefront sidewalk display & vending machine (West sidewalk)
  { id: 'vending_west', minX: -9.85, maxX: -8.65, minZ: 12.1, maxZ: 13.7 },
  // Vermilion red postbox (East sidewalk)
  { id: 'postbox_east', minX: 5.05, maxX: 5.95, minZ: 15.55, maxZ: 16.45 },
  // Second vending machine near upper street (East sidewalk)
  { id: 'vending_east', minX: 8.65, maxX: 9.85, minZ: -7.7, maxZ: -6.1 },

  // Overpass pillars (keep street clear, block only outer pillar bases)
  { id: 'pillar_west_n', minX: -9.0, maxX: -8.35, minZ: -1.5, maxZ: -0.9 },
  { id: 'pillar_west_s', minX: -9.0, maxX: -8.35, minZ: 0.9, maxZ: 1.5 },
  { id: 'pillar_east_n', minX: 8.35, maxX: 9.0, minZ: -1.5, maxZ: -0.9 },
  { id: 'pillar_east_s', minX: 8.35, maxX: 9.0, minZ: 0.9, maxZ: 1.5 },

  // Utility poles along sidewalks
  { id: 'pole_w1', minX: -4.45, maxX: -3.85, minZ: 18.7, maxZ: 19.3 },
  { id: 'pole_w2', minX: -4.45, maxX: -3.85, minZ: 5.7, maxZ: 6.3 },
  { id: 'pole_w3', minX: -4.45, maxX: -3.85, minZ: -9.3, maxZ: -8.7 },
  { id: 'pole_e1', minX: 3.85, maxX: 4.45, minZ: 11.7, maxZ: 12.3 },
  { id: 'pole_e2', minX: 3.85, maxX: 4.45, minZ: -4.3, maxZ: -3.7 },

  // Zone B: Harbor Cafe structure & counter
  { id: 'harbor_cafe_building', minX: -20.0, maxX: -10.8, minZ: -27.2, maxZ: -19.2 },
  { id: 'harbor_cafe_counter', minX: -9.1, maxX: -7.7, minZ: -25.6, maxZ: -20.8 },
  // Cafe outdoor seating tables
  { id: 'cafe_table_1', minX: -6.6, maxX: -4.4, minZ: -25.2, maxZ: -23.0 },
  { id: 'cafe_table_2', minX: -6.6, maxX: -4.4, minZ: -21.2, maxZ: -19.0 },

  // Town trees / planters on promenade
  { id: 'promenade_planter_w', minX: -16.8, maxX: -14.8, minZ: -31.8, maxZ: -29.8 },
  { id: 'promenade_planter_e', minX: 15.8, maxX: 17.8, minZ: -22.2, maxZ: -20.2 },

  // Zone D: Shiokaze Lighthouse Tower & Keeper Bench (Sunset Point)
  { id: 'lighthouse_tower', minX: -35.8, maxX: -31.2, minZ: -31.3, maxZ: -26.7, minY: 3.0 },
  { id: 'lighthouse_bench', minX: -27.2, maxX: -25.0, minZ: -30.5, maxZ: -29.3, minY: 3.0 },

  // Zone C: Beach Umbrellas & Coastal Boulders (only active on lower beach y < 2.5)
  { id: 'beach_shack', minX: 25.0, maxX: 27.6, minZ: -14.8, maxZ: -12.0, maxY: 2.5 },
  { id: 'beach_rock_1', minX: 33.4, maxX: 35.8, minZ: -28.4, maxZ: -26.0, maxY: 2.5 },
  { id: 'beach_rock_2', minX: 30.8, maxX: 33.0, minZ: -7.2, maxZ: -5.0, maxY: 2.5 },
  { id: 'beach_rock_3', minX: -9.2, maxX: -6.8, minZ: -39.2, maxZ: -37.0, maxY: 2.5 },
];

export function resolveCircleAABB(
  x: number,
  z: number,
  radius: number,
  box: AABBCollider
): { x: number; z: number; hit: boolean } {
  const closestX = Math.max(box.minX, Math.min(x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z, hit: false };
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return {
      x: x + (dx / dist) * push,
      z: z + (dz / dist) * push,
      hit: true,
    };
  }

  // Center is inside box: push out along shallowest axis
  const leftPen = Math.abs(x - box.minX);
  const rightPen = Math.abs(box.maxX - x);
  const topPen = Math.abs(z - box.minZ);
  const botPen = Math.abs(box.maxZ - z);
  const minPen = Math.min(leftPen, rightPen, topPen, botPen);

  if (minPen === leftPen) return { x: box.minX - radius, z, hit: true };
  if (minPen === rightPen) return { x: box.maxX + radius, z, hit: true };
  if (minPen === topPen) return { x, z: box.minZ - radius, hit: true };
  return { x, z: box.maxZ + radius, hit: true };
}

export function stepPlayerSimulation(
  state: PlayerSimState,
  input: PlayerMoveInput,
  dt: number
): PlayerSimState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const next = { ...state };

  // Camera-relative horizontal movement
  const sinYaw = Math.sin(input.cameraYaw);
  const cosYaw = Math.cos(input.cameraYaw);
  let moveX = -sinYaw * input.forward + cosYaw * input.right;
  let moveZ = -cosYaw * input.forward - sinYaw * input.right;

  const mag = Math.hypot(moveX, moveZ);
  if (mag > 1e-4) {
    moveX /= mag;
    moveZ /= mag;
  }

  const speed = input.sprint ? WORLD_CONSTANTS.SPRINT_SPEED : WORLD_CONSTANTS.WALK_SPEED;
  const stepDist = mag > 1e-4 ? speed * clampedDt : 0;

  let nextX = next.x + moveX * stepDist;
  let nextZ = next.z + moveZ * stepDist;

  if (next.onOverpass) {
    nextX = Math.max(
      -WORLD_CONSTANTS.OVERPASS_STAIR_X_MAX + 0.35,
      Math.min(WORLD_CONSTANTS.OVERPASS_STAIR_X_MAX - 0.35, nextX)
    );
    const inStairMouth = Math.abs(nextX) >= WORLD_CONSTANTS.OVERPASS_STAIR_X_MIN;
    if (!inStairMouth) {
      nextZ = Math.max(-1.05, Math.min(1.05, nextZ));
    } else {
      nextZ = Math.max(-1.05, nextZ);
    }
  } else if (next.y < 2.6 && (next.x >= 21.3 || next.z <= -33.2)) {
    // Lower Coastal Beach & Tidepool Shore perimeter
    const wasOnStairs = isInsideBeachStairFootprint(state.x, state.z) && state.y > 0.25;
    const onStairs = wasOnStairs || isInsideBeachStairFootprint(nextX, nextZ);
    if (onStairs) {
      if (wasOnStairs) {
        nextX = Math.max(WORLD_CONSTANTS.BEACH_STAIR_X_TOP - 0.4, nextX);
      }
      nextZ = Math.max(
        WORLD_CONSTANTS.BEACH_STAIR_Z_MIN + 0.35,
        Math.min(WORLD_CONSTANTS.BEACH_STAIR_Z_MAX - 0.35, nextZ)
      );
    } else {
      // Keep out from under cliff walls & keep within sandy shoreline water's edge
      nextZ = Math.max(-41.2, Math.min(1.8, nextZ));
      nextX = Math.max(-14.5, Math.min(40.8, nextX));

      // Prevent clipping under seawall or east cliff below promenade
      if (nextX < 21.8 && nextZ > -33.85) {
        if (next.x >= 21.8) {
          nextX = 21.8;
        } else {
          nextZ = -33.85;
        }
      }
    }

    for (let i = 0; i < WORLD_COLLIDERS.length; i++) {
      const box = WORLD_COLLIDERS[i];
      if (box.minY !== undefined && next.y < box.minY) continue;
      if (box.maxY !== undefined && next.y > box.maxY) continue;
      const res = resolveCircleAABB(nextX, nextZ, WORLD_CONSTANTS.PLAYER_RADIUS, box);
      nextX = res.x;
      nextZ = res.z;
    }
  } else {
    // Upper Town: Hillside Street, Secret Alley, Promenade, Lighthouse Point & Beach Stairs
    const inAlley = isInsideSecretAlley(nextX, nextZ) && next.z >= -3.2 && next.z <= 6.2;
    const onBeachStairs = isInsideBeachStairFootprint(nextX, nextZ);

    if (onBeachStairs) {
      nextX = Math.max(WORLD_CONSTANTS.BEACH_STAIR_X_TOP - 0.5, Math.min(WORLD_CONSTANTS.BEACH_STAIR_X_BOT + 0.5, nextX));
      nextZ = Math.max(
        WORLD_CONSTANTS.BEACH_STAIR_Z_MIN + 0.35,
        Math.min(WORLD_CONSTANTS.BEACH_STAIR_Z_MAX - 0.35, nextZ)
      );
    } else if (nextZ <= WORLD_CONSTANTS.SLOPE_END_Z) {
      // Zone B Promenade + Zone D Sunset Lighthouse Point
      nextZ = Math.max(-32.7, Math.min(26.8, nextZ));
      if (nextX < -20.0) {
        // Inside Lighthouse Point
        nextX = Math.max(WORLD_CONSTANTS.LIGHTHOUSE_MIN_X + 0.5, nextX);
        nextZ = Math.max(-32.7, Math.min(WORLD_CONSTANTS.LIGHTHOUSE_MAX_Z - 0.5, nextZ));
      } else {
        // Zone B main promenade: allow crossing west gate (-27.2..-21.2) or east stair gate (-26.2..-22.2)
        const inWestGate =
          nextZ >= WORLD_CONSTANTS.LIGHTHOUSE_GATE_Z_MIN &&
          nextZ <= WORLD_CONSTANTS.LIGHTHOUSE_GATE_Z_MAX;
        const inEastGate =
          nextZ >= WORLD_CONSTANTS.BEACH_STAIR_Z_MIN + 0.35 &&
          nextZ <= WORLD_CONSTANTS.BEACH_STAIR_Z_MAX - 0.35;

        if (!inWestGate) {
          nextX = Math.max(-19.5, nextX);
        }
        if (!inEastGate) {
          nextX = Math.min(20.6, nextX);
        }
      }
    } else if (inAlley) {
      // Secret Bamboo Alley behind West Overpass Stairs
      nextX = Math.max(WORLD_CONSTANTS.SECRET_ALLEY_MIN_X, Math.min(9.6, nextX));
      nextZ = Math.max(WORLD_CONSTANTS.SECRET_ALLEY_MIN_Z, Math.min(WORLD_CONSTANTS.SECRET_ALLEY_MAX_Z, nextZ));
    } else {
      nextZ = Math.max(-32.7, Math.min(26.8, nextZ));
      nextX = Math.max(-9.6, Math.min(9.6, nextX));
    }

    for (let i = 0; i < WORLD_COLLIDERS.length; i++) {
      const box = WORLD_COLLIDERS[i];
      if (box.minY !== undefined && next.y < box.minY) continue;
      if (box.maxY !== undefined && next.y > box.maxY) continue;
      const res = resolveCircleAABB(nextX, nextZ, WORLD_CONSTANTS.PLAYER_RADIUS, box);
      nextX = res.x;
      nextZ = res.z;
    }
  }

  next.x = nextX;
  next.z = nextZ;

  // Jump
  if (input.jumpPressed && next.grounded) {
    next.vy = WORLD_CONSTANTS.JUMP_VELOCITY;
    next.grounded = false;
    next.squashY = 1.18;
  }

  // Gravity & terrain height snapping
  next.vy += WORLD_CONSTANTS.GRAVITY * clampedDt;
  next.y += next.vy * clampedDt;

  const surface = getWalkableSurface(next.x, next.z, next.y, next.onOverpass);
  if (next.y <= surface.height + 0.06 && next.vy <= 0) {
    if (!next.grounded && next.vy < -4.0) {
      next.squashY = 0.8;
    }
    next.y = surface.height;
    next.vy = 0;
    next.grounded = true;
    next.onOverpass = surface.onOverpass;
  } else if (next.grounded && Math.abs(next.y - surface.height) <= 0.45 && next.vy <= 0) {
    next.y = surface.height;
    next.vy = 0;
    next.onOverpass = surface.onOverpass;
  } else if (next.y < surface.height) {
    next.y = surface.height;
    next.vy = 0;
    next.grounded = true;
    next.onOverpass = surface.onOverpass;
  } else {
    next.grounded = false;
  }

  const dampFactor = 1 - Math.exp(-12 * clampedDt);
  next.squashY += (1 - next.squashY) * dampFactor;

  if (mag > 1e-4) {
    const targetYaw = Math.atan2(-moveX, -moveZ);
    let diff = targetYaw - next.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    next.yaw += diff * (1 - Math.exp(-14 * clampedDt));
    next.distanceTraveled += stepDist;
  }

  return next;
}

const _projVec = new THREE.Vector3();

export function projectWorldToScreen(
  worldPos: THREE.Vector3,
  camera: THREE.Camera,
  width: number,
  height: number
): { x: number; y: number; visible: boolean } {
  _projVec.copy(worldPos).project(camera);
  if (_projVec.z < -1 || _projVec.z > 1) {
    return { x: 0, y: 0, visible: false };
  }
  return {
    x: (_projVec.x * 0.5 + 0.5) * width,
    y: (-_projVec.y * 0.5 + 0.5) * height,
    visible: true,
  };
}

const CAMERA_OCCLUDERS: AABBCollider[] = [
  ...WORLD_COLLIDERS.filter((box) =>
    [
      'west_house_south',
      'west_shop_mid',
      'west_house_north',
      'east_buildings',
      'harbor_cafe_building',
      'lighthouse_tower',
    ].includes(box.id)
  ),
  { id: 'promenade_seawall_cam', minX: -20.6, maxX: 21.4, minZ: -33.5, maxZ: -16.0, maxY: 3.2 },
  { id: 'lighthouse_cape_seawall_cam', minX: -38.0, maxX: -20.2, minZ: -33.5, maxZ: -18.0, maxY: 3.2 },
];

export function clipCameraAgainstBuildings(
  targetX: number,
  targetZ: number,
  desiredX: number,
  desiredZ: number,
  margin = 0.36,
  playerY = 6.0
): { x: number; z: number; t: number } {
  let minT = 1.0;
  const dx = desiredX - targetX;
  const dz = desiredZ - targetZ;

  for (let i = 0; i < CAMERA_OCCLUDERS.length; i++) {
    const box = CAMERA_OCCLUDERS[i];
    if (box.minY !== undefined && playerY < box.minY) continue;
    if (box.maxY !== undefined && playerY > box.maxY) continue;

    const bMinX = box.minX - margin;
    const bMaxX = box.maxX + margin;
    const bMinZ = box.minZ - margin;
    const bMaxZ = box.maxZ + margin;

    let t0 = 0;
    let t1 = 1;

    if (Math.abs(dx) < 1e-6) {
      if (targetX < bMinX || targetX > bMaxX) continue;
    } else {
      const invDx = 1 / dx;
      let tx1 = (bMinX - targetX) * invDx;
      let tx2 = (bMaxX - targetX) * invDx;
      if (tx1 > tx2) {
        const tmp = tx1;
        tx1 = tx2;
        tx2 = tmp;
      }
      t0 = Math.max(t0, tx1);
      t1 = Math.min(t1, tx2);
      if (t0 > t1) continue;
    }

    if (Math.abs(dz) < 1e-6) {
      if (targetZ < bMinZ || targetZ > bMaxZ) continue;
    } else {
      const invDz = 1 / dz;
      let tz1 = (bMinZ - targetZ) * invDz;
      let tz2 = (bMaxZ - targetZ) * invDz;
      if (tz1 > tz2) {
        const tmp = tz1;
        tz1 = tz2;
        tz2 = tmp;
      }
      t0 = Math.max(t0, tz1);
      t1 = Math.min(t1, tz2);
      if (t0 > t1) continue;
    }

    if (t0 > 0.01 && t0 < minT) {
      minT = t0;
    }
  }

  return {
    x: targetX + dx * minT,
    z: targetZ + dz * minT,
    t: minT,
  };
}
