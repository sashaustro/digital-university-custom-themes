(() => {
  const SAFE_PATHS = new Set([
    '/student/profile',
    '/student/fee',
    '/student/financial-documents',
    '/student/contract',
    '/student/acknowledgement',
    '/student/transliteration',
    '/student/session-schedule'
  ]);

  const prefetched = new Map();
  let progressEl = null;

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

  const isEligibleLink = (a) => {
    if (!a || a.target || a.hasAttribute('download')) return false;
    try {
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return false;
      if (/logout|exit|signout/i.test(url.pathname)) return false;
      return SAFE_PATHS.has(url.pathname);
    } catch {
      return false;
    }
  };

  const prefetchUrl = (url) => {
    if (prefetched.has(url)) return prefetched.get(url);
    const p = fetch(url, { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.text() : null))
      .catch(() => null);
    prefetched.set(url, p);
    return p;
  };

  document.addEventListener('pointerenter', (e) => {
    const a = e.target?.closest?.('a.menu-link[href]');
    if (a && isEligibleLink(a)) prefetchUrl(a.href);
  }, true);

  document.addEventListener('click', async (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target?.closest?.('a.menu-link[href]');
    if (!a || !isEligibleLink(a)) return;
    if (document.documentElement.getAttribute('data-du-enabled') === 'false') return;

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

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const nextContent = doc.querySelector('.site-index .site-content');
    if (!nextContent) {
      window.location.href = a.href;
      return;
    }

    const topbar = currentContent.querySelector('.du-topbar');
    currentContent.innerHTML = nextContent.innerHTML;
    if (topbar) currentContent.prepend(topbar);
    document.title = doc.title || document.title;
    history.pushState({}, '', a.href);

    document.querySelectorAll('.menu-aside .menu-link').forEach((link) => {
      link.classList.toggle('active', link.href === a.href);
    });

    prog.setAttribute('data-state', 'done');
    setTimeout(() => prog.removeAttribute('data-state'), 220);
    document.dispatchEvent(new CustomEvent('du:soft-navigated', { detail: { url: a.href } }));
  });

  window.addEventListener('popstate', () => {
    window.location.reload();
  });
})();
