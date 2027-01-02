import { ITEMS, LOCKS, WEATHER_MACHINES } from '../data/ItemDatabase.js';
import { ITEM_ID, WEATHER_NAMES } from '../core/Constants.js';
import { SLOT_STEP } from './Slots.js';
import { perksOf } from './Locks.js';

// Karttaki kurdele yazısı ve kısa açıklama; uzun açıklama kart seçilince altta çıkar
const LOCK_CARDS = {
  [ITEM_ID.SMALL_LOCK]: ['KÜÇÜK', '10 kareyi korur'],
  [ITEM_ID.HUGE_LOCK]: ['DEV', '200 kareyi korur'],
  [ITEM_ID.WORLD_LOCK]: ['DÜNYA', 'Bütün dünyayı korur'],
  [ITEM_ID.RUBY_LOCK]: ['PARLAK', 'Uzun izin listesi'],
  [ITEM_ID.RAINBOW_LOCK]: ['ÖZEL', 'Dünyanın havasını seçersin'],
  [ITEM_ID.AMETHYST_LOCK]: ['ASİL', 'Girenlere karşılama mesajı'],
  [ITEM_ID.STAR_LOCK]: ['EFEKTLİ', 'Çevresinde yıldızlar döner'],
  [ITEM_ID.OPAL_LOCK]: ['AKICI', 'Çevresini aydınlatır'],
  [ITEM_ID.OBSIDIAN_LOCK]: ['KARANLIK', 'Girişte yıldızlı karşılama'],
  [ITEM_ID.DRAGON_LOCK]: ['EFSANE', 'Yalnız izinliler girebilir'],
  [ITEM_ID.DIAMOND_LOCK]: ['EN DEĞERLİ', '100 World Lock eder'],
};

const WEATHER_MACHINE_PRICE = 1000; // server/hile.js PRICES ile aynı tut

