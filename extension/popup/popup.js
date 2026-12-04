(() => {
  const api = typeof browser !== 'undefined' && browser.storage ? browser : (typeof chrome !== 'undefined' && chrome.storage ? chrome : null);
  const T = window.__DU_THEMES__;
  const U = window.__DU_UNIVERSITIES__;

  const toggleEnabled = document.getElementById('du-toggle-enabled');
  const densityBtns = [...document.querySelectorAll('[data-density]')];
  const catTabs = [...document.querySelectorAll('.du-pop-tab')];
  const searchInp = document.getElementById('du-pop-search');
  const grid = document.getElementById('du-pop-grid');
  const openStudioBtn = document.getElementById('du-open-studio');

  let activeCat = 'anime';
  let activeOrigin = 'https://cabinet.ztu.edu.ua';
  const defaults = { enabled: true, theme: 'light', density: 'comfortable', customTheme: null };
  let state = { ...defaults };
  let writeChain = Promise.resolve();

  const storageGet = (keys) => new Promise((resolve) => {
    if (!api?.storage?.local) return resolve({});
    let done = false;
    const finish = (res) => { if (!done) { done = true; resolve(res || {}); } };
    try {
      const p = api.storage.local.get(keys, finish);
      if (p && typeof p.then === 'function') p.then(finish).catch(() => finish({}));
    } catch {
      finish({});
    }
  });

  const storageSet = (obj) => new Promise((resolve) => {
    if (!api?.storage?.local) return resolve();
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    try {
      const p = api.storage.local.set(obj, finish);
      if (p && typeof p.then === 'function') p.then(finish).catch(finish);
    } catch {
      finish();
    }
  });

  const applyOrigin = (origin) => {
    if (!origin || !U) return;
    let host = '';
    try { host = new URL(origin).hostname.toLowerCase(); } catch { return; }
    const uni = U.resolveByHost(host);
    if (!uni.hosts.includes(host)) return;
    activeOrigin = `https://${host}`;
    const h1 = document.getElementById('du-pop-uni');
    const hostEl = document.getElementById('du-pop-host');
    if (h1) h1.textContent = uni.name;
    if (hostEl) hostEl.textContent = uni.shortName;
    document.querySelectorAll('.du-pop-link[href]').forEach((a) => {
      a.href = a.href.replace(/^https:\/\/[^/]+/i, activeOrigin);
    });
  };

  const applyPopupTheme = (st) => {
    if (!T?.buildActiveConfig || !T?.deriveCssVars) return;
    const cfg = T.buildActiveConfig(st);
    const v = T.deriveCssVars(cfg);
    const r = document.documentElement.style;
    r.setProperty('--p-bg', v['--du-canvas']);
    r.setProperty('--p-surface', v['--du-surface-solid']);
    r.setProperty('--p-ink', v['--du-ink']);
    r.setProperty('--p-muted', v['--du-ink-secondary']);
    r.setProperty('--p-accent', v['--du-blue']);
    r.setProperty('--p-accent-deep', v['--du-blue-deep']);
    r.setProperty('--p-on-accent', v['--du-on-accent']);
    r.setProperty('--p-secondary', v['--du-orange']);
    r.setProperty('--p-border', v['--du-border']);
    r.setProperty('--p-head', v['--du-sidebar-bg-solid']);
    r.setProperty('--p-head-ink', v['--du-sidebar-ink']);

    const badge = document.getElementById('du-pop-theme-badge');
    if (badge) {
      badge.textContent = cfg.isCustom ? 'Власна тема' : (T.PRESET_MAP?.[cfg.presetId]?.name || cfg.presetId);
    }
  };

  const renderPresets = () => {
    if (!grid || !T?.PRESETS) return;
    const activeTheme = state.customTheme?.enabled ? 'custom' : (state.theme || 'light');
    const q = (searchInp?.value || '').trim().toLowerCase();
    const list = T.PRESETS.filter((p) => {
      if (q) return p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      return p.category === activeCat;
    });

    grid.textContent = '';
    list.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'du-pop-preset';
      btn.setAttribute('aria-pressed', String(activeTheme === preset.id));

      const dots = document.createElement('span');
      dots.className = 'du-pop-dots';
      [preset.colors.canvas, preset.colors.sidebarBg, preset.colors.accent, preset.colors.secondary].forEach((c) => {
        const d = document.createElement('span');
        d.className = 'du-pop-dot';
        d.style.background = c;
        dots.appendChild(d);
      });

      const name = document.createElement('span');
      name.className = 'du-pop-name';
      name.textContent = preset.name;

      btn.append(dots, name);
      btn.addEventListener('click', () => save({ theme: preset.id, customTheme: null }));
      grid.appendChild(btn);
    });
  };

  const syncUI = (st) => {
    state = st;
    toggleEnabled.checked = st.enabled !== false;
    const d = st.density || 'comfortable';
    densityBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.density === d)));
    catTabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.cat === activeCat)));
    applyPopupTheme(st);
    renderPresets();
  };

  const save = (patch) => {
    state = { ...state, ...patch };
    syncUI(state);
    writeChain = writeChain.then(async () => {
      const stored = await storageGet(['enabled', 'theme', 'density', 'customTheme']);
      await storageSet({ ...defaults, ...stored, ...patch });
    });
  };

  toggleEnabled.addEventListener('change', () => save({ enabled: toggleEnabled.checked }));
  densityBtns.forEach((b) => b.addEventListener('click', () => save({ density: b.dataset.density })));
  catTabs.forEach((t) => t.addEventListener('click', () => { activeCat = t.dataset.cat; syncUI(state); }));
  searchInp?.addEventListener('input', renderPresets);

  openStudioBtn?.addEventListener('click', () => {
    if (!api?.tabs?.query) return;
    let handled = false;
    const onTabs = (tabs) => {
      if (handled) return;
      handled = true;
      const tab = tabs?.[0];
      const isSupported = tab?.url && /^https:\/\/((new)?cabinet\.ztu\.edu\.ua|cabinet\.(kai|nau)\.edu\.ua)\//i.test(tab.url);
      if (isSupported && api.tabs.sendMessage) {
        let done = false;
        const finish = (err) => {
          if (done) return;
          done = true;
          if (err || api.runtime?.lastError) {
            openStudioBtn.textContent = 'Оновіть вкладку кабінету (F5) і спробуйте ще раз';
            return;
          }
          window.close();
        };
        try {
          const p = api.tabs.sendMessage(tab.id, { type: 'du:open-studio' }, () => finish(null));
          if (p && typeof p.then === 'function') p.then(() => finish(null)).catch(finish);
        } catch (err) {
          finish(err);
        }
      } else if (api.tabs.create) {
        api.tabs.create({ url: `${activeOrigin}/student/schedule` });
        window.close();
      }
    };
    try {
      const p = api.tabs.query({ active: true, currentWindow: true }, onTabs);
      if (p && typeof p.then === 'function') p.then(onTabs).catch(() => {});
    } catch {}
  });

  // Update check
  const verEl = document.getElementById('du-pop-ver');
  const updBox = document.getElementById('du-pop-update');
  const updVer = document.getElementById('du-pop-update-ver');
  const updLink = document.getElementById('du-pop-update-link');
  const checkBtn = document.getElementById('du-check-update');
  const curVer = api?.runtime?.getManifest?.()?.version || '1.0.0';
  if (verEl) verEl.textContent = `Версія v${curVer}`;

  const renderUpdate = (info, manual) => {
    if (!info) return;
    if (info.available && updBox && updVer && updLink) {
      updBox.hidden = false;
      updVer.textContent = `v${info.currentVersion} -> v${info.latestVersion}`;
      updLink.href = info.url;
      if (verEl) verEl.textContent = `Доступна v${info.latestVersion}`;
    } else if (manual && verEl) {
      verEl.textContent = info.error ? 'Не вдалося перевірити оновлення' : `Актуальна версія v${info.currentVersion || curVer}`;
    }
  };

  const requestUpdate = (force) => {
    if (!api?.runtime?.sendMessage) return;
    if (force && checkBtn) checkBtn.disabled = true;
    let done = false;
    const finish = (info) => {
      if (done) return;
      done = true;
      if (checkBtn) checkBtn.disabled = false;
      renderUpdate(info, force);
    };
    try {
      const p = api.runtime.sendMessage({ type: 'du:check-update', force }, finish);
      if (p && typeof p.then === 'function') p.then(finish).catch(() => finish({ error: true }));
    } catch {
      finish({ error: true });
    }
  };

  checkBtn?.addEventListener('click', () => requestUpdate(true));

  // Initial load + active tab detection
  storageGet(['enabled', 'theme', 'density', 'customTheme', 'lastCabinetOrigin']).then((res) => {
    if (res.lastCabinetOrigin) applyOrigin(res.lastCabinetOrigin);
    const merged = { ...defaults, ...res };
    if (T?.PRESET_MAP?.[merged.theme]?.category) activeCat = T.PRESET_MAP[merged.theme].category;
    syncUI(merged);
  });

  if (api?.tabs?.query) {
    const adapt = (tabs) => {
      const m = (tabs?.[0]?.url || '').match(/^(https:\/\/((new)?cabinet\.ztu\.edu\.ua|cabinet\.(kai|nau)\.edu\.ua))\//i);
      if (!m) return;
      const origin = m[1].toLowerCase();
      applyOrigin(origin);
      storageSet({ lastCabinetOrigin: origin });
    };
    try {
      const p = api.tabs.query({ active: true, currentWindow: true }, adapt);
      if (p && typeof p.then === 'function') p.then(adapt).catch(() => {});
    } catch {}
  }

  requestUpdate(false);
})();
