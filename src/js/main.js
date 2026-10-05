/* ═══════════════════════════════════════════════
   FOCUSVILLE – main.js
   Scroll animations · Parallax · Sparkles · Nav
   ═══════════════════════════════════════════════ */

/* ─── CUSTOM CURSOR / SPARKLES ─────────────────── */
const canvas = document.getElementById('sparkle-canvas');
const ctx = canvas.getContext('2d');
let W = canvas.width  = window.innerWidth;
let H = canvas.height = window.innerHeight;
let mouse = { x: -200, y: -200 };
let particles = [];

window.addEventListener('resize', () => {
  W = canvas.width  = window.innerWidth;
  H = canvas.height = window.innerHeight;
});

window.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  if (Math.random() < 0.4) spawnParticle(e.clientX, e.clientY);
});

const PIXEL_CHARS = ['✦', '★', '◆', '▲', '●', '◉', '+', '×'];
const COLORS = ['#8BB8A4', '#E8A598', '#9BC4D4', '#C3B47A', '#ffffff'];

function spawnParticle(x, y) {
  particles.push({
    x, y,
    vx: (Math.random() - 0.5) * 3,
    vy: (Math.random() - 0.5) * 3 - 1,
    life: 1,
    decay: 0.025 + Math.random() * 0.03,
    size: 8 + Math.random() * 10,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    char: PIXEL_CHARS[Math.floor(Math.random() * PIXEL_CHARS.length)],
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 0.2,
  });
}

// Custom cursor dot
let cursorRing = { x: -200, y: -200, tx: -200, ty: -200 };

function renderCursor() {
  // Lerp ring toward mouse
  cursorRing.x += (mouse.x - cursorRing.x) * 0.15;
  cursorRing.y += (mouse.y - cursorRing.y) * 0.15;

  ctx.clearRect(0, 0, W, H);

  // Draw cursor dot
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#1E1E2E';
  ctx.fill();

  // Draw cursor ring
  ctx.beginPath();
  ctx.arc(cursorRing.x, cursorRing.y, 14, 0, Math.PI * 2);
  ctx.strokeStyle = '#8BB8A4';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function animateParticles() {
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.x  += p.vx;
    p.y  += p.vy;
    p.vy += 0.06; // gravity
    p.life -= p.decay;
    p.rotation += p.rotSpeed;

    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.font = `${p.size}px 'Press Start 2P', monospace`;
    ctx.fillStyle = p.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.char, 0, 0);
    ctx.restore();
  });
}

function loop() {
  ctx.clearRect(0, 0, W, H);
  // System cursor is reused — keep only the sparkle effect following the mouse (no custom hand cursor).
  animateParticles();
  requestAnimationFrame(loop);
}
loop();

/* ─── NAVBAR ────────────────────────────────────── */
const navbar = document.getElementById('navbar');
const hamburger = document.getElementById('hamburger');
const navLinks  = document.getElementById('nav-links');

window.addEventListener('scroll', () => {
  if (window.scrollY > 40) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
  // Active link highlight
  updateActiveNav();
});

hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  hamburger.classList.toggle('active');
});

// Close menu on link click
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    hamburger.classList.remove('active');
  });
});

function updateActiveNav() {
  const sections = ['hero', 'mission', 'problems', 'features', 'team'];
  const navMap = {
    hero: null,
    mission: document.getElementById('nav-mission'),
    problems: document.getElementById('nav-problems'),
    features: document.getElementById('nav-features'),
    team: document.getElementById('nav-team'),
  };
  let current = 'hero';
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && window.scrollY >= el.offsetTop - 100) current = id;
  });
  Object.values(navMap).forEach(el => el && el.classList.remove('active-nav'));
  if (navMap[current]) navMap[current].classList.add('active-nav');
}

/* ─── SCROLL REVEAL ─────────────────────────────── */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ─── HERO PARALLAX ─────────────────────────────── */
const villageImg = document.getElementById('village-img');
const heroSection = document.getElementById('hero');

window.addEventListener('scroll', () => {
  const scrolled = window.scrollY;
  if (scrolled < window.innerHeight && villageImg) {
    villageImg.style.transform = `translateY(${scrolled * 0.25}px)`;
  }
});

/* ─── HERO ENTRANCE ANIMATION ───────────────────── */
window.addEventListener('DOMContentLoaded', () => {
  const badge    = document.getElementById('hero-badge');
  const title    = document.getElementById('hero-title');
  const subtitle = document.getElementById('hero-subtitle');
  const actions  = document.getElementById('hero-actions');
  const stats    = document.getElementById('hero-stats');

  const items = [badge, title, subtitle, actions, stats];
  items.forEach((el, i) => {
    if (!el) return;
    el.style.opacity = '0';
    el.style.transform = 'translateY(28px)';
    el.style.transition = 'opacity 0.7s ease, transform 0.7s ease';
    setTimeout(() => {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    }, 200 + i * 130);
  });
});

/* ─── TESTIMONIAL CAROUSEL ──────────────────────── */
const track   = document.getElementById('testimonial-track');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const dots    = document.querySelectorAll('.dot');
let currentSlide = 0;
const totalSlides = 4;
let autoplayTimer;

function goToSlide(n) {
  currentSlide = ((n % totalSlides) + totalSlides) % totalSlides;
  track.style.transform = `translateX(-${currentSlide * 100}%)`;
  dots.forEach((d, i) => {
    d.classList.toggle('active', i === currentSlide);
  });
}

function startAutoplay() {
  autoplayTimer = setInterval(() => goToSlide(currentSlide + 1), 5000);
}
function stopAutoplay() { clearInterval(autoplayTimer); }

