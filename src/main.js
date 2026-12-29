import { GravityKartGame } from "./game.js";

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("Gravity Kart canvas element (#game-canvas) not found.");
  }

  const game = new GravityKartGame(canvas);
  game.init();
});
