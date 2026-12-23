import { ITEM_ID, LAYER, CATEGORY, WEATHER } from '../core/Constants.js';

/**
 * PAKET 1: DEV BLOK, DUVAR, FARMABLE, MAKİNE, KİLİT & 20 WEATHER KATALOĞU
 * Kompakt 1-satırlık addBlock / addLock / addWeather helper'ları ile sıfır kısaltma!
 */
export const PAKET1_ITEMS = [];

function B(id, name, tier, color, seedC2, rarity, grow, gemMax, wlVal, spec, desc, extra = {}) {
  PAKET1_ITEMS.push({
    id,
    name,
    tier,
    layer: extra.layer || LAYER.FG,
    category: extra.category || (extra.layer === LAYER.BG ? CATEGORY.BG : CATEGORY.BLOCK),
    solid: extra.solid !== undefined ? extra.solid : (extra.layer === LAYER.BG ? false : true),
    oneWay: Boolean(extra.oneWay),
    transparent: Boolean(extra.transparent),
    castsShadow: extra.castsShadow !== undefined ? extra.castsShadow : (extra.layer === LAYER.BG ? false : true),
    autoTile: extra.autoTile !== undefined ? extra.autoTile : (extra.layer === LAYER.BG ? false : true),
    farmable: extra.farmable !== undefined ? extra.farmable : true,
    alwaysDropBlock: Boolean(extra.alwaysDropBlock),
    hardness: extra.hardness || Math.min(8, 2 + tier),
    hazard: extra.hazard || null,
    isDoor: Boolean(extra.isDoor),
    isSign: Boolean(extra.isSign),
    isLock: Boolean(extra.isLock),
    lockRadius: extra.lockRadius || 0,
    lockWholeWorld: Boolean(extra.lockWholeWorld),
    machineType: extra.machineType || null,
    weatherType: extra.weatherType || null,
    lightRadius: extra.lightRadius || 0,
    lightColor: extra.lightColor || null,
    color,
    seedColor1: color,
    seedColor2: seedC2,
    rarity,
    growTime: grow,
    gemChance: Math.min(0.96, 0.28 + tier * 0.12),
    gemMin: Math.max(1, Math.floor(gemMax * 0.25)),
    gemMax,
    wlValue: wlVal,
    spriteSpec: spec,
    desc,
    hint: extra.hint || '',
  });
}

function L(id, name, color, hi, dark, emblem, emblem2, radius, wholeWorld, rarity, wlVal, desc) {
  B(id, name, wholeWorld ? 5 : 3, color, hi, rarity, 0, 0, wlVal,
    { kind: 'padlock', base: color, hi, dark, emblem, emblem2 }, desc,
    { category: CATEGORY.LOCK, autoTile: false, farmable: false, alwaysDropBlock: true, hardness: 4, isLock: true, lockRadius: radius, lockWholeWorld: wholeWorld, hint: 'Wrench ile kilit ayarlarını düzenle.' }
  );
}

function W(id, name, weatherType, screenBg, iconKind, accent, rarity, wlVal, desc) {
  B(id, name, 4, accent, screenBg, rarity, 0, 0, wlVal,
    { kind: 'weather_machine', screenBg, iconKind, accent }, desc,
    { category: CATEGORY.WEATHER, autoTile: false, farmable: false, alwaysDropBlock: true, hardness: 4, weatherType, lightRadius: 2, lightColor: [180, 225, 255], hint: 'Yerleştir veya Wrench ile bu havayı aktif et!' }
  );
}

// ==================== 1. EK KİLİTLER & EKONOMİ (5 YENİ) ====================
L(ITEM_ID.BUILDERS_LOCK, "Builder's Lock", '#f97316', '#fdba74', '#7c2d12', '#fef08a', '#ffffff', 4, false, 18, 0.4, '9×9 orta-geniş inşaat alanını koruyan turuncu kilit.');
L(ITEM_ID.RUBY_LOCK, 'Ruby Lock', '#e11d48', '#fda4af', '#881337', '#ffffff', '#fecdd3', 8, false, 28, 0.85, '17×17 geniş alanı koruyan yakut kilit.');
L(ITEM_ID.EMERALD_LOCK, 'Emerald Lock', '#10b981', '#6ee7b7', '#064e3b', '#fef08a', '#ffffff', 0, true, 75, 5, 'Zümrüt kaplamalı özel Dünya Kilidi (her dünyaya 1 dünya kilidi).');
L(ITEM_ID.ROYAL_LOCK, 'Royal Lock', '#7c3aed', '#d8b4fe', '#3b0764', '#facc15', '#fef08a', 0, true, 120, 25, 'Altın taç amblemli kraliyet Dünya Kilidi.');
L(ITEM_ID.MYTHIC_LOCK, 'Mythic Lock', '#ec4899', '#fbcfe8', '#831843', '#22d3ee', '#ffffff', 0, true, 180, 150, 'Efsanevi pembe-turkuaz kristal Dünya Kilidi.');

