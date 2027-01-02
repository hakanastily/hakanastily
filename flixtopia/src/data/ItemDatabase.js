import {
  DEFAULT_WEATHER, WEATHER_NAMES,
  ITEM_ID,
  LAYER,
  CATEGORY,
  SORT_GROUP,
  SEED_OFFSET,
  isSeedId,
  getBlockIdFromSeed,
} from '../core/Constants.js';
import { perksOf } from '../systems/Locks.js';

// Açık renklerde koyu, koyu renklerde açık ikinci şerit kullan.
export function tint(hex, target, amount) {
  return '#' + [1, 3, 5].map(i => {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + (target - value) * amount).toString(16).padStart(2, '0');
  }).join('');
}

export function makeBlock(def) {
  const primary = def.seedColor1 || def.color || '#888888';
  const rgb = [1, 3, 5].map(i => parseInt(primary.slice(i, i + 2), 16));
  const dark = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 < 115;
  return {
    layer: LAYER.FG,
    category: CATEGORY.BLOCK,
    solid: true,
    oneWay: false,
    breakable: true,
    hardness: 3,
    autoTile: false,
    transparent: false,
    castsShadow: true,
    farmable: true, // kırınca ve hasatta rastgele tohum verir; tohumu ise her eşyanın vardır (hasSeed)
    seedStyle: null, // 'rainbow' | 'opal': tohum çizgili boyanır
    alwaysDropBlock: false,
    hazard: null,
    isDoor: false,
    dropBox: null, // içine eşya bırakılan kap: 'lid' yumrukla açılıp kapanır, 'open' hep açık (World.js boxAt)
    isSign: false,
    isLock: false,
    lockSize: 0, // alan kilidinin aldığı kare sayısı
    lockWholeWorld: false,
    machineType: null,
    maxStock: 0,
    parkourType: null,
    weatherType: null,
    equipSlot: null,
    doubleJump: false,
    slowFall: false,
    jetpackBoost: false,
    extraRange: 0,
    woodBonus: 0,
    wingKind: null,
    trailColors: null,
    punchPowerBonus: 0,
    airControlBonus: 0,
    waterSpeedMult: 1,
    phantomAlpha: 1,
    spliceDoubleChance: 0,
    charScale: 1,
    nightVisionGlow: false,
    gemBonus: 0,
    doubleHarvestChance: 0,
    xpBonus: 0,
    freeBuildChance: 0,
    nightBoost: false,
    lavaImmune: false,
    stormEvery5: false,
    gravityScale: 1,
    jumpBonus: 0,
    iceControl: false,
    iceSpeedBonus: 0,
    springJumpFx: false,
    hazardResist: false,
    rocketBootsBoost: false,
    shoeTrailColors: null,
    ringEffect: null,
    relicKind: null,
    usable: false,
    useKind: null,
    buff: null,
    surgTool: null,
    isChem: false,
    isIngredient: false,
    isBait: false,
    baitTier: 0,
    isFish: false,
    fishWeight: null,
    fishColor: null,
    speedBonus: 0,
    punchPower: 1,
    digEffect: false, // kazma efekti: sert blok daha az vuruşta kırılır (digHits)
    punchEffectId: null,
    raymanPunch: false,
    flamePunch: false,
    zeusLightning: false,
    dragonBlast: false,
    katanaSlash: false,
    caduceusSpark: false,
    fireTrail: false,
    laserEyes: false,
    petKind: null,
    lightRadius: 0,
    lightColor: null,
    wlValue: 0.02,
    color: '#888888',
    seedColor1: primary,
    seedColor2: tint(primary, dark ? 255 : 0, 0.42),
    tier: 1,
    family: 0, // aynı türün içindeki takım; listede yan yana dururlar
    rarity: 1,
    key: '',
    spriteSpec: null,
    growTime: 25,
    gemMin: 0,
    gemMax: 1,
    gemChance: 0.25,
    desc: 'Temel yapı bloğu.',
    hint: '',
    ...def,
  };
}

