(() => {
  const U = window.__DU_UNIVERSITIES__;
  const T = window.__DU_THEMES__;
  const P = window.__DU_PREFS__;

  const isEnabled = () => document.documentElement.getAttribute('data-du-enabled') !== 'false';
  const getBrand = () => U?.current || { name: 'Digital University Studio', subtitle: 'Кабінет здобувача', monogram: '' };

  const getShortcutLabel = () => {
    const sc = P?.read?.()?.uiPrefs?.searchShortcut || 'ctrl+k';
    if (sc === 'ctrl+shift+f') return 'Ctrl+Shift+F';
    if (sc === 'alt+k') return 'Alt+K';
    if (sc === 'off') return '';
    return 'Ctrl+K';
  };

  // 1. Sidebar Brand & Topbar
  const buildShell = () => {
    if (!isEnabled()) return;
    const aside = document.querySelector('.menu-aside');
    const content = document.querySelector('.site-index .site-content');
    if (!aside || !content) return;

    const brand = getBrand();
    if (!aside.querySelector('.du-brand')) {
      const a = document.createElement('a');
      a.className = 'du-brand';
      a.href = '/';
      const crest = document.createElement('span');
      crest.innerHTML = brand.monogram || '';
      const textWrap = document.createElement('span');
      textWrap.className = 'du-brand__text';
      const uniEl = document.createElement('span');
      uniEl.className = 'du-brand__uni';
      uniEl.textContent = brand.name;
      const subEl = document.createElement('span');
      subEl.className = 'du-brand__sub';
      subEl.textContent = brand.subtitle;
      textWrap.append(uniEl, subEl);
      a.append(crest, textWrap);
      aside.prepend(a);
    }

    if (!content.querySelector('.du-topbar')) {
      const bar = document.createElement('header');
      bar.className = 'du-topbar';

      const left = document.createElement('div');
      left.className = 'du-topbar__left';

      const mobBtn = document.createElement('button');
      mobBtn.type = 'button';
      mobBtn.className = 'du-top-btn du-mobile-menu-btn';
      mobBtn.textContent = 'Меню';
      mobBtn.setAttribute('aria-label', 'Відкрити меню');
      mobBtn.addEventListener('click', () => {
        const open = document.documentElement.getAttribute('data-du-mobile-nav') === 'open';
        document.documentElement.setAttribute('data-du-mobile-nav', open ? 'closed' : 'open');
      });

      const title = document.createElement('h1');
      title.className = 'du-page-title';
      title.id = 'du-topbar-title';
      left.append(mobBtn, title);

      const right = document.createElement('div');
      right.className = 'du-topbar__right';

      const searchBtn = document.createElement('button');
      searchBtn.type = 'button';
      searchBtn.className = 'du-top-btn';
      searchBtn.id = 'du-search-trigger';
      searchBtn.addEventListener('click', () => openCommandPalette());

      const studioBtn = document.createElement('button');
      studioBtn.type = 'button';
      studioBtn.className = 'du-top-btn du-top-btn--accent';
      studioBtn.textContent = 'Студія тем';
      studioBtn.addEventListener('click', () => window.__DU_STUDIO__?.toggle?.());

      const themeBtn = document.createElement('button');
      themeBtn.type = 'button';
      themeBtn.className = 'du-top-btn';
      themeBtn.id = 'du-theme-toggle';
      themeBtn.textContent = 'Тема';
      themeBtn.setAttribute('aria-label', 'Перемкнути світлу або темну тему');
      themeBtn.addEventListener('click', () => {
        if (!P || !T?.computeTogglePatch) return;
        P.save(T.computeTogglePatch(P.read()));
      });

      right.append(searchBtn, studioBtn, themeBtn);
      bar.append(left, right);
      content.prepend(bar);
    }

    syncTopbar();
  };

  const syncTopbar = () => {
    const titleEl = document.getElementById('du-topbar-title');
    if (titleEl) {
      const activeLink = document.querySelector('.menu-aside .menu-link.active');
      const heading = (activeLink?.textContent || document.title || getBrand().name).trim();
      titleEl.textContent = heading;
    }
    const searchBtn = document.getElementById('du-search-trigger');
    if (searchBtn) {
      const lbl = getShortcutLabel();
      searchBtn.textContent = '';
      const span = document.createElement('span');
      span.textContent = 'Пошук';
      searchBtn.appendChild(span);
      if (lbl) {
        const kbd = document.createElement('kbd');
        kbd.className = 'du-top-btn__kbd';
        kbd.textContent = lbl;
        searchBtn.appendChild(kbd);
      }
    }
  };

  // 2. Command Palette (configurable shortcut: Ctrl+K & /, Ctrl+Shift+F, Alt+K, or off; NEVER hijacks Ctrl+F)
  let cmdBackdrop = null;
  let cmdInput = null;
  let cmdList = null;

  const collectCommands = () => {
    const items = [];
    document.querySelectorAll('.menu-aside .menu-link[href]').forEach((a) => {
      const label = a.textContent.trim();
      if (label) items.push({ label, action: () => { window.location.href = a.href; } });
    });
    items.push({ label: 'Відкрити Студію тем і кольорів', action: () => window.__DU_STUDIO__?.open?.() });
    items.push({
      label: 'Перемкнути світлу / темну тему',
      action: () => { if (P && T?.computeTogglePatch) P.save(T.computeTogglePatch(P.read())); }
    });
    return items;
  };

  const renderCommands = (q = '') => {
    if (!cmdList) return;
    const query = q.trim().toLowerCase();
    const list = collectCommands().filter((c) => !query || c.label.toLowerCase().includes(query));
    cmdList.textContent = '';
    list.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'du-cmd__item' + (idx === 0 ? ' is-selected' : '');
      btn.textContent = item.label;
      btn.addEventListener('click', () => { closeCommandPalette(); item.action(); });
      cmdList.appendChild(btn);
    });
  };

  const ensureCommandPalette = () => {
    if (cmdBackdrop) return;
    cmdBackdrop = document.createElement('div');
    cmdBackdrop.className = 'du-cmd-backdrop';
    cmdBackdrop.hidden = true;
    cmdBackdrop.inert = true;

    const modal = document.createElement('div');
    modal.className = 'du-cmd';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', 'Швидкий пошук');

    cmdInput = document.createElement('input');
    cmdInput.type = 'search';
    cmdInput.className = 'du-cmd__input';
    cmdInput.placeholder = 'Перейти до розділу або дії...';
    cmdInput.addEventListener('input', () => renderCommands(cmdInput.value));
    cmdInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeCommandPalette();
      if (e.key === 'Enter') {
        const first = cmdList?.querySelector('.du-cmd__item');
        if (first) first.click();
      }
    });

    cmdList = document.createElement('div');
    cmdList.className = 'du-cmd__list';
    modal.append(cmdInput, cmdList);
    cmdBackdrop.appendChild(modal);
    cmdBackdrop.addEventListener('click', (e) => { if (e.target === cmdBackdrop) closeCommandPalette(); });
    document.body.appendChild(cmdBackdrop);
  };

  const openCommandPalette = () => {
    if (!isEnabled()) return;
    ensureCommandPalette();
    cmdBackdrop.hidden = false;
    cmdBackdrop.inert = false;
    cmdInput.value = '';
    renderCommands('');
    cmdInput.focus();
  };

  const closeCommandPalette = () => {
    if (!cmdBackdrop) return;
    cmdBackdrop.hidden = true;
    cmdBackdrop.inert = true;
  };

  document.addEventListener('keydown', (e) => {
    if (!isEnabled()) return;
    const sc = P?.read?.()?.uiPrefs?.searchShortcut || 'ctrl+k';
    if (sc === 'off') return;

    const tag = (document.activeElement?.tagName || '').toLowerCase();
    const inEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable;

    const matchCtrlK = sc === 'ctrl+k' && ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k');
    const matchSlash = sc === 'ctrl+k' && !inEditable && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === '/';
    const matchCtrlShiftF = sc === 'ctrl+shift+f' && (e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f';
    const matchAltK = sc === 'alt+k' && e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'k';

    if (matchCtrlK || matchSlash || matchCtrlShiftF || matchAltK) {
      e.preventDefault();
      if (cmdBackdrop && !cmdBackdrop.hidden) closeCommandPalette();
      else openCommandPalette();
    }
  });

  // 3. Schedule Inline Time Column Toggle
  const enhanceSchedule = () => {
    const sched = document.getElementById('schedule');
    if (!sched) return;

    sched.querySelectorAll('.grid-row > .grid-cell:first-child').forEach((cell) => {
      if (cell.classList.contains('du-time-cell-ready')) return;
      const times = (cell.textContent || '').match(/\b\d{1,2}[:.]\d{2}\b/g);
      if (!times || times.length < 2) return;
      const orig = document.createElement('div');
      orig.className = 'du-time-orig';
      while (cell.firstChild) orig.appendChild(cell.firstChild);

      const inline = document.createElement('div');
      inline.className = 'du-time-inline';
      const s = document.createElement('span');
      s.className = 'du-time-inline__start';
      s.textContent = times[0].replace('.', ':');
      const line = document.createElement('span');
      line.className = 'du-time-inline__line';
      const e = document.createElement('span');
      e.className = 'du-time-inline__end';
      e.textContent = times[1].replace('.', ':');
      inline.append(s, line, e);

      cell.append(orig, inline);
      cell.classList.add('du-time-cell-ready');
    });

    const toolbar = sched.querySelector('.table-list');
    if (toolbar && !toolbar.querySelector('#du-time-mode-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'du-time-mode-btn';
      btn.className = 'du-time-mode-btn';
      btn.title = 'Перемкнути формат часу (08:30 в рядок або стовпчик)';
      btn.setAttribute('aria-label', 'Формат часу в розкладі');
      btn.textContent = '08:30';
      const syncBtn = () => {
        const isInline = (P?.read?.()?.uiPrefs?.timeFormat || 'inline') === 'inline';
        btn.setAttribute('aria-pressed', String(isInline));
      };
      syncBtn();
      btn.addEventListener('click', () => {
        const cur = P?.read?.();
        const nextFmt = (cur?.uiPrefs?.timeFormat || 'inline') === 'inline' ? 'stacked' : 'inline';
        P?.save?.({ uiPrefs: { ...(cur?.uiPrefs || {}), timeFormat: nextFmt } });
        syncBtn();
      });
      toolbar.prepend(btn);
    }
  };

  // 4. Individual Plan GPA Calculator & Filter (exact gradedCredits denominator)
  const extractGradeScore = (cell) => {
    const raw = (cell?.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw) return null;
    const m = raw.match(/(?:^|[^\d.])(100|[1-9]\d?)(?:\s*(?:\/100|\(|[A-FXE]\b|балів|бал|$))/i);
    if (!m) return null;
    const val = Number(m[1]);
    return val >= 1 && val <= 100 ? val : null;
  };

  const enhanceIndividualPlan = () => {
    const root = document.querySelector('.inp-student');
    if (!root || root.querySelector('#du-plan-gpa')) return;

    const rows = [...root.querySelectorAll('table tbody tr')].filter((tr) => !tr.classList.contains('inp-block-row') && !tr.classList.contains('inp-total-row'));
    if (!rows.length) return;

    let sumScores = 0;
    let gradedCount = 0;
    let weightedSum = 0;
    let gradedCredits = 0;
    let totalCredits = 0;

    rows.forEach((tr) => {
      const cells = [...tr.querySelectorAll('td')];
      if (cells.length < 3) return;
      const creditCell = cells.find((td) => /^\s*\d+(?:[.,]\d+)?\s*$/.test(td.textContent || '') && Number(td.textContent.replace(',', '.')) <= 30);
      const credits = creditCell ? Number(creditCell.textContent.replace(',', '.')) : 0;
      if (credits > 0) totalCredits += credits;

      const gradeCell = cells[cells.length - 1];
      const score = extractGradeScore(gradeCell);
      if (score !== null) {
        sumScores += score;
        gradedCount += 1;
        if (credits > 0) {
          weightedSum += score * credits;
          gradedCredits += credits;
        }
      }
    });

    const gpaBar = document.createElement('section');
    gpaBar.id = 'du-plan-gpa';
    gpaBar.className = 'du-gpa-bar';
    const avg = gradedCount ? (sumScores / gradedCount).toFixed(1) : '0.0';
    const weighted = gradedCredits > 0 ? (weightedSum / gradedCredits).toFixed(1) : avg;

    const stats = [
      { label: 'Зважений GPA', val: weighted, accent: true },
      { label: 'Середній бал', val: avg },
      { label: 'Оцінено предметів', val: String(gradedCount) },
      { label: 'Кредитів у плані', val: totalCredits.toFixed(1) }
    ];
    stats.forEach((st) => {
      const card = document.createElement('div');
      card.className = 'du-gpa-stat';
      const l = document.createElement('span');
      l.className = 'du-gpa-stat__label';
      l.textContent = st.label;
      const v = document.createElement('span');
      v.className = 'du-gpa-stat__val' + (st.accent ? ' du-gpa-stat__val--accent' : '');
      v.textContent = st.val;
      card.append(l, v);
      gpaBar.appendChild(card);
    });

    const tools = document.createElement('div');
    tools.id = 'du-plan-tools';
    tools.className = 'du-plan-tools';
    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'du-plan-search';
    search.placeholder = 'Пошук дисципліни в індивідуальному плані...';
    search.setAttribute('aria-label', 'Пошук дисципліни');
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      rows.forEach((tr) => {
        const match = !q || (tr.textContent || '').toLowerCase().includes(q);
        tr.classList.toggle('du-plan-row-hidden', !match);
      });
    });
    tools.appendChild(search);

    root.prepend(tools);
    root.prepend(gpaBar);
  };

  const enhancePages = () => {
    if (!isEnabled()) return;
    buildShell();
    enhanceSchedule();
    enhanceIndividualPlan();
  };

  window.__DU_APP__ = {
    refresh() {
      syncTopbar();
      enhancePages();
    },
    openSearch: openCommandPalette
  };

  document.addEventListener('du:prefs-changed', () => syncTopbar());
  document.addEventListener('du:soft-navigated', () => window.__DU_APP__.refresh());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhancePages, { once: true });
  } else {
    enhancePages();
  }
})();