export const STORE_CATALOG = [
  // Fiyat ve özellikler: Locks.js. Diamond Lock 100 World Lock fiyatınadır, sunucu da öyle sayar (hile.js WORTH).
  ...[...LOCKS].sort((a, b) => perksOf(a[0]).price - perksOf(b[0]).price).map(([id, key, name, color, , , desc]) => ({
    id: key,
    tab: 'locks',
    currency: 'gems',
    name,
    desc,
    price: perksOf(id).price,
    tag: LOCK_CARDS[id][0],
    short: LOCK_CARDS[id][1],
    color,
    features: perksOf(id).labels,
    iconItemId: id,
    rewards: [{ itemId: id, count: 1 }],
  })),
  {
    id: 'slot_upgrade',
    tab: 'slots',
    currency: 'gems',
    name: `Çanta Genişletme (+${SLOT_STEP})`,
    desc: `Envanterine kalıcı ${SLOT_STEP} slot ekler. Her alışta fiyatı 100 Gem artar.`,
    slots: SLOT_STEP, // fiyat: Slots.js slotPrice
    icon: 'bag',
    tag: 'ÇANTA',
    short: `Kalıcı ${SLOT_STEP} yeni slot`,
    color: '#d08a4a',
  },
  ...WEATHER_MACHINES.map(([id, weather, color]) => ({
    id: `hava_${weather}`,
    tab: 'weather',
    currency: 'gems',
    name: WEATHER_NAMES[weather],
    desc: ITEMS[id].desc,
    price: WEATHER_MACHINE_PRICE,
    tag: 'HAVA',
    short: 'Hava makinesi',
    color,
    iconItemId: id,
    rewards: [{ itemId: id, count: 1 }],
  })),
  {
    id: 'pickaxe',
    tab: 'wearables',
    tag: 'EL',
    short: 'Sert blokları 8 yerine 6 vuruşta kırar',
    color: '#9fb0bd',
    currency: 'gems',
    name: 'Pickaxe (Kazma)',
    desc: 'Kazma efekti verir: taş ve renkli bloklar 8 yerine 6 vuruşta kırılır.',
    price: 1600,
    iconItemId: ITEM_ID.PICKAXE,
    rewards: [{ itemId: ITEM_ID.PICKAXE, count: 1 }],
  },
  {
    id: 'angel_wings',
    tab: 'wearables',
    tag: 'SIRT',
    short: 'Çift zıplama verir',
    color: '#cfe0ee',
    currency: 'gems',
    name: 'Angel Wings',
    desc: 'Çift zıplama (Double Jump) verir!',
    price: 2500,
    iconItemId: ITEM_ID.ANGEL_WINGS,
    rewards: [{ itemId: ITEM_ID.ANGEL_WINGS, count: 1 }],
  },
  {
    id: 'air_robinsons',
    tab: 'wearables',
    tag: 'AYAK',
    short: '%25 daha hızlı yürürsün',
    color: '#e2574a',
    currency: 'gems',
    name: 'Air Robinsons',
    desc: 'Yürüme hızını +%25 artırır ve rüzgar tozu saçar!',
    price: 2200,
    iconItemId: ITEM_ID.AIR_ROBINSONS,
    rewards: [{ itemId: ITEM_ID.AIR_ROBINSONS, count: 1 }],
  },
  {
    id: 'top_hat',
    tab: 'wearables',
    tag: 'ŞAPKA',
    short: 'Klasik silindir şapka',
    color: '#7a8496',
    currency: 'gems',
    name: 'Top Hat',
    desc: 'Kırmızı kurdeleli klasik siyah silindir şapka.',
    price: 800,
    iconItemId: ITEM_ID.TOP_HAT,
    rewards: [{ itemId: ITEM_ID.TOP_HAT, count: 1 }],
  },
  {
    id: 'spiky_hair',
    tab: 'wearables',
    tag: 'SAÇ',
    short: 'Sarı dikenli saç',
    color: '#f2c02e',
    currency: 'gems',
    name: 'Anime Spiky Hair',
    desc: 'Klasik sarı dikenli Growtopia saçı.',
    price: 650,
    iconItemId: ITEM_ID.SPIKY_HAIR,
    rewards: [{ itemId: ITEM_ID.SPIKY_HAIR, count: 1 }],
  },
  {
    id: 'cool_shades',
    tab: 'wearables',
    tag: 'YÜZ',
    short: 'Siyah güneş gözlüğü',
    color: '#6f8fb0',
    currency: 'gems',
    name: 'Cool Shades',
    desc: 'Klasik siyah güneş gözlüğü.',
    price: 400,
    iconItemId: ITEM_ID.COOL_SHADES,
    rewards: [{ itemId: ITEM_ID.COOL_SHADES, count: 1 }],
  },
  {
    id: 'red_hoodie',
    tab: 'wearables',
    tag: 'ÜST',
    short: 'Kırmızı kapüşonlu',
    color: '#d8393f',
    currency: 'gems',
    name: 'Red Hoodie',
    desc: 'Şık kırmızı kapüşonlu.',
    price: 450,
    iconItemId: ITEM_ID.RED_HOODIE,
    rewards: [{ itemId: ITEM_ID.RED_HOODIE, count: 1 }],
  },
  {
    id: 'blue_jeans',
    tab: 'wearables',
    tag: 'ALT',
    short: 'Mavi kot pantolon',
    color: '#4f7fd0',
    currency: 'gems',
    name: 'Blue Jeans',
    desc: 'Klasik mavi kot pantolon.',
    price: 350,
    iconItemId: ITEM_ID.BLUE_JEANS,
    rewards: [{ itemId: ITEM_ID.BLUE_JEANS, count: 1 }],
  },
];

// Oyunda artık olmayan eşyaları veren paketleri çıkar
for (let i = STORE_CATALOG.length - 1; i >= 0; i--) {
  if (STORE_CATALOG[i].rewards?.some((r) => !ITEMS[r.itemId])) STORE_CATALOG.splice(i, 1);
}

const TAB_LABELS = [
  ['locks', 'Kilitler'], ['slots', 'Çanta'], ['wearables', 'Kıyafet'], ['machines', 'Makineler'],
  ['packs', 'Paketler'], ['pets', 'Petler'], ['tokens', 'Growtoken'], ['weather', 'Hava'],
];
/** Mağazada ürünü olan sekmeler; boş sekme görünmez. */
export const STORE_TABS = TAB_LABELS.filter(([id]) => STORE_CATALOG.some((e) => e.tab === id));
