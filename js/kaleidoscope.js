// Core kaleidoscope rendering engine using Canvas 2D

import { params, clamp } from './params.js';

let displayCanvas, ctx;
let sourceCanvas, sourceCtx;
let running = false;
let cx, cy, maxR;

export function init(canvas) {
  displayCanvas = canvas;
  ctx = displayCanvas.getContext('2d');

  sourceCanvas = document.createElement('canvas');
  sourceCtx = sourceCanvas.getContext('2d');

  resize();
  window.addEventListener('resize', resize);
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  displayCanvas.width = w * dpr;
  displayCanvas.height = h * dpr;
  displayCanvas.style.width = w + 'px';
  displayCanvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx = w / 2;
  cy = h / 2;
  maxR = Math.sqrt(cx * cx + cy * cy);
}

export function loadImage(img) {
  // Scale source image to max 1024px on longest side
  const maxDim = 1024;
  let sw = img.naturalWidth || img.width;
  let sh = img.naturalHeight || img.height;
  const scale = Math.min(maxDim / sw, maxDim / sh, 1);
  sw = Math.round(sw * scale);
  sh = Math.round(sh * scale);

  sourceCanvas.width = sw;
  sourceCanvas.height = sh;
  sourceCtx.drawImage(img, 0, 0, sw, sh);
}

export function start() {
  if (running) return;
  running = true;
  requestAnimationFrame(render);
}

export function stop() {
  running = false;
}

function render(timestamp) {
  if (!running) return;

  const N = Math.round(clamp(params.segments, 3, 24));
  const sliceAngle = (2 * Math.PI) / N;

  // Continuous animation
  params.drift += params.driftSpeed;
  // Gentle breathing offset
  params.offsetX += Math.sin(params.drift * 2.3) * 0.0002;
  params.offsetY += Math.cos(params.drift * 1.7) * 0.0002;

  const effectiveRotation = params.rotation + params.drift;

  // Source sampling
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;
  const minDim = Math.min(srcW, srcH);
  const sampleSize = minDim / clamp(params.zoom, 0.3, 3.0);
  const srcCx = srcW / 2 + clamp(params.offsetX, -1, 1) * srcW * 0.25;
  const srcCy = srcH / 2 + clamp(params.offsetY, -1, 1) * srcH * 0.25;

  // Source rect (clamped to bounds)
  let sx = srcCx - sampleSize / 2;
  let sy = srcCy - sampleSize / 2;
  sx = clamp(sx, 0, srcW - sampleSize);
  sy = clamp(sy, 0, srcH - sampleSize);
  const ss = Math.min(sampleSize, srcW - sx, srcH - sy);

  // Clear
  ctx.clearRect(0, 0, displayCanvas.width, displayCanvas.height);

  ctx.save();
  ctx.translate(cx, cy);

  const R = maxR + 10;

  for (let i = 0; i < N; i++) {
    ctx.save();
    ctx.rotate(i * sliceAngle + effectiveRotation);

    // Clip to triangular wedge
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(R * Math.cos(-sliceAngle / 2), R * Math.sin(-sliceAngle / 2));
    ctx.lineTo(R * Math.cos(sliceAngle / 2), R * Math.sin(sliceAngle / 2));
    ctx.closePath();
    ctx.clip();

    // Mirror odd slices for kaleidoscope reflection
    if (i % 2 === 1) {
      ctx.scale(1, -1);
    }

    // Draw source image sample into wedge
    ctx.drawImage(
      sourceCanvas,
      sx, sy, ss, ss,           // source rect
      -R, -R, 2 * R, 2 * R     // destination rect (fill entire area)
    );

    ctx.restore();
  }

  ctx.restore();

  requestAnimationFrame(render);
}
