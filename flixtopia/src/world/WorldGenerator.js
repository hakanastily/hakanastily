import { WORLD_WIDTH, WORLD_HEIGHT, ITEM_ID } from '../core/Constants.js';
import { World } from './World.js';

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class WorldGenerator {
  static generate(worldName = 'START') {
    const cleanName = worldName.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '') || 'START';
    const world = new World(cleanName);
    const rng = createRng(hashString(cleanName));

    const surfaceY = 24;
    const lavaStartY = 48;
    const bedrockStartY = 54;

    const spawnX =
      cleanName === 'PARKOUR'
        ? 8
        : cleanName === 'START' || cleanName === 'FARM' || cleanName === 'BUYWL'
          ? 50
          : 32 + Math.floor(rng() * 36);

    world.spawnX = spawnX;
    world.spawnY = surfaceY - 1;

    for (let y = 0; y < WORLD_HEIGHT; y++) {
      for (let x = 0; x < WORLD_WIDTH; x++) {
        if (y < surfaceY) {
          world.setFG(x, y, ITEM_ID.AIR);
          world.setBG(x, y, ITEM_ID.AIR);
          continue;
        }

        world.setBG(x, y, ITEM_ID.CAVE_BG);

        if (y >= bedrockStartY) {
          world.setFG(x, y, ITEM_ID.BEDROCK);
          continue;
        }

        if (y >= lavaStartY) {
          const r = rng();
          if (r < 0.24) world.setFG(x, y, ITEM_ID.LAVA);
          else if (r < 0.56) world.setFG(x, y, ITEM_ID.ROCK);
          else world.setFG(x, y, ITEM_ID.DIRT);
          continue;
        }

        if (y === surfaceY) {
          world.setFG(x, y, ITEM_ID.DIRT);
          continue;
        }

        const depthRatio = (y - surfaceY) / (lavaStartY - surfaceY);
        const rockChance = 0.045 + depthRatio * 0.14;
        world.setFG(x, y, rng() < rockChance ? ITEM_ID.ROCK : ITEM_ID.DIRT);
      }
    }

    for (let i = 0; i < 18; i++) {
      const cx = 3 + Math.floor(rng() * (WORLD_WIDTH - 6));
      const cy = surfaceY + 4 + Math.floor(rng() * (lavaStartY - surfaceY - 6));
      const radius = 1 + Math.floor(rng() * 2);
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy <= radius * radius + 1 && rng() < 0.72) {
            world.setFG(cx + dx, cy + dy, ITEM_ID.ROCK);
          }
        }
      }
    }

    world.setFG(spawnX, world.spawnY, ITEM_ID.WHITE_DOOR);
    world.setFG(spawnX, surfaceY, ITEM_ID.BEDROCK);
    world.placedDirt.clear();
    world.placedBg.clear(); // buraya kadarki her arka plan doğal

    return world;
  }
}
