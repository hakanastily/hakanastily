import { createOffscreen } from './PixelMatrix.js';

/** Eclipse Wings: yerde kapalı durur, yükselirken ve suda çırpar, düşerken tam açık kalır. */
// Görselde kanadın yalnız sağ yarısı var, sol yarı aynasıdır. Kareler: dururken 2, aşağı vuruş, açık.
const FRAME_W = 52;
const FRAME_H = 50;
// Ara kare yok: kullanıcı sert geçiş istedi
const IDLE_FRAMES = [0, 1];
const OPEN_FRAMES = [3];
const FLIGHT_FRAMES = [2, 3];
const IDLE_FPS = 2;
const FLIGHT_FPS = 7;
const SPREAD = 1; // kapalı kanadın dirseği kafaya değer, arada boşluk kalmaz
const TOP = -39;

// Oyun açılırken yüklenir; Node testlerinde Image yoktur
let sheet = null;
function loadSheet() {
  if (sheet) return;
  sheet = new Image();
  sheet.src = new URL('./hero/eclipse_wings.png', import.meta.url).href;
}
const ready = () => sheet && sheet.complete && sheet.naturalWidth > 0;
const AIRBORNE = new Set(['jump', 'fall', 'fly', 'swim']);

export function drawEclipseWings(ctx, anim, nowSec, vy) {
  const open = anim.state === 'fall' || (anim.state === 'fly' && vy > 0);
  const flying = !open && AIRBORNE.has(anim.state);
  // Her zıplama aşağı vuruşla başlar
  if (flying && anim.wingFlapStart == null) anim.wingFlapStart = nowSec;
  if (!flying) anim.wingFlapStart = null;
  if (!ready()) return;
  const frames = flying ? FLIGHT_FRAMES : open ? OPEN_FRAMES : IDLE_FRAMES;
  const step = Math.floor(flying ? (nowSec - anim.wingFlapStart) * FLIGHT_FPS : nowSec * IDLE_FPS);
  const sx = frames[step % frames.length] * FRAME_W;
  ctx.imageSmoothingEnabled = false;
  for (const side of [1, -1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.drawImage(sheet, sx, 0, FRAME_W, FRAME_H, SPREAD, TOP, FRAME_W, FRAME_H);
    ctx.restore();
  }
}

/** Simge: kapalı kanat çifti, kendi pikselinde; sığsın diye iç kenarlar kırpılır. Görsel inince aynı tuvale çizilir. */
export function eclipseIcon() {
  loadSheet();
  const icon = createOffscreen(32, 32);
  const paint = () => {
    const ctx = icon.getContext('2d');
    ctx.drawImage(sheet, 5, 10, 16, 31, 16, 0, 16, 31);
    ctx.scale(-1, 1);
    ctx.drawImage(sheet, 5, 10, 16, 31, -16, 0, 16, 31);
  };
  if (ready()) paint();
  else sheet.addEventListener('load', paint, { once: true });
  return icon;
}
