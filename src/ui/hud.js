/**
 * Lightweight DOM HUD controller.
 * Keeps UI updates decoupled from Canvas rendering.
 */
export class HudController {
  constructor() {
    this.hud = document.getElementById("hud");
    this.score = document.getElementById("hud-score");
    this.levelLabel = document.getElementById("hud-level-label");
    this.lap = document.getElementById("hud-lap");
    this.timer = document.getElementById("hud-timer");
    this.speed = document.getElementById("hud-speed");
    this.gravity = document.getElementById("hud-gravity");
    this.energyBar = document.getElementById("hud-energy-bar");
    this.energyText = document.getElementById("hud-energy-text");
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
      const nextBtn = document.getElementById("btn-next-level");
      const eyebrow = this.overlayWin?.querySelector(".eyebrow");
      const title = this.overlayWin?.querySelector(".pause-title");
      if (stats?.level >= 2) {
        if (eyebrow) eyebrow.textContent = "CHAMPIONSHIP COMPLETE";
        if (title) title.textContent = "GRAND CHAMPION!";
        if (nextBtn) nextBtn.classList.add("hidden");
        if (this.winStats) {
          this.winStats.textContent = `Time: ${stats.time.toFixed(1)}s • Score: ${stats.score} • Energy Left: ${Math.round(stats.energy ?? 0)}%`;
        }
      } else {
        if (eyebrow) eyebrow.textContent = "LEVEL 1 COMPLETE";
        if (title) title.textContent = "VICTORY!";
        if (nextBtn) nextBtn.classList.remove("hidden");
        if (this.winStats && stats) {
          this.winStats.textContent = `Time: ${stats.time.toFixed(1)}s • Score: ${stats.score} • Level ${stats.unlockedLevel} Unlocked!`;
        }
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

  update({ speed, gravityInverted, surfaceLabel, score, lap, totalLaps, energy, level, timeLeft }) {
    if (this.score) {
      this.score.textContent = String(score ?? 0);
    }
    if (this.levelLabel && level !== undefined) {
      this.levelLabel.textContent = `LEVEL ${level}`;
    }
    if (this.lap && lap !== undefined) {
      this.lap.innerHTML = `${lap}<small>/${totalLaps ?? 3}</small>`;
    }
    if (this.timer && timeLeft !== undefined) {
      const clamped = Math.max(0, timeLeft);
      const mins = Math.floor(clamped / 60);
      const secs = Math.floor(clamped % 60);
      const tenths = Math.floor((clamped % 1) * 10);
      this.timer.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
      this.timer.style.color = clamped < 15 ? "#f43f5e" : "";
    }
    this.speed.textContent = String(Math.round(speed)).padStart(3, "0");

    if (energy !== undefined && this.energyBar && this.energyText) {
      const pct = Math.max(0, Math.min(100, Math.round(energy)));
      this.energyBar.style.width = `${pct}%`;
      this.energyText.textContent = `${pct}%`;
      if (pct < 30) {
        this.energyBar.classList.add("low");
      } else {
        this.energyBar.classList.remove("low");
      }
    }

    this.gravity.textContent = surfaceLabel || (gravityInverted ? "CEILING" : "FLOOR");
    if (gravityInverted) {
      this.gravity.classList.add("inverted");
    } else {
      this.gravity.classList.remove("inverted");
    }
  }
}