export const ITEMS = {
  // --- SABİT TEMEL ARAÇLAR ---
  [ITEM_ID.AIR]: makeBlock({
    id: ITEM_ID.AIR,
    name: 'Air',
    solid: false,
    breakable: false,
    hardness: 0,
    transparent: true,
    castsShadow: false,
    farmable: false,
    color: '#000000',
    rarity: 0,
    wlValue: 0,
    desc: 'Boş hava karesi.',
  }),
  [ITEM_ID.FIST]: makeBlock({
    id: ITEM_ID.FIST,
    name: 'Fist (Yumruk)',
    layer: LAYER.TOOL,
    category: CATEGORY.TOOL,
    solid: false,
    breakable: false,
    hardness: 0,
    transparent: true,
    castsShadow: false,
    farmable: false,
    color: '#f5cba7',
    rarity: 0,
    wlValue: 0,
    desc: 'Blok kırar ve olgunlaşmış ağaçları hasat eder.',
    hint: 'Tıklayarak yumruk at, basılı tutarsan vurmaya devam eder.',
  }),
  [ITEM_ID.WRENCH]: makeBlock({
    id: ITEM_ID.WRENCH,
    name: 'Wrench (İngiliz Anahtarı)',
    layer: LAYER.TOOL,
    category: CATEGORY.TOOL,
    solid: false,
    breakable: false,
    hardness: 0,
    transparent: true,
    castsShadow: false,
    farmable: false,
    color: '#94a3b8',
    rarity: 0,
    wlValue: 0,
    desc: 'Kendine tıklayınca Profili ve Gardırobu açar.',
    hint: 'Kendine: Profil',
  }),
  [ITEM_ID.HAMMER]: makeBlock({
    id: ITEM_ID.HAMMER,
    name: 'Hammer (Çekiç)',
    layer: LAYER.TOOL,
    category: CATEGORY.TOOL,
    solid: false,
    breakable: false,
    hardness: 0,
    transparent: true,
    castsShadow: false,
    farmable: false,
    color: '#b45309',
    rarity: 0,
    wlValue: 0,
    desc: 'Toprağın üstünü çim, düz ve kar arasında değiştirir, birleşen bloğu komşularından ayırır.',
    hint: 'Vurmaya devam edince eski hâline döner.',
  }),

  // --- DÜNYADA OLUŞAN ANA BLOKLAR ---
  [ITEM_ID.DIRT]: makeBlock({
    id: ITEM_ID.DIRT,
    key: 'dirt',
    name: 'Dirt',
    hardness: 3,
    autoTile: true,
    color: '#8b5a2b',
    seedColor1: '#b0602c',
    seedColor2: '#6b2b20',
    rarity: 1,
    growTime: 20,
    gemChance: 0.18,
    gemMin: 1,
    gemMax: 1,
    wlValue: 0.005,
    desc: 'Dünyanın temel toprak bloğu.',
  }),
  [ITEM_ID.CAVE_BG]: makeBlock({
    id: ITEM_ID.CAVE_BG,
    key: 'cave_bg',
    name: 'Cave Background',
    layer: LAYER.BG,
    category: CATEGORY.BG,
    blocksGrass: false,
    solid: false,
    hardness: 3,
    castsShadow: false,
    color: '#4e392a',
    seedColor1: '#4e392a',
    seedColor2: '#2d1f16',
    rarity: 1,
    growTime: 22,
    gemChance: 0.22,
    gemMin: 1,
    gemMax: 2,
    wlValue: 0.005,
    desc: 'Yeraltı mağara arka duvarı. Ön blokların arkasına koyulur, geçişi engellemez.',
  }),
  [ITEM_ID.ROCK]: makeBlock({
    id: ITEM_ID.ROCK,
    key: 'rock',
    name: 'Rock',
    hardness: 8,
    autoTile: true,
    color: '#7c858e',
    seedColor1: '#7c858e',
    seedColor2: '#485057',
    rarity: 2,
    growTime: 30,
    gemChance: 0.55,
    gemMin: 1,
    gemMax: 5,
    wlValue: 0.01,
    desc: 'Sert kaya bloğu. Kırıldığında yüksek oranda Gem (Elmas) düşürür.',
  }),
  [ITEM_ID.LAVA]: makeBlock({
    id: ITEM_ID.LAVA,
    key: 'lava',
    name: 'Lava',
    hardness: 4,
    autoTile: true,
    hazard: 'lava',
    lightRadius: 5,
    lightColor: [255, 115, 35],
    color: '#ff5e1a',
    seedColor1: '#ff5e1a',
    seedColor2: '#ffe14d',
    rarity: 3,
    growTime: 38,
    gemChance: 0.72,
    gemMin: 2,
    gemMax: 10,
    wlValue: 0.015,
    desc: 'Sıcak magma bloğu. Üstüne basarsan yanar ve kapıya ışınlanırsın. Etrafına turuncu ışık yayar.',
  }),
  [ITEM_ID.BEDROCK]: makeBlock({
    id: ITEM_ID.BEDROCK,
    key: 'bedrock',
    autoTile: true,
    name: 'Bedrock',
    breakable: false, // yalnız moderatör kırar ve koyar (World.js MOD_ONLY)
    alwaysDropBlock: true,
    hardness: 9999,
    farmable: false,
    growTime: 3600,
    gemChance: 0,
    color: '#2b2f36',
    seedColor1: '#3b4049',
    seedColor2: '#14161a',
    rarity: 60,
    wlValue: 0,
    desc: 'Dünyanın en altındaki temel kaya katmanı. Yalnız moderatörler kırıp koyabilir.',
  }),
  [ITEM_ID.SIGN]: makeBlock({
    id: ITEM_ID.SIGN,
    key: 'sign',
    name: 'Sign (Tabela)',
    solid: false,
    hardness: 3,
    transparent: true,
    castsShadow: false,
    farmable: false,
    alwaysDropBlock: true,
    isSign: true,
    growTime: 30,
    color: '#a86428',
    rarity: 2,
    desc: 'İngiliz anahtarıyla yazı yazılan ahşap tabela.',
  }),
  [ITEM_ID.WHITE_DOOR]: makeBlock({
    id: ITEM_ID.WHITE_DOOR,
    key: 'white_door',
    name: 'Main Door (White Door)',
    solid: false,
    breakable: false,
    hardness: 9999,
    transparent: true,
    castsShadow: false,
    farmable: false,
    isDoor: true,
    alwaysDropBlock: true,
    growTime: 3600,
    gemChance: 0,
    lightRadius: 3,
    lightColor: [220, 245, 255],
    color: '#ffffff',
    seedColor1: '#e9eef5',
    seedColor2: '#8c9ab0',
    rarity: 60,
    wlValue: 0,
    desc: 'Dünyanın giriş kapısı, oyuncular burada doğar. Yalnız moderatörler kırıp koyabilir.',
  }),
  [ITEM_ID.LINK_DOOR]: makeBlock({
    id: ITEM_ID.LINK_DOOR,
    key: 'kapi',
    name: 'Ahşap Kapı',
    solid: false,
    hardness: 4,
    transparent: true,
    castsShadow: false,
    farmable: false,
    alwaysDropBlock: true,
    isDoor: true,
    growTime: 60,
    color: '#8c5928',
    seedColor2: '#8ec2fc',
    rarity: 5,
    desc: 'Başka bir dünyaya ya da kapıya açılır. Anahtarla ayarlanır. Önündeyken sol tıkla geçilir.',
  }),

  [ITEM_ID.GATE]: makeBlock({
    id: ITEM_ID.GATE,
    key: 'gecit_kapisi',
    name: 'Ahşap Geçit',
    solid: false, // kilitliyken izinsize katıdır (World.js gateShut)
    hardness: 6,
    transparent: true,
    castsShadow: false,
    farmable: false,
    alwaysDropBlock: true,
    isGate: true,
    growTime: 60,
    color: '#c08a4a',
    seedColor2: '#4a5060',
    rarity: 6,
    desc: 'Yürüyünce kendiliğinden açılır, arkandan kapanır. Kilitlersen yalnız buradaki kilitte izni olanlar geçer.',
    hint: 'Anahtarla tıkla: Kilitle ya da herkese aç',
  }),

  [ITEM_ID.OTOMAT]: makeBlock({
    id: ITEM_ID.OTOMAT,
    key: 'otomat',
    name: 'Otomat',
    category: CATEGORY.MACHINE,
    machineType: 'vending',
    solid: false, // önünden geçilir
    transparent: true,
    castsShadow: false,
    hardness: 6,
    farmable: false,
    growTime: 600,
    gemChance: 0,
    color: '#2f8f8a',
    seedColor2: '#e8793a',
    rarity: 25,
    desc: 'İçine bir tür eşya koyup World Lock ile satarsın.',
    hint: 'Anahtarla tıkla: Eşya koy ya da satın al',
  }),

  // --- 1 KAZMA (EL SLOTU) ---
  [ITEM_ID.PICKAXE]: makeBlock({
    id: ITEM_ID.PICKAXE,
    key: 'pickaxe',
    name: 'Pickaxe (Kazma)',
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot: 'hand',
    digEffect: true,
    punchEffectId: 'pickaxe',
    growTime: 1800,
    color: '#94a3b8',
    seedColor1: '#8b9099', // çelik baş, ahşap sap
    seedColor2: '#5f3a1c',
    rarity: 35,
    wlValue: 6,
    desc: 'Kazma efekti verir: taş ve renkli bloklar 8 yerine 6 vuruşta kırılır.',
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  }),

  // --- HER KIYAFET TÜRÜNDEN 1 ADET ---
  [ITEM_ID.TOP_HAT]: makeBlock({
    id: ITEM_ID.TOP_HAT,
    key: 'top_hat',
    name: 'Top Hat',
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot: 'hat',
    color: '#1e293b',
    rarity: 35,
    wlValue: 5,
    desc: 'Kırmızı kurdeleli klasik siyah silindir şapka (Şapka Slotu).',
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  }),
  [ITEM_ID.SPIKY_HAIR]: makeBlock({
    id: ITEM_ID.SPIKY_HAIR,
    key: 'spiky_hair',
    name: 'Anime Spiky Hair',
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot: 'hair',
    color: '#eab308',
    rarity: 30,
    wlValue: 4,
    desc: 'Klasik sarı dikenli Growtopian saçı (Saç Slotu).',
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  }),
  [ITEM_ID.COOL_SHADES]: makeBlock({
    id: ITEM_ID.COOL_SHADES,
    key: 'cool_shades',
    name: 'Cool Shades',
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot: 'face',
    color: '#0f172a',
    rarity: 25,
    wlValue: 3,
    desc: 'Mavi yansımalı klasik siyah güneş gözlüğü (Yüz Slotu).',
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  }),
  [ITEM_ID.RED_HOODIE]: makeBlock({
    id: ITEM_ID.RED_HOODIE,
    key: 'red_hoodie',
    name: 'Red Hoodie',
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot: 'shirt',
    color: '#dc2626',
    rarity: 25,
    wlValue: 3,
    desc: 'Klasik kırmızı kapüşonlu sweatshirt (Üst/Gömlek Slotu).',
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  }),
  [ITEM_ID.BLUE_JEANS]: makeBlock({
    id: ITEM_ID.BLUE_JEANS,
    key: 'blue_jeans',
    name: 'Blue Jeans',
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot: 'pants',
    color: '#1d4ed8',
    rarity: 20,
    wlValue: 2,
    desc: 'Klasik mavi kot pantolon (Pantolon Slotu).',
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  }),
  [ITEM_ID.AIR_ROBINSONS]: makeBlock({
    id: ITEM_ID.AIR_ROBINSONS,
    key: 'air_robinsons',
    name: 'Air Robinsons',
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot: 'shoes',
    speedBonus: 0.25,
    shoeTrailColors: ['#ffffff', '#e0f2fe'],
    color: '#ef4444',
    rarity: 55,
    wlValue: 12,
    desc: 'Yürüme hızını +%25 artırır ve koşarken rüzgar tozu izi bırakır (Ayakkabı Slotu).',
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  }),
  [ITEM_ID.ANGEL_WINGS]: makeBlock({
    id: ITEM_ID.ANGEL_WINGS,
    key: 'angel_wings',
    name: 'Angel Wings',
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot: 'wings',
    doubleJump: true,
    wingKind: 'wing',
    trailColors: ['#ffffff', '#e0f2fe', '#bae6fd'],
    growTime: 1800,
    color: '#f8fafc',
    seedColor1: '#eef6fd',
    seedColor2: '#86b6dc',
    rarity: 60,
    wlValue: 15,
    desc: 'Havada ikinci kez zıplama (Double Jump) veren klasik melek kanadı (Kanat Slotu).',
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  }),
  [ITEM_ID.ECLIPSE_WINGS]: makeBlock({
    id: ITEM_ID.ECLIPSE_WINGS,
    key: 'eclipse_wings',
    name: 'Eclipse Wings',
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot: 'wings',
    doubleJump: true,
    wingKind: 'wing',
    trailColors: ['#ffffff', '#eef3f8', '#c3d0dd'], // yalnız ikinci zıplama kıvılcımı
    noAirTrail: true,
    growTime: 1800,
    color: '#ffffff',
    seedColor1: '#f8fafc',
    seedColor2: '#a9b9ca',
    rarity: 80,
    wlValue: 20,
    desc: 'Havada çırpılan, ikinci kez zıplama (Double Jump) veren bembeyaz yarasa kanadı (Kanat Slotu).',
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  }),
};

