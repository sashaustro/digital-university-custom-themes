/* ==========================================================================
   Digital University Studio - Speculation Rules & Safe Soft Navigation
   ========================================================================== */
(() => {
  'use strict';

  // Only plain content routes without page-specific JS are soft-swapped on
  // browsers without Speculation Rules. Scripted routes (schedule, fee,
  // electives, individual-plan, session, personal-info, financial-documents,
  // ack, contract, translit, settings) always perform full or native prerender.
  const SOFT_SWAP_PATHS = new Set([
    '/student/session-schedule',
    '/student/qualification-work',
    '/student/poll',
    '/student/bypass-sheet'
  ]);

  const prefetchedHtml = new Map();
  let progressEl = null;

  const normalizePath = (url) => {
    try {
      const u = new URL(url, window.location.origin);
      return u.pathname.replace(/\/+$/, '') || '/';
    } catch {
      return '/';
    }
  };

  const ensureProgress = () => {
    if (progressEl) return progressEl;
    progressEl = document.createElement('div');
    progressEl.className = 'du-progress';
    const bar = document.createElement('div');
    bar.className = 'du-progress__bar';
    progressEl.appendChild(bar);
    document.body.appendChild(progressEl);
    return progressEl;
  };

  // Chromium Speculation Rules: prerenders internal cabinet links seamlessly
  const installSpeculationRules = () => {
    if (typeof HTMLScriptElement === 'undefined' || !HTMLScriptElement.supports?.('speculationrules')) return false;
    if (document.getElementById('du-speculation-rules')) return true;

    const urls = [];
    document.querySelectorAll('.menu-aside .menu-link[href]').forEach((a) => {
      try {
        const u = new URL(a.href, window.location.origin);
        if (u.origin === window.location.origin && !/logout|exit/i.test(u.pathname)) {
          urls.push(u.pathname);
        }
      } catch {}
    });
    if (!urls.length) return false;

    const spec = document.createElement('script');
    spec.id = 'du-speculation-rules';
    spec.type = 'speculationrules';
    spec.textContent = JSON.stringify({
      prerender: [{ urls: [...new Set(urls)], eagerness: 'moderate' }]
    });
    (document.head || document.documentElement).appendChild(spec);
    return true;
  };

  const hasCustomPageScripts = (doc) => {
    const scripts = [...doc.querySelectorAll('script')];
    return scripts.some((s) => {
      const src = s.getAttribute('src') || '';
      if (src) {
        return !/(jquery|bootstrap|yii|fontawesome|popper|main\.js|menu\.js)/i.test(src);
      }
      const code = (s.textContent || '').trim();
      return code.length > 0;
    });
  };

  const stageStylesheets = async (nextDoc) => {
    const existingHrefs = new Set(
      [...document.querySelectorAll('head link[rel="stylesheet"][href]')].map((l) => l.href)
    );
    const pendingLoads = [];

    nextDoc.querySelectorAll('head link[rel="stylesheet"][href]').forEach((linkEl) => {
      let absHref = '';
      try { absHref = new URL(linkEl.getAttribute('href'), window.location.origin).href; } catch { return; }
      if (!absHref || existingHrefs.has(absHref)) return;

      const clone = document.createElement('link');
      clone.rel = 'stylesheet';
      clone.href = absHref;
      pendingLoads.push(new Promise((resolve) => {
        clone.addEventListener('load', resolve, { once: true });
        clone.addEventListener('error', resolve, { once: true });
        setTimeout(resolve, 1500);
      }));
      document.head.appendChild(clone);
      existingHrefs.add(absHref);
    });

    if (pendingLoads.length) await Promise.all(pendingLoads);
  };

  const syncCsrfMeta = (nextDoc) => {
    const nextToken = nextDoc.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    const curToken = document.querySelector('meta[name="csrf-token"]');
    if (nextToken && curToken) curToken.setAttribute('content', nextToken);
  };

  const isEligibleSoftLink = (a) => {
    if (!a || a.target || a.hasAttribute('download')) return false;
    try {
      const url = new URL(a.href, window.location.origin);
      if (url.origin !== window.location.origin) return false;
      if (url.href === window.location.href) return false;
      if (/logout|exit|signout/i.test(url.pathname)) return false;
      return SOFT_SWAP_PATHS.has(normalizePath(url.href)) && SOFT_SWAP_PATHS.has(normalizePath(window.location.href));
    } catch {
      return false;
    }
  };

  const prefetchUrl = (url) => {
    if (prefetchedHtml.has(url)) return prefetchedHtml.get(url);
    const p = fetch(url, { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.text() : null))
      .catch(() => null);
    prefetchedHtml.set(url, p);
    return p;
  };

  const hasSpeculation = installSpeculationRules();
  if (!hasSpeculation) {
    document.addEventListener('pointerenter', (e) => {
      const a = e.target?.closest?.('a.menu-link[href]');
      if (a && isEligibleSoftLink(a)) prefetchUrl(a.href);
    }, true);

    document.addEventListener('click', async (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (document.documentElement.getAttribute('data-du-enabled') === 'false') return;

      const a = e.target?.closest?.('a.menu-link[href]');
      if (!a || !isEligibleSoftLink(a)) return;

      const currentContent = document.querySelector('.site-index .site-content');
      if (!currentContent) return;

      e.preventDefault();
      const prog = ensureProgress();
      prog.setAttribute('data-state', 'loading');

      const html = await prefetchUrl(a.href);
      if (!html) {
        window.location.href = a.href;
        return;
      }

      const nextDoc = new DOMParser().parseFromString(html, 'text/html');
      const nextContent = nextDoc.querySelector('.site-index .site-content');
      if (!nextContent || hasCustomPageScripts(nextDoc)) {
        window.location.href = a.href;
        return;
      }

      await stageStylesheets(nextDoc);
      syncCsrfMeta(nextDoc);

      const topbar = currentContent.querySelector('.du-topbar');
      currentContent.innerHTML = nextContent.innerHTML;
      if (topbar) currentContent.prepend(topbar);

      document.title = nextDoc.title || document.title;
      history.pushState({ duSoft: true }, '', a.href);
      window.scrollTo({ top: 0, behavior: 'instant' });

      prog.setAttribute('data-state', 'done');
      setTimeout(() => prog.removeAttribute('data-state'), 220);

      document.dispatchEvent(new CustomEvent('du:soft-navigated', { detail: { url: a.href } }));
    });

    window.addEventListener('popstate', () => {
      window.location.reload();
    });
  }
})();
