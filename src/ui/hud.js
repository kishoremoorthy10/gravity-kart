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
    this.overlayWin = document.getElementById("overlay-win");
    this.overlayLose = document.getElementById("overlay-lose");
    this.winStats = document.getElementById("win-stats");
    this.loseStats = document.getElementById("lose-stats");
  }

  setMode(mode, stats = null) {
    this.overlayTitle?.classList.add("hidden");
    this.overlayPause?.classList.add("hidden");
    this.overlayWin?.classList.add("hidden");
    this.overlayLose?.classList.add("hidden");

    if (mode === "title") {
      this.overlayTitle?.classList.remove("hidden");
      this.hud.classList.add("hidden");
      return;
    }

    if (mode === "paused") {
      this.overlayPause?.classList.remove("hidden");
      this.hud.classList.remove("hidden");
      return;
    }

    if (mode === "win") {
      if (this.winStats && stats) {
        this.winStats.textContent = `Time: ${stats.time.toFixed(1)}s • Score: ${stats.score} • Level ${stats.unlockedLevel} Unlocked!`;
      }
      this.overlayWin?.classList.remove("hidden");
      this.hud.classList.remove("hidden");
      return;
    }

    if (mode === "lose") {
      if (this.loseStats && stats) {
        this.loseStats.textContent = `Final Score: ${stats.score} • Out of Time`;
      }
      this.overlayLose?.classList.remove("hidden");
      this.hud.classList.remove("hidden");
      return;
    }

    // playing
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
