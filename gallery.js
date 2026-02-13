const STORAGE_KEY = 'photobooth_photos';
const grid = document.getElementById('thumb-grid');
const overlay = document.getElementById('overlay');
const overlayImg = document.getElementById('overlay-img');
const overlayDownload = document.getElementById('overlay-download');
const overlayClose = document.getElementById('overlay-close');

function loadPhotos() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}

function renderGrid() {
  const photos = loadPhotos();
  grid.innerHTML = '';
  photos.forEach((dataUrl, idx) => {
    const img = document.createElement('img');
    img.src = dataUrl;
    img.alt = `photo-${idx}`;
    img.addEventListener('click', () => openOverlay(dataUrl));
    grid.appendChild(img);
  });
}

function openOverlay(dataUrl) {
  overlayImg.src = dataUrl;
  overlayDownload.href = dataUrl;
  overlay.style.display = 'flex';
}

overlayClose.addEventListener('click', () => { overlay.style.display = 'none'; overlayImg.src = ''; });
overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.style.display = 'none'; });

renderGrid();
