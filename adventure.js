// Constants
const STORAGE_KEY = 'photobooth_photos';
let stream = null;
let currentStep = 0;

// Step Navigation
function goToStep(stepNum) {
  // Hide current step
  const currentStepEl = document.querySelector(`.adventure-step[data-step="${currentStep}"]`);
  if (currentStepEl) {
    currentStepEl.style.display = 'none';
    currentStepEl.classList.remove('active');
  }

  // Show new step
  const newStepEl = document.querySelector(`.adventure-step[data-step="${stepNum}"]`);
  if (newStepEl) {
    newStepEl.style.display = 'block';
    newStepEl.classList.add('active');
  }

  currentStep = stepNum;

  // Special handling for certain steps
  if (stepNum === 2) {
    // Photobooth step - load gallery from storage
    populatePhotoboothGallery();
  }
  if (stepNum === 5) {
    // Ending step - create hearts animation
    createHeartAnimation();
  }

  // Scroll to top
  window.scrollTo(0, 0);
}

// ============ PHOTOBOOTH FUNCTIONALITY ============

const startCameraBtn = document.getElementById('start-adventure-camera');
const takPhotoBtn = document.getElementById('take-adventure-photo');
const clearGalleryBtn = document.getElementById('clear-adventure-gallery');
const video = document.getElementById('adventure-video');
const canvas = document.getElementById('adventure-canvas');
const mirrorToggle = document.getElementById('adventure-mirror-toggle');
const photoboothGallery = document.getElementById('photobooth-gallery');

async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ 
      video: { facingMode: 'user' }, 
      audio: false 
    });
    video.srcObject = stream;
    video.style.transform = mirrorToggle && mirrorToggle.checked ? 'scaleX(-1)' : 'none';
    takPhotoBtn.disabled = false;
    startCameraBtn.disabled = true;
    startCameraBtn.textContent = 'Camera is ON';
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
  startCameraBtn.disabled = false;
  takPhotoBtn.disabled = true;
  startCameraBtn.textContent = 'Open Camera';
}

function capturePhoto() {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return;
  
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  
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
  
  // Save to storage (shared with vale.html)
  savePhotoToStorage(dataUrl);
  
  // Add to photobooth gallery display
  addPhotoToGallery(dataUrl);
}

function addPhotoToGallery(dataUrl) {
  const figure = document.createElement('figure');
  figure.className = 'polaroid';
  
  const img = document.createElement('img');
  img.src = dataUrl;
  img.className = 'item';
  img.style.maxWidth = '200px';
  img.style.width = '100%';
  
  const actions = document.createElement('div');
  actions.className = 'photo-actions';
  
  const del = document.createElement('button');
  del.type = 'button';
  del.textContent = 'Delete';
  del.addEventListener('click', () => {
    figure.remove();
    removePhotoFromStorage(dataUrl);
  });
  
  actions.appendChild(del);
  figure.appendChild(img);
  figure.appendChild(actions);
  photoboothGallery.appendChild(figure);
}

function populatePhotoboothGallery() {
  const arr = loadStoredPhotos();
  photoboothGallery.innerHTML = '';
  arr.forEach((dataUrl) => {
    addPhotoToGallery(dataUrl);
  });
}

function clearGallery() {
  photoboothGallery.innerHTML = '';
  localStorage.removeItem(STORAGE_KEY);
}

// Event listeners for photobooth
startCameraBtn.addEventListener('click', startCamera);
takPhotoBtn.addEventListener('click', capturePhoto);
clearGalleryBtn.addEventListener('click', clearGallery);
if (mirrorToggle) {
  mirrorToggle.addEventListener('change', () => {
    video.style.transform = mirrorToggle.checked ? 'scaleX(-1)' : 'none';
  });
}

// Stop camera when leaving
window.addEventListener('pagehide', stopCamera);
window.addEventListener('beforeunload', stopCamera);

// ============ STORAGE HELPERS ============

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

function removePhotoFromStorage(dataUrl) {
  const arr = loadStoredPhotos().filter(d => d !== dataUrl);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
}

// ============ DINNER POP-UP ============

function showFoodMenu() {
  document.getElementById('food-modal').style.display = 'flex';
}

function closeFoodMenu() {
  document.getElementById('food-modal').style.display = 'none';
}

function eatFood(element) {
  // Add eating animation to the clicked item
  element.classList.add('food-eaten');
  
  // After animation, hide the item
  setTimeout(() => {
    element.style.opacity = '0';
    element.style.pointerEvents = 'none';
    element.style.height = '0';
    element.style.margin = '0';
    element.style.padding = '0';
  }, 600);
  
  // Check if all items are eaten
  const menuItems = document.querySelectorAll('#menu-items-container .menu-item');
  let allEaten = true;
  
  menuItems.forEach(item => {
    if (!item.classList.contains('food-eaten')) {
      allEaten = false;
    }
  });
  
  // If all eaten, show the message and continue button
  if (allEaten) {
    setTimeout(() => {
      const foodMessage = document.getElementById('food-message');
      const continueBtn = document.getElementById('continue-dinner-btn');
      
      foodMessage.textContent = 'hope u enjoy it (virtually) 💕';
      foodMessage.style.animation = 'slideInLeft 0.5s ease-out';
      continueBtn.style.display = 'block';
      continueBtn.style.animation = 'slideInUp 0.5s ease-out 0.3s both';
    }, 700);
  }
}

// ============ GIFT POP-UP ============

function showGiftPopup() {
  document.getElementById('gift-modal').style.display = 'flex';
}

function revealBouquet() {
  const giftBox = document.querySelector('.gift-box');
  const bouquetReveal = document.getElementById('bouquet-reveal');
  
  // Hide gift box and show bouquet
  giftBox.style.display = 'none';
  bouquetReveal.style.display = 'block';
  bouquetReveal.style.animation = 'slideInUp 0.6s ease-out';
}

function closeGiftPopup() {
  document.getElementById('gift-modal').style.display = 'none';
}

// ============ HEARTS ANIMATION ============

function createHeartAnimation() {
  const container = document.getElementById('hearts-container');
  container.innerHTML = '';
  
  for (let i = 0; i < 20; i++) {
    const heart = document.createElement('div');
    heart.className = 'falling-heart';
    heart.textContent = '💕';
    heart.style.left = Math.random() * 100 + '%';
    heart.style.animationDelay = Math.random() * 2 + 's';
    container.appendChild(heart);
  }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  // Start at door step
  goToStep(0);
});
