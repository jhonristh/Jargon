(() => {
  'use strict';

  const REDUCED_MOTION_QUERY = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => REDUCED_MOTION_QUERY.matches;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function injectInstrumentStyles() {
    if (document.getElementById('instruments-ui-styles')) return;
    const style = document.createElement('style');
    style.id = 'instruments-ui-styles';
    style.textContent = `
      .inst-pre-scroll{max-height:235px;overflow-y:auto;padding-right:6px;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
      .inst-chip{background:var(--surface-inset);border:1px solid var(--line);color:var(--green);padding:5px 9px;font:10px 'DM Mono',monospace;letter-spacing:.04em;cursor:pointer;transition:border-color .15s,background .15s}
      .inst-chip:hover,.inst-chip:focus-visible{border-color:var(--green);background:var(--accent-soft);outline:none}
      .inst-run-btn{background:var(--green);color:var(--on-accent);border:1px solid var(--green);padding:8px 12px;font:10px 'DM Mono',monospace;font-weight:500;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
      .inst-run-btn:hover{box-shadow:0 0 16px var(--glow)}
      .instrument-head h3,.instrument-head strong{margin:0;font:500 12px/1.4 'DM Mono',monospace;letter-spacing:.08em;color:var(--ink);text-transform:uppercase}
      .inst-ctrl{display:flex;flex-direction:column;gap:6px;font:11px 'DM Mono',monospace;color:var(--muted)}
      .inst-ctrl label{display:flex;flex-direction:row;justify-content:space-between;align-items:baseline;gap:8px;color:var(--ink);font-size:10px;letter-spacing:.06em;text-transform:uppercase}
      .inst-btn-group{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px}
      .inst-btn{background:var(--surface-inset);border:1px solid var(--line);color:var(--muted);padding:7px 10px;font:10px 'DM Mono',monospace;letter-spacing:.04em;cursor:pointer;transition:border-color .15s,color .15s,background .15s}
      .inst-btn:hover{border-color:var(--green);color:var(--ink)}
      .inst-btn[aria-pressed="true"],.inst-btn.is-active{background:var(--green);color:var(--on-accent);border-color:var(--green);font-weight:500}
      .inst-lock-pill{display:inline-block;padding:2px 7px;font:9px 'DM Mono',monospace;border:1px solid var(--line);color:var(--muted)}
      .inst-lock-pill.locked{border-color:var(--green);color:var(--green);background:var(--accent-soft)}
      .inst-metric{background:var(--surface-inset);border:1px solid var(--line);padding:9px 11px;font:10px/1.5 'DM Mono',monospace}
      .inst-metric span{display:block;font-size:9px;letter-spacing:.08em;color:var(--muted);text-transform:uppercase}
      .inst-metric strong{display:block;font-size:13px;color:var(--green);margin-top:2px}
      .inst-tekken-layout{display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:center;margin:14px 0}
      .inst-stick-grid{display:grid;grid-template-columns:repeat(3,44px);grid-template-rows:repeat(3,44px);gap:5px;touch-action:none;user-select:none}
      .inst-stick-btn{border:1px solid var(--line);background:var(--surface-inset);color:var(--muted);font:10px 'DM Mono',monospace;display:grid;place-items:center;cursor:pointer;padding:0}
      .inst-stick-btn.active{background:var(--green);color:var(--on-accent);border-color:var(--green);font-weight:700}
      .inst-pad-grid{display:grid;grid-template-columns:repeat(4,minmax(70px,1fr));gap:8px;user-select:none}
      .inst-arcade-btn{border:1px solid var(--line);background:var(--surface-inset);color:var(--ink);padding:10px 8px;font:10px/1.3 'DM Mono',monospace;text-align:center;cursor:pointer;display:flex;flex-direction:column;gap:3px;align-items:center}
      .inst-arcade-btn small{font-size:8px;color:var(--muted)}
      .inst-arcade-btn.active{background:var(--green);color:var(--on-accent);border-color:var(--green)}
      .inst-arcade-btn.active small{color:var(--on-accent)}
      .bit-cell strong{display:block;font-size:12px;color:var(--ink);margin:2px 0}
      .bit-cell span{display:block;font-size:7px;letter-spacing:.03em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .bit-cell.active strong,.bit-cell.is-on strong{color:var(--green)}
      .inst-stream{margin:0;background:var(--surface-inset);border:1px solid var(--line);padding:10px 12px;font:10px/1.6 'DM Mono',monospace;color:var(--ink);max-height:112px;overflow-y:auto;white-space:pre-wrap}
      .inst-relai-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin-top:14px}
      .inst-inbox-card{background:var(--panel);border:1px solid var(--line);padding:13px;display:flex;flex-direction:column;gap:8px}
      .inst-inbox-card.is-cluster{border-color:var(--green-deep);background:var(--accent-soft)}
      .inst-inbox-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font:9px 'DM Mono',monospace;color:var(--green);text-transform:uppercase;letter-spacing:.06em}
      .inst-inbox-card h4{margin:0;font:500 14px/1.35 'DM Sans',sans-serif;color:var(--ink)}
      .inst-alert-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
      .inst-alert-list li{font:11px/1.45 'DM Sans',sans-serif;color:var(--muted);border-top:1px solid var(--line);padding-top:6px}
      .inst-src-tag{display:inline-block;font:9px 'DM Mono',monospace;color:var(--green);border:1px solid var(--line);padding:1px 5px;margin-right:6px}
      @media(max-width:760px){
        .inst-tekken-layout{grid-template-columns:1fr}
        .inst-pad-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      }
      @media print{
        .instrument-box,.console-chips,.console-input-row{display:none!important}
      }
      @media(prefers-reduced-motion:reduce){
        .inst-chip,.inst-btn,.inst-run-btn{transition:none!important}
      }
    `;
    document.head.appendChild(style);
  }

  /* =========================================================================
     1. #jan-os-console — Homepage Telemetry CLI & LEO Pass Calculator
     ========================================================================= */
  function initJanOsConsole() {
    const root = document.getElementById('jan-os-console');
    if (!root || root.dataset.enhanced === '1') return;
    root.dataset.enhanced = '1';

    let pre = root.querySelector('pre');
    if (!pre) {
      pre = document.createElement('pre');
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

    // Deterministic Circular LEO Pass & Doppler Model (h=400km, i=51.6deg, PUP Manila)
    function computeManilaLeoPass(nowMs) {
      const RE = 6371.0; // km
      const ALT = 400.0; // km
      const R_ORB = RE + ALT; // 6771.0 km
      const MU = 398600.4418; // km^3 / s^2
      const INC = (51.6 * Math.PI) / 180;
      const OMEGA_E = 7.2921159e-5; // rad/s
      const MEAN_MOTION = Math.sqrt(MU / Math.pow(R_ORB, 3)); // rad/s
      const PERIOD_SEC = (2 * Math.PI) / MEAN_MOTION;
      const C_KMS = 299792.458; // km/s
      const F0_MHZ = 437.8; // Amateur satellite band (MHz)

      const OBS_LAT = (14.5995 * Math.PI) / 180;
      const OBS_LON = (121.0107 * Math.PI) / 180;
      const cosOLat = Math.cos(OBS_LAT);
      const sinOLat = Math.sin(OBS_LAT);
      const cosOLon = Math.cos(OBS_LON);
      const sinOLon = Math.sin(OBS_LON);

      const obsPos = [
        RE * cosOLat * cosOLon,
        RE * cosOLat * sinOLon,
        RE * sinOLat,
      ];
      // Topocentric Up, East, North unit vectors at PUP Manila
      const upVec = [cosOLat * cosOLon, cosOLat * sinOLon, sinOLat];
      const eastVec = [-sinOLon, cosOLon, 0];
      const northVec = [
        -sinOLat * cosOLon,
        -sinOLat * sinOLon,
        cosOLat,
      ];

      const EPOCH0 = Date.UTC(2026, 0, 1, 0, 0, 0) / 1000;
      const RAAN0 = (121.0107 * Math.PI) / 180;
      const U0 = (18.0 * Math.PI) / 180;

      function wrapPi(rad) {
        let a = (rad + Math.PI) % (2 * Math.PI);
        if (a < 0) a += 2 * Math.PI;
        return a - Math.PI;
      }

      function satPositionEcef(tSec) {
        const dt = tSec - EPOCH0;
        const u = U0 + MEAN_MOTION * dt;
        const raan = RAAN0 - OMEGA_E * dt;
        const sinU = Math.sin(u);
        const cosU = Math.cos(u);
        const lat = Math.asin(Math.sin(INC) * sinU);
        const lon = wrapPi(raan + Math.atan2(Math.cos(INC) * sinU, cosU));
        const cLat = Math.cos(lat);
        return {
          latDeg: (lat * 180) / Math.PI,
          lonDeg: (lon * 180) / Math.PI,
          pos: [
            R_ORB * cLat * Math.cos(lon),
            R_ORB * cLat * Math.sin(lon),
            R_ORB * Math.sin(lat),
          ],
        };
      }

      function lookAt(tSec) {
        const s = satPositionEcef(tSec);
        const rx = s.pos[0] - obsPos[0];
        const ry = s.pos[1] - obsPos[1];
        const rz = s.pos[2] - obsPos[2];
        const rangeKm = Math.sqrt(rx * rx + ry * ry + rz * rz);
        const upDot = rx * upVec[0] + ry * upVec[1] + rz * upVec[2];
        const eastDot = rx * eastVec[0] + ry * eastVec[1] + rz * eastVec[2];
        const northDot = rx * northVec[0] + ry * northVec[1] + rz * northVec[2];
        const elDeg = (Math.asin(Math.max(-1, Math.min(1, upDot / rangeKm))) * 180) / Math.PI;
        const azDeg = ((Math.atan2(eastDot, northDot) * 180) / Math.PI + 360) % 360;

        // Central finite difference for radial velocity v_r = d(range)/dt
        const h = 0.5;
        const sPlus = satPositionEcef(tSec + h).pos;
        const sMinus = satPositionEcef(tSec - h).pos;
        const rPlus = Math.hypot(sPlus[0] - obsPos[0], sPlus[1] - obsPos[1], sPlus[2] - obsPos[2]);
        const rMinus = Math.hypot(sMinus[0] - obsPos[0], sMinus[1] - obsPos[1], sMinus[2] - obsPos[2]);
        const vrKmS = (rPlus - rMinus) / (2 * h);
        // f_d = -f_0 * v_r / c (positive approaching when v_r < 0)
        const dopplerKhz = -(F0_MHZ * 1000) * (vrKmS / C_KMS);

        return {
          tSec,
          latDeg: s.latDeg,
          lonDeg: s.lonDeg,
          rangeKm,
          elDeg,
          azDeg,
          vrKmS,
          dopplerKhz,
        };
      }

      const nowSec = nowMs / 1000;
      const current = lookAt(nowSec);

      // Scan forward up to 24 hours in 10s steps to locate active/next pass above horizon
      let aos = null;
      let tca = null;
      let los = null;
      let prev = lookAt(nowSec - 10);
      let inPass = prev.elDeg >= 0;
      if (inPass) {
        // Backtrack slightly up to 15 min to find AOS if already in pass
        for (let bt = nowSec - 10; bt >= nowSec - 900; bt -= 10) {
          const sample = lookAt(bt);
          if (sample.elDeg < 0) {
            aos = lookAt(bt + 5);
            break;
          }
          aos = sample;
        }
        tca = current;
      }

      for (let dt = 0; dt <= 86400; dt += 10) {
        const sample = lookAt(nowSec + dt);
        if (!inPass && sample.elDeg >= 0) {
          inPass = true;
          aos = sample;
          tca = sample;
        } else if (inPass && sample.elDeg >= 0) {
          if (!tca || sample.elDeg > tca.elDeg) tca = sample;
        } else if (inPass && sample.elDeg < 0) {
          los = prev;
          break;
        }
        prev = sample;
      }

      return {
        periodMin: PERIOD_SEC / 60,
        current,
        aos,
        tca,
        los,
      };
    }

    function fmtUtc(tSec) {
      return new Date(tSec * 1000).toISOString().replace('T', ' ').slice(0, 19) + 'Z';
    }

    function fmtLatLon(lat, lon) {
      const ns = lat >= 0 ? 'N' : 'S';
      const ew = lon >= 0 ? 'E' : 'W';
      return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`;
    }

    function setViewMode(mode) {
      const normalized = mode === 'datasheet' ? 'datasheet' : 'editorial';
      document.documentElement.dataset.view = normalized;
      try {
        localStorage.setItem('jargon-view', normalized);
      } catch (_) {
        // Ignore storage restrictions
      }
      const toggleBtn = document.querySelector('.view-toggle');
      if (toggleBtn) {
        toggleBtn.textContent = normalized === 'datasheet' ? 'VIEW: DATASHEET' : 'VIEW: EDITORIAL';
        toggleBtn.setAttribute('aria-pressed', String(normalized === 'datasheet'));
      }
      return normalized;
    }

    function appendOutput(cmd, lines) {
      const divider = pre.textContent.trim().length ? '\n\n' : '';
      const header = `> ${cmd}`;
      const block = [header, ...lines].join('\n');
      const existing = pre.textContent.replace(/\s+$/, '');
      const next = existing ? `${existing}${divider}${block}` : block;
      // Cap total lines so console stays crisp over long sessions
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
          '  theme <id>         Switch UI theme (apollo, tektronix, openmct, pcb, broadsheet)',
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
        const theme = document.documentElement.dataset.theme || 'apollo';
        appendOutput(trimmed, [
          `UTC: ${new Date().toISOString().replace('T', ' ').slice(0, 19)}Z`,
          'SYS: STARSHIP JAN-01 // ONLINE · NOMINAL',
          'TRACK: BSECE Space Systems Track · PUP Manila (14.5995°N, 121.0107°E)',
          `THEME: ${theme.toUpperCase()} · VIEW MODE: ${view.toUpperCase()} · MISSIONS: 11 tracked · 2 planned`,
        ]);
        return;
      }

      if (parts[0] === 'theme') {
        const VALID_THEMES = ['apollo', 'tektronix', 'openmct', 'pcb', 'broadsheet'];
        const target = parts[1] || '';
        if (!target) {
          const cur = document.documentElement.dataset.theme || 'apollo';
          appendOutput(trimmed, [
            `ACTIVE THEME: ${cur.toUpperCase()}`,
            `AVAILABLE: ${VALID_THEMES.join(', ')} (usage: theme <id> or Alt+1..5)`,
          ]);
          return;
        }
        if (!VALID_THEMES.includes(target)) {
          appendOutput(trimmed, [
            `Unknown theme "${target}". Valid themes: ${VALID_THEMES.join(', ')}.`,
          ]);
          return;
        }
        if (typeof window.setJargonTheme === 'function') {
          window.setJargonTheme(target);
        } else {
          document.documentElement.dataset.theme = target;
          try {
            localStorage.setItem('jargon-theme', target);
          } catch (_) {}
          window.dispatchEvent(new CustomEvent('jargonthemechange', { detail: { theme: target } }));
        }
        appendOutput(trimmed, [`UI THEME SET -> ${target.toUpperCase()}`]);
        return;
      }

      if (cmd === 'pass manila') {
        const res = computeManilaLeoPass(Date.now());
        const c = res.current;
        const lines = [
          'MATHEMATICAL LEO PASS & DOPPLER MODEL',
          `  OBS: PUP Manila (14.5995°N, 121.0107°E) · ORBIT: 400 km circular, 51.6° inc, T=${res.periodMin.toFixed(2)}m`,
          `  NOW: ${fmtUtc(c.tSec)} · SUB-SAT: ${fmtLatLon(c.latDeg, c.lonDeg)}`,
          `       EL ${c.elDeg.toFixed(1)}° · AZ ${c.azDeg.toFixed(1)}° · SLANT RNG ${c.rangeKm.toFixed(1)} km · DOPPLER ${c.dopplerKhz >= 0 ? '+' : ''}${c.dopplerKhz.toFixed(2)} kHz`,
        ];
        if (res.aos && res.tca && res.los) {
          const dMax = Math.max(Math.abs(res.aos.dopplerKhz), Math.abs(res.los.dopplerKhz));
          lines.push(
            `  PASS: AOS ${fmtUtc(res.aos.tSec)} (AZ ${res.aos.azDeg.toFixed(0)}°) -> TCA ${fmtUtc(res.tca.tSec)} -> LOS ${fmtUtc(res.los.tSec)} (AZ ${res.los.azDeg.toFixed(0)}°)`
          );
          lines.push(
            `  PEAK: MAX EL ${res.tca.elDeg.toFixed(1)}° · MIN SLANT RNG ${res.tca.rangeKm.toFixed(1)} km`
          );
          lines.push(
            `  437.8 MHz (f_d = f_0 * v_r / c): +${res.aos.dopplerKhz.toFixed(2).replace(/^\+/, '')} kHz (AOS) -> ${res.tca.dopplerKhz.toFixed(2)} kHz (TCA) -> ${res.los.dopplerKhz.toFixed(2)} kHz (LOS) | span ±${dMax.toFixed(2)} kHz`
          );
        } else {
          lines.push('  PASS: No above-horizon window found within 24h scan.');
        }
        appendOutput(trimmed, lines);
        return;
      }

      if (parts[0] === 'probe') {
        const target = parts[1] || '';
        if (PROBES[target]) {
          appendOutput(trimmed, PROBES[target]);
        } else {
          appendOutput(trimmed, [
            `Unknown probe target "${target || '(none)'}". Try: probe receiver, probe tekken, probe relai, probe busina, probe gabay.`,
          ]);
        }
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
        const applied = setViewMode(nextMode);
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
        if (NAV_ROUTES[slug]) {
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

    const chips = document.createElement('div');
    chips.className = 'console-chips';
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Quick telemetry commands');
    const chipCommands = [
      'status',
      'pass manila',
      'probe receiver',
      'probe tekken',
      'theme',
      'view datasheet',
      'dispatches',
      'cv',
      'help',
    ];
    chipCommands.forEach((cmdText) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'inst-chip';
      btn.textContent = cmdText;
      btn.addEventListener('click', () => runCommand(cmdText));
      chips.appendChild(btn);
    });

    const form = document.createElement('form');
    form.className = 'console-input-row';
    form.innerHTML =
      '<label class="skip" for="jan-cmd">Command</label>' +
      '<input id="jan-cmd" class="console-input" type="text" placeholder="Type command (try: pass manila, probe receiver, help)" autocomplete="off" spellcheck="false">' +
      '<button type="submit" class="inst-run-btn">Run</button>';

    const input = form.querySelector('#jan-cmd');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = '';
      runCommand(val);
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

    const trailingLink = root.querySelector('a.inline');
    if (trailingLink) {
      root.insertBefore(chips, trailingLink);
      root.insertBefore(form, trailingLink);
    } else {
      root.appendChild(chips);
      root.appendChild(form);
    }
  }

  /* =========================================================================
     2. #am-scope-widget & #am-pcb-layers — AM Receiver Oscilloscope & PCB Inspector
     ========================================================================= */
  function initAmReceiverWidgets() {
    const scopeRoot = document.getElementById('am-scope-widget');
    if (scopeRoot && scopeRoot.dataset.enhanced !== '1') {
      scopeRoot.dataset.enhanced = '1';

      const L_UH = 240; // loopstick inductance in uH
      const STATION_KHZ = 1000; // simulated AM carrier frequency in kHz
      const TANK_Q = 42;
      const V_ANT_PK = 0.95; // normalized RF peak voltage so 1N34A (0.3V) vs 1N4148 (0.7V) dead-zone is clear

      const state = {
        capPf: 106, // ~997 kHz near 1000 kHz lock
        modIndex: 0.65,
        diode: '1N34A', // '1N34A' (0.3V) | '1N4148' (0.7V)
        tp: 'tp3', // tp1..tp4
        phase: 0,
        audioOn: false,
        isVisible: true,
      };

      scopeRoot.classList.add('instrument-box');
      scopeRoot.innerHTML = `
        <div class="instrument-head">
          <h3>AM Receiver Signal-Chain Oscilloscope</h3>
          <span class="model-badge">INTERACTIVE MATHEMATICAL / SIGNAL MODEL</span>
        </div>
        <div class="instrument-controls">
          <div class="inst-ctrl">
            <label for="am-cap">
              <span>Tuning Capacitance C (L = 240 µH)</span>
              <span id="am-cap-val">106 pF</span>
            </label>
            <input id="am-cap" type="range" min="30" max="365" step="1" value="106">
            <div><span id="am-lock-pill" class="inst-lock-pill locked">LOCK · ~1000 kHz CARRIER</span></div>
          </div>
          <div class="inst-ctrl">
            <label for="am-mod">
              <span>Modulation Index (m)</span>
              <span id="am-mod-val">0.65</span>
            </label>
            <input id="am-mod" type="range" min="0.20" max="1.00" step="0.02" value="0.65">
          </div>
          <div class="inst-ctrl">
            <label for="am-diode"><span>Diode Envelope Detector</span></label>
            <select id="am-diode">
              <option value="1N34A" selected>1N34A Germanium Vf=0.3V</option>
              <option value="1N4148">1N4148 Silicon Vf=0.7V</option>
            </select>
          </div>
          <div class="inst-ctrl">
            <label><span>Audio Monitor (User-Initiated)</span></label>
            <button type="button" id="am-audio-btn" class="inst-btn" aria-pressed="false">[Play Demodulated Tone (Muted)]</button>
          </div>
        </div>
        <div class="inst-btn-group" role="group" aria-label="Test-point probe selector">
          <button type="button" class="inst-btn" data-tp="tp1" aria-pressed="false">TP1: Antenna RF</button>
          <button type="button" class="inst-btn" data-tp="tp2" aria-pressed="false">TP2: LC Resonant Tank</button>
          <button type="button" class="inst-btn is-active" data-tp="tp3" aria-pressed="true">TP3: Diode Envelope</button>
          <button type="button" class="inst-btn" data-tp="tp4" aria-pressed="false">TP4: LM386 Audio Out</button>
        </div>
        <canvas class="scope-canvas" width="680" height="240" aria-label="AM receiver oscilloscope waveform"></canvas>
        <div class="instrument-readout">
          <div class="inst-metric"><span>Tuned Frequency f₀</span><strong id="am-rd-f0">997.4 kHz</strong></div>
          <div class="inst-metric"><span>Tank Selectivity Atten</span><strong id="am-rd-atten">-0.0 dB</strong></div>
          <div class="inst-metric"><span>Envelope Ripple</span><strong id="am-rd-ripple">48 mVpp</strong></div>
          <div class="inst-metric"><span>Diode Threshold Loss</span><strong id="am-rd-loss">Vf 0.30 V (0% clip)</strong></div>
        </div>
      `;

      const capInput = scopeRoot.querySelector('#am-cap');
      const capValEl = scopeRoot.querySelector('#am-cap-val');
      const lockPill = scopeRoot.querySelector('#am-lock-pill');
      const modInput = scopeRoot.querySelector('#am-mod');
      const modValEl = scopeRoot.querySelector('#am-mod-val');
      const diodeSelect = scopeRoot.querySelector('#am-diode');
      const audioBtn = scopeRoot.querySelector('#am-audio-btn');
      const tpBtns = [...scopeRoot.querySelectorAll('[data-tp]')];
      const canvas = scopeRoot.querySelector('canvas.scope-canvas');
      const ctx = canvas.getContext('2d');

      const rdF0 = scopeRoot.querySelector('#am-rd-f0');
      const rdAtten = scopeRoot.querySelector('#am-rd-atten');
      const rdRipple = scopeRoot.querySelector('#am-rd-ripple');
      const rdLoss = scopeRoot.querySelector('#am-rd-loss');

      let audioCtx = null;
      let oscNode = null;
      let gainNode = null;

      function computeSignalParams() {
        const L = L_UH * 1e-6;
        const C = state.capPf * 1e-12;
        const f0Hz = 1 / (2 * Math.PI * Math.sqrt(L * C));
        const f0Khz = f0Hz / 1000;
        const detuneKhz = f0Khz - STATION_KHZ;
        const ratio = STATION_KHZ / f0Khz - f0Khz / STATION_KHZ;
        const tankGain = 1 / Math.sqrt(1 + TANK_Q * TANK_Q * ratio * ratio);
        const attenDb = 20 * Math.log10(Math.max(tankGain, 1e-4));
        const vf = state.diode === '1N34A' ? 0.3 : 0.7;
        const locked = Math.abs(detuneKhz) <= 18;

        // Evaluate clipping percentage across one audio modulation cycle
        const N = 120;
        let clippedSamples = 0;
        let peakEnv = 0;
        for (let i = 0; i < N; i++) {
          const theta = (i / N) * 2 * Math.PI;
          const env = V_ANT_PK * tankGain * (1 + state.modIndex * Math.cos(theta));
          if (env <= vf) clippedSamples++;
          const out = Math.max(0, env - vf);
          if (out > peakEnv) peakEnv = out;
        }
        const clipPct = Math.round((clippedSamples / N) * 100);
        // Nominal RC ripple at detector output (~5-8% of peak demodulated envelope)
        const rippleMv = Math.round(peakEnv * (0.045 + 0.025 * state.modIndex) * 1000);

        return {
          f0Khz,
          detuneKhz,
          tankGain,
          attenDb,
          vf,
          locked,
          clipPct,
          rippleMv,
          peakEnv,
        };
      }

      function updateAudioGain(params) {
        if (!audioCtx || !gainNode || !oscNode) return;
        const conductionRatio = Math.max(0, 1 - params.clipPct / 100);
        // Strictly <= 0.05 safe low gain
        const targetGain = state.audioOn
          ? Math.min(0.045, 0.042 * params.tankGain * (0.35 + 0.65 * state.modIndex) * conductionRatio)
          : 0;
        gainNode.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.03);
        const targetFreq = 440 + params.detuneKhz * 0.45;
        oscNode.frequency.setTargetAtTime(Math.max(180, Math.min(1200, targetFreq)), audioCtx.currentTime, 0.03);
      }

      function stopAudio() {
        state.audioOn = false;
        audioBtn.textContent = '[Play Demodulated Tone (Muted)]';
        audioBtn.setAttribute('aria-pressed', 'false');
        audioBtn.classList.remove('is-active');
        if (gainNode && audioCtx) {
          try {
            gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
          } catch (_) {
            // Ignore audio state errors
          }
        }
        if (oscNode) {
          try {
            oscNode.stop();
            oscNode.disconnect();
          } catch (_) {
            // Ignore
          }
          oscNode = null;
        }
        if (gainNode) {
          try {
            gainNode.disconnect();
          } catch (_) {
            // Ignore
          }
          gainNode = null;
        }
        if (audioCtx) {
          audioCtx.close().catch(() => {});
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
        audioCtx = new AudioCtor();
        oscNode = audioCtx.createOscillator();
        gainNode = audioCtx.createGain();
        oscNode.type = 'sine';
        oscNode.frequency.value = 440;
        gainNode.gain.value = 0;
        oscNode.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscNode.start();
        state.audioOn = true;
        audioBtn.textContent = '[Mute Demodulated Tone (Active)]';
        audioBtn.setAttribute('aria-pressed', 'true');
        audioBtn.classList.add('is-active');
        updateAudioGain(computeSignalParams());
      }

      function drawScope() {
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        const params = computeSignalParams();

        // Update readouts
        capValEl.textContent = `${state.capPf} pF`;
        modValEl.textContent = state.modIndex.toFixed(2);
        rdF0.textContent = `${params.f0Khz.toFixed(1)} kHz`;
        rdAtten.textContent = `${params.attenDb.toFixed(1)} dB (${Math.round(params.tankGain * 100)}%)`;
        rdRipple.textContent = `${params.rippleMv} mVpp`;
        rdLoss.textContent = `Vf ${params.vf.toFixed(2)} V (${params.clipPct}% clip)`;

        if (params.locked) {
          lockPill.textContent = `STATION LOCK · ${STATION_KHZ} kHz (${params.detuneKhz >= 0 ? '+' : ''}${params.detuneKhz.toFixed(1)} kHz)`;
          lockPill.classList.add('locked');
        } else {
          lockPill.textContent = `DETUNED · Δf ${params.detuneKhz >= 0 ? '+' : ''}${params.detuneKhz.toFixed(1)} kHz`;
          lockPill.classList.remove('locked');
        }

        updateAudioGain(params);

        // Dynamic theme tokens for scope canvas
        const cs = getComputedStyle(document.documentElement);
        const scopeBg = cs.getPropertyValue('--scope-bg').trim() || '#040d08';
        const scopeGrid = cs.getPropertyValue('--scope-grid').trim() || 'rgba(41, 69, 51, 0.55)';
        const scopeAxis = cs.getPropertyValue('--scope-axis').trim() || 'rgba(140, 245, 179, 0.25)';
        const scopeTrace = cs.getPropertyValue('--scope-trace').trim() || '#8cf5b3';
        const scopeTrace2 = cs.getPropertyValue('--scope-trace-2').trim() || '#d7e888';
        const scopeGlow = cs.getPropertyValue('--scope-glow').trim() || 'transparent';

        // Background & graticule
        ctx.fillStyle = scopeBg;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = scopeGrid;
        ctx.lineWidth = 1;
        const cols = 10;
        const rows = 6;
        for (let i = 1; i < cols; i++) {
          const x = Math.round((w / cols) * i) + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let j = 1; j < rows; j++) {
          const y = Math.round((h / rows) * j) + 0.5;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }

        // Center zero-axis
        const midY = h * 0.5;
        ctx.strokeStyle = scopeAxis;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(w, midY);
        ctx.stroke();

        // Draw Vf dead-zone reference when inspecting TP3
        if (state.tp === 'tp3') {
          const baseY = h * 0.78;
          const vfLineY = baseY - params.vf * 65;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = scopeTrace2;
          ctx.globalAlpha = 0.75;
          ctx.beginPath();
          ctx.moveTo(0, vfLineY);
          ctx.lineTo(w, vfLineY);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = scopeTrace2;
          ctx.font = '10px "DM Mono", monospace';
          ctx.fillText(`Vf = ${params.vf.toFixed(1)}V threshold`, 12, Math.max(16, vfLineY - 5));
        }

        // Draw dashed envelope reference for TP2
        if (state.tp === 'tp2') {
          ctx.save();
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = scopeTrace2;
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

        // Main signal trace
        ctx.save();
        ctx.strokeStyle = scopeTrace;
        ctx.lineWidth = 2;
        if (scopeGlow && scopeGlow !== 'transparent' && scopeGlow !== 'none') {
          ctx.shadowColor = scopeGlow;
          ctx.shadowBlur = 6;
        }
        ctx.beginPath();

        // Compute mean DC for AC-coupled TP4
        let tp4Sum = 0;
        const tp4Samples = [];
        if (state.tp === 'tp4') {
          for (let x = 0; x < w; x++) {
            const t = (x / w) * 2 * Math.PI * 2 + state.phase;
            const env = V_ANT_PK * params.tankGain * (1 + state.modIndex * Math.cos(t));
            const rectified = Math.max(0, env - params.vf);
            tp4Samples.push(rectified);
            tp4Sum += rectified;
          }
        }
        const tp4Mean = tp4Samples.length ? tp4Sum / tp4Samples.length : 0;

        for (let x = 0; x < w; x++) {
          const tMod = (x / w) * 2 * Math.PI * 2 + state.phase;
          const tCar = (x / w) * 2 * Math.PI * 34 + state.phase * 6;
          let y = midY;

          if (state.tp === 'tp1') {
            // Raw antenna RF + adjacent noise
            const env = V_ANT_PK * (1 + state.modIndex * Math.cos(tMod));
            const adjacent = 0.14 * Math.sin(tCar * 1.37 + 0.8);
            const sig = env * Math.cos(tCar) + adjacent;
            y = midY - sig * 48;
          } else if (state.tp === 'tp2') {
            // LC Resonant tank filtered RF
            const env = V_ANT_PK * params.tankGain * (1 + state.modIndex * Math.cos(tMod));
            const sig = env * Math.cos(tCar);
            y = midY - sig * 52;
          } else if (state.tp === 'tp3') {
            // Diode envelope detector with Vf threshold & slight RC sawtooth ripple
            const env = V_ANT_PK * params.tankGain * (1 + state.modIndex * Math.cos(tMod));
            const rawEnv = Math.max(0, env - params.vf);
            const ripple = rawEnv > 0 ? 0.045 * rawEnv * ((x % 14) / 14 - 0.5) : 0;
            const vOut = Math.max(0, rawEnv + ripple);
            y = h * 0.78 - vOut * 65;
          } else {
            // TP4: AC-coupled LM386 audio output (amplified, rail-limited)
            const ac = (tp4Samples[x] - tp4Mean) * 2.15;
            const railLimited = Math.tanh(ac * 1.15);
            y = midY - railLimited * 78;
          }

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        // HUD label on canvas
        const tpNames = {
          tp1: 'TP1 // ANTENNA RF INPUT (BROADBAND)',
          tp2: 'TP2 // LC RESONANT TANK OUTPUT',
          tp3: `TP3 // ${state.diode} DIODE ENVELOPE (Vf=${params.vf.toFixed(1)}V)`,
          tp4: 'TP4 // LM386 AC-COUPLED AUDIO OUT',
        };
        ctx.fillStyle = scopeTrace;
        ctx.font = '10px "DM Mono", monospace';
        ctx.fillText(tpNames[state.tp], 12, 18);
      }

      let rafId = null;
      function step() {
        if (!state.isVisible || prefersReducedMotion()) {
          rafId = null;
          return;
        }
        state.phase = (state.phase + 0.032) % (2 * Math.PI);
        drawScope();
        rafId = requestAnimationFrame(step);
      }

      function ensureAnimation() {
        drawScope();
        if (state.isVisible && !prefersReducedMotion() && rafId === null) {
          rafId = requestAnimationFrame(step);
        } else if ((!state.isVisible || prefersReducedMotion()) && rafId !== null) {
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
      window.addEventListener('jargonthemechange', drawScope);
      window.addEventListener('pagehide', stopAudio);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && state.audioOn) stopAudio();
      });

      ensureAnimation();
    }

    // #am-pcb-layers — Wire layer checkboxes to inline PCB SVG <g data-layer="...">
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
          const label = document.createElement('label');
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = true;
          cb.setAttribute('data-toggle-layer', key);
          label.appendChild(cb);
          label.appendChild(document.createTextNode(labelText));
          layersRoot.appendChild(label);
        });
        checkboxes = [...layersRoot.querySelectorAll('[data-toggle-layer]')];
      }

      function applyLayerState(cb) {
        const layerKey = cb.getAttribute('data-toggle-layer');
        if (!layerKey) return;
        const visible = cb.checked;
        document.querySelectorAll(`g[data-layer="${layerKey}"]`).forEach((g) => {
          g.style.opacity = visible ? '1' : '0';
          g.style.visibility = visible ? 'visible' : 'hidden';
          g.setAttribute('aria-hidden', String(!visible));
        });
      }

      checkboxes.forEach((cb) => {
        cb.addEventListener('change', () => applyLayerState(cb));
        applyLayerState(cb);
      });
    }
  }

  /* =========================================================================
     3. #tekken-packet-widget — Bitwise Serial Controller & Protocol Scope
     ========================================================================= */
  function initTekkenWidget() {
    const root = document.getElementById('tekken-packet-widget');
    if (!root || root.dataset.enhanced === '1') return;
    root.dataset.enhanced = '1';

    const WATCHDOG_MS = 3000;
    const BITS = [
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
      { bit: 13, name: 'R3', key: '-', map: 'RSVD' },
      { bit: 14, name: 'R2', key: '-', map: 'RSVD' },
      { bit: 15, name: 'R1', key: '-', map: 'RSVD' },
    ];

    const KEY_TO_BIT = {
      w: 0,
      s: 1,
      a: 2,
      d: 3,
      u: 4,
      i: 5,
      j: 6,
      k: 7,
      q: 8,
      e: 9,
      enter: 10,
      shift: 11,
    };

    const STICK_DIRS = [
      { label: 'NW', bits: [0, 2] },
      { label: 'N', bits: [0] },
      { label: 'NE', bits: [0, 3] },
      { label: 'W', bits: [2] },
      { label: '●', bits: [], neutral: true },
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

    root.classList.add('instrument-box');
    root.tabIndex = 0;

    root.innerHTML = `
      <div class="instrument-head">
        <h3>Bitwise Serial Controller &amp; Protocol Scope</h3>
        <span class="model-badge">INTERACTIVE PROTOCOL MODEL</span>
      </div>
      <div class="inst-btn-group" style="justify-content:space-between;align-items:center">
        <div class="inst-btn-group">
          <button type="button" id="tk-arm-btn" class="inst-btn" aria-pressed="false">Arm Keyboard (WASD + UIJK + QE + Enter/Shift)</button>
          <button type="button" id="tk-clear-btn" class="inst-btn">Release All</button>
        </div>
        <span id="tk-wd-pill" class="inst-lock-pill">WATCHDOG: IDLE (3000 ms)</span>
      </div>
      <div class="inst-tekken-layout">
        <div>
          <div class="inst-ctrl" style="margin-bottom:6px"><label><span>8-Way Arcade Joystick (WASD)</span></label></div>
          <div class="inst-stick-grid" role="group" aria-label="8-direction arcade joystick">
            ${STICK_DIRS.map(
              (d) =>
                `<button type="button" class="inst-stick-btn" data-dir="${d.bits.join(',')}" aria-pressed="false">${d.label}</button>`
            ).join('')}
          </div>
        </div>
        <div>
          <div class="inst-ctrl" style="margin-bottom:6px"><label><span>8 Action &amp; System Buttons</span></label></div>
          <div class="inst-pad-grid" role="group" aria-label="Arcade action buttons">
            ${BUTTONS.map(
              (b) =>
                `<button type="button" class="inst-arcade-btn" data-bit="${b.bit}" aria-pressed="false"><strong>${b.label}</strong><small>${b.hint}</small></button>`
            ).join('')}
          </div>
        </div>
      </div>
      <div>
        <div class="inst-ctrl" style="margin-bottom:6px"><label><span>16-Bit Packed State (uint16_t · Bit 15 → Bit 0)</span><span id="tk-hex-state">0x0000</span></label></div>
        <div class="packet-bits" id="tk-bit-grid">
          ${[...BITS]
            .reverse()
            .map(
              (b) =>
                `<div class="bit-cell" data-bit-cell="${b.bit}"><span>B${b.bit}</span><strong>0</strong><span>${b.name}</span></div>`
            )
            .join('')}
        </div>
      </div>
      <div class="instrument-readout">
        <div class="inst-metric"><span>115200 Baud Packet (0xAA HI LO XOR)</span><strong id="tk-packet-hex">0xAA 0x00 0x00 0x00</strong></div>
        <div class="inst-metric"><span>Active-Low INPUT_PULLUP Pins</span><strong id="tk-pullup-state">0x0FFF · ALL HIGH (5V)</strong></div>
        <div class="inst-metric"><span>Serial Frame Timing</span><strong id="tk-frame-time">40 bits · 0.347 ms</strong></div>
      </div>
      <div>
        <div class="inst-ctrl" style="margin-bottom:6px"><label><span>Python Keyboard-Bridge Event Stream</span></label></div>
        <pre id="tk-stream" class="inst-stream" aria-live="polite">[BRIDGE] Ready @ 115200 baud · Idle watchdog ${WATCHDOG_MS} ms armed.</pre>
      </div>
    `;

    const armBtn = root.querySelector('#tk-arm-btn');
    const clearBtn = root.querySelector('#tk-clear-btn');
    const wdPill = root.querySelector('#tk-wd-pill');
    const stickBtns = [...root.querySelectorAll('.inst-stick-btn')];
    const padBtns = [...root.querySelectorAll('.inst-arcade-btn')];
    const bitCells = new Map(
      [...root.querySelectorAll('[data-bit-cell]')].map((el) => [Number(el.dataset.bitCell), el])
    );
    const hexStateEl = root.querySelector('#tk-hex-state');
    const packetHexEl = root.querySelector('#tk-packet-hex');
    const pullupEl = root.querySelector('#tk-pullup-state');
    const streamEl = root.querySelector('#tk-stream');

    let latchedBits = new Set();
    let heldKeyBits = new Set();
    let armed = false;
    let watchdogDeadline = 0;
    let watchdogInterval = null;
    const logLines = ['[BRIDGE] Ready @ 115200 baud · Idle watchdog 3000 ms armed.'];

    function pushStream(line) {
      logLines.push(line);
      if (logLines.length > 8) logLines.shift();
      streamEl.textContent = logLines.join('\n');
      streamEl.scrollTop = streamEl.scrollHeight;
    }

    function computeStateWord() {
      let word = 0;
      const active = new Set([...latchedBits, ...heldKeyBits]);
      // Prevent conflicting opposing stick directions if somehow combined
      if (active.has(0) && active.has(1)) active.delete(1);
      if (active.has(2) && active.has(3)) active.delete(3);
      active.forEach((b) => {
        word |= 1 << b;
      });
      // Bit 12: EMU_MENU chord when START (10) & SELECT (11) held together
      if (active.has(10) && active.has(11)) {
        word |= 1 << 12;
      }
      return word & 0xffff;
    }

    function hex2(n) {
      return '0x' + (n & 0xff).toString(16).toUpperCase().padStart(2, '0');
    }

    function render(reason) {
      const word = computeStateWord();
      const hi = (word >> 8) & 0xff;
      const lo = word & 0xff;
      const crc = hi ^ lo;
      const packetStr = `0xAA ${hex2(hi)} ${hex2(lo)} ${hex2(crc)}`;
      const pullupRaw = (~word) & 0x0fff;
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
        if (isOn && b <= 12) activeNames.push(BITS[b].map);
      }

      // Highlight stick direction cell matching bits 0..3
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

      hexStateEl.textContent = '0x' + word.toString(16).toUpperCase().padStart(4, '0');
      packetHexEl.textContent = packetStr;
      pullupEl.textContent =
        word === 0
          ? '0x0FFF · ALL HIGH (5V)'
          : `0x${pullupRaw.toString(16).toUpperCase().padStart(3, '0')} · ${activeNames.length} PIN(S) LOW (0V)`;

      if (reason) {
        const eventStr = activeNames.length
          ? `[TX ${packetStr}] KEY_STATE -> [${activeNames.join(' + ')}]`
          : `[TX ${packetStr}] ${reason}`;
        pushStream(eventStr);
      }

      manageWatchdog(word !== 0);
    }

    function stopWatchdog() {
      if (watchdogInterval !== null) {
        clearInterval(watchdogInterval);
        watchdogInterval = null;
      }
      wdPill.textContent = `WATCHDOG: IDLE (${WATCHDOG_MS} ms)`;
      wdPill.classList.remove('locked');
    }

    function manageWatchdog(hasActive) {
      if (!hasActive) {
        stopWatchdog();
        return;
      }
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

    stickBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const dirBits = btn.dataset.dir ? btn.dataset.dir.split(',').map(Number) : [];
        const currentDirBits = [0, 1, 2, 3].filter((b) => latchedBits.has(b));
        const sameDir =
          dirBits.length === currentDirBits.length &&
          dirBits.every((b) => currentDirBits.includes(b));
        [0, 1, 2, 3].forEach((b) => latchedBits.delete(b));
        if (!sameDir) {
          dirBits.forEach((b) => latchedBits.add(b));
        }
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
      armBtn.textContent = armed
        ? 'Keyboard Armed (WASD + UIJK + QE + Enter/Shift)'
        : 'Arm Keyboard (WASD + UIJK + QE + Enter/Shift)';
      if (armed) root.focus();
      pushStream(armed ? '[KEYBOARD] Armed for live key capture.' : '[KEYBOARD] Disarmed.');
    });

    function isKeyDrivingActive(e) {
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
      if ((e.target === armBtn || e.target === clearBtn) && e.key === 'Enter') return false;
      return armed || document.activeElement === root;
    }

    document.addEventListener('keydown', (e) => {
      if (!isKeyDrivingActive(e)) return;
      const bit = KEY_TO_BIT[e.key.toLowerCase()];
      if (bit === undefined) return;
      e.preventDefault();
      if (!heldKeyBits.has(bit)) {
        heldKeyBits.add(bit);
        render('KEY_UP');
      } else {
        // Refresh watchdog while held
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

    render();
  }

  /* =========================================================================
     4. #relai-dedup-widget — Semantic Attention & Cosine Deduplication Simulator
     ========================================================================= */
  function initRelaiWidget() {
    const root = document.getElementById('relai-dedup-widget');
    if (!root || root.dataset.enhanced === '1') return;
    root.dataset.enhanced = '1';

    function normalizeVec(v) {
      const norm = Math.sqrt(v.reduce((sum, x) => sum + x * x, 0)) || 1;
      return v.map((x) => x / norm);
    }

    function cosineSim(a, b) {
      let dot = 0;
      for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
      return dot; // vectors are pre-normalized
    }

    // 7 cross-platform engineering alerts with 8-D semantic topic vectors:
    // dims: [CI/Build, RuntimeErr, Auth/Sec, Deploy/Infra, Git/PR, Perf/Lat, Campus/Sync, Docs/Ops]
    const ALERTS = [
      {
        id: 'A1',
        source: 'GitHub Actions',
        time: '09:14 UTC',
        title: 'CI failed: build-and-test on main (exit code 1)',
        vec: normalizeVec([0.85, 0.12, 0.0, 0.28, 0.45, 0.05, 0.0, 0.0]),
      },
      {
        id: 'A2',
        source: 'Slack #eng-builds',
        time: '09:15 UTC',
        title: 'Main pipeline broke on commit 8f3a1c — build-and-test error',
        vec: normalizeVec([0.8, 0.2, 0.0, 0.22, 0.24, 0.08, 0.0, 0.3]),
      },
      {
        id: 'A3',
        source: 'Vercel',
        time: '09:16 UTC',
        title: 'Production build halted: pre-deploy compile step exited 1',
        vec: normalizeVec([0.58, 0.19, 0.08, 0.66, 0.09, 0.16, 0.0, 0.22]),
      },
      {
        id: 'A4',
        source: 'Sentry',
        time: '09:22 UTC',
        title: 'TypeError: Cannot read properties of undefined in /api/inbox',
        vec: normalizeVec([0.1, 0.84, 0.22, 0.18, 0.08, 0.38, 0.0, 0.05]),
      },
      {
        id: 'A5',
        source: 'Linear',
        time: '09:24 UTC',
        title: 'ENG-142: Fix undefined payload exception in /api/inbox handler',
        vec: normalizeVec([0.16, 0.78, 0.14, 0.05, 0.42, 0.12, 0.0, 0.22]),
      },
      {
        id: 'A6',
        source: 'Gmail',
        time: '09:30 UTC',
        title: 'Security notice: rotate staging OAuth client secret before Friday',
        vec: normalizeVec([0.05, 0.36, 0.68, 0.48, 0.05, 0.05, 0.0, 0.22]),
      },
      {
        id: 'A7',
        source: 'Discord #ops',
        time: '09:41 UTC',
        title: 'Campus lab mirror sync completed: 0 errors, 14 packages updated',
        vec: normalizeVec([0.08, 0.02, 0.05, 0.15, 0.05, 0.04, 0.92, 0.28]),
      },
    ];

    root.classList.add('instrument-box');
    root.innerHTML = `
      <div class="instrument-head">
        <h3>Semantic Attention &amp; Cosine Deduplication Simulator</h3>
        <span class="model-badge">INTERACTIVE COSINE DEDUP MODEL</span>
      </div>
      <div class="instrument-controls">
        <div class="inst-ctrl">
          <label for="relai-tau">
            <span>Cosine Similarity Threshold (τ)</span>
            <span id="relai-tau-val">0.78</span>
          </label>
          <input id="relai-tau" type="range" min="0.55" max="0.95" step="0.01" value="0.78">
        </div>
      </div>
      <div class="instrument-readout">
        <div class="inst-metric"><span>Incoming Alerts</span><strong id="relai-raw-count">7</strong></div>
        <div class="inst-metric"><span>Unified Inbox Cards</span><strong id="relai-cluster-count">4</strong></div>
        <div class="inst-metric"><span>Noise Reduction</span><strong id="relai-noise-pct">42.9%</strong></div>
        <div class="inst-metric"><span>Active Merge Threshold</span><strong id="relai-tau-readout">cos θ ≥ 0.78</strong></div>
      </div>
      <div id="relai-cards" class="inst-relai-grid" aria-live="polite"></div>
    `;

    const tauInput = root.querySelector('#relai-tau');
    const tauValEl = root.querySelector('#relai-tau-val');
    const clusterCountEl = root.querySelector('#relai-cluster-count');
    const noisePctEl = root.querySelector('#relai-noise-pct');
    const tauReadoutEl = root.querySelector('#relai-tau-readout');
    const cardsEl = root.querySelector('#relai-cards');

    // Precompute exact pairwise similarity matrix
    const n = ALERTS.length;
    const simMatrix = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => cosineSim(ALERTS[i].vec, ALERTS[j].vec))
    );

    function renderClusters() {
      const tau = Number(tauInput.value);
      tauValEl.textContent = tau.toFixed(2);
      tauReadoutEl.textContent = `cos θ ≥ ${tau.toFixed(2)}`;

      // Connected-components clustering where edge (i, j) exists iff simMatrix[i][j] >= tau
      const visited = new Array(n).fill(false);
      const clusters = [];

      for (let i = 0; i < n; i++) {
        if (visited[i]) continue;
        const group = [];
        const queue = [i];
        visited[i] = true;
        while (queue.length) {
          const cur = queue.shift();
          group.push(cur);
          for (let nxt = 0; nxt < n; nxt++) {
            if (!visited[nxt] && simMatrix[cur][nxt] >= tau) {
              visited[nxt] = true;
              queue.push(nxt);
            }
          }
        }
        clusters.push(group.sort((a, b) => a - b));
      }

      const unifiedCount = clusters.length;
      const reductionPct = ((n - unifiedCount) / n) * 100;
      clusterCountEl.textContent = String(unifiedCount);
      noisePctEl.textContent = `${reductionPct.toFixed(1)}%`;

      cardsEl.innerHTML = clusters
        .map((group) => {
          const lead = ALERTS[group[0]];
          const isCluster = group.length > 1;
          let scoreLabel = '';

          if (isCluster) {
            const pairSims = [];
            for (let a = 0; a < group.length; a++) {
              for (let b = a + 1; b < group.length; b++) {
                pairSims.push(simMatrix[group[a]][group[b]]);
              }
            }
            const avgSim = pairSims.reduce((s, x) => s + x, 0) / pairSims.length;
            const maxSim = Math.max(...pairSims);
            scoreLabel = `MERGED (${group.length}) · avg cos ${avgSim.toFixed(2)} (max ${maxSim.toFixed(2)})`;
          } else {
            const idx = group[0];
            let bestNeighbor = 0;
            for (let j = 0; j < n; j++) {
              if (j !== idx && simMatrix[idx][j] > bestNeighbor) {
                bestNeighbor = simMatrix[idx][j];
              }
            }
            scoreLabel = `DISTINCT · max neighbor ${bestNeighbor.toFixed(2)} < ${tau.toFixed(2)}`;
          }

          const itemsHtml = group
            .map((idx) => {
              const al = ALERTS[idx];
              return `<li><span class="inst-src-tag">${escapeHtml(al.source)}</span>${escapeHtml(al.title)}</li>`;
            })
            .join('');

          return `
            <article class="inst-inbox-card ${isCluster ? 'is-cluster' : ''}">
              <div class="inst-inbox-top">
                <span>${isCluster ? 'Unified Thread' : 'Isolated Alert'}</span>
                <span>${escapeHtml(scoreLabel)}</span>
              </div>
              <h4>${escapeHtml(lead.title)}</h4>
              <ul class="inst-alert-list">${itemsHtml}</ul>
            </article>
          `;
        })
        .join('');
    }

    tauInput.addEventListener('input', renderClusters);
    renderClusters();
  }

  /* =========================================================================
     5. #ascii-starship-stage — Interactive 3D ASCII Spacecraft (CSM-JAN01)
     ========================================================================= */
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

    // Build ~952-point 3D parametric multi-stage spacecraft (longitudinal axis = x)
    const modelPoints = [];
    const addPt = (x, y, z, nx, ny, nz, stage, role, wx = 0, wy = 0, wz = 0) => {
      const nLen = Math.hypot(nx, ny, nz) || 1;
      modelPoints.push({
        x,
        y,
        z,
        nx: nx / nLen,
        ny: ny / nLen,
        nz: nz / nLen,
        stage,
        role,
        wx,
        wy,
        wz,
      });
    };

    // Stage 0: Command Cone + Docking Probe (~220 pts)
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const x = 0.48 + t * 0.96;
      const r = 0.78 - t * 0.56;
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        addPt(x, r * ca, r * sa, 0.52, ca, sa, 0, i === 13 ? 'beacon' : 'hull');
      }
    }
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2;
      addPt(0.46, 0.8 * Math.cos(a), 0.8 * Math.sin(a), 0.15, Math.cos(a), Math.sin(a), 0, 'hull');
    }
    for (let k = 0; k < 12; k++) {
      const x = 1.48 + (k / 11) * 0.58;
      const r = k === 11 ? 0.08 : 0.04;
      addPt(x, r, 0, 1, 0.2, 0, 0, k >= 9 ? 'beacon' : 'probe');
    }

    // Stage 1: Ribbed Cylindrical Service Hull (~260 pts)
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const x = -0.94 + t * 1.34;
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

    // Stage 2: 4x Cruciform Cross-Hatched Solar Array Wings (240 pts)
    const wingAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
    wingAngles.forEach((ang) => {
      const wy = Math.cos(ang);
      const wz = Math.sin(ang);
      const ty = -wz;
      const tz = wy;
      for (let rIdx = 0; rIdx < 10; rIdx++) {
        const rad = 0.96 + (rIdx / 9) * 1.58;
        for (let cIdx = 0; cIdx < 6; cIdx++) {
          const chord = -0.35 + (cIdx / 5) * 0.7;
          const x = -0.24 + chord;
          const y = rad * wy + (cIdx % 2 === 0 ? 0.01 : -0.01) * ty;
          const z = rad * wz + (cIdx % 2 === 0 ? 0.01 : -0.01) * tz;
          const isGrid = rIdx % 3 === 0 || cIdx === 0 || cIdx === 5;
          addPt(x, y, z, 0.3, ty * 0.8 + wy * 0.2, tz * 0.8 + wz * 0.2, 2, isGrid ? 'wing-frame' : 'wing', 0, wy, wz);
        }
      }
    });

    // Stage 3: Parabolic SPS Rocket Engine Bell + 4 RCS Nozzles (~148 pts)
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const x = -1.02 - t * 0.82;
      const r = 0.18 + Math.pow(t, 0.72) * 0.38;
      for (let j = 0; j < 12; j++) {
        const a = (j / 12) * Math.PI * 2;
        addPt(x, r * Math.cos(a), r * Math.sin(a), -0.45, Math.cos(a), Math.sin(a), 3, i === 8 ? 'bell-lip' : 'bell');
      }
    }
    const rcsAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    const rcsTips = [];
    rcsAngles.forEach((ang) => {
      const cy = 0.86 * Math.cos(ang);
      const cz = 0.86 * Math.sin(ang);
      rcsTips.push({ x: 0.18, y: cy * 1.08, z: cz * 1.08, ny: Math.cos(ang), nz: Math.sin(ang) });
      for (let k = 0; k < 10; k++) {
        const dx = (k % 2 === 0 ? 0.06 : -0.06);
        const dr = 0.82 + Math.floor(k / 2) * 0.04;
        addPt(0.18 + dx, dr * Math.cos(ang), dr * Math.sin(ang), 0.2, Math.cos(ang), Math.sin(ang), 3, 'rcs');
      }
    });

    // Stage 4: Tilted Orbital Trajectory Ring (84 pts)
    for (let k = 0; k < 84; k++) {
      const a = (k / 84) * Math.PI * 2;
      const rx = 2.85 * Math.cos(a);
      const ryFlat = 2.85 * Math.sin(a);
      const tilt = 0.44;
      const ry = ryFlat * Math.cos(tilt);
      const rz = ryFlat * Math.sin(tilt);
      addPt(rx, ry, rz, 0, Math.sin(tilt), Math.cos(tilt), 4, 'ring');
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
      burnShock: 0,
      isVisible: true,
      lastGaugeMs: 0,
      lastFrameBuf: '',
      time: 0,
    };

    const zBuf = new Float32Array(COLS * ROWS);
    const charBuf = new Array(COLS * ROWS);
    const colorBuf = new Array(COLS * ROWS);

    function clamp(v, lo, hi) {
      return Math.max(lo, Math.min(hi, v));
    }

    function readThemePalette() {
      const cs = getComputedStyle(document.documentElement);
      return {
        font: cs.getPropertyValue('--font-mono').trim() || '"DM Mono", monospace',
        ink: cs.getPropertyValue('--ink').trim() || '#e5f5e9',
        muted: cs.getPropertyValue('--muted').trim() || '#9bb7a2',
        green: cs.getPropertyValue('--green').trim() || '#8cf5b3',
        accent2: cs.getPropertyValue('--accent-2').trim() || '#d7e888',
        line: cs.getPropertyValue('--line').trim() || '#294533',
      };
    }

    function rotateXYZ(x, y, z, rx, ry, rz) {
      // Roll around X
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;
      // Pitch around Z (screen-tilt) then Yaw around Y
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const x2 = x * cy + z1 * sy;
      const z2 = -x * sy + z1 * cy;
      const cz = Math.cos(rz), sz = Math.sin(rz);
      const x3 = x2 * cz - y1 * sz;
      const y3 = x2 * sz + y1 * cz;
      return [x3, y3, z2];
    }

    function projectToGrid(wx, wy, wz, cellW, cellH, cssW, cssH) {
      const camZ = 6.2;
      const depth = camZ - wz;
      if (depth <= 0.6) return null;
      const scale = Math.min(cssW, cssH) * 0.92;
      const sx = cssW * 0.5 + (wx / depth) * scale;
      const sy = cssH * 0.5 - (wy / depth) * scale;
      const col = Math.round(sx / cellW);
      const row = Math.round(sy / cellH);
      return { col, row, sx, sy, depthInv: 1 / depth };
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

    function updateTelemetryDOM(nowMs, force) {
      if (!force && nowMs - state.lastGaugeMs < 100) return;
      state.lastGaugeMs = nowMs;
      const burning = nowMs < state.burnUntil;

      if (modeEl) {
        modeEl.textContent = burning
          ? 'SPS BURN ACTIVE'
          : state.explodeTarget > 0.5
            ? 'EXPLODED 4-STAGE'
            : 'FLIGHT CONFIG';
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
        const idlePct = Math.round(12 + 4 * Math.sin(state.time * 2.1));
        if (thrustEl) thrustEl.textContent = `${idlePct}% IDLE`;
        if (velEl) velEl.textContent = '7.66 KM/S';
      }
    }

    function renderFrame(nowMs = performance.now()) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(320, Math.round(rect.width || LOGICAL_W));
      const cssH = Math.round((cssW / LOGICAL_W) * LOGICAL_H);

      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const pal = readThemePalette();
      const cellW = cssW / COLS;
      const cellH = cssH / ROWS;
      const fontSize = Math.max(9, Math.floor(cellH * 0.94));
      ctx.font = `500 ${fontSize}px ${pal.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      zBuf.fill(-Infinity);
      charBuf.fill(' ');
      colorBuf.fill(pal.ink);

      const rx = state.roll;
      const ry = state.yaw + state.cursorYaw;
      const rz = state.pitch + state.cursorPitch;
      const ramp = state.blueprint ? BLUEPRINT_RAMP : SHADED_RAMP;

      // Light vector from upper-front-left
      const lx = 0.45, ly = 0.72, lz = 0.53;
      const lNorm = Math.hypot(lx, ly, lz);
      const Lx = lx / lNorm, Ly = ly / lNorm, Lz = lz / lNorm;

      // Track projected centroids for stages 0, 2, 3
      const stageAcc = {
        0: { sx: 0, sy: 0, n: 0 },
        2: { sx: 0, sy: 0, n: 0 },
        3: { sx: 0, sy: 0, n: 0 },
      };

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
          if (i % 2 === 1) continue; // dashed orbital ring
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

      // Exploded schematic centerline
      if (explode > 0.08) {
        for (let k = -28; k <= 28; k++) {
          if (k % 2 !== 0) continue;
          const ax = (k / 28) * (2.2 + 0.9 * explode);
          const [vx, vy, vz] = rotateXYZ(ax, 0, 0, rx, ry, rz);
          const proj = projectToGrid(vx, vy, vz, cellW, cellH, cssW, cssH);
          if (proj) plotCell(proj.col, proj.row, proj.depthInv - 0.01, '·', pal.green);
        }
      }

      // 3D ASCII plasma exhaust plume & burn shockwaves
      const burning = nowMs < state.burnUntil;
      const plumeCount = burning ? 72 : 16;
      const plumeLen = burning ? 2.6 : 0.85;
      const plumeBaseX = -1.88 - 1.1 * explode;
      const plumeChars = ['*', '+', '~', ':', '·', '^'];
      for (let k = 0; k < plumeCount; k++) {
        const seed = (k * 1.618 + state.time * (burning ? 14 : 5)) % 1;
        const spread = 0.08 + seed * (burning ? 0.56 : 0.22);
        const ang = k * 2.39996 + state.time * 4;
        const px = plumeBaseX - seed * plumeLen;
        const py = spread * Math.cos(ang);
        const pz = spread * Math.sin(ang);
        const [vx, vy, vz] = rotateXYZ(px, py, pz, rx, ry, rz);
        const proj = projectToGrid(vx, vy, vz, cellW, cellH, cssW, cssH);
        if (proj) {
          const ch = plumeChars[Math.min(plumeChars.length - 1, Math.floor(seed * plumeChars.length))];
          plotCell(proj.col, proj.row, proj.depthInv, ch, pal.green);
        }
      }

      // Burn shockwave ring propagating aft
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

      // Subtle RCS puffs when cursor gimbal moves rapidly
      const gimbalSpeed = Math.abs(state.velYaw) + Math.abs(state.velPitch);
      if (gimbalSpeed > 0.008) {
        rcsTips.forEach((tip, idx) => {
          for (let p = 1; p <= 3; p++) {
            const dist = p * 0.18 + ((state.time * 6 + idx) % 0.14);
            const [vx, vy, vz] = rotateXYZ(
              tip.x,
              tip.y + tip.ny * dist,
              tip.z + tip.nz * dist,
              rx,
              ry,
              rz
            );
            const proj = projectToGrid(vx, vy, vz, cellW, cellH, cssW, cssH);
            if (proj) plotCell(proj.col, proj.row, proj.depthInv, p === 1 ? '+' : '·', pal.green);
          }
        });
      }

      // Paint ASCII cells to canvas and build copyable text buffer
      const lines = [];
      for (let r = 0; r < ROWS; r++) {
        let rowText = '';
        const yPx = (r + 0.5) * cellH;
        for (let c = 0; c < COLS; c++) {
          const idx = r * COLS + c;
          const ch = charBuf[idx];
          rowText += ch;
          if (ch !== ' ') {
            ctx.fillStyle = colorBuf[idx];
            ctx.fillText(ch, (c + 0.5) * cellW, yPx);
          }
        }
        lines.push(rowText.replace(/\s+$/, ''));
      }
      state.lastFrameBuf = lines.join('\n');

      // Draw 3 dynamic vector elbow leader-line callouts tracking projected centroids
      const callouts = [
        { stage: 0, label: '01 // CMD CONE', side: 'right', yClamp: 44 },
        { stage: 2, label: '02 // 4X SOLAR ARRAYS', side: 'left', yClamp: 76 },
        { stage: 3, label: '03 // SPS ENGINE BELL', side: 'left', yClamp: cssH - 42 },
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

    let rafId = null;
    let lastTs = performance.now();

    function tick(nowMs) {
      if (!state.isVisible || prefersReducedMotion()) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTs) / 1000));
      lastTs = nowMs;
      state.time += dt;

      if (!state.dragging) {
        state.yaw += dt * 0.38;
      }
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
      if (state.isVisible && !prefersReducedMotion() && rafId === null) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if ((!state.isVisible || prefersReducedMotion()) && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    // Cursor tilt gimbal over .hero-command (or stage fallback)
    const gimbalArea = stageEl.closest('.hero-command') || stageEl;
    gimbalArea.addEventListener('pointermove', (e) => {
      const r = gimbalArea.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      state.targetCursorYaw = clamp(nx * 0.34, -0.4, 0.4);
      state.targetCursorPitch = clamp(-ny * 0.24, -0.3, 0.3);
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

    // Pointer drag rotation directly on #ascii-ship-canvas
    canvas.addEventListener('pointerdown', (e) => {
      state.dragging = true;
      state.lastPtrX = e.clientX;
      state.lastPtrY = e.clientY;
      canvas.style.cursor = 'grabbing';
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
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
      let copyTimer = null;
      btnCopy.addEventListener('click', async () => {
        if (!state.lastFrameBuf) renderFrame(performance.now());
        const payload = state.lastFrameBuf;
        let ok = false;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try {
            await navigator.clipboard.writeText(payload);
            ok = true;
          } catch (_) {}
        }
        if (!ok) {
          const ta = document.createElement('textarea');
          ta.value = payload;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try {
            ok = document.execCommand('copy');
          } catch (_) {}
          document.body.removeChild(ta);
        }
        if (ok) {
          btnCopy.textContent = 'Copied ASCII!';
          if (copyTimer) clearTimeout(copyTimer);
          copyTimer = setTimeout(() => {
            btnCopy.textContent = origText;
          }, 1800);
        }
      });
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
    window.addEventListener('jargonthemechange', () => renderFrame(performance.now()));
    window.addEventListener('resize', () => renderFrame(performance.now()));

    ensureLoop();
  }

  /* =========================================================================
     6. [data-ascii-wave] — Animated ASCII Carrier Wave Dividers
     ========================================================================= */
  function initAsciiWaveDividers() {
    const dividers = [...document.querySelectorAll('[data-ascii-wave]')];
    if (!dividers.length) return;

    dividers.forEach((el) => {
      if (el.dataset.enhanced === '1') return;
      el.dataset.enhanced = '1';

      const kind = el.dataset.asciiWave === 'orbit' ? 'orbit' : 'rf';
      let phase = 0;
      let isVisible = true;
      let rafId = null;

      function drawWave() {
        const widthPx = el.clientWidth || 860;
        const cols = Math.max(48, Math.min(108, Math.floor(widthPx / 7.5)));
        const lines = ['', '', ''];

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
          el.textContent = `${top}\n${mid}\n${bot}`;
        } else {
          const prefix = 'LEO//51.6° ';
          const span = Math.max(24, cols - prefix.length);
          const shipCol = Math.floor(((phase * 0.16) % 1) * Math.max(1, span - 8));
          const rows = [
            new Array(cols).fill(' '),
            new Array(cols).fill(' '),
            new Array(cols).fill(' '),
          ];
          for (let c = 0; c < prefix.length; c++) rows[1][c] = prefix[c];
          for (let i = 0; i < span; i++) {
            const y = Math.sin((i / span) * Math.PI * 2.5 - phase * 0.75);
            const rIdx = y > 0.35 ? 0 : y < -0.35 ? 2 : 1;
            const col = prefix.length + i;
            rows[rIdx][col] = i % 6 === 0 ? '+' : rIdx === 1 ? '─' : '·';
          }
          const tag = '*JAN-01>';
          const shipY = Math.sin((shipCol / span) * Math.PI * 2.5 - phase * 0.75);
          const shipRow = shipY > 0.35 ? 0 : shipY < -0.35 ? 2 : 1;
          for (let k = 0; k < tag.length && prefix.length + shipCol + k < cols; k++) {
            rows[shipRow][prefix.length + shipCol + k] = tag[k];
          }
          lines[0] = rows[0].join('');
          lines[1] = rows[1].join('');
          lines[2] = rows[2].join('');
          el.textContent = lines.join('\n');
        }
      }

      let lastT = performance.now();
      function step(nowMs) {
        if (!isVisible || prefersReducedMotion()) {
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
        if (isVisible && !prefersReducedMotion() && rafId === null) {
          lastT = performance.now();
          rafId = requestAnimationFrame(step);
        } else if ((!isVisible || prefersReducedMotion()) && rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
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
      window.addEventListener('resize', drawWave);
      ensureWaveLoop();
    });
  }

  function boot() {
    injectInstrumentStyles();
    initJanOsConsole();
    initAmReceiverWidgets();
    initTekkenWidget();
    initRelaiWidget();
    initAsciiStarship();
    initAsciiWaveDividers();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