if (prevBtn && nextBtn) {
  prevBtn.addEventListener('click', () => { stopAutoplay(); goToSlide(currentSlide - 1); startAutoplay(); });
  nextBtn.addEventListener('click', () => { stopAutoplay(); goToSlide(currentSlide + 1); startAutoplay(); });
}
dots.forEach(dot => {
  dot.addEventListener('click', () => {
    stopAutoplay();
    goToSlide(parseInt(dot.dataset.dot));
    startAutoplay();
  });
});

// Touch swipe
let touchStartX = 0;
if (track) {
  track.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      stopAutoplay();
      goToSlide(diff > 0 ? currentSlide + 1 : currentSlide - 1);
      startAutoplay();
    }
  });
}
if (track) startAutoplay();   // only runs if a carousel still exists (replaced by the story section)

/* ─── SMOOTH ANCHOR SCROLLING ───────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const offset = 72; // navbar height
      window.scrollTo({ top: target.offsetTop - offset, behavior: 'smooth' });
    }
  });
});

/* ─── PIXEL COUNTER ANIMATION ───────────────────── */
function animateCounter(el, target, duration = 1800) {
  let start = null;
  const prefix = target.replace(/[0-9.]/g, '').length > 0 ? '' : '';
  const numericTarget = parseFloat(target.replace(/[^0-9.]/g, ''));
  const suffix = target.replace(/[0-9.]/g, '').trim();

  function step(timestamp) {
    if (!start) start = timestamp;
    const progress = Math.min((timestamp - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease out cubic
    const current = Math.floor(eased * numericTarget);
    el.textContent = current + suffix;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

const statNumbers = document.querySelectorAll('.stat-number');
const statsEl = document.getElementById('hero-stats');
let statsAnimated = false;

const statsObserver = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting && !statsAnimated) {
    statsAnimated = true;
    const targets = ['100%', '0', '100%'];
    statNumbers.forEach((el, i) => animateCounter(el, targets[i]));
    statsObserver.disconnect();
  }
}, { threshold: 0.5 });

if (statsEl) statsObserver.observe(statsEl);

/* ─── XP BAR FILL ON SCROLL ─────────────────────── */
const xpFills = document.querySelectorAll('.xp-fill');
const xpObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.animationPlayState = 'running';
      xpObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });
xpFills.forEach(el => {
  el.style.animationPlayState = 'paused';
  xpObserver.observe(el);
});

/* ─── PIXEL FLOATING PARTICLES (BACKGROUND) ─────── */
function createFloatingPixel() {
  const el = document.createElement('div');
  const chars = ['✦', '★', '◇', '▸', '◈'];
  el.textContent = chars[Math.floor(Math.random() * chars.length)];
  el.style.cssText = `
    position: fixed;
    font-family: 'Press Start 2P', monospace;
    font-size: ${6 + Math.random() * 10}px;
    color: #8BB8A4;
    opacity: 0;
    left: ${Math.random() * 100}vw;
    top: ${100 + Math.random() * 20}vh;
    pointer-events: none;
    z-index: 1;
    animation: floatUp ${8 + Math.random() * 10}s ease-in ${Math.random() * 5}s forwards;
  `;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 20000);
}

// Add keyframe via style tag
const floatStyle = document.createElement('style');
floatStyle.textContent = `
@keyframes floatUp {
  0%   { opacity: 0; transform: translateY(0) rotate(0deg); }
  10%  { opacity: 0.4; }
  90%  { opacity: 0.2; }
  100% { opacity: 0; transform: translateY(-120vh) rotate(360deg); }
}
.active-nav {
  opacity: 1 !important;
  color: #6a9d88 !important;
}
.active-nav::after { width: 100% !important; }
`;
document.head.appendChild(floatStyle);

setInterval(createFloatingPixel, 3000);

/* ─── FEATURE CARD TILT EFFECT ───────────────────── */
document.querySelectorAll('.feature-card, .pillar, .team-card').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top  + rect.height / 2;
    const dx = (e.clientX - cx) / (rect.width  / 2);
    const dy = (e.clientY - cy) / (rect.height / 2);
    const tiltX = dy * 6;
    const tiltY = -dx * 6;
    card.style.transform = `perspective(800px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-6px)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
    card.style.transition = 'transform 0.5s ease';
    setTimeout(() => { card.style.transition = ''; }, 500);
  });
});

/* ─── PIXEL SCANLINE EFFECT ON HERO TITLE ─────────── */
const heroTitle = document.querySelector('.hero-title');
if (heroTitle) {
  let scanlineActive = false;
  heroTitle.addEventListener('mouseenter', () => {
    if (scanlineActive) return;
    scanlineActive = true;
    heroTitle.style.textShadow = '4px 4px 0 rgba(139,184,164,0.8), 8px 8px 0 rgba(139,184,164,0.3), -2px 0 rgba(232,165,152,0.3)';
    setTimeout(() => {
      heroTitle.style.textShadow = '';
      scanlineActive = false;
    }, 600);
  });
}

/* ─── COPY EMAIL ON CLICK ────────────────────────── */
document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
  link.addEventListener('click', () => {
    const email = link.href.replace('mailto:', '');
    navigator.clipboard.writeText(email).catch(() => {});
  });
});

console.log('%cFocusVille 🏡', 'font-family: monospace; font-size: 24px; color: #8BB8A4; font-weight: bold;');
console.log('%cBuilt with ♥ and pixels. Zero servers harmed.', 'font-size: 14px; color: #6a9d88;');
