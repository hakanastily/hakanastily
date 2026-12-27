import { WEATHER, TILE_SIZE } from '../core/Constants.js';
import { createOffscreen, PixelCanvas } from './PixelMatrix.js';

const WEATHER_THEMES = {
  [WEATHER.SUNNY]:           { sky: ['#3f8fd0', '#86c8ea', '#f3e3bd'], m1: '#8fb6cf', m2: '#5f9a94', m3: '#3f7a5c', cMain: 'rgba(255,255,255,0.95)', cSh: 'rgba(195,232,255,0.85)', orb: 'sun' },
  [WEATHER.NIGHT]:           { sky: ['#050816', '#111b3d', '#203266'], m1: '#17234d', m2: '#101a3a', m3: '#0a1129', cMain: 'rgba(148,163,184,0.32)', cSh: 'rgba(71,85,105,0.28)', orb: 'moon', stars: '#fffce0' },
  [WEATHER.RAINY]:           { sky: ['#1c354c', '#355670', '#5e7f99'], m1: '#385166', m2: '#2a4052', m3: '#1e2f3d', cMain: 'rgba(148,163,184,0.88)', cSh: 'rgba(71,85,105,0.92)', fx: 'rain' },
  [WEATHER.SPOOKY]:          { sky: ['#120420', '#2b1245', '#193b33'], m1: '#2e1065', m2: '#1f0842', m3: '#14042b', cMain: 'rgba(192,132,252,0.38)', cSh: 'rgba(74,222,128,0.22)', orb: 'spooky', stars: '#f0abfc', fx: 'bats' },
  [WEATHER.SNOWY]:           { sky: ['#334155', '#64748b', '#cbd5e1'], m1: '#94a3b8', m2: '#64748b', m3: '#475569', cMain: 'rgba(241,245,249,0.92)', cSh: 'rgba(203,213,225,0.85)', fx: 'snow' },
  [WEATHER.SUNSET]:          { sky: ['#3b0764', '#be185d', '#fb923c'], m1: '#7c2d12', m2: '#5c1d0e', m3: '#3b1109', cMain: 'rgba(254,215,170,0.82)', cSh: 'rgba(249,115,22,0.68)', orb: 'sunset' },
  [WEATHER.GALAXY]:          { sky: ['#04020d', '#170a36', '#2e1065'], m1: '#1a0a38', m2: '#110626', m3: '#090317', cMain: 'rgba(168,85,247,0.24)', cSh: 'rgba(56,189,248,0.18)', orb: 'nebula', stars: 'multi', fx: 'shooting' },
  [WEATHER.WARP]:            { sky: ['#01040c', '#04122b', '#082f49'], m1: '#08203a', m2: '#051529', m3: '#030d1a', cMain: null, fx: 'warp', stars: '#bae6fd' },
  [WEATHER.MIDNIGHT_PURPLE]: { sky: ['#07030f', '#190830', '#3b0764'], m1: '#230b42', m2: '#16062b', m3: '#0c0319', cMain: 'rgba(168,85,247,0.28)', cSh: 'rgba(76,29,149,0.32)', orb: 'purple_moon', stars: '#d8b4fe', fx: 'purple_sparks' },
  [WEATHER.AUTUMN]:          { sky: ['#7c2d12', '#d97706', '#fde68a'], m1: '#b45309', m2: '#92400e', m3: '#78350f', cMain: 'rgba(254,243,199,0.88)', cSh: 'rgba(251,191,36,0.72)', orb: 'sun', fx: 'leaves' },
  [WEATHER.HARVEST_MOON]:    { sky: ['#140a24', '#2e1647', '#582f5e'], m1: '#2a1640', m2: '#1c0e2b', m3: '#12081c', cMain: 'rgba(253,224,71,0.20)', cSh: 'rgba(88,28,135,0.30)', orb: 'harvest_moon', stars: '#fef08a', fx: 'lanterns' },
  [WEATHER.VALENTINE]:       { sky: ['#831843', '#db2777', '#fbcfe8'], m1: '#be185d', m2: '#9d174d', m3: '#831843', cMain: 'rgba(255,241,242,0.92)', cSh: 'rgba(251,182,206,0.82)', orb: 'sun', fx: 'hearts' },
  [WEATHER.ST_PATRICK]:      { sky: ['#065f46', '#10b981', '#a7f3d0'], m1: '#047857', m2: '#065f46', m3: '#064e3b', cMain: 'rgba(236,253,245,0.92)', cSh: 'rgba(167,243,208,0.82)', orb: 'rainbow', fx: 'gold_sparkle' },
  [WEATHER.BEACH]:           { sky: ['#0284c7', '#38bdf8', '#bae6fd'], m1: '#0ea5e9', m2: '#0284c7', m3: '#0369a1', cMain: 'rgba(255,255,255,0.96)', cSh: 'rgba(224,242,254,0.88)', orb: 'sun', palms: true },
  [WEATHER.CITY]:            { sky: ['#090b1a', '#1e1b4b', '#3b0764'], m1: '#1e293b', m2: '#0f172a', m3: '#020617', cMain: 'rgba(168,85,247,0.24)', cSh: 'rgba(34,211,238,0.22)', orb: 'moon', stars: '#e0e7ff', skyline: true, fx: 'rain' },
  [WEATHER.UNDERWATER]:      { sky: ['#082f49', '#0369a1', '#0e7490'], m1: '#0c4a6e', m2: '#083344', m3: '#04202c', cMain: null, fx: 'bubbles' },
  [WEATHER.MATRIX]:          { sky: ['#010802', '#031407', '#052e16'], m1: '#041f0c', m2: '#021407', m3: '#010a04', cMain: null, fx: 'matrix' },
  [WEATHER.GHOST]:           { sky: ['#081a1f', '#134e4a', '#2dd4bf'], m1: '#115e59', m2: '#0f3d3a', m3: '#072422', cMain: 'rgba(153,246,228,0.34)', cSh: 'rgba(19,78,74,0.45)', orb: 'moon', fx: 'wisps' },
  [WEATHER.PARTY]:           { sky: ['#140324', '#3b0764', '#831843'], m1: '#2e1065', m2: '#1f0842', m3: '#14042b', cMain: null, fx: 'party' },
  [WEATHER.VOLCANIC]:        { sky: ['#1c0606', '#5c1010', '#b91c1c'], m1: '#450a0a', m2: '#2b0606', m3: '#180303', cMain: 'rgba(82,82,91,0.75)', cSh: 'rgba(39,39,42,0.85)', fx: 'embers' },
};

