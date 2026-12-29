import { CONFIG } from "./config.js";
import { CanvasScaler } from "./engine/canvas.js";
import { InputManager } from "./engine/input.js";
import { GameLoop } from "./engine/loop.js";
import { HudController } from "./ui/hud.js";
import { TutorialController } from "./ui/tutorial.js";
import { HazardManager } from "./world/hazards.js";
import { KartEntity } from "./world/kart.js";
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
    this.hud = new HudController();
    this.tutorial = new TutorialController();

    this.track = new TrackEnvironment(
      CONFIG.VIRTUAL_WIDTH,
      CONFIG.VIRTUAL_HEIGHT
    );
    this.hazards = new HazardManager(this.track.trackLength);
    this.kart = new KartEntity(
      CONFIG.VIRTUAL_WIDTH / 2,
      CONFIG.VIRTUAL_HEIGHT * 0.78
    );

    this.mode = "title"; // "title" | "playing" | "paused"
    this.elapsedTime = 0;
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
    const resumeBtn = document.getElementById("btn-resume");
    const restartBtn = document.getElementById("btn-restart");

    startBtn?.addEventListener("click", () => this.startRace());
    resumeBtn?.addEventListener("click", () => this.resumeRace());
    restartBtn?.addEventListener("click", () => this.returnToTitle());
  }

  init() {
    this.hud.setMode(this.mode);
    this.loop.start();
  }

  startRace() {
    this.kart.reset();
    this.track.reset();
    this.hazards.reset();
    this.activeWarning = null;
    this.tutorial.reset();
    this.mode = "playing";
    this.hud.setMode(this.mode);
    this.tutorial.show();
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

    if (this.mode === "paused") {
      this.input.endFrame();
      return;
    }

    this.elapsedTime += dt;

    if (this.mode === "playing") {
      if (this.input.consumePress("Space") || this.input.consumePress("KeyE")) {
        this.kart.rotateGravity(1);
      } else if (this.input.consumePress("KeyQ")) {
        this.kart.rotateGravity(-1);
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
    }
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);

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
      }

      this.tutorial.update(dt, {
        speed: this.kart.speed,
        offsetX: this.kart.offsetX,
        surfaceIndex: this.kart.surfaceIndex,
      });
    }

    this.hud.update({
      fps: this.loop.fps,
      speed: Math.abs(this.kart.speed),
      gravityInverted: this.kart.gravityInverted,
      surfaceLabel: this.kart.surfaceLabel,
      score: this.track.score,
      lap: this.track.currentLap,
      totalLaps: this.track.totalLaps,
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
    this.kart.render(ctx, this.elapsedTime);
    ctx.restore();
  }
}
