/**
 * NameLook.js — moderatörlere özel isim rengi, efekti ve unvanı.
 * Sunucu yalnız bu listedeki değerleri ve yalnız moderatörden kabul eder. Çizim: graphics/NameTag.js
 */
import { cleanName, mayBuild } from './Locks.js';

export const NAME_COLORS = {
  red: ['Kırmızı', ['#ff6b5e']],
  orange: ['Turuncu', ['#ff9d3c']],
  yellow: ['Sarı', ['#ffe14d']],
  green: ['Yeşil', ['#7be05a']],
  turquoise: ['Turkuaz', ['#3fe0d0']],
  blue: ['Mavi', ['#6cb4ff']],
  purple: ['Mor', ['#c084fc']],
  pink: ['Pembe', ['#ff8fcf']],
  white: ['Beyaz', ['#ffffff']],
  gold: ['Altın', ['#ffe680', '#ffb400', '#fff6c8', '#e08a00']],
  fire: ['Ateş', ['#ffe14d', '#ff9d1e', '#ff4326', '#ff9d1e']],
  ice: ['Buz', ['#ffffff', '#9fe8ff', '#4fb4ff', '#9fe8ff']],
  galaxy: ['Galaksi', ['#c084fc', '#6c8dff', '#ff8fcf', '#8a5cff']],
  rainbow: ['Gökkuşağı', ['#ff5d5d', '#ffa53c', '#ffe94d', '#66e06a', '#4fb4ff', '#b77bff']],
};
/** Efektler birlikte kullanılabilir. */
export const NAME_EFFECTS = {
  pulse: 'Büyü küçül', glow: 'Parlama', shine: 'Işık geçişi', wave: 'Dalga', shake: 'Titreme',
  sparkle: 'Yıldız', flame: 'Alev', lightning: 'Şimşek', hearts: 'Kalp', snow: 'Kar',
};
/** [menüdeki ad, isimden önce, isimden sonra] */
export const NAME_TITLES = {
  dr: ['Dr.', 'Dr. ', ''],
  legend: ['of Legend', '', ' of Legend'],
  drlegend: ['Dr. + Legend', 'Dr. ', ' of Legend'],
  mod: ['[MOD]', '[MOD] ', ''],
};

/**
 * Seçilmiş rengi olmayan ismin rengi: herkes beyaz, dünyanın sahibi mavi, dünya kilidinde izni olan açık mavi.
 * lock: dünya kilidi (Locks.js worldLockOf) ya da null.
 */
export function worldNameColor(lock, displayName) {
  const name = cleanName(displayName);
  if (!lock || !name) return '#ffffff';
  if (lock.owner === name) return '#4d9bff';
  return mayBuild({ ...lock, isPublic: false }, name) ? '#a9dcff' : '#ffffff';
}

export function cleanLook(raw) {
  const pick = (list, v) => (typeof v === 'string' && Object.hasOwn(list, v) ? v : '');
  return {
    color: pick(NAME_COLORS, raw?.color),
    effects: Object.keys(NAME_EFFECTS).filter((k) => (Array.isArray(raw?.effects) ? raw.effects.includes(k) : raw?.effect === k)), // effect: eski kayıt
    title: pick(NAME_TITLES, raw?.title),
  };
}

export function titledName(name, look) {
  const title = look?.title && NAME_TITLES[look.title];
  return title ? title[1] + name + title[2] : name;
}

/** Sohbet ve arayüzdeki isim için satır içi stil; renk seçilmemişse boş. */
export function nameCss(look) {
  const colors = look?.color && NAME_COLORS[look.color]?.[1];
  if (!colors) return '';
  return colors.length === 1
    ? `color:${colors[0]}`
    : `background:linear-gradient(90deg,${colors.join(',')});-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none`;
}
