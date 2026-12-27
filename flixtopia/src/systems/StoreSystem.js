import { ITEMS, LOCKS } from '../data/ItemDatabase.js';
import { ITEM_ID } from '../core/Constants.js';
import { SLOT_STEP } from './Slots.js';
import { perksOf } from './Locks.js';

export const STORE_CATALOG = [
  // Fiyat ve özellikler: Locks.js. Diamond Lock satılmaz, 100 World Lock'tan çevrilir.
  ...LOCKS.filter(([id]) => id !== ITEM_ID.DIAMOND_LOCK).sort((a, b) => perksOf(a[0]).price - perksOf(b[0]).price).map(([id, key, name, , , , desc]) => ({
    id: key,
    tab: 'locks',
    currency: 'gems',
    name,
    desc,
    price: perksOf(id).price,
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
  },
  {
    id: 'pickaxe',
    tab: 'wearables',
    currency: 'gems',
    name: 'Pickaxe (Kazma)',
    desc: 'Blok kırma hızını 2 katına çıkarır!',
    price: 1600,
    iconItemId: ITEM_ID.PICKAXE,
    rewards: [{ itemId: ITEM_ID.PICKAXE, count: 1 }],
  },
  {
    id: 'angel_wings',
    tab: 'wearables',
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
