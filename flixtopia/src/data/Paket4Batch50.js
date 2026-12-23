import { ITEM_ID, LAYER, CATEGORY } from '../core/Constants.js';

/**
 * PAKET 4 — ZORUNLU 50'Lİ KOZMETİK KATALOĞU (EŞYA #151 – #200)
 * Tamamı giyilebilir kozmetiktir (farmable: false -> 0 tohum).
 * - #151 – #168: 18 Şapka & Baş Aksesuarı (equipSlot: 'hat')
 * - #169 – #184: 16 Yüz & Göz Aksesuarı (equipSlot: 'face')
 * - #185 – #194: 10 Gömlek, Ceket & Zırh (equipSlot: 'shirt')
 * - #195 – #200: 6 Pantolon & Alt Giyim (equipSlot: 'pants')
 */
export const PAKET4_BATCH50 = [
  // ==================== 18 ŞAPKA & BAŞ AKSESUARI (#151 – #168 | slot: hat) ====================
  {
    num: 151, key: 'hat_golden_crown', id: ITEM_ID.GOLDEN_CROWN, name: 'Golden Crown',
    rarity: 80, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 24, color: '#facc15',
    desc: '5 dişli, kırmızı-mavi mücevher pikselli, parlama efektli kraliyet altın tacı.',
  },
  {
    num: 152, key: 'hat_diamond_crown', id: ITEM_ID.HAT_DIAMOND_CROWN, name: 'Diamond Crown',
    rarity: 105, tier: 6, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 48, color: '#22d3ee',
    desc: 'Fasetli camgöbeği elmas taşlı, üstünden beyaz parıltı geçen efsanevi taç.',
  },
  {
    num: 153, key: 'hat_golden_halo', id: ITEM_ID.GOLDEN_HALO, name: 'Golden Halo',
    rarity: 90, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 32, color: '#fde047',
    desc: 'Kafanın 2px üstünde süzülen (bob animasyonlu) parlayan altın melek halkası.',
  },
  {
    num: 154, key: 'hat_dark_halo', id: ITEM_ID.HAT_DARK_HALO, name: 'Eclipse Dark Halo',
    rarity: 98, tier: 6, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 42, color: '#7c3aed',
    desc: 'Siyah-gece moru enerji alevli, kafanın üstünde süzülen gölge halkası.',
  },
  {
    num: 155, key: 'hat_mecha_halo', id: ITEM_ID.HAT_MECHA_HALO, name: 'Cyber Mecha Halo',
    rarity: 95, tier: 6, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 38, color: '#22d3ee',
    desc: 'Parlayan turkuaz hologram halkası ve etrafında dönen minik veri pikselleri.',
  },
  {
    num: 156, key: 'hat_wizard', id: ITEM_ID.WIZARD_HAT, name: 'Starlight Wizard Hat',
    rarity: 48, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 10, color: '#312e81',
    desc: 'Kıvrık uçlu gece mavisi büyücü şapkası, altın yıldız nakışlı.',
  },
  {
    num: 157, key: 'hat_witch', id: ITEM_ID.HAT_WITCH, name: 'Shadow Witch Hat',
    rarity: 52, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 12, color: '#581c87',
    desc: 'Geniş kenarlı siyah-mor kemerli ve altın tokalı cadı şapkası.',
  },
  {
    num: 158, key: 'hat_pirate', id: ITEM_ID.PIRATE_HAT, name: 'Captain Tricorne Hat',
    rarity: 46, tier: 3, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 10, color: '#5c3615',
    desc: 'Altın şeritli ve kurukafa amblemli koyu kahve korsan kaptan şapkası.',
  },
  {
    num: 159, key: 'hat_samurai_kabuto', id: ITEM_ID.SAMURAI_KABUTO, name: 'Samurai Kabuto Helmet',
    rarity: 74, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 22, color: '#991b1b',
    desc: 'Altın hilal boynuzlu, kızıl-siyah katmanlı zırhlı samuray miğferi.',
  },
  {
    num: 160, key: 'hat_viking', id: ITEM_ID.HAT_VIKING, name: 'Frost Viking Helmet',
    rarity: 50, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 12, color: '#94a3b8',
    desc: 'Çift kavisli kemik boynuzlu, perçinli demir viking miğferi.',
  },
  {
    num: 161, key: 'hat_knight', id: ITEM_ID.HAT_KNIGHT, name: 'Paladin Knight Helmet',
    rarity: 62, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 16, color: '#cbd5e1',
    desc: 'Gümüş vizörlü ve üstünde kırmızı tüy sorgucu olan şövalye miğferi.',
  },
  {
    num: 162, key: 'hat_astronaut', id: ITEM_ID.HAT_ASTRONAUT, name: 'Astro-Voyage Helmet',
    rarity: 78, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 24, color: '#e0f2fe',
    desc: 'Yansımalı cam vizörlü, yan antenli beyaz-mavi uzay kaskı.',
  },
  {
    num: 163, key: 'hat_top_hat', id: ITEM_ID.TOP_HAT, name: "Gentleman's Top Hat",
    rarity: 44, tier: 3, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 9, color: '#1e293b',
    desc: 'Kırmızı saten şeritli, klasik siyah silindir şapka.',
  },
  {
    num: 164, key: 'hat_cowboy', id: ITEM_ID.HAT_COWBOY, name: 'Outlaw Cowboy Hat',
    rarity: 36, tier: 3, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 7, color: '#92400e',
    desc: 'Tokalı deri şeritli, kıvrık kenarlı kahverengi kovboy şapkası.',
  },
  {
    num: 165, key: 'hat_cat_ears', id: ITEM_ID.CAT_EARS, name: 'Midnight Cat Ears',
    rarity: 54, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 12, color: '#4c1d95',
    desc: 'Siyah-gece moru tüylü, iç kısmı eflatun detaylı kedi kulakları.',
  },
  {
    num: 166, key: 'hat_headphones', id: ITEM_ID.GAMING_HEADPHONES, name: 'Pro Gaming Headphones',
    rarity: 58, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 14, color: '#a855f7',
    desc: 'Mat siyah kulaklık, yan kapaklarda hafif parlayan mor-turkuaz RGB şerit.',
  },
  {
    num: 167, key: 'hat_devil_horns', id: ITEM_ID.HAT_DEVIL_HORNS, name: 'Crimson Devil Horns',
    rarity: 68, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 18, color: '#dc2626',
    desc: 'Kavisli koyu kırmızı-siyah keskin şeytan boynuzları.',
  },
  {
    num: 168, key: 'hat_phantom_hood', id: ITEM_ID.HAT_PHANTOM_HOOD, name: 'Phantom Assassin Hood',
    rarity: 72, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'hat',
    solid: false, breakable: false, farmable: false, wlValue: 20, color: '#2e1065',
    desc: 'Yüzün üst kısmını gölgeleyen koyu obsidyen-mor suikastçı kapüşonu.',
  },

  // ==================== 16 YÜZ & GÖZ AKSESUARI (#169 – #184 | slot: face) ====================
  {
    num: 169, key: 'face_focused_eyes', id: ITEM_ID.FOCUSED_EYES, name: 'Focused Eyes',
    rarity: 92, tier: 6, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 38, color: '#ef4444',
    laserEyes: true, punchEffectId: 'laser_eyes',
    desc: '👁️ Kızıl parlayan odak gözleri; yumruk atarken gözden hedef bloğa kırmızı lazer ışını çizer!',
  },
  {
    num: 170, key: 'face_glow_purple', id: ITEM_ID.FACE_GLOW_PURPLE, name: 'Glowing Eyes (Midnight)',
    rarity: 84, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 28, color: '#a855f7',
    desc: 'Karanlıkta bile parlayan keskin gece moru göz efekti + hafif parıltı.',
  },
  {
    num: 171, key: 'face_glow_cyan', id: ITEM_ID.FACE_GLOW_CYAN, name: 'Glowing Eyes (Cyber)',
    rarity: 84, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 28, color: '#22d3ee',
    desc: 'Parlak neon camgöbeği parlayan siber göz efekti.',
  },
  {
    num: 172, key: 'face_glow_gold', id: ITEM_ID.FACE_GLOW_GOLD, name: 'Glowing Eyes (Solar)',
    rarity: 88, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 32, color: '#facc15',
    desc: 'Altın sarısı parlayan güneş göz efekti.',
  },
  {
    num: 173, key: 'face_cyber_visor', id: ITEM_ID.CYBER_VISOR, name: 'Cyber Neon Visor',
    rarity: 70, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 18, color: '#22d3ee',
    desc: 'Yüzü saran, üstünden animasyonlu ışık çizgisi geçen parlak turkuaz-mor vizör.',
  },
  {
    num: 174, key: 'face_sunglasses', id: ITEM_ID.COOL_SHADES, name: 'Cool Shades',
    rarity: 28, tier: 2, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 4, color: '#0f172a',
    desc: 'Beyaz parlama çizgili klasik siyah güneş gözlüğü.',
  },
  {
    num: 175, key: 'face_surgical_mask', id: ITEM_ID.SURGICAL_MASK, name: 'Surgical Mask',
    rarity: 42, tier: 3, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 7, color: '#bae6fd',
    desc: 'Cerrahi ödülü açık mavi-beyaz tıbbi maske.',
  },
  {
    num: 176, key: 'face_kitsune_mask', id: ITEM_ID.FACE_KITSUNE_MASK, name: 'Mystic Kitsune Mask',
    rarity: 78, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 24, color: '#f8fafc',
    desc: 'Beyaz porselen üzerine kırmızı-altın boyalı geleneksel tilki maskesi.',
  },
  {
    num: 177, key: 'face_neon_oni', id: ITEM_ID.FACE_NEON_ONI, name: 'Neon Oni Mask',
    rarity: 86, tier: 6, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 30, color: '#dc2626',
    desc: 'Siyah zemin üzerinde parlayan mor-kızıl dişli siber iblis maskesi.',
  },
  {
    num: 178, key: 'face_plague_mask', id: ITEM_ID.FACE_PLAGUE_MASK, name: 'Plague Doctor Mask',
    rarity: 74, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 22, color: '#27272a',
    desc: 'Uzun gagalı, gümüş camlı koyu deri veba doktoru maskesi.',
  },
  {
    num: 179, key: 'face_gas_mask', id: ITEM_ID.FACE_GAS_MASK, name: 'Hazard Gas Mask',
    rarity: 64, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 16, color: '#4ade80',
    desc: 'Çift filtreli, yeşil-sarı camlı taktik gaz maskesi.',
  },
  {
    num: 180, key: 'face_ninja_bandana', id: ITEM_ID.NINJA_MASK, name: 'Shadow Ninja Mask',
    rarity: 46, tier: 3, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 9, color: '#18181b',
    desc: 'Sadece gözleri açık bırakan, arkadan düğümlü siyah ninja yüz maskesi.',
  },
  {
    num: 181, key: 'face_eyepatch', id: ITEM_ID.FACE_EYEPATCH, name: 'Pirate Eyepatch',
    rarity: 34, tier: 3, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 6, color: '#18181b',
    desc: 'Çapraz kayışlı klasik siyah korsan göz bandı.',
  },
  {
    num: 182, key: 'face_golden_monocle', id: ITEM_ID.GOLDEN_MONOCLE, name: 'Golden Monocle',
    rarity: 60, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 14, color: '#facc15',
    desc: 'Altın çerçeveli ve ince zincirli aristokrat tek gözlüğü.',
  },
  {
    num: 183, key: 'face_wizard_beard', id: ITEM_ID.FACE_WIZARD_BEARD, name: 'Archmage Beard',
    rarity: 52, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 12, color: '#e2e8f0',
    desc: 'Göğse kadar inen gür, katmanlı gümüş-beyaz baş büyücü sakalı.',
  },
  {
    num: 184, key: 'face_3d_glasses', id: ITEM_ID.FACE_3D_GLASSES, name: 'Retro 3D Glasses',
    rarity: 38, tier: 3, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'face',
    solid: false, breakable: false, farmable: false, wlValue: 7, color: '#f8fafc',
    desc: 'Bir camı kırmızı diğer camı mavi retro beyaz çerçeveli 3D gözlük.',
  },

  // ==================== 10 GÖMLEK, CEKET & ZIRH (#185 – #194 | slot: shirt) ====================
  {
    num: 185, key: 'shirt_midnight_hoodie', id: ITEM_ID.MIDNIGHT_PURPLE_HOODIE, name: 'Midnight Purple Hoodie',
    rarity: 56, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 15, color: '#6d28d9',
    desc: 'Mat siyah kollu, gece moru gövdeli, beyaz ipli ve cepli modern kapüşonlu.',
  },
  {
    num: 186, key: 'shirt_black_tuxedo', id: ITEM_ID.BLACK_TUXEDO, name: 'Obsidian Tuxedo',
    rarity: 66, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 18, color: '#18181b',
    desc: 'Beyaz gömlek, kırmızı papyon ve altın düğmeli şık siyah smokin.',
  },
  {
    num: 187, key: 'shirt_white_tuxedo', id: ITEM_ID.SHIRT_WHITE_TUXEDO, name: 'Royal White Tuxedo',
    rarity: 72, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 22, color: '#f8fafc',
    desc: 'Altın papyonlu ve yaka mendilli saf beyaz kraliyet smokini.',
  },
  {
    num: 188, key: 'shirt_ninja_garb', id: ITEM_ID.NINJA_GARB, name: 'Shadow Ninja Garb',
    rarity: 58, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 15, color: '#18181b',
    desc: 'Çapraz kemerli, mor kuşaklı koyu siyah gölge ninja üstü.',
  },
  {
    num: 189, key: 'shirt_samurai_armor', id: ITEM_ID.SHIRT_SAMURAI_ARMOR, name: 'Crimson Samurai Armor',
    rarity: 76, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 24, color: '#991b1b',
    desc: 'Altın şeritli, katmanlı kızıl-siyah samuray göğüs zırhı.',
  },
  {
    num: 190, key: 'shirt_knight_plate', id: ITEM_ID.SHIRT_KNIGHT_PLATE, name: 'Paladin Chestplate',
    rarity: 68, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 20, color: '#cbd5e1',
    desc: 'Parlak gümüş-çelik göğüs zırhı, ortada altın kalkan amblemi.',
  },
  {
    num: 191, key: 'shirt_cyber_armor', id: ITEM_ID.CYBERPUNK_ARMOR, name: 'Cyberpunk Exosuit',
    rarity: 82, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 28, color: '#0ea5e9',
    desc: 'Koyu titanyum zırh üzerine parlayan mor-turkuaz enerji hatları.',
  },
  {
    num: 192, key: 'shirt_doctor_scrubs', id: ITEM_ID.DOCTOR_SCRUBS, name: 'Doctor Scrubs',
    rarity: 45, tier: 3, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 10, color: '#0d9488',
    desc: 'Yakasında stetoskop detaylı klasik turkuaz doktor önlüğü.',
  },
  {
    num: 193, key: 'shirt_royal_robe', id: ITEM_ID.SHIRT_ROYAL_ROBE, name: 'Emperor Royal Robe',
    rarity: 80, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 26, color: '#b91c1c',
    desc: 'Beyaz kürk yakalı, altın işlemeli kadife kırmızı imparator kaftanı.',
  },
  {
    num: 194, key: 'shirt_flame_armor', id: ITEM_ID.SHIRT_FLAME_ARMOR, name: 'Infernal Flame Armor',
    rarity: 90, tier: 6, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'shirt',
    solid: false, breakable: false, farmable: false, wlValue: 36, color: '#f97316',
    desc: '🔥 Koyu obsidyen plakalar arasından turuncu-altın lav parlayan cehennem zırhı!',
  },

  // ==================== 6 PANTOLON & ALT GİYİM (#195 – #200 | slot: pants) ====================
  {
    num: 195, key: 'pants_cargo', id: ITEM_ID.CARGO_PANTS, name: 'Tactical Cargo Pants',
    rarity: 34, tier: 3, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'pants',
    solid: false, breakable: false, farmable: false, wlValue: 6, color: '#27272a',
    desc: 'Yan cepli, mat siyah-antrasit günlük taktik kargo pantolon.',
  },
  {
    num: 196, key: 'pants_jeans', id: ITEM_ID.BLUE_JEANS, name: 'Classic Denim Jeans',
    rarity: 24, tier: 2, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'pants',
    solid: false, breakable: false, farmable: false, wlValue: 4, color: '#2563eb',
    desc: 'Açık mavi gölgeli, kemerli klasik kot pantolon.',
  },
  {
    num: 197, key: 'pants_tuxedo', id: ITEM_ID.PANTS_TUXEDO, name: 'Formal Tuxedo Pants',
    rarity: 50, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'pants',
    solid: false, breakable: false, farmable: false, wlValue: 11, color: '#18181b',
    desc: 'Ütü çizgili, şık siyah smokin pantolonu.',
  },
  {
    num: 198, key: 'pants_ninja', id: ITEM_ID.PANTS_NINJA, name: 'Shadow Ninja Leggings',
    rarity: 52, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'pants',
    solid: false, breakable: false, farmable: false, wlValue: 12, color: '#3b0764',
    desc: 'Diz bağlamalı, hafif koyu siyah-mor gölge ninja pantolonu.',
  },
  {
    num: 199, key: 'pants_cyber', id: ITEM_ID.PANTS_CYBER, name: 'Cyber Neon Pants',
    rarity: 74, tier: 5, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'pants',
    solid: false, breakable: false, farmable: false, wlValue: 22, color: '#22d3ee',
    desc: 'Yanlarında parlayan neon turkuaz-mor şeritli fütüristik pantolon.',
  },
  {
    num: 200, key: 'pants_knight_greaves', id: ITEM_ID.PANTS_KNIGHT_GREAVES, name: 'Paladin Steel Greaves',
    rarity: 64, tier: 4, layer: LAYER.WEARABLE, category: CATEGORY.WEARABLE, equipSlot: 'pants',
    solid: false, breakable: false, farmable: false, wlValue: 16, color: '#cbd5e1',
    desc: 'Altın dizlik detaylı, parlak gümüş şövalye zırh pantolonu.',
  },
];
