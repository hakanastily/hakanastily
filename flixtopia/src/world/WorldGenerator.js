import { WORLD_WIDTH, WORLD_HEIGHT, ITEM_ID, WEATHER, getSeedId } from '../core/Constants.js';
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

    if (cleanName === 'START') {
      for (let dx = -5; dx <= 5; dx++) {
        if (dx !== 0) world.setFG(spawnX + dx, surfaceY, ITEM_ID.GRASS);
      }
      world.setFG(spawnX + 3, world.spawnY, ITEM_ID.SIGN);
      world.signs.set(
        world.getIndex(spawnX + 3, world.spawnY),
        'GrowSandbox Faz 2! NPC\'lere Wrench ile tıklayıp Trade yap, kendine Wrench ile Profilini aç!'
      );
      world.setFG(spawnX - 3, world.spawnY, ITEM_ID.SIGN);
      world.signs.set(
        world.getIndex(spawnX - 3, world.spawnY),
        'İpucu: Dirt + Rock = Grass | Dirt + Lava = Wood | Kitap ikonu = Growpedia!'
      );
      world.setFG(spawnX + 5, world.spawnY, ITEM_ID.TORCH);
      world.setFG(spawnX - 5, world.spawnY, ITEM_ID.DONATION_BOX);
    } else if (cleanName === 'FARM') {
      for (let row = 0; row < 4; row++) {
        const py = surfaceY - 2 - row * 2;
        for (let x = 22; x <= 78; x++) {
          if (x >= spawnX - 1 && x <= spawnX + 1) continue;
          world.setFG(x, py, x % 14 === 0 ? ITEM_ID.WOOD_PLATFORM : ITEM_ID.DIRT);
        }
      }
      world.setFG(spawnX + 2, world.spawnY, ITEM_ID.SIGN);
      world.signs.set(
        world.getIndex(spawnX + 2, world.spawnY),
        'FARM DÜNYASI — Gaia\'s Beacon, UT ve Magplant 5000 ile otomatik tarım yap!'
      );
    } else if (cleanName === 'BUYWL') {
      world.weather = WEATHER.NIGHT;
      for (let x = 35; x <= 65; x++) {
        if (x !== spawnX) world.setFG(x, surfaceY, ITEM_ID.GOLD_BLOCK);
        for (let y = surfaceY - 4; y <= surfaceY - 1; y++) {
          world.setBG(x, y, ITEM_ID.CHECKER_BG);
        }
        world.setFG(x, surfaceY - 5, ITEM_ID.BRICK);
      }
      for (let y = surfaceY - 4; y <= surfaceY - 1; y++) {
        world.setFG(35, y, ITEM_ID.GLASS_PANE);
        world.setFG(65, y, ITEM_ID.GLASS_PANE);
      }
      world.setFG(42, surfaceY - 4, ITEM_ID.CHANDELIER);
      world.setFG(50, surfaceY - 4, ITEM_ID.CHANDELIER);
      world.setFG(58, surfaceY - 4, ITEM_ID.CHANDELIER);

      // Hazır vitrinler, Vending Machine ve Manken
      world.setFG(45, surfaceY - 1, ITEM_ID.VENDING_MACHINE);
      world.vendingMachines.set(world.getIndex(45, surfaceY - 1), {
        itemId: getSeedId(ITEM_ID.GRASS),
        stock: 200,
        mode: 'per_wl',
        price: 50,
        earnedWLs: 0,
      });

      world.setFG(55, surfaceY - 1, ITEM_ID.DISPLAY_BOX);
      world.displayBoxes.set(world.getIndex(55, surfaceY - 1), {
        itemId: ITEM_ID.ANGEL_WINGS,
      });

      world.setFG(58, surfaceY - 1, ITEM_ID.MANNEQUIN);
      world.mannequins.set(world.getIndex(58, surfaceY - 1), {
        equipped: {
          hat: ITEM_ID.GOLDEN_CROWN,
          face: ITEM_ID.COOL_SHADES,
          shirt: ITEM_ID.RED_HOODIE,
          wings: ITEM_ID.ANGEL_WINGS,
        },
      });

      world.setFG(spawnX + 2, world.spawnY, ITEM_ID.SIGN);
      world.signs.set(
        world.getIndex(spawnX + 2, world.spawnY),
        'BUYWL Ticaret Merkezi — NPC\'lere Wrench ile tıklayıp Trade başlat!'
      );
    } else if (cleanName === 'PARKOUR') {
      world.weather = WEATHER.NIGHT;
      // Başlangıç platformu (x: 4..13)
      for (let x = 4; x <= 13; x++) {
        if (x !== spawnX) world.setFG(x, surfaceY, ITEM_ID.STEEL_BLOCK);
      }
      world.setFG(12, surfaceY - 1, ITEM_ID.PARKOUR_START);
      world.setFG(10, surfaceY - 1, ITEM_ID.SIGN);
      world.signs.set(
        world.getIndex(10, surfaceY - 1),
        'PARKOUR! Mavi bayraktan geçince kronometre başlar, Checkpoint\'lere dokun!'
      );

      // Lav çukuru (x: 14..78, y: 24)
      for (let x = 14; x <= 78; x++) {
        world.setFG(x, surfaceY, ITEM_ID.LAVA);
        world.setFG(x, surfaceY - 1, ITEM_ID.AIR);
      }

      // Etap 1: Klasik atlama blokları + dikenler (x: 16..31)
      const step1 = [16, 17, 20, 21, 24, 25, 28, 29];
      for (const sx of step1) world.setFG(sx, surfaceY - 2, ITEM_ID.WOOD_PLATFORM);
      world.setFG(20, surfaceY - 3, ITEM_ID.SPIKES);

      // Checkpoint 1 (x: 32..35)
      for (let x = 32; x <= 35; x++) world.setFG(x, surfaceY - 2, ITEM_ID.GOLD_BLOCK);
      world.setFG(34, surfaceY - 3, ITEM_ID.CHECKPOINT);
      world.setFG(33, surfaceY - 5, ITEM_ID.TORCH);

      // Etap 2: Kaygan Buz pisti (x: 38..50)
      for (let x = 38; x <= 42; x++) world.setFG(x, surfaceY - 2, ITEM_ID.ICE);
      for (let x = 45; x <= 49; x++) world.setFG(x, surfaceY - 3, ITEM_ID.ICE);
      world.setFG(47, surfaceY - 4, ITEM_ID.SPIKES);

      // Etap 3: Zıplatan Pinball Bumper + Mantar (x: 52..62)
      world.setFG(52, surfaceY - 2, ITEM_ID.BOUNCER);
      world.setFG(56, surfaceY - 5, ITEM_ID.CLOUD_BLOCK);
      world.setFG(57, surfaceY - 5, ITEM_ID.CLOUD_BLOCK);
      world.setFG(60, surfaceY - 4, ITEM_ID.STEEL_BLOCK);
      world.setFG(60, surfaceY - 5, ITEM_ID.MUSHROOM);

      // Checkpoint 2 (x: 64..67)
      for (let x = 64; x <= 67; x++) world.setFG(x, surfaceY - 6, ITEM_ID.GOLD_BLOCK);
      world.setFG(65, surfaceY - 7, ITEM_ID.CHECKPOINT);
      world.setFG(66, surfaceY - 9, ITEM_ID.CHANDELIER);

      // Etap 4: Su havuzu geçişi + final platformlar (x: 70..78)
      for (let x = 70; x <= 74; x++) {
        world.setFG(x, surfaceY - 5, ITEM_ID.GLASS_PANE);
        world.setFG(x, surfaceY - 6, ITEM_ID.WATER);
        world.setFG(x, surfaceY - 7, ITEM_ID.WATER);
      }
      world.setFG(77, surfaceY - 6, ITEM_ID.NEON_BLOCK);

      // Bitiş platformu (x: 79..86)
      for (let x = 79; x <= 86; x++) {
        world.setFG(x, surfaceY - 6, ITEM_ID.GOLD_BLOCK);
        world.setFG(x, surfaceY, ITEM_ID.STEEL_BLOCK);
      }
      world.setFG(82, surfaceY - 7, ITEM_ID.PARKOUR_FINISH);
      world.setFG(84, surfaceY - 7, ITEM_ID.TREASURE_CHEST);
      world.setFG(82, surfaceY - 10, ITEM_ID.CHANDELIER);
    }

    return world;
  }
}
