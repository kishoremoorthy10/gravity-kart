/**
 * Lightweight DOM HUD controller.
 * Keeps UI updates decoupled from Canvas rendering.
 */
export class HudController {
  constructor() {
    this.hud = document.getElementById("hud");
    this.score = document.getElementById("hud-score");
    this.lap = document.getElementById("hud-lap");
    this.fps = document.getElementById("hud-fps");
    this.speed = document.getElementById("hud-speed");
    this.gravity = document.getElementById("hud-gravity");
    this.overlayTitle = document.getElementById("overlay-title");
    this.overlayPause = document.getElementById("overlay-pause");
  }

  setMode(mode) {
    if (mode === "title") {
      this.overlayTitle.classList.remove("hidden");
      this.overlayPause.classList.add("hidden");
      this.hud.classList.add("hidden");
      return;
    }

    if (mode === "paused") {
      this.overlayTitle.classList.add("hidden");
      this.overlayPause.classList.remove("hidden");
      this.hud.classList.remove("hidden");
      return;
    }

    // playing
    this.overlayTitle.classList.add("hidden");
    this.overlayPause.classList.add("hidden");
    this.hud.classList.remove("hidden");
  }

  update({ fps, speed, gravityInverted, surfaceLabel, score, lap, totalLaps }) {
    if (this.score) {
      this.score.textContent = String(score ?? 0);
    }
    if (this.lap && lap !== undefined) {
      this.lap.innerHTML = `${lap}<small>/${totalLaps ?? 3}</small>`;
    }
    this.fps.textContent = String(fps);
    this.speed.textContent = String(Math.round(speed)).padStart(3, "0");

    this.gravity.textContent = surfaceLabel || (gravityInverted ? "CEILING" : "FLOOR");
    if (gravityInverted) {
      this.gravity.classList.add("inverted");
    } else {
      this.gravity.classList.remove("inverted");
    }
  }
}
