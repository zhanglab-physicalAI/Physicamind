// Home page film. Some in-app browsers block muted autoplay or cannot load the video.
// There, the same film plays on a canvas from sprite sheets of sampled frames.
import { url } from '../lib/url';
import { reducedMotion } from '../lib/canvas.js';

// The film ends with the die seated in its package. The video file runs on into a test
// scene on a circuit board, which the site does not show.
const duration = 25.9;     // seconds
const startupLimit = 1400; // ms to wait for the video before using the frames

// Layout of assets/film-sequence-<n>.webp
const framesPerSecond = 15, framesPerSheet = 30, sheetColumns = 6;
const lastFrame = duration * framesPerSecond - 1;
const lastSheet = Math.floor(lastFrame / framesPerSheet);

const hero = document.querySelector('.hero');
const video = hero.querySelector('video');
const canvas = hero.querySelector('canvas');
const ctx = canvas.getContext('2d');
const sheets = new Map();

let elapsed = 0, visible = false, playing = false, finished = false;
let useFrames = false, drawnFrame = -1;
let request = 0, lastTick = 0, startupTimer = 0;

function setElapsed(seconds) {
  elapsed = Math.min(duration, seconds);
}

function finish() {
  setElapsed(duration);
  finished = true;
  sync();
}

function loadSheet(number) {
  if (!sheets.has(number)) {
    const image = new Image();
    image.addEventListener('load', drawFrame);
    image.src = url(`assets/film-sequence-${number}.webp`);
    sheets.set(number, image);
  }
  return sheets.get(number);
}

function drawFrame() {
  const frame = Math.min(lastFrame, Math.floor(elapsed * framesPerSecond));
  if (frame === drawnFrame) return;
  const number = Math.floor(frame / framesPerSheet), cell = frame % framesPerSheet;
  const sheet = loadSheet(number);
  if (!sheet.complete || !sheet.naturalWidth) return;
  const { width, height } = canvas;
  const x = cell % sheetColumns * width, y = Math.floor(cell / sheetColumns) * height;
  ctx.drawImage(sheet, x, y, width, height, 0, 0, width, height);
  canvas.hidden = false;
  drawnFrame = frame;
  // Load the next sheet halfway through this one. Drop the others, which are large in memory.
  const next = Math.min(number + 1, lastSheet);
  if (cell >= framesPerSheet / 2) loadSheet(next);
  for (const key of sheets.keys()) if (key !== number && key !== next) sheets.delete(key);
}

function tick(now) {
  if (lastTick) setElapsed(elapsed + (now - lastTick) / 1000);
  lastTick = now;
  drawFrame();
  if (elapsed >= duration) finish();
  else request = requestAnimationFrame(tick);
}

// Stops the video at the end of the shown part, within one display frame.
function watchVideo() {
  if (!playing || useFrames) return;
  if (video.currentTime >= duration) {
    video.pause();
    finish();
  } else {
    request = requestAnimationFrame(watchVideo);
  }
}

function switchToFrames() {
  if (useFrames) return;
  clearTimeout(startupTimer);
  useFrames = true;
  video.pause();
  video.hidden = true;
  drawFrame();
  if (playing) request = requestAnimationFrame(tick);
}

// Starts or stops the film to match what the visitor can see.
function sync() {
  const play = visible && !finished && !document.hidden && !reducedMotion.matches;
  if (play === playing) return;
  playing = play;
  clearTimeout(startupTimer);
  cancelAnimationFrame(request);
  lastTick = 0;
  if (!play) {
    video.pause();
  } else if (useFrames) {
    request = requestAnimationFrame(tick);
  } else {
    request = requestAnimationFrame(watchVideo);
    video.play().catch(error => {
      if (playing && error.name !== 'AbortError') switchToFrames();
    });
    startupTimer = setTimeout(() => {
      if (video.paused || video.readyState < 2) switchToFrames();
    }, startupLimit);
  }
}

video.addEventListener('playing', () => clearTimeout(startupTimer));
video.addEventListener('timeupdate', () => { if (!useFrames) setElapsed(video.currentTime); });
video.addEventListener('error', switchToFrames);

new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(hero);
document.addEventListener('visibilitychange', sync);
reducedMotion.addEventListener('change', sync);
