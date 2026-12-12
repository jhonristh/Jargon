const renderStart = typeof performance !== 'undefined' ? performance.now() : 0;

// Mobile navigation menu
const menu = document.querySelector('.menu');
if (menu) {
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    const nav = document.querySelector('nav');
    if (nav) nav.classList.toggle('open', open);
  });
}

// Project & catalog category filters
document.querySelectorAll('[data-filter]').forEach((btn) =>
  btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((x) => {
      const active = x === btn;
      x.classList.toggle('active', active);
      x.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('[data-category]').forEach((item) => {
      item.hidden = f !== 'all' && item.dataset.category !== f;
    });
    document.querySelectorAll('[data-catalog-group]').forEach((group) => {
      group.hidden = ![...group.querySelectorAll('[data-category]')].some((x) => !x.hidden);
    });
    const designEmpty = document.querySelector('#design-empty');
    if (designEmpty) designEmpty.hidden = f !== 'design';
  })
);

// Accessible keyboard tabs
const tabs = [...document.querySelectorAll('[data-tab]')];
function selectTab(btn) {
  tabs.forEach((x) => {
    const active = x === btn;
    x.classList.toggle('active', active);
    x.setAttribute('aria-selected', String(active));
    x.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(x.dataset.tab);
    if (panel) panel.hidden = !active;
  });
}

tabs.forEach((btn, idx) => {
  btn.addEventListener('click', () => selectTab(btn));
  btn.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const nextIdx =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
          ? tabs.length - 1
          : (idx + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      selectTab(tabs[nextIdx]);
      tabs[nextIdx].focus();
    }
  });
});

// Empty-tab hygiene on credentials.html
const certsPanel = document.getElementById('certificates');
const certsTab = document.getElementById('certificates-tab');
if (certsPanel && certsTab) {
  const hasRealContent = [...certsPanel.children].some((el) => !el.classList.contains('empty'));
  if (!hasRealContent && certsPanel.querySelector('.empty')) {
    certsTab.hidden = true;
    const tablist = certsTab.closest('[role="tablist"]');
    if (tablist) tablist.hidden = true;
  }
}

// Certificate / figure thumbnail lightbox
const thumbs = [...document.querySelectorAll('.thumb')];
if (thumbs.length && typeof HTMLDialogElement === 'function') {
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', 'Certificate preview');
  dlg.innerHTML =
    '<div class="lb-bar"><span class="lb-cap"></span><button type="button" class="lb-close">Close [Esc]</button></div><img alt="">';
  document.body.appendChild(dlg);
  const lbImg = dlg.querySelector('img');
  const lbCap = dlg.querySelector('.lb-cap');
  const lbClose = dlg.querySelector('.lb-close');
  const openLb = (img) => {
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt || 'Preview';
    lbCap.textContent = img.alt || 'Preview';
    dlg.showModal();
  };
  lbClose.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  thumbs.forEach((img) => {
    if (!img.closest('a')) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
    }
    img.addEventListener('click', (e) => {
      if (img.closest('a') && (e.metaKey || e.ctrlKey || e.shiftKey)) return;
      e.preventDefault();
      openLb(img);
    });
    img.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLb(img);
      }
    });
  });
}

// Clear any leftover multi-theme comparison override
try {
  localStorage.removeItem('jargon-theme');
} catch (_) {}
delete document.documentElement.dataset.theme;
const metaThemeColor = document.querySelector('meta[name="theme-color"]');
if (metaThemeColor) metaThemeColor.setAttribute('content', '#07100d');

// Dual-view mode: [EDITORIAL | DATASHEET]
const VIEW_STORAGE_KEY = 'jargon-view';
function resolveInitialView() {
  try {
    const param = new URLSearchParams(window.location.search).get('view');
    if (param === 'datasheet' || param === 'editorial') {
      try {
        localStorage.setItem(VIEW_STORAGE_KEY, param);
      } catch (_) {}
      return param;
    }
  } catch (_) {}
  try {
    const saved = localStorage.getItem(VIEW_STORAGE_KEY);
    if (saved === 'datasheet' || saved === 'editorial') return saved;
  } catch (_) {}
  return 'editorial';
}

