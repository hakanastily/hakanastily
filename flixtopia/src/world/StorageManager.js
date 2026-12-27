import { World } from './World.js';

const PREFIX = 'growsandbox_v2_';
const KEY_LEGACY_PLAYER = `${PREFIX}player`;
const KEY_USER_PLAYER_PREFIX = 'flixtopia_player_';
const KEY_LEGACY_MIGRATED = 'flixtopia_legacy_migrated';
const KEY_WORLDS_INDEX = `${PREFIX}worlds_index`;
const KEY_WORLD_PREFIX = `${PREFIX}world_`;

export class StorageManager {
  static loadPlayerState(username = null) {
    try {
      if (username) {
        const key = KEY_USER_PLAYER_PREFIX + username.trim().toLowerCase();
        const raw = localStorage.getItem(key);
        if (raw) return JSON.parse(raw);

        // Kullanıcının ilk hesabıysa eski tekil kaydı 1 kez bu hesaba aktar (eski ilerleme kaybolmaz!)
        if (!localStorage.getItem(KEY_LEGACY_MIGRATED)) {
          const legacyRaw = localStorage.getItem(KEY_LEGACY_PLAYER);
          if (legacyRaw) {
            localStorage.setItem(KEY_LEGACY_MIGRATED, username.trim().toLowerCase());
            return JSON.parse(legacyRaw);
          }
        }
        return null;
      }
      const raw = localStorage.getItem(KEY_LEGACY_PLAYER);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  static savePlayerState(state, username = null) {
    try {
      const payload = JSON.stringify({ ...state, savedAt: Date.now() });
      if (username) {
        localStorage.setItem(KEY_USER_PLAYER_PREFIX + username.trim().toLowerCase(), payload);
      } else {
        localStorage.setItem(KEY_LEGACY_PLAYER, payload);
      }
    } catch (err) {
      console.warn('Oyuncu verisi kaydedilemedi:', err);
    }
  }

  static getVisitedWorlds() {
    try {
      const raw = localStorage.getItem(KEY_WORLDS_INDEX);
      if (!raw) return [];
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  static _updateWorldIndex(world) {
    const list = this.getVisitedWorlds();
    const ownerLock = world.getWorldOwnerLock();
    const meta = {
      name: world.name,
      weather: world.weather,
      owner: ownerLock ? ownerLock.owner : null,
      lockItemId: ownerLock ? ownerLock.itemId : null,
      lastVisited: Date.now(),
    };
    const filtered = list.filter((w) => w.name !== world.name);
    filtered.unshift(meta);
    try {
      localStorage.setItem(KEY_WORLDS_INDEX, JSON.stringify(filtered.slice(0, 30)));
    } catch {
      // ignore quota error
    }
  }

  static saveWorld(world) {
    if (!world) return;
    try {
      const serialized = world.serialize();
      localStorage.setItem(KEY_WORLD_PREFIX + world.name, JSON.stringify(serialized));
      this._updateWorldIndex(world);
    } catch (err) {
      console.warn('Dünya kaydedilemedi:', err);
    }
  }

  static loadWorld(worldName) {
    const clean = worldName.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '') || 'START';
    try {
      const raw = localStorage.getItem(KEY_WORLD_PREFIX + clean);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return World.deserialize(data);
    } catch {
      return null;
    }
  }

  static hasSavedWorld(worldName) {
    const clean = worldName.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '') || 'START';
    return Boolean(localStorage.getItem(KEY_WORLD_PREFIX + clean));
  }
}
