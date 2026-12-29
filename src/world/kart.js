import { CONFIG } from "../config.js";

/**
 * Placeholder futuristic hover-kart entity for Phase 1.
 * Provides smooth visual steering, hover bob, thruster glow, and gravity polarity tint.
 * Full track physics, drifting, and collision will plug in during Phase 2.
 */
export class KartEntity {
  constructor(centerX, baseY) {
    this.centerX = centerX;
    this.baseY = baseY;
    this.offsetX = 0; // Normalized track offset (-1 to 1)
    this.tilt = 0;
    this.speed = CONFIG.ENVIRONMENT.cruiseSpeed;
    this.gravityInverted = false;
  }

  reset() {
    this.offsetX = 0;
    this.tilt = 0;
    this.speed = CONFIG.ENVIRONMENT.cruiseSpeed;
    this.gravityInverted = false;
  }

  toggleGravity() {
    this.gravityInverted = !this.gravityInverted;
  }

  update(dt, steering, throttle, isPlaying) {
    const { cruiseSpeed, maxSpeed } = CONFIG.ENVIRONMENT;

    if (!isPlaying) {
      this.offsetX += (0 - this.offsetX) * Math.min(1, dt * 4);
      this.tilt += (0 - this.tilt) * Math.min(1, dt * 6);
      this.speed += (cruiseSpeed - this.speed) * Math.min(1, dt * 3);
      return;
    }

    const lateralSpeed = 1.65;
    this.offsetX += steering * lateralSpeed * dt;
    this.offsetX = Math.max(-0.78, Math.min(0.78, this.offsetX));

    const targetTilt = steering * 0.16;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 10);

    const targetSpeed =
      throttle > 0 ? maxSpeed : throttle < 0 ? 110 : cruiseSpeed;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 3.5);
  }

  render(ctx, time) {
    const accent = this.gravityInverted
      ? CONFIG.THEME.kartInverted
      : CONFIG.THEME.kartAccent;
    const hoverY = Math.sin(time * 5.2) * 5;
    const x = this.centerX + this.offsetX * 360;
    const y = this.baseY + hoverY;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.tilt);

    // Ground hover shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 42 - hoverY * 0.5, 58, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Anti-gravity underglow
    const glow = ctx.createRadialGradient(0, 26, 4, 0, 26, 62);
    glow.addColorStop(0, accent);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(0, 26, 60, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Rear thruster flares
    const pulse = 0.85 + 0.15 * Math.sin(time * 24);
    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.ellipse(-20, 18, 10 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
    ctx.ellipse(20, 18, 10 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Side hover pods
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-54, 16);
    ctx.lineTo(-34, -8);
    ctx.lineTo(-18, -4);
    ctx.lineTo(-28, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(54, 16);
    ctx.lineTo(34, -8);
    ctx.lineTo(18, -4);
    ctx.lineTo(28, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main chassis
    ctx.fillStyle = CONFIG.THEME.kartBody;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(28, 6);
    ctx.lineTo(22, 22);
    ctx.lineTo(-22, 22);
    ctx.lineTo(-28, 6);
    ctx.closePath();
    ctx.fill();

    // Cockpit visor
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(12, 2);
    ctx.lineTo(-12, 2);
    ctx.closePath();
    ctx.fill();

    // Energy spine stripe
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(0, 20);
    ctx.stroke();

    ctx.restore();
  }
}