let currentView = resolveInitialView();
document.documentElement.dataset.view = currentView;

const headerEl = document.querySelector('header');
let viewToggleBtn = null;
let hudEl = null;

function syncViewUI(mode) {
  currentView = mode === 'datasheet' ? 'datasheet' : 'editorial';
  if (viewToggleBtn) {
    const isDatasheet = currentView === 'datasheet';
    viewToggleBtn.textContent = isDatasheet ? 'VIEW: DATASHEET' : 'VIEW: EDITORIAL';
    viewToggleBtn.setAttribute('aria-pressed', String(isDatasheet));
  }
  if (hudEl) {
    const modeSpan = hudEl.querySelector('[data-hud-mode]');
    if (modeSpan) modeSpan.textContent = currentView.toUpperCase();
  }
}

function setViewMode(mode) {
  const next = mode === 'datasheet' ? 'datasheet' : 'editorial';
  document.documentElement.dataset.view = next;
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, next);
  } catch (_) {}
  syncViewUI(next);
}

if (headerEl) {
  viewToggleBtn = document.createElement('button');
  viewToggleBtn.type = 'button';
  viewToggleBtn.className = 'view-toggle no-print';
  viewToggleBtn.setAttribute('aria-label', 'Toggle Editorial or Datasheet view mode');
  viewToggleBtn.addEventListener('click', () => {
    setViewMode(currentView === 'datasheet' ? 'editorial' : 'datasheet');
  });
  headerEl.appendChild(viewToggleBtn);

  // Inject .datasheet-hud directly after <header>
  hudEl = document.createElement('div');
  hudEl.className = 'datasheet-hud no-print';
  hudEl.setAttribute('role', 'status');
  hudEl.setAttribute('aria-live', 'polite');
  const elapsed = (typeof performance !== 'undefined' ? performance.now() : 0) - renderStart;
  const domCount = document.getElementsByTagName('*').length;
  hudEl.innerHTML =
    '<span>DOC: <strong>JAN-01-REV26</strong> &middot; DEPS: <strong>0</strong></span>' +
    `<span>MODE: <strong data-hud-mode>${currentView.toUpperCase()}</strong> &middot; ` +
    `DOM: <strong data-hud-dom>${domCount}</strong> NODES &middot; ` +
    `RENDER: <strong data-hud-render>${elapsed.toFixed(1)} MS</strong> ` +
    '<button type="button" class="hud-flight-btn" aria-pressed="true">[FLIGHT: ACTIVE]</button></span>';
  headerEl.insertAdjacentElement('afterend', hudEl);
  syncViewUI(currentView);

  const updateHudMetrics = () => {
    if (!hudEl) return;
    const domSpan = hudEl.querySelector('[data-hud-dom]');
    const renderSpan = hudEl.querySelector('[data-hud-render]');
    if (domSpan) domSpan.textContent = String(document.getElementsByTagName('*').length);
    if (renderSpan && typeof performance !== 'undefined') {
      renderSpan.textContent = `${(performance.now() - renderStart).toFixed(1)} MS`;
    }
  };
  if (document.readyState === 'complete') {
    requestAnimationFrame(updateHudMetrics);
  } else {
    window.addEventListener('load', () => requestAnimationFrame(updateHudMetrics), { once: true });
  }
}

