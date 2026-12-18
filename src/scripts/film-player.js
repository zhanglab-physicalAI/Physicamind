import { url } from '../lib/url';

// The home film loops on its first part: silicon crystal, wafer and chip layout. The file runs on
// into a leaded package, wire bonding, a probe station and a circuit board, which the site does not
// show (see AGENTS.md, current IC technology). Each scene has a still for reduced motion.
(() => {
  "use strict";
  const video = document.querySelector("#ambient");
  const still = document.querySelector("#process-still");
  const hero = video.closest(".hero");
  const end = 14.3;   // seconds: the last frame of the chip layout
  const fade = .6;    // seconds of fade at each end of the loop
  const scenes = [
    { name: "crystal", start: 0, still: 0 },
    { name: "wafer", start: 5, still: 7 },
    { name: "layout", start: 11, still: 12 }
  ];
  let visible = true, request = 0, active = scenes[0];

  function select(scene) {
    if (scene === active) return;
    active = scene;
    hero.dataset.scene = scene.name;
  }
  // Each frame: frame the current scene, fade near the loop ends and jump back at the end.
  function track() {
    const time = video.currentTime;
    if (time >= end) {
      video.currentTime = 0;
    } else if (!video.seeking && !video.hidden) {
      select(scenes.findLast(scene => scene.start <= time) || scenes[0]);
    }
    video.style.opacity = Math.max(0, Math.min(1, time / fade, (end - time) / fade)).toFixed(3);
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
  // Also loop when frames are throttled and track() runs late.
  video.addEventListener("timeupdate", () => { if (video.currentTime >= end) video.currentTime = 0; });
  video.addEventListener("error", () => poster(active));

  function selectLinkedChapter() {
    const scene = scenes.find(item => item.name === location.hash.slice(1).toLowerCase());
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
  window.addEventListener("motionchange", sync);
  document.addEventListener("visibilitychange", sync);
  sync();
})();
