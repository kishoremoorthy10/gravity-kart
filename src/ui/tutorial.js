/**
 * Interactive Level 1 Tutorial controller.
 * Guides players step-by-step through acceleration, steering,
 * gravity switching (walls & ceiling), and safe practice.
 */
export class TutorialController {
  constructor() {
    this.steps = [
      {
        id: "move",
        title: "STEP 1 / 4 — DRIVE & STEER",
        hint: "Hold W / ↑ to accelerate and A / D (← / →) to steer safely.",
        isComplete: (state) => state.speed > 240 && Math.abs(state.offsetX) > 0.12,
      },
      {
        id: "wall",
        title: "STEP 2 / 4 — WALL GRAVITY",
        hint: "Press Space or E to switch gravity onto the RIGHT WALL.",
        isComplete: (state) => state.surfaceIndex !== 0,
      },
      {
        id: "ceiling",
        title: "STEP 3 / 4 — CEILING FLIP",
        hint: "Switch to the CEILING (surface 3) to glide above floor barriers.",
        isComplete: (state) => state.surfaceIndex === 2,
      },
      {
        id: "practice",
        title: "STEP 4 / 4 — READY TO RACE",
        hint: "Use Space / E / Q anytime to rotate between floor, walls, and ceiling.",
        isComplete: (state) => state.elapsedInStep > 5.0,
      },
    ];

    this.stepIndex = 0;
    this.elapsedInStep = 0;
    this.completed = false;

    this.banner = document.getElementById("tutorial-banner");
    this.titleEl = document.getElementById("tutorial-title");
    this.hintEl = document.getElementById("tutorial-hint");
  }

  reset() {
    this.stepIndex = 0;
    this.elapsedInStep = 0;
    this.completed = false;
    this._render();
  }

  hide() {
    this.banner?.classList.add("hidden");
  }

  show() {
    if (!this.completed) {
      this.banner?.classList.remove("hidden");
      this._render();
    }
  }

  update(dt, state) {
    if (this.completed) return;

    const current = this.steps[this.stepIndex];
    this.elapsedInStep += dt;

    if (current.isComplete({ ...state, elapsedInStep: this.elapsedInStep })) {
      this.stepIndex += 1;
      this.elapsedInStep = 0;
      if (this.stepIndex >= this.steps.length) {
        this.completed = true;
        this.hide();
        return;
      }
      this._render();
    }
  }

  _render() {
    if (!this.banner || !this.titleEl || !this.hintEl) return;
    const current = this.steps[this.stepIndex];
    if (!current) {
      this.hide();
      return;
    }
    this.titleEl.textContent = current.title;
    this.hintEl.textContent = current.hint;
  }
}
