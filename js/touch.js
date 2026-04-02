// Touch and pointer event handling for kaleidoscope interaction

import { params, clamp } from './params.js';

const pointers = new Map();
let lastSingleX = 0, lastSingleY = 0;
let lastPinchDist = 0;
let lastPinchAngle = 0;
let velocityX = 0, velocityY = 0;
let lastMoveTime = 0;
let tapStart = 0;
let tapStartX = 0, tapStartY = 0;
let animFrameId = null;

const SEGMENT_PRESETS = [6, 8, 10, 12, 16, 24];
let currentPresetIndex = 0;

export function init(element) {
  element.addEventListener('pointerdown', onPointerDown, { passive: false });
  element.addEventListener('pointermove', onPointerMove, { passive: false });
  element.addEventListener('pointerup', onPointerUp, { passive: false });
  element.addEventListener('pointercancel', onPointerUp, { passive: false });

  // Start inertia loop
  animFrameId = requestAnimationFrame(inertiaLoop);
}

function onPointerDown(e) {
  e.preventDefault();
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size === 1) {
    lastSingleX = e.clientX;
    lastSingleY = e.clientY;
    velocityX = 0;
    velocityY = 0;
    tapStart = performance.now();
    tapStartX = e.clientX;
    tapStartY = e.clientY;
  }

  if (pointers.size === 2) {
    const pts = [...pointers.values()];
    lastPinchDist = dist(pts[0], pts[1]);
    lastPinchAngle = angle(pts[0], pts[1]);
  }
}

function onPointerMove(e) {
  e.preventDefault();
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size === 1) {
    // Single finger: rotation + offset
    const dx = e.clientX - lastSingleX;
    const dy = e.clientY - lastSingleY;

    params.rotation += dx * 0.005;
    params.offsetX = clamp(params.offsetX + dx * 0.002, -1, 1);
    params.offsetY = clamp(params.offsetY + dy * 0.002, -1, 1);

    const now = performance.now();
    const dt = now - lastMoveTime || 16;
    velocityX = dx / dt * 16; // normalize to ~per frame
    velocityY = dy / dt * 16;
    lastMoveTime = now;

    lastSingleX = e.clientX;
    lastSingleY = e.clientY;
  }

  if (pointers.size === 2) {
    const pts = [...pointers.values()];
    const currentDist = dist(pts[0], pts[1]);
    const currentAngle = angle(pts[0], pts[1]);

    // Pinch → zoom
    const pinchDelta = currentDist - lastPinchDist;
    params.zoom = clamp(params.zoom + pinchDelta * 0.005, 0.3, 3.0);

    // Twist → segment count
    let angleDelta = currentAngle - lastPinchAngle;
    // Normalize angle delta to avoid jumps
    if (angleDelta > Math.PI) angleDelta -= 2 * Math.PI;
    if (angleDelta < -Math.PI) angleDelta += 2 * Math.PI;
    params.segments = clamp(params.segments + angleDelta * 3, 3, 24);

    lastPinchDist = currentDist;
    lastPinchAngle = currentAngle;
  }
}

function onPointerUp(e) {
  e.preventDefault();
  pointers.delete(e.pointerId);

  // Check for tap
  if (pointers.size === 0) {
    const elapsed = performance.now() - tapStart;
    const movedDist = Math.hypot(e.clientX - tapStartX, e.clientY - tapStartY);
    if (elapsed < 250 && movedDist < 15) {
      // Tap detected - cycle segment preset
      currentPresetIndex = (currentPresetIndex + 1) % SEGMENT_PRESETS.length;
      params.segments = SEGMENT_PRESETS[currentPresetIndex];

      // Dispatch event for UI update
      window.dispatchEvent(new CustomEvent('segmentschanged', {
        detail: { segments: params.segments }
      }));
    }
  }
}

function inertiaLoop() {
  if (pointers.size === 0 && (Math.abs(velocityX) > 0.01 || Math.abs(velocityY) > 0.01)) {
    params.rotation += velocityX * 0.005;
    velocityX *= 0.95;
    velocityY *= 0.95;
  }
  animFrameId = requestAnimationFrame(inertiaLoop);
}

function dist(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function angle(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}
