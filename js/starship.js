/* #ascii-starship-stage — Interactive 3D ASCII Spacecraft (CSM-JAN01) with cached layout & visibility pause. */
(function () {
  'use strict';

  const U = window.JargonUtils;
  const REDUCED_MOTION_QUERY = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => REDUCED_MOTION_QUERY.matches;

  function initAsciiStarship() {
    const stageEl = document.getElementById('ascii-starship-stage');
    const canvas = document.getElementById('ascii-ship-canvas');
    if (!stageEl || !canvas || stageEl.dataset.enhanced === '1') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    stageEl.dataset.enhanced = '1';

    const fallbackEl = document.getElementById('ascii-ship-fallback');
    if (fallbackEl) fallbackEl.hidden = true;

    const modeEl = document.getElementById('ship-val-mode');
    const pitchEl = document.getElementById('ship-gauge-pitch');
    const yawEl = document.getElementById('ship-gauge-yaw');
    const rollEl = document.getElementById('ship-gauge-roll');
    const thrustEl = document.getElementById('ship-gauge-thrust');
    const velEl = document.getElementById('ship-val-vel');

    const btnBurn = document.getElementById('ship-btn-burn');
    const btnExplode = document.getElementById('ship-btn-explode');
    const btnCharset = document.getElementById('ship-btn-charset');
    const btnCopy = document.getElementById('ship-btn-copy');

    const COLS = 76;
    const ROWS = 34;
    const LOGICAL_W = Number(canvas.getAttribute('width')) || 560;
    const LOGICAL_H = Number(canvas.getAttribute('height')) || 420;
    const SHADED_RAMP = [' ', '.', ':', '-', '=', '+', '*', '#', '%', '@'];
    const BLUEPRINT_RAMP = [' ', '·', '.', ':', '-', '+', '/', '|', '#', '@'];

    const cs = getComputedStyle(document.documentElement);
    const pal = {
      font: cs.getPropertyValue('--font-mono').trim() || '"DM Mono", monospace',
      ink: cs.getPropertyValue('--ink').trim() || '#e5f5e9',
      muted: cs.getPropertyValue('--muted').trim() || '#9bb7a2',
      green: cs.getPropertyValue('--green').trim() || '#8cf5b3',
      accent2: cs.getPropertyValue('--accent-2').trim() || '#d7e888',
    };

    const modelPoints = [];
    const addPt = (x, y, z, nx, ny, nz, stage, role, wx = 0, wy = 0, wz = 0) => {
      const nLen = Math.hypot(nx, ny, nz) || 1;
      modelPoints.push({ x, y, z, nx: nx / nLen, ny: ny / nLen, nz: nz / nLen, stage, role, wx, wy, wz });
    };

    // Stage 0: Command Cone + Docking Probe
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const x = 0.48 + t * 0.96;
      const r = 0.78 - t * 0.56;
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * Math.PI * 2;
        addPt(x, r * Math.cos(a), r * Math.sin(a), 0.52, Math.cos(a), Math.sin(a), 0, i === 13 ? 'beacon' : 'hull');
      }
    }
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2;
      addPt(0.46, 0.8 * Math.cos(a), 0.8 * Math.sin(a), 0.15, Math.cos(a), Math.sin(a), 0, 'hull');
    }
    for (let k = 0; k < 12; k++) {
      const x = 1.48 + (k / 11) * 0.58;
      addPt(x, k === 11 ? 0.08 : 0.04, 0, 1, 0.2, 0, 0, k >= 9 ? 'beacon' : 'probe');
    }

    // Stage 1: Ribbed Cylindrical Service Hull
    for (let i = 0; i < 13; i++) {
      const x = -0.94 + (i / 12) * 1.34;
      const r = i % 3 === 0 ? 0.81 : 0.76;
      for (let j = 0; j < 16; j++) {
        const a = (j / 16) * Math.PI * 2;
        addPt(x, r * Math.cos(a), r * Math.sin(a), i % 3 === 0 ? 0.12 : 0, Math.cos(a), Math.sin(a), 1, 'hull');
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = -0.96 + i * 0.04;
      for (let j = 0; j < 13; j++) {
        const a = (j / 13) * Math.PI * 2;
        const r = 0.28 + (i / 3) * 0.46;
        addPt(x, r * Math.cos(a), r * Math.sin(a), -1, 0.2 * Math.cos(a), 0.2 * Math.sin(a), 1, 'hull');
      }
    }

    // Stage 2: 4x Cruciform Solar Array Wings
    [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((ang) => {
      const wy = Math.cos(ang);
      const wz = Math.sin(ang);
      const ty = -wz;
      const tz = wy;
      for (let rIdx = 0; rIdx < 10; rIdx++) {
        const rad = 0.96 + (rIdx / 9) * 1.58;
        for (let cIdx = 0; cIdx < 6; cIdx++) {
          const chord = -0.35 + (cIdx / 5) * 0.7;
          const isGrid = rIdx % 3 === 0 || cIdx === 0 || cIdx === 5;
          addPt(
            -0.24 + chord,
            rad * wy + (cIdx % 2 === 0 ? 0.01 : -0.01) * ty,
            rad * wz + (cIdx % 2 === 0 ? 0.01 : -0.01) * tz,
            0.3,
            ty * 0.8 + wy * 0.2,
            tz * 0.8 + wz * 0.2,
            2,
            isGrid ? 'wing-frame' : 'wing',
            0,
            wy,
            wz
          );
        }
      }
    });

    // Stage 3: SPS Rocket Engine Bell + 4 RCS Nozzles
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const x = -1.02 - t * 0.82;
      const r = 0.18 + Math.pow(t, 0.72) * 0.38;
      for (let j = 0; j < 12; j++) {
        const a = (j / 12) * Math.PI * 2;
        addPt(x, r * Math.cos(a), r * Math.sin(a), -0.45, Math.cos(a), Math.sin(a), 3, i === 8 ? 'bell-lip' : 'bell');
      }
    }
    const rcsTips = [];
    [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].forEach((ang) => {
      rcsTips.push({ x: 0.18, y: 0.86 * 1.08 * Math.cos(ang), z: 0.86 * 1.08 * Math.sin(ang), ny: Math.cos(ang), nz: Math.sin(ang) });
      for (let k = 0; k < 10; k++) {
        const dr = 0.82 + Math.floor(k / 2) * 0.04;
        addPt(0.18 + (k % 2 === 0 ? 0.06 : -0.06), dr * Math.cos(ang), dr * Math.sin(ang), 0.2, Math.cos(ang), Math.sin(ang), 3, 'rcs');
      }
    });

    // Stage 4: Tilted Orbital Trajectory Ring
    for (let k = 0; k < 84; k++) {
      const a = (k / 84) * Math.PI * 2;
      const ryFlat = 2.85 * Math.sin(a);
      const tilt = 0.44;
      addPt(2.85 * Math.cos(a), ryFlat * Math.cos(tilt), ryFlat * Math.sin(tilt), 0, Math.sin(tilt), Math.cos(tilt), 4, 'ring');
    }

    const state = {
      pitch: 0.36,
      yaw: -0.58,
      roll: 0.22,
      targetCursorPitch: 0,
      targetCursorYaw: 0,
      cursorPitch: 0,
      cursorYaw: 0,
      velYaw: 0,
      velPitch: 0,
      dragging: false,
      lastPtrX: 0,
      lastPtrY: 0,
      explodeTarget: 0,
      explodeT: 0,
      blueprint: false,
      burnUntil: 0,
      isVisible: true,
      lastGaugeMs: 0,
      time: 0,
    };

    let cachedCssW = LOGICAL_W;
    let cachedCssH = LOGICAL_H;
    let cachedDpr = Math.min(window.devicePixelRatio || 1, 2);

    function measureCanvas(widthOverride) {
      const w = widthOverride || canvas.getBoundingClientRect().width || LOGICAL_W;
      cachedCssW = Math.max(320, Math.round(w));
      cachedCssH = Math.round((cachedCssW / LOGICAL_W) * LOGICAL_H);
      cachedDpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(cachedCssW * cachedDpr);
      const targetH = Math.round(cachedCssH * cachedDpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    }
    measureCanvas();

    const zBuf = new Float32Array(COLS * ROWS);
    const charBuf = new Array(COLS * ROWS);
    const colorBuf = new Array(COLS * ROWS);

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const lNorm = Math.hypot(0.45, 0.72, 0.53);
    const Lx = 0.45 / lNorm;
    const Ly = 0.72 / lNorm;
    const Lz = 0.53 / lNorm;

    function rotateXYZ(x, y, z, rx, ry, rz) {
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const x2 = x * cy + z1 * sy;
      const z2 = -x * sy + z1 * cy;
      const cz = Math.cos(rz), sz = Math.sin(rz);
      return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
    }

    function projectToGrid(wx, wy, wz, cellW, cellH, cssW, cssH) {
      const depth = 6.2 - wz;
      if (depth <= 0.6) return null;
      const scale = Math.min(cssW, cssH) * 0.92;
      const sx = cssW * 0.5 + (wx / depth) * scale;
      const sy = cssH * 0.5 - (wy / depth) * scale;
      return { col: Math.round(sx / cellW), row: Math.round(sy / cellH), sx, sy, depthInv: 1 / depth };
    }

    function plotCell(col, row, depthInv, ch, colr) {
      if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;
      const idx = row * COLS + col;
      if (depthInv > zBuf[idx]) {
        zBuf[idx] = depthInv;
        charBuf[idx] = ch;
        colorBuf[idx] = colr;
      }
    }

    function fmtDeg(rad) {
      let deg = ((rad * 180) / Math.PI) % 360;
      if (deg > 180) deg -= 360;
      if (deg <= -180) deg += 360;
      if (Math.abs(deg) < 0.05) deg = 0;
      return `${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`;
    }

    function serializeAsciiFrame() {
      const lines = [];
      for (let r = 0; r < ROWS; r++) {
        let rowText = '';
        for (let c = 0; c < COLS; c++) rowText += charBuf[r * COLS + c] || ' ';
        lines.push(rowText.replace(/\s+$/, ''));
      }
      return lines.join('\n');
    }

    function updateTelemetryDOM(nowMs, force) {
      if (!force && nowMs - state.lastGaugeMs < 100) return;
      state.lastGaugeMs = nowMs;
      const burning = nowMs < state.burnUntil;

      if (modeEl) {
        modeEl.textContent = burning ? 'SPS BURN ACTIVE' : state.explodeTarget > 0.5 ? 'EXPLODED 4-STAGE' : 'FLIGHT CONFIG';
      }
      if (pitchEl) pitchEl.textContent = fmtDeg(state.pitch + state.cursorPitch);
      if (yawEl) yawEl.textContent = fmtDeg(state.yaw + state.cursorYaw);
      if (rollEl) rollEl.textContent = fmtDeg(state.roll);

      if (burning) {
        const frac = 1 - Math.max(0, state.burnUntil - nowMs) / 2800;
        const vel = (7.66 + 0.28 * Math.sin(Math.min(1, frac) * Math.PI * 0.5)).toFixed(2);
        if (thrustEl) thrustEl.textContent = '100% BURN';
        if (velEl) velEl.textContent = frac < 0.85 ? '7.66 -> 7.94 KM/S' : `${vel} KM/S`;
      } else {
        if (thrustEl) thrustEl.textContent = `${Math.round(12 + 4 * Math.sin(state.time * 2.1))}% IDLE`;
        if (velEl) velEl.textContent = '7.66 KM/S';
      }
    }

    function renderFrame(nowMs = performance.now()) {
      const cssW = cachedCssW;
      const cssH = cachedCssH;

      ctx.setTransform(cachedDpr, 0, 0, cachedDpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const cellW = cssW / COLS;
      const cellH = cssH / ROWS;
      ctx.font = `500 ${Math.max(9, Math.floor(cellH * 0.94))}px ${pal.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      zBuf.fill(-Infinity);
      charBuf.fill(' ');
      colorBuf.fill(pal.ink);

      const rx = state.roll;
      const ry = state.yaw + state.cursorYaw;
      const rz = state.pitch + state.cursorPitch;
      const ramp = state.blueprint ? BLUEPRINT_RAMP : SHADED_RAMP;
      const stageAcc = { 0: { sx: 0, sy: 0, n: 0 }, 2: { sx: 0, sy: 0, n: 0 }, 3: { sx: 0, sy: 0, n: 0 } };
      const explode = state.explodeT;

      for (let i = 0; i < modelPoints.length; i++) {
        const p = modelPoints[i];
        let px = p.x;
        let py = p.y;
        let pz = p.z;
        if (explode > 0.001) {
          if (p.stage === 0) px += 1.15 * explode;
          else if (p.stage === 1) px += 0.12 * explode;
          else if (p.stage === 2) {
            px -= 0.1 * explode;
            py += p.wy * 0.5 * explode;
            pz += p.wz * 0.5 * explode;
          } else if (p.stage === 3) {
            px -= 1.1 * explode;
          }
        }

        const [vx, vy, vz] = rotateXYZ(px, py, pz, rx, ry, rz);
        const proj = projectToGrid(vx, vy, vz, cellW, cellH, cssW, cssH);
        if (!proj) continue;

        if (stageAcc[p.stage]) {
          stageAcc[p.stage].sx += proj.sx;
          stageAcc[p.stage].sy += proj.sy;
          stageAcc[p.stage].n += 1;
        }

        const [nx, ny, nz] = rotateXYZ(p.nx, p.ny, p.nz, rx, ry, rz);
        const ndotl = clamp(nx * Lx + ny * Ly + nz * Lz, -0.4, 1.0);
        const shadeIdx = clamp(Math.floor(((ndotl + 0.4) / 1.4) * (ramp.length - 1)), 1, ramp.length - 1);

        let ch = ramp[shadeIdx];
        let color = ndotl > 0.18 ? pal.ink : pal.muted;
        if (p.stage === 2) {
          color = pal.accent2;
          ch = p.role === 'wing-frame' ? '+' : state.blueprint ? '─' : '=';
        } else if (p.stage === 4) {
          if (i % 2 === 1) continue;
          color = pal.accent2;
          ch = '·';
        } else if (p.role === 'beacon') {
          color = pal.green;
          ch = Math.sin(state.time * 5) > 0 ? '*' : '+';
        } else if (p.role === 'bell-lip') {
          color = pal.green;
          ch = '#';
        }
        plotCell(proj.col, proj.row, proj.depthInv, ch, color);
      }

      if (explode > 0.08) {
        for (let k = -28; k <= 28; k += 2) {
          const [vx, vy, vz] = rotateXYZ((k / 28) * (2.2 + 0.9 * explode), 0, 0, rx, ry, rz);
          const proj = projectToGrid(vx, vy, vz, cellW, cellH, cssW, cssH);
          if (proj) plotCell(proj.col, proj.row, proj.depthInv - 0.01, '·', pal.green);
        }
      }

      const burning = nowMs < state.burnUntil;
      const plumeCount = burning ? 72 : 16;
      const plumeLen = burning ? 2.6 : 0.85;
      const plumeBaseX = -1.88 - 1.1 * explode;
      const plumeChars = ['*', '+', '~', ':', '·', '^'];
      for (let k = 0; k < plumeCount; k++) {
        const seed = (k * 1.618 + state.time * (burning ? 14 : 5)) % 1;
        const spread = 0.08 + seed * (burning ? 0.56 : 0.22);
        const ang = k * 2.39996 + state.time * 4;
        const [vx, vy, vz] = rotateXYZ(plumeBaseX - seed * plumeLen, spread * Math.cos(ang), spread * Math.sin(ang), rx, ry, rz);
        const proj = projectToGrid(vx, vy, vz, cellW, cellH, cssW, cssH);
        if (proj) plotCell(proj.col, proj.row, proj.depthInv, plumeChars[Math.min(plumeChars.length - 1, Math.floor(seed * plumeChars.length))], pal.green);
      }

      if (burning) {
        const burnProgress = 1 - Math.max(0, state.burnUntil - nowMs) / 2800;
        const ringPhase = (burnProgress * 3) % 1;
        const ringX = plumeBaseX - 0.3 - ringPhase * 1.9;
        const ringR = 0.25 + ringPhase * 0.75;
        for (let j = 0; j < 20; j++) {
          const a = (j / 20) * Math.PI * 2;
          const [vx, vy, vz] = rotateXYZ(ringX, ringR * Math.cos(a), ringR * Math.sin(a), rx, ry, rz);
          const proj = projectToGrid(vx, vy, vz, cellW, cellH, cssW, cssH);
          if (proj) plotCell(proj.col, proj.row, proj.depthInv, 'o', pal.green);
        }
      }

      if (Math.abs(state.velYaw) + Math.abs(state.velPitch) > 0.008) {
        rcsTips.forEach((tip, idx) => {
          for (let p = 1; p <= 3; p++) {
            const dist = p * 0.18 + ((state.time * 6 + idx) % 0.14);
            const [vx, vy, vz] = rotateXYZ(tip.x, tip.y + tip.ny * dist, tip.z + tip.nz * dist, rx, ry, rz);
            const proj = projectToGrid(vx, vy, vz, cellW, cellH, cssW, cssH);
            if (proj) plotCell(proj.col, proj.row, proj.depthInv, p === 1 ? '+' : '·', pal.green);
          }
        });
      }

      for (let r = 0; r < ROWS; r++) {
        const yPx = (r + 0.5) * cellH;
        for (let c = 0; c < COLS; c++) {
          const idx = r * COLS + c;
          const ch = charBuf[idx];
          if (ch !== ' ') {
            ctx.fillStyle = colorBuf[idx];
            ctx.fillText(ch, (c + 0.5) * cellW, yPx);
          }
        }
      }

      const callouts = [
        { stage: 0, label: '01 // CMD CONE', side: 'right' },
        { stage: 2, label: '02 // 4X SOLAR ARRAYS', side: 'left' },
        { stage: 3, label: '03 // SPS ENGINE BELL', side: 'left' },
      ];
      ctx.save();
      ctx.font = `500 10px ${pal.font}`;
      ctx.textBaseline = 'middle';
      callouts.forEach((co) => {
        const acc = stageAcc[co.stage];
        if (!acc || acc.n === 0) return;
        const cx = clamp(acc.sx / acc.n, 60, cssW - 60);
        const cy = clamp(acc.sy / acc.n, 36, cssH - 36);
        const elbowX = co.side === 'right' ? Math.min(cssW - 128, cx + 48) : Math.max(128, cx - 48);
        const elbowY = clamp(cy + (co.stage === 3 ? 28 : -24), 24, cssH - 24);
        const endX = co.side === 'right' ? cssW - 14 : 14;
        ctx.strokeStyle = pal.green;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(elbowX, elbowY);
        ctx.lineTo(endX, elbowY);
        ctx.stroke();
        ctx.fillStyle = pal.ink;
        ctx.textAlign = co.side === 'right' ? 'right' : 'left';
        ctx.fillText(co.label, endX, elbowY - 9);
      });
      ctx.restore();

      updateTelemetryDOM(nowMs, false);
    }

    const canAnimate = () => state.isVisible && !document.hidden && !prefersReducedMotion();
    let rafId = null;
    let lastTs = performance.now();

    function tick(nowMs) {
      if (!canAnimate()) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTs) / 1000));
      lastTs = nowMs;
      state.time += dt;
      if (!state.dragging) state.yaw += dt * 0.38;
      const prevCurYaw = state.cursorYaw;
      const prevCurPitch = state.cursorPitch;
      state.cursorYaw += (state.targetCursorYaw - state.cursorYaw) * 0.12;
      state.cursorPitch += (state.targetCursorPitch - state.cursorPitch) * 0.12;
      state.velYaw = state.cursorYaw - prevCurYaw;
      state.velPitch = state.cursorPitch - prevCurPitch;
      state.explodeT += (state.explodeTarget - state.explodeT) * 0.14;
      renderFrame(nowMs);
      rafId = requestAnimationFrame(tick);
    }

    function ensureLoop() {
      renderFrame(performance.now());
      if (canAnimate() && rafId === null) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if (!canAnimate() && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    const gimbalArea = stageEl.closest('.hero-command') || stageEl;
    gimbalArea.addEventListener('pointermove', (e) => {
      const r = gimbalArea.getBoundingClientRect();
      if (!r.width || !r.height) return;
      state.targetCursorYaw = clamp(((e.clientX - r.left) / r.width - 0.5) * 2 * 0.34, -0.4, 0.4);
      state.targetCursorPitch = clamp(-((e.clientY - r.top) / r.height - 0.5) * 2 * 0.24, -0.3, 0.3);
      if (prefersReducedMotion()) {
        state.cursorYaw = state.targetCursorYaw;
        state.cursorPitch = state.targetCursorPitch;
        renderFrame(performance.now());
      }
    });
    gimbalArea.addEventListener('pointerleave', () => {
      state.targetCursorYaw = 0;
      state.targetCursorPitch = 0;
    });

    canvas.addEventListener('pointerdown', (e) => {
      state.dragging = true;
      state.lastPtrX = e.clientX;
      state.lastPtrY = e.clientY;
      canvas.style.cursor = 'grabbing';
      try {
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!state.dragging) return;
      const dx = e.clientX - state.lastPtrX;
      const dy = e.clientY - state.lastPtrY;
      state.lastPtrX = e.clientX;
      state.lastPtrY = e.clientY;
      state.yaw += dx * 0.012;
      state.pitch = clamp(state.pitch - dy * 0.01, -1.25, 1.25);
      renderFrame(performance.now());
      updateTelemetryDOM(performance.now(), true);
    });
    const endDrag = () => {
      state.dragging = false;
      canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    if (btnBurn) {
      btnBurn.addEventListener('click', () => {
        state.burnUntil = performance.now() + 2800;
        renderFrame(performance.now());
        updateTelemetryDOM(performance.now(), true);
      });
    }
    if (btnExplode) {
      btnExplode.addEventListener('click', () => {
        const next = state.explodeTarget < 0.5 ? 1 : 0;
        state.explodeTarget = next;
        btnExplode.setAttribute('aria-pressed', String(next === 1));
        if (prefersReducedMotion()) state.explodeT = next;
        renderFrame(performance.now());
        updateTelemetryDOM(performance.now(), true);
      });
    }
    if (btnCharset) {
      btnCharset.addEventListener('click', () => {
        state.blueprint = !state.blueprint;
        btnCharset.setAttribute('aria-pressed', String(state.blueprint));
        btnCharset.textContent = state.blueprint ? 'Glyphs: Blueprint' : 'Glyphs: Shaded';
        renderFrame(performance.now());
      });
    }
    if (btnCopy) {
      const origText = btnCopy.textContent;
      btnCopy.addEventListener('click', async () => {
        renderFrame(performance.now());
        const ok = U ? await U.copyText(serializeAsciiFrame()) : false;
        if (U) U.setButtonFlash(btnCopy, origText, ok ? 'Copied ASCII!' : 'Copy failed');
      });
    }

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry && entry.contentRect.width) {
          measureCanvas(entry.contentRect.width);
          renderFrame(performance.now());
        }
      });
      ro.observe(canvas);
    } else {
      window.addEventListener(
        'resize',
        () => {
          measureCanvas();
          renderFrame(performance.now());
        },
        { passive: true }
      );
    }

    if (typeof IntersectionObserver === 'function') {
      const io = new IntersectionObserver(
        (entries) => {
          state.isVisible = entries.some((entry) => entry.isIntersecting);
          ensureLoop();
        },
        { threshold: 0.05 }
      );
      io.observe(stageEl);
    }

    REDUCED_MOTION_QUERY.addEventListener('change', ensureLoop);
    document.addEventListener('visibilitychange', ensureLoop);
    ensureLoop();
  }

  const start = () => (U ? U.safeInit('ascii-starship', initAsciiStarship) : initAsciiStarship());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