const HILL_H = 110; // tepe şeridinin yüksekliği
const HILL_PX = 3; // şeridin bir pikselinin ekrandaki boyu

/** İki #rrggbb rengin karışımı. */
function mixHex(a, b, t) {
  const at = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t).toString(16).padStart(2, '0')).join('');
}

export class ParallaxBg {
  constructor() {
    this.time = 0;
    this.clouds = [
      { x: 120, y: 65, w: 120, h: 32, speed: 12, layer: 0.12 },
      { x: 460, y: 108, w: 155, h: 38, speed: 8, layer: 0.1 },
      { x: 860, y: 54, w: 102, h: 28, speed: 15, layer: 0.14 },
      { x: 1250, y: 122, w: 138, h: 34, speed: 10, layer: 0.11 },
      { x: 1620, y: 76, w: 126, h: 30, speed: 13, layer: 0.13 },
    ];
    this.stars = Array.from({ length: 85 }, (_, i) => ({
      x: (i * 197) % 1920,
      y: (i * 73) % 480,
      size: i % 4 === 0 ? 3 : 2,
      phase: i * 0.7,
      colIdx: i % 4,
    }));
    this.particles = Array.from({ length: 110 }, (_, i) => ({
      x: (i * 89) % 1920,
      y: (i * 53) % 1080,
      speed: 90 + (i % 7) * 55,
      size: 3 + (i % 3) * 2,
      phase: i * 0.9,
      colIdx: i % 5,
    }));
  }

  update(dt) {
    this.time += dt;
  }

