import { TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT } from './Constants.js';

export const MIN_ZOOM = 0.55;
export const MAX_ZOOM = 6;
export const DEFAULT_ZOOM = 2.0;
const PLAYER_VIEW_LIMIT = 1 / 3; // oyuncu ekranda dünyanın en çok üçte birini (en ve boy) görür

export class Camera {
  constructor() {
    this.x = (WORLD_WIDTH * TILE_SIZE) / 2;
    this.y = 22 * TILE_SIZE;
    this.dpr = 1; // main.js ekran değişince yazar
    this.smoothZoom = DEFAULT_ZOOM; // yumuşak geçişin ham değeri
    this.zoom = DEFAULT_ZOOM; // çizilen değer: karo tam cihaz pikseline oturur
    this.targetZoom = DEFAULT_ZOOM;
    this.minZoom = 1;
    this.fullView = false; // yalnız admin/mod: dünyanın tamamına kadar uzaklaşır

    // Yumuşak ön-görüş (look-ahead) ofsetleri
    this.lookAheadX = 0;
    this.lookAheadY = 0;

    // Render ile birebir aynı pixel-snap edilmiş kamera koordinatı (sıfır tile dikiş titremesi)
    this.renderX = this.x;
    this.renderY = this.y;

    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;

    this.zoomIndicatorTimer = 0;
  }

  snapTo(targetX, targetY, viewW, viewH) {
    this.lookAheadX = 0;
    this.lookAheadY = 0;
    this.x = targetX;
    this.y = targetY;
    this._limitZoom(viewW, viewH);
    this._clamp(viewW, viewH);
    this._updateRenderSnap();
  }

  adjustZoom(wheelDeltaY) {
    const step = 1.13;
    if (wheelDeltaY < 0) {
      this.targetZoom = Math.min(MAX_ZOOM, this.targetZoom * step);
    } else if (wheelDeltaY > 0) {
      this.targetZoom = Math.max(this.minZoom, this.targetZoom / step);
    }
    this.zoomIndicatorTimer = 1.5;
  }

  setTargetZoom(val) {
    this.targetZoom = Math.max(this.minZoom, Math.min(MAX_ZOOM, val));
    this.zoomIndicatorTimer = 1.5;
  }

  /** Ekran boyutuna göre en uzak zoom'u hesaplar; aşan zoom'u anında geri çeker. */
  _limitZoom(viewW, viewH) {
    const w = viewW / (WORLD_WIDTH * TILE_SIZE);
    const h = viewH / (WORLD_HEIGHT * TILE_SIZE);
    this.minZoom = this.fullView
      ? Math.min(MIN_ZOOM, w, h)
      : Math.min(MAX_ZOOM, Math.max(1, w / PLAYER_VIEW_LIMIT, h / PLAYER_VIEW_LIMIT));
    this.targetZoom = Math.max(this.minZoom, this.targetZoom);
    this.smoothZoom = Math.max(this.minZoom, this.smoothZoom);
    this._snapZoom();
  }

  /** Sınır, tıklama ve çizim aynı ölçeği kullanır; yoksa dünyanın kenarında boşluk açılır. */
  _snapZoom() {
    const px = TILE_SIZE * this.dpr;
    this.zoom = Math.max(Math.round(this.smoothZoom * px), Math.ceil(this.minZoom * px - 1e-6)) / px;
  }

  resetZoom() {
    this.targetZoom = DEFAULT_ZOOM;
    this.zoomIndicatorTimer = 1.5;
  }

  shake(intensity, duration = 0.12) {
    return; // ekran sarsıntısı kapalı
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
  }

