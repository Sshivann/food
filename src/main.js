import './styles/main.css';
import {
  MENU_ITEMS,
  TRUST_METRICS,
  FAQ_ITEMS,
  CART_HOTSPOTS,
  BRAND_INFO
} from './data/menuData.js';
import { StreetFoodScene } from './scene/StreetFoodScene.js';

// ------------------------------------------------------------------
// STATE
// ------------------------------------------------------------------
let activeCategory = 'all';
let selectedDishId = null;
const bag = new Map();
let toastTimer = null;

// ------------------------------------------------------------------
// DOM ELEMENTS
// ------------------------------------------------------------------
const canvas = document.getElementById('scene-canvas');
const trustStripEl = document.getElementById('trust-strip');
const menuGrid = document.getElementById('menu-grid');
const categoryTabs = document.getElementById('category-tabs');
const faqListEl = document.getElementById('faq-list');
const enquiryForm = document.getElementById('enquiry-form');

const bagDrawer = document.getElementById('bag-drawer');
const bagItemsEl = document.getElementById('bag-items');
const bagCountEl = document.getElementById('bag-count');
const scheduleBagLabelEl = document.getElementById('schedule-bag-label');
const bagTotalEl = document.getElementById('bag-total');

const btnOrbitMode = document.getElementById('btn-orbit-mode');
const orbitLabel = document.getElementById('orbit-label');
const btnSizzleBoost = document.getElementById('btn-sizzle-boost');
const sizzleLabel = document.getElementById('sizzle-label');
const btnLightsMode = document.getElementById('btn-lights-mode');
const lightsLabel = document.getElementById('lights-label');
const toastEl = document.getElementById('toast');

// ------------------------------------------------------------------
// INIT 3D STREET FOOD SCENE
// ------------------------------------------------------------------
const scene3D = new StreetFoodScene(canvas, CART_HOTSPOTS, (spot) => {
  showToast(`Focused on ${spot.title} — ${spot.subtitle}`);
});

// ------------------------------------------------------------------
// HELPERS
// ------------------------------------------------------------------
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function setOrbitUI(enabled) {
  scene3D.setFreeOrbit(enabled);
  document.body.classList.toggle('explore-3d-mode', enabled);
  btnOrbitMode.classList.toggle('active', enabled);
  orbitLabel.textContent = enabled ? 'Exit 360° Mode' : '360° Free Orbit';
}

function openWhatsAppWithText(text) {
  const url = `https://wa.me/${BRAND_INFO.whatsappDigits}?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

// ------------------------------------------------------------------
// RENDER TRUST METRICS STRIP
// ------------------------------------------------------------------
function renderTrustMetrics() {
  trustStripEl.innerHTML = TRUST_METRICS.map(
    (m) => `
    <div class="trust-item">
      <strong>${m.value}</strong>
      <span>${m.label}</span>
    </div>
  `
  ).join('');
}

// ------------------------------------------------------------------
// RENDER MENU (VEG & NON-VEG CORNERS)
// ------------------------------------------------------------------
function renderMenu() {
  const filtered = MENU_ITEMS.filter((item) => {
    if (activeCategory === 'all') return true;
    if (activeCategory === 'veg' || activeCategory === 'non-veg') {
      return item.corner === activeCategory;
    }
    return item.category === activeCategory;
  });

  menuGrid.innerHTML = '';
  filtered.forEach((item) => {
    const isNonVeg = item.corner === 'non-veg';
    const card = document.createElement('article');
    card.className = `dish-card${selectedDishId === item.id ? ' selected' : ''}`;
    card.innerHTML = `
      <div>
        <div class="dish-top">
          <span class="corner-mark">
            <span class="diet-box ${isNonVeg ? 'non-veg' : 'veg'}"></span>
            ${isNonVeg ? 'NON-VEG' : 'VEG CORNER'}
          </span>
          <span class="dish-badge">${item.badge}</span>
        </div>
        <h3>${item.name}</h3>
        <p class="dish-desc">${item.description}</p>
      </div>
      <div class="dish-bottom">
        <div class="dish-price-group">
          <span class="dish-price">₹${item.price}</span>
          <span class="dish-portion">${item.portion}</span>
        </div>
        <button class="add-dish-btn" type="button">+ Add</button>
      </div>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.closest('.add-dish-btn')) return;
      selectedDishId = item.id;
      setOrbitUI(false);
      scene3D.focusStation(item.station);
      renderMenu();
      showToast(`Zooming to ${item.name} station`);
    });

    card.querySelector('.add-dish-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      addToBag(item);
      setOrbitUI(false);
      scene3D.focusStation(item.station);
    });

    menuGrid.appendChild(card);
  });
}

categoryTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;
  activeCategory = btn.dataset.category;
  categoryTabs.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  renderMenu();
});

// ------------------------------------------------------------------
// RENDER FAQ ACCORDION
// ------------------------------------------------------------------
function renderFaq() {
  faqListEl.innerHTML = '';
  FAQ_ITEMS.forEach((item, idx) => {
    const wrap = document.createElement('div');
    wrap.className = `faq-item${idx === 0 ? ' open' : ''}`;
    wrap.innerHTML = `
      <button class="faq-trigger" type="button" aria-expanded="${idx === 0 ? 'true' : 'false'}">
        <span>${item.q}</span>
        <span class="faq-icon">${idx === 0 ? '−' : '+'}</span>
      </button>
      <div class="faq-body">${item.a}</div>
    `;
    const btn = wrap.querySelector('.faq-trigger');
    const icon = wrap.querySelector('.faq-icon');
    btn.addEventListener('click', () => {
      const nextOpen = !wrap.classList.contains('open');
      wrap.classList.toggle('open', nextOpen);
      btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      icon.textContent = nextOpen ? '−' : '+';
    });
    faqListEl.appendChild(wrap);
  });
}

// ------------------------------------------------------------------
// PICKUP ORDER BAG LOGIC (₹ INR + WHATSAPP)
// ------------------------------------------------------------------
function addToBag(item) {
  const existing = bag.get(item.id);
  if (existing) {
    existing.qty += 1;
  } else {
    bag.set(item.id, { item, qty: 1 });
  }
  updateBagUI();
  showToast(`Added ${item.name} (₹${item.price}) to your tray`);
}

function changeQty(id, delta) {
  const entry = bag.get(id);
  if (!entry) return;
  entry.qty += delta;
  if (entry.qty <= 0) {
    bag.delete(id);
  }
  updateBagUI();
}

function updateBagUI() {
  let count = 0;
  let total = 0;
  bag.forEach(({ item, qty }) => {
    count += qty;
    total += item.price * qty;
  });

  bagCountEl.textContent = String(count);
  scheduleBagLabelEl.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
  bagTotalEl.textContent = `₹${total}`;

  if (bag.size === 0) {
    bagItemsEl.innerHTML = `
      <div class="bag-empty">
        Your Dream Fast Food tray is empty.<br />
        Pick any Momo, Chowmein, Fried Rice, Spring Roll, or Soup to order!
      </div>
    `;
    return;
  }

  bagItemsEl.innerHTML = '';
  bag.forEach(({ item, qty }) => {
    const row = document.createElement('div');
    row.className = 'bag-row';
    row.innerHTML = `
      <div>
        <strong>${item.name}</strong>
        <small>₹${item.price * qty} · ${item.portion}</small>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" data-action="dec" aria-label="Decrease quantity">−</button>
        <span>${qty}</span>
        <button class="qty-btn" data-action="inc" aria-label="Increase quantity">+</button>
      </div>
    `;
    row.querySelector('[data-action="dec"]').addEventListener('click', () => changeQty(item.id, -1));
    row.querySelector('[data-action="inc"]').addEventListener('click', () => changeQty(item.id, 1));
    bagItemsEl.appendChild(row);
  });
}

function openBag() {
  bagDrawer.classList.add('open');
  bagDrawer.setAttribute('aria-hidden', 'false');
}

function closeBag() {
  bagDrawer.classList.remove('open');
  bagDrawer.setAttribute('aria-hidden', 'true');
}

