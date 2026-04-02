// Shared parameter store - all input modules write here, renderer reads each frame

const DEG2RAD = Math.PI / 180;

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

const defaults = {
  rotation: 0,
  zoom: 1.0,
  segments: 6,
  offsetX: 0,
  offsetY: 0,
  drift: 0,
  driftSpeed: 0.001,
};

const params = { ...defaults };

function reset() {
  Object.assign(params, defaults);
}

export { params, reset, clamp, DEG2RAD };
