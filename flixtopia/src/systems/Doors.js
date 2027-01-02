import { ITEM_ID } from '../core/Constants.js';

/**
 * Bağlanabilen kapı kuralları. İstemci ve sunucu aynı kodu kullanır; tarayıcı nesnesi kullanma.
 * Kapı: { name, id, targetWorld, targetId }
 *  - name: görünen ad. Aynı adı birden çok kapı kullanabilir.
 *  - id: bu dünyada yalnız bu kapıya ait bağlantı kimliği.
 *  - targetWorld: gidilecek dünya. Boşsa kapı bulunduğu dünyanın içinde bağlıdır.
 *  - targetId: gidilecek kapının ID’si. Boşsa o dünyanın girişine gidilir.
 */
export const DOOR_ID_MAX = 16;
export const DOOR_NAME_MAX = 32;
export const WORLD_NAME_MAX = 24;

const LATIN = { Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U' };

/** Kapı ID’si: büyük harf, rakam ve alt çizgi. Türkçe harfler karşılığına döner. */
export const cleanDoorId = (text) =>
  String(text ?? '').toUpperCase().replace(/[ÇĞİÖŞÜ]/g, (c) => LATIN[c]).replace(/[^A-Z0-9_]/g, '').slice(0, DOOR_ID_MAX);

export const cleanDoorName = text => String(text ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, DOOR_NAME_MAX);

/** Dünya adı. Kurallar main.js enterWorld ve server.js cleanWorldName ile aynıdır, boş kalabilir. */
export const cleanTargetWorld = (text) => String(text ?? '').toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, WORLD_NAME_MAX);

export function cleanDoor(raw) {
  const door = raw && typeof raw === 'object' ? raw : {};
  const id = cleanDoorId(door.id);
  // Önceki kayıtlarda görünen ad ve ID aynı alandaydı.
  const name = cleanDoorName(door.name ?? id).trim();
  return { name, id, targetWorld: cleanTargetWorld(door.targetWorld), targetId: cleanDoorId(door.targetId) };
}

export const isLinkDoor = (item) => item.isDoor && item.id !== ITEM_ID.WHITE_DOOR;

export const isLinked = (door) => Boolean(door && (door.targetWorld || door.targetId));

/** ID’si verilen kapının kare indeksi, yoksa -1. except: aranmayacak kare. */
export function findDoor(doors, id, except = -1) {
  if (id) for (const [idx, door] of doors) if (idx !== except && door.id === id) return idx;
  return -1;
}

/** Yeni kapıya önerilen, dünyada kullanılmayan ID. */
export function freeDoorId(doors) {
  let n = 1;
  while (findDoor(doors, `KAPI${n}`) >= 0) n++;
  return `KAPI${n}`;
}

/** Hedef sonradan kurulabilir. Yalnız çakışma ve kendine dönüş engellenir. */
export function doorError(doors, idx, door, here) {
  if (door.id && findDoor(doors, door.id, idx) >= 0) return 'Bu kapı ID’si başka bir kapıda kullanılıyor.';
  if ((!door.targetWorld || door.targetWorld === here) && door.targetId && door.targetId === door.id) {
    return 'Kapı kendisine bağlanamaz.';
  }
  return '';
}

/** Kapının gittiği yerin yazısı. here: kapının bulunduğu dünya. */
export function doorTargetText(door, here) {
  if (!isLinked(door)) return '';
  const world = door.targetWorld && door.targetWorld !== here ? door.targetWorld : '';
  if (!door.targetId) return world || `${here} girişi`;
  return world ? `${world} • ${door.targetId}` : door.targetId;
}
