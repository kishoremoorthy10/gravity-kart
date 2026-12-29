import { CONFIG } from "../config.js";

/**
 * Challenging multi-segment futuristic racing track with:
 * - Sweeping corners, chicanes, and S-curves
 * - Split alternate racing routes (dual lanes with center divider)
 * - Gravity-switch platforms & overhead gate arches
 * - Boost pads and clear safe-driving road boundaries
 * - Live top-down mini-map showing the full circuit layout
 */
export class TrackEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.horizonY = Math.floor(height * CONFIG.ENVIRONMENT.horizonRatio);

    this.stars = this._createStars(CONFIG.ENVIRONMENT.starCount);
    this.skyline = this._createSkyline();

    // Circuit segment definition (160 segments = 1 full lap)
    this.segmentLength = 120;
    this.segments = this._buildCircuit();
    this.trackLength = this.segments.length * this.segmentLength;

    this.position = 0; // Distance along track (world units)
    this.currentLap = 1;
    this.totalLaps = 3;
    this.finished = false;
    this.boostCooldown = 0;
    this.level = 1;

    // Clean corner & score tracking
    this.score = 0;
    this.cleanStreak = 0;
    this.currentSectionHadCollision = false;
    this.lastSectionId = -1;
    this.cornerBonusFlash = 0;
    this.activeRoute = "SAFE"; // "SAFE" | "SHORTCUT" | "RISKY CEILING"
  }

  _buildCircuit() {
    const segs = [];
    let sectionCounter = 0;
    const pushSection = (count, props) => {
      const sectionId = sectionCounter;
      sectionCounter += 1;
      for (let i = 0; i < count; i += 1) {
        segs.push({
          sectionId,
          curve: props.curve || 0,
          widthScale: props.widthScale || 1.0,
          split: Boolean(props.split),
          gravityZone: props.gravityZone || "any", // "any" | "normal" | "inverted"
          targetSurface: props.targetSurface ?? null, // 0 floor, 1 right wall, 2 ceiling, 3 left wall
          platform: Boolean(props.platform),
          boost: props.boost ? i % 4 === 0 : false,
          gate: Boolean(props.gate && i === 0),
          isCorner: Math.abs(props.curve || 0) >= 0.45,
          label: props.label || "",
        });
      }
    };

    // Start straight
    pushSection(16, { curve: 0, widthScale: 1.05, boost: true, targetSurface: 0 });
    // Sharp Turn 1: Vertical Right Wall
    pushSection(20, {
      curve: 0.9,
      widthScale: 0.94,
      platform: true,
      gravityZone: "inverted",
      targetSurface: 1,
      gate: true,
      label: "RIGHT WALL TURN",
    });
    // Split alternate route #1 (Left: Safe Wide | Right: Tight Boost Shortcut)
    pushSection(24, {
      curve: 0,
      widthScale: 1.18,
      split: true,
      boost: true,
      gate: true,
      label: "SPLIT ROUTE",
    });
    // Sharp Chicane S-curve onto Left Wall
    pushSection(16, {
      curve: -0.95,
      widthScale: 0.9,
      gravityZone: "inverted",
      targetSurface: 3,
      gate: true,
      label: "LEFT WALL CHICANE",
    });
    pushSection(16, { curve: 0.85, widthScale: 0.9, platform: true });
    // Ceiling-driving section
    pushSection(24, {
      curve: 0.4,
      widthScale: 0.95,
      gravityZone: "inverted",
      targetSurface: 2,
      platform: true,
      gate: true,
      label: "CEILING SECTION",
    });
    // Split alternate route #2 with curve
    pushSection(20, {
      curve: -0.55,
      widthScale: 1.15,
      split: true,
      gravityZone: "any",
      boost: true,
      gate: true,
      label: "ALT PATH",
    });
    // Final fast straight back to start
    pushSection(24, {
      curve: 0,
      widthScale: 1.05,
      gravityZone: "normal",
      targetSurface: 0,
      boost: true,
      gate: true,
      label: "FLOOR SPRINT",
    });

    return segs;
  }

  setLevel(level = 1) {
    this.level = level;
    this.segments = level === 2 ? this._buildLevel2Circuit() : this._buildCircuit();
    this.trackLength = this.segments.length * this.segmentLength;
    this.reset();
  }

  _buildLevel2Circuit() {
    const segs = [];
    let sectionCounter = 0;
    const pushSection = (count, props) => {
      const sectionId = sectionCounter;
      sectionCounter += 1;
      for (let i = 0; i < count; i += 1) {
        segs.push({
          sectionId,
          curve: props.curve || 0,
          widthScale: props.widthScale || 0.85,
          split: Boolean(props.split),
          gravityZone: props.gravityZone || "any",
          targetSurface: props.targetSurface ?? null,
          platform: Boolean(props.platform),
          boost: props.boost ? i % 3 === 0 : false,
          gate: Boolean(props.gate && i === 0),
          isCorner: Math.abs(props.curve || 0) >= 0.45,
          label: props.label || "",
        });
      }
    };

    pushSection(14, { curve: 0, widthScale: 0.9, boost: true, targetSurface: 0, label: "NEBULA RUN" });
    pushSection(20, { curve: 1.15, widthScale: 0.82, platform: true, gravityZone: "inverted", targetSurface: 1, gate: true, label: "NARROW RIGHT WALL" });
    pushSection(24, { curve: -0.7, widthScale: 1.05, split: true, boost: true, gate: true, label: "SPLIT CHICANE" });
    pushSection(22, { curve: 0.95, widthScale: 0.78, platform: true, gravityZone: "inverted", targetSurface: 2, gate: true, label: "CEILING BRIDGE" });
    pushSection(20, { curve: -1.1, widthScale: 0.8, platform: true, gravityZone: "inverted", targetSurface: 3, gate: true, label: "LEFT WALL DROP" });
    pushSection(22, { curve: 0.65, widthScale: 1.02, split: true, boost: true, gate: true, label: "FINAL FORK" });
    pushSection(20, { curve: 0, widthScale: 0.92, gravityZone: "normal", targetSurface: 0, boost: true, gate: true, label: "FINISH SPRINT" });

    return segs;
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.horizonY * 0.92,
        r: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return stars;
  }

  _createSkyline() {
    const blocks = [];
    let x = 0;
    while (x < this.width) {
      const w = 28 + Math.random() * 64;
      const h = 24 + Math.random() * 110;
      const distFromCenter = Math.abs(x + w / 2 - this.width / 2) / (this.width / 2);
      const heightScale = 0.25 + distFromCenter * 0.95;
      blocks.push({
        x,
        w: w - 4,
        h: h * heightScale,
        accent: Math.random() > 0.65,
      });
      x += w;
    }
    return blocks;
  }

  reset() {
    this.position = 0;
    this.currentLap = 1;
    this.finished = false;
    this.boostCooldown = 0;
    this.score = 0;
    this.cleanStreak = 0;
    this.currentSectionHadCollision = false;
    this.lastSectionId = -1;
    this.cornerBonusFlash = 0;
  }

  recordCollision() {
    this.currentSectionHadCollision = true;
    this.cleanStreak = 0;
  }

  getSegmentAt(worldZ) {
    const idx =
      ((Math.floor(worldZ / this.segmentLength) % this.segments.length) +
        this.segments.length) %
      this.segments.length;
    return this.segments[idx];
  }

  getProgress() {
    return this.position / this.trackLength;
  }

  /**
   * Returns collision bounds & surface properties at the player's current position.
   * @param {number} offsetX Normalized lateral offset (-1..1)
   */
  getTrackState(offsetX) {
    const seg = this.getSegmentAt(this.position);
    const outerBound = 0.76 * seg.widthScale;
    const onBoost =
      seg.boost &&
      ((!seg.split && Math.abs(offsetX) < 0.22) ||
        (seg.split && offsetX > 0.34 && offsetX < 0.66));

    return {
      curve: seg.curve,
      outerBound,
      split: seg.split,
      dividerHalfWidth: 0.14,
      gravityZone: seg.gravityZone,
      platform: seg.platform,
      onBoost,
      label: seg.label,
      activeRoute: this.activeRoute,
    };
  }

  /**
   * Determines which alternate racing route the player is currently riding
   * based on track position, lane offset, and gravity orientation.
   * All routes stay synchronized and converge cleanly to the finish line.
   */
  _updateActiveRoute(surfaceIndex, offsetX) {
    const seg = this.getSegmentAt(this.position);
    if (!seg.split) {
      this.activeRoute = surfaceIndex === 2 ? "RISKY CEILING" : "SAFE";
      return;
    }

    if (surfaceIndex === 2) {
      this.activeRoute = "RISKY CEILING";
    } else if (offsetX > 0.2 || surfaceIndex === 1 || surfaceIndex === 3) {
      this.activeRoute = "SHORTCUT";
    } else {
      this.activeRoute = "SAFE";
    }
  }

  update(dt, speed, isPlaying = false, surfaceIndex = 0, offsetX = 0) {
    this.boostCooldown = Math.max(0, this.boostCooldown - dt);
    this.cornerBonusFlash = Math.max(0, this.cornerBonusFlash - dt * 1.4);
    const prevPos = this.position;
    this.position += speed * dt * 1.35;

    if (this.position >= this.trackLength) {
      this.position -= this.trackLength;
      if (prevPos > this.trackLength * 0.5 && isPlaying) {
        if (this.currentLap >= this.totalLaps) {
          this.finished = true;
        } else {
          this.currentLap += 1;
        }
      }
    } else if (this.position < 0) {
      this.position += this.trackLength;
    }

    if (isPlaying) {
      this._updateActiveRoute(surfaceIndex, offsetX);
      const seg = this.getSegmentAt(this.position);
      if (this.lastSectionId !== -1 && seg.sectionId !== this.lastSectionId) {
        if (!this.currentSectionHadCollision) {
          this.cleanStreak += 1;
          const routeBonus =
            this.activeRoute === "RISKY CEILING"
              ? 500
              : this.activeRoute === "SHORTCUT"
                ? 350
                : 250;
          this.score += routeBonus * Math.min(this.cleanStreak, 4);
          this.cornerBonusFlash = 1;
        }
        this.currentSectionHadCollision = false;
      }
      this.lastSectionId = seg.sectionId;
    }
  }

  render(ctx, time, inverted = false, kartOffsetX = 0) {
    const w = this.width;
    const h = this.height;
    const hy = this.horizonY;
    const theme = CONFIG.THEME;
    const primary = inverted ? theme.roadEdgeMagenta : theme.roadEdgeCyan;

    // 1. Sky gradient (Level 2 uses a unique violet/amber Solar Nebula palette)
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    if (this.level === 2) {
      sky.addColorStop(0, "#120624");
      sky.addColorStop(0.7, "#2e1042");
      sky.addColorStop(1, inverted ? "#4c1d2e" : "#78350f");
    } else {
      sky.addColorStop(0, theme.skyTop);
      sky.addColorStop(0.75, theme.skyMid);
      sky.addColorStop(1, inverted ? "#2a0b24" : "#0b2545");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hy + 2);

    // 2. Stars
    for (const s of this.stars) {
      const alpha = 0.35 + 0.45 * Math.sin(time * 2 + s.phase);
      ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Horizon orbital glow
    const sunGrad = ctx.createRadialGradient(w / 2, hy, 10, w / 2, hy, w * 0.34);
    sunGrad.addColorStop(0, inverted ? "rgba(244, 63, 94, 0.55)" : "rgba(56, 189, 248, 0.55)");
    sunGrad.addColorStop(0.45, inverted ? "rgba(244, 63, 94, 0.16)" : "rgba(14, 165, 233, 0.16)");
    sunGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, hy - 220, w, 240);

    // 4. Parallax skyline
    const currentSeg = this.getSegmentAt(this.position);
    const skyShift = -currentSeg.curve * 28;
    ctx.save();
    for (const b of this.skyline) {
      const bx = (b.x + skyShift + w) % w;
      ctx.fillStyle = "#060c1b";
      ctx.fillRect(bx, hy - b.h, b.w, b.h);
      if (b.accent) {
        ctx.fillStyle = inverted ? "rgba(244, 63, 94, 0.35)" : "rgba(56, 189, 248, 0.35)";
        ctx.fillRect(bx, hy - b.h, b.w, 2);
      }
    }
    ctx.restore();

    // 5. Lower cyber-void background
    const floor = ctx.createLinearGradient(0, hy, 0, h);
    floor.addColorStop(0, "#050b18");
    floor.addColorStop(1, "#02050b");
    ctx.fillStyle = floor;
    ctx.fillRect(0, hy, w, h - hy);

    // 6. Render curved pseudo-3D track segments from horizon to camera
    const visibleSegs = 28;
    const baseIdx = Math.floor(this.position / this.segmentLength);
    const segFrac = (this.position % this.segmentLength) / this.segmentLength;

    let xAccum = 0;
    let dx = 0;
    const projected = [];

    for (let i = 0; i < visibleSegs; i += 1) {
      const idx = (baseIdx + i) % this.segments.length;
      const seg = this.segments[idx];
      const t = (i - segFrac) / (visibleSegs - 1);
      const tClamped = Math.max(0, Math.min(1, 1 - t));
      const p = Math.pow(tClamped, 2.15);

      const y = hy + (h - hy) * (1 - p);
      // Wait: near segments should be at bottom (y=h) and far at top (y=hy)
      const nearT = Math.max(0, 1 - (i + 1 - segFrac) / visibleSegs);
      const depth = Math.pow(nearT, 2.1);
      const sy = hy + (h - hy) * depth;
      const halfW = (46 + (w * 0.44 - 46) * depth) * seg.widthScale;

      dx += seg.curve * 0.095;
      xAccum += dx * (1 - depth);

      projected.push({
        seg,
        y: sy,
        x: w / 2 + xAccum * 120,
        halfW,
        depth,
        idx,
      });
    }

    // Draw back-to-front (from far to near)
    for (let i = projected.length - 1; i > 0; i -= 1) {
      const far = projected[i];
      const near = projected[i - 1];
      if (near.y <= far.y) continue;

      const isAlt = near.idx % 2 === 0;
      const seg = near.seg;

      // Zone color coding for clear gravity readability
      const zoneColor =
        seg.gravityZone === "inverted"
          ? theme.roadEdgeMagenta
          : seg.gravityZone === "normal"
            ? theme.roadEdgeCyan
            : primary;

      // Road deck surface
      const roadColor =
        seg.gravityZone === "inverted"
          ? isAlt
            ? "#231024"
            : "#1b0c1c"
          : seg.platform
            ? isAlt
              ? "#0f2038"
              : "#0b182c"
            : isAlt
              ? "#0d1729"
              : "#0a1220";

      ctx.fillStyle = roadColor;
      ctx.beginPath();
      ctx.moveTo(far.x - far.halfW, far.y);
      ctx.lineTo(far.x + far.halfW, far.y);
      ctx.lineTo(near.x + near.halfW, near.y);
      ctx.lineTo(near.x - near.halfW, near.y);
      ctx.closePath();
      ctx.fill();

      // Safe driving lane edge curbs (alternating neon & slate)
      const curbWFar = far.halfW * 0.07;
      const curbWNear = near.halfW * 0.07;
      ctx.fillStyle = isAlt ? zoneColor : "rgba(15, 23, 42, 0.9)";

      // Left curb
      ctx.beginPath();
      ctx.moveTo(far.x - far.halfW - curbWFar, far.y);
      ctx.lineTo(far.x - far.halfW, far.y);
      ctx.lineTo(near.x - near.halfW, near.y);
      ctx.lineTo(near.x - near.halfW - curbWNear, near.y);
      ctx.closePath();
      ctx.fill();

      // Right curb
      ctx.beginPath();
      ctx.moveTo(far.x + far.halfW, far.y);
      ctx.lineTo(far.x + far.halfW + curbWFar, far.y);
      ctx.lineTo(near.x + near.halfW + curbWNear, near.y);
      ctx.lineTo(near.x + near.halfW, near.y);
      ctx.closePath();
      ctx.fill();

      // Split alternate route center divider island
      if (seg.split) {
        const divFar = far.halfW * 0.14;
        const divNear = near.halfW * 0.14;
        ctx.fillStyle = isAlt ? "#f59e0b" : "#1e293b";
        ctx.beginPath();
        ctx.moveTo(far.x - divFar, far.y);
        ctx.lineTo(far.x + divFar, far.y);
        ctx.lineTo(near.x + divNear, near.y);
        ctx.lineTo(near.x - divNear, near.y);
        ctx.closePath();
        ctx.fill();
      } else if (isAlt) {
        // Center lane dashed stripe
        const lwFar = Math.max(1.5, far.halfW * 0.018);
        const lwNear = Math.max(2, near.halfW * 0.018);
        ctx.fillStyle = "rgba(226, 232, 240, 0.35)";
        ctx.beginPath();
        ctx.moveTo(far.x - lwFar, far.y);
        ctx.lineTo(far.x + lwFar, far.y);
        ctx.lineTo(near.x + lwNear, near.y);
        ctx.lineTo(near.x - lwNear, near.y);
        ctx.closePath();
        ctx.fill();
      }

      // Boost pad chevrons
      if (seg.boost) {
        const bx = seg.split ? near.x + near.halfW * 0.5 : near.x;
        const bw = near.halfW * 0.18;
        const bh = Math.max(3, (near.y - far.y) * 0.7);
        ctx.strokeStyle = theme.boostPad;
        ctx.lineWidth = Math.max(1.5, 4 * near.depth);
        ctx.beginPath();
        ctx.moveTo(bx - bw, near.y);
        ctx.lineTo(bx, near.y - bh);
        ctx.lineTo(bx + bw, near.y);
        ctx.stroke();
      }

      // Overhead gravity-switch / route gate arches
      if (seg.gate) {
        const archH = near.halfW * 0.58;
        ctx.save();
        ctx.strokeStyle = zoneColor;
        ctx.lineWidth = Math.max(2, 6 * near.depth);
        ctx.shadowColor = zoneColor;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(near.x - near.halfW, near.y);
        ctx.lineTo(near.x - near.halfW, near.y - archH);
        ctx.lineTo(near.x + near.halfW, near.y - archH);
        ctx.lineTo(near.x + near.halfW, near.y);
        ctx.stroke();
        ctx.restore();

        if (seg.label && near.depth > 0.15) {
          ctx.fillStyle = "#f8fafc";
          ctx.font = `700 ${Math.max(9, Math.round(18 * near.depth))}px ui-monospace, monospace`;
          ctx.textAlign = "center";
          ctx.fillText(seg.label, near.x, near.y - archH - 8 * near.depth);
        }
      }
    }

    // 7. Crisp horizon line
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(w, hy);
    ctx.stroke();

    // 7b. Connected upper magnetic ceiling surface (for inverted gravity driving)
    if (inverted || currentSeg.gravityZone === "inverted") {
      const ceilAlpha = inverted ? 0.85 : 0.35;
      ctx.save();
      ctx.globalAlpha = ceilAlpha;
      const ceilGrad = ctx.createLinearGradient(0, 0, 0, hy * 0.72);
      ceilGrad.addColorStop(0, "rgba(35, 16, 36, 0.92)");
      ceilGrad.addColorStop(1, "rgba(244, 63, 94, 0.06)");
      ctx.fillStyle = ceilGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w / 2 + 120, hy * 0.72);
      ctx.lineTo(w / 2 - 120, hy * 0.72);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = theme.roadEdgeMagenta;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(w / 2 - 120, hy * 0.72);
      ctx.moveTo(w, 2);
      ctx.lineTo(w / 2 + 120, hy * 0.72);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Top-down mini-map showing circuit corners, split routes & player
    this._renderMiniMap(ctx, kartOffsetX, primary);
  }

  _renderMiniMap(ctx, kartOffsetX, primary) {
    const mapX = 24;
    const mapY = 104;
    const mapW = 136;
    const mapH = 104;

    ctx.save();
    ctx.fillStyle = "rgba(8, 15, 30, 0.72)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mapX, mapY, mapW, mapH, 10);
    ctx.fill();
    ctx.stroke();

    // Stylized closed loop path matching the circuit sections
    const cx = mapX + mapW / 2;
    const cy = mapY + mapH / 2 + 4;
    const pts = [
      [cx - 38, cy + 28],
      [cx + 34, cy + 28],
      [cx + 46, cy + 8],
      [cx + 28, cy - 18],
      [cx - 4, cy - 28],
      [cx - 36, cy - 16],
      [cx - 48, cy + 6],
    ];

    ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.stroke();

    // Alternate split-route indicator branch
    ctx.strokeStyle = "rgba(245, 158, 11, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 42, cy + 12);
    ctx.quadraticCurveTo(cx + 56, cy - 10, cx + 22, cy - 24);
    ctx.stroke();

    // Player dot moving smoothly along the loop
    const prog = this.getProgress();
    const total = pts.length;
    const scaled = prog * total;
    const i0 = Math.floor(scaled) % total;
    const i1 = (i0 + 1) % total;
    const f = scaled - Math.floor(scaled);
    const px = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * f + kartOffsetX * 3;
    const py = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * f;

    ctx.fillStyle = primary;
    ctx.shadowColor = primary;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