  /**
   * dt-bağımsız üstel yumuşatma (1 - Math.exp(-speed * dt)) ile kamera takibi,
   * hafif look-ahead ön-görüş ve ipeksi scroll zoom.
   */
  update(targetX, targetY, dt, viewW, viewH, lookInfo = null) {
    this._limitZoom(viewW, viewH);

    // 1. İpeksi Zoom Geçişi (dt-bağımsız üstel yumuşatma)
    const zoomAlpha = 1 - Math.exp(-13 * dt);
    if (Math.abs(this.targetZoom - this.smoothZoom) > 0.0004) {
      this.smoothZoom += (this.targetZoom - this.smoothZoom) * zoomAlpha;
    } else {
      this.smoothZoom = this.targetZoom;
    }
    this._snapZoom();

    if (this.zoomIndicatorTimer > 0) {
      this.zoomIndicatorTimer = Math.max(0, this.zoomIndicatorTimer - dt);
    }

    // 2. Hafif Ön-Görüş (Look-Ahead): karakterin baktığı/gittiği yöne yumuşak kayma
    let desiredLookX = 0;
    let desiredLookY = 0;
    if (lookInfo) {
      const facing = lookInfo.facing >= 0 ? 1 : -1;
      const vx = lookInfo.vx || 0;
      const vy = lookInfo.vy || 0;
      desiredLookX = Math.max(-44, Math.min(44, facing * 20 + vx * 0.09));
      desiredLookY = Math.max(-22, Math.min(28, vy * 0.045));
    }
    const lookAlpha = 1 - Math.exp(-4.5 * dt);
    this.lookAheadX += (desiredLookX - this.lookAheadX) * lookAlpha;
    this.lookAheadY += (desiredLookY - this.lookAheadY) * lookAlpha;

    // 3. Yumuşak Gecikmeli Takip (Smooth Follow)
    const followAlpha = 1 - Math.exp(-10.5 * dt);
    this.x += (targetX + this.lookAheadX - this.x) * followAlpha;
    this.y += (targetY + this.lookAheadY - this.y) * followAlpha;

    // 4. Dünya Sınır Kilitleme (Zoom dışarı çekilince boşluk göstermez, küçükse ortalar)
    this._clamp(viewW, viewH);

    // 5. Ekran Sarsıntısı
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeDuration > 0 ? this.shakeTime / this.shakeDuration : 0;
      const mag = this.shakeIntensity * decay;
      this.shakeOffsetX = (Math.random() * 2 - 1) * mag;
      this.shakeOffsetY = (Math.random() * 2 - 1) * mag;
      if (this.shakeTime <= 0) {
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.shakeOffsetX = 0;
        this.shakeOffsetY = 0;
      }
    }

    this._updateRenderSnap();
  }

  _updateRenderSnap() {
    this.renderX = Math.round((this.x + this.shakeOffsetX) * this.zoom) / this.zoom;
    this.renderY = Math.round((this.y + this.shakeOffsetY) * this.zoom) / this.zoom;
  }

  _clamp(viewW, viewH) {
    const worldPxW = WORLD_WIDTH * TILE_SIZE;
    const worldPxH = WORLD_HEIGHT * TILE_SIZE;
    const halfViewW = viewW / (2 * this.zoom);
    const halfViewH = viewH / (2 * this.zoom);

    if (worldPxW <= halfViewW * 2) {
      this.x = worldPxW / 2;
    } else {
      this.x = Math.max(halfViewW, Math.min(worldPxW - halfViewW, this.x));
    }

    if (worldPxH <= halfViewH * 2) {
      this.y = worldPxH / 2;
    } else {
      this.y = Math.max(halfViewH, Math.min(worldPxH - halfViewH, this.y));
    }
  }

  /**
   * Merkezi Pixel-Perfect Koordinat Dönüşümü (bütün zoom düzeylerinde sıfır tıklama kayması).
   */
  screenToWorld(screenX, screenY, viewW, viewH) {
    const cx = Math.round(viewW / 2);
    const cy = Math.round(viewH / 2);
    const wx = (screenX - cx) / this.zoom + this.renderX;
    const wy = (screenY - cy) / this.zoom + this.renderY;
    return { x: wx, y: wy };
  }

  worldToScreen(worldX, worldY, viewW, viewH) {
    const cx = Math.round(viewW / 2);
    const cy = Math.round(viewH / 2);
    const sx = (worldX - this.renderX) * this.zoom + cx;
    const sy = (worldY - this.renderY) * this.zoom + cy;
    return { x: sx, y: sy };
  }
}
