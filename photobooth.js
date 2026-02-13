const startButton = document.getElementById('start-camera');
const takeButton = document.getElementById('take-photo');
const clearButton = document.getElementById('clear-gallery');
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const thumbArea = document.querySelector('.thumb-area');
const STORAGE_KEY = 'photobooth_photos';
const slideshowContainer = document.getElementById('gallery-slideshow');
const mirrorToggle = document.getElementById('mirror-toggle');
let stream = null;

async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    video.srcObject = stream;
    // ensure preview is not mirrored by default
    video.style.transform = mirrorToggle && mirrorToggle.checked ? 'scaleX(-1)' : 'none';
    takeButton.disabled = false;
    startButton.disabled = true;
  } catch (err) {
    alert('Could not access camera: ' + err.message);
    console.error(err);
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  startButton.disabled = false;
  takeButton.disabled = true;
}

function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function capturePhoto() {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  // If preview is mirrored but user wants non-mirrored capture, flip when drawing
  const isMirrored = mirrorToggle && mirrorToggle.checked;
  if (isMirrored) {
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(video, 0, 0, w, h);
  }
  const dataUrl = canvas.toDataURL('image/png');

  // create figure with image and download button
  const figure = document.createElement('figure');
  const img = document.createElement('img');
  img.src = dataUrl;
  img.alt = 'Captured photo';
  img.className = 'item';
  img.loading = 'lazy';
  img.style.maxWidth = '320px';
  img.style.width = '100%';

  const actions = document.createElement('div');
  actions.className = 'photo-actions';

  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Delete';
  del.addEventListener('click', () => {
    // remove from DOM and storage, update slideshow
    figure.remove();
    removePhotoFromStorage(dataUrl);
    populateSlideshowFromStorage();
  });

  actions.appendChild(del);

  figure.appendChild(img);
  figure.appendChild(actions);

  if (thumbArea) thumbArea.appendChild(figure);
  // persist
  savePhotoToStorage(dataUrl);
  populateSlideshowFromStorage();
}

function clearGallery() {
  if (thumbArea) thumbArea.innerHTML = '';
  localStorage.removeItem(STORAGE_KEY);
  if (slideshowContainer) slideshowContainer.innerHTML = '';
}

startButton.addEventListener('click', startCamera);
takeButton.addEventListener('click', capturePhoto);
clearButton.addEventListener('click', clearGallery);
if (mirrorToggle) {
  mirrorToggle.addEventListener('change', () => {
    video.style.transform = mirrorToggle.checked ? 'scaleX(-1)' : 'none';
  });
}

// stop camera when navigating away
window.addEventListener('pagehide', stopCamera);
window.addEventListener('beforeunload', stopCamera);

// If user clicks anywhere outside video while camera open, stop it (optional)
video.addEventListener('click', () => {
  // noop for now, reserved for future features
});

// ---- storage + slideshow helpers ----
function loadStoredPhotos() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}

function savePhotoToStorage(dataUrl) {
  const arr = loadStoredPhotos();
  arr.push(dataUrl);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
}

function populateGalleryFromStorage() {
  if (!thumbArea) return;
  const arr = loadStoredPhotos();
  thumbArea.innerHTML = '';
  arr.forEach((dataUrl) => {
    const figure = document.createElement('figure');
    figure.className = 'polaroid';
    const img = document.createElement('img');
    img.src = dataUrl;
    img.className = 'item';
    img.style.maxWidth = '320px';
    img.style.width = '100%';
    const actions = document.createElement('div');
    actions.className = 'photo-actions';
    const del = document.createElement('button'); del.type='button'; del.textContent='Delete'; del.addEventListener('click', () => { figure.remove(); removePhotoFromStorage(dataUrl); populateSlideshowFromStorage(); });
    actions.appendChild(del);
    figure.appendChild(img); figure.appendChild(actions);
    thumbArea.appendChild(figure);
  });
}

function removePhotoFromStorage(dataUrl) {
  const arr = loadStoredPhotos().filter(d => d !== dataUrl);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
}

function populateSlideshowFromStorage() {
  if (!slideshowContainer) return;
  const arr = loadStoredPhotos();
  slideshowContainer.innerHTML = '';
  if (!arr.length) return;

  // rotation presets (will cycle if more photos)
  const rotations = ['16deg', '-1deg', '-19deg', '6deg', '-8deg'];

  arr.forEach((dataUrl, index) => {
    const img = document.createElement('img');
    img.src = dataUrl;
    img.alt = `photo-${index}`;
    img.style.width = '100%';
    img.style.aspectRatio = '1';
    img.style.objectFit = 'cover';
    // use CSS variable --d defined on .gallery; set animation delay using calc so it follows --d
    const delayFactor = -0.2 * index; // matches reference: -0, -0.2, -0.4, ... of var(--d)
    img.style.animationDelay = `calc(${delayFactor} * var(--d))`;
    img.style.setProperty('--r', rotations[index % rotations.length]);
    slideshowContainer.appendChild(img);
  });
}

// init on load
document.addEventListener('DOMContentLoaded', () => {
  populateGalleryFromStorage();
  populateSlideshowFromStorage();
});
