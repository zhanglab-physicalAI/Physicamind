// Share motion preferences across pages, including the local Technology control.
const preference = matchMedia("(prefers-reduced-motion: reduce)");
const toggle = document.createElement("button");
toggle.type = "button";
toggle.className = "motion-control";
toggle.innerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 20 20"><path d="M6 4v12M14 4v12"/><path d="M5 3l11 7-11 7Z"/></svg>';
document.querySelector('.mobile-nav-button').before(toggle);
const motionControls = [toggle];
const instrument = document.querySelector(".instrument");
if (instrument) {
  const localToggle = toggle.cloneNode(true);
  instrument.append(localToggle);
  motionControls.push(localToggle);
}
let manual = null;
const saved = () => {
  try { return sessionStorage.getItem("pm-motion"); } catch { return null; }
};
if (!preference.matches && saved() === "paused") manual = "paused";
function applyMotion() {
  const mode = manual || (preference.matches ? "paused" : "playing");
  document.documentElement.dataset.motion = mode;
  motionControls.forEach(button => {
    button.title = mode === "playing" ? "Pause animations" : "Play animations";
    button.setAttribute("aria-label",button.title);
  });
  window.dispatchEvent(new Event("motionchange"));
}
function setMotion(value) {
  manual = value;
  try { sessionStorage.setItem("pm-motion",value); } catch {}
  applyMotion();
}
motionControls.forEach(button => button.addEventListener("click", () =>
  setMotion(document.documentElement.dataset.motion === "playing" ? "paused" : "playing")
));
preference.addEventListener("change", () => { manual = null; applyMotion(); });
window.addEventListener("pageshow", e => {
  if (e.persisted && !preference.matches) manual = saved();
  applyMotion();
});
document.querySelectorAll("#architecture-replay").forEach(button => {
  button.addEventListener("click", () => setMotion("playing"));
});
applyMotion();
document.documentElement.dataset.entrance = document.documentElement.dataset.motion;
