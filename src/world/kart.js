import { CONFIG } from "../config.js";

const SURFACES = [
  { id: "floor", label: "FLOOR", angle: 0, anchorX: 0, anchorY: 0, nx: 0, ny: -1 },
  { id: "right", label: "RIGHT WALL", angle: -Math.PI / 2, anchorX: 0.78, anchorY: -0.5, nx: -1, ny: 0 },
  { id: "ceiling", label: "CEILING", angle: Math.PI, anchorX: 0, anchorY: -1, nx: 0, ny: 1 },
  { id: "left", label: "LEFT WALL", angle: Math.PI / 2, anchorX: -0.78, anchorY: -0.5, nx: 1, ny: 0 },
];

/**
 * Player-controlled futuristic gravity kart.
 * Supports 4 connected track orientations: floor, right wall, ceiling, and left wall.
 * Uses gravity acceleration, momentum preservation, and magnetic surface attachment.
 */
export class KartEntity {
  constructor(centerX, baseY) {
    this.centerX = centerX;
    this.baseY = baseY;
    this.ceilingY = 176;
    this.wallHalfSpan = 360;

    // Spatial & physics state
    this.offsetX = 0; // Normalized position across track (-1..1)
    this.velX = 0; // Normalized lateral velocity
    this.speed = CONFIG.ENVIRONMENT.cruiseSpeed;
    this.tilt = 0; // Visual steering roll angle (radians)
    this.pitch = 0; // Visual forward/back pitch offset (px)
    this.throttleInput = 0;

    // 4-surface gravity orientation & smooth physics transition
    this.surfaceIndex = 0; // 0: floor, 1: right, 2: ceiling, 3: left
    this.surfaceLabel = SURFACES[0].label;
    this.gravityInverted = false;
    this.gravityCooldown = 0;
    this.gravityFlash = 0;
    this.gravityEnergy = this.maxGravityEnergy;

    // Strict gravity-energy resource system (used heavily in Level 2)
    this.gravityEnergy = 100;
    this.maxGravityEnergy = 100;
    this.strictEnergy = false;
    this.switchCost = 25;
    this.energyRechargeRate = 4;

    // Normalized tunnel coordinates for smooth surface-to-surface transition
    this.attachX = 0; // -1..1
    this.attachY = 0; // 0 (floor) .. -1 (ceiling)
    this.attachVelX = 0;
    this.attachVelY = 0;
    this.currentAngle = 0;

    // Collision feedback
    this.collisionTimer = 0;
    this.collisionSide = 0; // -1 left, 1 right
    this.sparks = [];
  }

  reset() {
    this.offsetX = 0;
    this.velX = 0;
    this.speed = CONFIG.ENVIRONMENT.cruiseSpeed;
    this.tilt = 0;
    this.pitch = 0;
    this.throttleInput = 0;
    this.surfaceIndex = 0;
    this.surfaceLabel = SURFACES[0].label;
    this.gravityInverted = false;
    this.gravityCooldown = 0;
    this.gravityFlash = 0;
    this.gravityEnergy = this.maxGravityEnergy;
    this.attachX = 0;
    this.attachY = 0;
    this.attachVelX = 0;
    this.attachVelY = 0;
    this.currentAngle = 0;
    this.collisionTimer = 0;
    this.collisionSide = 0;
    this.sparks = [];
  }

  /**
   * Cycles or rotates gravity orientation across floor, right wall, ceiling, and left wall.
   * @param {number} step +1 (right/CCW) or -1 (left/CW)
   */
  rotateGravity(step = 1) {
    if (this.gravityCooldown > 0) return false;
    if (this.strictEnergy && this.gravityEnergy < this.switchCost) return false;
    if (this.strictEnergy) {
      this.gravityEnergy = Math.max(0, this.gravityEnergy - this.switchCost);
    }
    this.surfaceIndex = (this.surfaceIndex + step + SURFACES.length) % SURFACES.length;
    const surf = SURFACES[this.surfaceIndex];
    this.surfaceLabel = surf.label;
    this.gravityInverted = surf.id !== "floor";
    this.gravityCooldown = CONFIG.KART.gravityCooldown;
    this.gravityFlash = 1;
    // Preserve momentum with subtle forward magnetic impulse
    this.speed = Math.min(CONFIG.ENVIRONMENT.boostSpeed, this.speed + 26);
    return true;
  }