// Aynı çizimin renkleri. Çizim: graphics/FrameBlock.js
export const FRAME_BLOCKS = [
  [ITEM_ID.FRAME_GREY, 'gri_blok', 'Gri Blok', '#9a9a9a'],
  [ITEM_ID.FRAME_BLACK, 'siyah_blok', 'Siyah Blok', '#171717'],
  [ITEM_ID.FRAME_WHITE, 'beyaz_blok', 'Beyaz Blok', '#e0e0e0'],
  [ITEM_ID.FRAME_RED, 'kirmizi_blok', 'Kırmızı Blok', '#e03a36'],
  [ITEM_ID.FRAME_ORANGE, 'turuncu_blok', 'Turuncu Blok', '#f5821f'],
  [ITEM_ID.FRAME_YELLOW, 'sari_blok', 'Sarı Blok', '#f6cf2e'],
  [ITEM_ID.FRAME_GREEN, 'yesil_blok', 'Yeşil Blok', '#46b84a'],
  [ITEM_ID.FRAME_TURQUOISE, 'turkuaz_blok', 'Turkuaz Blok', '#25c2ba'],
  [ITEM_ID.FRAME_BLUE, 'mavi_blok', 'Mavi Blok', '#2f74e0'],
  [ITEM_ID.FRAME_PURPLE, 'mor_blok', 'Mor Blok', '#9a42d0'],
  [ITEM_ID.FRAME_BROWN, 'kahverengi_blok', 'Kahverengi Blok', '#94592f'],
  [ITEM_ID.FRAME_RAINBOW, 'rainbow_blok', 'Rainbow Blok', '#e0409a'],
  [ITEM_ID.FRAME_DARK_GREY, 'koyu_gri_blok', 'Koyu Gri Blok', '#38383b'],
  [ITEM_ID.FRAME_DARK_RED, 'koyu_kirmizi_blok', 'Koyu Kırmızı Blok', '#8a1c1f'],
  [ITEM_ID.FRAME_DARK_ORANGE, 'koyu_turuncu_blok', 'Koyu Turuncu Blok', '#b4500e'],
  [ITEM_ID.FRAME_DARK_YELLOW, 'koyu_sari_blok', 'Koyu Sarı Blok', '#a88610'],
  [ITEM_ID.FRAME_DARK_GREEN, 'koyu_yesil_blok', 'Koyu Yeşil Blok', '#1f6b2b'],
  [ITEM_ID.FRAME_DARK_TURQUOISE, 'koyu_turkuaz_blok', 'Koyu Turkuaz Blok', '#10706e'],
  [ITEM_ID.FRAME_DARK_BLUE, 'koyu_mavi_blok', 'Koyu Mavi Blok', '#1b3c8c'],
  [ITEM_ID.FRAME_DARK_PURPLE, 'koyu_mor_blok', 'Koyu Mor Blok', '#56207c'],
  [ITEM_ID.FRAME_DARK_BROWN, 'koyu_kahverengi_blok', 'Koyu Kahverengi Blok', '#4f2c17'],
];
for (const [id, key, name, color] of FRAME_BLOCKS) {
  ITEMS[id] = makeBlock({
    id, key, name, color,
    hardness: 8,
    rarity: 2,
    growTime: 30,
    gemChance: 0.25,
    gemMin: 1,
    gemMax: 2,
    wlValue: 0.01,
    joinsSame: true,
    seedStyle: id === ITEM_ID.FRAME_RAINBOW ? 'rainbow' : null,
    family: 2,
    desc: 'Çerçeveli renkli yapı bloğu.',
  });
}