  render(ctx, camera, viewW, viewH, weather = WEATHER.SUNNY) {
    const th = WEATHER_THEMES[weather] || WEATHER_THEMES[WEATHER.SUNNY];

    // 1. Gökyüzü Gradyanı
    const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
    skyGrad.addColorStop(0, th.sky[0]);
    skyGrad.addColorStop(0.52, th.sky[1]);
    skyGrad.addColorStop(1, th.sky[2]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    // 2. Yıldızlar
    if (th.stars) {
      const multiCols = ['#ffffff', '#38bdf8', '#c084fc', '#fde047'];
      for (const s of this.stars) {
        const sx = ((s.x - camera.x * 0.02) % viewW + viewW) % viewW;
        const twinkle = 0.35 + 0.65 * Math.sin(this.time * 2.4 + s.phase);
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = th.stars === 'multi' ? multiCols[s.colIdx] : th.stars;
        ctx.fillRect(Math.round(sx), Math.round(s.y), s.size, s.size);
      }
      ctx.globalAlpha = 1;
    }

    // 3. Gök Cisimleri & Özel Gökyüzü Öğeleri
    const orbX = viewW * 0.80 - camera.x * 0.03;
    const orbY = Math.max(48, viewH * 0.17 - camera.y * 0.02);

    if (th.orb === 'sun') {
      const disc = this._sprite('sun', () => {
        const pc = new PixelCanvas(48, 48);
        pc.ellipse(23.5, 23.5, 23, 23, 'rgba(255, 244, 190, 0.16)');
        pc.ellipse(23.5, 23.5, 17, 17, 'rgba(255, 240, 170, 0.3)');
        pc.ellipse(23.5, 23.5, 11.5, 11.5, '#ffd35c');
        pc.ellipse(22.5, 22.5, 10, 10, '#ffe88f');
        pc.ellipse(20.5, 20.5, 6, 6, '#fff8d6');
        return pc.toCanvas(1);
      });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(disc, Math.round(orbX - 72), Math.round(orbY - 72), 144, 144);
    } else if (th.orb === 'sunset') {
      const sy = viewH * 0.48;
      ctx.fillStyle = 'rgba(251, 146, 60, 0.28)'; ctx.fillRect(Math.round(orbX - 64), Math.round(sy - 64), 128, 128);
      ctx.fillStyle = '#f97316'; ctx.fillRect(Math.round(orbX - 36), Math.round(sy - 36), 72, 72);
      ctx.fillStyle = '#fde047'; ctx.fillRect(Math.round(orbX - 24), Math.round(sy - 24), 48, 48);
    } else if (th.orb === 'moon' || th.orb === 'purple_moon') {
      ctx.fillStyle = th.orb === 'purple_moon' ? 'rgba(192,132,252,0.18)' : 'rgba(186,230,253,0.14)';
      ctx.fillRect(Math.round(orbX - 42), Math.round(orbY - 42), 84, 84);
      ctx.fillStyle = th.orb === 'purple_moon' ? '#e9d5ff' : '#e2e8f0';
      ctx.fillRect(Math.round(orbX - 20), Math.round(orbY - 20), 40, 40);
      ctx.fillStyle = th.orb === 'purple_moon' ? '#a855f7' : '#94a3b8';
      ctx.fillRect(Math.round(orbX - 9), Math.round(orbY - 7), 8, 8);
      ctx.fillRect(Math.round(orbX + 5), Math.round(orbY + 5), 6, 6);
    } else if (th.orb === 'spooky') {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.22)'; ctx.fillRect(Math.round(orbX - 48), Math.round(orbY - 48), 96, 96);
      ctx.fillStyle = '#fb923c'; ctx.fillRect(Math.round(orbX - 24), Math.round(orbY - 24), 48, 48);
      ctx.fillStyle = '#fed7aa'; ctx.fillRect(Math.round(orbX - 13), Math.round(orbY - 13), 16, 16);
    } else if (th.orb === 'harvest_moon') {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.20)'; ctx.fillRect(Math.round(orbX - 68), Math.round(orbY - 48), 136, 136);
      ctx.fillStyle = '#facc15'; ctx.fillRect(Math.round(orbX - 42), Math.round(orbY - 22), 84, 84);
      ctx.fillStyle = '#fef9c3'; ctx.fillRect(Math.round(orbX - 28), Math.round(orbY - 10), 56, 56);
    } else if (th.orb === 'nebula') {
      ctx.fillStyle = 'rgba(168, 85, 247, 0.16)'; ctx.fillRect(Math.round(viewW * 0.22), 60, 220, 120);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)'; ctx.fillRect(Math.round(viewW * 0.56), 110, 240, 110);
    } else if (th.orb === 'rainbow') {
      const cols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
      const rx = Math.round(viewW * 0.52);
      const ry = Math.round(viewH * 0.62);
      cols.forEach((c, idx) => {
        ctx.strokeStyle = c;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(rx, ry, 260 - idx * 8, Math.PI, 0);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }

    // 4. Bulutlar
    if (th.cMain) {
      const wrapW = Math.max(viewW + 400, 1920);
      for (const c of this.clouds) {
        let cx = (c.x + this.time * c.speed - camera.x * c.layer) % wrapW;
        if (cx < -c.w) cx += wrapW;
        const cy = c.y - camera.y * 0.04;
        this._drawPixelCloud(ctx, Math.round(cx), Math.round(cy), c.w, c.h, th.cMain, th.cSh);
      }
    }

    // 5. Paralaks Dağlar veya Neon Şehir Gökdelen Silueti
    if (th.skyline) {
      this._drawCitySkyline(ctx, camera, viewW, viewH);
    } else if (th.palms) {
      this._drawMountainLayer(ctx, camera, viewW, viewH, 0.12, th.m1, 200, 32, 0.004);
      this._drawMountainLayer(ctx, camera, viewW, viewH, 0.24, th.m2, 130, 18, 0.007);
      this._drawPalmSilhouettes(ctx, camera, viewW, viewH);
    } else {
      this._drawHills(ctx, camera, viewW, viewH, 0, 0.10, th.m1, weather);
      this._drawHills(ctx, camera, viewW, viewH, 1, 0.22, th.m2, weather);
      const bottom = this._drawHills(ctx, camera, viewW, viewH, 2, 0.38, th.m3, weather);
      this._drawNearHills(ctx, camera, viewW, viewH, bottom, th, weather);
    }

    // 6. Canlı Hava Parçacıkları
    if (th.fx) {
      this._renderWeatherFx(ctx, viewW, viewH, th.fx);
    }
  }

  _drawCitySkyline(ctx, camera, viewW, viewH) {
    const bw = 44;
    const off = Math.floor(camera.x * 0.22);
    const startIdx = Math.floor(off / bw) - 1;
    const count = Math.ceil(viewW / bw) + 3;
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const sx = idx * bw - off;
      const h = 130 + ((Math.abs(idx * 73 + 19) % 7) * 28);
      const topY = viewH - h;
      ctx.fillStyle = idx % 2 === 0 ? '#0f172a' : '#1e293b';
      ctx.fillRect(sx, topY, bw - 3, h);
      // Parlayan piksel pencereler
      for (let wy = topY + 12; wy < viewH - 20; wy += 16) {
        for (let wx = sx + 6; wx < sx + bw - 12; wx += 10) {
          const lit = ((idx * 13 + wy * 7 + wx) % 5) !== 0;
          if (lit) {
            ctx.fillStyle = ((idx + wy) % 3 === 0) ? '#22d3ee' : ((idx + wy) % 3 === 1) ? '#c084fc' : '#f472b6';
            ctx.fillRect(wx, wy, 5, 7);
          }
        }
      }
    }
  }


  _drawPalmSilhouettes(ctx, camera, viewW, viewH) {
    const spacing = 190;
    const off = Math.floor(camera.x * 0.28);
    const startIdx = Math.floor(off / spacing) - 1;
    const count = Math.ceil(viewW / spacing) + 3;
    const baseY = viewH - 96;
    ctx.fillStyle = '#075985';
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      const px = idx * spacing - off;
      const h = 58 + (Math.abs(idx * 37) % 26);
      const topY = baseY - h;
      for (let s = 0; s < h; s += 6) {
        const lean = Math.round(Math.sin(s * 0.04) * 5);
        ctx.fillRect(px + lean, baseY - s, 5, 7);
      }
      const cx = px + 4;
      ctx.fillRect(cx - 20, topY + 2, 18, 4);
      ctx.fillRect(cx + 4, topY + 2, 18, 4);
      ctx.fillRect(cx - 14, topY - 4, 14, 4);
      ctx.fillRect(cx + 2, topY - 4, 14, 4);
      ctx.fillRect(cx - 24, topY + 6, 8, 4);
      ctx.fillRect(cx + 18, topY + 6, 8, 4);
    }
  }

  _renderWeatherFx(ctx, viewW, viewH, fx) {
    const t = this.time;

    if (fx === 'rain') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.52)';
      for (const p of this.particles) {
        const rx = ((p.x - t * 115) % viewW + viewW) % viewW;
        const ry = ((p.y + t * (420 + p.speed)) % viewH + viewH) % viewH;
        ctx.fillRect(Math.round(rx), Math.round(ry), 2, 12);
      }
    } else if (fx === 'snow') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (const p of this.particles) {
        const rx = ((p.x + Math.sin(t * 1.6 + p.phase) * 26) % viewW + viewW) % viewW;
        const ry = ((p.y + t * (45 + p.speed * 0.25)) % viewH + viewH) % viewH;
        ctx.fillRect(Math.round(rx), Math.round(ry), p.size - 1, p.size - 1);
      }
    } else if (fx === 'leaves') {
      const cols = ['#f97316', '#ef4444', '#facc15', '#d97706', '#ea580c'];
      for (let i = 0; i < 65; i++) {
        const p = this.particles[i];
        const rx = ((p.x + t * 38 + Math.sin(t * 2.2 + p.phase) * 28) % viewW + viewW) % viewW;
        const ry = ((p.y + t * (42 + p.speed * 0.2)) % viewH + viewH) % viewH;
        ctx.fillStyle = cols[p.colIdx];
        ctx.fillRect(Math.round(rx), Math.round(ry), 5, 3);
      }
    } else if (fx === 'hearts') {
      for (let i = 0; i < 45; i++) {
        const p = this.particles[i];
        const rx = ((p.x + Math.sin(t * 1.8 + p.phase) * 22) % viewW + viewW) % viewW;
        const ry = ((p.y - t * (35 + p.speed * 0.18)) % viewH + viewH) % viewH;
        ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#fda4af';
        const x = Math.round(rx), y = Math.round(ry);
        ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 4, y, 2, 2);
        ctx.fillRect(x + 1, y + 2, 4, 2); ctx.fillRect(x + 2, y + 4, 2, 2);
      }
    } else if (fx === 'matrix') {
      for (const p of this.particles) {
        const rx = Math.floor((p.x % viewW) / 14) * 14;
        const ry = ((p.y + t * (160 + p.speed * 0.7)) % viewH + viewH) % viewH;
        ctx.fillStyle = 'rgba(34, 197, 94, 0.28)';
        ctx.fillRect(rx, Math.round(ry - 18), 4, 18);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(rx, Math.round(ry), 4, 5);
      }
    } else if (fx === 'warp') {
      for (const p of this.particles) {
        const rx = ((p.x - t * (650 + p.speed * 2)) % viewW + viewW) % viewW;
        const ry = p.y % viewH;
        ctx.fillStyle = p.colIdx % 2 === 0 ? 'rgba(34, 211, 238, 0.75)' : 'rgba(224, 242, 254, 0.85)';
        ctx.fillRect(Math.round(rx), Math.round(ry), 26 + p.size * 4, 2);
      }
    } else if (fx === 'bubbles') {
      ctx.save();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.08)';
      for (let r = 0; r < 5; r++) {
        const bx = ((r * 280 + Math.sin(t * 0.6 + r) * 40) % (viewW + 100)) - 50;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 54, 0);
        ctx.lineTo(bx + 150, viewH);
        ctx.lineTo(bx + 70, viewH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      for (let i = 0; i < 65; i++) {
        const p = this.particles[i];
        const rx = ((p.x + Math.sin(t * 2 + p.phase) * 14) % viewW + viewW) % viewW;
        const ry = ((p.y - t * (40 + p.speed * 0.25)) % viewH + viewH) % viewH;
        ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.fillRect(Math.round(rx), Math.round(ry), p.size, p.size);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(rx + 1), Math.round(ry + 1), 1, 1);
      }
    } else if (fx === 'embers') {
      const cols = ['#ef4444', '#f97316', '#fde047', '#fb923c', '#ffffff'];
      for (let i = 0; i < 75; i++) {
        const p = this.particles[i];
        const rx = ((p.x + Math.sin(t * 3 + p.phase) * 20) % viewW + viewW) % viewW;
        const ry = ((p.y - t * (55 + p.speed * 0.3)) % viewH + viewH) % viewH;
        ctx.fillStyle = cols[p.colIdx];
        ctx.fillRect(Math.round(rx), Math.round(ry), 3, 3);
      }
    } else if (fx === 'party') {
      // Hareketli neon lazer huzmeleri + renkli konfeti
      const cols = ['#f43f5e', '#22d3ee', '#facc15', '#a855f7', '#4ade80'];
      ctx.save();
      ctx.globalAlpha = 0.16;
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = cols[i];
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(viewW * (0.15 + i * 0.23), 0);
        ctx.lineTo(viewW * 0.5 + Math.sin(t * 1.4 + i * 1.7) * viewW * 0.45, viewH);
        ctx.stroke();
      }
      ctx.restore();
      for (let i = 0; i < 70; i++) {
        const p = this.particles[i];
        const rx = ((p.x + Math.sin(t * 2 + p.phase) * 18) % viewW + viewW) % viewW;
        const ry = ((p.y + t * (65 + p.speed * 0.3)) % viewH + viewH) % viewH;
        ctx.fillStyle = cols[p.colIdx];
        ctx.fillRect(Math.round(rx), Math.round(ry), 4, 4);
      }
    } else if (fx === 'wisps' || fx === 'lanterns' || fx === 'gold_sparkle') {
      const col = fx === 'wisps' ? 'rgba(94,234,212,0.55)' : fx === 'lanterns' ? '#fb923c' : '#fde047';
      for (let i = 0; i < 40; i++) {
        const p = this.particles[i];
        const rx = ((p.x + Math.sin(t * 1.4 + p.phase) * 28) % viewW + viewW) % viewW;
        const ry = ((p.y - t * (24 + p.speed * 0.12)) % viewH + viewH) % viewH;
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(rx), Math.round(ry), 5, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(rx + 1), Math.round(ry + 1), 2, 2);
      }
    } else if (fx === 'bats') {
      ctx.fillStyle = '#090212';
      for (let i = 0; i < 14; i++) {
        const p = this.particles[i * 5];
        const rx = ((p.x + t * (62 + (i % 4) * 18)) % (viewW + 60)) - 30;
        const ry = 70 + ((i * 53) % Math.max(140, Math.floor(viewH * 0.45))) + Math.sin(t * 5 + i) * 14;
        const flap = Math.sin(t * 14 + i * 2) > 0 ? -3 : 2;
        const x = Math.round(rx), y = Math.round(ry);
        ctx.fillRect(x, y, 4, 3);
        ctx.fillRect(x - 5, y + flap, 5, 2);
        ctx.fillRect(x + 4, y + flap, 5, 2);
      }
    } else if (fx === 'purple_sparks') {
      for (let i = 0; i < 55; i++) {
        const p = this.particles[i];
        const rx = ((p.x + Math.sin(t * 1.5 + p.phase) * 20) % viewW + viewW) % viewW;
        const ry = ((p.y - t * (26 + p.speed * 0.14)) % viewH + viewH) % viewH;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(192, 132, 252, 0.72)' : 'rgba(232, 121, 249, 0.58)';
        ctx.fillRect(Math.round(rx), Math.round(ry), 3, 3);
      }
    } else if (fx === 'shooting') {
      const cycle = (t * 0.6) % 4;
      if (cycle < 1) {
        const sx = viewW * 0.85 - cycle * 420;
        const sy = 50 + cycle * 150;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 48, sy - 16);
        ctx.stroke();
      }
    }
  }

  _sprite(key, build) {
    if (!this._cache) this._cache = new Map();
    if (!this._cache.has(key)) this._cache.set(key, build());
    return this._cache.get(key);
  }

  _drawPixelCloud(ctx, x, y, w, h, main, shadow) {
    const img = this._sprite(`cloud_${w}_${main}_${shadow}`, () => {
      const cw = Math.round(w / 2.2);
      const ch = Math.round(h / 1.3);
      const pc = new PixelCanvas(cw, ch);
      const base = ch * 0.68;
      const puffs = [[0.16, 0.2], [0.36, 0.36], [0.58, 0.44], [0.78, 0.28], [0.9, 0.14]];
      for (const [px, r] of puffs) pc.ellipse(cw * px, base - r * ch * 0.35, r * ch * 1.15, r * ch * 1.05, main);
      pc.rect(2, Math.round(base), cw - 4, 2, main);
      for (let cy = 0; cy < ch; cy++) {
        for (let cx = 0; cx < cw; cx++) {
          if (pc.get(cx, cy) === null) continue;
          if (cy > base + 1) pc.set(cx, cy, null);
          else if (cy > base - 2) pc.set(cx, cy, shadow);
        }
      }
      return pc.toCanvas(1);
    });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, x, y, img.width * 3, img.height * 3);
  }

  /**
   * Ufuk çizgisi yüzeye bağlıdır; tepeler zeminin arkasından görünür. Yerin altına inildikçe
   * kayma yavaşlayıp durur, manzara ekranda kalır. Döner: ufkun ekrandaki yüksekliği.
   */
  _drawHills(ctx, camera, viewW, viewH, layer, parallax, color, key) {
    const zoom = camera.zoom || 1;
    let shift = (24 * TILE_SIZE - camera.y) * zoom * (0.35 + parallax * 1.4);
    if (shift < 0) {
      const limit = viewH * (0.02 + parallax * 0.2);
      shift = -limit * (1 - Math.exp(shift / limit));
    }
    const horizon = viewH / 2 + shift;
    this._drawHillRow(ctx, camera, viewW, viewH, layer, parallax, color, key, horizon - HILL_H * HILL_PX + 36, 0);
    return horizon;
  }

  /** Bir tepe sırası. y: şeridin üstü; trim verilmezse y tepe çizgisinin üstüdür, şeridin boş üst kısmı atlanır. */
  _drawHillRow(ctx, camera, viewW, viewH, layer, parallax, color, key, y, trim = 18) {
    const PX = HILL_PX;
    const W = 512;
    const H = HILL_H;
    const strip = this._sprite(`hill_${layer}_${color}_${key}`, () => {
      const c = createOffscreen(W, H);
      const x = c.getContext('2d');
      const k = (Math.PI * 2) / W;
      const shade = (hex, f) => {
        const n = parseInt(hex.slice(1), 16);
        const m = (sft) => Math.max(0, Math.min(255, Math.round(((n >> sft) & 255) * f)));
        return `rgb(${m(16)},${m(8)},${m(0)})`;
      };
      const top = (i) => {
        if (layer === 0) {
          // Sivri dağ sırası
          const tri = (p, o) => Math.abs((((i + o) % p) / p) * 2 - 1);
          return Math.round(18 + tri(128, 20) * 38 + tri(64, 9) * 14 + Math.sin(i * k * 24) * 1.5);
        }
        if (layer === 1) return Math.round(52 + Math.sin(i * k * 3) * 13 + Math.sin(i * k * 7 + 1) * 6);
        return Math.round(76 + Math.sin(i * k * 4 + 2) * 9 + Math.sin(i * k * 9) * 4);
      };
      const lit = shade(color, 1.14);
      const dark = shade(color, 0.88);
      for (let i = 0; i < W; i++) {
        const t = top(i);
        x.fillStyle = color;
        x.fillRect(i, t, 1, H - t);
        if (layer > 0) {
          x.fillStyle = lit;
          x.fillRect(i, t, 1, 2);
          continue;
        }
        // Zirvenin güneş gören yüzü açık, arkası koyu; tepede testere ağızlı kar
        const sunny = (i + 20) % 128 >= 64;
        x.fillStyle = sunny ? lit : dark;
        x.fillRect(i, t, 1, 26 + ((i * 5) % 7));
        const snow = 40 - t + ((i * 7) % 5);
        if (snow > 1) {
          x.fillStyle = sunny ? '#f4f8fb' : '#c3d5e2';
          x.fillRect(i, t, 1, snow);
        }
      }
      if (layer > 0) {
        // Çam ve meşe siluetleri
        const step = layer === 1 ? 11 : 19;
        for (let i = 4; i < W - 8; i += step) {
          const h = (i * 7919) % 97;
          if (h < 26) continue;
          const px = i + (h % 5);
          const by = top(px) + 2;
          if (layer === 1) {
            const th = 8 + (h % 6);
            for (let r = 0; r < th; r++) {
              const half = Math.floor((r % 4) * 0.6 + r * 0.28);
              x.fillStyle = dark;
              x.fillRect(px - half, by - th + r, half * 2 + 1, 1);
            }
          } else {
            const r = 5 + (h % 4);
            x.fillStyle = shade(color, 0.7);
            x.fillRect(px - 1, by - r * 2, 2, r * 2);
            x.fillStyle = dark;
            for (let yy = -r; yy <= r; yy++) {
              const hw = Math.floor(Math.sqrt(r * r - yy * yy) * 1.25);
              x.fillRect(px - hw, by - r * 2 + yy, hw * 2, 1);
            }
            x.fillStyle = lit;
            x.fillRect(px - r + 1, by - r * 3 + 3, r, 2);
          }
        }
      }
      return c;
    });
    y = Math.round(y);
    const h = (H - trim) * PX;
    const span = W * PX;
    let x = -Math.round((((camera.x * parallax * (camera.zoom || 1)) % span) + span) % span);
    ctx.imageSmoothingEnabled = false;
    for (; x < viewW; x += span) ctx.drawImage(strip, 0, trim, W, H - trim, x, y, span, h);
    if (y + h < viewH) {
      ctx.fillStyle = color;
      ctx.fillRect(0, y + h, viewW, viewH - y - h);
    }
  }

  /** Ufkun altını ekranın dibine kadar yaklaşan tepe sıralarıyla doldurur; zemin olmayan yer boş kalmaz. */
  _drawNearHills(ctx, camera, viewW, viewH, horizon, th, key) {
    const ROW = 132; // sıralar arası, ekran pikseli
    for (let n = 1; n <= 10; n++) {
      const top = horizon - 96 + n * ROW;
      if (top > viewH) break;
      const layer = n % 2 ? 1 : 2;
      const color = mixHex(th.m3, n % 2 ? th.m2 : '#000000', n % 2 ? 0.45 : 0.2);
      this._drawHillRow(ctx, camera, viewW, viewH, layer, 0.38 + n * 0.05, color, key, top);
    }
  }

  _drawMountainLayer(ctx, camera, viewW, viewH, parallax, color, baseOffset, amp, freq) {
    const step = 16;
    const camOffsetX = camera.x * parallax;
    const baseY = viewH - baseOffset + (720 - camera.y) * parallax * 0.45;
    ctx.fillStyle = color;
    for (let sx = 0; sx < viewW + step; sx += step) {
      const sampleX = sx + camOffsetX;
      const h = Math.sin(sampleX * freq) * amp + Math.cos(sampleX * freq * 2.1 + 1.3) * (amp * 0.42);
      const topY = Math.round((baseY - h) / 4) * 4;
      ctx.fillRect(sx, topY, step, viewH - topY + 64);
    }
  }
}
