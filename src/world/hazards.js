/**
 * Environmental hazard manager for Gravity Kart.
 * Spawns and renders moving barriers, spikes, gaps, and rotating track obstacles,
 * with fair visual warnings and reliable kart collision detection.
 */
export class HazardManager {
  constructor(trackLength) {
    this.trackLength = trackLength;
    this.level = 1;
    this.hazards = this._createHazards(1);
    this.hitCooldown = 0;
  }

  setLevel(level, trackLength) {
    this.level = level;
    this.trackLength = trackLength;
    this.hazards = this._createHazards(level);
    this.hitCooldown = 0;
  }

  _createHazards(level = 1) {
    if (level === 2) {
      return [
        { type: "barrier", name: "LASER GATE", z: 1600, width: 0.44, phase: 0.0, speed: 1.9, surface: 0 },
        { type: "disappear", name: "TIMED ROAD", z: 3200, width: 0.62, lane: 0.0, phase: 0.0, speed: 1.1, surface: 0 },
        { type: "spikes", name: "ENERGY SPIKES", z: 4600, width: 0.36, lane: -0.28, surface: 0 },
        { type: "rotor", name: "ROTATING BEAM", z: 6200, width: 0.56, phase: 0.8, speed: 2.2, surface: null },
        { type: "gap", name: "TRACK GAP", z: 7600, width: 0.5, lane: 0.0, surface: 0 },
        { type: "disappear", name: "PHASING BRIDGE", z: 9200, width: 0.58, lane: 0.0, phase: 1.5, speed: 1.25, surface: 2 },
        { type: "barrier", name: "CEILING GATE", z: 10800, width: 0.44, phase: 1.5, speed: 2.0, surface: 2 },
        { type: "rotor", name: "TWIN ROTOR", z: 12600, width: 0.58, phase: 2.4, speed: 2.4, surface: null },
        { type: "barrier", name: "FINAL GATE", z: 14800, width: 0.42, phase: 0.4, speed: 2.1, surface: 0 },
      ];
    }

    return [
      { type: "barrier", name: "MOVING BARRIER", z: 2200, width: 0.42, phase: 0.0, speed: 1.4, surface: 0 },
      { type: "spikes", name: "ENERGY SPIKES", z: 4800, width: 0.34, lane: -0.25, surface: 0 },
      { type: "gap", name: "TRACK GAP", z: 7400, width: 0.48, lane: 0.0, surface: 0 },
      { type: "rotor", name: "ROTATING BEAM", z: 10200, width: 0.52, phase: 1.2, speed: 1.8, surface: null },
      { type: "barrier", name: "LASER GATE", z: 13200, width: 0.4, phase: 2.1, speed: 1.6, surface: 2 },
      { type: "spikes", name: "SPIKE STRIP", z: 16200, width: 0.36, lane: 0.28, surface: 0 },
    ];
  }

  reset() {
    this.hitCooldown = 0;
  }

  _distanceAhead(hazardZ, trackPos) {
    let diff = hazardZ - trackPos;
    if (diff < -this.trackLength * 0.5) diff += this.trackLength;
    if (diff > this.trackLength * 0.5) diff -= this.trackLength;
    return diff;
  }

  /**
   * Updates cooldowns and checks kart collision against nearby hazards.
   */
  update(dt, time, trackPos, kart) {
    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    let warning = null;

    for (const h of this.hazards) {
      const dist = this._distanceAhead(h.z, trackPos);

      // Show visual warning when hazard is approaching
      if (dist > 140 && dist < 1400 && (!warning || dist < warning.dist)) {
        warning = { name: h.name, type: h.type, dist };
      }

      // Active collision window
      if (Math.abs(dist) < 95 && this.hitCooldown <= 0) {
        const sameSurface = h.surface === null || h.surface === kart.surfaceIndex;
        if (!sameSurface) continue;

        // Disappearing / timed roads are only hazardous while phased out
        if (h.type === "disappear") {
          const isSolid = Math.sin(time * h.speed + h.phase) >= -0.2;
          if (isSolid) continue;
        }

        const laneX =
          h.type === "barrier"
            ? Math.sin(time * h.speed + h.phase) * 0.42
            : h.type === "rotor"
              ? Math.cos(time * h.speed + h.phase) * 0.38
              : h.lane || 0;

        if (Math.abs(kart.offsetX - laneX) < h.width * 0.55) {
          this.hitCooldown = 0.75;
          return { hit: true, type: h.type, name: h.name, warning };
        }
      }
    }

    return { hit: false, type: null, name: null, warning };
  }

