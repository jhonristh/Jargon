/* [data-ascii-wave] — Animated ASCII carrier & orbital dividers with cached widths and visibility pause. */
(function () {
  'use strict';

  const U = window.JargonUtils;
  const REDUCED_MOTION_QUERY = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => REDUCED_MOTION_QUERY.matches;

  function initAsciiWaveDividers() {
    const dividers = [...document.querySelectorAll('[data-ascii-wave]')];
    if (!dividers.length) return;

    dividers.forEach((el) => {
      if (el.dataset.enhanced === '1') return;
      el.dataset.enhanced = '1';

      const kind = el.dataset.asciiWave === 'orbit' ? 'orbit' : 'rf';
      let cachedWidth = el.clientWidth || 860;
      let lastText = '';
      let phase = 0;
      let isVisible = true;
      let rafId = null;
      let lastT = performance.now();

      function drawWave() {
        const cols = Math.max(48, Math.min(108, Math.floor(cachedWidth / 7.5)));
        let nextText = '';

        if (kind === 'rf') {
          const prefix = 'RF//1000kHz ';
          const span = Math.max(24, cols - prefix.length);
          let top = prefix;
          let mid = ' '.repeat(prefix.length);
          let bot = ' '.repeat(prefix.length);
          for (let i = 0; i < span; i++) {
            const x = i / span;
            const env = 0.55 + 0.45 * Math.cos(x * Math.PI * 4 - phase * 0.9);
            const car = Math.sin(i * 0.72 + phase * 3.2) * env;
            top += car > 0.48 ? '^' : car > 0.15 ? '.' : ' ';
            mid += Math.abs(car) <= 0.2 ? '-' : car > 0 ? '~' : '=';
            bot += car < -0.48 ? 'v' : car < -0.15 ? '.' : ' ';
          }
          nextText = `${top}\n${mid}\n${bot}`;
        } else {
          const prefix = 'LEO//51.6° ';
          const span = Math.max(24, cols - prefix.length);
          const shipCol = Math.floor(((phase * 0.16) % 1) * Math.max(1, span - 8));
          const rows = [new Array(cols).fill(' '), new Array(cols).fill(' '), new Array(cols).fill(' ')];
          for (let c = 0; c < prefix.length; c++) rows[1][c] = prefix[c];
          for (let i = 0; i < span; i++) {
            const y = Math.sin((i / span) * Math.PI * 2.5 - phase * 0.75);
            const rIdx = y > 0.35 ? 0 : y < -0.35 ? 2 : 1;
            rows[rIdx][prefix.length + i] = i % 6 === 0 ? '+' : rIdx === 1 ? '─' : '·';
          }
          const tag = '*JAN-01>';
          const shipY = Math.sin((shipCol / span) * Math.PI * 2.5 - phase * 0.75);
          const shipRow = shipY > 0.35 ? 0 : shipY < -0.35 ? 2 : 1;
          for (let k = 0; k < tag.length && prefix.length + shipCol + k < cols; k++) {
            rows[shipRow][prefix.length + shipCol + k] = tag[k];
          }
          nextText = `${rows[0].join('')}\n${rows[1].join('')}\n${rows[2].join('')}`;
        }

        if (nextText !== lastText) {
          lastText = nextText;
          el.textContent = nextText;
        }
      }

      const canAnimate = () => isVisible && !document.hidden && !prefersReducedMotion();

      function step(nowMs) {
        if (!canAnimate()) {
          rafId = null;
          return;
        }
        const dt = Math.min(0.05, (nowMs - lastT) / 1000);
        lastT = nowMs;
        phase += dt * 1.4;
        drawWave();
        rafId = requestAnimationFrame(step);
      }

      function ensureWaveLoop() {
        drawWave();
        if (canAnimate() && rafId === null) {
          lastT = performance.now();
          rafId = requestAnimationFrame(step);
        } else if (!canAnimate() && rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (entry && entry.contentRect.width) {
            cachedWidth = entry.contentRect.width;
            drawWave();
          }
        });
        ro.observe(el);
      } else {
        window.addEventListener(
          'resize',
          () => {
            cachedWidth = el.clientWidth || 860;
            drawWave();
          },
          { passive: true }
        );
      }

      if (typeof IntersectionObserver === 'function') {
        const io = new IntersectionObserver(
          (entries) => {
            isVisible = entries.some((entry) => entry.isIntersecting);
            ensureWaveLoop();
          },
          { threshold: 0.01 }
        );
        io.observe(el);
      }

      REDUCED_MOTION_QUERY.addEventListener('change', ensureWaveLoop);
      document.addEventListener('visibilitychange', ensureWaveLoop);
      ensureWaveLoop();
    });
  }

  const start = () => (U ? U.safeInit('ascii-waves', initAsciiWaveDividers) : initAsciiWaveDividers());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
