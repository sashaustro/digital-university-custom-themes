(() => {
  const root = document.documentElement;
  const T = window.__DU_THEMES__;

  const STORAGE_KEYS = {
    enabled: 'du_studio_enabled',
    theme: 'du_studio_theme',
    density: 'du_studio_density',
    collapsed: 'du_studio_collapsed',
    customTheme: 'du_studio_custom',
    savedThemes: 'du_studio_saved',
    uiPrefs: 'du_studio_uiprefs',
    lastDarkState: 'du_studio_last_dark',
    lastLightState: 'du_studio_last_light'
  };

  const DEFAULTS = {
    enabled: true,
    theme: 'light',
    density: 'comfortable',
    collapsed: false,
    customTheme: null,
    savedThemes: [],
    uiPrefs: { timeFormat: 'inline', searchShortcut: 'ctrl+k' },
    lastDarkState: null,
    lastLightState: null
  };

  // Async IndexedDB store for heavy 2K wallpapers (avoids 5MB localStorage quota & main-thread stalls)
  const wallpaperDb = (() => {
    const DB_NAME = 'du_studio_wallpapers';
    const STORE = 'blobs';
    const KEY = 'active_bg';
    let dbPromise = null;

    const open = () => {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve) => {
        try {
          if (typeof indexedDB === 'undefined') return resolve(null);
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = () => {
            if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      return dbPromise;
    };

    const get = async () => {
      const db = await open();
      if (!db) return '';
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE, 'readonly');
          const req = tx.objectStore(STORE).get(KEY);
          req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : '');
          req.onerror = () => resolve('');
        } catch {
          resolve('');
        }
      });
    };

    const set = async (dataUrl) => {
      const db = await open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE, 'readwrite');
          if (dataUrl) tx.objectStore(STORE).put(dataUrl, KEY);
          else tx.objectStore(STORE).delete(KEY);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
    };

    return { get, set };
  })();

  const safeJsonParse = (str, fallback) => {
    if (!str) return fallback;
    try {
      return JSON.parse(str);
    } catch {
      return fallback;
    }
  };

  const stripHeavyFromState = (state) => {
    if (!state || typeof state !== 'object' || !state.customTheme) return state;
    const bg = state.customTheme.bgImage;
    if (typeof bg === 'string' && bg.startsWith('data:')) {
      return { ...state, customTheme: { ...state.customTheme, bgImage: '' } };
    }
    return state;
  };

  const stripHeavyFromSaved = (list) => {
    if (!Array.isArray(list)) return [];
    return list.map((item) => {
      if (!item?.config) return item;
      const bg = item.config.bgImage;
      if (typeof bg === 'string' && bg.startsWith('data:')) {
        return { ...item, config: { ...item.config, bgImage: '' } };
      }
      return item;
    });
  };

  const notifyQuotaError = () => {
    try {
      document.dispatchEvent(new CustomEvent('du:storage-error', {
        detail: { message: 'Не вдалося зберегти налаштування: перевищено квоту сховища браузера.' }
      }));
    } catch {}
  };

  const APPLIED_VAR_KEYS = new Set();
  let cachedWallpaper = '';
  let rafId = 0;
  let pendingPrefs = null;

  const setTrackedVar = (key, value) => {
    root.style.setProperty(key, value);
    APPLIED_VAR_KEYS.add(key);
  };

  const clearInlineVars = () => {
    APPLIED_VAR_KEYS.forEach((k) => root.style.removeProperty(k));
    APPLIED_VAR_KEYS.clear();
  };

  const applyImmediate = (prefs) => {
    const enabled = prefs.enabled !== false;
    root.setAttribute('data-du-enabled', enabled ? 'true' : 'false');
    root.setAttribute('data-du-density', prefs.density === 'compact' ? 'compact' : 'comfortable');
    root.setAttribute('data-du-sidebar', prefs.collapsed ? 'collapsed' : 'expanded');
    root.setAttribute('data-du-time-format', prefs.uiPrefs?.timeFormat === 'stacked' ? 'stacked' : 'inline');

    if (!enabled) {
      clearInlineVars();
      root.removeAttribute('data-du-theme');
      root.removeAttribute('data-du-preset');
      root.removeAttribute('data-du-fx');
      root.removeAttribute('data-du-glow');
      root.removeAttribute('data-du-glass');
      root.removeAttribute('data-du-has-bg');
      root.removeAttribute('data-du-bg-pattern');
      root.removeAttribute('data-du-motion');
      return;
    }

    if (!T) {
      const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
      root.setAttribute('data-du-theme', dark ? 'dark' : 'light');
      return;
    }

    const hydratedPrefs = prefs.customTheme?.bgImage === '__idb__'
      ? { ...prefs, customTheme: { ...prefs.customTheme, bgImage: cachedWallpaper } }
      : prefs;

    const config = T.buildActiveConfig(hydratedPrefs);
    const vars = T.deriveCssVars(config);

    root.setAttribute('data-du-theme', config.mode);
    root.setAttribute('data-du-preset', config.isCustom ? 'custom' : config.presetId);
    root.setAttribute('data-du-fx', config.fx || 'none');
    root.setAttribute('data-du-glow', config.glow || 'none');
    root.setAttribute('data-du-glass', config.glass > 0 ? 'true' : 'false');
    root.setAttribute('data-du-has-bg', config.bgImage ? 'true' : 'false');
    root.setAttribute('data-du-bg-pattern', config.bgImage ? 'none' : (config.bgPattern || 'none'));
    root.setAttribute('data-du-motion', config.uiMotion || 'smooth');

    for (const [k, v] of Object.entries(vars)) {
      setTrackedVar(k, v);
    }

    if (config.bgGradient) {
      setTrackedVar('--du-bg-gradient', config.bgGradient);
    } else {
      root.style.removeProperty('--du-bg-gradient');
      APPLIED_VAR_KEYS.delete('--du-bg-gradient');
    }

    if (config.bgImage) {
      const safeUrl = config.bgImage.replace(/["'()\\]/g, (ch) => encodeURIComponent(ch));
      setTrackedVar('--du-bg-image', `url("${safeUrl}")`);
      setTrackedVar('--du-bg-dim-color', T.rgba(config.colors.canvas, (config.bgDim ?? 65) / 100));
    } else {
      root.style.removeProperty('--du-bg-image');
      root.style.removeProperty('--du-bg-dim-color');
      APPLIED_VAR_KEYS.delete('--du-bg-image');
      APPLIED_VAR_KEYS.delete('--du-bg-dim-color');
    }

    setTrackedVar('--du-bg-blur', `${config.bgBlur || 0}px`);
    setTrackedVar('--du-bg-saturate', `${config.bgSaturate ?? 100}%`);
    setTrackedVar('--du-bg-scale', String(((config.bgScale || 100) / 100).toFixed(2)));
    setTrackedVar('--du-bg-pos', config.bgPos || 'center center');
    setTrackedVar('--du-bg-vignette', String(((config.bgVignette || 0) / 100).toFixed(2)));
  };

  // Batch rapid slider updates into a single animation frame
  const applyBatched = (prefs) => {
    pendingPrefs = prefs;
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (pendingPrefs) {
        const next = pendingPrefs;
        pendingPrefs = null;
        applyImmediate(next);
      }
    });
  };

  const readLocal = () => {
    try {
      const rawCustom = safeJsonParse(localStorage.getItem(STORAGE_KEYS.customTheme), null);
      if (rawCustom && rawCustom.bgImage === '__idb__') {
        rawCustom.bgImage = cachedWallpaper;
      }
      return {
        enabled: localStorage.getItem(STORAGE_KEYS.enabled) !== 'false',
        theme: localStorage.getItem(STORAGE_KEYS.theme) || DEFAULTS.theme,
        density: localStorage.getItem(STORAGE_KEYS.density) || DEFAULTS.density,
        collapsed: localStorage.getItem(STORAGE_KEYS.collapsed) === 'true',
        customTheme: rawCustom,
        savedThemes: safeJsonParse(localStorage.getItem(STORAGE_KEYS.savedThemes), []),
        uiPrefs: { ...DEFAULTS.uiPrefs, ...safeJsonParse(localStorage.getItem(STORAGE_KEYS.uiPrefs), {}) },
        lastDarkState: safeJsonParse(localStorage.getItem(STORAGE_KEYS.lastDarkState), null),
        lastLightState: safeJsonParse(localStorage.getItem(STORAGE_KEYS.lastLightState), null)
      };
    } catch {
      return { ...DEFAULTS };
    }
  };

  const writeLocal = (prefs) => {
    let quotaHit = false;
    try {
      if ('enabled' in prefs) localStorage.setItem(STORAGE_KEYS.enabled, String(prefs.enabled !== false));
      if ('theme' in prefs) localStorage.setItem(STORAGE_KEYS.theme, prefs.theme);
      if ('density' in prefs) localStorage.setItem(STORAGE_KEYS.density, prefs.density);
      if ('collapsed' in prefs) localStorage.setItem(STORAGE_KEYS.collapsed, String(Boolean(prefs.collapsed)));
      if ('uiPrefs' in prefs) localStorage.setItem(STORAGE_KEYS.uiPrefs, JSON.stringify(prefs.uiPrefs || DEFAULTS.uiPrefs));
      if ('lastDarkState' in prefs) {
        const cleanDark = stripHeavyFromState(prefs.lastDarkState);
        if (cleanDark) localStorage.setItem(STORAGE_KEYS.lastDarkState, JSON.stringify(cleanDark));
        else localStorage.removeItem(STORAGE_KEYS.lastDarkState);
      }
      if ('lastLightState' in prefs) {
        const cleanLight = stripHeavyFromState(prefs.lastLightState);
        if (cleanLight) localStorage.setItem(STORAGE_KEYS.lastLightState, JSON.stringify(cleanLight));
        else localStorage.removeItem(STORAGE_KEYS.lastLightState);
      }
    } catch (err) {
      if (err && (err.name === 'QuotaExceededError' || err.code === 22)) quotaHit = true;
    }

    try {
      if (Array.isArray(prefs.savedThemes)) {
        localStorage.setItem(STORAGE_KEYS.savedThemes, JSON.stringify(stripHeavyFromSaved(prefs.savedThemes)));
      }
    } catch (err) {
      if (err && (err.name === 'QuotaExceededError' || err.code === 22)) quotaHit = true;
    }

    try {
      if ('customTheme' in prefs) {
        if (prefs.customTheme) {
          const bg = prefs.customTheme.bgImage || '';
          const toStore = bg.startsWith('data:')
            ? { ...prefs.customTheme, bgImage: '__idb__' }
            : prefs.customTheme;
          localStorage.setItem(STORAGE_KEYS.customTheme, JSON.stringify(toStore));
        } else {
          localStorage.removeItem(STORAGE_KEYS.customTheme);
        }
      }
    } catch (err) {
      if (err && (err.name === 'QuotaExceededError' || err.code === 22)) quotaHit = true;
    }

    return quotaHit;
  };

  let current = readLocal();
  applyImmediate(current);

  // Hydrate wallpaper asynchronously from IndexedDB without blocking first paint
  wallpaperDb.get().then((bg) => {
    if (!bg) return;
    cachedWallpaper = bg;
    if (current.customTheme && (current.customTheme.bgImage === '__idb__' || !current.customTheme.bgImage)) {
      current = { ...current, customTheme: { ...current.customTheme, bgImage: bg } };
      applyImmediate(current);
      document.dispatchEvent(new CustomEvent('du:prefs-changed', { detail: current }));
    }
  });

  const api = typeof browser !== 'undefined' && browser.storage ? browser : (typeof chrome !== 'undefined' && chrome.storage ? chrome : null);
  const SYNC_KEYS = ['enabled', 'theme', 'density', 'collapsed', 'customTheme', 'savedThemes', 'uiPrefs', 'lastDarkState', 'lastLightState'];

  if (api?.storage?.local) {
    const syncFromExtension = (stored) => {
      if (!stored) return;
      const local = readLocal();
      const merged = {
        enabled: stored.enabled !== undefined ? stored.enabled : local.enabled,
        theme: stored.theme || local.theme,
        density: stored.density || local.density,
        collapsed: stored.collapsed !== undefined ? stored.collapsed : local.collapsed,
        customTheme: 'customTheme' in stored ? stored.customTheme : local.customTheme,
        savedThemes: Array.isArray(stored.savedThemes) ? stored.savedThemes : local.savedThemes,
        uiPrefs: stored.uiPrefs ? { ...DEFAULTS.uiPrefs, ...stored.uiPrefs } : local.uiPrefs,
        lastDarkState: 'lastDarkState' in stored ? stored.lastDarkState : local.lastDarkState,
        lastLightState: 'lastLightState' in stored ? stored.lastLightState : local.lastLightState
      };
      if (merged.customTheme?.bgImage?.startsWith('data:')) {
        cachedWallpaper = merged.customTheme.bgImage;
        wallpaperDb.set(cachedWallpaper);
      }
      current = merged;
      writeLocal(merged);
      applyImmediate(merged);
      document.dispatchEvent(new CustomEvent('du:prefs-changed', { detail: merged }));
    };

    try {
      const maybePromise = api.storage.local.get(SYNC_KEYS, (res) => syncFromExtension(res));
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(syncFromExtension).catch(() => {});
      }
    } catch {}

    if (api.storage.onChanged) {
      api.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;
        const next = { ...current };
        let touched = false;
        SYNC_KEYS.forEach((k) => {
          if (changes[k]) {
            next[k] = changes[k].newValue;
            touched = true;
          }
        });
        if (touched) {
          if (next.customTheme?.bgImage?.startsWith('data:')) {
            cachedWallpaper = next.customTheme.bgImage;
            wallpaperDb.set(cachedWallpaper);
          }
          current = next;
          writeLocal(next);
          applyImmediate(next);
          document.dispatchEvent(new CustomEvent('du:prefs-changed', { detail: next }));
        }
      });
    }
  }

  const mql = window.matchMedia?.('(prefers-color-scheme: dark)');
  if (mql) {
    const onSchemeChange = () => {
      if (current.theme === 'system' && !current.customTheme?.enabled) applyImmediate(current);
    };
    if (mql.addEventListener) mql.addEventListener('change', onSchemeChange);
    else if (mql.addListener) mql.addListener(onSchemeChange);
  }

  window.__DU_PREFS__ = {
    read: () => ({ ...current }),
    applyPreview(previewPrefs) {
      applyBatched(previewPrefs);
    },
    save(patch) {
      const next = { ...current, ...patch };
      if (next.lastDarkState) next.lastDarkState = stripHeavyFromState(next.lastDarkState);
      if (next.lastLightState) next.lastLightState = stripHeavyFromState(next.lastLightState);
      if (Array.isArray(next.savedThemes)) next.savedThemes = stripHeavyFromSaved(next.savedThemes);

      if ('customTheme' in patch) {
        const bg = next.customTheme?.bgImage || '';
        if (bg.startsWith('data:')) {
          cachedWallpaper = bg;
          wallpaperDb.set(bg);
        } else if (!bg) {
          cachedWallpaper = '';
          wallpaperDb.set('');
        }
      }

      current = next;
      const localQuotaHit = writeLocal(next);
      applyImmediate(next);

      let hasExtStorage = false;
      if (api?.storage?.local && api?.runtime?.id) {
        hasExtStorage = true;
        try {
          const p = api.storage.local.set(next, () => {
            if (api.runtime?.lastError && /quota/i.test(api.runtime.lastError.message || '')) {
              notifyQuotaError();
            }
          });
          if (p && typeof p.then === 'function') {
            p.catch((err) => {
              if (err && /quota/i.test(String(err.message || err))) notifyQuotaError();
            });
          }
        } catch (err) {
          if (err && /quota/i.test(String(err.message || err))) notifyQuotaError();
        }
      }
      if (localQuotaHit && !hasExtStorage) {
        notifyQuotaError();
      }
      document.dispatchEvent(new CustomEvent('du:prefs-changed', { detail: next }));
    }
  };
})();
