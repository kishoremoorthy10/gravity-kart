/**
 * Modular keyboard input manager.
 * Exposes normalized directional state and edge-triggered actions.
 */
export class InputManager {
  constructor() {
    this.keys = new Set();
    this.justPressed = new Set();

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
  }

  _onKeyDown(event) {
    const code = event.code;
    if (
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight" ||
      code === "Space"
    ) {
      event.preventDefault();
    }

    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);
  }

  _onKeyUp(event) {
    this.keys.delete(event.code);
  }

  _onBlur() {
    this.keys.clear();
    this.justPressed.clear();
  }

  isDown(code) {
    return this.keys.has(code);
  }

  consumePress(code) {
    if (this.justPressed.has(code)) {
      this.justPressed.delete(code);
      return true;
    }
    return false;
  }

  getSteering() {
    const left = this.isDown("ArrowLeft") || this.isDown("KeyA");
    const right = this.isDown("ArrowRight") || this.isDown("KeyD");
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  getThrottle() {
    const up = this.isDown("ArrowUp") || this.isDown("KeyW");
    const down = this.isDown("ArrowDown") || this.isDown("KeyS");
    return (up ? 1 : 0) - (down ? 1 : 0);
  }

  endFrame() {
    this.justPressed.clear();
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
  }
}