document.getElementById('btn-open-bag').addEventListener('click', openBag);
document.getElementById('btn-schedule-order').addEventListener('click', openBag);
document.getElementById('btn-close-bag').addEventListener('click', closeBag);
document.getElementById('bag-backdrop').addEventListener('click', closeBag);

document.getElementById('btn-wa-order').addEventListener('click', () => {
  if (bag.size === 0) {
    showToast('Add at least one dish to send on WhatsApp!');
    return;
  }
  const windowSlot = document.getElementById('pickup-time').value;
  let total = 0;
  const lines = [];
  bag.forEach(({ item, qty }) => {
    const sub = item.price * qty;
    total += sub;
    lines.push(`• ${qty}x ${item.name} (${item.portion}) — ₹${sub}`);
  });
  const msg = `Hi ${BRAND_INFO.name} (${BRAND_INFO.blessing})!\nI'd like to order:\n${lines.join('\n')}\nTotal: ₹${total}\nPickup: ${windowSlot}`;
  openWhatsAppWithText(msg);
  showToast(`Opening WhatsApp order for ₹${total}`);
});

document.getElementById('btn-place-order').addEventListener('click', () => {
  if (bag.size === 0) {
    showToast('Add at least one dish before sending your order!');
    return;
  }
  const windowSlot = document.getElementById('pickup-time').value;
  const ticketNum = Math.floor(100 + Math.random() * 899);
  bag.clear();
  updateBagUI();
  closeBag();
  showToast(`Ticket #${ticketNum} sent to ${BRAND_INFO.name}! Pickup: ${windowSlot} · Call ${BRAND_INFO.phone}`);
});

// Quick WhatsApp Enquiry Form
enquiryForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const intent = document.getElementById('enquiry-intent').value;
  const name = document.getElementById('enquiry-name').value.trim();
  const phone = document.getElementById('enquiry-phone').value.trim();
  const notes = document.getElementById('enquiry-notes').value.trim();
  const msg = `Hi ${BRAND_INFO.name} (${BRAND_INFO.blessing})!\nIntent: ${intent}\nName: ${name}\nPhone: ${phone}\nOrder / Notes: ${notes}`;
  openWhatsAppWithText(msg);
  showToast(`WhatsApp enquiry prepared for ${name}!`);
  enquiryForm.reset();
});

// ------------------------------------------------------------------
// 3D INTERACTION CONTROLS & SCROLL CHOREOGRAPHY
// ------------------------------------------------------------------
btnOrbitMode.addEventListener('click', () => {
  const next = !scene3D.freeOrbit;
  setOrbitUI(next);
  showToast(next ? 'Drag to rotate · Scroll to zoom around the cart' : 'Returned to guided tour');
});

document.getElementById('btn-inspect-3d').addEventListener('click', () => {
  setOrbitUI(true);
  showToast('Drag to spin the Dream Fast Food 3D cart 360°');
});

btnSizzleBoost.addEventListener('click', () => {
  const stoked = scene3D.toggleSizzleBoost();
  btnSizzleBoost.classList.toggle('active', stoked);
  sizzleLabel.textContent = stoked ? 'Flame Boosted!' : 'High Flame';
  showToast(stoked ? 'Wok flame turned up — extra momo steam & wok sparks!' : 'Steady simmer restored');
});

btnLightsMode.addEventListener('click', () => {
  const moodName = scene3D.cycleMood();
  lightsLabel.textContent = moodName;
  showToast(`Ambiance: ${moodName}`);
});

document.querySelectorAll('[data-camera-target]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.cameraTarget;
    setOrbitUI(false);
    scene3D.focusStation(target);
  });
});

// Scroll section observer for smooth camera choreography
const sections = document.querySelectorAll('section[data-camera]');
const navLinks = document.querySelectorAll('.nav-links a');

const observer = new IntersectionObserver(
  (entries) => {
    if (scene3D.freeOrbit) return;
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const camKey = entry.target.dataset.camera;
        scene3D.setCameraPreset(camKey);
        const id = entry.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
        });
      }
    });
  },
  { threshold: 0.45 }
);

sections.forEach((sec) => observer.observe(sec));

// Initial render
renderTrustMetrics();
renderMenu();
renderFaq();
updateBagUI();