// Mücevher blokları: [id, anahtar, ad, renk, tohumun ikinci rengi]. Çizim: graphics/GemBlock.js
export const GEM_BLOCKS = [
  [ITEM_ID.GEM_EMERALD, 'zumrut_blok', 'Zümrüt Blok', '#13dc4c', '#00542b'],
  [ITEM_ID.GEM_AMETHYST, 'ametist_blok', 'Ametist Blok', '#963eef', '#eac3ff'],
  [ITEM_ID.GEM_DIAMOND, 'elmas_blok', 'Elmas Blok', '#0caaed', '#d6ffff'],
  [ITEM_ID.GEM_GOLD, 'altin_blok', 'Altın Blok', '#ffb714', '#fff9c2'],
  [ITEM_ID.GEM_RUBY, 'yakut_blok', 'Yakut Blok', '#dc1839', '#600d28'],
];
for (const [id, key, name, color, seedColor2] of GEM_BLOCKS) {
  ITEMS[id] = makeBlock({
    id, key, name, color, seedColor2,
    hardness: 8,
    rarity: 4,
    growTime: 60,
    gemChance: 0.25,
    gemMin: 1,
    gemMax: 2,
    wlValue: 0.01,
    joinsSame: true,
    family: 3,
    desc: `${name.split(' ')[0]} yapı bloğu. Yan yana gelince birleşir.`,
  });
}

