import { CONFIG } from "./config.js";
import { AudioEngine } from "./engine/audio.js";
import { CanvasScaler } from "./engine/canvas.js";
import { InputManager } from "./engine/input.js";
import { GameLoop } from "./engine/loop.js";
import { HudController } from "./ui/hud.js";
import { TutorialController } from "./ui/tutorial.js";
import { HazardManager } from "./world/hazards.js";
import { KartEntity } from "./world/kart.js";
import { EnvironmentSwitchManager } from "./world/switches.js";
import { TrackEnvironment } from "./world/track.js";

/**
 * Main Gravity Kart game coordinator.
 * Manages state transitions (title -> playing -> paused) and orchestrates
 * engine, world, and UI modules.
 */
export class GravityKartGame {
  constructor(canvas) {
    this.scaler = new CanvasScaler(
      canvas,
      CONFIG.VIRTUAL_WIDTH,
      CONFIG.VIRTUAL_HEIGHT
    );
    this.input = new InputManager();
    this.audio = new AudioEngine();
    this.hud = new HudController();
    this.tutorial = new TutorialController();

    this.track = new TrackEnvironment(
      CONFIG.VIRTUAL_WIDTH,
      CONFIG.VIRTUAL_HEIGHT
    );
    this.hazards = new HazardManager(this.track.trackLength);
    this.switches = new EnvironmentSwitchManager(this.track.trackLength);
    this.kart = new KartEntity(
      CONFIG.VIRTUAL_WIDTH / 2,
      CONFIG.VIRTUAL_HEIGHT * 0.78
    );

    this.mode = "title"; // "title" | "playing" | "paused" | "win" | "lose"
    this.elapsedTime = 0;
    this.raceTime = 0;
    this.timeLimit = 120; // Seconds to finish all laps
    this.currentLevel = 1;
    this.unlockedLevel = Number(localStorage.getItem("gravityKartUnlockedLevel") || "1");
    this.shakeTimer = 0;
    this.activeWarning = null;

    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: () => this.render(),
      maxDelta: CONFIG.MAX_DELTA,
    });

    this._bindUI();
  }

  _bindUI() {
    const startBtn = document.getElementById("btn-start");
    const startL2Btn = document.getElementById("btn-start-l2");
    const instructionsBtn = document.getElementById("btn-instructions");
    const instructionsPanel = document.getElementById("instructions-panel");
    const resumeBtn = document.getElementById("btn-resume");
    const restartBtn = document.getElementById("btn-restart");
    const nextLevelBtn = document.getElementById("btn-next-level");
    const winRetryBtn = document.getElementById("btn-win-retry");
    const loseRetryBtn = document.getElementById("btn-lose-retry");
    const loseMenuBtn = document.getElementById("btn-lose-menu");

    startBtn?.addEventListener("click", () => this.startRace(1));
    startL2Btn?.addEventListener("click", () => {
      if (this.unlockedLevel >= 2) this.startRace(2);
    });
    instructionsBtn?.addEventListener("click", () => {
      instructionsPanel?.classList.toggle("hidden");
    });
    resumeBtn?.addEventListener("click", () => this.resumeRace());
    restartBtn?.addEventListener("click", () => this.returnToTitle());
    nextLevelBtn?.addEventListener("click", () => this.startRace(2));
    winRetryBtn?.addEventListener("click", () => this.startRace(this.currentLevel));
    loseRetryBtn?.addEventListener("click", () => this.startRace(this.currentLevel));
    loseMenuBtn?.addEventListener("click", () => this.returnToTitle());

    this._syncLevelButtons();
  }

  _syncLevelButtons() {
    const startL2Btn = document.getElementById("btn-start-l2");
    if (!startL2Btn) return;
    if (this.unlockedLevel >= 2) {
      startL2Btn.textContent = "Play Level 2";
      startL2Btn.disabled = false;
      startL2Btn.style.opacity = "1";
    } else {
      startL2Btn.textContent = "Level 2 (Locked)";
      startL2Btn.disabled = true;
      startL2Btn.style.opacity = "0.5";
    }
  }

  init() {
    this.hud.setMode(this.mode);
    this.loop.start();
  }

  startRace(level = 1) {
    this.audio.unlock();
    this.currentLevel = level;
    this.raceTime = 0;
    this.timeLimit = level === 1 ? 120 : 100;
    this.kart.reset();
    this.kart.strictEnergy = level === 2;
    this.track.setLevel(level);
    this.hazards.setLevel(level, this.track.trackLength);
    this.switches.reset(this.track.trackLength);
    this.activeWarning = null;
    this.tutorial.reset();
    this.mode = "playing";
    this.hud.setMode(this.mode);
    if (level === 1) {
      this.tutorial.show();
    } else {
      this.tutorial.hide();
    }
  }

  pauseRace() {
    if (this.mode !== "playing") return;
    this.mode = "paused";
    this.hud.setMode(this.mode);
    this.tutorial.hide();
  }

  resumeRace() {
    if (this.mode !== "paused") return;
    this.mode = "playing";
    this.hud.setMode(this.mode);
    this.tutorial.show();
  }

  returnToTitle() {
    this.kart.reset();
    this.mode = "title";
    this._syncLevelButtons();
    this.hud.setMode(this.mode);
    this.tutorial.hide();
  }

  update(dt) {
    // Global pause toggle
    if (
      this.input.consumePress("KeyP") ||
      this.input.consumePress("Escape")
    ) {
      if (this.mode === "playing") {
        this.pauseRace();
      } else if (this.mode === "paused") {
        this.resumeRace();
      }
    }

    if (this.mode === "paused" || this.mode === "win" || this.mode === "lose") {
      this.input.endFrame();
      return;
    }

    this.elapsedTime += dt;
    if (this.mode === "playing") {
      this.raceTime += dt;
    }

    if (this.mode === "playing") {
      if (this.input.consumePress("Space") || this.input.consumePress("KeyE")) {
        if (this.kart.rotateGravity(1)) this.audio.playGravitySwitch();
      } else if (this.input.consumePress("KeyQ")) {
        if (this.kart.rotateGravity(-1)) this.audio.playGravitySwitch();
      }
    }

    const steering = this.mode === "playing" ? this.input.getSteering() : 0;
    const throttle = this.mode === "playing" ? this.input.getThrottle() : 0;
    const trackState = this.track.getTrackState(this.kart.offsetX);

    const collided = this.kart.update(
      dt,
      steering,
      throttle,
      this.mode === "playing",
      trackState
    );
    if (collided) {
      this.shakeTimer = 0.22;
      this.track.recordCollision();
      this.audio.playCollision();
    }
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    this.audio.setEngine(this.kart.speed, this.mode === "playing");

    this.track.update(
      dt,
      this.kart.speed,
      this.mode === "playing",
      this.kart.surfaceIndex,
      this.kart.offsetX
    );

    if (this.mode === "playing") {
      const hazardResult = this.hazards.update(
        dt,
        this.elapsedTime,
        this.track.position,
        this.kart
      );
      this.activeWarning = hazardResult.warning;
      if (hazardResult.hit) {
        this.kart.speed *= 0.62;
        this.kart.collisionTimer = 1;
        this.shakeTimer = 0.3;
        this.track.recordCollision();
        this.audio.playCollision();
      }

      if (this.currentLevel === 2) {
        const switchBonus = this.switches.update(
          dt,
          this.track.position,
          this.kart.surfaceIndex
        );
        if (switchBonus > 0) {
          this.track.score += switchBonus;
          this.audio.playSwitchActivate();
        }
      }

      this.tutorial.update(dt, {
        speed: this.kart.speed,
        offsetX: this.kart.offsetX,
        surfaceIndex: this.kart.surfaceIndex,
      });

      // Check win / lose conditions
      if (this.track.finished) {
        this.unlockedLevel = Math.max(this.unlockedLevel, this.currentLevel + 1);
        localStorage.setItem("gravityKartUnlockedLevel", String(this.unlockedLevel));
        this.mode = "win";
        this.tutorial.hide();
        this.hud.setMode("win", {
          level: this.currentLevel,
          time: this.raceTime,
          score: this.track.score,
          unlockedLevel: this.unlockedLevel,
          energy: this.kart.gravityEnergy,
        });
      } else if (this.raceTime >= this.timeLimit) {
        this.mode = "lose";
        this.tutorial.hide();
        this.hud.setMode("lose", {
          score: this.track.score,
        });
      }
    }

    this.hud.update({
      speed: Math.abs(this.kart.speed),
      gravityInverted: this.kart.gravityInverted,
      surfaceLabel: this.kart.surfaceLabel,
      score: this.track.score,
      lap: this.track.currentLap,
      totalLaps: this.track.totalLaps,
      energy: this.kart.gravityEnergy,
      level: this.currentLevel,
      timeLeft: this.timeLimit - this.raceTime,
    });

    this.input.endFrame();
  }

  render() {
    const ctx = this.scaler.ctx;
    this.scaler.clear();

    ctx.save();
    if (this.shakeTimer > 0) {
      const intensity = (this.shakeTimer / 0.22) * 5;
      const sx = (Math.random() * 2 - 1) * intensity;
      const sy = (Math.random() * 2 - 1) * intensity;
      ctx.translate(sx, sy);
    }

    this.track.render(
      ctx,
      this.elapsedTime,
      this.kart.gravityInverted,
      this.kart.offsetX
    );
    this.hazards.render(
      ctx,
      this.elapsedTime,
      this.track.position,
      this.mode === "playing" ? this.activeWarning : null,
      CONFIG.VIRTUAL_WIDTH,
      CONFIG.VIRTUAL_HEIGHT
    );
    if (this.currentLevel === 2) {
      this.switches.render(
        ctx,
        this.elapsedTime,
        this.track.position,
        CONFIG.VIRTUAL_WIDTH,
        CONFIG.VIRTUAL_HEIGHT
      );
    }
    this.kart.render(ctx, this.elapsedTime);

    // Lightweight high-speed radial lines
    if (this.mode === "playing" && this.kart.speed > 420) {
      const intensity = Math.min(1, (this.kart.speed - 420) / 300);
      ctx.strokeStyle = `rgba(125, 211, 252, ${(intensity * 0.28).toFixed(2)})`;
      ctx.lineWidth = 2;
      const w = CONFIG.VIRTUAL_WIDTH;
      const h = CONFIG.VIRTUAL_HEIGHT;
      for (let i = 0; i < 8; i += 1) {
        const side = i % 2 === 0 ? -1 : 1;
        const yOff = ((this.elapsedTime * 520 + i * 95) % h);
        ctx.beginPath();
        ctx.moveTo(w / 2 + side * (w * 0.38), yOff);
        ctx.lineTo(w / 2 + side * (w * 0.49), yOff + 48);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
