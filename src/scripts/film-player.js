import { url } from '../lib/url';

// Each scene has a matching still for reduced motion or unseekable media.
(() => {
  "use strict";
  const video = document.querySelector("#ambient");
  const still = document.querySelector("#process-still");
  const hero = video.closest(".hero");
  // The film still supports direct scene links, including reduced-motion stills.
  const scenes = [
    { name: "crystal", start: 0, still: 0 },
    { name: "wafer", start: 5, still: 7 },
    { name: "layout", start: 11, still: 12 },
    { name: "assembly", start: 14.4, still: 15 },
    { name: "bonding", start: 18, still: 19 },
    { name: "station", start: 22.4, still: 23 },
    { name: "test", start: 25.6, still: 27 },
    { name: "pcb", start: 29.4, still: 35 }
  ];
  let visible = true, request = 0, active = scenes[0];

  function select(scene) {
    if (scene === active) return;
    active = scene;
    hero.dataset.scene = scene.name;
  }
  // Switch framing at the film cuts without updating the DOM between them.
  function track() {
    if (!video.seeking && !video.hidden) {
      select(scenes.findLast(scene => scene.start <= video.currentTime) || scenes[0]);
    }
    if (!video.paused) request = requestAnimationFrame(track);
  }
  function poster(scene) {
    select(scene);
    still.src = url('assets/process-' + scene.still + '.webp');
    video.hidden = true;
    still.hidden = false;
  }
  function mayPlay() {
    return visible && !document.hidden && document.documentElement.dataset.motion === "playing";
  }
  function canSeek(time) {
    for (let j=0; j<video.seekable.length; j++) {
      if (time >= video.seekable.start(j) && time <= video.seekable.end(j)) return true;
    }
    return time === 0;
  }
  function sync() {
    if (!mayPlay()) { video.pause(); return; }
    if (!video.getAttribute("src")) {
      video.muted = true;
      video.src = video.dataset.src;
    }
    if (!still.hidden) {
      const at = active.start;
      video.currentTime = !video.readyState || canSeek(at) ? at : 0;
    }
    video.play().catch(error => {
      if (error.name !== "AbortError" && mayPlay()) poster(active);
    });
  }
  video.addEventListener("playing", () => {
    if (!mayPlay()) { video.pause(); return; }
    still.hidden = true;
    video.hidden = false;
    cancelAnimationFrame(request);
    track();
  });
  video.addEventListener("pause", () => cancelAnimationFrame(request));
  video.addEventListener("error", () => poster(active));

  function selectLinkedChapter() {
    const hash = location.hash.slice(1).toLowerCase();
    const aliases = { die: "assembly", package: "assembly", testing: "test" };
    const scene = scenes.find(item => item.name === (aliases[hash] || hash));
    if (!scene) return;
    if (!mayPlay() || !video.readyState || !canSeek(scene.start)) {
      // Keep a non-seekable film on its linked still without pausing other pages.
      video.pause();
      poster(scene);
      return;
    }
    select(scene);
    video.currentTime = scene.start;
    if (video.paused) sync();
  }
  window.addEventListener("hashchange", selectLinkedChapter);
  selectLinkedChapter();
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(video.parentElement);
  window.addEventListener("motionchange",sync);
  document.addEventListener("visibilitychange",sync);
  sync();
})();