  render(ctx, time, trackPos, warning, width, height) {
    const horizonY = Math.floor(height * 0.42);

    // 1. Render approaching hazards on the track deck
    for (const h of this.hazards) {
      const dist = this._distanceAhead(h.z, trackPos);
      if (dist <= 20 || dist > 1800) continue;

      const t = 1 - dist / 1800;
      const depth = Math.pow(t, 2.0);
      const y = horizonY + (height - horizonY) * depth;
      const halfW = 46 + (width * 0.44 - 46) * depth;

      const laneX =
        h.type === "barrier"
          ? Math.sin(time * h.speed + h.phase) * 0.42
          : h.type === "rotor"
            ? 0
            : h.lane || 0;

      const hx = width / 2 + laneX * halfW;
      const hw = h.width * halfW;
      const hh = Math.max(8, 36 * depth);

      ctx.save();
      if (h.type === "barrier") {
        ctx.fillStyle = "rgba(244, 63, 94, 0.85)";
        ctx.shadowColor = "#f43f5e";
        ctx.shadowBlur = 14;
        ctx.fillRect(hx - hw / 2, y - hh, hw, hh);
      } else if (h.type === "spikes") {
        ctx.fillStyle = "#f59e0b";
        const count = 4;
        const step = hw / count;
        ctx.beginPath();
        for (let i = 0; i < count; i += 1) {
          const sx = hx - hw / 2 + i * step;
          ctx.moveTo(sx, y);
          ctx.lineTo(sx + step / 2, y - hh * 1.1);
          ctx.lineTo(sx + step, y);
        }
        ctx.closePath();
        ctx.fill();
      } else if (h.type === "gap") {
        ctx.fillStyle = "rgba(2, 6, 23, 0.96)";
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = Math.max(1.5, 3 * depth);
        ctx.fillRect(hx - hw / 2, y - hh * 0.5, hw, hh * 0.9);
        ctx.strokeRect(hx - hw / 2, y - hh * 0.5, hw, hh * 0.9);
      } else if (h.type === "disappear") {
        const isSolid = Math.sin(time * h.speed + h.phase) >= -0.2;
        if (isSolid) {
          ctx.fillStyle = "rgba(16, 185, 129, 0.35)";
          ctx.strokeStyle = "#10b981";
        } else {
          ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
          ctx.strokeStyle = "#f43f5e";
          ctx.setLineDash([6, 4]);
        }
        ctx.lineWidth = Math.max(1.5, 3 * depth);
        ctx.fillRect(hx - hw / 2, y - hh * 0.45, hw, hh * 0.85);
        ctx.strokeRect(hx - hw / 2, y - hh * 0.45, hw, hh * 0.85);
        ctx.setLineDash([]);
      } else if (h.type === "rotor") {
        const angle = time * h.speed + h.phase;
        ctx.translate(hx, y - hh * 0.6);
        ctx.rotate(angle);
        ctx.fillStyle = "#fb7185";
        ctx.shadowColor = "#f43f5e";
        ctx.shadowBlur = 14;
        ctx.fillRect(-hw * 0.65, -Math.max(3, 6 * depth), hw * 1.3, Math.max(6, 12 * depth));
      }
      ctx.restore();
    }

    // 2. Render visual warning indicator for upcoming hazard
    if (warning) {
      const pulse = 0.65 + 0.35 * Math.sin(time * 16);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "rgba(244, 63, 94, 0.22)";
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2;
      const bw = 270;
      const bh = 32;
      const bx = width / 2 - bw / 2;
      const by = height - 108;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fecdd3";
      ctx.font = "800 12px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`⚠ ${warning.name} — SWITCH!`, width / 2, by + bh / 2);
      ctx.restore();
    }
  }
}
