import { CONFIG } from "../config.js";

/**
 * Renders the futuristic anti-gravity racing environment:
 * deep orbital sky, twinkling starfield, horizon glow, parallax skyline,
 * perspective grid ground, neon track deck, lane dividers, and boost chevrons.
 */
export class TrackEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.horizonY = Math.floor(height * CONFIG.ENVIRONMENT.horizonRatio);
    this.scrollZ = 0;
    this.stars = this._createStars(CONFIG.ENVIRONMENT.starCount);
    this.skyline = this._createSkyline();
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
      // Keep the center horizon open for the vanishing point sun/glow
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

  update(dt, speed) {
    this.scrollZ = (this.scrollZ + speed * dt * 0.004) % 1;
  }

  render(ctx, time, inverted = false) {
    const w = this.width;
    const h = this.height;
    const hy = this.horizonY;
    const theme = CONFIG.THEME;
    const primary = inverted ? theme.roadEdgeMagenta : theme.roadEdgeCyan;

    // 1. Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(0.75, theme.skyMid);
    sky.addColorStop(1, inverted ? "#2a0b24" : "#0b2545");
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

    // 4. Distant futuristic skyline silhouette
    for (const b of this.skyline) {
      ctx.fillStyle = "#060c1b";
      ctx.fillRect(b.x, hy - b.h, b.w, b.h);
      if (b.accent) {
        ctx.fillStyle = inverted ? "rgba(244, 63, 94, 0.35)" : "rgba(56, 189, 248, 0.35)";
        ctx.fillRect(b.x, hy - b.h, b.w, 2);
      }
    }

    // 5. Lower cyber-void floor
    const floor = ctx.createLinearGradient(0, hy, 0, h);
    floor.addColorStop(0, "#050b18");
    floor.addColorStop(1, "#02050b");
    ctx.fillStyle = floor;
    ctx.fillRect(0, hy, w, h - hy);

    // 6. Side perspective grid
    ctx.strokeStyle = inverted ? "rgba(244, 63, 94, 0.18)" : theme.gridLine;
    ctx.lineWidth = 1;
    const gridCount = 12;
    for (let i = -gridCount; i <= gridCount; i += 1) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * 28, hy);
      ctx.lineTo(w / 2 + i * 190, h);
      ctx.stroke();
    }

    // Horizontal scrolling grid lines
    const hLines = 14;
    for (let i = 0; i < hLines; i += 1) {
      const t = (i + this.scrollZ) / hLines;
      const y = hy + Math.pow(t, 2.2) * (h - hy);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 7. Anti-gravity track deck
    const topHalfW = 46;
    const botHalfW = w * 0.44;
    ctx.fillStyle = theme.roadBase;
    ctx.beginPath();
    ctx.moveTo(w / 2 - topHalfW, hy);
    ctx.lineTo(w / 2 + topHalfW, hy);
    ctx.lineTo(w / 2 + botHalfW, h);
    ctx.lineTo(w / 2 - botHalfW, h);
    ctx.closePath();
    ctx.fill();

    // Subtle track surface sheen
    const sheen = ctx.createLinearGradient(0, hy, 0, h);
    sheen.addColorStop(0, inverted ? "rgba(244, 63, 94, 0.12)" : "rgba(56, 189, 248, 0.12)");
    sheen.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sheen;
    ctx.fill();

    // 8. Glowing side energy barriers
    ctx.save();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 4;
    ctx.shadowColor = primary;
    ctx.shadowBlur = 16;

    ctx.beginPath();
    ctx.moveTo(w / 2 - topHalfW, hy);
    ctx.lineTo(w / 2 - botHalfW, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w / 2 + topHalfW, hy);
    ctx.lineTo(w / 2 + botHalfW, h);
    ctx.stroke();
    ctx.restore();

    // 9. Scrolling center lane dividers & boost chevrons
    const segments = 10;
    for (let i = 0; i < segments; i += 1) {
      const t0 = (i + this.scrollZ) / segments;
      const t1 = Math.min(1, t0 + 0.045);
      const y0 = hy + Math.pow(t0, 2.2) * (h - hy);
      const y1 = hy + Math.pow(t1, 2.2) * (h - hy);

      const widthAt = (t) => 2 + Math.pow(t, 2.0) * 10;
      const alpha = Math.min(1, t0 * 1.4);

      ctx.fillStyle = inverted
        ? `rgba(244, 63, 94, ${(alpha * 0.65).toFixed(2)})`
        : `rgba(56, 189, 248, ${(alpha * 0.65).toFixed(2)})`;

      const w0 = widthAt(t0) / 2;
      const w1 = widthAt(t1) / 2;
      ctx.beginPath();
      ctx.moveTo(w / 2 - w0, y0);
      ctx.lineTo(w / 2 + w0, y0);
      ctx.lineTo(w / 2 + w1, y1);
      ctx.lineTo(w / 2 - w1, y1);
      ctx.closePath();
      ctx.fill();

      // Periodic chevron boost markers
      if (i % 3 === 0) {
        const halfRoad0 = topHalfW + (botHalfW - topHalfW) * Math.pow(t0, 2.2);
        const chevW = halfRoad0 * 0.24;
        const chevH = 6 + t0 * 18;
        ctx.strokeStyle = inverted
          ? `rgba(251, 191, 36, ${(alpha * 0.7).toFixed(2)})`
          : `rgba(34, 211, 238, ${(alpha * 0.7).toFixed(2)})`;
        ctx.lineWidth = 2 + t0 * 2.5;
        ctx.beginPath();
        ctx.moveTo(w / 2 - chevW, y0 + chevH);
        ctx.lineTo(w / 2, y0);
        ctx.lineTo(w / 2 + chevW, y0 + chevH);
        ctx.stroke();
      }
    }

    // 10. Crisp horizon line
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(w, hy);
    ctx.stroke();
  }
}
