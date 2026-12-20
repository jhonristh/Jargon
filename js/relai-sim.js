/* #relai-dedup-widget — Semantic Attention & Cosine Deduplication Simulator. */
(function (root) {
  'use strict';

  function normalizeVec(v) {
    const norm = Math.sqrt(v.reduce((sum, x) => sum + x * x, 0)) || 1;
    return v.map((x) => x / norm);
  }

  function cosineSim(a, b) {
    let dot = 0;
    for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
    return dot;
  }

  // dims: [CI/Build, RuntimeErr, Auth/Sec, Deploy/Infra, Git/PR, Perf/Lat, Campus/Sync, Docs/Ops]
  const RELAI_ALERTS = [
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
      title: 'Main pipeline broke on commit 8f3a1c, build-and-test error',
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

  function buildSimMatrix(alerts) {
    return Array.from({ length: alerts.length }, (_, i) =>
      Array.from({ length: alerts.length }, (_, j) => cosineSim(alerts[i].vec, alerts[j].vec))
    );
  }

  function clusterAlerts(tau, alerts = RELAI_ALERTS, simMatrix = null) {
    const mat = simMatrix || buildSimMatrix(alerts);
    const n = alerts.length;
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
          if (!visited[nxt] && mat[cur][nxt] >= tau) {
            visited[nxt] = true;
            queue.push(nxt);
          }
        }
      }
      clusters.push(group.sort((a, b) => a - b));
    }
    return clusters;
  }

  const pureApi = { normalizeVec, cosineSim, buildSimMatrix, clusterAlerts, RELAI_ALERTS };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = pureApi;
  }
  root.JargonRelai = pureApi;

  if (typeof document === 'undefined') return;

  function initRelaiWidget() {
    const U = root.JargonUtils;
    const mount = document.getElementById('relai-dedup-widget');
    if (!U || !mount || mount.dataset.enhanced === '1') return;
    mount.dataset.enhanced = '1';

    mount.classList.add('instrument-box');
    const tauInput = U.el('input', { id: 'relai-tau', type: 'range', min: '0.55', max: '0.95', step: '0.01', value: '0.78' });
    const tauValEl = U.el('span', { id: 'relai-tau-val', text: '0.78' });
    const clusterCountEl = U.el('strong', { id: 'relai-cluster-count', class: 'inst-metric-val', text: '4' });
    const noisePctEl = U.el('strong', { id: 'relai-noise-pct', class: 'inst-metric-val', text: '42.9%' });
    const tauReadoutEl = U.el('strong', { id: 'relai-tau-readout', class: 'inst-metric-val', text: 'cos θ ≥ 0.78' });
    const cardsEl = U.el('div', { id: 'relai-cards', class: 'inst-relai-grid', 'aria-live': 'polite' });

    mount.replaceChildren(
      U.el(
        'div',
        { class: 'instrument-head' },
        U.el('h3', { text: 'Semantic Attention & Cosine Deduplication Simulator' }),
        U.el('span', { class: 'model-badge', text: 'INTERACTIVE COSINE DEDUP MODEL' })
      ),
      U.el(
        'div',
        { class: 'instrument-controls' },
        U.el(
          'div',
          { class: 'inst-ctrl' },
          U.el('label', { for: 'relai-tau' }, U.el('span', { text: 'Cosine Similarity Threshold (τ)' }), tauValEl),
          tauInput
        )
      ),
      U.el(
        'div',
        { class: 'instrument-readout' },
        U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Incoming Alerts' }), U.el('strong', { id: 'relai-raw-count', class: 'inst-metric-val', text: String(RELAI_ALERTS.length) })),
        U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Unified Inbox Cards' }), clusterCountEl),
        U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Noise Reduction' }), noisePctEl),
        U.el('div', { class: 'inst-metric' }, U.el('span', { class: 'inst-metric-lbl', text: 'Active Merge Threshold' }), tauReadoutEl)
      ),
      cardsEl
    );

    const n = RELAI_ALERTS.length;
    const simMatrix = buildSimMatrix(RELAI_ALERTS);

    function renderClusters() {
      const tau = Number(tauInput.value);
      tauValEl.textContent = tau.toFixed(2);
      tauReadoutEl.textContent = `cos θ ≥ ${tau.toFixed(2)}`;

      const clusters = clusterAlerts(tau, RELAI_ALERTS, simMatrix);
      const unifiedCount = clusters.length;
      const reductionPct = ((n - unifiedCount) / n) * 100;
      clusterCountEl.textContent = String(unifiedCount);
      noisePctEl.textContent = `${reductionPct.toFixed(1)}%`;

      const nodes = clusters.map((group) => {
        const lead = RELAI_ALERTS[group[0]];
        const isCluster = group.length > 1;
        let scoreLabel = '';
        if (isCluster) {
          const pairSims = [];
          for (let a = 0; a < group.length; a++) {
            for (let b = a + 1; b < group.length; b++) pairSims.push(simMatrix[group[a]][group[b]]);
          }
          const avgSim = pairSims.reduce((s, x) => s + x, 0) / pairSims.length;
          const maxSim = Math.max(...pairSims);
          scoreLabel = `MERGED (${group.length}) · avg cos ${avgSim.toFixed(2)} (max ${maxSim.toFixed(2)})`;
        } else {
          const idx = group[0];
          let bestNeighbor = 0;
          for (let j = 0; j < n; j++) {
            if (j !== idx && simMatrix[idx][j] > bestNeighbor) bestNeighbor = simMatrix[idx][j];
          }
          scoreLabel = `DISTINCT · max neighbor ${bestNeighbor.toFixed(2)} < ${tau.toFixed(2)}`;
        }

        return U.el(
          'article',
          { class: `inst-inbox-card${isCluster ? ' is-cluster' : ''}` },
          U.el(
            'div',
            { class: 'inst-inbox-top' },
            U.el('span', { text: isCluster ? 'Unified Thread' : 'Isolated Alert' }),
            U.el('span', { text: scoreLabel })
          ),
          U.el('h4', { text: lead.title }),
          U.el(
            'ul',
            { class: 'inst-alert-list' },
            group.map((idx) =>
              U.el('li', null, U.el('span', { class: 'inst-src-tag', text: RELAI_ALERTS[idx].source }), RELAI_ALERTS[idx].title)
            )
          )
        );
      });

      cardsEl.replaceChildren(...nodes);
    }

    tauInput.addEventListener('input', renderClusters);
    renderClusters();
  }

  const start = () => (root.JargonUtils ? root.JargonUtils.safeInit('relai-dedup', initRelaiWidget) : initRelaiWidget());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(typeof window !== 'undefined' ? window : globalThis);
