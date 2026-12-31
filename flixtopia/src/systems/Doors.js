import { ITEM_ID } from '../core/Constants.js';

/**
 * Bağlanabilen kapı kuralları. İstemci ve sunucu aynı kodu kullanır; tarayıcı nesnesi kullanma.
 * Kapı: { id, targetWorld, targetId }
 *  - id: kapının kendi adı, başka kapılar bu adla buraya bağlanır. Boş olabilir.
 *  - targetWorld: gidilecek dünya. Boşsa kapı bulunduğu dünyanın içinde bağlıdır.
 *  - targetId: gidilecek kapının adı. Boşsa o dünyanın girişine gidilir.
 */
export const DOOR_NAME_MAX = 16;
export const WORLD_NAME_MAX = 24;

const LATIN = { Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U' };

/** Kapı adı: büyük harf, rakam ve alt çizgi. Türkçe harfler karşılığına döner. */
export const cleanDoorName = (text) =>
  String(text ?? '').toUpperCase().replace(/[ÇĞİÖŞÜ]/g, (c) => LATIN[c]).replace(/[^A-Z0-9_]/g, '').slice(0, DOOR_NAME_MAX);

/** Dünya adı. Kurallar main.js enterWorld ve server.js cleanWorldName ile aynıdır, boş kalabilir. */
export const cleanTargetWorld = (text) => String(text ?? '').toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, WORLD_NAME_MAX);

export function cleanDoor(raw) {
  const door = raw && typeof raw === 'object' ? raw : {};
  return { id: cleanDoorName(door.id), targetWorld: cleanTargetWorld(door.targetWorld), targetId: cleanDoorName(door.targetId) };
}

export const isLinkDoor = (item) => item.isDoor && item.id !== ITEM_ID.WHITE_DOOR;

export const isLinked = (door) => Boolean(door && (door.targetWorld || door.targetId));

/** Adı verilen kapının kare indeksi, yoksa -1. except: aranmayacak kare. */
export function findDoor(doors, id, except = -1) {
  if (id) for (const [idx, door] of doors) if (idx !== except && door.id === id) return idx;
  return -1;
}

/** Yeni kapıya önerilen, dünyada kullanılmayan ad. */
export function freeDoorName(doors) {
  let n = 1;
  while (findDoor(doors, `KAPI${n}`) >= 0) n++;
  return `KAPI${n}`;
}

/** Kapının gittiği yerin yazısı. here: kapının bulunduğu dünya. */
export function doorTargetText(door, here) {
  if (!isLinked(door)) return '';
  const world = door.targetWorld && door.targetWorld !== here ? door.targetWorld : '';
  if (!door.targetId) return world || `${here} girişi`;
  return world ? `${world} • ${door.targetId}` : door.targetId;
}
