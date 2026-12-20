/* Shared browser utilities for Jargon portfolio (works over file://, Pages, Vercel, and Node tests). */
(function (root) {
  'use strict';

  const VIEW_STORAGE_KEY = 'jargon-view';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs && typeof attrs === 'object') {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') {
          node.className = String(v);
        } else if (k === 'text') {
          node.textContent = String(v);
        } else if (k === 'dataset' && typeof v === 'object') {
          for (const [dk, dv] of Object.entries(v)) {
            if (dv !== null && dv !== undefined) node.dataset[dk] = String(dv);
          }
        } else if (k.startsWith('on') && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (v === true) {
          node.setAttribute(k, '');
        } else {
          node.setAttribute(k, String(v));
        }
      }
    }
    children.flat().forEach((child) => {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(String(child)) : child);
    });
    return node;
  }

  function readStorage(key) {
    try {
      return root.localStorage ? root.localStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      if (root.localStorage) root.localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }

  function removeStorage(key) {
    try {
      if (root.localStorage) root.localStorage.removeItem(key);
      return true;
    } catch (_) {
      return false;
    }
  }

  function copyFallback(text) {
    if (typeof document === 'undefined' || !document.body) return false;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'copy-sandbox';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = Boolean(document.execCommand && document.execCommand('copy'));
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  async function copyText(text) {
    const payload = String(text || '');
    if (!payload) return false;
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(payload);
        return true;
      } catch (_) {
        return copyFallback(payload);
      }
    }
    return copyFallback(payload);
  }

  function setViewMode(mode) {
    const normalized = mode === 'datasheet' ? 'datasheet' : 'editorial';
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dataset.view = normalized;
    }
    writeStorage(VIEW_STORAGE_KEY, normalized);
    if (typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
      root.dispatchEvent(new root.CustomEvent('jargonviewchange', { detail: { mode: normalized } }));
    }
    return normalized;
  }

  function fmtSigned(val, decimals) {
    const fixed = Number(val).toFixed(decimals);
    const cleaned = fixed === '-0.' + '0'.repeat(decimals) || fixed === '-0' ? fixed.slice(1) : fixed;
    return Number(cleaned) >= 0 && !cleaned.startsWith('+') ? '+' + cleaned : cleaned;
  }

  function safeInit(name, fn) {
    try {
      fn();
    } catch (err) {
      if (typeof console !== 'undefined' && console.error) {
        console.error('[jargon]', name, err);
      }
    }
  }

  function setButtonFlash(btn, origText, label, ms) {
    if (!btn) return;
    btn.textContent = label;
    if (btn._flashTimer) clearTimeout(btn._flashTimer);
    btn._flashTimer = setTimeout(() => {
      btn.textContent = origText;
    }, ms || 1800);
  }

  const api = {
    VIEW_STORAGE_KEY,
    escapeHtml,
    el,
    readStorage,
    writeStorage,
    removeStorage,
    copyText,
    setViewMode,
    fmtSigned,
    safeInit,
    setButtonFlash,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.JargonUtils = api;
})(typeof window !== 'undefined' ? window : globalThis);