  toggleGravity() {
    return this.rotateGravity(1);
  }

  _spawnSparks(side, count = 8) {
    const x = this.centerX + this.offsetX * 360 + side * 52;
    const y = this.baseY + 8;
    for (let i = 0; i < count; i += 1) {
      this.sparks.push({
        x,
        y,
        vx: -side * (120 + Math.random() * 220),
        vy: -80 - Math.random() * 160,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
      });
    }
  }

  _updateSparks(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 420 * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
      }
    }
  }

  /**
   * Updates kart physics, curve push, boost pads, and barrier collisions.
   * Returns true on the frame a barrier collision occurs.
   */
  update(dt, steering, throttle, isPlaying, trackState = null) {
    const env = CONFIG.ENVIRONMENT;
    const phys = CONFIG.KART;
    let collided = false;

    this.throttleInput = isPlaying ? throttle : 0;
    this.gravityCooldown = Math.max(0, this.gravityCooldown - dt);
    this.gravityFlash = Math.max(0, this.gravityFlash - dt * 3.0);
    this.collisionTimer = Math.max(0, this.collisionTimer - dt * 3.2);
    if (isPlaying && this.strictEnergy && this.gravityEnergy < this.maxGravityEnergy) {
      this.gravityEnergy = Math.min(
        this.maxGravityEnergy,
        this.gravityEnergy + this.energyRechargeRate * dt
      );
    }
    this._updateSparks(dt);

    // Smooth 4-surface gravity acceleration & magnetic attachment physics
    const surf = SURFACES[this.surfaceIndex];
    const targetX = surf.id === "floor" || surf.id === "ceiling" ? this.offsetX : surf.anchorX;
    const targetY = surf.id === "floor" || surf.id === "ceiling" ? surf.anchorY : -0.5 + this.offsetX * 0.35;

    const gravityAccel = 18.0;
    const attachDamping = Math.exp(-8.5 * dt);
    this.attachVelX += (targetX - this.attachX) * gravityAccel * dt;
    this.attachVelY += (targetY - this.attachY) * gravityAccel * dt;
    this.attachVelX *= attachDamping;
    this.attachVelY *= attachDamping;
    this.attachX += this.attachVelX * dt;
    this.attachY += this.attachVelY * dt;

    // Smooth shortest-path angle interpolation toward target surface orientation
    let angleDiff = surf.angle - this.currentAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this.currentAngle += angleDiff * Math.min(1, dt * 10);

    if (!isPlaying) {
      // Smooth showcase drift on title screen
      this.offsetX += (0 - this.offsetX) * Math.min(1, dt * 4);
      this.velX = 0;
      this.tilt += (0 - this.tilt) * Math.min(1, dt * 6);
      this.pitch += (0 - this.pitch) * Math.min(1, dt * 6);
      this.speed += (env.cruiseSpeed - this.speed) * Math.min(1, dt * 3);
      return false;
    }

    // 1. Longitudinal acceleration, braking, drag & boost pads
    if (throttle > 0) {
      this.speed += phys.acceleration * dt;
    } else if (throttle < 0) {
      if (this.speed > 0) {
        this.speed -= phys.braking * dt;
      } else {
        this.speed += throttle * (phys.acceleration * 0.5) * dt;
      }
    } else {
      if (this.speed > 0) {
        this.speed = Math.max(0, this.speed - phys.drag * dt);
      } else if (this.speed < 0) {
        this.speed = Math.min(0, this.speed + phys.drag * dt);
      }
    }

    let maxAllowedSpeed = env.maxSpeed;
    if (trackState?.onBoost) {
      this.speed += 420 * dt;
      maxAllowedSpeed = env.boostSpeed;
    }

    // Gentle speed scrub if gravity polarity mismatches a dedicated zone
    if (
      trackState &&
      ((trackState.gravityZone === "inverted" && !this.gravityInverted) ||
        (trackState.gravityZone === "normal" && this.gravityInverted))
    ) {
      maxAllowedSpeed *= 0.78;
    }

    this.speed = Math.max(phys.reverseMax, Math.min(maxAllowedSpeed, this.speed));

    // 2. Smooth speed-dependent steering, lateral momentum & curve pull
    const speedFactor = 0.45 + 0.55 * Math.min(1, Math.abs(this.speed) / 260);
    const steerDirection = this.speed < -10 ? -steering : steering;
    const curvePush = trackState
      ? -trackState.curve * (this.speed / env.maxSpeed) * 1.15
      : 0;

    this.velX += (steerDirection * phys.steerAccel * speedFactor + curvePush) * dt;
    const damping = Math.exp(-phys.lateralDamping * dt);
    this.velX *= damping;
    this.velX = Math.max(-phys.maxLateralSpeed, Math.min(phys.maxLateralSpeed, this.velX));

    this.offsetX += this.velX * dt;

    // 3. Outer road boundary collision detection & bounce
    const outerBound = trackState ? trackState.outerBound : phys.trackBound;
    if (this.offsetX > outerBound) {
      this.offsetX = outerBound;
      if (this.velX > 0.15) {
        collided = true;
        this.collisionTimer = 1;
        this.collisionSide = 1;
        this._spawnSparks(1);
      }
      this.velX = -Math.abs(this.velX) * phys.bounceDamping;
      this.speed *= phys.collisionSpeedLoss;
    } else if (this.offsetX < -outerBound) {
      this.offsetX = -outerBound;
      if (this.velX < -0.15) {
        collided = true;
        this.collisionTimer = 1;
        this.collisionSide = -1;
        this._spawnSparks(-1);
      }
      this.velX = Math.abs(this.velX) * phys.bounceDamping;
      this.speed *= phys.collisionSpeedLoss;
    }

    // 4. Split-route center divider island collision
    if (trackState?.split) {
      const div = trackState.dividerHalfWidth;
      if (Math.abs(this.offsetX) < div) {
        const pushSide = this.offsetX >= 0 ? 1 : -1;
        this.offsetX = pushSide * div;
        this.velX = pushSide * Math.max(0.45, Math.abs(this.velX) * phys.bounceDamping);
        this.speed *= phys.collisionSpeedLoss;
        collided = true;
        this.collisionTimer = 1;
        this.collisionSide = -pushSide;
        this._spawnSparks(-pushSide, 6);
      }
    }

    // 5. Visual roll & pitch response
    const targetTilt = this.velX * 0.12 + steering * 0.06;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 12);

    const targetPitch = throttle > 0 ? -6 : throttle < 0 ? 7 : 0;
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 8);

    return collided;
  }

  render(ctx, time) {
    const accent = this.gravityInverted
      ? CONFIG.THEME.kartInverted
      : CONFIG.THEME.kartAccent;
    const secondary = this.gravityInverted ? "#fbbf24" : "#22d3ee";
    // Position & orientation from smooth 4-surface gravity attachment
    const surf = SURFACES[this.surfaceIndex];
    const hoverX = Math.sin(time * 5.2) * 3.5 * surf.nx;
    const hoverY = Math.sin(time * 5.2) * 3.5 * surf.ny + this.pitch * surf.ny;
    const speedRatio = Math.max(0, this.speed / CONFIG.ENVIRONMENT.maxSpeed);

    const x = this.centerX + this.attachX * this.wallHalfSpan + hoverX;
    const y = this.baseY + this.attachY * (this.baseY - this.ceilingY) + hoverY;
    const pulse = 1 + this.gravityFlash * 0.08;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.tilt + this.currentAngle);
    ctx.scale(pulse, pulse);

    // 1. Ground shadow (stays on track surface)
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.beginPath();
    ctx.ellipse(0, 44 - hoverY * 0.55, 62, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Anti-gravity underglow ring
    const underGlow = ctx.createRadialGradient(0, 26, 6, 0, 26, 68);
    underGlow.addColorStop(0, accent);
    underGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = underGlow;
    ctx.globalAlpha = 0.35 + speedRatio * 0.25 + this.gravityFlash * 0.3;
    ctx.beginPath();
    ctx.ellipse(0, 26, 64, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 3. Dynamic plasma thruster plumes (scale with throttle & speed)
    const flameBase = 10 + speedRatio * 22 + (this.throttleInput > 0 ? 12 : 0);
    const flicker = 0.85 + 0.15 * Math.sin(time * 38);
    const flameLen = flameBase * flicker;

    ctx.save();
    ctx.shadowColor = secondary;
    ctx.shadowBlur = 18;
    for (const tx of [-20, 20]) {
      const grad = ctx.createLinearGradient(tx, 18, tx, 18 + flameLen);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.3, secondary);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(tx - 8, 18);
      ctx.lineTo(tx + 8, 18);
      ctx.lineTo(tx, 18 + flameLen);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Side hover-engine pods
    ctx.fillStyle = "#162033";
    ctx.strokeStyle = this.collisionTimer > 0.2 ? "#fbbf24" : accent;
    ctx.lineWidth = 2;

    // Left pod
    ctx.beginPath();
    ctx.moveTo(-60, 14);
    ctx.lineTo(-44, -14);
    ctx.lineTo(-24, -10);
    ctx.lineTo(-28, 22);
    ctx.lineTo(-52, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right pod
    ctx.beginPath();
    ctx.moveTo(60, 14);
    ctx.lineTo(44, -14);
    ctx.lineTo(24, -10);
    ctx.lineTo(28, 22);
    ctx.lineTo(52, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pod intake vents
    ctx.fillStyle = accent;
    ctx.fillRect(-46, -6, 12, 4);
    ctx.fillRect(34, -6, 12, 4);

    // 5. Rear aerodynamic spoiler wing
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-42, 6);
    ctx.lineTo(42, 6);
    ctx.lineTo(48, 16);
    ctx.lineTo(-48, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 6. Sculpted main chassis
    const bodyGrad = ctx.createLinearGradient(0, -40, 0, 24);
    bodyGrad.addColorStop(0, "#f8fafc");
    bodyGrad.addColorStop(0.55, "#cbd5e1");
    bodyGrad.addColorStop(1, "#64748b");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(0, -42); // Nose tip
    ctx.lineTo(14, -22);
    ctx.lineTo(28, 6);
    ctx.lineTo(22, 24);
    ctx.lineTo(-22, 24);
    ctx.lineTo(-28, 6);
    ctx.lineTo(-14, -22);
    ctx.closePath();
    ctx.fill();

    // Racing trim stripes
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(0, 22);
    ctx.stroke();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, -18);
    ctx.lineTo(-18, 18);
    ctx.moveTo(11, -18);
    ctx.lineTo(18, 18);
    ctx.stroke();

    // 7. Cockpit visor canopy with glass highlight
    const visorGrad = ctx.createLinearGradient(-10, -24, 12, 4);
    visorGrad.addColorStop(0, "#020617");
    visorGrad.addColorStop(0.5, "#0f172a");
    visorGrad.addColorStop(1, "#1e293b");
    ctx.fillStyle = visorGrad;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(13, -2);
    ctx.lineTo(9, 8);
    ctx.lineTo(-9, 8);
    ctx.lineTo(-13, -2);
    ctx.closePath();
    ctx.fill();

    // Specular glint on canopy
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, -20);
    ctx.lineTo(-8, -3);
    ctx.stroke();

    // 8. Rear brake light bar (brightens when braking)
    const isBraking = this.throttleInput < 0;
    ctx.fillStyle = isBraking ? "#ff2a55" : "#7f1d1d";
    if (isBraking) {
      ctx.shadowColor = "#ff2a55";
      ctx.shadowBlur = 14;
    }
    ctx.fillRect(-16, 18, 32, 4);
    ctx.shadowBlur = 0;

    // 9. Collision spark flash ring
    if (this.collisionTimer > 0.1) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${this.collisionTimer.toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.collisionSide * 58, -14);
      ctx.lineTo(this.collisionSide * 58, 22);
      ctx.stroke();
    }

    ctx.restore();

    // 10. Render world-space barrier sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.5 * alpha + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
