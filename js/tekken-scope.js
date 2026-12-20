/* #tekken-packet-widget — Illustrative 16-bit Serial Controller & Protocol Scope. */
(function (root) {
  'use strict';

  const WATCHDOG_MS = 3000;
  const TEKKEN_BITS = [
    { bit: 0, name: 'UP', key: 'W', map: 'UP' },
    { bit: 1, name: 'DN', key: 'S', map: 'DOWN' },
    { bit: 2, name: 'LF', key: 'A', map: 'LEFT' },
    { bit: 3, name: 'RT', key: 'D', map: 'RIGHT' },
    { bit: 4, name: 'SQ', key: 'U', map: 'SQUARE' },
    { bit: 5, name: 'TR', key: 'I', map: 'TRIANGLE' },
    { bit: 6, name: 'CI', key: 'J', map: 'CIRCLE' },
    { bit: 7, name: 'CR', key: 'K', map: 'CROSS' },
    { bit: 8, name: 'L1', key: 'Q', map: 'L1' },
    { bit: 9, name: 'R1', key: 'E', map: 'R1' },
    { bit: 10, name: 'ST', key: 'Enter', map: 'START' },
    { bit: 11, name: 'SL', key: 'Shift', map: 'SELECT' },
    { bit: 12, name: 'MN', key: 'ST+SL', map: 'EMU_MENU' },
    { bit: 13, name: 'RV13', key: '-', map: 'RSVD' },
    { bit: 14, name: 'RV14', key: '-', map: 'RSVD' },
    { bit: 15, name: 'RV15', key: '-', map: 'RSVD' },
  ];

  function hex2(n) {
    return '0x' + (n & 0xff).toString(16).toUpperCase().padStart(2, '0');
  }

  function packStateWord(activeBits) {
    const active = new Set(activeBits);
    if (active.has(0) && active.has(1)) active.delete(1);
    if (active.has(2) && active.has(3)) active.delete(3);
    let word = 0;
    active.forEach((b) => {
      if (b >= 0 && b <= 15) word |= 1 << b;
    });
    if (active.has(10) && active.has(11)) word |= 1 << 12;
    return word & 0xffff;
  }

  function computeTekkenPacket(word) {
    const w = word & 0xffff;
    const hi = (w >> 8) & 0xff;
    const lo = w & 0xff;
    const crc = hi ^ lo;
    const pullupRaw = (~w) & 0x0fff;
    return {
      word: w,
      hi,
      lo,
      crc,
      pullupRaw,
      bytes: [0xaa, hi, lo, crc],
      packetStr: `0xAA ${hex2(hi)} ${hex2(lo)} ${hex2(crc)}`,
      hexWord: '0x' + w.toString(16).toUpperCase().padStart(4, '0'),
    };
  }

  const pureApi = { WATCHDOG_MS, TEKKEN_BITS, hex2, packStateWord, computeTekkenPacket };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = pureApi;
  }
  root.JargonTekken = pureApi;

  if (typeof document === 'undefined') return;

  function initTekkenWidget() {
    const U = root.JargonUtils;
    const mount = document.getElementById('tekken-packet-widget');
    if (!U || !mount || mount.dataset.enhanced === '1') return;
    mount.dataset.enhanced = '1';

    const KEY_TO_BIT = { w: 0, s: 1, a: 2, d: 3, u: 4, i: 5, j: 6, k: 7, q: 8, e: 9, enter: 10, shift: 11 };
    const STICK_DIRS = [
      { label: 'NW', bits: [0, 2] },
      { label: 'N', bits: [0] },
      { label: 'NE', bits: [0, 3] },
      { label: 'W', bits: [2] },
      { label: '●', bits: [] },
      { label: 'E', bits: [3] },
      { label: 'SW', bits: [1, 2] },
      { label: 'S', bits: [1] },
      { label: 'SE', bits: [1, 3] },
    ];
    const BUTTONS = [
      { bit: 4, label: 'Square', hint: 'Key: U · Bit 4' },
      { bit: 5, label: 'Triangle', hint: 'Key: I · Bit 5' },
      { bit: 6, label: 'Circle', hint: 'Key: J · Bit 6' },
      { bit: 7, label: 'Cross', hint: 'Key: K · Bit 7' },
      { bit: 8, label: 'L1', hint: 'Key: Q · Bit 8' },
      { bit: 9, label: 'R1', hint: 'Key: E · Bit 9' },
      { bit: 10, label: 'START', hint: 'Key: Enter · Bit 10' },
      { bit: 11, label: 'SELECT', hint: 'Key: Shift · Bit 11' },
    ];

    const armBtn = U.el('button', { type: 'button', id: 'tk-arm-btn', class: 'inst-btn', 'aria-pressed': 'false', text: 'Arm Keyboard (WASD + UIJK + QE + Enter/Shift)' });
    const clearBtn = U.el('button', { type: 'button', id: 'tk-clear-btn', class: 'inst-btn', text: 'Release All' });
    const wdPill = U.el('span', { id: 'tk-wd-pill', class: 'inst-lock-pill', text: `WATCHDOG: IDLE (${WATCHDOG_MS} ms)` });
    const stickBtns = STICK_DIRS.map((d) =>
      U.el('button', { type: 'button', class: 'inst-stick-btn', dataset: { dir: d.bits.join(',') }, 'aria-pressed': 'false', text: d.label })
    );
    const padBtns = BUTTONS.map((b) =>
      U.el('button', { type: 'button', class: 'inst-arcade-btn', dataset: { bit: String(b.bit) }, 'aria-pressed': 'false' }, U.el('strong', { text: b.label }), U.el('small', { text: b.hint }))
    );
    const bitCells = new Map();
    const bitNodes = [...TEKKEN_BITS].reverse().map((b) => {
      const cell = U.el('div', { class: 'bit-cell', dataset: { bitCell: String(b.bit) } }, U.el('span', { class: 'bit-lbl', text: `B${b.bit}` }), U.el('strong', { class: 'bit-val', text: '0' }), U.el('span', { class: 'bit-lbl', text: b.name }));
      bitCells.set(b.bit, cell);
      return cell;
    });
    const hexStateEl = U.el('span', { id: 'tk-hex-state', text: '0x0000' });
    const packetHexEl = U.el('strong', { id: 'tk-packet-hex', class: 'inst-metric-val', text: '0xAA 0x00 0x00 0x00' });
    const pullupEl = U.el('strong', { id: 'tk-pullup-state', class: 'inst-metric-val', text: '0x0FFF · ALL HIGH (5V)' });
    const streamEl = U.el('pre', { id: 'tk-stream', class: 'inst-stream', 'aria-live': 'polite', text: `[BRIDGE] Ready @ 115200 baud · Idle watchdog ${WATCHDOG_MS} ms armed.` });

    mount.classList.add('instrument-box');
    mount.tabIndex = 0;
    mount.replaceChildren(
      U.el(
        'div',
        { class: 'instrument-head' },
        U.el('h3', { text: 'Bitwise Serial Controller & Protocol Scope' }),
        U.el('span', { class: 'model-badge', text: 'INTERACTIVE PROTOCOL MODEL' })
      ),
      U.el('div', { class: 'inst-btn-group inst-toolbar' }, U.el('div', { class: 'inst-btn-group' }, armBtn, clearBtn), wdPill),
      U.el(
        'div',
        { class: 'inst-tekken-layout' },
        U.el(
          'div',
          null,
          U.el('div', { class: 'inst-ctrl inst-ctrl-mb' }, U.el('label', null, U.el('span', { text: '8-Way Arcade Joystick (WASD)' }))),
          U.el('div', { class: 'inst-stick-grid', role: 'group', 'aria-label': '8-direction arcade joystick' }, stickBtns)
        ),
        U.el(
          'div',
          null,
          U.el('div', { class: 'inst-ctrl inst-ctrl-mb' }, U.el('label', null, U.el('span', { text: '8 Action & System Buttons' }))),
          U.el('div', { class: 'inst-pad-grid', role: 'group', 'aria-label': 'Arcade action buttons' }, padBtns)
        )
      ),
      U.el(
        'div',
        null,
        U.el('div', { class: 'inst-ctrl inst-ctrl-mb' }, U.el('label', null, U.el('span', { text: '16-Bit Packed State (uint16_t · Bit 15 → Bit 0)' }), hexStateEl)),
        U.el('div', { class: 'packet-bits', id: 'tk-bit-grid' }, bitNodes)
      ),
      U.el(
        'div',
        { class: 'instrument-readout' },
        U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: '115200 Baud Packet (0xAA HI LO XOR)' }), packetHexEl),
        U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Active-Low INPUT_PULLUP Pins' }), pullupEl),
        U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Serial Frame Timing' }), U.el('strong', { id: 'tk-frame-time', class: 'inst-metric-val', text: '40 bits · 0.347 ms' }))
      ),
      U.el('div', null, U.el('div', { class: 'inst-ctrl inst-ctrl-mb' }, U.el('label', null, U.el('span', { text: 'Python Keyboard-Bridge Event Stream' }))), streamEl)
    );

    const latchedBits = new Set();
    const heldKeyBits = new Set();
    let armed = false;
    let watchdogDeadline = 0;
    let watchdogInterval = null;
    const logLines = [`[BRIDGE] Ready @ 115200 baud · Idle watchdog ${WATCHDOG_MS} ms armed.`];

    function pushStream(line) {
      logLines.push(line);
      if (logLines.length > 8) logLines.shift();
      streamEl.textContent = logLines.join('\n');
      streamEl.scrollTop = streamEl.scrollHeight;
    }

    function stopWatchdog() {
      if (watchdogInterval !== null) {
        clearInterval(watchdogInterval);
        watchdogInterval = null;
      }
      wdPill.textContent = `WATCHDOG: IDLE (${WATCHDOG_MS} ms)`;
      wdPill.classList.remove('locked');
    }

    function render(reason) {
      const word = packStateWord([...latchedBits, ...heldKeyBits]);
      const pkt = computeTekkenPacket(word);
      const activeNames = [];

      for (let b = 0; b < 16; b++) {
        const isOn = ((word >> b) & 1) === 1;
        const cell = bitCells.get(b);
        if (cell) {
          cell.classList.toggle('active', isOn);
          cell.classList.toggle('is-on', isOn);
          cell.dataset.active = isOn ? '1' : '0';
          cell.querySelector('strong').textContent = isOn ? '1' : '0';
        }
        if (isOn && b <= 12) activeNames.push(TEKKEN_BITS[b].map);
      }

      const dirKey = [0, 1, 2, 3].filter((b) => (word >> b) & 1).join(',');
      stickBtns.forEach((btn) => {
        const active = btn.dataset.dir === dirKey && !(btn.dataset.dir === '' && dirKey === '');
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      padBtns.forEach((btn) => {
        const bit = Number(btn.dataset.bit);
        const active = ((word >> bit) & 1) === 1;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      hexStateEl.textContent = pkt.hexWord;
      packetHexEl.textContent = pkt.packetStr;
      pullupEl.textContent =
        word === 0
          ? '0x0FFF · ALL HIGH (5V)'
          : `0x${pkt.pullupRaw.toString(16).toUpperCase().padStart(3, '0')} · ${activeNames.length} PIN(S) LOW (0V)`;

      if (reason) {
        pushStream(activeNames.length ? `[TX ${pkt.packetStr}] KEY_STATE -> [${activeNames.join(' + ')}]` : `[TX ${pkt.packetStr}] ${reason}`);
      }

      if (word === 0) {
        stopWatchdog();
      } else {
        watchdogDeadline = Date.now() + WATCHDOG_MS;
        wdPill.classList.add('locked');
        if (watchdogInterval === null) {
          watchdogInterval = setInterval(() => {
            const rem = Math.max(0, watchdogDeadline - Date.now());
            wdPill.textContent = `WATCHDOG: ARMED (${rem} ms)`;
            if (rem === 0) {
              latchedBits.clear();
              heldKeyBits.clear();
              stopWatchdog();
              render('WATCHDOG TIMEOUT -> AUTO-RELEASE (NO STUCK KEYS)');
            }
          }, 100);
        }
      }
    }

    stickBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const dirBits = btn.dataset.dir ? btn.dataset.dir.split(',').map(Number) : [];
        const currentDirBits = [0, 1, 2, 3].filter((b) => latchedBits.has(b));
        const sameDir = dirBits.length === currentDirBits.length && dirBits.every((b) => currentDirBits.includes(b));
        [0, 1, 2, 3].forEach((b) => latchedBits.delete(b));
        if (!sameDir) dirBits.forEach((b) => latchedBits.add(b));
        render('STICK_NEUTRAL');
      });
    });

    padBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const bit = Number(btn.dataset.bit);
        if (latchedBits.has(bit)) latchedBits.delete(bit);
        else latchedBits.add(bit);
        render('ALL RELEASED');
      });
    });

    clearBtn.addEventListener('click', () => {
      latchedBits.clear();
      heldKeyBits.clear();
      render('MANUAL RELEASE_ALL');
    });

    armBtn.addEventListener('click', () => {
      armed = !armed;
      armBtn.setAttribute('aria-pressed', String(armed));
      armBtn.classList.toggle('is-active', armed);
      armBtn.textContent = armed ? 'Keyboard Armed (WASD + UIJK + QE + Enter/Shift)' : 'Arm Keyboard (WASD + UIJK + QE + Enter/Shift)';
      if (armed) mount.focus();
      pushStream(armed ? '[KEYBOARD] Armed for live key capture.' : '[KEYBOARD] Disarmed.');
    });

    function isKeyDrivingActive(e) {
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
      if ((e.target === armBtn || e.target === clearBtn) && e.key === 'Enter') return false;
      return armed || document.activeElement === mount;
    }

    document.addEventListener('keydown', (e) => {
      if (!isKeyDrivingActive(e)) return;
      const bit = KEY_TO_BIT[e.key.toLowerCase()];
      if (bit === undefined) return;
      e.preventDefault();
      if (!heldKeyBits.has(bit)) {
        heldKeyBits.add(bit);
        render('KEY_DOWN');
      } else {
        watchdogDeadline = Date.now() + WATCHDOG_MS;
      }
    });

    document.addEventListener('keyup', (e) => {
      const bit = KEY_TO_BIT[e.key.toLowerCase()];
      if (bit === undefined) return;
      if (heldKeyBits.has(bit)) {
        heldKeyBits.delete(bit);
        render('KEY_UP -> IDLE');
      }
    });

    window.addEventListener('blur', () => {
      if (heldKeyBits.size) {
        heldKeyBits.clear();
        render('WINDOW BLUR -> AUTO-RELEASE');
      }
    });
    window.addEventListener('pagehide', stopWatchdog);

    render();
  }

  const start = () => (root.JargonUtils ? root.JargonUtils.safeInit('tekken-scope', initTekkenWidget) : initTekkenWidget());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(typeof window !== 'undefined' ? window : globalThis);
