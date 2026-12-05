/* ==========================================================================
   Digital University Studio - Standard Cross-Browser WebExtensions API Layer
   Provides a unified Promise-based browser.* interface across Chromium MV3,
   Firefox, Safari, and degrades gracefully inside standalone Userscripts.
   ========================================================================== */
(() => {
  'use strict';

  const g = typeof globalThis !== 'undefined' ? globalThis : window;
  if (g.__DU_WEBEXT__) return;

  const nativeBrowser = typeof browser !== 'undefined' && browser?.runtime ? browser : null;
  const nativeChrome = typeof chrome !== 'undefined' && chrome?.runtime ? chrome : null;
  const raw = nativeBrowser || nativeChrome || null;

  const isExtension = () => Boolean(raw?.runtime?.id);

  // Convert Chromium callback-based or WebExtension Promise methods into standard Promises
  const callAsync = (ctx, fn, ...args) => new Promise((resolve, reject) => {
    if (typeof fn !== 'function') {
      resolve(undefined);
      return;
    }

    let settled = false;
    const settleOk = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const settleErr = (err) => {
      if (settled) return;
      settled = true;
      reject(err instanceof Error ? err : new Error(String(err || 'WebExtension API error')));
    };

    try {
      const cb = (res) => {
        const lastErr = raw?.runtime?.lastError;
        if (lastErr) settleErr(new Error(lastErr.message || String(lastErr)));
        else settleOk(res);
      };
      const maybePromise = fn.call(ctx, ...args, cb);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(settleOk, settleErr);
      }
    } catch (err) {
      settleErr(err);
    }
  });

  const webext = {
    raw,
    isExtension,

    getManifestVersion(fallback = '1.0.0') {
      try {
        return raw?.runtime?.getManifest?.()?.version || g.__DU_VERSION__ || fallback;
      } catch {
        return g.__DU_VERSION__ || fallback;
      }
    },

    getURL(relPath) {
      if (!raw?.runtime?.getURL) return '';
      try {
        return raw.runtime.getURL(relPath);
      } catch {
        return '';
      }
    },

    storage: {
      isAvailable() {
        return Boolean(isExtension() && raw?.storage?.local);
      },

      async get(keys) {
        if (!this.isAvailable()) return {};
        try {
          const res = await callAsync(raw.storage.local, raw.storage.local.get, keys);
          return res && typeof res === 'object' ? res : {};
        } catch {
          return {};
        }
      },

      async set(items) {
        if (!this.isAvailable()) return;
        await callAsync(raw.storage.local, raw.storage.local.set, items);
      },

      onChanged(handler) {
        if (!raw?.storage?.onChanged?.addListener || typeof handler !== 'function') return () => {};
        raw.storage.onChanged.addListener(handler);
        return () => {
          try { raw.storage.onChanged.removeListener(handler); } catch {}
        };
      }
    },

    runtime: {
      async sendMessage(message) {
        if (!isExtension() || !raw?.runtime?.sendMessage) return undefined;
        try {
          return await callAsync(raw.runtime, raw.runtime.sendMessage, message);
        } catch {
          return undefined;
        }
      },

      onMessage(handler) {
        if (!raw?.runtime?.onMessage?.addListener || typeof handler !== 'function') return () => {};
        const wrapped = (msg, sender, sendResponse) => {
          let result;
          try {
            result = handler(msg, sender);
          } catch {
            return undefined;
          }
          if (result === undefined) return undefined;
          if (result && typeof result.then === 'function') {
            result.then(
              (val) => { try { sendResponse(val); } catch {} },
              () => { try { sendResponse(undefined); } catch {} }
            );
            return true;
          }
          try { sendResponse(result); } catch {}
          return true;
        };
        raw.runtime.onMessage.addListener(wrapped);
        return () => {
          try { raw.runtime.onMessage.removeListener(wrapped); } catch {}
        };
      },

      onInstalled(handler) {
        if (raw?.runtime?.onInstalled?.addListener && typeof handler === 'function') {
          raw.runtime.onInstalled.addListener(handler);
        }
      },

      onStartup(handler) {
        if (raw?.runtime?.onStartup?.addListener && typeof handler === 'function') {
          raw.runtime.onStartup.addListener(handler);
        }
      }
    },

    tabs: {
      async query(queryInfo) {
        if (!raw?.tabs?.query) return [];
        try {
          const tabs = await callAsync(raw.tabs, raw.tabs.query, queryInfo);
          return Array.isArray(tabs) ? tabs : [];
        } catch {
          return [];
        }
      },

      async create(createProperties) {
        if (!raw?.tabs?.create) return null;
        try {
          return await callAsync(raw.tabs, raw.tabs.create, createProperties);
        } catch {
          return null;
        }
      },

      async sendMessage(tabId, message) {
        if (!raw?.tabs?.sendMessage) {
          throw new Error('tabs.sendMessage unavailable');
        }
        return await callAsync(raw.tabs, raw.tabs.sendMessage, tabId, message);
      }
    },

    action: {
      setBadge(text, backgroundColor = '') {
        const target = raw?.action || raw?.browserAction;
        if (!target?.setBadgeText) return;
        try {
          const p = target.setBadgeText({ text: String(text || '') });
          if (p && typeof p.catch === 'function') p.catch(() => {});
          if (text && backgroundColor && target.setBadgeBackgroundColor) {
            const p2 = target.setBadgeBackgroundColor({ color: backgroundColor });
            if (p2 && typeof p2.catch === 'function') p2.catch(() => {});
          }
        } catch {}
      }
    }
  };

  g.__DU_WEBEXT__ = webext;
})();