// Odun ve yaprak: [id, anahtar, ad, renk, arka plan mı, yaprak mı, açıklama]. Çizim: graphics/WoodLeaf.js
export const WOOD_LEAF_BLOCKS = [
  [ITEM_ID.LOG_BLOCK, 'odun_blok', 'Odun Blok', '#884d26', false, false, 'Budaklı ağaç gövdesi bloğu.'],
  [ITEM_ID.LOG_BACKGROUND, 'odun_arka_plan', 'Odun Arka Plan', '#472410', true, false, 'Koyu odun arka duvarı. Geçişi engellemez.'],
  [ITEM_ID.LEAF_BLOCK, 'yaprak_blok', 'Yaprak Blok', '#59b730', false, true, 'Yan yana gelince birleşen yaprak bloğu.'],
  [ITEM_ID.LEAF_BACKGROUND, 'yaprak_arka_plan', 'Yaprak Arka Plan', '#29601d', true, true, 'Koyu yaprak arka duvarı. Geçişi engellemez.'],
];
for (const [id, key, name, color, isBg, isLeaf, desc] of WOOD_LEAF_BLOCKS) {
  ITEMS[id] = makeBlock({
    id, key, name, color, desc,
    family: 1,
    hardness: isLeaf || isBg ? 3 : 4,
    rarity: 2,
    growTime: 30,
    gemChance: 0.25,
    gemMin: 1,
    gemMax: 2,
    wlValue: 0.01,
    autoTile: isLeaf,
    joinsSame: isLeaf && !isBg,
    ...(isBg && { layer: LAYER.BG, category: CATEGORY.BG, blocksGrass: false, solid: false, castsShadow: false }),
  });
}

