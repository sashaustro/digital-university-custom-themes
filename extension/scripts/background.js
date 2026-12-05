(() => {
  'use strict';

  const g = typeof globalThis !== 'undefined' ? globalThis : window;
  if (!g.__DU_WEBEXT__ && typeof importScripts === 'function') {
    try { importScripts('webext.js'); } catch {}
  }

  const W = g.__DU_WEBEXT__;
  if (!W?.isExtension()) return;

  const REPO = 'sashaustro/digital-university-custom-themes';
  const RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`;
  const FALLBACK_URL = `https://github.com/${REPO}/releases/latest`;
  const CHECK_INTERVAL = 6 * 60 * 60 * 1000;

  const toParts = (v) => String(v || '').trim().replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const isNewer = (latest, current) => {
    const a = toParts(latest);
    const b = toParts(current);
    for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
      if ((a[i] || 0) > (b[i] || 0)) return true;
      if ((a[i] || 0) < (b[i] || 0)) return false;
    }
    return false;
  };

  const setBadge = (available) => {
    W.action.setBadge(available ? '!' : '', '#22D3EE');
  };

  const checkUpdates = async (force = false) => {
    const currentVersion = W.getManifestVersion('1.0.0');
    const stored = await W.storage.get(['du_update_info']);
    const cached = stored.du_update_info;
    if (!force && cached && cached.currentVersion === currentVersion && (Date.now() - (cached.checkedAt || 0)) < CHECK_INTERVAL) {
      setBadge(Boolean(cached.available));
      return cached;
    }

    try {
      const res = await fetch(RELEASE_API, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const latestVersion = String(data.tag_name || '').replace(/^v/i, '').trim() || currentVersion;
      const available = isNewer(latestVersion, currentVersion);
      const info = { available, currentVersion, latestVersion, url: data.html_url || FALLBACK_URL, checkedAt: Date.now() };
      W.storage.set({ du_update_info: info }).catch(() => {});
      setBadge(available);
      return info;
    } catch {
      return cached && cached.currentVersion === currentVersion
        ? cached
        : { available: false, currentVersion, latestVersion: currentVersion, url: FALLBACK_URL, checkedAt: 0, error: true };
    }
  };

  W.runtime.onInstalled((details) => {
    if (details?.reason === 'install') {
      const welcomeUrl = W.getURL('welcome/welcome.html');
      if (welcomeUrl) W.tabs.create({ url: welcomeUrl });
    }
    checkUpdates(true);
  });

  W.runtime.onStartup(() => checkUpdates(false));

  W.runtime.onMessage((msg) => {
    if (msg?.type !== 'du:check-update') return undefined;
    return checkUpdates(Boolean(msg.force));
  });
})();
