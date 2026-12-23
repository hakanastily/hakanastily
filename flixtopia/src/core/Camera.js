import { TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT } from './Constants.js';

export const MIN_ZOOM = 0.55;
export const MAX_ZOOM = 2.6;
export const DEFAULT_ZOOM = 1.0;

export class Camera {
  constructor() {
    this.x = (WORLD_WIDTH * TILE_SIZE) / 2;
    this.y = 22 * TILE_SIZE;
    this.zoom = 1.35;
    this.targetZoom = 1.35;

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
    this._clamp(viewW, viewH);
    this._updateRenderSnap();
  }

  adjustZoom(wheelDeltaY) {
    const step = 1.13;
    if (wheelDeltaY < 0) {
      this.targetZoom = Math.min(MAX_ZOOM, this.targetZoom * step);
    } else if (wheelDeltaY > 0) {
      this.targetZoom = Math.max(MIN_ZOOM, this.targetZoom / step);
    }
    this.zoomIndicatorTimer = 1.5;
  }

  setTargetZoom(val) {
    this.targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, val));
    this.zoomIndicatorTimer = 1.5;
  }

  resetZoom() {
    this.targetZoom = DEFAULT_ZOOM;
    this.zoomIndicatorTimer = 1.5;
  }

  shake(intensity, duration = 0.12) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
  }

  /**
   * dt-bağımsız üstel yumuşatma (1 - Math.exp(-speed * dt)) ile kamera takibi,
   * hafif look-ahead ön-görüş ve ipeksi scroll zoom.
   */
  update(targetX, targetY, dt, viewW, viewH, lookInfo = null) {
    // 1. İpeksi Zoom Geçişi (dt-bağımsız üstel yumuşatma)
    const zoomAlpha = 1 - Math.exp(-13 * dt);
    if (Math.abs(this.targetZoom - this.zoom) > 0.0004) {
      this.zoom += (this.targetZoom - this.zoom) * zoomAlpha;
    } else {
      this.zoom = this.targetZoom;
    }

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
   * Merkezi Pixel-Perfect Koordinat Dönüşümü (0.55x – 2.6x arası sıfır tıklama kayması).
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