// Kilitler: [id, anahtar, ad, renk, alan (0: bütün dünya), sertlik, açıklama]. Kurallar: systems/Locks.js
export const LOCKS = [
  [ITEM_ID.SMALL_LOCK, 'bronze_lock', 'Bronze Lock', '#c26a30', 10, 6, 'Küçük kilit: çevresindeki 10 kareyi korur.'],
  [ITEM_ID.HUGE_LOCK, 'silver_lock', 'Silver Lock', '#8e93a6', 200, 8, 'Dev kilit: çevresindeki 200 kareyi korur.'],
  [ITEM_ID.WORLD_LOCK, 'world_lock', 'World Lock (WL)', '#eea51f', 0, 10, 'Altın dünya kilidi: bütün dünyayı korur. Ek özelliği yoktur. 100 adedi 1 Diamond Lock eder.'],
  [ITEM_ID.RUBY_LOCK, 'ruby_lock', 'Ruby Lock', '#df1f45', 0, 10, 'Parlayan dünya kilidi. World Lock\'tan uzun izin listesi.'],
  [ITEM_ID.RAINBOW_LOCK, 'rainbow_lock', 'Rainbow Lock', '#ff8c12', 0, 10, 'Şeritleri kayan dünya kilidi. Dünyanın havasını seçersin.'],
  [ITEM_ID.AMETHYST_LOCK, 'amethyst_lock', 'Amethyst Lock', '#9a35e6', 0, 10, 'Dünya kilidi. Rainbow\'un her şeyi, ayrıca dünyana giren herkese kendi mesajını gösterir.'],
  [ITEM_ID.STAR_LOCK, 'star_lock', 'Star Lock', '#d9dcf0', 0, 10, 'Çevresinde yıldızlar dönen dünya kilidi. Amethyst\'in her şeyini taşır.'],
  [ITEM_ID.OPAL_LOCK, 'opal_lock', 'Opal Lock', '#e3a8f0', 0, 10, 'Renkleri akan dünya kilidi. Star\'ın her şeyi, ayrıca çevresini aydınlatır.'],
  [ITEM_ID.OBSIDIAN_LOCK, 'obsidian_lock', 'Obsidian Lock', '#5a3b90', 0, 10, 'Çekirdeği atan, mor auralı dünya kilidi. Opal\'ın her şeyi, ayrıca girişte yıldızlı karşılama.'],
  [ITEM_ID.DRAGON_LOCK, 'dragon_lock', 'Dragon Lock', '#cf3022', 0, 10, 'Alevler saçan dünya kilidi. Obsidian\'ın her şeyi, ayrıca dünyana yalnız izinlileri alabilirsin.'],
  [ITEM_ID.DIAMOND_LOCK, 'diamond_lock', 'Diamond Lock (DL)', '#2cc0ec', 0, 10, 'En değerli dünya kilidi, 100 World Lock eder. Dragon Lock\'un her şeyi ve en uzun izin listesi.'],
];
for (const [id, key, name, color, lockSize, hardness, desc] of LOCKS) {
  const perks = perksOf(id);
  ITEMS[id] = makeBlock({
    id, key, name, color, lockSize, hardness, desc,
    category: CATEGORY.LOCK,
    isLock: true,
    lockWholeWorld: !lockSize,
    transparent: true,
    castsShadow: false,
    farmable: false,
    growTime: Math.max(60, perks.price / 2), // pahalı kilit daha geç büyür
    seedColor2: { [ITEM_ID.DRAGON_LOCK]: '#f2a81d', [ITEM_ID.STAR_LOCK]: '#e0a020' }[id] || tint(color, 0, 0.42), // altın süsler
    seedStyle: { [ITEM_ID.RAINBOW_LOCK]: 'rainbow', [ITEM_ID.OPAL_LOCK]: 'opal' }[id] || null,
    gemChance: 0,
    rarity: lockSize ? 10 : 40,
    wlValue: perks.price / 2000, // listede ucuzdan pahalıya
    ...(perks.light && { lightRadius: 6, lightColor: [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) }),
    hint: 'İngiliz anahtarı: izinler ve ayarlar.',
  });
}

// Hava makineleri: her hava için bir makine. Vurunca dünyanın havası değişir (World.js switchWeather).
// Çizim: graphics/WeatherMachine.js. [hava, tohumun iki rengi]
export const WEATHER_MACHINES = [
  ['sunny', '#4f9fd8', '#ffd35c'], ['night', '#24386b', '#dde6f4'], ['rainy', '#6d8294', '#bae6fd'], ['snowy', '#a9c6da', '#ffffff'],
  ['sunset', '#c9587a', '#ffbf6b'], ['autumn', '#d9652d', '#e5a035'], ['beach', '#2f97d8', '#ecd398'], ['city', '#3b2f6b', '#ffd66b'],
  ['underwater', '#14638a', '#f5a24a'], ['galaxy', '#402163', '#f0a07a'], ['midnight_purple', '#5a3186', '#ecdcff'], ['harvest_moon', '#8f6a2c', '#f8c04f'],
  ['spooky', '#33214c', '#f19a45'], ['ghost', '#4d8284', '#e9fff7'], ['volcanic', '#57282b', '#ee5f26'], ['valentine', '#d57fa4', '#e8567f'],
  ['st_patrick', '#2f8046', '#7bd184'], ['party', '#7f2d88', '#22d3ee'], ['matrix', '#14713a', '#4ade80'], ['warp', '#15568a', '#8cdcfa'],
].map(([weather, color, color2]) => [ITEM_ID[`WEATHER_${weather.toUpperCase()}`], weather, color, color2]);
for (const [id, weather, color, seedColor2] of WEATHER_MACHINES) {
  ITEMS[id] = makeBlock({
    id, color, seedColor2,
    key: `hava_${weather}`,
    name: `Hava Makinesi: ${WEATHER_NAMES[weather]}`,
    category: CATEGORY.WEATHER,
    weatherType: weather,
    solid: false, // önünden geçilir
    transparent: true,
    hardness: 6,
    farmable: false,
    growTime: 600,
    gemChance: 0,
    rarity: 25,
    wlValue: 1,
    castsShadow: false,
    desc: `Vurunca dünyanın havasını değiştirir (${WEATHER_NAMES[weather]}).${weather === DEFAULT_WEATHER ? ' Oyunun ana havasıdır.' : ' Biraz bekleyip yeniden vurunca ana havaya döner.'}`,
    hint: 'Vur: aç ya da kapat. Vurmaya devam edersen kırılır.',
  });
}

