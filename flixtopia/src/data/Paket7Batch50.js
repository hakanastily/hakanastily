import { ITEM_ID, LAYER, CATEGORY } from '../core/Constants.js';

/**
 * PAKET 7 / FİNAL — ZORUNLU 50'Lİ MESLEK, KİMYA, YEMEK, BALIK, KRİSTAL, BUFF & KUTU KATALOĞU (#301 – #350)
 * Tamamı meslek/tüketilebilir/kutu eşyasıdır (farmable: false -> 0 tohum).
 */
export const PAKET7_BATCH50 = [
  // ==================== 10 CERRAHİ ALETİ & TIBBİ ÖDÜL (#301 – #310) ====================
  {
    num: 301, key: 'surg_anesthetic', id: ITEM_ID.SURG_ANESTHETIC, name: 'Anesthetic',
    rarity: 25, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.25, color: '#22c55e',
    surgTool: 'anesthetic',
    desc: '🩺 Cerrahide uyanık hastayı uyutur (yeşil kapaklı tıbbi gaz şişesi).',
  },
  {
    num: 302, key: 'surg_scalpel', id: ITEM_ID.SURG_SCALPEL, name: 'Surgical Scalpel',
    rarity: 22, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.22, color: '#cbd5e1',
    surgTool: 'scalpel',
    desc: '🩺 Cerrahide hassas kesi açar (parlak gümüş neşter).',
  },
  {
    num: 303, key: 'surg_sponge', id: ITEM_ID.SURG_SPONGE, name: 'Surgical Sponge',
    rarity: 18, tier: 2, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.18, color: '#facc15',
    surgTool: 'sponge',
    desc: '🩺 Cerrahide bulanıklaşan görüş ekranını temizler (sarı gözenekli sünger).',
  },
  {
    num: 304, key: 'surg_stitches', id: ITEM_ID.SURG_STITCHES, name: 'Surgical Stitches',
    rarity: 28, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.35, color: '#38bdf8',
    surgTool: 'stitches',
    desc: '🩺 Cerrahide kanamayı durdurur ve kesikleri kapatır (mavi tıbbi dikiş ipliği).',
  },
  {
    num: 305, key: 'surg_antibiotics', id: ITEM_ID.SURG_ANTIBIOTICS, name: 'Antibiotics',
    rarity: 26, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.30, color: '#ef4444',
    surgTool: 'antibiotics',
    desc: '🩺 Cerrahide yükselen ateşi ve enfeksiyonu düşürür (kırmızı-beyaz kapsül kutusu).',
  },
  {
    num: 306, key: 'surg_antiseptic', id: ITEM_ID.SURG_ANTISEPTIC, name: 'Antiseptic',
    rarity: 24, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.28, color: '#0ea5e9',
    surgTool: 'antiseptic',
    desc: '🩺 Cerrahide mikrop ve enfeksiyon yayılımını durdurur (mavi sıvılı sprey şişesi).',
  },
  {
    num: 307, key: 'surg_defibrillator', id: ITEM_ID.SURG_DEFIBRILLATOR, name: 'Defibrillator',
    rarity: 38, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.50, color: '#facc15',
    surgTool: 'defib',
    desc: '🩺 Cerrahide duran veya kritik nabzı geri getirir (sarı şimşekli çift elektroşok pedi).',
  },
  {
    num: 308, key: 'surg_lab_kit', id: ITEM_ID.SURG_LAB_KIT, name: 'Diagnostic Lab Kit',
    rarity: 30, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.38, color: '#3b82f6',
    surgTool: 'lab_kit',
    desc: '🩺 Cerrahide gizli hastalığı ve virüsü tespit eder (test tüplü mavi analiz çantası).',
  },
  {
    num: 309, key: 'surg_splint', id: ITEM_ID.SURG_SPLINT, name: 'Bone Splint & Pins',
    rarity: 28, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.35, color: '#d99b5e',
    surgTool: 'splint',
    desc: '🩺 Cerrahide kırık kemikleri sabitler ve onarır (beyaz sargılı metal/ahşap atel).',
  },
  {
    num: 310, key: 'surg_nano_thingy', id: ITEM_ID.SURG_NANO_THINGY, name: 'Nano-Thingy (Thingamabob)',
    rarity: 135, tier: 6, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 95, color: '#22d3ee',
    usable: true, useKind: 'nano_thingy',
    desc: '✨ Efsanevi cerrahi prestij ödülü! Kullanıldığında +2.500 Gem + 350 XP veya nadir tıbbi kozmetik kazandırır.',
    hint: 'Çantadan "Kullan" veya boşluğa tıklayarak aç!',
  },

  // ==================== 10 BIO-LAB KİMYASALI & KİMYA ÜRÜNÜ (#311 – #320) ====================
  {
    num: 311, key: 'chem_green', id: ITEM_ID.CHEM_GREEN, name: 'Green Chemical',
    rarity: 15, tier: 2, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.08, color: '#22c55e',
    isChem: true,
    desc: '🧪 Bio-Lab Station temel kimyasalı; Chemical Combiner tariflerinde kullanılır.',
  },
  {
    num: 312, key: 'chem_red', id: ITEM_ID.CHEM_RED, name: 'Red Chemical',
    rarity: 20, tier: 2, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.12, color: '#ef4444',
    isChem: true,
    desc: '🧪 Bio-Lab Station kızıl kimyasal deney tüpü; Chemical Combiner\'da birleştirilir.',
  },
  {
    num: 313, key: 'chem_yellow', id: ITEM_ID.CHEM_YELLOW, name: 'Yellow Chemical',
    rarity: 22, tier: 2, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.14, color: '#facc15',
    isChem: true,
    desc: '🧪 Bio-Lab Station sarı kimyasal şişesi; Chemical Combiner tariflerinin yapı taşı.',
  },
  {
    num: 314, key: 'chem_blue', id: ITEM_ID.CHEM_BLUE, name: 'Blue Chemical',
    rarity: 24, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.16, color: '#38bdf8',
    isChem: true,
    desc: '🧪 Bio-Lab Station mavi kimyasal şişesi; yakıt, serum ve antiseptik üretiminde kullanılır.',
  },
  {
    num: 315, key: 'chem_mysterious', id: ITEM_ID.CHEM_MYSTERIOUS, name: 'Mysterious Purple Chemical',
    rarity: 58, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 1.5, color: '#a855f7',
    isChem: true,
    desc: '🧪✨ Bio-Lab Station nadir gece moru kimyasalı! Elit iksirler ve Gacha kutuları sentezler.',
  },
  {
    num: 316, key: 'chem_star_fuel', id: ITEM_ID.CHEM_STAR_FUEL, name: 'Star Fuel',
    rarity: 42, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.8, color: '#22d3ee',
    desc: '🚀 Starship Console (Astro-Voyage) uzay görevlerini başlatmak için kullanılan turkuaz yakıt hücresi.',
  },
  {
    num: 317, key: 'chem_bio_spray', id: ITEM_ID.CHEM_BIO_SPRAY, name: 'Bio-Growth Spray',
    rarity: 48, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.65, color: '#4ade80',
    usable: true, useKind: 'bio_spray',
    desc: '🌱 Büyümekte olan bir ağaca tıklayınca kalan büyüme süresini anında %50 kısaltır! (2 sprey = anında olgun!)',
    hint: 'Eline seç ve büyüyen bir ağaca tıkla!',
  },
  {
    num: 318, key: 'chem_speed_serum', id: ITEM_ID.CHEM_SPEED_SERUM, name: 'Velocity Serum',
    rarity: 54, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 1.2, color: '#22d3ee',
    usable: true, useKind: 'buff',
    buff: { id: 'velocity_serum', name: 'Velocity Serum', icon: '⚡', duration: 120, color: '#22d3ee', speedBonus: 0.30, trailColor: '#22d3ee' },
    desc: '⚡ Tüketilebilir: 120 sn boyunca +%30 yürüme hızı + mavi hız izi!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 319, key: 'chem_luck_elixir', id: ITEM_ID.CHEM_LUCK_ELIXIR, name: 'Fortune Catalyst Elixir',
    rarity: 68, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 2.2, color: '#facc15',
    usable: true, useKind: 'buff',
    buff: { id: 'luck_elixir', name: 'Fortune Elixir', icon: '🍀', duration: 180, color: '#facc15', gemBonus: 0.40, harvestLuck: 0.40 },
    desc: '✨ Tüketilebilir: 180 sn boyunca +%40 Gem & tohum düşme şansı!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 320, key: 'chem_ghost_essence', id: ITEM_ID.CHEM_GHOST_ESSENCE, name: 'Condensed Ectoplasm',
    rarity: 52, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 1.4, color: '#4ade80',
    isChem: true,
    desc: '👻 Hayalet avından (Phantom Blaster) düşer; nadir kimya ve festival kutusu tariflerinde kullanılır.',
  },

  // ==================== 10 YEMEK MALZEMESİ & BUFF VEREN PİŞMİŞ YEMEK (#321 – #330) ====================
  {
    num: 321, key: 'ing_flour_mix', id: ITEM_ID.ING_FLOUR_MIX, name: "Chef's Flour & Dough",
    rarity: 12, tier: 1, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.1, color: '#f8fafc',
    isIngredient: true,
    desc: '🥣 Home Oven temel hamur ve un malzemesi (Store\'dan alınabilir).',
  },
  {
    num: 322, key: 'ing_prime_meat', id: ITEM_ID.ING_PRIME_MEAT, name: 'Prime Steak Cut',
    rarity: 20, tier: 2, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.2, color: '#dc2626',
    isIngredient: true,
    desc: '🥩 Home Oven taze biftek malzemesi (Store ve görevlerden alınabilir).',
  },
  {
    num: 323, key: 'ing_fresh_berry', id: ITEM_ID.ING_FRESH_BERRY, name: 'Sweet Star-Berry',
    rarity: 18, tier: 2, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.18, color: '#ec4899',
    isIngredient: true,
    desc: '🫐 Home Oven taze meyve malzemesi (Berry Bush hasadından da düşer!).',
  },
  {
    num: 324, key: 'ing_spicy_herb', id: ITEM_ID.ING_SPICY_HERB, name: 'Ember Spice Mix',
    rarity: 24, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.25, color: '#f97316',
    isIngredient: true,
    desc: '🌶️ Home Oven acı baharat karışımı (Ember Pepper hasadından da düşer!).',
  },
  {
    num: 325, key: 'food_berry_pancake', id: ITEM_ID.FOOD_BERRY_PANCAKE, name: 'Star-Berry Pancake',
    rarity: 40, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.8, color: '#f59e0b',
    usable: true, useKind: 'buff',
    buff: { id: 'berry_pancake', name: 'Berry Pancake', icon: '🥞', duration: 120, color: '#f59e0b', xpBonus: 0.25 },
    desc: '🥞 Tüketilebilir: 120 sn boyunca +%25 XP kazancı!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 326, key: 'food_spicy_steak', id: ITEM_ID.FOOD_SPICY_STEAK, name: 'Infernal Spicy Steak',
    rarity: 56, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 1.4, color: '#ef4444',
    usable: true, useKind: 'buff',
    buff: { id: 'spicy_steak', name: 'Spicy Steak', icon: '🥩', duration: 120, color: '#ef4444', punchPowerBonus: 1, fireBreath: true },
    desc: '🥩🔥 Tüketilebilir: 120 sn boyunca +1 yumruk gücü (hızlı kırma) + ağızdan küçük ateş efekti!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 327, key: 'food_golden_pizza', id: ITEM_ID.FOOD_GOLDEN_PIZZA, name: 'Golden Supreme Pizza',
    rarity: 66, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 2.0, color: '#facc15',
    usable: true, useKind: 'buff',
    buff: { id: 'golden_pizza', name: 'Golden Pizza', icon: '🍕', duration: 180, color: '#facc15', gemBonus: 0.25, speedBonus: 0.15 },
    desc: '🍕 Tüketilebilir: 180 sn boyunca +%25 Gem + +%15 yürüme hızı! (İnce hamurlu)',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 328, key: 'food_royal_cake', id: ITEM_ID.FOOD_ROYAL_CAKE, name: 'Royal Celebration Cake',
    rarity: 82, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 3.5, color: '#f472b6',
    usable: true, useKind: 'buff',
    buff: { id: 'royal_cake', name: 'Royal Cake', icon: '🎂', duration: 180, color: '#f472b6', speedBonus: 0.20, xpBonus: 0.20, gemBonus: 0.20 },
    desc: '🎂 Tüketilebilir: 180 sn boyunca +%20 Hız, +%20 XP ve +%20 Gem hepsi bir arada!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 329, key: 'food_energy_broth', id: ITEM_ID.FOOD_ENERGY_BROTH, name: 'Cyber Energy Broth',
    rarity: 58, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 1.5, color: '#22d3ee',
    usable: true, useKind: 'buff',
    buff: { id: 'energy_broth', name: 'Energy Broth', icon: '🍜', duration: 120, color: '#22d3ee', speedBonus: 0.25, jumpBonus: 0.20 },
    desc: '🍜 Tüketilebilir: 120 sn boyunca +%25 hız ve +%20 zıplama gücü!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 330, key: 'food_sushi_platter', id: ITEM_ID.FOOD_SUSHI_PLATTER, name: 'Grand Sushi Platter',
    rarity: 74, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 2.5, color: '#fb7185',
    usable: true, useKind: 'buff',
    buff: { id: 'sushi_platter', name: 'Sushi Platter', icon: '🍣', duration: 180, color: '#fb7185', fishLuck: 2.0, gemBonus: 0.25 },
    desc: '🍣 Tüketilebilir: 180 sn boyunca balıkçılıkta 2x nadir balık şansı + +%25 şans!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },

  // ==================== 8 BALIKÇILIK YEMİ & YAKALANABİLİR BALIK (#331 – #338) ====================
  {
    num: 331, key: 'bait_worm', id: ITEM_ID.BAIT_WORM, name: 'Wiggly Worm',
    rarity: 10, tier: 1, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.05, color: '#f472b6',
    isBait: true, baitTier: 1,
    desc: '🪱 Temel olta yemi (Tackle Box ve Store\'dan çıkar). Olta takılıyken Water bloğuna tıkla!',
  },
  {
    num: 332, key: 'bait_flashy', id: ITEM_ID.BAIT_SHINY, name: 'Shiny Flashy Lure',
    rarity: 32, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.25, color: '#ef4444',
    isBait: true, baitTier: 2,
    desc: '🎣 Orta-yüksek nadirlik sahte balık yemi! Tuna ve Giant Catfish şansını artırır.',
  },
  {
    num: 333, key: 'bait_uranium', id: ITEM_ID.BAIT_GLOW, name: 'Uranium Glowing Lure',
    rarity: 64, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 1.0, color: '#4ade80',
    isBait: true, baitTier: 3,
    desc: '☢️🎣 Efsanevi balık (Royal Golden Koi, Abyssal Orca) şansını katlayan parlayan yem!',
  },
  {
    num: 334, key: 'fish_bass', id: ITEM_ID.FISH_BASS, name: 'Striped Bass',
    rarity: 22, tier: 2, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.3, color: '#22c55e',
    isFish: true, isIngredient: true, fishWeight: [10, 45], fishColor: '#22c55e',
    desc: '🐟 Yakalanabilir balık (10–45 lb); Aqua Showcase akvaryumunda canlı yüzer ve Suşi tarifinde kullanılır.',
  },
  {
    num: 335, key: 'fish_catfish', id: ITEM_ID.FISH_CATFISH, name: 'Giant Catfish',
    rarity: 36, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.6, color: '#64748b',
    isFish: true, fishWeight: [20, 85], fishColor: '#94a3b8',
    desc: '🐟 Yakalanabilir dev yayın balığı (20–85 lb); Aqua Showcase akvaryumunda canlı yüzer.',
  },
  {
    num: 336, key: 'fish_tuna', id: ITEM_ID.FISH_TUNA, name: 'Bluefin Tuna',
    rarity: 52, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 1.2, color: '#3b82f6',
    isFish: true, isIngredient: true, fishWeight: [40, 160], fishColor: '#38bdf8',
    desc: '🐟 Metalik mavi dev ton balığı (40–160 lb); Suşi tarifinde ve akvaryumda kullanılır.',
  },
  {
    num: 337, key: 'fish_golden_koi', id: ITEM_ID.FISH_GOLDEN_KOI, name: 'Royal Golden Koi',
    rarity: 92, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 8, color: '#facc15',
    isFish: true, fishWeight: [5, 35], fishColor: '#facc15',
    desc: '🐟✨ Nadir şans balığı (5–35 lb); akvaryumda altın parıltıyla yüzer, NPC\'ye yüksek RL\'ye satılır!',
  },
  {
    num: 338, key: 'fish_orca', id: ITEM_ID.FISH_ORCA, name: 'Abyssal Orca',
    rarity: 125, tier: 6, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 25, color: '#18181b',
    isFish: true, fishWeight: [180, 450], fishColor: '#e2e8f0',
    desc: '🐋 Efsanevi rekor balığı (180–450 lb)! Akvaryumda yüzer ve profil ağırlık rekorunu kırar.',
  },

  // ==================== 6 GEIGER KRİSTALİ, FOSİL & KEŞİF ARACI (#339 – #344) ====================
  {
    num: 339, key: 'crystal_green', id: ITEM_ID.CRYSTAL_GREEN, name: 'Green Radiation Crystal',
    rarity: 55, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 2, color: '#22c55e',
    isChem: true,
    desc: '💚 Geiger taramasından düşen parlayan yeşil radyasyon kristali.',
  },
  {
    num: 340, key: 'crystal_red', id: ITEM_ID.CRYSTAL_RED, name: 'Crimson Radiation Crystal',
    rarity: 65, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 3.5, color: '#ef4444',
    isChem: true,
    desc: '❤️ Geiger taramasından düşen parlayan kızıl radyasyon kristali.',
  },
  {
    num: 341, key: 'crystal_white', id: ITEM_ID.CRYSTAL_WHITE, name: 'Pure White Crystal',
    rarity: 115, tier: 6, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 35, color: '#f8fafc',
    isChem: true,
    desc: '🤍 Çok nadir Geiger ödülü! Elit kimya tariflerinde Mega Mystery Crate üretiminde kullanılır.',
  },
  {
    num: 342, key: 'crystal_black', id: ITEM_ID.CRYSTAL_BLACK, name: 'Abyssal Black Crystal',
    rarity: 125, tier: 6, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 55, color: '#7c3aed',
    isChem: true,
    desc: '🖤 En nadir Geiger ödülü! Mor haleli simsiyah kristal, Mega Mystery Crate bileşeni.',
  },
  {
    num: 343, key: 'fossil_polished', id: ITEM_ID.FOSSIL_POLISHED, name: 'Polished Dragon Fossil',
    rarity: 95, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 18, color: '#d6d3d1',
    desc: '🦴 Kaya bloklarından Excavator Fossil Kit ile çıkarılan kusursuz ejderha fosili! Display Box\'ta sergile.',
  },
  {
    num: 344, key: 'tool_fossil_kit', id: ITEM_ID.TOOL_FOSSIL_KIT, name: 'Excavator Fossil Kit',
    rarity: 48, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 2, color: '#b45309',
    usable: true, useKind: 'fossil_kit',
    desc: '⛏️ Çekiç, keski ve fırçalı kazı seti! Rock/Dark Stone/Basalt bloğuna bununla tıklayınca Polished Dragon Fossil çıkarır!',
    hint: 'Eline seç ve bir Rock bloğuna tıkla!',
  },

  // ==================== 6 TÜKETİLEBİLİR BUFF, BİLET & ANİMASYONLU GACHA KUTUSU (#345 – #350) ====================
  {
    num: 345, key: 'buff_lucky_clover', id: ITEM_ID.BUFF_LUCKY_CLOVER, name: 'Lucky Clover',
    rarity: 50, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 1.5, color: '#22c55e',
    usable: true, useKind: 'buff',
    buff: { id: 'lucky_clover', name: 'Lucky Clover', icon: '🍀', duration: 180, color: '#4ade80', gemBonus: 0.50, harvestLuck: 0.50, cloverAura: true },
    desc: '🍀 Tüketilebilir: 180 sn boyunca +%50 Gem & tohum düşüşü + etrafta yeşil yonca parıltısı!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 346, key: 'buff_mooncake', id: ITEM_ID.BUFF_MOONCAKE, name: 'Harvest Mooncake',
    rarity: 48, tier: 4, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 1.2, color: '#eab308',
    isIngredient: true, usable: true, useKind: 'buff',
    buff: { id: 'mooncake', name: 'Mooncake', icon: '🥮', duration: 120, color: '#facc15', xpBonus: 0.30, harvestLuck: 0.25 },
    desc: '🥮 Tüketilebilir: 120 sn boyunca +%30 XP & +%25 hasat şansı (Royal Cake tarifinde de kullanılır)!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 347, key: 'buff_builders_elixir', id: ITEM_ID.BUFF_BUILDERS_ELIXIR, name: "Builder's Elixir",
    rarity: 62, tier: 5, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 2.0, color: '#f97316',
    usable: true, useKind: 'buff',
    buff: { id: 'builders_elixir', name: "Builder's Elixir", icon: '🏗️', duration: 180, color: '#fb923c', extraRange: 2 },
    desc: '🏗️ Tüketilebilir: 180 sn boyunca +2 blok ekstra inşa & kırma menzili!',
    hint: 'Çantadan "Kullan" veya boşluğa tıkla.',
  },
  {
    num: 348, key: 'ticket_carnival', id: ITEM_ID.TICKET_CARNIVAL, name: 'Carnival Ticket',
    rarity: 30, tier: 3, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 0.4, color: '#ef4444',
    usable: true, useKind: 'carnival_ticket',
    desc: '🎟️ CARNIVAL dünyasındaki mini oyunlar ve Ringmaster şans çarkı için giriş bileti! Kullanarak anında şans ödülü çevirebilirsin.',
    hint: 'Çantadan "Kullan" diyerek şans çarkını çevir!',
  },
  {
    num: 349, key: 'box_mega_mystery', id: ITEM_ID.BOX_MEGA_MYSTERY, name: 'Mega Mystery Crate',
    rarity: 110, tier: 6, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 25, color: '#7c3aed',
    usable: true, useKind: 'gacha_mega',
    desc: '🎁✨ Kullanınca dönen ödül animasyonuyla açılır: Paket 1–6\'dan rastgele Nadir/Efsanevi Kanat, Silah, Pet, Relic veya 5–25 RL verir!',
    hint: 'Çantadan "Kullan" veya boşluğa tıklayarak kutuyu aç!',
  },
  {
    num: 350, key: 'box_festival_chest', id: ITEM_ID.BOX_FESTIVAL_CHEST, name: 'Grand Festival Chest',
    rarity: 100, tier: 6, layer: LAYER.TOOL, category: CATEGORY.PROFESSION,
    solid: false, breakable: false, farmable: false, wlValue: 18, color: '#dc2626',
    usable: true, useKind: 'gacha_festival',
    desc: '🎊 Kullanınca konfeti animasyonuyla açılır: Festival kozmetikleri, Weather Machine, Kristal, Buff ve +1.000–5.000 Gem düşürür!',
    hint: 'Çantadan "Kullan" veya boşluğa tıklayarak sandığı aç!',
  },
];

// ==================== 10 ÇALIŞAN KİMYA TARİFİ (Chemical Combiner) ====================
export const CHEM_RECIPES_LIVE = [
  { id: 'chem_r1', inputs: [ITEM_ID.CHEM_GREEN, ITEM_ID.CHEM_BLUE, ITEM_ID.CHEM_YELLOW], outputId: ITEM_ID.CHEM_STAR_FUEL, outputCount: 2, label: '2× Star Fuel' },
  { id: 'chem_r2', inputs: [ITEM_ID.CHEM_GREEN, ITEM_ID.CHEM_GREEN, ITEM_ID.CHEM_YELLOW], outputId: ITEM_ID.CHEM_BIO_SPRAY, outputCount: 3, label: '3× Bio-Growth Spray' },
  { id: 'chem_r3', inputs: [ITEM_ID.CHEM_BLUE, ITEM_ID.CHEM_YELLOW, ITEM_ID.CHEM_RED], outputId: ITEM_ID.CHEM_SPEED_SERUM, outputCount: 1, label: '1× Velocity Serum' },
  { id: 'chem_r4', inputs: [ITEM_ID.CHEM_MYSTERIOUS, ITEM_ID.CHEM_YELLOW, ITEM_ID.CHEM_GREEN], outputId: ITEM_ID.CHEM_LUCK_ELIXIR, outputCount: 1, label: '1× Fortune Catalyst Elixir' },
  { id: 'chem_r5', inputs: [ITEM_ID.CHEM_MYSTERIOUS, ITEM_ID.CHEM_BLUE, ITEM_ID.CHEM_RED], outputId: ITEM_ID.BUFF_BUILDERS_ELIXIR, outputCount: 1, label: "1× Builder's Elixir" },
  { id: 'chem_r6', inputs: [ITEM_ID.CHEM_GREEN, ITEM_ID.CHEM_GREEN, ITEM_ID.CHEM_MYSTERIOUS], outputId: ITEM_ID.BAIT_GLOW, outputCount: 2, label: '2× Uranium Glowing Lure' },
  { id: 'chem_r7', inputs: [ITEM_ID.CHEM_RED, ITEM_ID.CHEM_MYSTERIOUS, ITEM_ID.CHEM_GHOST_ESSENCE], outputId: ITEM_ID.BOX_FESTIVAL_CHEST, outputCount: 1, label: '1× Grand Festival Chest' },
  { id: 'chem_r8', inputs: [ITEM_ID.CHEM_MYSTERIOUS, ITEM_ID.CRYSTAL_WHITE, ITEM_ID.CRYSTAL_BLACK], outputId: ITEM_ID.BOX_MEGA_MYSTERY, outputCount: 1, label: '1× Mega Mystery Crate' },
  { id: 'chem_r9', inputs: [ITEM_ID.CHEM_BLUE, ITEM_ID.CHEM_BLUE, ITEM_ID.CHEM_GREEN], outputId: ITEM_ID.SURG_ANTISEPTIC, outputCount: 2, label: '2× Antiseptic' },
  { id: 'chem_r10', inputs: [ITEM_ID.CHEM_RED, ITEM_ID.CHEM_YELLOW, ITEM_ID.CHEM_GREEN], outputId: ITEM_ID.SURG_ANTIBIOTICS, outputCount: 2, label: '2× Antibiotics' },
];

export function matchChemRecipe(slotIds) {
  if (!Array.isArray(slotIds) || slotIds.length !== 3 || slotIds.some((x) => !x)) return null;
  const sorted = [...slotIds].sort((a, b) => a - b);
  for (const r of CHEM_RECIPES_LIVE) {
    const target = [...r.inputs].sort((a, b) => a - b);
    if (sorted[0] === target[0] && sorted[1] === target[1] && sorted[2] === target[2]) {
      return r;
    }
  }
  return null;
}

// ==================== 6 ÇALIŞAN YEMEK TARİFİ (Home Oven) ====================
export const COOK_RECIPES_LIVE = [
  { id: 'cook_r1', heat: 'medium', heatLabel: 'Orta Ateş', inputs: [ITEM_ID.ING_FLOUR_MIX, ITEM_ID.ING_FRESH_BERRY], outputId: ITEM_ID.FOOD_BERRY_PANCAKE, outputCount: 1 },
  { id: 'cook_r2', heat: 'high', heatLabel: 'Yüksek Ateş', inputs: [ITEM_ID.ING_PRIME_MEAT, ITEM_ID.ING_SPICY_HERB], outputId: ITEM_ID.FOOD_SPICY_STEAK, outputCount: 1 },
  { id: 'cook_r3', heat: 'high', heatLabel: 'Yüksek Ateş', inputs: [ITEM_ID.ING_FLOUR_MIX, ITEM_ID.ING_PRIME_MEAT, ITEM_ID.ING_SPICY_HERB], outputId: ITEM_ID.FOOD_GOLDEN_PIZZA, outputCount: 1 },
  { id: 'cook_r4', heat: 'low', heatLabel: 'Düşük Ateş', inputs: [ITEM_ID.ING_FLOUR_MIX, ITEM_ID.ING_FRESH_BERRY, ITEM_ID.BUFF_MOONCAKE], outputId: ITEM_ID.FOOD_ROYAL_CAKE, outputCount: 1 },
  { id: 'cook_r5', heat: 'medium', heatLabel: 'Orta Ateş', inputs: [ITEM_ID.ING_SPICY_HERB, ITEM_ID.CHEM_GREEN, ITEM_ID.ING_PRIME_MEAT], outputId: ITEM_ID.FOOD_ENERGY_BROTH, outputCount: 1 },
  { id: 'cook_r6', heat: 'low', heatLabel: 'Düşük Ateş', inputs: [ITEM_ID.FISH_TUNA, ITEM_ID.ING_FLOUR_MIX, ITEM_ID.ING_FRESH_BERRY], altInputs: [ITEM_ID.FISH_BASS, ITEM_ID.ING_FLOUR_MIX, ITEM_ID.ING_FRESH_BERRY], outputId: ITEM_ID.FOOD_SUSHI_PLATTER, outputCount: 1 },
];

export function matchCookRecipe(potIds, heat) {
  if (!Array.isArray(potIds) || potIds.length < 2) return null;
  const sorted = [...potIds].sort((a, b) => a - b);
  const sameArr = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (const r of COOK_RECIPES_LIVE) {
    if (r.heat !== heat) continue;
    const t1 = [...r.inputs].sort((a, b) => a - b);
    if (sameArr(sorted, t1)) return r;
    if (r.altInputs) {
      const t2 = [...r.altInputs].sort((a, b) => a - b);
      if (sameArr(sorted, t2)) return r;
    }
  }
  return null;
}

// ==================== ANİMASYONLU GACHA / FESTİVAL KUTUSU ÖDÜL HAVUZLARI ====================
export const GACHA_DROPS = {
  mega_mystery: [
    { itemId: ITEM_ID.WINGS_SHADOW_MONARCH, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.GOLDEN_ANGEL_WINGS, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.NIGHTMARE_DEVIL_WINGS, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.WINGS_CYBER_MECH, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.CAPE_RIFT, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.RAYMAN_FIST, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.ZEUS_LIGHTNING, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.HAND_SHADOW_KATANA, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.HAND_VOID_STAFF, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.RELIC_RICHES, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.RELIC_SHADOWS, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.RELIC_STARS, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.PET_SHADOW_DRAGON, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.PET_BABY_KITSUNE, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.RING_FORTUNE, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.WORLD_LOCK, minCount: 5, maxCount: 25, tier: 'NADİR' },
  ],
  festival_chest: [
    { itemId: ITEM_ID.WEATHER_GALAXY, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.WEATHER_MIDNIGHT_PURPLE, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.WEATHER_MATRIX, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.WEATHER_CITY, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.FLAME_HAIR, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.HAIR_GALAXY, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.HAT_DARK_HALO, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.FACE_NEON_ONI, count: 1, tier: 'EPİK' },
    { itemId: ITEM_ID.SHOES_SHADOW_STEPS, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.CRYSTAL_WHITE, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.CRYSTAL_BLACK, count: 1, tier: 'EFSANEVİ' },
    { itemId: ITEM_ID.BUFF_LUCKY_CLOVER, count: 2, tier: 'NADİR' },
    { itemId: ITEM_ID.BUFF_MOONCAKE, count: 2, tier: 'NADİR' },
    { itemId: ITEM_ID.FOOD_ROYAL_CAKE, count: 1, tier: 'EPİK' },
  ],
};