// Keep view toggle synchronized if instruments.js updates data-view directly
if (typeof MutationObserver === 'function') {
  const obs = new MutationObserver(() => {
    const mode = document.documentElement.dataset.view === 'datasheet' ? 'datasheet' : 'editorial';
    if (mode !== currentView) syncViewUI(mode);
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-view'] });
}

// Keyboard shortcut '/' focuses JAN-OS console input
document.addEventListener('keydown', (e) => {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
  const target = e.target;
  if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"]')) {
    return;
  }
  const consoleInput = document.querySelector('.console-input');
  if (consoleInput) {
    e.preventDefault();
    consoleInput.focus();
    consoleInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  const consoleEl = document.getElementById('jan-os-console');
  if (consoleEl) {
    e.preventDefault();
    consoleEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  e.preventDefault();
  window.location.href = 'index.html#jan-os-console';
});

// Clipboard copy buttons
function copyTextFallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (_) {}
  document.body.removeChild(ta);
  return ok;
}

document.querySelectorAll('[data-copy]').forEach((btn) => {
  const originalLabel = btn.textContent;
  let timer = null;
  btn.addEventListener('click', async () => {
    const value = btn.dataset.copy || '';
    if (!value) return;
    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(value);
        copied = true;
      } catch (_) {
        copied = copyTextFallback(value);
      }
    } else {
      copied = copyTextFallback(value);
    }
    if (copied) {
      btn.textContent = 'Copied';
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        btn.textContent = originalLabel;
      }, 1800);
    }
  });
});