// Eski kıyafetler oyundan kaldırıldı; yenileri bunun altında eklenir
const REMOVED_SLOTS = ['hair', 'hat', 'face', 'shirt', 'pants', 'shoes'];
for (const [id, item] of Object.entries(ITEMS)) {
  if (REMOVED_SLOTS.includes(item.equipSlot)) delete ITEMS[id];
}

// Saçlar ve bandana yalnız görünüştür. Çizim: graphics/Hair.js
export const HAIR_ITEMS = [
  [ITEM_ID.HAIR_POMPADOUR, 'kabarik_sac', 'Kabarık Saç', '#522b16', '#e08a12', 'Öne doğru kabaran, parlak kahverengi saç.'],
  [ITEM_ID.HAIR_SPIKY, 'dikenli_sac', 'Dikenli Saç', '#7c4019', '#b35c17', 'Dağınık dikenli kahverengi saç.'],
  [ITEM_ID.HAIR_CURTAIN, 'percemli_sac', 'Perçemli Saç', '#5b3317', '#a8683c', 'Ortadan ayrılan perçemli kahverengi saç.'],
  [ITEM_ID.BANDANA, 'bandana', 'Bandana', '#dc2626', '#f0504c', 'Her saçın üstüne bağlanan kırmızı bandana.', 'hat'],
];
for (const [id, key, name, color, seedColor2, desc, equipSlot = 'hair'] of HAIR_ITEMS) {
  ITEMS[id] = makeBlock({
    id, key, name, color, seedColor2, desc,
    layer: LAYER.WEARABLE,
    category: CATEGORY.WEARABLE,
    solid: false,
    breakable: false,
    farmable: false,
    equipSlot,
    growTime: 1800,
    rarity: 30,
    wlValue: 4,
    hint: 'Çift tıkla veya "Giy" butonuna bas.',
  });
}

// Deneme: false yapılınca Eclipse Wings oyundan kalkar, envanterlerdeki kopyaları da silinir
const ECLIPSE_WINGS_ON = true;
if (!ECLIPSE_WINGS_ON) delete ITEMS[ITEM_ID.ECLIPSE_WINGS];

export const ITEM_KEY_MAP = {};
for (const item of Object.values(ITEMS)) {
  if (item.key) ITEM_KEY_MAP[item.key] = item.id;
}

const EQUIP_SLOT_ORDER = {
  wings: 1,
  hand: 2,
  hair: 3,
  hat: 4,
  face: 5,
  shirt: 6,
  pants: 7,
  shoes: 8,
  ring: 9,
  relic: 10,
  pet: 11,
};

/** Kazma efektiyle kaç vuruşta kırılır. 3 vuruşluk yumuşak blok değişmez, serti dörtte bir azalır (8 → 6). */
export const digHits = (hardness) => (hardness <= 3 ? hardness : Math.round(hardness * 0.75));

/** Atılamayan, silinemeyen ve slot harcamayan sabit araçlar. */
export const TOOL_IDS = [ITEM_ID.FIST, ITEM_ID.WRENCH, ITEM_ID.HAMMER];
export const isTool = (id) => TOOL_IDS.includes(id);
/** Boş kare ve sabit araçlar dışında her eşyanın tohumu vardır. */
export const hasSeed = (item) => item.id !== ITEM_ID.AIR && !isTool(item.id);
export const growText = (sec) => (sec < 120 ? `${sec} sn` : sec < 7200 ? `${Math.round(sec / 60)} dk` : `${Math.round(sec / 3600)} saat`);
export const isWearable = (item) => item.layer === LAYER.WEARABLE || Boolean(item.equipSlot);

/**
 * Eşya türleri. Yazılış sırası bütün listelerin sırasıdır; renk envanter gözünün alt çizgisidir.
 * Kırmızı yalnız atılamayan araçlarındır. Kurallar: AGENTS.md "Oyun kuralları".
 */
export const ITEM_KINDS = {
  tool: { label: 'ARAÇ', color: '#ff5d52', group: SORT_GROUP.PINNED },
  lock: { label: 'KİLİT', color: '#facc15', group: SORT_GROUP.LOCKS },
  block: { label: 'ÖN BLOK', color: '#e08a3c', group: SORT_GROUP.BLOCKS },
  bg: { label: 'ARKA DUVAR', color: '#5aa9e6', group: SORT_GROUP.BLOCKS },
  machine: { label: 'MAKİNE', color: '#22d3ee', group: SORT_GROUP.BLOCKS },
  weather: { label: 'HAVA MAKİNESİ', color: '#a5b4fc', group: SORT_GROUP.BLOCKS },
  seed: { label: 'TOHUM', color: '#5fd068', group: SORT_GROUP.SEEDS },
  wearable: { label: 'KIYAFET', color: '#b277e0', group: SORT_GROUP.COSMETICS },
  pet: { label: 'PET', color: '#f472b6', group: SORT_GROUP.COSMETICS },
  profession: { label: 'MESLEK', color: '#f3ead7', group: SORT_GROUP.PROFESSION },
};
const KIND_ORDER = Object.keys(ITEM_KINDS);

