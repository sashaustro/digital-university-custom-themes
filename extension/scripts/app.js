(() => {
  const U = window.__DU_UNIVERSITIES__;
  const T = window.__DU_THEMES__;
  const P = window.__DU_PREFS__;

  const isEnabled = () => document.documentElement.getAttribute('data-du-enabled') !== 'false';
  const getBrand = () => U?.current || { name: 'Digital University Studio', subtitle: 'Кабінет здобувача', monogram: '' };

  const NAV_ICONS = {
    schedule: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    session: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    plan: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    elective: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15 9 22 9.5 16.5 14 18.2 21 12 17.3 5.8 21 7.5 14 2 9.5 9 9 12 2"/></svg>',
    finance: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
    doc: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    profile: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    rail: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    palette: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.2" fill="currentColor"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="10" r="1.2" fill="currentColor"/><circle cx="15" cy="14.5" r="1.4" fill="currentColor"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>'
  };

  const classifyLink = (href) => {
    const p = (href || '').toLowerCase();
    if (/schedule|session|individual-plan|elective|qualification|survey|poll/.test(p)) {
      let icon = NAV_ICONS.doc;
      if (/schedule/.test(p)) icon = NAV_ICONS.schedule;
      else if (/session/.test(p)) icon = NAV_ICONS.session;
      else if (/individual-plan/.test(p)) icon = NAV_ICONS.plan;
      else if (/elective/.test(p)) icon = NAV_ICONS.elective;
      return { group: 'Навчання', icon };
    }
    if (/fee|financial|contract|acknowledgement|bypass|doc/.test(p)) {
      return { group: 'Документи і фінанси', icon: /fee|financial/.test(p) ? NAV_ICONS.finance : NAV_ICONS.doc };
    }
    return { group: 'Профіль і безпека', icon: /password/.test(p) ? NAV_ICONS.lock : NAV_ICONS.profile };
  };

  const getShortcutLabel = () => {
    const sc = P?.read?.()?.uiPrefs?.searchShortcut || 'ctrl+k';
    if (sc === 'ctrl+shift+f') return 'Ctrl+Shift+F';
    if (sc === 'alt+k') return 'Alt+K';
    if (sc === 'off') return '';
    return 'Ctrl+K';
  };

  // 1. Grouped Sidebar, Brand Header, Rail Toggle & Sticky Topbar
  const groupSidebarLinks = (aside) => {
    const menu = aside.querySelector('.menu');
    if (!menu || menu.dataset.duGrouped === 'true') return;
    const links = [...menu.querySelectorAll('a.menu-link')];
    if (!links.length) return;

    const groups = new Map([
      ['Навчання', []],
      ['Документи і фінанси', []],
      ['Профіль і безпека', []]
    ]);

    links.forEach((a) => {
      const labelText = a.textContent.trim();
      const { group, icon } = classifyLink(a.getAttribute('href'));
      a.textContent = '';
      const ico = document.createElement('span');
      ico.className = 'du-nav-ico';
      ico.innerHTML = icon;
      const lbl = document.createElement('span');
      lbl.className = 'du-nav-label';
      lbl.textContent = labelText;
      a.title = labelText;
      a.append(ico, lbl);
      groups.get(group).push(a);
    });

    menu.textContent = '';
    for (const [title, items] of groups.entries()) {
      if (!items.length) continue;
      const sec = document.createElement('div');
      sec.className = 'du-nav-group';
      const head = document.createElement('div');
      head.className = 'du-nav-group__label';
      head.textContent = title;
      sec.appendChild(head);
      items.forEach((a) => sec.appendChild(a));
      menu.appendChild(sec);
    }
    menu.dataset.duGrouped = 'true';
  };

  const buildShell = () => {
    if (!isEnabled()) return;
    const aside = document.querySelector('.menu-aside');
    const content = document.querySelector('.site-index .site-content');
    if (!aside || !content) return;

    const brand = getBrand();
    const inner = aside.querySelector('.menu-aside__inner') || aside;
    if (!inner.querySelector('.du-brand-row')) {
      const row = document.createElement('div');
      row.className = 'du-brand-row';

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

      const railBtn = document.createElement('button');
      railBtn.type = 'button';
      railBtn.className = 'du-rail-btn';
      railBtn.title = 'Згорнути або розгорнути меню';
      railBtn.setAttribute('aria-label', 'Згорнути або розгорнути меню');
      railBtn.innerHTML = NAV_ICONS.rail;
      railBtn.addEventListener('click', () => {
        const cur = P?.read?.();
        P?.save?.({ collapsed: !cur?.collapsed });
      });

      row.append(a, railBtn);
      inner.prepend(row);
    }

    groupSidebarLinks(aside);

    if (!document.querySelector('.du-mobile-backdrop')) {
      const mobBack = document.createElement('div');
      mobBack.className = 'du-mobile-backdrop';
      mobBack.addEventListener('click', () => {
        document.documentElement.setAttribute('data-du-mobile-nav', 'closed');
      });
      document.body.appendChild(mobBack);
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
      studioBtn.innerHTML = `${NAV_ICONS.palette}<span>Студія тем</span>`;
      studioBtn.addEventListener('click', () => window.__DU_STUDIO__?.toggle?.());

      const themeBtn = document.createElement('button');
      themeBtn.type = 'button';
      themeBtn.className = 'du-top-btn';
      themeBtn.id = 'du-theme-toggle';
      themeBtn.setAttribute('aria-label', 'Перемкнути світлу або темну тему');
      themeBtn.addEventListener('click', () => {
        if (!P || !T?.computeTogglePatch) return;
        P.save(T.computeTogglePatch(P.read()));
      });

      right.append(searchBtn, studioBtn, themeBtn);
      bar.append(left, right);
      content.prepend(bar);

      // Show non-intrusive update badge in topbar when a newer GitHub release is available
      const extApi = typeof browser !== 'undefined' && browser.runtime ? browser : (typeof chrome !== 'undefined' && chrome.runtime ? chrome : null);
      if (extApi?.runtime?.sendMessage) {
        const showUpdatePill = (info) => {
          if (!info?.available || bar.querySelector('.du-update-pill')) return;
          const pill = document.createElement('a');
          pill.className = 'du-update-pill';
          pill.href = info.url || 'https://github.com/sashaustro/digital-university-custom-themes/releases/latest';
          pill.target = '_blank';
          pill.rel = 'noopener';
          pill.textContent = `Оновлення v${info.latestVersion}`;
          right.prepend(pill);
        };
        try {
          const p = extApi.runtime.sendMessage({ type: 'du:check-update', force: false }, showUpdatePill);
          if (p && typeof p.then === 'function') p.then(showUpdatePill).catch(() => {});
        } catch {}
      }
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
      searchBtn.innerHTML = `${NAV_ICONS.search}<span>Пошук</span>${lbl ? `<kbd class="du-top-btn__kbd">${lbl}</kbd>` : ''}`;
    }
    const themeBtn = document.getElementById('du-theme-toggle');
    if (themeBtn) {
      const isDark = document.documentElement.getAttribute('data-du-theme') === 'dark';
      themeBtn.innerHTML = isDark ? NAV_ICONS.sun : NAV_ICONS.moon;
      themeBtn.title = isDark ? 'Перемкнути на світлу тему' : 'Перемкнути на темну тему';
    }
  };

  // 2. Command Palette (configurable shortcut: Ctrl+K & /, Ctrl+Shift+F, Alt+K, or off; NEVER hijacks Ctrl+F)
  let cmdBackdrop = null;
  let cmdInput = null;
  let cmdList = null;
  let cmdIdx = 0;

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
    items.push({
      label: 'Згорнути / розгорнути бокове меню',
      action: () => { const cur = P?.read?.(); P?.save?.({ collapsed: !cur?.collapsed }); }
    });
    return items;
  };

  const renderCommands = (q = '') => {
    if (!cmdList) return;
    const query = q.trim().toLowerCase();
    const list = collectCommands().filter((c) => !query || c.label.toLowerCase().includes(query));
    cmdIdx = 0;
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

  const moveCmdSelection = (delta) => {
    const items = [...(cmdList?.querySelectorAll('.du-cmd__item') || [])];
    if (!items.length) return;
    cmdIdx = (cmdIdx + delta + items.length) % items.length;
    items.forEach((el, i) => el.classList.toggle('is-selected', i === cmdIdx));
    items[cmdIdx].scrollIntoView({ block: 'nearest' });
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
      else if (e.key === 'ArrowDown') { e.preventDefault(); moveCmdSelection(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveCmdSelection(-1); }
      else if (e.key === 'Enter') {
        const sel = cmdList?.querySelector('.du-cmd__item.is-selected') || cmdList?.querySelector('.du-cmd__item');
        if (sel) sel.click();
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
    if (e.key === 'Escape' && document.documentElement.getAttribute('data-du-mobile-nav') === 'open') {
      document.documentElement.setAttribute('data-du-mobile-nav', 'closed');
      return;
    }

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

  // 3. Schedule: Auto-Hide Empty Weekend + Inline Time Column Toggle
  const enhanceSchedule = () => {
    const sched = document.getElementById('schedule');
    if (!sched) return;

    sched.querySelectorAll('.schedule-wrapper').forEach((wrap) => {
      const rows = [...wrap.querySelectorAll('.grid-row')];
      if (!rows.length) return;
      const hasSat = rows.some((r) => (r.children[6]?.querySelector('.pair-card')));
      const hasSun = rows.some((r) => (r.children[7]?.querySelector('.pair-card')));
      wrap.classList.toggle('du-hide-weekend', !hasSat && !hasSun);
      wrap.classList.toggle('du-hide-sunday', hasSat && !hasSun);
    });

    sched.querySelectorAll('.grid-row > .grid-cell:first-child').forEach((cell) => {
      if (cell.classList.contains('du-time-cell-ready')) return;
      const raw = cell.textContent || '';
      let startStr = '';
      let endStr = '';
      const colonTimes = raw.match(/\b\d{1,2}[:.]\d{2}\b/g);
      if (colonTimes && colonTimes.length >= 2) {
        startStr = colonTimes[0].replace('.', ':');
        endStr = colonTimes[1].replace('.', ':');
      } else {
        const parts = raw.match(/\b\d{2}\b/g);
        if (parts && parts.length >= 4) {
          startStr = `${parts[0]}:${parts[1]}`;
          endStr = `${parts[2]}:${parts[3]}`;
        }
      }
      if (!startStr || !endStr) return;

      const orig = document.createElement('div');
      orig.className = 'du-time-orig';
      while (cell.firstChild) orig.appendChild(cell.firstChild);

      const inline = document.createElement('div');
      inline.className = 'du-time-inline';
      const s = document.createElement('span');
      s.className = 'du-time-inline__start';
      s.textContent = startStr;
      const mid = document.createElement('span');
      mid.className = 'du-time-inline__mid';
      const l1 = document.createElement('span');
      l1.className = 'du-time-inline__line';
      const clk = document.createElement('span');
      clk.className = 'du-time-inline__clock';
      clk.innerHTML = NAV_ICONS.clock;
      const l2 = document.createElement('span');
      l2.className = 'du-time-inline__line';
      mid.append(l1, clk, l2);
      const e = document.createElement('span');
      e.className = 'du-time-inline__end';
      e.textContent = endStr;
      inline.append(s, mid, e);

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
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>';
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

  // 4. Individual Plan: GPA Calculator + Filter Chips + Grade Tier Highlighting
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

    const rowMeta = rows.map((tr) => {
      const cells = [...tr.querySelectorAll('td')];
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
        const tier = score >= 90 ? 'high' : (score >= 75 ? 'good' : (score >= 60 ? 'mid' : 'fail'));
        if (gradeCell) {
          const badge = gradeCell.querySelector('strong, b, span') || gradeCell;
          badge.setAttribute('data-du-grade-tier', tier);
        }
      }
      return { tr, score, text: (tr.textContent || '').toLowerCase() };
    });

    const gpaBar = document.createElement('section');
    gpaBar.id = 'du-plan-gpa';
    gpaBar.className = 'du-gpa-bar';
    const avg = gradedCount ? (sumScores / gradedCount).toFixed(1) : '0.0';
    const weighted = gradedCredits > 0 ? (weightedSum / gradedCredits).toFixed(1) : avg;

    [
      { label: 'Зважений GPA', val: weighted, accent: true },
      { label: 'Середній бал', val: avg },
      { label: 'Оцінено предметів', val: String(gradedCount) },
      { label: 'Кредитів у плані', val: totalCredits.toFixed(1) }
    ].forEach((st) => {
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

    let activeFilter = 'all';
    const chipsWrap = document.createElement('div');
    chipsWrap.className = 'du-plan-chips';
    const filters = [
      { id: 'all', label: 'Усі' },
      { id: 'graded', label: 'З оцінкою' },
      { id: 'ungraded', label: 'Без оцінки' },
      { id: 'fail', label: 'Борги (<60)' }
    ];

    const applyFilter = () => {
      const q = search.value.trim().toLowerCase();
      rowMeta.forEach(({ tr, score, text }) => {
        const matchQ = !q || text.includes(q);
        let matchF = true;
        if (activeFilter === 'graded') matchF = score !== null;
        else if (activeFilter === 'ungraded') matchF = score === null;
        else if (activeFilter === 'fail') matchF = score !== null && score < 60;
        tr.classList.toggle('du-plan-row-hidden', !(matchQ && matchF));
      });
    };

    filters.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'du-plan-chip';
      btn.textContent = f.label;
      btn.setAttribute('aria-pressed', String(f.id === activeFilter));
      btn.addEventListener('click', () => {
        activeFilter = f.id;
        chipsWrap.querySelectorAll('.du-plan-chip').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        applyFilter();
      });
      chipsWrap.appendChild(btn);
    });

    search.addEventListener('input', applyFilter);
    tools.append(search, chipsWrap);

    root.prepend(tools);
    root.prepend(gpaBar);
  };

  // 5. Session Page GPA Summary (reacts to AJAX semester loads)
  let sessionObserver = null;
  const enhanceSessionPage = () => {
    const block = document.querySelector('.session-block');
    const container = block?.querySelector('#pointsContainer');
    if (!block || !container) return;

    const recalc = () => {
      const cards = [...container.querySelectorAll('.point-item')];
      let bar = block.querySelector('#du-session-gpa');
      if (!cards.length) {
        if (bar) bar.remove();
        return;
      }
      let sum = 0;
      let count = 0;
      cards.forEach((card) => {
        const ptEl = card.querySelector('.inner-points .point') || card.querySelector('.point');
        const val = extractGradeScore(ptEl);
        if (val !== null) {
          sum += val;
          count += 1;
          const tier = val >= 90 ? 'high' : (val >= 75 ? 'good' : (val >= 60 ? 'mid' : 'fail'));
          card.setAttribute('data-du-grade', tier);
        }
      });
      if (!count) return;

      if (!bar) {
        bar = document.createElement('section');
        bar.id = 'du-session-gpa';
        bar.className = 'du-gpa-bar';
        container.parentElement.insertBefore(bar, container);
      }
      bar.textContent = '';
      [
        { label: 'Середній бал семестру', val: (sum / count).toFixed(1), accent: true },
        { label: 'Предметів з оцінкою', val: `${count} / ${cards.length}` }
      ].forEach((st) => {
        const card = document.createElement('div');
        card.className = 'du-gpa-stat';
        const l = document.createElement('span');
        l.className = 'du-gpa-stat__label';
        l.textContent = st.label;
        const v = document.createElement('span');
        v.className = 'du-gpa-stat__val' + (st.accent ? ' du-gpa-stat__val--accent' : '');
        v.textContent = st.val;
        card.append(l, v);
        bar.appendChild(card);
      });
    };

    recalc();
    if (!sessionObserver) {
      sessionObserver = new MutationObserver(recalc);
      sessionObserver.observe(container, { childList: true });
    }
  };

  // 6. Electives: Collapse long instruction/algorithm blocks + Tame host #loading-indicator
  const enhanceElectives = () => {
    if (!/elective/i.test(window.location.pathname)) return;
    document.querySelectorAll('.site-content .alert-info, .site-content .er-algo, .site-content .elective-info').forEach((box) => {
      if (box.closest('.du-collapsible-note') || (box.textContent || '').trim().length < 220) return;
      const details = document.createElement('details');
      details.className = 'du-collapsible-note';
      const sum = document.createElement('summary');
      sum.textContent = 'Інструкція та алгоритм вибору (розгорнути)';
      const body = document.createElement('div');
      body.className = 'du-collapsible-note__body';
      box.parentNode.insertBefore(details, box);
      body.appendChild(box);
      details.append(sum, body);
    });
  };

  let loaderTamed = false;
  const tameLoader = () => {
    if (loaderTamed) return;
    loaderTamed = true;
    const allow = () => {
      const el = document.getElementById('loading-indicator');
      if (el) el.setAttribute('data-du-allow', 'true');
    };
    document.addEventListener('submit', allow, true);
    document.addEventListener('click', (e) => {
      if (e.target?.closest?.('button, .semester-button, [data-pjax]')) allow();
    }, true);
  };

  const deduplicateHeading = () => {
    const topTitle = document.getElementById('du-topbar-title')?.textContent?.trim().toLowerCase();
    if (!topTitle) return;
    const content = document.querySelector('.site-index .site-content');
    if (!content) return;
    content.querySelectorAll('h1, h2').forEach((h) => {
      if (h.id === 'du-topbar-title') return;
      if (h.textContent.trim().toLowerCase() === topTitle) {
        h.style.display = 'none';
      }
    });
  };

  const enhancePages = () => {
    if (!isEnabled()) return;
    tameLoader();
    buildShell();
    deduplicateHeading();
    enhanceSchedule();
    enhanceIndividualPlan();
    enhanceSessionPage();
    enhanceElectives();

    // Auto-switch schedule to List view on narrow mobile screens
    if (window.innerWidth < 820) {
      const listBtn = document.querySelector('#schedule .table-list-btn:not(.active):last-of-type');
      if (listBtn && /список/i.test(listBtn.textContent || '')) listBtn.click();
    }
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
