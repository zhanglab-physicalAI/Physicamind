// Animations play and loop on their own. Only the visitor's reduced-motion setting stops them.
// Scripts read html[data-motion] and listen for "motionchange".
const preference = matchMedia("(prefers-reduced-motion: reduce)");
function applyMotion() {
  document.documentElement.dataset.motion = preference.matches ? "paused" : "playing";
  window.dispatchEvent(new Event("motionchange"));
}
preference.addEventListener("change", applyMotion);
window.addEventListener("pageshow", applyMotion);
applyMotion();
document.documentElement.dataset.entrance = document.documentElement.dataset.motion;
