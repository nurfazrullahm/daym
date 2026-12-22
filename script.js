/* ============================================================
   KOMIKO — Motion & Interaction Engine
   ============================================================ */

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia('(hover: none)').matches;

/* ---------- DATA ---------- */
const MANGA = [
  { id: 1, title: 'Nokturne', author: 'A. Hayashi', price: 89000, kanji: '夜', tag: 'Seinen', badge: 'Baru' },
  { id: 2, title: 'Kaze no Oto', author: 'R. Tanaka', price: 76000, kanji: '風', tag: 'Shonen', badge: null },
  { id: 3, title: 'Hana Merah', author: 'S. Wijaya', price: 82000, kanji: '花', tag: 'Shojo', badge: 'Terlaris' },
  { id: 4, title: 'Isekai Zero', author: 'K. Mori', price: 95000, kanji: '零', tag: 'Isekai', badge: 'Baru' },
  { id: 5, title: 'Senja Terakhir', author: 'D. Pratama', price: 79000, kanji: '夕', tag: 'Slice of Life', badge: null },
  { id: 6, title: 'Rimba Baja', author: 'T. Kobayashi', price: 104000, kanji: '鋼', tag: 'Seinen', badge: 'Terbatas' },
  { id: 7, title: 'Bintang Jatuh', author: 'N. Aoki', price: 85000, kanji: '星', tag: 'Shonen', badge: null },
  { id: 8, title: 'Laut Sunyi', author: 'M. Putri', price: 91000, kanji: '海', tag: 'Seinen', badge: 'Baru' },
];

const rupiah = (n) => 'Rp' + n.toLocaleString('id-ID');

/* ============================================================
   REVEAL ON SCROLL
   ============================================================ */
