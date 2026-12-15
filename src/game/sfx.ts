import { autoPound, mixingMotion, playHit, playKitchen, tone } from "./soundManager";
export { stopEffects as silence, disposeSound as disposeAudio } from "./soundManager";

let nextStir = 0;
const strike = () => tone(165 + Math.random() * 45, .085);

export function kitchenSound(key: string, combo = 0) {
  switch (key) {
    case "pound":
      autoPound(() => tone(190, .085));
      if (combo) {
        const pitch = 390 * 2 ** (Math.min(combo, 8) / 12);
        tone(pitch, .029, true, .23);
        tone(pitch * 2 ** (4/12), .029, true, .36);
      }
      break;
    case "strike":
      if (!playHit()) strike();
      break;
    case "stir":
      if (!mixingMotion() && performance.now() >= nextStir) {
        nextStir = performance.now() + 120;
        tone(310 + Math.random() * 90, .012);
      }
      break;
    case "plate":
      if (!playKitchen(key)) tone(1080, .035);
      break;
    case "chili":
    case "peanut":
      if (!playKitchen(key)) tone(key === "chili" ? 820 : 580, .035);
      break;
    default:
      tone(390, .035);
  }
}
