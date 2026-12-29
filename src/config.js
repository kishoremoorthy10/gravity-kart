/**
 * Central configuration for Gravity Kart.
 * Keep visual tokens, virtual resolution, and tuning values here
 * so later phases (physics, tracks, AI, audio) share one source of truth.
 */
export const CONFIG = {
  // Logical drawing coordinates; CanvasScaler fits this crisply into any screen
  VIRTUAL_WIDTH: 1280,
  VIRTUAL_HEIGHT: 720,

  // Fixed-cap simulation delta (seconds) to avoid physics spikes on tab switch
  MAX_DELTA: 0.05,

  // Visual theme tokens (futuristic cyber-orbital palette)
  THEME: {
    skyTop: "#03060e",
    skyMid: "#0a1630",
    horizonGlow: "#0ea5e9",
    horizonAccent: "#f43f5e",
    gridLine: "rgba(56, 189, 248, 0.22)",
    roadBase: "#0c1424",
    roadStripe: "rgba(56, 189, 248, 0.55)",
    roadEdgeCyan: "#38bdf8",
    roadEdgeMagenta: "#f43f5e",
    boostPad: "#22d3ee",
    kartBody: "#e2e8f0",
    kartAccent: "#38bdf8",
    kartInverted: "#f43f5e",
  },

  // Initial environment & kart defaults (expanded in Phase 2+)
  ENVIRONMENT: {
    horizonRatio: 0.42,
    starCount: 70,
    cruiseSpeed: 280, // Visual scroll speed during idle/preview/cruise
    maxSpeed: 520,
    boostSpeed: 760,
  },
};
