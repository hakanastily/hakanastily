import { ITEM_ID as I } from '../core/Constants.js';

/**
 * SPLICE_TREE: iki tohumun birleşince verdiği ağaç.
 * Format: [SeedA_BlockID, SeedB_BlockID, Result_BlockID]
 * Keşfedilen tarifler sırayla kaydedilir: yeni tarifi sona ekle, sırayı değiştirme.
 */
export const SPLICE_TREE = [
  // Dünyada bulunan tohumlardan ana renkler
  [I.DIRT, I.ROCK, I.FRAME_GREY],
  [I.CAVE_BG, I.ROCK, I.FRAME_BLACK],
  [I.DIRT, I.CAVE_BG, I.FRAME_BROWN],
  [I.DIRT, I.LAVA, I.FRAME_RED],
  [I.ROCK, I.LAVA, I.FRAME_YELLOW],
  [I.CAVE_BG, I.LAVA, I.FRAME_BLUE],
  [I.FRAME_GREY, I.ROCK, I.FRAME_WHITE],

  // Renk karışımları
  [I.FRAME_RED, I.FRAME_YELLOW, I.FRAME_ORANGE],
  [I.FRAME_YELLOW, I.FRAME_BLUE, I.FRAME_GREEN],
  [I.FRAME_GREEN, I.FRAME_BLUE, I.FRAME_TURQUOISE],
  [I.FRAME_RED, I.FRAME_BLUE, I.FRAME_PURPLE],
  [I.FRAME_ORANGE, I.FRAME_TURQUOISE, I.FRAME_RAINBOW],

  // Renk + siyah = koyu renk
  [I.FRAME_GREY, I.FRAME_BLACK, I.FRAME_DARK_GREY],
  [I.FRAME_RED, I.FRAME_BLACK, I.FRAME_DARK_RED],
  [I.FRAME_ORANGE, I.FRAME_BLACK, I.FRAME_DARK_ORANGE],
  [I.FRAME_YELLOW, I.FRAME_BLACK, I.FRAME_DARK_YELLOW],
  [I.FRAME_GREEN, I.FRAME_BLACK, I.FRAME_DARK_GREEN],
  [I.FRAME_TURQUOISE, I.FRAME_BLACK, I.FRAME_DARK_TURQUOISE],
  [I.FRAME_BLUE, I.FRAME_BLACK, I.FRAME_DARK_BLUE],
  [I.FRAME_PURPLE, I.FRAME_BLACK, I.FRAME_DARK_PURPLE],
  [I.FRAME_BROWN, I.FRAME_BLACK, I.FRAME_DARK_BROWN],
];

const _uniqueRecipes = [];
const recipeMap = new Map();

for (const [a, b, res] of SPLICE_TREE) {
  if (!a || !b || !res || a === b) continue;
  const minId = Math.min(a, b);
  const maxId = Math.max(a, b);
  const key = `${minId}:${maxId}`;
  if (recipeMap.has(key)) continue;
  recipeMap.set(key, res);
  _uniqueRecipes.push([a, b, res]);
}

export const SPLICING_RECIPES = _uniqueRecipes;

export function findSpliceResult(blockIdA, blockIdB) {
  if (blockIdA === blockIdB) return null;
  const minId = Math.min(blockIdA, blockIdB);
  const maxId = Math.max(blockIdA, blockIdB);
  return recipeMap.get(`${minId}:${maxId}`) || null;
}

export function getRecipesForResult(resultBlockId) {
  return SPLICING_RECIPES.filter(([, , res]) => res === resultBlockId);
}

export function getRecipesUsingIngredient(blockId) {
  return SPLICING_RECIPES.filter(([a, b]) => a === blockId || b === blockId);
}
