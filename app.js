(function () {
  'use strict';

  const renderStart = typeof performance !== 'undefined' ? performance.now() : 0;
  const U = window.JargonUtils || {
    VIEW_STORAGE_KEY: 'jargon-view',
    el: (tag, attrs, ...children) => {
      const node = document.createElement(tag);
      if (attrs) {
        Object.entries(attrs).forEach(([k, v]) => {
          if (v === null || v === undefined || v === false) return;
          if (k === 'class') node.className = String(v);
          else if (k === 'text') node.textContent = String(v);
          else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
          else if (v === true) node.setAttribute(k, '');
          else node.setAttribute(k, String(v));
        });
      }
      children.flat().forEach((c) => {
        if (c !== null && c !== undefined && c !== false) node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
      });
      return node;
    },
    readStorage: (k) => {
      try {
        return localStorage.getItem(k);
      } catch (_) {
        return null;
      }
    },
    writeStorage: (k, v) => {
      try {
        localStorage.setItem(k, v);
        return true;
      } catch (_) {
        return false;
      }
    },
    copyText: async (text) => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch (_) {}
      return false;
    },
    setViewMode: (mode) => {
      const next = mode === 'datasheet' ? 'datasheet' : 'editorial';
      document.documentElement.dataset.view = next;
      return next;
    },
    setButtonFlash: (btn, orig, label) => {
      btn.textContent = label;
      setTimeout(() => {
        btn.textContent = orig;
      }, 1800);
    },
  };

  // Mobile navigation menu with Escape & outside-click dismissal
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('nav');
  if (menu && nav) {
    const setMenuOpen = (open) => {
      menu.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
    };
    menu.addEventListener('click', () => {
      setMenuOpen(menu.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        menu.focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (menu.getAttribute('aria-expanded') === 'true' && !menu.contains(e.target) && !nav.contains(e.target)) {
        setMenuOpen(false);
      }
    });
  }

  // Project & catalog category filters
  const filterBtns = [...document.querySelectorAll('[data-filter]')];
  filterBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      filterBtns.forEach((x) => {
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

  // Scoped accessible keyboard tabs
  document.querySelectorAll('[role="tablist"]').forEach((tablist) => {
    const groupTabs = [...tablist.querySelectorAll('[data-tab]')];
    if (!groupTabs.length) return;
    const selectTab = (btn) => {
      groupTabs.forEach((x) => {
        const active = x === btn;
        x.classList.toggle('active', active);
        x.setAttribute('aria-selected', String(active));
        x.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(x.dataset.tab);
        if (panel) panel.hidden = !active;
      });
    };
    groupTabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => selectTab(btn));
      btn.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
          e.preventDefault();
          const nextIdx =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? groupTabs.length - 1
                : (idx + (e.key === 'ArrowRight' ? 1 : groupTabs.length - 1)) % groupTabs.length;
          selectTab(groupTabs[nextIdx]);
          groupTabs[nextIdx].focus();
        }
      });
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
      const semPanel = document.getElementById('seminars');
      if (semPanel) {
        semPanel.removeAttribute('role');
        semPanel.removeAttribute('aria-labelledby');
      }
    }
  }

  // Certificate / figure thumbnail lightbox with focus return & error fallback
  const thumbs = [...document.querySelectorAll('.thumb')];
  if (thumbs.length && typeof HTMLDialogElement === 'function') {
    const lbCap = U.el('span', { class: 'lb-cap' });
    const lbClose = U.el('button', { type: 'button', class: 'lb-close', text: 'Close [Esc]' });
    const lbImg = U.el('img', { alt: '' });
    const dlg = U.el('dialog', { class: 'lightbox', 'aria-label': 'Preview' }, U.el('div', { class: 'lb-bar' }, lbCap, lbClose), lbImg);
    document.body.appendChild(dlg);

    let lastTrigger = null;
    lbImg.addEventListener('error', () => {
      lbCap.textContent = 'Preview could not be loaded.';
      lbImg.hidden = true;
    });
    const openLb = (img) => {
      lastTrigger = img;
      const label = img.alt || 'Preview';
      lbImg.hidden = false;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = label;
      lbCap.textContent = label;
      dlg.setAttribute('aria-label', label);
      dlg.showModal();
    };
    lbClose.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => {
      if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
      lastTrigger = null;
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

  // Dual-view mode: [EDITORIAL | DATASHEET]
  function resolveInitialView() {
    try {
      const param = new URLSearchParams(window.location.search).get('view');
      if (param === 'datasheet' || param === 'editorial') {
        U.writeStorage(U.VIEW_STORAGE_KEY, param);
        return param;
      }
    } catch (_) {}
    const saved = U.readStorage(U.VIEW_STORAGE_KEY);
    return saved === 'datasheet' || saved === 'editorial' ? saved : 'editorial';
  }

  let currentView = resolveInitialView();
  document.documentElement.dataset.view = currentView;

  const headerEl = document.querySelector('header');
  let viewToggleBtn = null;
  let hudModeEl = null;
  let flightBtn = null;

  function syncViewUI(mode) {
    currentView = mode === 'datasheet' ? 'datasheet' : 'editorial';
    if (viewToggleBtn) {
      const isDatasheet = currentView === 'datasheet';
      viewToggleBtn.textContent = isDatasheet ? 'VIEW: DATASHEET' : 'VIEW: EDITORIAL';
      viewToggleBtn.setAttribute('aria-pressed', String(isDatasheet));
    }
    if (hudModeEl) hudModeEl.textContent = currentView.toUpperCase();
  }

  if (headerEl) {
    viewToggleBtn = U.el('button', {
      type: 'button',
      class: 'view-toggle no-print',
      'aria-label': 'Toggle Editorial or Datasheet view mode',
      onClick: () => {
        const next = U.setViewMode(currentView === 'datasheet' ? 'editorial' : 'datasheet');
        syncViewUI(next);
      },
    });
    headerEl.appendChild(viewToggleBtn);

    hudModeEl = U.el('strong', { dataset: { hudMode: '' }, text: currentView.toUpperCase() });
    const hudDomEl = U.el('strong', { dataset: { hudDom: '' }, text: '...' });
    const hudRenderEl = U.el('strong', { dataset: { hudRender: '' }, text: '...' });
    flightBtn = U.el('button', { type: 'button', class: 'hud-flight-btn', 'aria-pressed': 'true', text: '[FLIGHT: ACTIVE]' });

    const hudEl = U.el(
      'div',
      { class: 'datasheet-hud no-print', role: 'status', 'aria-live': 'polite' },
      U.el('span', null, 'DOC: ', U.el('strong', { text: 'JAN-01-REV26' }), ' · DEPS: ', U.el('strong', { text: '0' })),
      U.el('span', null, 'MODE: ', hudModeEl, ' · DOM: ', hudDomEl, ' NODES · INIT: ', hudRenderEl, ' ', flightBtn)
    );
    headerEl.insertAdjacentElement('afterend', hudEl);
    syncViewUI(currentView);

    const updateHudMetrics = () => {
      hudDomEl.textContent = String(document.getElementsByTagName('*').length);
      if (typeof performance !== 'undefined') {
        hudRenderEl.textContent = `${(performance.now() - renderStart).toFixed(1)} MS`;
      }
    };
    if (document.readyState === 'complete') requestAnimationFrame(updateHudMetrics);
    else window.addEventListener('load', () => requestAnimationFrame(updateHudMetrics), { once: true });
  }

  window.addEventListener('jargonviewchange', (e) => {
    if (e.detail && e.detail.mode) syncViewUI(e.detail.mode);
  });

  // Print action buttons (replaces inline onclick for strict CSP)
  document.querySelectorAll('[data-print]').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });

  // Keyboard shortcut '/' focuses JAN-OS console input
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target;
    if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"]')) return;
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

  // Clipboard copy buttons with explicit failure feedback
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const originalLabel = btn.textContent;
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy || '';
      if (!value) return;
      const copied = await U.copyText(value);
      U.setButtonFlash(btn, originalLabel, copied ? 'Copied' : 'Copy failed');
    });
  });

  // Autonomous Floating ASCII Scout Spaceship (#ascii-roamer)
  (function initAsciiRoamer() {
    if (!document.body) return;
    const FLIGHT_STORAGE_KEY = 'jargon-flight';
    const reducedMotionQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const reducedMotion = () => Boolean(reducedMotionQuery && reducedMotionQuery.matches);

    const saved = U.readStorage(FLIGHT_STORAGE_KEY);
    let flightActive = saved === 'active' || saved === 'docked' ? saved === 'active' : !reducedMotion();

    const SPRITES = {
      E: "  /|__    \n=[###|==> \n  \\|--    \n   '      ",
      NE: '     /^   \n   /##/   \n =|##/    \n  *       ',
      N: '    /\\    \n   /##\\   \n  =|==|=  \n   *  *   ',
      NW: '  ^\\      \n   \\##\\   \n    \\##|= \n       *  ',
      W: "    __|\\  \n<==|###]= \n    --|/  \n      '   ",
      SW: '       *  \n    /##|= \n   /##/   \n  v/      ',
      S: '   *  *   \n  =|==|=  \n   \\##/   \n    \\/    ',
      SE: '  *       \n =|##\\    \n   \\##\\   \n     \\v   ',
    };
    const DIRS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
    const SPARK_GLYPHS = ['*', '+', ':', '·'];
    const MAX_POOL = 14;

    const spritePre = U.el('span', { class: 'roamer-sprite' });
    const tagSpan = U.el('span', { class: 'roamer-tag' });
    const roamer = U.el('div', { id: 'ascii-roamer', class: 'ascii-roamer no-print', 'aria-hidden': 'true' }, spritePre, tagSpan);
    document.body.appendChild(roamer);

    const pool = [];
    for (let i = 0; i < MAX_POOL; i++) {
      const pEl = U.el('span', { class: 'roamer-particle no-print', 'aria-hidden': 'true', text: SPARK_GLYPHS[i % SPARK_GLYPHS.length] });
      pEl.style.opacity = '0';
      document.body.appendChild(pEl);
      pool.push({ el: pEl, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.55, active: false });
    }

    let poolCursor = 0;
    let rafId = 0;
    let lastTs = 0;
    let phase = 0.4;
    let boostUntil = 0;
    let lastEmit = 0;
    let lastSprite = '';
    let lastTag = '';
    let vw = Math.max(320, window.innerWidth);
    let vh = Math.max(320, window.innerHeight);
    let shipX = Math.max(40, vw - 180);
    let shipY = 128;

    const setSprite = (sprite) => {
      if (sprite !== lastSprite) {
        lastSprite = sprite;
        spritePre.textContent = sprite;
      }
    };
    const setTag = (tag) => {
      if (tag !== lastTag) {
        lastTag = tag;
        tagSpan.textContent = tag;
      }
    };

    function pickSprite(vx, vy) {
      const idx = ((Math.round((Math.atan2(vy, vx) / (Math.PI * 2)) * 8) % 8) + 8) % 8;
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

    const canRun = () => flightActive && !document.hidden && !reducedMotion();

    function syncFlightUI() {
      if (flightBtn) {
        flightBtn.textContent = flightActive ? '[FLIGHT: ACTIVE]' : '[FLIGHT: DOCKED]';
        flightBtn.setAttribute('aria-pressed', String(flightActive));
      }
      if (!canRun()) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (!flightActive || reducedMotion()) {
          clearParticles();
          setSprite(SPRITES.W);
          setTag(reducedMotion() ? 'JAN-01 // STATIC' : 'JAN-01 // DOCKED');
          roamer.style.opacity = '0.78';
          roamer.style.transform = `translate3d(${Math.max(16, vw - 155)}px, 122px, 0)`;
        }
      } else {
        roamer.style.opacity = '1';
        lastTs = 0;
        if (!rafId) rafId = requestAnimationFrame(tick);
      }
    }

    function tick(ts) {
      if (!canRun()) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const boosting = ts < boostUntil;
      phase += dt * 0.48 * (boosting ? 2.5 : 1.0);

      const minX = 24;
      const maxX = Math.max(80, vw - 140);
      const minY = 96;
      const maxY = Math.max(180, vh - 110);
      const nextX = (minX + maxX) * 0.5 + Math.sin(phase) * (maxX - minX) * 0.46;
      const nextY = (minY + maxY) * 0.5 + Math.sin(phase * 2) * (maxY - minY) * 0.44 * 0.78;
      const vx = (nextX - shipX) / Math.max(dt, 0.008);
      const vy = (nextY - shipY) / Math.max(dt, 0.008);
      shipX = nextX;
      shipY = nextY;

      setSprite(pickSprite(vx, vy));
      setTag(boosting ? 'JAN-01 // BOOST · SCROLL TRACK' : 'JAN-01 // ALT NOMINAL');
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
        if (canRun()) boostUntil = performance.now() + 700;
      },
      { passive: true }
    );

    if (flightBtn) {
      flightBtn.addEventListener('click', () => {
        flightActive = !flightActive;
        U.writeStorage(FLIGHT_STORAGE_KEY, flightActive ? 'active' : 'docked');
        syncFlightUI();
      });
    }

    window.addEventListener(
      'resize',
      () => {
        vw = Math.max(320, window.innerWidth);
        vh = Math.max(320, window.innerHeight);
        if (!flightActive) syncFlightUI();
      },
      { passive: true }
    );
    document.addEventListener('visibilitychange', syncFlightUI);
    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', syncFlightUI);
    }

    syncFlightUI();
  })();
})();
