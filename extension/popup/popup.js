(() => {
  'use strict';

  const W = window.__DU_WEBEXT__;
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
      if (!W?.storage) return;
      const stored = await W.storage.get(['enabled', 'theme', 'density', 'customTheme']);
      await W.storage.set({ ...defaults, ...stored, ...patch }).catch(() => {});
    });
  };

  toggleEnabled.addEventListener('change', () => save({ enabled: toggleEnabled.checked }));
  densityBtns.forEach((b) => b.addEventListener('click', () => save({ density: b.dataset.density })));
  catTabs.forEach((t) => t.addEventListener('click', () => { activeCat = t.dataset.cat; syncUI(state); }));
  searchInp?.addEventListener('input', renderPresets);

  openStudioBtn?.addEventListener('click', async () => {
    if (!W?.tabs) return;
    const tabs = await W.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    const isSupported = tab?.url && /^https:\/\/((new)?cabinet\.ztu\.edu\.ua|cabinet\.(kai|nau)\.edu\.ua)\//i.test(tab.url);
    if (isSupported && tab?.id !== undefined) {
      try {
        await W.tabs.sendMessage(tab.id, { type: 'du:open-studio' });
        window.close();
      } catch {
        openStudioBtn.textContent = 'Оновіть вкладку кабінету (F5) і спробуйте ще раз';
      }
      return;
    }
    await W.tabs.create({ url: `${activeOrigin}/student/schedule` });
    window.close();
  });

  // Update check
  const verEl = document.getElementById('du-pop-ver');
  const updBox = document.getElementById('du-pop-update');
  const updVer = document.getElementById('du-pop-update-ver');
  const updLink = document.getElementById('du-pop-update-link');
  const checkBtn = document.getElementById('du-check-update');
  const curVer = W?.getManifestVersion('1.0.0') || '1.0.0';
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

  const requestUpdate = async (force) => {
    if (!W?.runtime) return;
    if (force && checkBtn) checkBtn.disabled = true;
    const info = await W.runtime.sendMessage({ type: 'du:check-update', force });
    if (checkBtn) checkBtn.disabled = false;
    renderUpdate(info || (force ? { error: true } : null), force);
  };

  checkBtn?.addEventListener('click', () => requestUpdate(true));

  // Initial load + active tab detection via standard WebExtensions Promises
  (async () => {
    if (W?.storage) {
      const res = await W.storage.get(['enabled', 'theme', 'density', 'customTheme', 'lastCabinetOrigin']);
      if (res.lastCabinetOrigin) applyOrigin(res.lastCabinetOrigin);
      const merged = { ...defaults, ...res };
      if (T?.PRESET_MAP?.[merged.theme]?.category) activeCat = T.PRESET_MAP[merged.theme].category;
      syncUI(merged);
    }

    if (W?.tabs) {
      const tabs = await W.tabs.query({ active: true, currentWindow: true });
      const m = (tabs?.[0]?.url || '').match(/^(https:\/\/((new)?cabinet\.ztu\.edu\.ua|cabinet\.(kai|nau)\.edu\.ua))\//i);
      if (m) {
        const origin = m[1].toLowerCase();
        applyOrigin(origin);
        W.storage.set({ lastCabinetOrigin: origin }).catch(() => {});
      }
    }

    requestUpdate(false);
  })();
})();
