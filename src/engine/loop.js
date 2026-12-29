/**
 * requestAnimationFrame game loop with clamped delta time and FPS tracking.
 */
export class GameLoop {
  /**
   * @param {{ update: (dt: number) => void, render: () => void, maxDelta?: number }} options
   */
  constructor({ update, render, maxDelta = 0.05 }) {
    this.update = update;
    this.render = render;
    this.maxDelta = maxDelta;

    this.running = false;
    this.rafId = null;
    this.lastTime = 0;

    // FPS tracking
    this.fps = 60;
    this._frames = 0;
    this._fpsTimer = 0;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), this.maxDelta);

    this._frames += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frames / this._fpsTimer);
      this._frames = 0;
      this._fpsTimer = 0;
    }

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this._tick);
  }
}