function initReveal() {
  if (prefersReduced) {
    document.querySelectorAll('[data-reveal], [data-reveal-line], .card')
      .forEach(el => el.classList.add('is-visible'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        // stagger based on index within parent
        const siblings = [...el.parentElement.children].filter(
          c => c.hasAttribute('data-reveal') || c.hasAttribute('data-reveal-line') || c.classList.contains('card')
        );
        const idx = siblings.indexOf(el);
        el.style.setProperty('--d', `${Math.min(idx, 6) * 70}ms`);
        el.classList.add('is-visible');
        io.unobserve(el);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

  document.querySelectorAll('[data-reveal], [data-reveal-line], .card')
    .forEach(el => io.observe(el));
}

/* ============================================================
   RENDER COLLECTION
   ============================================================ */
function renderCollection() {
  const grid = document.getElementById('collectionGrid');
  grid.innerHTML = MANGA.map((m) => `
    <article class="card" data-id="${m.id}">
      <div class="card__media">
        ${m.badge ? `<span class="card__badge ${m.badge === 'Terbatas' ? 'card__badge--accent' : ''}">${m.badge}</span>` : ''}
        <div class="card__glow"></div>
        <div class="card__cover">${m.kanji}</div>
        <button class="card__add" data-add="${m.id}" aria-label="Tambah ${m.title} ke keranjang">+</button>
      </div>
      <div class="card__body">
        <div>
          <h3 class="card__title">${m.title}</h3>
          <p class="card__author">${m.author} · ${m.tag}</p>
        </div>
        <span class="card__price">${rupiah(m.price)}</span>
      </div>
    </article>
  `).join('');
}

/* ============================================================
   CART
   ============================================================ */
const cart = new Map(); // id -> {item, qty}
const cartEl = document.getElementById('cart');
const cartOverlay = document.getElementById('cartOverlay');
const cartItemsEl = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const cartCountEl = document.getElementById('cartCount');
const toastEl = document.getElementById('toast');

let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
}

function addToCart(id) {
  const item = MANGA.find(m => m.id === id);
  if (!item) return;
  const existing = cart.get(id);
  if (existing) existing.qty += 1;
  else cart.set(id, { item, qty: 1 });
  renderCart();
  showToast(`"${item.title}" ditambahkan`);
}

function removeFromCart(id) {
  cart.delete(id);
  renderCart();
}

function renderCart() {
  const entries = [...cart.values()];
  const totalQty = entries.reduce((s, e) => s + e.qty, 0);
  const totalPrice = entries.reduce((s, e) => s + e.item.price * e.qty, 0);

  cartCountEl.textContent = totalQty;
  cartCountEl.classList.toggle('is-active', totalQty > 0);

  if (entries.length === 0) {
    cartItemsEl.innerHTML = `<p class="cart__empty">Keranjangmu masih kosong.<br>Mulai jelajahi koleksi.</p>`;
  } else {
    cartItemsEl.innerHTML = entries.map(({ item, qty }) => `
      <div class="cart__item">
        <div class="cart__item-thumb">${item.kanji}</div>
        <div class="cart__item-info">
          <div class="cart__item-title">${item.title} ${qty > 1 ? `×${qty}` : ''}</div>
          <div class="cart__item-price">${rupiah(item.price * qty)}</div>
        </div>
        <button class="cart__item-remove" data-remove="${item.id}">Hapus</button>
      </div>
    `).join('');
  }
  cartTotalEl.textContent = rupiah(totalPrice);
}

function openCart() {
  cartEl.classList.add('is-open');
  cartOverlay.classList.add('is-open');
  cartEl.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeCart() {
  cartEl.classList.remove('is-open');
  cartOverlay.classList.remove('is-open');
  cartEl.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

/* Event delegation for add/remove */
document.getElementById('collectionGrid').addEventListener('click', (e) => {
  const addBtn = e.target.closest('[data-add]');
  if (addBtn) addToCart(Number(addBtn.dataset.add));
});
cartItemsEl.addEventListener('click', (e) => {
  const rm = e.target.closest('[data-remove]');
  if (rm) removeFromCart(Number(rm.dataset.remove));
});
document.getElementById('cartBtn').addEventListener('click', openCart);
document.getElementById('cartClose').addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);
document.getElementById('checkoutBtn').addEventListener('click', () => {
  if (cart.size === 0) { showToast('Keranjang masih kosong'); return; }
  showToast('Checkout — demo only');
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeCart();
});

/* ============================================================
   NAV SCROLL STATE + PROGRESS
   ============================================================ */
const nav = document.getElementById('nav');
const progressBar = document.getElementById('scrollProgress');

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? (y / docH) * 100 : 0;
    progressBar.style.width = pct + '%';
    ticking = false;
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ============================================================
   MOBILE MENU
   ============================================================ */
const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');
const mobileLinks = mobileMenu.querySelectorAll('a');

mobileLinks.forEach((a, i) => a.style.setProperty('--i', i));

function toggleMenu(open) {
  const isOpen = open ?? !mobileMenu.classList.contains('is-open');
  mobileMenu.classList.toggle('is-open', isOpen);
  mobileMenu.setAttribute('aria-hidden', String(!isOpen));
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  document.body.style.overflow = isOpen ? 'hidden' : '';
}
menuToggle.addEventListener('click', () => toggleMenu());
mobileMenu.addEventListener('click', (e) => {
  if (e.target.closest('a')) toggleMenu(false);
});

/* ============================================================
   CUSTOM CURSOR (desktop only)
   ============================================================ */
if (!isTouch && !prefersReduced) {
  const cursor = document.getElementById('cursor');
  const cursorDot = document.getElementById('cursorDot');
  let cx = 0, cy = 0, tx = 0, ty = 0;

  window.addEventListener('mousemove', (e) => {
    tx = e.clientX; ty = e.clientY;
    cursorDot.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
  }, { passive: true });

  function animateCursor() {
    cx += (tx - cx) * 0.16;
    cy += (ty - cy) * 0.16;
    cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  const hoverTargets = 'a, button, [data-add], .card, .journal__card';
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(hoverTargets)) cursor.classList.add('is-hover');
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(hoverTargets)) cursor.classList.remove('is-hover');
  });
}

/* ============================================================
   MAGNETIC BUTTONS
   ============================================================ */
if (!isTouch && !prefersReduced) {
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const strength = 0.32;
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = 'translate(0, 0)';
    });
  });
}

/* ============================================================
   HERO PARALLAX (subtle kanji)
   ============================================================ */
if (!prefersReduced && !isTouch) {
  const kanji = document.querySelector('.hero__kanji');
  if (kanji) {
    let kTicking = false;
    window.addEventListener('scroll', () => {
      if (kTicking) return;
      kTicking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        kanji.style.transform = `translateY(${y * 0.18 + 2}%)`;
        kTicking = false;
      });
    }, { passive: true });
  }
}

/* ============================================================
   SMOOTH ANCHOR SCROLL (respect reduced motion)
   ============================================================ */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id === '#' || id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY - 70;
    window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
  });
});

/* ============================================================
   INIT
   ============================================================ */
renderCollection();
renderCart();
initReveal();