// ==================== 2. TEMEL & DOĞA BLOKLARI (24 YENİ) ====================
B(ITEM_ID.MUD, 'Mud', 1, '#5c3d2e', '#3b2419', 3, 24, 3, 0.015, { kind: 'soil', base: '#5c3d2e', speck: '#3b2419' }, 'Islak bataklık çamuru bloğu.');
B(ITEM_ID.CLAY, 'Clay', 1, '#a87c65', '#c9a38d', 4, 26, 4, 0.02, { kind: 'soil', base: '#a87c65', speck: '#d6b6a3' }, 'Pişirilebilir yumuşak seramik kili.');
B(ITEM_ID.SNOW, 'Snow Block', 2, '#f1f5f9', '#bae6fd', 5, 30, 5, 0.025, { kind: 'snow', base: '#f1f5f9', top: '#ffffff', shadow: '#cbd5e1' }, 'Kış dünyalarının yumuşak kar bloğu.');
B(ITEM_ID.SNOW_FROST, 'Snow Frost', 2, '#e0f2fe', '#7dd3fc', 7, 34, 6, 0.03, { kind: 'snow', base: '#bae6fd', top: '#ffffff', shadow: '#38bdf8' }, 'Üstü buz kristali tutmuş soğuk kırağı bloğu.', { hazard: 'ice' });
B(ITEM_ID.WOOD_LOG, 'Timber Log', 2, '#784421', '#b57b42', 5, 32, 5, 0.025, { kind: 'log', base: '#784421', bark: '#4a2810', ring: '#d9a066' }, 'Doğal kabuklu kalın ağaç gövdesi.');
B(ITEM_ID.JUNGLE_LEAVES, 'Jungle Leaves', 2, '#15803d', '#4ade80', 6, 32, 5, 0.025, { kind: 'leaves', base: '#15803d', accent: '#4ade80', berry: '#facc15' }, 'Tropik orman yaprakları bloğu.');
B(ITEM_ID.PINE_LEAVES, 'Pine Tree Foliage', 2, '#065f46', '#34d399', 6, 34, 5, 0.025, { kind: 'leaves', base: '#065f46', accent: '#10b981', berry: '#f1f5f9' }, 'Kuzey çam ağacı yaprağı.');
B(ITEM_ID.CACTUS, 'Cactus', 2, '#16a34a', '#bbf7d0', 7, 36, 7, 0.04, { kind: 'cactus', base: '#16a34a', hi: '#4ade80', spike: '#fef08a' }, 'Dikenli çöl kaktüsü! Temas edersen can yakar.', { solid: false, transparent: true, castsShadow: false, autoTile: false, hazard: 'spike' });
B(ITEM_ID.TULIP, 'Tulip', 2, '#ec4899', '#22c55e', 6, 34, 6, 0.035, { kind: 'flower', petal: '#ec4899', center: '#fde047', stem: '#16a34a' }, 'Canlı pembe bahçe lalesi.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.SUNFLOWER, 'Sunflower', 2, '#facc15', '#78350f', 7, 36, 7, 0.04, { kind: 'flower', petal: '#facc15', center: '#78350f', stem: '#15803d' }, 'Güneşe dönen büyük altın ayçiçeği.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.STARLIGHT_CLOUD, 'Starlight Cloud', 4, '#c084fc', '#fef08a', 18, 60, 18, 0.2, { kind: 'cloud', base: '#a855f7', hi: '#f3e8ff', star: '#fef08a' }, 'Yıldız tozu saçan tek yönlü mor bulut platformu.', { solid: false, oneWay: true, transparent: true, castsShadow: false, autoTile: false, lightRadius: 4, lightColor: [192, 132, 252] });
B(ITEM_ID.SEAWEED, 'Seaweed', 2, '#0d9488', '#5eead4', 7, 36, 6, 0.03, { kind: 'vine', base: '#0f766e', accent: '#2dd4bf' }, 'Okyanus dibi yosunu (su içinde tırmanılabilir).', { solid: false, transparent: true, castsShadow: false, autoTile: false, hazard: 'ladder' });
B(ITEM_ID.STALAGMITE, 'Stalagmite', 2, '#64748b', '#cbd5e1', 8, 40, 7, 0.04, { kind: 'stalagmite', base: '#64748b', hi: '#cbd5e1' }, 'Sivri mağara sarkıt-dikiti.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.GRAVEL, 'Gravel', 1, '#9ca3af', '#4b5563', 3, 24, 3, 0.015, { kind: 'soil', base: '#9ca3af', speck: '#4b5563' }, 'Sıkıştırılmış gri çakıl taşı.');
B(ITEM_ID.RED_SAND, 'Red Sand', 2, '#c2410c', '#fb923c', 5, 30, 5, 0.025, { kind: 'soil', base: '#c2410c', speck: '#fdba74' }, 'Kanyon kızıl çöl kumu.');
B(ITEM_ID.PERMAFROST, 'Permafrost', 3, '#38bdf8', '#e0f2fe', 11, 44, 10, 0.09, { kind: 'stone', base: '#0284c7', vein: '#e0f2fe' }, 'Hiç erimeyen donmuş kutup toprağı.', { hazard: 'ice' });
B(ITEM_ID.GLOWING_MUSHROOM, 'Glowing Mushroom', 3, '#22d3ee', '#a855f7', 13, 48, 12, 0.12, { kind: 'mushroom_glow', cap: '#22d3ee', spot: '#f0abfc', stem: '#e0f2fe' }, 'Mağaraları turkuaz ışıkla aydınlatan zıplatan mantar.', { solid: false, transparent: true, castsShadow: false, autoTile: false, hazard: 'bouncer', lightRadius: 5, lightColor: [34, 211, 238] });
B(ITEM_ID.AUTUMN_LEAVES, 'Autumn Leaves', 2, '#ea580c', '#facc15', 7, 36, 6, 0.035, { kind: 'leaves', base: '#ea580c', accent: '#facc15', berry: '#dc2626' }, 'Sonbahar kızıl-sarı yaprak bloğu.');
B(ITEM_ID.SAKURA_LEAVES, 'Sakura Leaves', 3, '#f472b6', '#fdf2f8', 11, 44, 10, 0.08, { kind: 'leaves', base: '#f472b6', accent: '#fbcfe8', berry: '#ffffff' }, 'Bahar kiraz çiçeği yaprak bloğu.');
B(ITEM_ID.SWAMP_MOSS, 'Swamp Moss', 2, '#3f6212', '#84cc16', 6, 32, 5, 0.025, { kind: 'soil', base: '#3f6212', speck: '#84cc16' }, 'Yumuşak bataklık yosun zemini.');
B(ITEM_ID.VOLCANIC_ASH, 'Volcanic Ash', 2, '#3f3f46', '#f97316', 7, 36, 7, 0.035, { kind: 'soil', base: '#3f3f46', speck: '#f97316' }, 'Sıcak kor benekli volkanik kül bloğu.');
B(ITEM_ID.BASALT, 'Basalt', 3, '#27272a', '#52525b', 10, 44, 9, 0.07, { kind: 'stone', base: '#27272a', vein: '#52525b' }, 'Koyu altıgen volkanik bazalt kayası.');
B(ITEM_ID.PEAT_SOIL, 'Peat Soil', 1, '#422006', '#713f12', 4, 26, 4, 0.02, { kind: 'soil', base: '#422006', speck: '#854d0e' }, 'Verimli koyu turba toprağı.');
B(ITEM_ID.RED_CORAL, 'Red Reef Coral', 3, '#dc2626', '#fda4af', 12, 46, 11, 0.09, { kind: 'leaves', base: '#dc2626', accent: '#fb7185', berry: '#fde047' }, 'Canlı kızıl mercan bloğu.');

// ==================== 3. YAPI, MİMARİ & DEKOR BLOKLARI (65 YENİ) ====================
B(ITEM_ID.RED_BRICK, 'Red Brick', 2, '#dc2626', '#f8fafc', 7, 40, 7, 0.05, { kind: 'brick', base: '#dc2626', mortar: '#e2e8f0' }, 'Parlak kırmızı klasik ev tuğlası.');
B(ITEM_ID.CASTLE_STONE, 'Castle Stone', 3, '#475569', '#94a3b8', 11, 48, 10, 0.08, { kind: 'brick', base: '#475569', mortar: '#1e293b' }, 'Orta çağ şato duvar taşı.');
B(ITEM_ID.GRANITE, 'Granite', 2, '#94a3b8', '#e2e8f0', 8, 40, 8, 0.05, { kind: 'stone', base: '#94a3b8', vein: '#e2e8f0' }, 'Benekli dayanıklı granit blok.');
B(ITEM_ID.SLATE, 'Slate Tile', 3, '#334155', '#64748b', 10, 44, 9, 0.07, { kind: 'brick', base: '#334155', mortar: '#0f172a' }, 'Koyu kayrak taşı çatı/zemin bloğu.');
B(ITEM_ID.STAINED_GLASS_RED, 'Stained Glass - Red', 3, '#ef4444', '#fecaca', 12, 48, 11, 0.09, { kind: 'glass', base: 'rgba(239,68,68,0.44)', border: '#dc2626' }, 'Kırmızı renkli vitray cam.', { transparent: true, castsShadow: false });
B(ITEM_ID.STAINED_GLASS_BLUE, 'Stained Glass - Blue', 3, '#3b82f6', '#bfdbfe', 12, 48, 11, 0.09, { kind: 'glass', base: 'rgba(59,130,246,0.44)', border: '#2563eb' }, 'Mavi renkli vitray cam.', { transparent: true, castsShadow: false });
B(ITEM_ID.STAINED_GLASS_GREEN, 'Stained Glass - Green', 3, '#22c55e', '#bbf7d0', 12, 48, 11, 0.09, { kind: 'glass', base: 'rgba(34,197,94,0.44)', border: '#16a34a' }, 'Yeşil renkli vitray cam.', { transparent: true, castsShadow: false });
B(ITEM_ID.STAINED_GLASS_PURPLE, 'Stained Glass - Purple', 3, '#a855f7', '#e9d5ff', 12, 48, 11, 0.09, { kind: 'glass', base: 'rgba(168,85,247,0.44)', border: '#9333ea' }, 'Mor renkli vitray cam.', { transparent: true, castsShadow: false });
B(ITEM_ID.WOODEN_DOOR, 'Oak Cabin Door', 2, '#9a5b25', '#facc15', 8, 42, 8, 0.06, { kind: 'door_custom', base: '#9a5b25', dark: '#5c3615', knob: '#facc15' }, 'Başka dünyaya bağlanabilen meşe kabin kapısı.', { solid: false, transparent: true, castsShadow: false, autoTile: false, alwaysDropBlock: true, isDoor: true, hint: 'Wrench ile hedef dünya bağla.' });
B(ITEM_ID.JAIL_DOOR, 'Jail Door', 3, '#64748b', '#cbd5e1', 12, 50, 12, 0.1, { kind: 'door_custom', base: '#334155', dark: '#0f172a', knob: '#cbd5e1', bars: true }, 'Demir parmaklıklı hapishane kapısı.', { solid: false, transparent: true, castsShadow: false, autoTile: false, alwaysDropBlock: true, isDoor: true, hint: 'Wrench ile hedef dünya bağla.' });
B(ITEM_ID.GLASS_DOOR, 'Glass Portal Door', 4, '#38bdf8', '#ffffff', 16, 56, 16, 0.16, { kind: 'door_custom', base: '#0284c7', dark: '#075985', knob: '#e0f2fe', glass: true }, 'Modern cam ofis portal kapısı.', { solid: false, transparent: true, castsShadow: false, autoTile: false, alwaysDropBlock: true, isDoor: true, hint: 'Wrench ile hedef dünya bağla.' });
B(ITEM_ID.DIAMOND_BLOCK, 'Diamond Block', 5, '#38bdf8', '#ffffff', 30, 96, 55, 0.65, { kind: 'crystal', base: '#0ea5e9', accent: '#ffffff' }, 'Saf kesimli parlayan elmas bloğu!', { lightRadius: 4, lightColor: [125, 211, 252] });
B(ITEM_ID.NEON_CYAN, 'Neon Block - Cyan', 4, '#06b6d4', '#cffafe', 18, 62, 20, 0.22, { kind: 'neon_custom', base: '#083344', glow: '#22d3ee' }, 'Parlak camgöbeği neon ışık bloğu.', { lightRadius: 6, lightColor: [34, 211, 238] });
B(ITEM_ID.NEON_PINK, 'Neon Block - Pink', 4, '#ec4899', '#fce7f3', 18, 62, 20, 0.22, { kind: 'neon_custom', base: '#500724', glow: '#f472b6' }, 'Parlak neon pembe ışık bloğu.', { lightRadius: 6, lightColor: [244, 114, 182] });
B(ITEM_ID.NEON_PURPLE, 'Neon Block - Purple', 4, '#9333ea', '#f3e8ff', 18, 62, 20, 0.22, { kind: 'neon_custom', base: '#2e1065', glow: '#c084fc' }, 'Gece moru neon ışık bloğu.', { lightRadius: 6, lightColor: [192, 132, 252] });
B(ITEM_ID.NEON_GOLD, 'Neon Block - Gold', 4, '#eab308', '#fef9c3', 19, 64, 22, 0.24, { kind: 'neon_custom', base: '#422006', glow: '#fde047' }, 'Altın sarısı neon ışık bloğu.', { lightRadius: 6, lightColor: [253, 224, 71] });
B(ITEM_ID.WALLPAPER_BLUE, 'Blue Wallpaper', 2, '#1d4ed8', '#60a5fa', 7, 36, 6, 0.04, { kind: 'wallpaper', base: '#1e3a8a', accent: '#1d4ed8', stripe: '#60a5fa' }, 'Klasik mavi çizgili duvar kağıdı.', { layer: LAYER.BG });
B(ITEM_ID.WALLPAPER_RED, 'Red Wallpaper', 2, '#b91c1c', '#f87171', 7, 36, 6, 0.04, { kind: 'wallpaper', base: '#7f1d1d', accent: '#b91c1c', stripe: '#f87171' }, 'Sıcak kırmızı salon duvar kağıdı.', { layer: LAYER.BG });
B(ITEM_ID.WALLPAPER_DARK, 'Dark Wallpaper', 2, '#18181b', '#3f3f46', 8, 38, 7, 0.05, { kind: 'wallpaper', base: '#09090b', accent: '#18181b', stripe: '#27272a' }, 'Mat siyah minimalist arka duvar.', { layer: LAYER.BG });
B(ITEM_ID.WALLPAPER_STRIPED, 'Striped Wallpaper', 2, '#0f766e', '#fde047', 8, 38, 7, 0.05, { kind: 'wallpaper', base: '#115e59', accent: '#0d9488', stripe: '#facc15' }, 'Çizgili retro duvar kağıdı.', { layer: LAYER.BG });
B(ITEM_ID.WALLPAPER_GOLD, 'Golden Wallpaper', 4, '#a16207', '#fef08a', 17, 56, 16, 0.16, { kind: 'wallpaper', base: '#854d0e', accent: '#ca8a04', stripe: '#fef08a' }, 'Altın varaklı lüks saray duvar kağıdı.', { layer: LAYER.BG });
B(ITEM_ID.WALLPAPER_PASTEL, 'Pastel Wallpaper', 3, '#c084fc', '#fbcfe8', 11, 44, 10, 0.08, { kind: 'wallpaper', base: '#a855f7', accent: '#f472b6', stripe: '#bae6fd' }, 'Yumuşak pastel renkli duvar kağıdı.', { layer: LAYER.BG });
B(ITEM_ID.WALLPAPER_WOOD_DARK, 'Dark Oak Wallpaper', 2, '#451a03', '#78350f', 7, 36, 6, 0.04, { kind: 'wallpaper', base: '#3b1806', accent: '#5c2d12', stripe: '#261004' }, 'Koyu meşe ahşap duvar paneli.', { layer: LAYER.BG });
B(ITEM_ID.WALLPAPER_BRICK_WHITE, 'White Brick BG', 3, '#e2e8f0', '#94a3b8', 10, 42, 9, 0.07, { kind: 'wallpaper', base: '#cbd5e1', accent: '#f1f5f9', stripe: '#94a3b8' }, 'Modern beyaz tuğla arka duvarı.', { layer: LAYER.BG });
B(ITEM_ID.WALLPAPER_GALAXY, 'Galaxy Nebula BG', 5, '#2e1065', '#38bdf8', 24, 78, 30, 0.35, { kind: 'star_tile', base: '#120426', star: '#38bdf8' }, 'Mor nebula ve yıldızlı uzay duvar kağıdı.', { layer: LAYER.BG });
B(ITEM_ID.ONE_WAY_PLATFORM, 'Metal One-Way Platform', 3, '#64748b', '#38bdf8', 11, 44, 10, 0.09, { kind: 'platform', base: '#475569', hi: '#cbd5e1', accent: '#38bdf8' }, 'Alttan zıplayıp üstüne çıkılabilen çelik tek yönlü platform.', { solid: false, oneWay: true, transparent: true, autoTile: false });
B(ITEM_ID.IRON_FENCE, 'Iron Fence', 3, '#475569', '#cbd5e1', 10, 44, 9, 0.08, { kind: 'fence_iron', base: '#334155', hi: '#94a3b8' }, 'Sivri uçlu demir bahçe çiti.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.WOOD_TABLE, 'Wooden Table', 2, '#9a5b25', '#d99b5e', 7, 36, 6, 0.05, { kind: 'table', base: '#9a5b25', hi: '#d99b5e' }, 'Üstüne çıkılabilen klasik ahşap masa.', { solid: false, oneWay: true, transparent: true, autoTile: false });
B(ITEM_ID.WOOD_CHAIR, 'Wooden Chair', 2, '#b57b42', '#e7b377', 7, 36, 6, 0.05, { kind: 'chair', base: '#b57b42', hi: '#e7b377' }, 'Dekoratif ahşap sandalye.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.COZY_BED, 'Cozy Bed', 3, '#dc2626', '#f8fafc', 11, 46, 10, 0.09, { kind: 'bed', frame: '#78350f', blanket: '#dc2626', pillow: '#f8fafc' }, 'Kırmızı yorganlı rahat ahşap yatak.', { solid: false, oneWay: true, transparent: true, autoTile: false });
B(ITEM_ID.OAK_BARREL, 'Oak Barrel', 2, '#92400e', '#94a3b8', 7, 36, 6, 0.05, { kind: 'barrel', base: '#92400e', band: '#64748b' }, 'Demir çemberli meşe fıçısı.', { autoTile: false });
B(ITEM_ID.WOOD_CRATE, 'Cargo Crate', 2, '#b57b42', '#78350f', 7, 36, 6, 0.05, { kind: 'crate', base: '#b57b42', dark: '#6b3e18' }, 'Çapraz destekli ahşap kargo sandığı.', { autoTile: false });
B(ITEM_ID.PLUSH_CARPET, 'Plush Carpet', 2, '#2563eb', '#93c5fd', 8, 38, 7, 0.05, { kind: 'carpet', base: '#1d4ed8', trim: '#93c5fd' }, 'Yumuşak mavi kadife halı bloğu.');
B(ITEM_ID.NEON_SIGN, 'Neon Sign', 4, '#22d3ee', '#f472b6', 18, 60, 18, 0.22, { kind: 'neon_sign', base: '#0f172a', glow: '#22d3ee', text: '#f472b6' }, 'Parlayan neon yazılı tabela! Wrench ile yazıyı düzenle.', { solid: false, transparent: true, castsShadow: false, autoTile: false, alwaysDropBlock: true, isSign: true, lightRadius: 5, lightColor: [34, 211, 238], hint: 'Wrench ile tabela metnini düzenle.' });
B(ITEM_ID.WALL_CLOCK, 'Wall Clock', 3, '#f8fafc', '#eab308', 11, 44, 10, 0.08, { kind: 'clock', frame: '#b45309', face: '#f8fafc', hand: '#0f172a' }, 'Altın çerçeveli klasik duvar saati.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.CANDELABRA, 'Golden Candelabra', 3, '#eab308', '#f97316', 14, 52, 13, 0.14, { kind: 'candelabra', gold: '#eab308', fire: '#f97316' }, 'Üç kollu şık altın şamdan (Yarıçap: 6 ışık).', { solid: false, transparent: true, castsShadow: false, autoTile: false, lightRadius: 6, lightColor: [255, 200, 95] });
B(ITEM_ID.MARBLE_STAIRS, 'Marble Step', 3, '#e2e8f0', '#94a3b8', 11, 44, 10, 0.08, { kind: 'platform', base: '#cbd5e1', hi: '#ffffff', accent: '#facc15' }, 'Tek yönlü antik mermer basamak.', { solid: false, oneWay: true, transparent: true, autoTile: false });
B(ITEM_ID.ROOF_SHINGLES, 'Red Roof Shingles', 2, '#991b1b', '#ef4444', 8, 38, 7, 0.05, { kind: 'shingles', base: '#991b1b', hi: '#dc2626' }, 'Kırmızı kiremit çatı bloğu.');
B(ITEM_ID.BLUE_SHINGLES, 'Blue Roof Shingles', 2, '#1e40af', '#60a5fa', 8, 38, 7, 0.05, { kind: 'shingles', base: '#1e40af', hi: '#3b82f6' }, 'Mavi kiremit çatı bloğu.');
B(ITEM_ID.GOLD_PILLAR, 'Golden Pillar', 4, '#eab308', '#fef08a', 20, 66, 22, 0.25, { kind: 'pillar', base: '#eab308', trim: '#fef08a' }, 'Görkemli altın tapınak sütunu.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.CASTLE_BANNER, 'Royal Banner', 3, '#b91c1c', '#facc15', 12, 48, 11, 0.1, { kind: 'banner', base: '#b91c1c', trim: '#facc15' }, 'Altın armalı kırmızı kale sancağı.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.WINDOW_ARCH, 'Gothic Arch Window', 3, '#7dd3fc', '#475569', 13, 50, 12, 0.11, { kind: 'window_arch', frame: '#475569', glass: 'rgba(125,211,252,0.58)' }, 'Kemerli taş katedral penceresi.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.STONE_BRIDGE, 'Stone Bridge', 2, '#64748b', '#cbd5e1', 8, 38, 7, 0.06, { kind: 'platform', base: '#64748b', hi: '#cbd5e1', accent: '#334155' }, 'Alttan geçilebilen taş köprü platformu.', { solid: false, oneWay: true, transparent: true, autoTile: false });
B(ITEM_ID.STEEL_GRATE, 'Steel Grate', 3, '#64748b', '#0f172a', 11, 46, 10, 0.08, { kind: 'grate', base: '#475569', hi: '#94a3b8' }, 'Endüstriyel metal ızgara bloğu.', { transparent: true });
B(ITEM_ID.CAUTION_BLOCK, 'Caution Stripe Block', 3, '#facc15', '#18181b', 12, 48, 11, 0.09, { kind: 'caution', base: '#facc15', dark: '#18181b' }, 'Sarı-siyah inşaat uyarı bloğu.');
B(ITEM_ID.MIRROR_BLOCK, 'Mirror Block', 4, '#e0f2fe', '#ffffff', 17, 58, 18, 0.18, { kind: 'mirror', base: '#bae6fd', hi: '#ffffff', frame: '#64748b' }, 'Parlak gümüş yansıtıcı ayna bloğu.');
B(ITEM_ID.WHITE_BRICK, 'White Brick', 3, '#f1f5f9', '#cbd5e1', 10, 44, 9, 0.07, { kind: 'brick', base: '#f1f5f9', mortar: '#94a3b8' }, 'Temiz beyaz modern tuğla.');
B(ITEM_ID.BLACK_BRICK, 'Black Brick', 3, '#1e293b', '#475569', 11, 46, 10, 0.08, { kind: 'brick', base: '#1e293b', mortar: '#475569' }, 'Mat siyah şık tuğla bloğu.');
B(ITEM_ID.PASTEL_PINK, 'Pastel Pink Block', 2, '#f9a8d4', '#fdf2f8', 9, 40, 8, 0.06, { kind: 'pastel', base: '#f472b6', hi: '#fbcfe8' }, 'Yumuşak pastel pembe dekor bloğu.');
B(ITEM_ID.PASTEL_MINT, 'Pastel Mint Block', 2, '#6ee7b7', '#ecfdf5', 9, 40, 8, 0.06, { kind: 'pastel', base: '#34d399', hi: '#a7f3d0' }, 'Yumuşak nane yeşili dekor bloğu.');
B(ITEM_ID.PASTEL_LILAC, 'Pastel Lilac Block', 2, '#d8b4fe', '#faf5ff', 9, 40, 8, 0.06, { kind: 'pastel', base: '#c084fc', hi: '#e9d5ff' }, 'Yumuşak lila dekor bloğu.');
B(ITEM_ID.PASTEL_SKY, 'Pastel Sky Block', 2, '#93c5fd', '#eff6ff', 9, 40, 8, 0.06, { kind: 'pastel', base: '#60a5fa', hi: '#bfdbfe' }, 'Yumuşak bebek mavisi dekor bloğu.');
B(ITEM_ID.PASTEL_LEMON, 'Pastel Lemon Block', 2, '#fde047', '#fefce8', 9, 40, 8, 0.06, { kind: 'pastel', base: '#facc15', hi: '#fef08a' }, 'Yumuşak limon sarısı dekor bloğu.');
B(ITEM_ID.SAND_BRICK, 'Sandstone Brick', 2, '#eab676', '#fde68a', 8, 38, 7, 0.05, { kind: 'brick', base: '#d99b52', mortar: '#78350f' }, 'Piramit tarzı kumtaşı tuğlası.');
B(ITEM_ID.GOLD_BRICK, 'Golden Brick', 5, '#eab308', '#fef08a', 24, 80, 34, 0.38, { kind: 'brick', base: '#eab308', mortar: '#854d0e' }, 'Altın sarayı tuğlası.');
B(ITEM_ID.EMERALD_BRICK, 'Emerald Brick', 5, '#10b981', '#a7f3d0', 24, 80, 34, 0.38, { kind: 'brick', base: '#059669', mortar: '#064e3b' }, 'Zümrüt tuğla bloğu.');
B(ITEM_ID.COBBLESTONE, 'Cobblestone', 1, '#78716c', '#d6d3d1', 4, 28, 4, 0.02, { kind: 'stone', base: '#78716c', vein: '#44403c' }, 'Klasik arnavut kaldırımı taşı.');
B(ITEM_ID.TERRACOTTA, 'Terracotta Block', 2, '#c2410c', '#fed7aa', 7, 36, 6, 0.04, { kind: 'stone', base: '#c2410c', vein: '#9a3412' }, 'Pişmiş toprak terracotta bloğu.');
B(ITEM_ID.JADE_TILE, 'Jade Tile', 4, '#059669', '#6ee7b7', 17, 58, 18, 0.18, { kind: 'metal', base: '#047857', accent: '#34d399' }, 'Parlak yeşim taşı karosu.');
B(ITEM_ID.BRONZE_BLOCK, 'Bronze Block', 3, '#b45309', '#fcd34d', 12, 48, 11, 0.1, { kind: 'metal', base: '#92400e', accent: '#f59e0b' }, 'Antik dökme bronz bloğu.');
B(ITEM_ID.PLATINUM_BLOCK, 'Platinum Block', 5, '#e2e8f0', '#ffffff', 25, 84, 38, 0.42, { kind: 'metal', base: '#cbd5e1', accent: '#ffffff' }, 'Ayna parlaklığında platin metal bloğu.');
B(ITEM_ID.TITANIUM_BLOCK, 'Titanium Block', 5, '#475569', '#38bdf8', 24, 82, 34, 0.36, { kind: 'metal', base: '#334155', accent: '#94a3b8' }, 'Ağır uzay sınıfı titanyum zırh bloğu.', { hardness: 8 });
B(ITEM_ID.DARK_WOOD_BLOCK, 'Dark Wood Block', 2, '#5c3615', '#8c5523', 6, 34, 5, 0.03, { kind: 'wood', base: '#5c3615', accent: '#8c5523' }, 'Koyu ceviz ağacı bloğu.');
B(ITEM_ID.BIRCH_WOOD_BLOCK, 'Birch Wood Block', 2, '#e7d3b0', '#f8fafc', 6, 34, 5, 0.03, { kind: 'wood', base: '#d6bc8e', accent: '#f5ebd6' }, 'Açık renkli huş ağacı bloğu.');
B(ITEM_ID.SAKURA_WOOD_BLOCK, 'Sakura Wood Block', 3, '#be185d', '#fbcfe8', 11, 44, 10, 0.08, { kind: 'wood', base: '#9d174d', accent: '#f472b6' }, 'Pembe damarlı kiraz ağacı bloğu.');

// ==================== 4. İKONİK FARMABLE SERİSİ (12 YENİ) ====================
B(ITEM_ID.ROCK_PLATFORM, 'Rock Platform', 2, '#7c858e', '#cbd5e1', 7, 36, 8, 0.05, { kind: 'platform', base: '#64748b', hi: '#cbd5e1', accent: '#334155' }, 'Başlangıç dostu tek yönlü kaya platform farmable!', { solid: false, oneWay: true, transparent: true, autoTile: false });
B(ITEM_ID.VENUS_MAW, 'Venus Maw', 3, '#16a34a', '#ef4444', 15, 50, 16, 0.16, { kind: 'venus_maw', leaf: '#16a34a', mouth: '#dc2626', tooth: '#ffffff' }, 'İkonik etçil bitki farmable (Venus Guytrap remix)! Bol tohum verir.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.HIGH_TECH_BLOCK, 'High-Tech Block', 4, '#0ea5e9', '#fde047', 22, 68, 28, 0.32, { kind: 'cyber', base: '#0f172a', accent: '#38bdf8' }, 'Tier 4 yüksek teknolojili farmable blok! Yüksek Gem oranı.', { lightRadius: 3, lightColor: [56, 189, 248] });
B(ITEM_ID.MAGICAL_BELL, 'Magical Bell', 4, '#facc15', '#38bdf8', 24, 72, 32, 0.38, { kind: 'bell', gold: '#eab308', hi: '#fef08a', glow: '#38bdf8' }, 'Vurunca büyülü çan sesi çalan parlayan farmable!', { solid: false, transparent: true, castsShadow: false, autoTile: false, machineType: 'magical_bell', lightRadius: 4, lightColor: [250, 204, 21] });
B(ITEM_ID.BIO_CRYSTAL, 'Bio Crystal', 4, '#22c55e', '#fde047', 23, 70, 30, 0.36, { kind: 'crystal', base: '#16a34a', accent: '#bbf7d0' }, 'Bio-Lab enerjisiyle parlayan zümrüt farmable kristal.', { lightRadius: 4, lightColor: [74, 222, 128] });
B(ITEM_ID.GOLDEN_LATTICE, 'Golden Lattice', 5, '#eab308', '#fef08a', 34, 88, 52, 0.72, { kind: 'farmable_lattice', base: '#422006', accent: '#facc15', core: '#ffffff' }, 'Tier 5 altın lazer ızgara farmable! Çok yüksek Gem verir.', { lightRadius: 6, lightColor: [250, 204, 21] });
B(ITEM_ID.BLACKROCK_WALL, 'Blackrock Wall', 3, '#1e293b', '#94a3b8', 14, 48, 16, 0.14, { kind: 'stone', base: '#18181b', vein: '#3f3f46' }, 'Sağlam kara kaya duvar farmable!', { hardness: 6 });
B(ITEM_ID.AMBER_CUBE, 'Amber Cube', 4, '#f59e0b', '#fef08a', 21, 66, 26, 0.28, { kind: 'crystal', base: '#d97706', accent: '#fef08a' }, 'İçinde antik parıltı taşıyan kehribar küp farmable.', { lightRadius: 4, lightColor: [245, 158, 11] });
B(ITEM_ID.PRISM_BLOCK, 'Prism Block', 5, '#ec4899', '#22d3ee', 30, 86, 46, 0.6, { kind: 'stained_glass', c1: '#f43f5e', c2: '#38bdf8', c3: '#facc15', c4: '#a855f7' }, 'Gökkuşağı ışığı kıran yüksek verimli prizma farmable.', { transparent: true, lightRadius: 5, lightColor: [236, 72, 153] });
B(ITEM_ID.MYSTIC_LANTERN, 'Mystic Lantern', 4, '#a855f7', '#38bdf8', 23, 70, 30, 0.35, { kind: 'lamp', base: '#6d28d9', glow: '#38bdf8' }, 'Büyülü mor-turkuaz fener farmable.', { solid: false, transparent: true, castsShadow: false, autoTile: false, lightRadius: 6, lightColor: [168, 85, 247] });
B(ITEM_ID.CYBER_LATTICE, 'Cyber Lattice', 5, '#a855f7', '#22d3ee', 33, 88, 48, 0.68, { kind: 'farmable_lattice', base: '#1e1b4b', accent: '#a855f7', core: '#22d3ee' }, 'Mor-turkuaz siber lazer ızgara farmable.', { lightRadius: 6, lightColor: [168, 85, 247] });
B(ITEM_ID.ROYAL_CRYSTAL, 'Royal Crystal', 6, '#f43f5e', '#fde047', 40, 108, 72, 1.0, { kind: 'crystal', base: '#be123c', accent: '#fde047' }, 'Tier 6 kraliyet yakut-altın farmable kristali!', { lightRadius: 6, lightColor: [244, 63, 94] });

// ==================== 5. MAKİNELER, PARKUR, MANTIK & ÖZEL BLOKLAR (17 YENİ) ====================
B(ITEM_ID.DIGI_VEND, 'Digi-Vend Machine', 5, '#0f172a', '#22d3ee', 38, 0, 0, 8, { kind: 'digi_vend', base: '#0f172a', accent: '#22d3ee', screen: '#a855f7' }, 'Dijital neon otomat! Wrench ile stokla, fiyat belirle ve RL topla.', { category: CATEGORY.MACHINE, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'vending', lightRadius: 5, lightColor: [34, 211, 238], hint: 'Wrench ile Vending panelini aç!' });
B(ITEM_ID.BIO_LAB_STATION, 'Bio-Lab Station', 4, '#10b981', '#22d3ee', 28, 0, 0, 4, { kind: 'biolab', base: '#1e293b', liquid: '#22c55e', accent: '#38bdf8' }, 'Periyodik olarak 5 renk kimyasal üreten laboratuvar istasyonu (Faz 2\'de aktif üretim).', { category: CATEGORY.MACHINE, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'biolab', lightRadius: 4, lightColor: [34, 197, 94] });
B(ITEM_ID.CHEMICAL_COMBINER, 'Chemical Combiner', 5, '#38bdf8', '#a855f7', 35, 0, 0, 6, { kind: 'combiner', base: '#334155', c1: '#22c55e', c2: '#ef4444', c3: '#38bdf8' }, '3 kimyasalı birleştirip yakıt, iksir ve nadir eşya üreten sentez makinesi.', { category: CATEGORY.MACHINE, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'combiner', lightRadius: 4, lightColor: [56, 189, 248] });
B(ITEM_ID.HOME_OVEN, 'Home Oven', 3, '#cbd5e1', '#f97316', 22, 0, 0, 3, { kind: 'oven', base: '#cbd5e1', glass: '#f97316', knob: '#1e293b' }, 'Chef aşçılık fırını! Gerçek zamanlı ısı kontrollü yemek pişirme istasyonu.', { category: CATEGORY.MACHINE, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'oven', lightRadius: 4, lightColor: [249, 115, 22] });
B(ITEM_ID.STARSHIP_CONSOLE, 'Starship Console', 5, '#1e293b', '#38bdf8', 42, 0, 0, 8, { kind: 'console', base: '#1e293b', screen: '#0ea5e9', accent: '#facc15' }, 'Astro-Voyage uzay görev köprüsü konsolu!', { category: CATEGORY.MACHINE, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'starship', lightRadius: 5, lightColor: [14, 165, 233] });
B(ITEM_ID.HOSPITAL_BED, 'Hospital Bed', 3, '#f8fafc', '#ef4444', 20, 0, 0, 3, { kind: 'hospital_bed', frame: '#cbd5e1', sheet: '#e0f2fe', cross: '#ef4444' }, 'Cerrahi (Surgery) hastane yatağı! Ameliyat başlatma istasyonu.', { category: CATEGORY.MACHINE, solid: false, oneWay: true, transparent: true, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'surgery' });
B(ITEM_ID.MED_BOT, 'Med-Bot (Surg-E)', 4, '#38bdf8', '#22c55e', 28, 0, 0, 5, { kind: 'medbot', base: '#cbd5e1', screen: '#22c55e', cross: '#ef4444' }, 'Eğitim ameliyat robotu! Cerrahi pratiği ve ödülleri için.', { category: CATEGORY.MACHINE, solid: false, transparent: true, castsShadow: false, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'surgery', lightRadius: 3, lightColor: [56, 189, 248] });
B(ITEM_ID.FISH_TANK, 'Aqua Showcase Tank', 3, '#0ea5e9', '#f97316', 22, 0, 0, 3, { kind: 'farmable_aqua', base: '#0369a1', accent: '#38bdf8', fish: '#facc15' }, 'Yakalanan balıkları canlı olarak sergileyen cam akvaryum.', { category: CATEGORY.MACHINE, transparent: true, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'aquarium', lightRadius: 4, lightColor: [56, 189, 248] });
B(ITEM_ID.GEIGER_CHARGER, 'Rad-Pulse Charger', 4, '#facc15', '#22c55e', 30, 0, 0, 4, { kind: 'charger', base: '#334155', accent: '#facc15', core: '#22c55e' }, 'Üstünde dururken Geiger / Rad-Pulse cihazını 3x hızlı şarj eder.', { category: CATEGORY.MACHINE, solid: false, transparent: true, castsShadow: false, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'charger', lightRadius: 3, lightColor: [250, 204, 21] });
B(ITEM_ID.BOUNCE_PAD, 'Super Bounce Pad', 4, '#22d3ee', '#fde047', 19, 60, 20, 0.3, { kind: 'trampoline', base: '#0891b2', accent: '#22d3ee', frame: '#fde047' }, 'Süper yüksek parkur fırlatma pedi!', { solid: false, oneWay: true, transparent: true, autoTile: false, hazard: 'trampoline', lightRadius: 2, lightColor: [34, 211, 238] });
B(ITEM_ID.LASER_GATE, 'Laser Gate', 4, '#ef4444', '#38bdf8', 24, 72, 26, 0.5, { kind: 'laser', base: '#0f172a', beam: '#38bdf8' }, 'Dünya sahibi ve Mod\'un içinden geçebildiği güvenlik lazer kapısı!', { category: CATEGORY.MACHINE, solid: false, transparent: true, castsShadow: false, autoTile: false, alwaysDropBlock: true, machineType: 'laser_gate', lightRadius: 4, lightColor: [56, 189, 248] });
B(ITEM_ID.SHADOW_CAULDRON, 'Shadow Cauldron', 5, '#4c1d95', '#4ade80', 36, 0, 0, 6, { kind: 'cauldron', base: '#1e1b4b', brew: '#4ade80', glow: '#a855f7' }, 'Shadow Night (Halloween) kurban kazanı! Eşya atıp nadir ödül kazan.', { category: CATEGORY.MACHINE, solid: false, transparent: true, castsShadow: false, autoTile: false, farmable: false, alwaysDropBlock: true, machineType: 'cauldron', lightRadius: 5, lightColor: [168, 85, 247] });
B(ITEM_ID.POT_OF_GOLD, 'Pot of Gold', 5, '#18181b', '#facc15', 34, 0, 0, 5, { kind: 'cauldron', base: '#18181b', brew: '#facc15', glow: '#22c55e' }, 'Spring Clover efsanevi altın çömleği! Parlayan altın ışık saçar.', { category: CATEGORY.MACHINE, solid: false, transparent: true, castsShadow: false, autoTile: false, farmable: false, alwaysDropBlock: true, lightRadius: 5, lightColor: [250, 204, 21] });
B(ITEM_ID.VORTEX_PORTAL, 'Vortex Portal', 5, '#a855f7', '#38bdf8', 35, 0, 0, 5, { kind: 'teleporter', base: '#3b0764', accent: '#e879f9', core: '#38bdf8' }, 'Başka bir dünyaya açılan dönen mor enerji portalı!', { category: CATEGORY.MACHINE, solid: false, transparent: true, castsShadow: false, autoTile: false, farmable: false, alwaysDropBlock: true, isDoor: true, lightRadius: 5, lightColor: [192, 132, 252], hint: 'Wrench ile hedef dünya bağla.' });
B(ITEM_ID.WATER_FOUNTAIN, 'Water Fountain', 3, '#cbd5e1', '#38bdf8', 15, 52, 14, 0.2, { kind: 'fountain', stone: '#cbd5e1', water: '#38bdf8' }, 'Dekoratif şırıl şırıl akan mermer çeşme.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.ICE_SPIKE, 'Ice Spikes', 3, '#bae6fd', '#38bdf8', 13, 50, 12, 0.14, { kind: 'ice_spike', base: '#7dd3fc', hi: '#ffffff' }, 'Keskin donmuş buz dikenleri! Değersen Checkpoint\'e dönersin.', { solid: false, transparent: true, castsShadow: false, autoTile: false, hazard: 'spike' });
B(ITEM_ID.MAGMA_VENT, 'Magma Vent', 4, '#7f1d1d', '#f97316', 18, 60, 18, 0.2, { kind: 'fireplace', base: '#27272a', fire: '#ef4444' }, 'Derin mağaralardan sıcak lav buharı çıkaran volkanik baca.', { solid: false, transparent: true, castsShadow: false, autoTile: false, hazard: 'lava', lightRadius: 5, lightColor: [255, 100, 35] });

// ==================== 6. 16 YENİ WEATHER MACHINE (TOPLAM 20 CANLI HAVA DURUMU!) ====================
W(ITEM_ID.WEATHER_SNOWY, 'Weather Machine - Snowy', WEATHER.SNOWY, '#475569', 'snow', '#e0f2fe', 30, 3, 'Yumuşak yağan piksel kar taneleri ve kış gökyüzü!');
W(ITEM_ID.WEATHER_SUNSET, 'Weather Machine - Sunset', WEATHER.SUNSET, '#9a3412', 'sunset', '#fb923c', 32, 3, 'Kızıl-altın ufuklu romantik gün batımı atmosferi.');
W(ITEM_ID.WEATHER_GALAXY, 'Weather Machine - Galaxy', WEATHER.GALAXY, '#0f0724', 'galaxy', '#c084fc', 45, 5, 'Derin uzay nebulası, renkli yıldızlar ve kayan yıldızlar!');
W(ITEM_ID.WEATHER_WARP, 'Weather Machine - Warp Speed', WEATHER.WARP, '#020617', 'warp', '#22d3ee', 48, 6, 'Hiperuzay ışık hızı turkuaz çizgileri!');
W(ITEM_ID.WEATHER_MIDNIGHT_PURPLE, 'Weather Machine - Midnight Purple', WEATHER.MIDNIGHT_PURPLE, '#17072b', 'midnight', '#9333ea', 42, 5, 'Gece moru & mat siyah özel estetik gökyüzü ve mor yıldızlar.');
W(ITEM_ID.WEATHER_AUTUMN, 'Weather Machine - Autumn', WEATHER.AUTUMN, '#92400e', 'leaf', '#f97316', 32, 3, 'Süzülen turuncu-kırmızı sonbahar yaprakları ve ılık gökyüzü.');
W(ITEM_ID.WEATHER_HARVEST_MOON, 'Weather Machine - Harvest Moon', WEATHER.HARVEST_MOON, '#27143a', 'hmoon', '#facc15', 38, 4, 'Dev altın hasat dolunayı ve gökyüzünde süzülen fenerler!');
W(ITEM_ID.WEATHER_VALENTINE, 'Weather Machine - Heartbloom', WEATHER.VALENTINE, '#9d174d', 'heart', '#f472b6', 36, 4, 'Pembe gün batımı ve süzülen piksel kalpler!');
W(ITEM_ID.WEATHER_ST_PATRICK, 'Weather Machine - Spring Clover', WEATHER.ST_PATRICK, '#065f46', 'rainbow', '#4ade80', 36, 4, 'Zümrüt gökyüzü, piksel gökkuşağı ve altın parıltılar!');
W(ITEM_ID.WEATHER_BEACH, 'Weather Machine - Sunwave Beach', WEATHER.BEACH, '#0284c7', 'beach', '#38bdf8', 34, 4, 'Tropikal turkuaz gökyüzü, sıcak güneş ve okyanus ufku!');
W(ITEM_ID.WEATHER_CITY, 'Weather Machine - Neon City', WEATHER.CITY, '#1e1b4b', 'city', '#818cf8', 40, 5, 'Işıklı pencereli piksel gökdelen şehir silueti!');
W(ITEM_ID.WEATHER_UNDERWATER, 'Weather Machine - Underwater', WEATHER.UNDERWATER, '#0c4a6e', 'bubbles', '#06b6d4', 38, 4, 'Derin okyanus ışınları ve yukarı yükselen su baloncukları!');
W(ITEM_ID.WEATHER_MATRIX, 'Weather Machine - Digital Matrix', WEATHER.MATRIX, '#020a04', 'matrix', '#22c55e', 46, 6, 'Siyah siber gökyüzünde akan yeşil dijital kod yağmuru!');
W(ITEM_ID.WEATHER_GHOST, 'Weather Machine - Haunted Ghost', WEATHER.GHOST, '#0f242c', 'ghost', '#5eead4', 40, 5, 'Sisli turkuaz hayalet gökyüzü ve süzülen ruh ışıkları!');
W(ITEM_ID.WEATHER_PARTY, 'Weather Machine - Party Neon', WEATHER.PARTY, '#1e0536', 'party', '#ec4899', 42, 5, 'Hareketli neon lazer ışıkları ve yağan renkli konfetiler!');
W(ITEM_ID.WEATHER_VOLCANIC, 'Weather Machine - Volcanic', WEATHER.VOLCANIC, '#3b0a0a', 'volcano', '#ef4444', 42, 5, 'Kızıl dumanlı yanardağ gökyüzü ve yükselen kor kıvılcımları!');


// ==================== 7. EK 25 YAPI, MÜCEVHER, TARIM & ASYA DEKOR BLOĞU ====================
B(ITEM_ID.RED_WOOD_BLOCK, 'Redwood Block', 2, '#991b1b', '#dc2626', 7, 36, 6, 0.04, { kind: 'wood', base: '#991b1b', accent: '#dc2626' }, 'Kızıl sekoya ahşap bloğu.');
B(ITEM_ID.JUNGLE_WOOD, 'Jungle Wood', 2, '#7c5329', '#4ade80', 6, 34, 5, 0.03, { kind: 'wood', base: '#7c5329', accent: '#a87643' }, 'Tropik orman kerestesi.');
B(ITEM_ID.PINE_WOOD, 'Pine Wood', 2, '#6b4c35', '#cbd5e1', 6, 34, 5, 0.03, { kind: 'wood', base: '#6b4c35', accent: '#967154' }, 'Kuzey çam ağacı kalası.');
B(ITEM_ID.LIMESTONE, 'Limestone', 2, '#d6d3d1', '#a8a29e', 6, 34, 5, 0.03, { kind: 'stone', base: '#d6d3d1', vein: '#a8a29e' }, 'Açık kireçtaşı bloğu.');
B(ITEM_ID.QUARTZ_BLOCK, 'Quartz Block', 3, '#f8fafc', '#e2e8f0', 13, 48, 12, 0.1, { kind: 'crystal', base: '#e2e8f0', accent: '#ffffff' }, 'Saf beyaz kuvars bloğu.');
B(ITEM_ID.COBALT_BLOCK, 'Cobalt Block', 4, '#1d4ed8', '#60a5fa', 19, 62, 20, 0.2, { kind: 'metal', base: '#1d4ed8', accent: '#60a5fa' }, 'Derin mavi kobalt metal bloğu.');
B(ITEM_ID.TOPAZ_BLOCK, 'Topaz Block', 4, '#f59e0b', '#fef08a', 21, 66, 24, 0.25, { kind: 'crystal', base: '#f59e0b', accent: '#fef08a' }, 'Parlak kehribar topaz taşı.', { lightRadius: 3, lightColor: [245, 158, 11] });
B(ITEM_ID.ONYX_BLOCK, 'Onyx Block', 4, '#18181b', '#71717a', 20, 64, 22, 0.24, { kind: 'crystal', base: '#18181b', accent: '#71717a' }, 'Mat siyah parlak oniks taşı.');
B(ITEM_ID.PEARL_BLOCK, 'Pearl Block', 4, '#fdf2f8', '#f9a8d4', 20, 64, 22, 0.24, { kind: 'pastel', base: '#fce7f3', hi: '#ffffff' }, 'Sedefli okyanus incisi bloğu.', { lightRadius: 2, lightColor: [252, 231, 243] });
B(ITEM_ID.GLASS_BRICK, 'Glass Brick', 3, '#bae6fd', '#ffffff', 12, 46, 11, 0.09, { kind: 'brick', base: '#7dd3fc', mortar: '#e0f2fe' }, 'Yarı saydam cam tuğla duvar.', { transparent: true, castsShadow: false });
B(ITEM_ID.ICE_GLASS, 'Frosted Ice Glass', 3, '#e0f2fe', '#7dd3fc', 13, 48, 12, 0.1, { kind: 'glass', base: 'rgba(224,242,254,0.52)', border: '#7dd3fc' }, 'Buzlu kış camı.', { transparent: true, castsShadow: false });
B(ITEM_ID.GOLD_GLASS, 'Golden Glass', 4, '#fde047', '#fef9c3', 18, 60, 18, 0.18, { kind: 'glass', base: 'rgba(250,204,21,0.40)', border: '#eab308' }, 'Altın çerçeveli saray camı.', { transparent: true, castsShadow: false });
B(ITEM_ID.NEON_GREEN, 'Neon Block - Green', 4, '#22c55e', '#bbf7d0', 18, 62, 20, 0.22, { kind: 'neon_custom', base: '#052e16', glow: '#4ade80' }, 'Parlak neon yeşil ışık bloğu.', { lightRadius: 6, lightColor: [74, 222, 128] });
B(ITEM_ID.NEON_RED, 'Neon Block - Red', 4, '#ef4444', '#fecaca', 18, 62, 20, 0.22, { kind: 'neon_custom', base: '#450a0a', glow: '#f87171' }, 'Parlak neon kırmızı ışık bloğu.', { lightRadius: 6, lightColor: [248, 113, 113] });
B(ITEM_ID.NEON_BLUE, 'Neon Block - Blue', 4, '#3b82f6', '#bfdbfe', 18, 62, 20, 0.22, { kind: 'neon_custom', base: '#172554', glow: '#60a5fa' }, 'Parlak neon mavi ışık bloğu.', { lightRadius: 6, lightColor: [96, 165, 250] });
B(ITEM_ID.ROSE_BUSH, 'Rose Bush', 2, '#be123c', '#22c55e', 8, 38, 7, 0.05, { kind: 'leaves', base: '#15803d', accent: '#22c55e', berry: '#f43f5e' }, 'Kırmızı güllerle kaplı çalı bloğu.');
B(ITEM_ID.BLUEBERRY_BUSH, 'Blueberry Bush', 2, '#1d4ed8', '#22c55e', 8, 38, 7, 0.05, { kind: 'leaves', base: '#166534', accent: '#4ade80', berry: '#3b82f6' }, 'Yaban mersinli orman çalısı.');
B(ITEM_ID.WHEAT_BLOCK, 'Golden Wheat', 2, '#eab308', '#fef08a', 6, 32, 6, 0.035, { kind: 'wood', base: '#ca8a04', accent: '#fde047' }, 'Altın başaklı çiftlik buğdayı.', { solid: false, transparent: true, castsShadow: false, autoTile: false });
B(ITEM_ID.PUMPKIN_BLOCK, 'Pumpkin Block', 3, '#ea580c', '#16a34a', 11, 44, 10, 0.09, { kind: 'farmable_pepper', base: '#ea580c', accent: '#f97316', leaf: '#16a34a' }, 'Parlayan sonbahar balkabağı bloğu.', { lightRadius: 3, lightColor: [249, 115, 22] });
B(ITEM_ID.HAY_BALE, 'Hay Bale', 2, '#ca8a04', '#dc2626', 6, 34, 5, 0.03, { kind: 'carpet', base: '#ca8a04', trim: '#dc2626' }, 'Kırmızı ipli çiftlik saman balyası.');
B(ITEM_ID.TATAMI_MAT, 'Tatami Mat', 3, '#84cc16', '#365314', 10, 42, 9, 0.07, { kind: 'carpet', base: '#84cc16', trim: '#1e293b' }, 'Geleneksel Japon hasır tatami bloğu.');
B(ITEM_ID.SHOJI_SCREEN, 'Shoji Screen', 3, '#fef3c7', '#78350f', 11, 44, 10, 0.08, { kind: 'grate', base: '#78350f', hi: '#fef3c7' }, 'Kağıt bölmeli Japon sürgü ekranı.', { solid: false, transparent: true, castsShadow: false });
B(ITEM_ID.RED_CARPET, 'Red Velvet Carpet', 2, '#b91c1c', '#fca5a5', 8, 38, 7, 0.05, { kind: 'carpet', base: '#b91c1c', trim: '#fca5a5' }, 'Kırmızı kadife halı bloğu.');
B(ITEM_ID.PURPLE_CARPET, 'Midnight Carpet', 3, '#581c87', '#c084fc', 11, 44, 10, 0.08, { kind: 'carpet', base: '#4c1d95', trim: '#c084fc' }, 'Gece moru yumuşak halı bloğu.');
B(ITEM_ID.STARLIGHT_BRICK, 'Starlight Brick', 5, '#4c1d95', '#fde047', 26, 84, 38, 0.44, { kind: 'brick', base: '#3b0764', mortar: '#fde047' }, 'Altın yıldız derzli kozmik tuğla!', { lightRadius: 4, lightColor: [192, 132, 252] });
