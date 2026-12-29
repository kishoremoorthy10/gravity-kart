# Gravity Kart — Development Roadmap

## Phase 1: Core Engine & Visual Foundation ✅
- Responsive, DPI-aware HTML5 Canvas scaler (`src/engine/canvas.js`)
- Clamped-delta `requestAnimationFrame` loop with FPS tracking (`src/engine/loop.js`)
- Modular keyboard input handler (`src/engine/input.js`)
- Futuristic anti-gravity track environment & skybox (`src/world/track.js`)
- Hover-kart placeholder entity with gravity polarity toggle (`src/world/kart.js`)
- State machine (`title` → `playing` → `paused`) and minimal DOM HUD (`src/game.js`, `src/ui/hud.js`)

## Phase 2: Kart Physics & Gravity Mechanics
- Acceleration, drag, braking, drift/boost charging, and lateral grip tuning
- Gravity flip gameplay mechanics (inverted lanes, ceiling/floor track swaps, cooldown gauge)
- Hitbox & barrier bounce physics along track edges

## Phase 3: Track Splines, Curves & Interactive Elements
- Parametric road segments with horizontal curves and elevation hills
- Boost pads, gravity gates, obstacles, and energy pickups
- Checkpoints and lap counter progression

## Phase 4: AI Opponents & Race Systems
- AI racer entities with lane-switching and rubber-banding
- Race countdown (`3-2-1-GO`), position ranking, lap timer, and finish/results overlay
- Track selector (multiple futuristic environments)

## Phase 5: Audio, Particles & Polish
- Procedural Web Audio engine hum, boost whoosh, gravity flip SFX, and synth soundtrack
- Speed lines, thruster particle trails, screen shake, and boost FOV effect
- Touch/mobile controls and localStorage best-time persistence
