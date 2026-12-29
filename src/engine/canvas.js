/**
 * DPI-aware canvas scaler.
 * Keeps a fixed logical resolution (virtualWidth x virtualHeight) while
 * scaling cleanly to fill the viewport with aspect ratio preserved.
 */
export class CanvasScaler {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {number} virtualWidth
   * @param {number} virtualHeight
   */
  constructor(canvas, virtualWidth, virtualHeight) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.virtualWidth = virtualWidth;
    this.virtualHeight = virtualHeight;
    this.scale = 1;
    this.dpr = 1;

    this._handleResize = this.resize.bind(this);
    window.addEventListener("resize", this._handleResize);
    this.resize();
  }

  resize() {
    const parent = this.canvas.parentElement;
    const viewW = parent ? parent.clientWidth : window.innerWidth;
    const viewH = parent ? parent.clientHeight : window.innerHeight;

    const scaleX = viewW / this.virtualWidth;
    const scaleY = viewH / this.virtualHeight;
    this.scale = Math.min(scaleX, scaleY);

    const displayW = Math.max(1, Math.floor(this.virtualWidth * this.scale));
    const displayH = Math.max(1, Math.floor(this.virtualHeight * this.scale));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${displayW}px`;
    this.canvas.style.height = `${displayH}px`;
    this.canvas.width = Math.floor(displayW * this.dpr);
    this.canvas.height = Math.floor(displayH * this.dpr);

    // Map drawing operations directly to virtualWidth x virtualHeight
    const totalScale = this.scale * this.dpr;
    this.ctx.setTransform(totalScale, 0, 0, totalScale, 0, 0);
  }

  clear() {
    this.ctx.clearRect(0, 0, this.virtualWidth, this.virtualHeight);
  }

  destroy() {
    window.removeEventListener("resize", this._handleResize);
  }
}