// Autonomous Floating ASCII Scout Spaceship (#ascii-roamer)
(function initAsciiRoamer() {
  if (!document.body) return;
  const FLIGHT_STORAGE_KEY = 'jargon-flight';
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resolveFlightState() {
    try {
      const saved = localStorage.getItem(FLIGHT_STORAGE_KEY);
      if (saved === 'active' || saved === 'docked') return saved === 'active';
    } catch (_) {}
    return !reducedMotion;
  }

  let flightActive = resolveFlightState();
  const flightBtn = document.querySelector('.hud-flight-btn');

  const SPRITES = {
    E:  '  /|__    \n=[###|==> \n  \\|--    \n   \'      ',
    NE: '     /^   \n   /##/   \n =|##/    \n  *       ',
    N:  '    /\\    \n   /##\\   \n  =|==|=  \n   *  *   ',
    NW: '  ^\\      \n   \\##\\   \n    \\##|= \n       *  ',
    W:  '    __|\\  \n<==|###]= \n    --|/  \n      \'   ',
    SW: '       *  \n    /##|= \n   /##/   \n  v/      ',
    S:  '   *  *   \n  =|==|=  \n   \\##/   \n    \\/    ',
    SE: '  *       \n =|##\\    \n   \\##\\   \n     \\v   ',
  };
  const DIRS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const SPARK_GLYPHS = ['*', '+', ':', '·'];
  const MAX_POOL = 14;

  const roamer = document.createElement('div');
  roamer.id = 'ascii-roamer';
  roamer.className = 'ascii-roamer no-print';
  roamer.setAttribute('aria-hidden', 'true');
  const spritePre = document.createElement('span');
  spritePre.className = 'roamer-sprite';
  const tagSpan = document.createElement('span');
  tagSpan.className = 'roamer-tag';
  roamer.appendChild(spritePre);
  roamer.appendChild(tagSpan);
  document.body.appendChild(roamer);

  const pool = [];
  for (let i = 0; i < MAX_POOL; i++) {
    const el = document.createElement('span');
    el.className = 'roamer-particle no-print';
    el.setAttribute('aria-hidden', 'true');
    el.style.opacity = '0';
    el.textContent = SPARK_GLYPHS[i % SPARK_GLYPHS.length];
    document.body.appendChild(el);
    pool.push({ el, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.55, active: false });
  }
  let poolCursor = 0;

  let rafId = 0;
  let lastTs = 0;
  let phase = 0.4;
  let boostUntil = 0;
  let lastEmit = 0;
  let shipX = Math.max(40, window.innerWidth - 180);
  let shipY = 128;

  function pickSprite(vx, vy) {
    const angle = Math.atan2(vy, vx);
    const idx = ((Math.round((angle / (Math.PI * 2)) * 8) % 8) + 8) % 8;
    return SPRITES[DIRS[idx]];
  }

  function emitSpark(x, y, dirX, dirY, boosting) {
    const p = pool[poolCursor];
    poolCursor = (poolCursor + 1) % MAX_POOL;
    const mag = Math.hypot(dirX, dirY) || 1;
    const nx = dirX / mag;
    const ny = dirY / mag;
    p.x = x + 30 - nx * 24 + (Math.random() - 0.5) * 6;
    p.y = y + 22 - ny * 18 + (Math.random() - 0.5) * 6;
    p.vx = -nx * (boosting ? 65 : 34) + (Math.random() - 0.5) * 14;
    p.vy = -ny * (boosting ? 65 : 34) + (Math.random() - 0.5) * 14;
    p.maxLife = boosting ? 0.65 : 0.48;
    p.life = p.maxLife;
    p.active = true;
    p.el.textContent = SPARK_GLYPHS[(poolCursor + (boosting ? 0 : 1)) % SPARK_GLYPHS.length];
    p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
    p.el.style.opacity = '0.9';
  }

  function clearParticles() {
    for (let i = 0; i < pool.length; i++) {
      pool[i].active = false;
      pool[i].el.style.opacity = '0';
    }
  }

  function syncFlightUI() {
    if (flightBtn) {
      flightBtn.textContent = flightActive ? '[FLIGHT: ACTIVE]' : '[FLIGHT: DOCKED]';
      flightBtn.setAttribute('aria-pressed', String(flightActive));
    }
    if (!flightActive) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      clearParticles();
      const dockX = Math.max(16, window.innerWidth - 155);
      const dockY = 122;
      spritePre.textContent = SPRITES.W;
      tagSpan.textContent = 'JAN-01 // DOCKED';
      roamer.style.opacity = '0.78';
      roamer.style.transform = `translate3d(${dockX}px, ${dockY}px, 0)`;
    } else {
      roamer.style.opacity = '1';
      lastTs = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }
  }

  function tick(ts) {
    if (!flightActive) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    const boosting = ts < boostUntil;
    const speedScale = boosting ? 2.5 : 1.0;
    phase += dt * 0.48 * speedScale;

    const vw = Math.max(320, window.innerWidth);
    const vh = Math.max(320, window.innerHeight);
    const minX = 24;
    const maxX = Math.max(80, vw - 140);
    const minY = 96;
    const maxY = Math.max(180, vh - 110);
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const rx = (maxX - minX) * 0.46;
    const ry = (maxY - minY) * 0.44;

    const nextX = cx + Math.sin(phase) * rx;
    const nextY = cy + Math.sin(phase * 2) * ry * 0.78;
    const vx = (nextX - shipX) / Math.max(dt, 0.008);
    const vy = (nextY - shipY) / Math.max(dt, 0.008);
    shipX = nextX;
    shipY = nextY;

    spritePre.textContent = pickSprite(vx, vy);
    tagSpan.textContent = boosting ? 'JAN-01 // BOOST · SCROLL TRACK' : 'JAN-01 // ALT NOMINAL';
    roamer.style.transform = `translate3d(${shipX.toFixed(1)}px, ${shipY.toFixed(1)}px, 0)`;

    if (ts - lastEmit > (boosting ? 36 : 95)) {
      lastEmit = ts;
      emitSpark(shipX, shipY, vx, vy, boosting);
    }

    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.el.style.opacity = '0';
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
        p.el.style.opacity = (p.life / p.maxLife).toFixed(2);
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!flightActive) return;
      boostUntil = performance.now() + 700;
    },
    { passive: true }
  );

  if (flightBtn) {
    flightBtn.addEventListener('click', () => {
      flightActive = !flightActive;
      try {
        localStorage.setItem(FLIGHT_STORAGE_KEY, flightActive ? 'active' : 'docked');
      } catch (_) {}
      syncFlightUI();
    });
  }

  window.addEventListener('resize', () => {
    if (!flightActive) syncFlightUI();
  });

  syncFlightUI();
})();
