// Device orientation/motion handler for kaleidoscope interaction

import { params, clamp, DEG2RAD } from './params.js';

let enabled = false;
let smoothGamma = 0;
let smoothBeta = 55; // typical phone holding angle
let smoothAlpha = 0;

export async function requestPermission() {
  // iOS 13+ requires explicit permission from a user gesture
  if (typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const permission = await DeviceOrientationEvent.requestPermission();
      if (permission !== 'granted') {
        return false;
      }
    } catch (err) {
      console.warn('Motion permission denied:', err);
      return false;
    }
  }

  startListening();
  return true;
}

function startListening() {
  if (enabled) return;
  enabled = true;
  window.addEventListener('deviceorientation', onOrientation);
}

function onOrientation(e) {
  if (e.gamma === null || e.beta === null) return;

  // Smooth incoming values (low-pass filter)
  const alpha = 0.1;
  smoothGamma += (e.gamma - smoothGamma) * alpha;
  smoothBeta += (e.beta - smoothBeta) * alpha;
  smoothAlpha += angleDiff(e.alpha, smoothAlpha) * alpha;

  // Dead zone: ignore tiny tilts
  const gammaInput = Math.abs(smoothGamma) > 2 ? smoothGamma : 0;

  // Gamma (left-right tilt) → rotation
  params.rotation += gammaInput * 0.0003;

  // Beta (front-back tilt) → zoom
  // Phone typically held at ~45-70 degrees
  const tiltNorm = (smoothBeta - 55) / 40;
  params.zoom = clamp(1.0 + tiltNorm * 0.8, 0.3, 3.0);

  // Alpha (compass heading) → offset for variety
  params.offsetX = clamp(Math.sin(smoothAlpha * DEG2RAD) * 0.5, -1, 1);
  params.offsetY = clamp(Math.cos(smoothAlpha * DEG2RAD) * 0.5, -1, 1);
}

function angleDiff(target, current) {
  // Handle 0/360 wraparound
  let diff = target - current;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
}

export function isEnabled() {
  return enabled;
}

export function isAvailable() {
  return typeof DeviceOrientationEvent !== 'undefined';
}
