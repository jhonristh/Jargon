/* #am-scope-widget & #am-pcb-layers — AM Receiver Oscilloscope & PCB Layer Inspector. */
(function (root) {
  'use strict';

  const L_UH = 240;
  const STATION_KHZ = 1000;
  const TANK_Q = 42;
  const V_ANT_PK = 0.95;

  function computeAmSignalParams(capPf, modIndex, diode) {
    const L = L_UH * 1e-6;
    const C = capPf * 1e-12;
    const f0Hz = 1 / (2 * Math.PI * Math.sqrt(L * C));
    const f0Khz = f0Hz / 1000;
    const detuneKhz = f0Khz - STATION_KHZ;
    const ratio = STATION_KHZ / f0Khz - f0Khz / STATION_KHZ;
    const tankGain = 1 / Math.sqrt(1 + TANK_Q * TANK_Q * ratio * ratio);
    const attenDb = 20 * Math.log10(Math.max(tankGain, 1e-4));
    const vf = diode === '1N34A' ? 0.3 : 0.7;
    const locked = Math.abs(detuneKhz) <= 18;

    const N = 120;
    let clippedSamples = 0;
    let peakEnv = 0;
    for (let i = 0; i < N; i++) {
      const theta = (i / N) * 2 * Math.PI;
      const env = V_ANT_PK * tankGain * (1 + modIndex * Math.cos(theta));
      if (env <= vf) clippedSamples++;
      const out = Math.max(0, env - vf);
      if (out > peakEnv) peakEnv = out;
    }
    const clipPct = Math.round((clippedSamples / N) * 100);
    const rippleMv = Math.round(peakEnv * (0.045 + 0.025 * modIndex) * 1000);

    return { f0Khz, detuneKhz, tankGain, attenDb, vf, locked, clipPct, rippleMv, peakEnv };
  }

  const pureApi = { L_UH, STATION_KHZ, TANK_Q, V_ANT_PK, computeAmSignalParams };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = pureApi;
  }
  root.JargonAmScope = pureApi;

  if (typeof document === 'undefined') return;

  function initAmReceiverWidgets() {
    const U = root.JargonUtils;
    if (!U) return;

    const scopeRoot = document.getElementById('am-scope-widget');
    if (scopeRoot && scopeRoot.dataset.enhanced !== '1') {
      scopeRoot.dataset.enhanced = '1';

      const state = {
        capPf: 106,
        modIndex: 0.65,
        diode: '1N34A',
        tp: 'tp3',
        phase: 0,
        audioOn: false,
        isVisible: true,
      };

      const capInput = U.el('input', { id: 'am-cap', type: 'range', min: '30', max: '365', step: '1', value: '106' });
      const capValEl = U.el('span', { id: 'am-cap-val', text: '106 pF' });
      const lockPill = U.el('span', { id: 'am-lock-pill', class: 'inst-lock-pill locked', text: 'LOCK · ~1000 kHz CARRIER' });
      const modInput = U.el('input', { id: 'am-mod', type: 'range', min: '0.20', max: '1.00', step: '0.02', value: '0.65' });
      const modValEl = U.el('span', { id: 'am-mod-val', text: '0.65' });
      const diodeSelect = U.el(
        'select',
        { id: 'am-diode' },
        U.el('option', { value: '1N34A', selected: true, text: '1N34A Germanium Vf=0.3V' }),
        U.el('option', { value: '1N4148', text: '1N4148 Silicon Vf=0.7V' })
      );
      const audioBtn = U.el('button', { type: 'button', id: 'am-audio-btn', class: 'inst-btn', 'aria-pressed': 'false', text: '[Play Demodulated Tone (Muted)]' });
      const tpDefs = [
        ['tp1', 'TP1: Antenna RF'],
        ['tp2', 'TP2: LC Resonant Tank'],
        ['tp3', 'TP3: Diode Envelope'],
        ['tp4', 'TP4: LM386 Audio Out'],
      ];
      const tpBtns = tpDefs.map(([id, label]) =>
        U.el('button', {
          type: 'button',
          class: `inst-btn${id === 'tp3' ? ' is-active' : ''}`,
          dataset: { tp: id },
          'aria-pressed': String(id === 'tp3'),
          text: label,
        })
      );
      const canvas = U.el('canvas', { class: 'scope-canvas', width: '680', height: '240', 'aria-label': 'AM receiver oscilloscope waveform' });
      const rdF0 = U.el('strong', { id: 'am-rd-f0', class: 'inst-metric-val', text: '997.4 kHz' });
      const rdAtten = U.el('strong', { id: 'am-rd-atten', class: 'inst-metric-val', text: '-0.0 dB' });
      const rdRipple = U.el('strong', { id: 'am-rd-ripple', class: 'inst-metric-val', text: '48 mVpp' });
      const rdLoss = U.el('strong', { id: 'am-rd-loss', class: 'inst-metric-val', text: 'Vf 0.30 V (0% clip)' });

      scopeRoot.classList.add('instrument-box');
      scopeRoot.replaceChildren(
        U.el(
          'div',
          { class: 'instrument-head' },
          U.el('h3', { text: 'AM Receiver Signal-Chain Oscilloscope' }),
          U.el('span', { class: 'model-badge', text: 'INTERACTIVE MATHEMATICAL / SIGNAL MODEL' })
        ),
        U.el(
          'div',
          { class: 'instrument-controls' },
          U.el(
            'div',
            { class: 'inst-ctrl' },
            U.el('label', { for: 'am-cap' }, U.el('span', { text: 'Tuning Capacitance C (L = 240 µH)' }), capValEl),
            capInput,
            U.el('div', null, lockPill)
          ),
          U.el(
            'div',
            { class: 'inst-ctrl' },
            U.el('label', { for: 'am-mod' }, U.el('span', { text: 'Modulation Index (m)' }), modValEl),
            modInput
          ),
          U.el(
            'div',
            { class: 'inst-ctrl' },
            U.el('label', { for: 'am-diode' }, U.el('span', { text: 'Diode Envelope Detector' })),
            diodeSelect
          ),
          U.el(
            'div',
            { class: 'inst-ctrl' },
            U.el('label', null, U.el('span', { text: 'Audio Monitor (User-Initiated)' })),
            audioBtn
          )
        ),
        U.el('div', { class: 'inst-btn-group', role: 'group', 'aria-label': 'Test-point probe selector' }, tpBtns),
        canvas,
        U.el(
          'div',
          { class: 'instrument-readout' },
          U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Tuned Frequency f₀' }), rdF0),
          U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Tank Selectivity Atten' }), rdAtten),
          U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Envelope Ripple' }), rdRipple),
          U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Diode Threshold Loss' }), rdLoss)
        )
      );

      const ctx = canvas.getContext('2d');
      const cs = getComputedStyle(document.documentElement);
      const palette = {
        bg: cs.getPropertyValue('--scope-bg').trim() || '#040d08',
        grid: cs.getPropertyValue('--scope-grid').trim() || 'rgba(41, 69, 51, 0.55)',
        axis: cs.getPropertyValue('--scope-axis').trim() || 'rgba(140, 245, 179, 0.25)',
        trace: cs.getPropertyValue('--scope-trace').trim() || '#8cf5b3',
        trace2: cs.getPropertyValue('--scope-trace-2').trim() || '#d7e888',
        glow: cs.getPropertyValue('--scope-glow').trim() || 'transparent',
      };

      const REDUCED_MOTION_QUERY = window.matchMedia('(prefers-reduced-motion: reduce)');
      const prefersReducedMotion = () => REDUCED_MOTION_QUERY.matches;

      let audioCtx = null;
      let oscNode = null;
      let gainNode = null;

      function updateAudioGain(params) {
        if (!audioCtx || !gainNode || !oscNode) return;
        const conductionRatio = Math.max(0, 1 - params.clipPct / 100);
        const targetGain = state.audioOn
          ? Math.min(0.045, 0.042 * params.tankGain * (0.35 + 0.65 * state.modIndex) * conductionRatio)
          : 0;
        const targetFreq = Math.max(180, Math.min(1200, 440 + params.detuneKhz * 0.45));
        try {
          gainNode.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.03);
          oscNode.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.03);
        } catch (_) {}
      }

      function stopAudio() {
        state.audioOn = false;
        audioBtn.textContent = '[Play Demodulated Tone (Muted)]';
        audioBtn.setAttribute('aria-pressed', 'false');
        audioBtn.classList.remove('is-active');
        if (gainNode && audioCtx) {
          try {
            gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
          } catch (_) {}
        }
        if (oscNode) {
          try {
            oscNode.stop();
            oscNode.disconnect();
          } catch (_) {}
          oscNode = null;
        }
        if (gainNode) {
          try {
            gainNode.disconnect();
          } catch (_) {}
          gainNode = null;
        }
        if (audioCtx) {
          try {
            const closing = audioCtx.close();
            if (closing && typeof closing.catch === 'function') closing.catch(() => {});
          } catch (_) {}
          audioCtx = null;
        }
      }

      function toggleAudio() {
        if (state.audioOn) {
          stopAudio();
          return;
        }
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) {
          audioBtn.textContent = '[Web Audio Unavailable]';
          audioBtn.disabled = true;
          return;
        }
        try {
          audioCtx = new AudioCtor();
          oscNode = audioCtx.createOscillator();
          gainNode = audioCtx.createGain();
          oscNode.type = 'sine';
          oscNode.frequency.value = 440;
          gainNode.gain.value = 0;
          oscNode.connect(gainNode);
          gainNode.connect(audioCtx.destination);
          oscNode.start();
          if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
            audioCtx.resume().catch(() => {});
          }
          state.audioOn = true;
          audioBtn.textContent = '[Mute Demodulated Tone (Active)]';
          audioBtn.setAttribute('aria-pressed', 'true');
          audioBtn.classList.add('is-active');
          updateAudioGain(computeAmSignalParams(state.capPf, state.modIndex, state.diode));
        } catch (err) {
          stopAudio();
          audioBtn.textContent = '[Audio Blocked / Unavailable]';
          console.error('[jargon] am-audio', err);
        }
      }

      function drawScope() {
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        const params = computeAmSignalParams(state.capPf, state.modIndex, state.diode);

        capValEl.textContent = `${state.capPf} pF`;
        modValEl.textContent = state.modIndex.toFixed(2);
        rdF0.textContent = `${params.f0Khz.toFixed(1)} kHz`;
        rdAtten.textContent = `${params.attenDb.toFixed(1)} dB (${Math.round(params.tankGain * 100)}%)`;
        rdRipple.textContent = `${params.rippleMv} mVpp`;
        rdLoss.textContent = `Vf ${params.vf.toFixed(2)} V (${params.clipPct}% clip)`;

        if (params.locked) {
          lockPill.textContent = `STATION LOCK · ${STATION_KHZ} kHz (${U.fmtSigned(params.detuneKhz, 1)} kHz)`;
          lockPill.classList.add('locked');
        } else {
          lockPill.textContent = `DETUNED · Δf ${U.fmtSigned(params.detuneKhz, 1)} kHz`;
          lockPill.classList.remove('locked');
        }

        updateAudioGain(params);

        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = palette.grid;
        ctx.lineWidth = 1;
        for (let i = 1; i < 10; i++) {
          const x = Math.round((w / 10) * i) + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let j = 1; j < 6; j++) {
          const y = Math.round((h / 6) * j) + 0.5;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }

        const midY = h * 0.5;
        ctx.strokeStyle = palette.axis;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(w, midY);
        ctx.stroke();

        if (state.tp === 'tp3') {
          const vfLineY = h * 0.78 - params.vf * 65;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = palette.trace2;
          ctx.globalAlpha = 0.75;
          ctx.beginPath();
          ctx.moveTo(0, vfLineY);
          ctx.lineTo(w, vfLineY);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = palette.trace2;
          ctx.font = '10px "DM Mono", monospace';
          ctx.fillText(`Vf = ${params.vf.toFixed(1)}V threshold`, 12, Math.max(16, vfLineY - 5));
        }

        if (state.tp === 'tp2') {
          ctx.save();
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = palette.trace2;
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          for (let x = 0; x < w; x += 2) {
            const t = (x / w) * 2 * Math.PI * 2 + state.phase;
            const env = V_ANT_PK * params.tankGain * (1 + state.modIndex * Math.cos(t));
            const y = midY - env * 52;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.strokeStyle = palette.trace;
        ctx.lineWidth = 2;
        if (palette.glow && palette.glow !== 'transparent' && palette.glow !== 'none') {
          ctx.shadowColor = palette.glow;
          ctx.shadowBlur = 6;
        }
        ctx.beginPath();

        let tp4Sum = 0;
        const tp4Samples = state.tp === 'tp4' ? new Float32Array(w) : null;
        if (tp4Samples) {
          for (let x = 0; x < w; x++) {
            const t = (x / w) * 2 * Math.PI * 2 + state.phase;
            const env = V_ANT_PK * params.tankGain * (1 + state.modIndex * Math.cos(t));
            const rectified = Math.max(0, env - params.vf);
            tp4Samples[x] = rectified;
            tp4Sum += rectified;
          }
        }
        const tp4Mean = tp4Samples ? tp4Sum / w : 0;

        for (let x = 0; x < w; x++) {
          const tMod = (x / w) * 2 * Math.PI * 2 + state.phase;
          const tCar = (x / w) * 2 * Math.PI * 34 + state.phase * 6;
          let y = midY;

          if (state.tp === 'tp1') {
            const env = V_ANT_PK * (1 + state.modIndex * Math.cos(tMod));
            const sig = env * Math.cos(tCar) + 0.14 * Math.sin(tCar * 1.37 + 0.8);
            y = midY - sig * 48;
          } else if (state.tp === 'tp2') {
            const env = V_ANT_PK * params.tankGain * (1 + state.modIndex * Math.cos(tMod));
            y = midY - env * Math.cos(tCar) * 52;
          } else if (state.tp === 'tp3') {
            const env = V_ANT_PK * params.tankGain * (1 + state.modIndex * Math.cos(tMod));
            const rawEnv = Math.max(0, env - params.vf);
            const ripple = rawEnv > 0 ? 0.045 * rawEnv * ((x % 14) / 14 - 0.5) : 0;
            y = h * 0.78 - Math.max(0, rawEnv + ripple) * 65;
          } else {
            const ac = (tp4Samples[x] - tp4Mean) * 2.15;
            y = midY - Math.tanh(ac * 1.15) * 78;
          }

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        const tpNames = {
          tp1: 'TP1 // ANTENNA RF INPUT (BROADBAND)',
          tp2: 'TP2 // LC RESONANT TANK OUTPUT',
          tp3: `TP3 // ${state.diode} DIODE ENVELOPE (Vf=${params.vf.toFixed(1)}V)`,
          tp4: 'TP4 // LM386 AC-COUPLED AUDIO OUT',
        };
        ctx.fillStyle = palette.trace;
        ctx.font = '10px "DM Mono", monospace';
        ctx.fillText(tpNames[state.tp], 12, 18);
      }

      const canAnimate = () => state.isVisible && !document.hidden && !prefersReducedMotion();
      let rafId = null;

      function step() {
        if (!canAnimate()) {
          rafId = null;
          return;
        }
        state.phase = (state.phase + 0.032) % (2 * Math.PI);
        drawScope();
        rafId = requestAnimationFrame(step);
      }

      function ensureAnimation() {
        drawScope();
        if (canAnimate() && rafId === null) {
          rafId = requestAnimationFrame(step);
        } else if (!canAnimate() && rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      capInput.addEventListener('input', () => {
        state.capPf = Number(capInput.value);
        drawScope();
      });
      modInput.addEventListener('input', () => {
        state.modIndex = Number(modInput.value);
        drawScope();
      });
      diodeSelect.addEventListener('change', () => {
        state.diode = diodeSelect.value;
        drawScope();
      });
      tpBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          state.tp = btn.dataset.tp;
          tpBtns.forEach((b) => {
            const active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
          drawScope();
        });
      });
      audioBtn.addEventListener('click', toggleAudio);

      if (typeof IntersectionObserver === 'function') {
        const io = new IntersectionObserver(
          (entries) => {
            state.isVisible = entries.some((entry) => entry.isIntersecting);
            ensureAnimation();
          },
          { threshold: 0.05 }
        );
        io.observe(scopeRoot);
      }

      REDUCED_MOTION_QUERY.addEventListener('change', ensureAnimation);
      window.addEventListener('pagehide', stopAudio);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && state.audioOn) stopAudio();
        ensureAnimation();
      });

      ensureAnimation();
    }

    const layersRoot = document.getElementById('am-pcb-layers');
    if (layersRoot && layersRoot.dataset.enhanced !== '1') {
      layersRoot.dataset.enhanced = '1';
      layersRoot.classList.add('layer-toggles');

      const DEFAULT_LAYERS = [
        ['f-cu', 'F.Cu (Front Copper)'],
        ['b-cu', 'B.Cu (Back Copper)'],
        ['f-silks', 'F.SilkS (Silkscreen)'],
        ['components', 'Components'],
        ['signal', 'Signal Flow'],
      ];

      let checkboxes = [...layersRoot.querySelectorAll('[data-toggle-layer]')];
      if (!checkboxes.length) {
        DEFAULT_LAYERS.forEach(([key, labelText]) => {
          const cb = U.el('input', { type: 'checkbox', checked: true, dataset: { toggleLayer: key } });
          layersRoot.appendChild(U.el('label', null, cb, labelText));
        });
        checkboxes = [...layersRoot.querySelectorAll('[data-toggle-layer]')];
      }

      const applyLayerState = (cb) => {
        const layerKey = cb.getAttribute('data-toggle-layer');
        if (!layerKey) return;
        const visible = cb.checked;
        document.querySelectorAll(`g[data-layer="${layerKey}"]`).forEach((g) => {
          g.style.opacity = visible ? '1' : '0';
          g.style.visibility = visible ? 'visible' : 'hidden';
          g.setAttribute('aria-hidden', String(!visible));
        });
      };

      checkboxes.forEach((cb) => {
        cb.addEventListener('change', () => applyLayerState(cb));
        applyLayerState(cb);
      });
    }
  }

  const start = () => (root.JargonUtils ? root.JargonUtils.safeInit('am-receiver', initAmReceiverWidgets) : initAmReceiverWidgets());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(typeof window !== 'undefined' ? window : globalThis);
