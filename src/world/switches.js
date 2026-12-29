/**
 * Secondary environmental switches for Level 2.
 * Each switch requires matching the target gravity surface to activate
 * connected bridges, elevated platforms, and track sections.
 */
export class EnvironmentSwitchManager {
  constructor(trackLength) {
    this.trackLength = trackLength;
    this.switches = this._createSwitches();
    this.activeToast = "";
    this.toastTimer = 0;
  }

  _createSwitches() {
    return [
      { id: "sw-bridge", label: "BRIDGE SWITCH", target: "BRIDGE ACTIVATED!", z: 4200, surface: 1, activated: false },
      { id: "sw-platform", label: "CEILING SWITCH", target: "PLATFORM ONLINE!", z: 8200, surface: 2, activated: false },
      { id: "sw-gate", label: "FINAL SWITCH", target: "FINISH TRACK OPEN!", z: 12800, surface: 3, activated: false },
    ];
  }

  reset(trackLength = this.trackLength) {
    this.trackLength = trackLength;
    this.switches = this._createSwitches();
    this.activeToast = "";
    this.toastTimer = 0;
  }

  _distanceAhead(z, trackPos) {
    let diff = z - trackPos;
    if (diff < -this.trackLength * 0.5) diff += this.trackLength;
    if (diff > this.trackLength * 0.5) diff -= this.trackLength;
    return diff;
  }

  update(dt, trackPos, surfaceIndex) {
    this.toastTimer = Math.max(0, this.toastTimer - dt);
    if (this.toastTimer <= 0) this.activeToast = "";

    let bonus = 0;
    for (const sw of this.switches) {
      if (sw.activated) continue;
      const dist = this._distanceAhead(sw.z, trackPos);
      if (Math.abs(dist) < 160 && surfaceIndex === sw.surface) {
        sw.activated = true;
        this.activeToast = sw.target;
        this.toastTimer = 2.4;
        bonus += 300;
      }
    }
    return bonus;
  }

  render(ctx, time, trackPos, width, height) {
    const horizonY = Math.floor(height * 0.42);

    // Draw approaching switch beacons on the track
    for (const sw of this.switches) {
      if (sw.activated) continue;
      const dist = this._distanceAhead(sw.z, trackPos);
      if (dist <= 20 || dist > 1600) continue;

      const t = 1 - dist / 1600;
      const depth = Math.pow(t, 2.0);
      const y = horizonY + (height - horizonY) * depth;
      const pulse = 0.7 + 0.3 * Math.sin(time * 12);

      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#10b981";
      ctx.shadowColor = "#10b981";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(width / 2, y - 16 * depth, Math.max(6, 18 * depth), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Activation confirmation toast
    if (this.activeToast && this.toastTimer > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(16, 185, 129, 0.25)";
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2;
      const bw = 240;
      const bh = 32;
      const bx = width / 2 - bw / 2;
      const by = 136;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#d1fae5";
      ctx.font = "800 12px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.activeToast, width / 2, by + bh / 2);
      ctx.restore();
    }
  }
}