export function getItemKind(item) {
  if (isTool(item.id)) return 'tool';
  if (item.isSeed || item.category === CATEGORY.SEED) return 'seed';
  if (item.isLock || item.category === CATEGORY.LOCK) return 'lock';
  if (item.category === CATEGORY.PET || item.equipSlot === 'pet') return 'pet';
  if (isWearable(item)) return 'wearable';
  if (item.category === CATEGORY.PROFESSION || item.layer === LAYER.TOOL) return 'profession';
  if (item.weatherType || item.category === CATEGORY.WEATHER) return 'weather';
  if (item.machineType || item.parkourType || item.category === CATEGORY.MACHINE) return 'machine';
  return item.layer === LAYER.BG ? 'bg' : 'block';
}

/** Bütün eşya listelerinin sırası: tür, takım, nadirlik, ad. Eklenme sırası ve ID kullanılmaz. */
export function compareItems(a, b) {
  const kind = getItemKind(a);
  const by = KIND_ORDER.indexOf(kind) - KIND_ORDER.indexOf(getItemKind(b));
  if (by) return by;
  if (kind === 'tool') return TOOL_IDS.indexOf(a.id) - TOOL_IDS.indexOf(b.id);
  if (kind === 'wearable') {
    const slot = (EQUIP_SLOT_ORDER[a.equipSlot] || 20) - (EQUIP_SLOT_ORDER[b.equipSlot] || 20);
    if (slot) return slot;
  }
  if (kind === 'lock' && a.wlValue !== b.wlValue) return a.wlValue - b.wlValue;
  return (a.family - b.family) || (a.rarity - b.rarity) || a.name.localeCompare(b.name, 'tr');
}

const seedCache = new Map();

export function getItem(id) {
  if (isSeedId(id)) {
    if (seedCache.has(id)) return seedCache.get(id);
    const blockId = getBlockIdFromSeed(id);
    const base = ITEMS[blockId];
    if (!base || !hasSeed(base)) return ITEMS[ITEM_ID.AIR];
    const seedDef = {
      id,
      key: base.key ? `${base.key}_seed` : `item_${blockId}_seed`,
      blockId,
      isSeed: true,
      name: `${base.name} Seed`,
      layer: LAYER.FG,
      category: CATEGORY.SEED,
      solid: false,
      oneWay: false,
      breakable: false,
      hardness: 0,
      transparent: true,
      castsShadow: false,
      color: base.seedColor1 || base.color,
      seedColor1: base.seedColor1,
      seedColor2: base.seedColor2,
      seedStyle: base.seedStyle,
      family: base.family,
      rarity: base.rarity,
      growTime: base.growTime || 30,
      wlValue: Math.max(0.005, (base.wlValue || 0.02) * 1.6),
      desc: `${base.name} ağacı büyütür (${growText(base.growTime || 30)}).`,
      hint: 'Zemine ekerek yetiştir.',
    };
    seedCache.set(id, seedDef);
    return seedDef;
  }
  return ITEMS[id] || ITEMS[ITEM_ID.AIR];
}

/** Etiket ve tür rengi. */
export const getItemTypeMeta = (item) => ITEM_KINDS[getItemKind(item || ITEMS[ITEM_ID.AIR])];

export function getAllSpawnableItems() {
  const list = [];
  for (const key of Object.keys(ITEMS)) {
    const id = Number(key);
    const item = ITEMS[id];
    if (id === ITEM_ID.AIR || isTool(id)) continue;
    list.push(item, getItem(id + SEED_OFFSET));
  }
  return list.sort(compareItems);
}

export function findItemByName(query) {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const all = getAllSpawnableItems();
  const asNum = Number(q);
  if (!Number.isNaN(asNum)) {
    const foundById = all.find((it) => it.id === asNum);
    return foundById || null; // sayı yazıldıysa yalnız ID aranır
  }
  const exact = all.find(
    (it) =>
      (it.key && it.key.toLowerCase() === q) ||
      it.name.toLowerCase() === q ||
      it.name.toLowerCase().replace(/\s+/g, '') === q.replace(/\s+/g, '')
  );
  if (exact) return exact;
  const aliases = {
    kazma: ITEM_ID.PICKAXE,
    pick: ITEM_ID.PICKAXE,
    wings: ITEM_ID.ANGEL_WINGS,
    angel: ITEM_ID.ANGEL_WINGS,
    hat: ITEM_ID.TOP_HAT,
    hair: ITEM_ID.HAIR_POMPADOUR,
    shades: ITEM_ID.COOL_SHADES,
    hoodie: ITEM_ID.RED_HOODIE,
    jeans: ITEM_ID.BLUE_JEANS,
    shoes: ITEM_ID.AIR_ROBINSONS,
    boots: ITEM_ID.AIR_ROBINSONS,
    cave: ITEM_ID.CAVE_BG,
    wl: ITEM_ID.WORLD_LOCK,
    dl: ITEM_ID.DIAMOND_LOCK,
  };
  if (aliases[q]) return getItem(aliases[q]);
  return all.find((it) => it.name.toLowerCase().includes(q) || (it.key && it.key.toLowerCase().includes(q))) || null;
}
