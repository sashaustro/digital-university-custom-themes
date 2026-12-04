(() => {
  const api = typeof browser !== 'undefined' ? browser : chrome;
  if (!api?.runtime) return;

  const REPO = 'sashaustro/digital-university-custom-themes';
  const RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`;
  const FALLBACK_URL = `https://github.com/${REPO}/releases/latest`;
  const CHECK_INTERVAL = 6 * 60 * 60 * 1000;

  const storageGet = (keys) => new Promise((resolve) => {
    if (!api.storage?.local) return resolve({});
    let done = false;
    const finish = (res) => { if (!done) { done = true; resolve(res || {}); } };
    try {
      const p = api.storage.local.get(keys, finish);
      if (p && typeof p.then === 'function') p.then(finish).catch(() => finish({}));
    } catch {
      finish({});
    }
  });

  const storageSet = (obj) => {
    try { if (api.storage?.local) api.storage.local.set(obj); } catch {}
  };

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
    const action = api.action || api.browserAction;
    if (!action?.setBadgeText) return;
    try {
      action.setBadgeText({ text: available ? '!' : '' });
      if (available && action.setBadgeBackgroundColor) {
        action.setBadgeBackgroundColor({ color: '#22D3EE' });
      }
    } catch {}
  };

  const checkUpdates = async (force = false) => {
    const currentVersion = api.runtime.getManifest?.()?.version || '1.0.0';
    const stored = await storageGet(['du_update_info']);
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
      storageSet({ du_update_info: info });
      setBadge(available);
      return info;
    } catch {
      return cached && cached.currentVersion === currentVersion
        ? cached
        : { available: false, currentVersion, latestVersion: currentVersion, url: FALLBACK_URL, checkedAt: 0, error: true };
    }
  };

  if (api.runtime.onInstalled) {
    api.runtime.onInstalled.addListener((details) => {
      if (details?.reason === 'install' && api.tabs?.create) {
        api.tabs.create({ url: api.runtime.getURL('welcome/welcome.html') });
      }
      checkUpdates(true);
    });
  }

  if (api.runtime.onStartup) {
    api.runtime.onStartup.addListener(() => checkUpdates(false));
  }

  if (api.runtime.onMessage) {
    api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type !== 'du:check-update') return undefined;
      checkUpdates(Boolean(msg.force)).then((info) => {
        try { sendResponse(info); } catch {}
      });
      return true;
    });
  }
})();
