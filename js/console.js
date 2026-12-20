/* #jan-os-console — Homepage telemetry CLI & LEO pass launcher. */
(function () {
  'use strict';

  const U = window.JargonUtils;
  const Orb = window.JargonOrbital;
  if (!U || !Orb) return;

  function initJanOsConsole() {
    const root = document.getElementById('jan-os-console');
    if (!root || root.dataset.enhanced === '1') return;
    root.dataset.enhanced = '1';

    let pre = root.querySelector('pre');
    if (!pre) {
      pre = U.el('pre');
      root.insertBefore(pre, root.firstChild);
    }
    pre.classList.add('inst-pre-scroll');
    pre.setAttribute('aria-live', 'polite');

    const NAV_ROUTES = {
      home: 'index.html',
      index: 'index.html',
      about: 'about.html',
      projects: 'projects.html',
      skills: 'skills.html',
      dispatches: 'dispatches.html',
      journey: 'journey.html',
      credentials: 'credentials.html',
      achievements: 'achievements.html',
      contact: 'contact.html',
      cv: 'resume.html',
      resume: 'resume.html',
      busina: 'busina.html',
      receiver: 'receiver.html',
      gabay: 'gabay.html',
      relai: 'relai.html',
      tekken: 'tekken.html',
    };

    const PROBES = {
      receiver: [
        'PROBE // AM RECEIVER (HARDWARE / PCB DESIGN)',
        '  PATH: Tuned LC -> 1N34A Envelope Detector -> LM386 Amp -> Speaker',
        '  TOOLS: SIMetrix · KiCad · Breadboard',
        '  STATUS: Demodulator PCB at routing stage; tuning & audio checks active',
        '  HINT: Run "open receiver" to launch the AM Signal-Chain Oscilloscope.',
      ],
      tekken: [
        'PROBE // ARDUINO-POWERED TEKKEN CONTROLLER (EMBEDDED / PROTOTYPE)',
        '  STACK: Arduino Uno · Analog Joystick · INPUT_PULLUP · USB Serial -> Python Bridge',
        '  LOGIC: Bitwise uint16_t state packing + serial-timeout auto-release',
        '  STATUS: Functional prototype tested with PPSSPP and Tekken',
        '  HINT: Run "open tekken" to inspect the 16-bit Serial Protocol Scope.',
      ],
      busina: [
        'PROBE // BUSINA (WEB DEV / MOBILITY — SPARKFEST 2026 2ND RUNNER-UP)',
        '  STACK: React · Vite · Workbox PWA (Team: Express · Socket.IO · Firestore · MQTT)',
        '  ROUTE: Cubao-Quiapo MVP with commuter map/list & operator dashboard',
        '  HINT: Run "open busina" for full engineering teardown.',
      ],
      gabay: [
        'PROBE // GABAYNEGOSYO (WEB DEV / CLIENT PROJECT)',
        '  STACK: Next.js · Supabase · Vercel (Sole web developer)',
        '  FLOW: Business profile -> personalized registration, BIR & renewal checklist',
        '  HINT: Run "open gabay" for full teardown.',
      ],
      relai: [
        'PROBE // RELAI (AI CORE / IN DEVELOPMENT)',
        '  STACK: Python · FastAPI · Sentence Transformers · SQLite',
        '  STATUS: Categorization & cross-source dedup done; source adapters next',
        '  HINT: Run "open relai" to test the Cosine Deduplication Simulator.',
      ],
    };

    function appendOutput(cmd, lines) {
      const divider = pre.textContent.trim().length ? '\n\n' : '';
      const block = [`> ${cmd}`, ...lines].join('\n');
      const existing = pre.textContent.replace(/\s+$/, '');
      const next = existing ? `${existing}${divider}${block}` : block;
      const allLines = next.split('\n');
      pre.textContent = allLines.length > 90 ? allLines.slice(-90).join('\n') : next;
      pre.scrollTop = pre.scrollHeight;
    }

    const history = [];
    let historyIdx = -1;

    function runCommand(raw) {
      const trimmed = raw.trim();
      if (!trimmed) return;
      history.push(trimmed);
      historyIdx = history.length;

      const cmd = trimmed.toLowerCase();
      const parts = cmd.split(/\s+/);

      if (cmd === 'clear') {
        pre.textContent = 'JAN-OS // CONSOLE BUFFER CLEARED. Type "help" for commands.';
        return;
      }

      if (cmd === 'help') {
        appendOutput(trimmed, [
          'COMMANDS:',
          '  status             Show STARSHIP JAN-01 system telemetry',
          '  pass manila        Compute circular LEO pass & 437.8 MHz Doppler over PUP Manila',
          '  probe <project>    Inspect receiver, tekken, busina, gabay, or relai',
          '  view datasheet     Switch to Datasheet specification view',
          '  view editorial     Switch to Editorial portfolio view',
          '  open <slug>        Navigate to page/project (e.g. open receiver)',
          '  dispatches         Open 08 / Engineering Dispatches',
          '  cv                 Open 1-Page Printable Engineering Datasheet CV',
          '  clear              Clear terminal output buffer',
        ]);
        return;
      }

      if (cmd === 'status') {
        const view = document.documentElement.dataset.view || 'editorial';
        appendOutput(trimmed, [
          `UTC: ${new Date().toISOString().replace('T', ' ').slice(0, 19)}Z`,
          'SYS: STARSHIP JAN-01 // ONLINE · NOMINAL',
          'TRACK: BSECE Space Systems Track · PUP Manila (14.5995°N, 121.0107°E)',
          `VIEW MODE: ${view.toUpperCase()} · MISSIONS: 11 tracked · 2 planned`,
        ]);
        return;
      }

      if (cmd === 'pass manila') {
        const res = Orb.computeManilaLeoPass(Date.now());
        const c = res.current;
        const lines = [
          'MATHEMATICAL LEO PASS & DOPPLER MODEL',
          `  OBS: PUP Manila (14.5995°N, 121.0107°E) · ORBIT: 400 km circular, 51.6° inc, T=${res.periodMin.toFixed(2)}m`,
          `  NOW: ${Orb.fmtUtc(c.tSec)} · SUB-SAT: ${Orb.fmtLatLon(c.latDeg, c.lonDeg)}`,
          `       EL ${c.elDeg.toFixed(1)}° · AZ ${c.azDeg.toFixed(1)}° · SLANT RNG ${c.rangeKm.toFixed(1)} km · DOPPLER ${U.fmtSigned(c.dopplerKhz, 2)} kHz`,
        ];
        if (res.aos && res.tca && res.los) {
          const dMax = Math.max(Math.abs(res.aos.dopplerKhz), Math.abs(res.los.dopplerKhz));
          lines.push(
            `  PASS: AOS ${Orb.fmtUtc(res.aos.tSec)} (AZ ${res.aos.azDeg.toFixed(0)}°) -> TCA ${Orb.fmtUtc(res.tca.tSec)} -> LOS ${Orb.fmtUtc(res.los.tSec)} (AZ ${res.los.azDeg.toFixed(0)}°)`
          );
          lines.push(
            `  PEAK: MAX EL ${res.tca.elDeg.toFixed(1)}° · MIN SLANT RNG ${res.tca.rangeKm.toFixed(1)} km`
          );
          lines.push(
            `  437.8 MHz (f_d = -f_0 * v_r / c): ${U.fmtSigned(res.aos.dopplerKhz, 2)} kHz (AOS) -> ${U.fmtSigned(res.tca.dopplerKhz, 2)} kHz (TCA) -> ${U.fmtSigned(res.los.dopplerKhz, 2)} kHz (LOS) | span ±${dMax.toFixed(2)} kHz`
          );
        } else {
          lines.push('  PASS: No above-horizon window found within 24h scan.');
        }
        appendOutput(trimmed, lines);
        return;
      }

      if (parts[0] === 'probe') {
        const target = parts[1] || '';
        appendOutput(
          trimmed,
          Object.prototype.hasOwnProperty.call(PROBES, target)
            ? PROBES[target]
            : [`Unknown probe target "${target || '(none)'}". Try: probe receiver, probe tekken, probe relai, probe busina, probe gabay.`]
        );
        return;
      }

      if (cmd === 'view datasheet' || cmd === 'view editorial' || cmd === 'view') {
        const nextMode =
          cmd === 'view datasheet'
            ? 'datasheet'
            : cmd === 'view editorial'
              ? 'editorial'
              : document.documentElement.dataset.view === 'datasheet'
                ? 'editorial'
                : 'datasheet';
        const applied = U.setViewMode(nextMode);
        appendOutput(trimmed, [`VIEW MODE SET -> ${applied.toUpperCase()} (persisted to localStorage['jargon-view'])`]);
        return;
      }

      if (cmd === 'dispatches' || cmd === 'cv' || cmd === 'resume') {
        const dest = NAV_ROUTES[cmd];
        appendOutput(trimmed, [`NAVIGATING -> ${dest}`]);
        window.location.href = dest;
        return;
      }

      if (parts[0] === 'open') {
        const slug = (parts[1] || '').replace(/\.html$/, '');
        if (Object.prototype.hasOwnProperty.call(NAV_ROUTES, slug)) {
          appendOutput(trimmed, [`OPENING -> ${NAV_ROUTES[slug]}`]);
          window.location.href = NAV_ROUTES[slug];
        } else {
          appendOutput(trimmed, [
            `Unknown slug "${slug || '(none)'}". Valid slugs: receiver, tekken, relai, busina, gabay, projects, dispatches, cv, journey, skills, about, contact.`,
          ]);
        }
        return;
      }

      appendOutput(trimmed, [`Unrecognized command "${trimmed}". Type "help" for available commands.`]);
    }

    const chipCommands = ['status', 'pass manila', 'probe receiver', 'probe tekken', 'view datasheet', 'dispatches', 'cv', 'help'];
    const chips = U.el(
      'div',
      { class: 'console-chips', role: 'group', 'aria-label': 'Quick telemetry commands' },
      chipCommands.map((cmdText) =>
        U.el('button', { type: 'button', class: 'inst-chip', text: cmdText, onClick: () => runCommand(cmdText) })
      )
    );

    const input = U.el('input', {
      id: 'jan-cmd',
      class: 'console-input',
      type: 'text',
      placeholder: 'Type command (try: pass manila, probe receiver, help)',
      autocomplete: 'off',
      spellcheck: 'false',
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && history.length) {
        e.preventDefault();
        historyIdx = Math.max(0, historyIdx - 1);
        input.value = history[historyIdx] || '';
      } else if (e.key === 'ArrowDown' && history.length) {
        e.preventDefault();
        historyIdx = Math.min(history.length, historyIdx + 1);
        input.value = historyIdx < history.length ? history[historyIdx] : '';
      }
    });

    const form = U.el(
      'form',
      {
        class: 'console-input-row',
        onSubmit: (e) => {
          e.preventDefault();
          const val = input.value;
          input.value = '';
          runCommand(val);
        },
      },
      U.el('label', { class: 'skip', for: 'jan-cmd', text: 'Command' }),
      input,
      U.el('button', { type: 'submit', class: 'inst-run-btn', text: 'Run' })
    );

    const trailingLink = root.querySelector('a.inline');
    if (trailingLink) {
      root.insertBefore(chips, trailingLink);
      root.insertBefore(form, trailingLink);
    } else {
      root.appendChild(chips);
      root.appendChild(form);
    }
  }

  const start = () => U.safeInit('jan-os-console', initJanOsConsole);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
