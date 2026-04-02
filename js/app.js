// Entry point: wires up UI, file upload, permission flow, state management

import { params, reset } from './params.js';
import * as kaleidoscope from './kaleidoscope.js';
import * as touch from './touch.js';
import * as motion from './motion.js';

// DOM elements
const uploadScreen = document.getElementById('upload-screen');
const uploadArea = document.getElementById('upload-area');
const photoInput = document.getElementById('photo-input');
const canvas = document.getElementById('kaleidoscope');
const controls = document.getElementById('controls');
const motionBtn = document.getElementById('motion-btn');
const newPhotoBtn = document.getElementById('new-photo-btn');
const segmentDisplay = document.getElementById('segment-display');
const segmentValue = document.getElementById('segment-value');
const instructions = document.getElementById('instructions');
const loading = document.getElementById('loading');

let controlsTimeout = null;
let instructionsTimeout = null;

// Initialize
kaleidoscope.init(canvas);
touch.init(canvas);

// Upload area click
uploadArea.addEventListener('click', () => photoInput.click());

// File input change
photoInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) loadPhoto(file);
});

// Drag and drop support
uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.style.borderColor = 'rgba(255, 255, 255, 0.7)';
});
uploadArea.addEventListener('dragleave', () => {
  uploadArea.style.borderColor = '';
});
uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.style.borderColor = '';
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) loadPhoto(file);
});

// New photo button
newPhotoBtn.addEventListener('click', () => {
  kaleidoscope.stop();
  reset();
  controls.classList.add('hidden');
  uploadScreen.classList.remove('hidden');
  photoInput.value = '';
});

// Motion button
motionBtn.addEventListener('click', async () => {
  const granted = await motion.requestPermission();
  if (granted) {
    motionBtn.textContent = 'Motion On';
    motionBtn.classList.add('accent');
  } else {
    motionBtn.textContent = 'Denied';
    setTimeout(() => {
      motionBtn.textContent = 'Enable Motion';
    }, 2000);
  }
});

// Hide motion button if API not available
if (!motion.isAvailable()) {
  motionBtn.style.display = 'none';
}

// Segment display updates
window.addEventListener('segmentschanged', (e) => {
  updateSegmentDisplay(e.detail.segments);
});

function updateSegmentDisplay(n) {
  segmentValue.textContent = Math.round(n);
}

// Auto-hide controls
canvas.addEventListener('pointerdown', () => {
  showControls();
});

function showControls() {
  controls.classList.remove('hidden');
  clearTimeout(controlsTimeout);
  controlsTimeout = setTimeout(() => {
    controls.classList.add('hidden');
  }, 4000);
}

// Load photo and start kaleidoscope
function loadPhoto(file) {
  loading.classList.remove('hidden');

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      kaleidoscope.loadImage(img);
      kaleidoscope.start();

      uploadScreen.classList.add('hidden');
      loading.classList.add('hidden');
      showControls();
      showInstructions();
      updateSegmentDisplay(params.segments);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function showInstructions() {
  instructions.classList.add('visible');
  clearTimeout(instructionsTimeout);
  instructionsTimeout = setTimeout(() => {
    instructions.classList.remove('visible');
  }, 5000);
}

// Continuously update segment display during pinch
function updateLoop() {
  updateSegmentDisplay(params.segments);
  requestAnimationFrame(updateLoop);
}
updateLoop();

// Register service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // SW registration failed (likely not HTTPS) - app still works
  });
}
