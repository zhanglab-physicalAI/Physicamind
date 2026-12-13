// If a webview blocks muted autoplay, play sampled frames from the same sequence.
(() => {
  "use strict";

  const hero = document.querySelector(".hero");
  const video = document.getElementById("ambient");
  const canvas = document.getElementById("film-frames");
  const context = canvas.getContext("2d");
  const scenes = [
    { name: "crystal", start: 0 },
    { name: "wafer", start: 5 },
    { name: "layout", start: 11 },
    { name: "assembly", start: 15 },
    { name: "testing", start: 26 }
  ];
  const duration = 34;
  const samplesPerSecond = 15;
  const sheetColumns = 6;
  const samplesPerSheet = 30;
  const sheetCount = Math.ceil(duration * samplesPerSecond / samplesPerSheet);
  const sheets = new Map();
  // Deploy base path, taken from the video URL the page renders (works under /<repo>/).
  const frameBase = video.dataset.src.replace(/assets\/[^/]*$/, "");

  let elapsed = 0;
  let previousSample = -1;
  let running = false;
  let finished = false;
  let visible = true;
  let fallback = false;
  let lastTime = null;
  let animation = 0;
  let startupTimer = 0;
  let pendingSeek = null;
  let seekTimer = 0;

  function markChapter() {
    let index = 0;
    while (index + 1 < scenes.length && scenes[index + 1].start <= elapsed) index++;
    if (hero.dataset.scene !== scenes[index].name) hero.dataset.scene = scenes[index].name;
  }
  function sheetAt(number) {
    if (!sheets.has(number)) {
      const image = new Image();
      sheets.set(number, image);
      image.addEventListener("load", drawSample);
      image.src = frameBase + "assets/film-sequence-" + number + ".webp";
    }
    return sheets.get(number);
  }
  function drawSample() {
    const index = Math.min(duration * samplesPerSecond - 1, Math.floor(elapsed * samplesPerSecond));
    if (index === previousSample) return;
    const group = Math.floor(index / samplesPerSheet);
    const image = sheetAt(group);
    if (!image.complete || !image.naturalWidth) return;
    const cell = index % samplesPerSheet;
    const w = canvas.width, h = canvas.height;
    context.drawImage(image, (cell % sheetColumns) * w, Math.floor(cell / sheetColumns) * h, w, h, 0, 0, w, h);
    canvas.hidden = false;
    previousSample = index;
    const next = Math.min(group + 1, sheetCount - 1);
    if (cell >= samplesPerSheet - samplesPerSecond) sheetAt(next);
    for (const key of sheets.keys()) {
      if (key !== group && key !== next) sheets.delete(key);
    }
  }
  function tick(now) {
    if (!running || !fallback) return;
    if (lastTime !== null) elapsed = Math.min(duration, elapsed + (now - lastTime) / 1000);
    lastTime = now;
    drawSample();
    markChapter();
    if (elapsed >= duration) { endSequence(); return; }
    animation = requestAnimationFrame(tick);
  }
  function endSequence() {
    elapsed = duration;
    finished = true;
    markChapter();
    sync();
  }
  function switchToFrames() {
    if (!context || fallback) return;
    clearTimeout(startupTimer);
    clearTimeout(seekTimer);
    pendingSeek = null;
    fallback = true;
    hero.dataset.transport = "frames";
    video.pause();
    video.hidden = true;
    drawSample();
    lastTime = null;
    if (running) animation = requestAnimationFrame(tick);
  }
  function attachVideo() {
    if (video.getAttribute("src")) return;
    video.muted = true;
    video.src = video.canPlayType('video/mp4; codecs="avc1.42E01E"') ? video.dataset.src : video.dataset.srcWebm;
  }
  function sync() {
    const play = !finished && document.documentElement.dataset.motion === "playing" && visible && !document.hidden;
    if (play === running) return;
    running = play;
    clearTimeout(startupTimer);
    cancelAnimationFrame(animation);
    lastTime = null;
    if (!play) { video.pause(); return; }
    if (fallback) { animation = requestAnimationFrame(tick); return; }
    attachVideo();
    video.play().catch(error => {
      if (running && error.name !== "AbortError") switchToFrames();
    });
    startupTimer = setTimeout(() => {
      if (running && (video.paused || video.readyState < 2)) switchToFrames();
    }, 1400);
  }

  video.addEventListener("playing", () => {
    if (fallback) return;
    clearTimeout(startupTimer);
    hero.dataset.transport = "video";
  });
  video.addEventListener("error", switchToFrames);
  video.addEventListener("ended", endSequence);
  video.addEventListener("timeupdate", () => {
    if (fallback || pendingSeek !== null) return;
    elapsed = video.currentTime;
    markChapter();
  });
  function seekToChapter() {
    if (pendingSeek === null) return;
    // Some static hosts deliver an entire video, but cannot seek to a byte
    // range. Keep chapter jumps functional when the browser clamps the seek.
    let seekable = false;
    for (let i = 0; i < video.seekable.length; i++) {
      if (video.seekable.start(i) <= pendingSeek && pendingSeek <= video.seekable.end(i)) {
        seekable = true;
        break;
      }
    }
    if (!seekable) {
      switchToFrames();
      return;
    }
    video.currentTime = pendingSeek;
    clearTimeout(seekTimer);
    seekTimer = setTimeout(checkSeek, 650);
  }
  function checkSeek() {
    if (pendingSeek === null) return;
    clearTimeout(seekTimer);
    if (Math.abs(video.currentTime - pendingSeek) > 1) switchToFrames();
    else pendingSeek = null;
  }
  video.addEventListener("loadeddata", seekToChapter);
  video.addEventListener("seeked", () => {
    if (!video.seeking) checkSeek();
  });
  function selectLinkedChapter() {
    const hash = location.hash.slice(1).toLowerCase();
    const name = hash === "die" || hash === "package" ? "assembly" : hash;
    const scene = scenes.find(item => item.name === name);
    if (!scene) return;
    finished = false;
    elapsed = scene.start;
    lastTime = null;
    markChapter();
    if (fallback) {
      drawSample();
    } else if (document.documentElement.dataset.motion === "paused" && !video.getAttribute("src")) {
      switchToFrames();
    } else {
      attachVideo();
      pendingSeek = elapsed;
      if (video.readyState >= 2) seekToChapter();
    }
    sync();
  }
  window.addEventListener("hashchange", selectLinkedChapter);

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(hero);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("motionchange", sync);
  markChapter();
  selectLinkedChapter();
  sync();
})();
