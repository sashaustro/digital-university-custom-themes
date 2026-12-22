/* ==========================================================================
   Digital University Studio - Cabinet Enhancer & Student Feature Engine
   ========================================================================== */
(() => {
  'use strict';

  const W = window.__DU_WEBEXT__;
  const U = window.__DU_UNIVERSITIES__;
  const T = window.__DU_THEMES__;
  const P = window.__DU_PREFS__;
  const REPO_SLUG = 'sashaustro/digital-university-custom-themes';
  const RELEASES_URL = `https://github.com/${REPO_SLUG}/releases/latest`;
  const DISMISS_KEY = 'du_dismissed_update_v';
  const PHOTO_DELAY_MS = 120;

  const isEnabled = () => P?.read?.()?.enabled !== false;

  const NAV_GROUPS = [
    {
      id: 'study',
      label: 'Навчання',
      paths: [
        '/student/schedule',
        '/student/session',
        '/student/session-schedule',
        '/student/individual-plan',
        '/student/elective-choice',
        '/student/qualification-work',
        '/student/poll'
      ]
    },
    {
      id: 'docs',
      label: 'Документи і фінанси',
      paths: [
        '/student/fee',
        '/student/financial-documents',
        '/student/contract',
        '/student/acknowledgement',
        '/student/bypass-sheet'
      ]
    },
    {
      id: 'profile',
      label: 'Профіль і безпека',
      paths: [
        '/student/student/personal-info',
        '/student/name-transliteration',
        '/student/settings',
        '/site/change-password'
      ]
    }
  ];

  const ROUTE_META = {
    '/student/session': { title: 'Сесія та оцінки', group: 'Навчання', sub: 'Оцінки, викладачі та середній бал семестру' },
    '/student/schedule': { title: 'Розклад занять', group: 'Навчання', sub: 'Тижневий та щоденний розклад пар' },
    '/student/session-schedule': { title: 'Розклад сесії', group: 'Навчання', sub: 'Дати заліків, екзаменів та консультацій' },
    '/student/qualification-work': { title: 'Кваліфікаційна робота', group: 'Навчання', sub: 'Тема, керівник та етапи виконання' },
    '/student/elective-choice': { title: 'Вибіркові дисципліни', group: 'Навчання', sub: 'Пріоритети та результати розподілу' },
    '/student/individual-plan': { title: 'Індивідуальний план', group: 'Навчання', sub: 'Дисципліни, кредити ECTS та статистика' },
    '/student/poll': { title: 'Опитування', group: 'Навчання', sub: 'Зворотний звʼязок щодо освітнього процесу' },
    '/student/bypass-sheet': { title: 'Обхідний лист', group: 'Документи і фінанси', sub: 'Поточний статус підрозділів університету' },
    '/student/financial-documents': { title: 'Фінансові документи', group: 'Документи і фінанси', sub: 'Квитанції та документи про оплату' },
    '/student/fee': { title: 'Оплата за навчання', group: 'Документи і фінанси', sub: 'Стан рахунку, історія нарахувань та реквізити' },
    '/student/contract': { title: 'Мій договір', group: 'Документи і фінанси', sub: 'Умови контракту та додаткові угоди' },
    '/student/acknowledgement': { title: 'Ознайомлення', group: 'Документи і фінанси', sub: 'Накази та обовʼязкові документи' },
    '/student/student/personal-info': { title: 'Особиста інформація', group: 'Профіль і безпека', sub: 'Персональні дані здобувача' },
    '/student/name-transliteration': { title: 'Транслітерація імені', group: 'Профіль і безпека', sub: 'Перевірка латинського написання для диплома' },
    '/student/settings': { title: 'Фотографія здобувача', group: 'Профіль і безпека', sub: 'Оновлення фотографії профілю' },
    '/site/change-password': { title: 'Зміна паролю', group: 'Профіль і безпека', sub: 'Оновлення пароля для входу в кабінет' }
  };

  const ROUTE_ALIASES = {
    '/student/profile': '/student/student/personal-info',
    '/student/transliteration': '/student/name-transliteration'
  };

  const cleanPath = (href) => {
    try {
      const u = new URL(href || window.location.href, window.location.origin);
      const p = u.pathname.replace(/\/+$/, '') || '/';
      return ROUTE_ALIASES[p] || p;
    } catch {
      return '/';
    }
  };

  const uiIcon = (name) => U?.ui?.[name] || '';
  const routeIcon = (href) => U?.forRoute?.(href) || uiIcon('fallback');

  const getShortcutLabel = () => {
    const mode = P?.read?.()?.uiPrefs?.searchShortcut || 'ctrl+k';
    if (mode === 'off') return '';
    if (mode === 'ctrl+shift+f') return 'Ctrl+Shift+F';
    if (mode === 'alt+k') return 'Alt+K';
    return 'Ctrl+K';
  };

  const setDrawerOpen = (open) => {
    if (open) {
      document.documentElement.setAttribute('data-du-drawer-open', 'true');
    } else {
      document.documentElement.removeAttribute('data-du-drawer-open');
    }
  };

  // =========================================================================
  // 1. Sidebar Shell, Grouped Navigation, Rail Collapse & Avatar Shimmer
  // =========================================================================

  const syncActiveSidebarLink = () => {
    const cur = cleanPath(window.location.href);
    document.querySelectorAll('.menu-aside .menu-link[href]').forEach((link) => {
      link.classList.toggle('active', cleanPath(link.href) === cur);
    });
  };

  const watchedAvatars = new WeakSet();
  const markProfilePhotoLoading = () => {
    const photos = document.querySelectorAll('.menu-aside .user-card .student-image');
    for (const photo of photos) {
      if (!photo.parentElement?.classList.contains('du-avatar')) {
        const wrapper = document.createElement('span');
        wrapper.className = 'du-avatar';
        photo.insertAdjacentElement('beforebegin', wrapper);
        wrapper.appendChild(photo);
      }
      if (photo.complete || watchedAvatars.has(photo)) continue;
      watchedAvatars.add(photo);

      const holder = photo.parentElement;
      const clearState = () => {
        photo.removeAttribute('data-du-loading');
        holder?.removeAttribute('data-du-loading');
      };
      const revealTimer = window.setTimeout(() => {
        if (photo.complete) return;
        photo.setAttribute('data-du-loading', 'true');
        holder?.setAttribute('data-du-loading', 'true');
      }, PHOTO_DELAY_MS);
      const onFinish = () => {
        window.clearTimeout(revealTimer);
        clearState();
      };
      photo.addEventListener('load', onFinish, { once: true });
      photo.addEventListener('error', onFinish, { once: true });
    }
  };

  const eduState = { singleOnly: false };

  const applyEducationGuard = () => {
    const btn = document.getElementById('educationSelectButton');
    if (!btn) return;

    const nativeLabel = btn.querySelector('.group-name, .du-edu-label');
    const rawText = (btn.dataset.duGroupText || nativeLabel?.textContent || btn.textContent || '').replace(/\s+/g, ' ').trim();
    if (rawText && !btn.dataset.duGroupText) {
      btn.dataset.duGroupText = rawText;
    }
    const groupText = btn.dataset.duGroupText || rawText || 'Група';

    const nativeIcon = btn.querySelector('[data-icon="group"]');
    if (nativeIcon) {
      nativeIcon.classList.add('du-edu-icon');
      nativeIcon.innerHTML = uiIcon('group');
    } else if (!btn.querySelector('.du-edu-label')) {
      btn.textContent = '';
      const iconWrap = document.createElement('span');
      iconWrap.className = 'du-edu-icon';
      iconWrap.innerHTML = uiIcon('group');
      const label = document.createElement('span');
      label.className = 'du-edu-label';
      label.textContent = groupText;
      btn.append(iconWrap, label);
    }

    const modal = document.getElementById('modalEducationList');
    let multiOptions = false;
    if (modal) {
      const items = modal.querySelectorAll('.modal-education, .education-item, .list-group-item, a[href], button:not(.close):not([data-dismiss])');
      multiOptions = items.length > 1;
    }
    btn.removeAttribute('data-du-single');
    btn.removeAttribute('aria-disabled');
    if (multiOptions) {
      btn.setAttribute('data-du-multi', 'true');
      btn.title = `${groupText} - змінити групу / навчання`;
    } else {
      btn.removeAttribute('data-du-multi');
      btn.title = `${groupText} - переглянути інформацію про навчання`;
    }

    const chip = document.querySelector('.du-group-chip');
    if (chip) {
      chip.innerHTML = `<span class="du-top-btn__icon">${uiIcon('group')}</span><span></span>`;
      chip.lastChild.textContent = groupText;
    }
  };

  const updateRailIcon = (btn) => {
    if (!btn) return;
    const collapsed = P?.read?.()?.collapsed === true;
    btn.innerHTML = collapsed ? uiIcon('expand') : uiIcon('collapse');
    btn.title = collapsed ? 'Розгорнути панель' : 'Згорнути панель';
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-expanded', String(!collapsed));
  };

  const enhanceSidebar = () => {
    const aside = document.querySelector('aside.menu-aside');
    if (!aside || aside.dataset.duEnhanced === 'true') return;

    const menuEl = aside.querySelector('.menu');
    const linksInDom = menuEl ? [...menuEl.querySelectorAll('.menu-block__item, .menu-item')] : [];
    const fallbackLinks = !linksInDom.length && menuEl ? [...menuEl.querySelectorAll('a.menu-link, button.menu-link')] : [];
    if (!linksInDom.length && !fallbackLinks.length) return;

    aside.dataset.duEnhanced = 'true';

    // Reuse native .menu-aside__inner on cabinet.ztu.edu.ua so we never leave an orphan flex container
    let inner = aside.querySelector(':scope > .menu-aside__inner');
    if (!inner) {
      inner = document.createElement('div');
      inner.className = 'menu-aside__inner';
      aside.prepend(inner);
    }

    const eduBtn = aside.querySelector('#educationSelectButton');
    const userCard = aside.querySelector('.user-card');
    const logoutEl =
      userCard?.querySelector('.logout-container.desktop') ||
      aside.querySelector('.logout-container.desktop') ||
      aside.querySelector('.logout-container:not(.mobile)');

    // Ensure main menu lives inside inner
    if (menuEl && menuEl.parentElement !== inner) {
      inner.appendChild(menuEl);
    }

    // 1. Brand header bar
    const head = document.createElement('div');
    head.className = 'du-sidebar-head';

    const brand = U?.current || { name: 'Житомирська політехніка', subtitle: 'Кабінет здобувача', monogram: '' };
    const brandLink = document.createElement('a');
    brandLink.className = 'du-brand-badge';
    brandLink.href = '/student/session';

    const logoBox = document.createElement('span');
    logoBox.className = 'du-brand-badge__logo';
    logoBox.innerHTML = brand.monogram || '';

    const textCol = document.createElement('span');
    textCol.className = 'du-brand-badge__text';
    const nameSpan = document.createElement('span');
    nameSpan.className = 'du-brand-badge__name';
    nameSpan.textContent = brand.name;
    const subSpan = document.createElement('span');
    subSpan.className = 'du-brand-badge__sub';
    subSpan.textContent = brand.subtitle || 'Кабінет здобувача';
    textCol.append(nameSpan, subSpan);
    brandLink.append(logoBox, textCol);

    const actions = document.createElement('div');
    actions.className = 'du-sidebar-head__actions';

    const railBtn = document.createElement('button');
    railBtn.type = 'button';
    railBtn.className = 'du-rail-btn';
    updateRailIcon(railBtn);
    railBtn.addEventListener('click', () => {
      if (!P) return;
      const cur = P.read();
      P.save({ collapsed: !cur.collapsed });
      updateRailIcon(railBtn);
    });

    const closeDrawerBtn = document.createElement('button');
    closeDrawerBtn.type = 'button';
    closeDrawerBtn.className = 'du-drawer-close';
    closeDrawerBtn.setAttribute('aria-label', 'Закрити меню');
    closeDrawerBtn.innerHTML = uiIcon('close');
    closeDrawerBtn.addEventListener('click', () => setDrawerOpen(false));

    actions.append(railBtn, closeDrawerBtn);
    head.append(brandLink, actions);

    // 2. Mobile drawer search trigger
    const mobSearch = document.createElement('button');
    mobSearch.type = 'button';
    mobSearch.className = 'du-mobile-search';
    mobSearch.innerHTML = `${uiIcon('search')}<span>Швидкий пошук розділів...</span>`;
    mobSearch.addEventListener('click', () => {
      setDrawerOpen(false);
      openCommandPalette();
    });

    // 3. Reorganize .menu items (.menu-block__item OR .menu-item) safely without wiping host nodes
    if (menuEl) {
      const legacyHeadings = [...menuEl.querySelectorAll(':scope > h2')];
      const legacyBlocks = [...menuEl.querySelectorAll(':scope > .menu-block')];
      legacyHeadings.forEach((h) => h.classList.add('du-legacy-hidden'));

      const entries = (linksInDom.length ? linksInDom : fallbackLinks);
      const byPath = new Map();
      const extra = [];

      entries.forEach((entry) => {
        const link = entry.matches('.menu-link') ? entry : entry.querySelector('a.menu-link, button.menu-link');
        if (!link) return;

        const labelText = (link.querySelector('.menu-label, .menu-text')?.textContent || link.textContent || '').replace(/\s+/g, ' ').trim();
        link.title = labelText;

        const iconSlot = link.querySelector('.menu-icon') || document.createElement('span');
        iconSlot.className = 'menu-icon';
        const resolvedIcon = routeIcon(link.getAttribute('href') || link.href);
        iconSlot.innerHTML = /резерв/i.test(labelText) && resolvedIcon === uiIcon('fallback')
          ? (uiIcon('shieldPlus') || resolvedIcon)
          : resolvedIcon;
        if (!iconSlot.parentElement) link.prepend(iconSlot);

        link.addEventListener('click', () => setDrawerOpen(false));

        const path = cleanPath(link.getAttribute('href') || link.href);
        if (!byPath.has(path)) {
          byPath.set(path, { item: entry, path });
        } else {
          extra.push(entry);
        }
      });

      const groupsContainer = document.createElement('nav');
      groupsContainer.className = 'du-nav-groups';
      groupsContainer.setAttribute('aria-label', 'Навігація кабінету');
      const usedPaths = new Set();

      NAV_GROUPS.forEach((g) => {
        const matched = [];
        g.paths.forEach((p) => {
          if (byPath.has(p)) {
            matched.push(byPath.get(p).item);
            usedPaths.add(p);
          }
        });
        if (!matched.length) return;

        const sec = document.createElement('section');
        sec.className = 'du-nav-group';
        const label = document.createElement('div');
        label.className = 'du-nav-group__label';
        label.textContent = g.label;
        const list = document.createElement('div');
        list.className = 'du-nav-group__list';
        matched.forEach((el) => list.appendChild(el));
        sec.append(label, list);
        groupsContainer.appendChild(sec);
      });

      const uncategorized = [...byPath.entries()].filter(([p]) => !usedPaths.has(p)).map(([, v]) => v.item).concat(extra);
      if (uncategorized.length) {
        const sec = document.createElement('section');
        sec.className = 'du-nav-group';
        const label = document.createElement('div');
        label.className = 'du-nav-group__label';
        label.textContent = 'Інше';
        const list = document.createElement('div');
        list.className = 'du-nav-group__list';
        uncategorized.forEach((el) => list.appendChild(el));
        sec.append(label, list);
        groupsContainer.appendChild(sec);
      }

      legacyBlocks.forEach((b) => b.classList.add('du-legacy-hidden'));
      menuEl.prepend(groupsContainer);
    }

    // 4. Footer (Group switcher + Compact User card + Logout)
    const footer = document.createElement('div');
    footer.className = 'du-sidebar-footer';

    if (eduBtn) footer.appendChild(eduBtn);

    if (userCard || logoutEl) {
      const userRow = document.createElement('div');
      userRow.className = 'du-user-foot';
      if (userCard) userRow.appendChild(userCard);
      if (logoutEl) {
        const link = logoutEl.tagName === 'A' ? logoutEl : (logoutEl.querySelector('a') || logoutEl);
        if (link && !link.querySelector('.du-logout-icon')) {
          link.textContent = '';
          const ico = document.createElement('span');
          ico.className = 'du-logout-icon';
          ico.innerHTML = uiIcon('logout');
          link.title = 'Вийти з кабінету';
          link.setAttribute('aria-label', 'Вийти з кабінету');
          link.appendChild(ico);
        }
        userRow.appendChild(logoutEl);
      }
      footer.appendChild(userRow);
    }

    inner.prepend(mobSearch);
    inner.prepend(head);
    if (footer.childElementCount) inner.appendChild(footer);

    syncActiveSidebarLink();
    markProfilePhotoLoading();
    applyEducationGuard();
  };

  // =========================================================================
  // 2. Topbar, Breadcrumbs, Theme Button with Icon, Update Pill & Header
  // =========================================================================

  const getCurrentMeta = () => {
    const path = cleanPath(window.location.href);
    if (ROUTE_META[path]) return ROUTE_META[path];
    const active = document.querySelector('.menu-aside .menu-link.active');
    const title = (active?.querySelector('.menu-label, .menu-text')?.textContent || active?.textContent || document.title || U?.current?.name || 'Кабінет').replace(/\s+/g, ' ').trim();
    return { title, group: 'Кабінет', sub: '' };
  };

  const syncTopbar = () => {
    const meta = getCurrentMeta();
    const groupEl = document.querySelector('.du-crumb__group');
    const pageEl = document.querySelector('.du-crumb__page');
    if (groupEl) groupEl.textContent = meta.group;
    if (pageEl) pageEl.textContent = meta.title;

    const searchBtn = document.getElementById('du-search-trigger');
    if (searchBtn) {
      const kbd = getShortcutLabel();
      searchBtn.innerHTML = `<span class="du-top-btn__icon">${uiIcon('search')}</span><span class="du-top-btn__label">Пошук</span>${kbd ? `<kbd class="du-kbd">${kbd}</kbd>` : ''}`;
    }

    const themeBtn = document.getElementById('du-theme-toggle');
    if (themeBtn) {
      const dark = document.documentElement.getAttribute('data-du-theme') === 'dark';
      themeBtn.innerHTML = `<span class="du-top-btn__icon">${dark ? uiIcon('sun') : uiIcon('moon')}</span><span class="du-top-btn__label">Тема</span>`;
      themeBtn.title = dark ? 'Перемкнути на світлу тему' : 'Перемкнути на темну тему';
      themeBtn.setAttribute('aria-label', themeBtn.title);
    }

    const railBtn = document.querySelector('.du-rail-btn');
    updateRailIcon(railBtn);
  };

  const mountTopbar = () => {
    const content = document.querySelector('.site-index .site-content');
    if (!content) return;
    if (!content.id) content.id = 'du-main';

    if (!document.querySelector('.du-skip-link')) {
      const skip = document.createElement('a');
      skip.className = 'du-skip-link';
      skip.href = `#${content.id}`;
      skip.textContent = 'Перейти до основного вмісту';
      document.body?.prepend(skip);
    }

    if (!document.querySelector('.du-drawer-backdrop')) {
      const bd = document.createElement('div');
      bd.className = 'du-drawer-backdrop';
      bd.addEventListener('click', () => setDrawerOpen(false));
      document.body?.appendChild(bd);
    }

    if (!content.querySelector('.du-topbar')) {
      const bar = document.createElement('header');
      bar.className = 'du-topbar';

      const left = document.createElement('div');
      left.className = 'du-topbar__left';

      const burger = document.createElement('button');
      burger.type = 'button';
      burger.className = 'du-mobile-burger';
      burger.setAttribute('aria-label', 'Відкрити меню навігації');
      burger.innerHTML = uiIcon('menu');
      burger.addEventListener('click', () => {
        const open = document.documentElement.getAttribute('data-du-drawer-open') === 'true';
        setDrawerOpen(!open);
      });

      const crumb = document.createElement('nav');
      crumb.className = 'du-crumb';
      crumb.setAttribute('aria-label', 'Розділ');
      const gSpan = document.createElement('span');
      gSpan.className = 'du-crumb__group';
      const sep = document.createElement('span');
      sep.className = 'du-crumb__sep';
      sep.textContent = '/';
      const pSpan = document.createElement('span');
      pSpan.className = 'du-crumb__page';
      crumb.append(gSpan, sep, pSpan);

      left.append(burger, crumb);

      const right = document.createElement('div');
      right.className = 'du-topbar__right';

      const groupChip = document.createElement('span');
      groupChip.className = 'du-group-chip';

      const searchBtn = document.createElement('button');
      searchBtn.type = 'button';
      searchBtn.className = 'du-top-btn du-top-btn--search';
      searchBtn.id = 'du-search-trigger';
      searchBtn.addEventListener('click', () => openCommandPalette());

      const studioBtn = document.createElement('button');
      studioBtn.type = 'button';
      studioBtn.className = 'du-studio-trigger du-top-btn--accent';
      studioBtn.innerHTML = `<span class="du-top-btn__icon">${uiIcon('palette')}</span><span class="du-studio-trigger__label">Студія тем</span>`;
      studioBtn.addEventListener('click', () => {
        if (window.__DU_STUDIO__?.toggle) window.__DU_STUDIO__.toggle();
        else window.__DU_OPEN_STUDIO_ON_READY__ = true;
      });

      const themeBtn = document.createElement('button');
      themeBtn.type = 'button';
      themeBtn.className = 'du-top-btn';
      themeBtn.id = 'du-theme-toggle';
      themeBtn.addEventListener('click', () => {
        if (!P || !T?.computeTogglePatch) return;
        P.save(T.computeTogglePatch(P.read()));
      });

      right.append(groupChip, searchBtn, studioBtn, themeBtn);
      bar.append(left, right);
      content.prepend(bar);
    }

    syncTopbar();
    applyEducationGuard();
  };

  const ensurePageHeader = () => {
    const content = document.querySelector('.site-index .site-content');
    if (!content) return;

    const meta = getCurrentMeta();
    const nativeHead = content.querySelector('.sfee-head, .inp-view__header, .schedule-header, .er-header, .ntr-page__title');
    if (nativeHead) {
      content.querySelectorAll('.du-page-head[data-du-injected="true"]').forEach((el) => el.remove());
      return;
    }

    let head = content.querySelector('.du-page-head[data-du-injected="true"]');
    if (!head) {
      head = document.createElement('div');
      head.className = 'du-page-head';
      head.dataset.duInjected = 'true';

      const titles = document.createElement('div');
      titles.className = 'du-page-head__titles';
      const h1 = document.createElement('h1');
      h1.className = 'du-page-title';
      h1.textContent = meta.title;
      titles.appendChild(h1);

      if (meta.sub) {
        const sub = document.createElement('p');
        sub.className = 'du-page-head__sub';
        sub.textContent = meta.sub;
        titles.appendChild(sub);
      }

      head.appendChild(titles);
      const topbar = content.querySelector('.du-topbar');
      if (topbar) topbar.insertAdjacentElement('afterend', head);
      else content.prepend(head);
    } else {
      const h1 = head.querySelector('.du-page-title');
      if (h1) h1.textContent = meta.title;
      const sub = head.querySelector('.du-page-head__sub');
      if (sub) sub.textContent = meta.sub || '';
    }
  };

  const dropRedundantInjectedHeader = () => {
    const content = document.querySelector('.site-index .site-content');
    if (!content) return;
    const injected = content.querySelector('.du-page-head[data-du-injected="true"]');
    if (!injected) return;

    const hasNativeHeading = [...content.children].some((el) => {
      if (el === injected || el.classList.contains('du-topbar')) return false;
      if (el.matches('h1, h2, .sfee-head, .inp-view__header, .schedule-header, .er-header, .ntr-page')) return true;
      return Boolean(el.querySelector('h1, h2, .sfee-head__title, .inp-view__title, .schedule-header, .er-header, .ntr-page__title'));
    });

    if (hasNativeHeading) {
      injected.remove();
      return;
    }

    // Hide any lower native h1-h4 whose exact text duplicates our top .du-page-title (e.g. "Мій договір")
    const headTitle = (injected.querySelector('.du-page-title')?.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (headTitle) {
      content.querySelectorAll('h1, h2, h3, h4').forEach((h) => {
        if (h.closest('.du-page-head')) return;
        const t = (h.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (t && t === headTitle) {
          h.hidden = true;
          h.style.setProperty('display', 'none', 'important');
        }
      });
    }
  };

  // =========================================================================
  // 3. Release Update Checker via Standard WebExtensions Messaging
  // =========================================================================

  let updateChecked = false;
  const checkUpdateNotice = async () => {
    if (updateChecked) return;
    updateChecked = true;

    const barRight = document.querySelector('.du-topbar__right');
    if (!barRight || barRight.querySelector('.du-update-pill')) return;

    const renderPill = (info) => {
      if (!info?.available || !info.latestVersion || barRight.querySelector('.du-update-pill')) return;
      try {
        if (localStorage.getItem(DISMISS_KEY) === String(info.latestVersion)) return;
      } catch {}

      const pill = document.createElement('div');
      pill.className = 'du-update-pill';

      const a = document.createElement('a');
      a.className = 'du-update-pill__link';
      a.href = info.url || RELEASES_URL;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = `Доступне оновлення v${info.latestVersion}`;

      const dismiss = document.createElement('button');
      dismiss.type = 'button';
      dismiss.className = 'du-update-pill__dismiss';
      dismiss.setAttribute('aria-label', 'Приховати сповіщення про оновлення');
      dismiss.textContent = '×';
      dismiss.addEventListener('click', () => {
        try { localStorage.setItem(DISMISS_KEY, String(info.latestVersion)); } catch {}
        pill.remove();
      });

      pill.append(a, dismiss);
      barRight.prepend(pill);
    };

    if (W?.isExtension()) {
      const info = await W.runtime.sendMessage({ type: 'du:check-update', force: false });
      renderPill(info);
      return;
    }

    const currentVer = window.__DU_VERSION__;
    if (!currentVer) return;
    const isNewer = (a, b) => {
      const pa = String(a).replace(/^v/i, '').split('.').map(Number);
      const pb = String(b).replace(/^v/i, '').split('.').map(Number);
      for (let i = 0; i < 3; i += 1) {
        if ((pa[i] || 0) > (pb[i] || 0)) return true;
        if ((pa[i] || 0) < (pb[i] || 0)) return false;
      }
      return false;
    };

    try {
      const cached = JSON.parse(localStorage.getItem('du_us_update_cache') || 'null');
      if (cached && Date.now() - cached.checkedAt < 6 * 3600 * 1000) {
        renderPill(cached);
        return;
      }
    } catch {}

    fetch(`https://api.github.com/repos/${REPO_SLUG}/releases/latest`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.tag_name) return;
        const latestVersion = String(data.tag_name).replace(/^v/i, '').trim();
        const info = {
          available: isNewer(latestVersion, currentVer),
          latestVersion,
          url: data.html_url || RELEASES_URL,
          checkedAt: Date.now()
        };
        try { localStorage.setItem('du_us_update_cache', JSON.stringify(info)); } catch {}
        renderPill(info);
      })
      .catch(() => {});
  };

  // =========================================================================
  // 4. Native <dialog> Command Palette (Respects User Shortcut Choice)
  // =========================================================================

  let cmdDialog = null;
  let cmdInput = null;
  let cmdList = null;
  let cmdIdx = 0;
  let cmdFiltered = [];

  const getCommandItems = () => {
    const items = [];
    document.querySelectorAll('.menu-aside .menu-link[href]').forEach((a) => {
      const label = (a.querySelector('.menu-label, .menu-text')?.textContent || a.textContent).replace(/\s+/g, ' ').trim();
      const group = a.closest('.du-nav-group')?.querySelector('.du-nav-group__label')?.textContent || 'Кабінет';
      if (label) {
        items.push({
          label,
          group,
          icon: routeIcon(a.getAttribute('href') || a.href),
          action: () => { a.click(); }
        });
      }
    });
    items.push({
      label: 'Відкрити Студію тем і кольорів',
      group: 'Студія',
      icon: uiIcon('palette'),
      action: () => window.__DU_STUDIO__?.open?.()
    });
    items.push({
      label: 'Перемкнути світлу / темну тему',
      group: 'Оформлення',
      icon: document.documentElement.getAttribute('data-du-theme') === 'dark' ? uiIcon('sun') : uiIcon('moon'),
      action: () => {
        if (P && T?.computeTogglePatch) P.save(T.computeTogglePatch(P.read()));
      }
    });
    items.push({
      label: 'Згорнути / розгорнути бічне меню',
      group: 'Інтерфейс',
      icon: uiIcon('collapse'),
      action: () => {
        if (P) P.save({ collapsed: !P.read().collapsed });
      }
    });
    return items;
  };

  const renderCommandList = () => {
    if (!cmdList || !cmdInput) return;
    const q = cmdInput.value.trim().toLowerCase();
    const all = getCommandItems();
    cmdFiltered = q ? all.filter((i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)) : all;
    if (cmdIdx >= cmdFiltered.length) cmdIdx = 0;

    cmdList.textContent = '';
    if (!cmdFiltered.length) {
      const empty = document.createElement('div');
      empty.className = 'du-cmd__empty';
      empty.textContent = 'Нічого не знайдено';
      cmdList.appendChild(empty);
      return;
    }

    cmdFiltered.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'du-cmd__item';
      btn.setAttribute('aria-selected', String(idx === cmdIdx));

      const ico = document.createElement('span');
      ico.className = 'du-cmd__item-icon';
      ico.innerHTML = item.icon;

      const lbl = document.createElement('span');
      lbl.className = 'du-cmd__item-label';
      lbl.textContent = item.label;

      const grp = document.createElement('span');
      grp.className = 'du-cmd__item-group';
      grp.textContent = item.group;

      btn.append(ico, lbl, grp);
      btn.addEventListener('click', () => {
        closeCommandPalette();
        item.action();
      });
      cmdList.appendChild(btn);
    });
  };

  const ensureCommandDialog = () => {
    if (cmdDialog) return;
    cmdDialog = document.createElement('dialog');
    cmdDialog.className = 'du-cmd-dialog';
    cmdDialog.setAttribute('aria-label', 'Швидка навігація кабінетом');

    const wrap = document.createElement('div');
    wrap.className = 'du-cmd__search-wrap';
    wrap.innerHTML = uiIcon('search');

    cmdInput = document.createElement('input');
    cmdInput.type = 'search';
    cmdInput.className = 'du-cmd__input';
    cmdInput.placeholder = 'Перейти до розділу або дії...';

    cmdList = document.createElement('div');
    cmdList.className = 'du-cmd__list';

    wrap.appendChild(cmdInput);
    cmdDialog.append(wrap, cmdList);
    document.body.appendChild(cmdDialog);

    cmdDialog.addEventListener('click', (e) => {
      if (e.target === cmdDialog) closeCommandPalette();
    });

    cmdInput.addEventListener('input', () => {
      cmdIdx = 0;
      renderCommandList();
    });

    cmdInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (cmdFiltered.length) cmdIdx = (cmdIdx + 1) % cmdFiltered.length;
        renderCommandList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (cmdFiltered.length) cmdIdx = (cmdIdx - 1 + cmdFiltered.length) % cmdFiltered.length;
        renderCommandList();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = cmdFiltered[cmdIdx];
        if (chosen) {
          closeCommandPalette();
          chosen.action();
        }
      }
    });
  };

  function openCommandPalette() {
    if (!isEnabled()) return;
    ensureCommandDialog();
    cmdInput.value = '';
    cmdIdx = 0;
    renderCommandList();
    if (!cmdDialog.open) {
      if (typeof cmdDialog.showModal === 'function') cmdDialog.showModal();
      else cmdDialog.setAttribute('open', '');
    }
    cmdInput.focus();
  }

  function closeCommandPalette() {
    if (!cmdDialog) return;
    if (cmdDialog.open && typeof cmdDialog.close === 'function') cmdDialog.close();
    else cmdDialog.removeAttribute('open');
  }

  document.addEventListener('keydown', (e) => {
    if (!isEnabled() || !e.key) return;
    const sc = P?.read?.()?.uiPrefs?.searchShortcut || 'ctrl+k';
    if (sc === 'off') return;

    const k = e.key.toLowerCase();
    // Never hijack plain Ctrl+F / Cmd+F native browser search
    if (k === 'f' && (e.ctrlKey || e.metaKey) && !e.shiftKey) return;

    const target = e.target;
    const inInput = target && (target.matches('input, textarea, select') || target.isContentEditable);

    let matched = false;
    if (sc === 'ctrl+k') {
      matched = ((e.ctrlKey || e.metaKey) && k === 'k') || (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !inInput);
    } else if (sc === 'ctrl+shift+f') {
      matched = (e.ctrlKey || e.metaKey) && e.shiftKey && k === 'f';
    } else if (sc === 'alt+k') {
      matched = e.altKey && k === 'k';
    }

    if (matched) {
      e.preventDefault();
      if (cmdDialog?.open) closeCommandPalette();
      else openCommandPalette();
    }
  });

  // =========================================================================
  // 5. Schedule Page Enhancer (/student/schedule)
  // =========================================================================

  const DAY_SHORT_MAP = {
    'понеділок': 'Пн',
    'вівторок': 'Вт',
    'середа': 'Ср',
    'четвер': 'Чт',
    'п’ятниця': 'Пт',
    'п\'ятниця': 'Пт',
    'субота': 'Сб',
    'неділя': 'Нд',
    'усі': 'Усі',
    'всі': 'Усі'
  };

  const enhanceScheduleNotes = (rootEl) => {
    rootEl.querySelectorAll('.pair-description-note').forEach((note) => {
      if (note.dataset.duNoteEnhanced === 'true') return;
      const rawText = (note.innerText || note.textContent || '').trim();
      if (!rawText) return;

      const urls = [...new Set((rawText.match(/https?:\/\/[^\s<>"')]+/gi) || []).map((u) => u.replace(/[.,;]+$/, '')))];
      if (!urls.length) return;

      note.dataset.duNoteEnhanced = 'true';
      const rawHtml = note.innerHTML;
      let cleaned = rawText;
      urls.forEach((u) => { cleaned = cleaned.split(u).join(' '); });
      cleaned = cleaned.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

      const viewClean = document.createElement('div');
      viewClean.className = 'du-note-clean';
      if (cleaned) {
        const textNode = document.createElement('div');
        textNode.textContent = cleaned;
        viewClean.appendChild(textNode);
      }

      const chips = document.createElement('div');
      chips.className = 'du-note-chips';
      urls.forEach((url) => {
        const a = document.createElement('a');
        a.className = 'du-note-chip';
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        let label = '';
        if (/zoom\.us/i.test(url)) label = 'Zoom';
        else if (/meet\.google/i.test(url)) label = 'Google Meet';
        else if (/classroom\.google/i.test(url)) label = 'Classroom';
        else if (/t\.me|telegram/i.test(url)) label = 'Telegram';
        else if (/youtube\.com|youtu\.be/i.test(url)) label = 'YouTube';
        else {
          try { label = new URL(url).hostname.replace(/^www\./i, ''); } catch { label = 'Посилання'; }
        }
        a.textContent = `${label} \u2197`;
        chips.appendChild(a);
      });
      viewClean.appendChild(chips);

      const rawWrap = document.createElement('div');
      rawWrap.className = 'du-note-raw';
      rawWrap.innerHTML = rawHtml;
      rawWrap.hidden = true;

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'du-note-toggle';
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.innerHTML = `${uiIcon('eye')}<span>Оригінал</span>`;
      toggleBtn.addEventListener('click', () => {
        const showingRaw = !rawWrap.hidden;
        rawWrap.hidden = showingRaw;
        viewClean.hidden = !showingRaw;
        toggleBtn.setAttribute('aria-pressed', String(!showingRaw));
        toggleBtn.innerHTML = showingRaw
          ? `${uiIcon('eye')}<span>Оригінал</span>`
          : `${uiIcon('eyeOff')}<span>Охайний вигляд</span>`;
      });

      note.textContent = '';
      note.append(viewClean, rawWrap, toggleBtn);
    });
  };

  let scheduleObserver = null;
  let isEnhancingSchedule = false;
  const enhanceSchedulePage = () => {
    if (isEnhancingSchedule) return;
    const root = document.getElementById('schedule');
    if (!root) return;
    isEnhancingSchedule = true;
    try {

    // Fix host apostrophe artifact in weekday titles without flattening child <small> elements
    root.querySelectorAll('.day-filter-btn, .schedule-list-week-days button, .grid-header-row > *, .day-section h3, .day-section h4, .schedule-day-content h3, .schedule-day-content h4').forEach((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue && node.nodeValue.includes('`')) {
          node.nodeValue = node.nodeValue.replace(/`/g, '’');
        }
      }
    });

    // Respect user table/list view choice on mobile screens (supports both <a> and <button> switchers)
    const viewButtons = [...root.querySelectorAll('.table-list-btn, .view-switcher button')];
    const tableBtn = viewButtons.find((b) => /type=table/i.test(b.getAttribute('href') || '') || /таблиц/i.test(b.textContent || ''));
    const listBtn = viewButtons.find((b) => /type=list/i.test(b.getAttribute('href') || '') || /список/i.test(b.textContent || ''));
    if (tableBtn && listBtn && !root.dataset.duViewBound) {
      root.dataset.duViewBound = 'true';
      tableBtn.addEventListener('click', () => {
        try { sessionStorage.setItem('du_sched_view', 'table'); } catch {}
      });
      listBtn.addEventListener('click', () => {
        try { sessionStorage.setItem('du_sched_view', 'list'); } catch {}
      });
      let savedView = '';
      try { savedView = sessionStorage.getItem('du_sched_view') || ''; } catch {}
      if (!savedView && window.innerWidth <= 768 && !listBtn.classList.contains('active')) {
        listBtn.click();
      } else if (savedView === 'table' && !tableBtn.classList.contains('active')) {
        tableBtn.click();
      }
    }

    // Add compact clock icon toggle inside table/list switcher
    const switcher = root.querySelector('.table-list, .view-switcher') || tableBtn?.parentElement;
    if (switcher && !switcher.querySelector('.du-time-mode-btn')) {
      const timeBtn = document.createElement('button');
      timeBtn.type = 'button';
      timeBtn.className = 'du-time-mode-btn';
      timeBtn.innerHTML = uiIcon('clock');
      const curFmt = P?.read()?.uiPrefs?.timeFormat || 'inline';
      timeBtn.setAttribute('aria-pressed', String(curFmt === 'inline'));
      timeBtn.setAttribute('aria-label', 'Перемкнути формат часу (08:30 або вертикальний)');
      timeBtn.title = 'Перемкнути формат часу (08:30 або вертикальний)';
      timeBtn.addEventListener('click', () => {
        if (!P) return;
        const cur = P.read();
        const nextFmt = cur.uiPrefs?.timeFormat === 'stacked' ? 'inline' : 'stacked';
        P.save({ uiPrefs: { ...(cur.uiPrefs || {}), timeFormat: nextFmt } });
        timeBtn.setAttribute('aria-pressed', String(nextFmt === 'inline'));
      });
      switcher.prepend(timeBtn);
    }
    const existingTimeBtn = switcher?.querySelector('.du-time-mode-btn');
    if (existingTimeBtn) {
      const isListMode = Boolean(
        listBtn?.classList.contains('active') ||
        root.getAttribute('data-schedule-view-type') === 'list' ||
        (!root.querySelector('.schedule-grid') && root.querySelector('.schedule-list-content-pair'))
      );
      existingTimeBtn.hidden = isListMode;
    }

    // Highlight today's column header by matching current DD.MM if host didn't mark it
    const now = new Date();
    const todayToken = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}`;
    root.querySelectorAll('.schedule-grid .grid-header-row > *').forEach((hdr) => {
      const hasTodayDate = (hdr.textContent || '').includes(todayToken);
      hdr.classList.toggle('du-today-header', hasTodayDate);
    });

    // Inject subtle header corner cell (track 1, row 1) above time column if missing
    root.querySelectorAll('.schedule-grid').forEach((grid) => {
      if (!grid.querySelector('.du-time-corner')) {
        const corner = document.createElement('div');
        corner.className = 'du-time-corner';
        corner.setAttribute('aria-hidden', 'true');
        corner.title = 'Час занять';
        corner.innerHTML = `${uiIcon('clock')}<span>Час</span>`;
        grid.prepend(corner);
      }
    });

    // Format time cells (first column of every .grid-row or explicit .time-cell) for inline 08:30 toggle
    root.querySelectorAll('.schedule-grid .time-cell, .schedule-grid .grid-row > :first-child').forEach((cell) => {
      if (cell.classList.contains('du-time-cell-parsed')) return;
      const rawText = (cell.textContent || '').trim();
      const hhmm = rawText.match(/\d{1,2}:\d{2}/g);
      let startStr = '';
      let endStr = '';
      if (hhmm && hhmm.length >= 2) {
        const [sh, sm] = hhmm[0].split(':');
        const [eh, em] = hhmm[1].split(':');
        startStr = `${sh.padStart(2, '0')}:${sm}`;
        endStr = `${eh.padStart(2, '0')}:${em}`;
      } else {
        const nums = rawText.match(/\b\d{1,2}\b/g);
        if (!nums || nums.length < 4) return;
        const vals = nums.slice(0, 4).map(Number);
        if (vals[0] > 23 || vals[1] > 59 || vals[2] > 23 || vals[3] > 59) return;
        startStr = `${nums[0].padStart(2, '0')}:${nums[1].padStart(2, '0')}`;
        endStr = `${nums[2].padStart(2, '0')}:${nums[3].padStart(2, '0')}`;
      }

      cell.classList.add('du-time-cell-parsed');
      const orig = document.createElement('div');
      orig.className = 'du-time-orig';
      while (cell.firstChild) orig.appendChild(cell.firstChild);

      const inline = document.createElement('div');
      inline.className = 'du-time-inline';
      const sSpan = document.createElement('span');
      sSpan.className = 'du-time-inline__start';
      sSpan.textContent = startStr;
      const midSpan = document.createElement('span');
      midSpan.className = 'du-time-inline__mid';
      midSpan.setAttribute('aria-hidden', 'true');
      midSpan.innerHTML = uiIcon('clock');
      const eSpan = document.createElement('span');
      eSpan.className = 'du-time-inline__end';
      eSpan.textContent = endStr;
      inline.append(sSpan, midSpan, eSpan);

      cell.append(orig, inline);
    });

    // Hide empty weekend tracks per week pane
    root.querySelectorAll('.schedule-week-pane').forEach((pane) => {
      const grid = pane.querySelector('.schedule-grid');
      if (!grid) return;
      const rows = [...grid.querySelectorAll('.grid-row')];
      if (!rows.length) return;

      const hasSat = rows.some((r) => {
        const c = r.children[6];
        return c && c.querySelector('.pair-card');
      });
      const hasSun = rows.some((r) => {
        const c = r.children[7];
        return c && c.querySelector('.pair-card');
      });

      grid.classList.toggle('du-hide-weekend', !hasSat && !hasSun);
      grid.classList.toggle('du-hide-sunday', hasSat && !hasSun);
    });

    // Responsive short day labels + active day section class sync
    root.querySelectorAll('.day-filter-btn, .schedule-list-week-days button').forEach((btn) => {
      if (!btn.querySelector('.du-day-full')) {
        const fullText = btn.textContent.replace(/\s+/g, ' ').trim();
        const shortText = DAY_SHORT_MAP[fullText.toLowerCase()] || fullText.slice(0, 2);
        btn.textContent = '';
        const f = document.createElement('span');
        f.className = 'du-day-full';
        f.textContent = fullText;
        const s = document.createElement('span');
        s.className = 'du-day-short';
        s.textContent = shortText;
        btn.append(f, s);
      }
      if (!btn.dataset.duDayHooked) {
        btn.dataset.duDayHooked = 'true';
        btn.addEventListener('click', () => setTimeout(() => syncActiveDaySection(root), 0));
      }
    });

    syncActiveDaySection(root);
    enhanceScheduleNotes(root);

    if (!scheduleObserver) {
      scheduleObserver = new MutationObserver(() => enhanceSchedulePage());
      scheduleObserver.observe(root, { childList: true, subtree: true });
    }
    } finally {
      isEnhancingSchedule = false;
    }
  };

  function syncActiveDaySection(root) {
    const activeBtn = root.querySelector('.day-filter-btn.active, .schedule-list-week-days button.active');
    const activeDay = activeBtn?.getAttribute('data-day');
    const activeDayName = activeBtn?.getAttribute('data-day-name');

    root.querySelectorAll('.day-section').forEach((sec) => {
      const match = !activeDay || activeDay === 'all' || sec.getAttribute('data-day') === activeDay;
      sec.classList.toggle('du-day-active', match);
    });

    root.querySelectorAll('.schedule-day-content').forEach((sec) => {
      const match = !activeDayName || activeDayName === 'all' || sec.getAttribute('data-day-name') === activeDayName;
      sec.classList.toggle('du-day-active', match);
    });
  }

  // =========================================================================
  // 6. Session Page (/student/session) - Semester Header, GPA & Tooltips
  // =========================================================================

  const markSessionInfoBanners = () => {
    if (!/\/student\/session(\/|$|-schedule)/i.test(window.location.pathname)) return;
    const content = document.querySelector('.site-content');
    if (!content) return;

    const bannerRe = /(залік\w*\s+та\s+екзамен|екзамен\w*\s+(та|і)\s+залік|проходять\s+(очно|дистанційно|онлайн|змішано)|в\s+аудиторії)/i;
    const isForbiddenContainer = (el) =>
      !el ||
      el === content ||
      el.classList.contains('session-block') ||
      el.classList.contains('du-page-head') ||
      el.classList.contains('du-gpa-bar') ||
      el.classList.contains('du-session-filters') ||
      Boolean(el.querySelector('#pointsContainer, .point-item, .du-gpa-bar, .du-page-head, table, form'));

    const candidates = [...content.querySelectorAll('.alert, [role="alert"], [class*="callout"], [class*="notice"], [class*="banner"], [class*="info"], div, p, section')];
    for (const el of candidates) {
      if (el.classList.contains('du-session-notice') || el.closest('.du-session-notice')) continue;
      if (isForbiddenContainer(el)) continue;
      if (el.closest('.du-page-head, .du-gpa-bar, .du-session-filters, #pointsContainer, .point-item, table, form')) continue;

      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text || text.length > 420) continue;

      const isExplicitSessionBanner =
        el.matches('[class*="callout"], [class*="session-info"], [class*="exam-info"], [class*="info-banner"], [class*="session-notice"]') ||
        Boolean(el.closest('.session-block') && el.matches('.alert, [role="alert"]'));
      const matchesText = bannerRe.test(text);
      if (!isExplicitSessionBanner && !matchesText) continue;

      let target = el;
      while (
        target.parentElement &&
        !isForbiddenContainer(target.parentElement) &&
        (target.parentElement.textContent || '').replace(/\s+/g, ' ').trim() === text
      ) {
        target = target.parentElement;
      }

      if (target.closest('.du-session-notice')) continue;
      target.classList.add('du-session-notice');
    }
  };

  let sessionObserver = null;
  const enhanceSessionPage = () => {
    markSessionInfoBanners();
    const container = document.getElementById('pointsContainer');
    if (!container) return;

    const semBtn = document.querySelector('.semester-button');
    const head = document.querySelector('.du-page-head[data-du-injected="true"]');
    if (semBtn && head && !head.contains(semBtn)) {
      let actions = head.querySelector('.du-page-head__actions');
      if (!actions) {
        actions = document.createElement('div');
        actions.className = 'du-page-head__actions';
        head.appendChild(actions);
      }
      actions.appendChild(semBtn);
    }

    // Mount Grid / List view toggle for Session cards
    const savedSessView = (() => {
      try { return localStorage.getItem('du_session_view') === 'list' ? 'list' : 'grid'; } catch { return 'grid'; }
    })();
    container.setAttribute('data-du-view', savedSessView);

    const actionsHost = head?.querySelector('.du-page-head__actions') || container.parentElement;
    if (actionsHost && !document.querySelector('.du-session-view-switch')) {
      const sw = document.createElement('div');
      sw.className = 'du-session-view-switch';
      sw.setAttribute('role', 'group');
      sw.setAttribute('aria-label', 'Вигляд сесії');

      const gridBtn = document.createElement('button');
      gridBtn.type = 'button';
      gridBtn.className = 'du-session-view-btn';
      gridBtn.textContent = 'Картки';
      gridBtn.setAttribute('aria-pressed', String(savedSessView === 'grid'));

      const listBtn = document.createElement('button');
      listBtn.type = 'button';
      listBtn.className = 'du-session-view-btn';
      listBtn.textContent = 'Список';
      listBtn.setAttribute('aria-pressed', String(savedSessView === 'list'));

      const setSessView = (mode) => {
        container.setAttribute('data-du-view', mode);
        gridBtn.setAttribute('aria-pressed', String(mode === 'grid'));
        listBtn.setAttribute('aria-pressed', String(mode === 'list'));
        try { localStorage.setItem('du_session_view', mode); } catch {}
      };
      gridBtn.addEventListener('click', () => setSessView('grid'));
      listBtn.addEventListener('click', () => setSessView('list'));

      sw.append(gridBtn, listBtn);
      if (actionsHost.classList.contains('du-page-head__actions')) {
        actionsHost.prepend(sw);
      } else {
        actionsHost.insertBefore(sw, container);
      }
    }

    const syncPoints = () => {
      markSessionInfoBanners();
      const children = [...container.children];
      const hasItems = children.some((el) => !el.classList.contains('loader'));
      container.setAttribute('aria-busy', String(!hasItems));

      const cards = [...container.querySelectorAll('.point-item')];
      let sum = 0;
      let graded = 0;
      let total = cards.length;
      let countA = 0;
      let countB = 0;
      let countC = 0;

      let selectiveCount = 0;
      let mandatoryCount = 0;
      let ungradedCount = 0;

      cards.forEach((card) => {
        card.querySelectorAll('.edu-component[data-tooltip]').forEach((badge) => {
          const tip = (badge.getAttribute('data-tooltip') || '').trim();
          const cur = (badge.textContent || '').trim();
          if (tip && cur.length <= 4 && !badge.dataset.duExpanded) {
            badge.dataset.duExpanded = 'true';
            badge.textContent = tip;
          }
        });

        card.querySelectorAll('.is-selective').forEach((sel) => {
          if ((sel.textContent || '').trim() === 'В') sel.textContent = 'Вибіркова';
        });

        card.querySelectorAll('div, span, p').forEach((el) => {
          if (el.closest('.modal, .teacher-modal, .teachers-modal, [class*="modal"], [class*="popup"]')) return;
          const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
          if (el.children.length <= 1 && /^допущено\s+до/i.test(txt)) {
            el.classList.add('du-admitted-badge');
          } else if (el.children.length <= 2 && /буде\s+складатися\s+(залік|екзамен|іспит)|не\s+погоджено/i.test(txt) && txt.length < 64 && !el.closest('.badges, .upper')) {
            el.classList.add('du-disagreed');
          }
        });

        card.querySelectorAll('button, a.btn, .btn, .agreed-block a, .agreed a, .agreed button, .du-disagreed a, .du-disagreed button').forEach((btn) => {
          if (btn.closest('.badges, .chart-point, .modal, .teacher-modal, .teachers-modal, [class*="modal"], [class*="popup"]')) return;
          const t = (btn.textContent || '').replace(/\s+/g, ' ').trim();
          if (
            /^[xх×✕✖]$/i.test(t) ||
            btn.closest('.agreed, .du-disagreed') ||
            btn.matches('.close, .btn-close, [class*="cancel"], [class*="remove"], [class*="delete"]')
          ) {
            btn.classList.add('du-agreed-cancel');
            btn.classList.remove('du-session-action', 'du-session-action--agree', 'du-session-action--exam');
            return;
          }
          if (!t || t.length > 48) return;
          let kind = '';
          if (/^погод/i.test(t) || btn.matches('.btn-success, .agree-btn, [class*="agree"]:not([class*="disagree"]):not(.agreed):not(.agreed-block)')) {
            kind = 'agree';
          } else if (/йду\s+на\s+(залік|екзамен|іспит)|не\s+погод|відмов|перескла/i.test(t) || btn.matches('.btn-danger, .disagree-btn, [class*="disagree"], [class*="reject"]')) {
            kind = 'exam';
          }
          if (!kind) return;
          btn.classList.add('du-session-action', `du-session-action--${kind}`);
          if (btn.parentElement && btn.parentElement !== card) {
            btn.parentElement.classList.add('du-session-actions');
          }
        });

        const isSelective = Boolean(card.querySelector('.is-selective'));
        card.setAttribute('data-du-kind', isSelective ? 'selective' : 'mandatory');
        if (isSelective) selectiveCount += 1;
        else mandatoryCount += 1;

        const pointNode = card.querySelector('.inner-points .point') || card.querySelector('.point');
        const chartText = (card.querySelector('.chart-point')?.textContent || '').trim();
        const isUngraded = /результатів\s+немає|немає\s+оцін/i.test(chartText);
        const ptsRaw = (pointNode?.textContent || '').trim();
        const m = !isUngraded && ptsRaw ? ptsRaw.match(/^(\d{1,3}(?:[.,]\d+)?)\b/) : null;
        const parsed = m ? parseFloat(m[1].replace(',', '.')) : NaN;
        const score = Number.isFinite(parsed) && parsed >= 0 && parsed <= 100 ? parsed : NaN;

        let tier = 'none';
        if (Number.isFinite(score)) {
          sum += score;
          graded += 1;
          if (score >= 90) { tier = 'excellent'; countA += 1; }
          else if (score >= 74) { tier = 'good'; countB += 1; }
          else if (score >= 60) { tier = 'satisfactory'; countC += 1; }
          else tier = 'fail';
        } else {
          ungradedCount += 1;
        }
        card.setAttribute('data-du-grade-tier', tier);
      });

      let gpaBar = document.querySelector('.du-gpa-bar[data-du-session-bar="true"]');
      let filterBar = document.querySelector('.du-session-filters');
      if (!total) {
        gpaBar?.remove();
        filterBar?.remove();
        return;
      }

      if (!gpaBar) {
        gpaBar = document.createElement('div');
        gpaBar.className = 'du-gpa-bar';
        gpaBar.dataset.duSessionBar = 'true';
        container.parentElement.insertBefore(gpaBar, container);
      }

      const avg = graded ? (sum / graded).toFixed(1) : '-';
      const cardsData = [
        { label: 'Середній бал семестру', value: avg, meta: graded ? 'за 100-бальною шкалою' : 'ще немає оцінок' },
        { label: 'Оцінено дисциплін', value: `${graded} / ${total}`, meta: `A: ${countA} | B-C: ${countB} | D-E: ${countC}` }
      ];

      gpaBar.textContent = '';
      cardsData.forEach((d) => {
        const card = document.createElement('div');
        card.className = 'du-gpa-card';
        const l = document.createElement('span');
        l.className = 'du-gpa-card__label';
        l.textContent = d.label;
        const v = document.createElement('strong');
        v.className = 'du-gpa-card__value';
        v.textContent = d.value;
        const mEl = document.createElement('span');
        mEl.className = 'du-gpa-card__meta';
        mEl.textContent = d.meta;
        card.append(l, v, mEl);
        gpaBar.appendChild(card);
      });

      // Classification filter bar (All / Mandatory / Selective / Graded / Ungraded + Search)
      if (!filterBar) {
        filterBar = document.createElement('div');
        filterBar.className = 'du-plan-tools du-session-filters';
        filterBar.dataset.duFilter = 'all';
        filterBar.dataset.duSearch = '';
        container.parentElement.insertBefore(filterBar, container);
      }

      const activeFilter = filterBar.dataset.duFilter || 'all';
      const activeSearch = filterBar.dataset.duSearch || '';

      const applySessionFilters = () => {
        const f = filterBar.dataset.duFilter || 'all';
        const q = (filterBar.dataset.duSearch || '').trim().toLowerCase();
        container.querySelectorAll('.point-item').forEach((card) => {
          const kind = card.getAttribute('data-du-kind') || 'mandatory';
          const tier = card.getAttribute('data-du-grade-tier') || 'none';
          const text = (card.textContent || '').toLowerCase();
          const matchFilter =
            f === 'all' ||
            (f === 'mandatory' && kind === 'mandatory') ||
            (f === 'selective' && kind === 'selective') ||
            (f === 'graded' && tier !== 'none') ||
            (f === 'ungraded' && tier === 'none');
          const matchSearch = !q || text.includes(q);
          const visible = matchFilter && matchSearch;
          card.hidden = !visible;
          if (visible) card.style.removeProperty('display');
          else card.style.setProperty('display', 'none', 'important');
        });
      };

      const filterDefs = [
        { id: 'all', label: `Усі (${total})` },
        { id: 'mandatory', label: `Обовʼязкові (${mandatoryCount})` },
        { id: 'selective', label: `Вибіркові (${selectiveCount})` },
        { id: 'graded', label: `З оцінкою (${graded})` },
        { id: 'ungraded', label: `Без оцінки (${ungradedCount})` }
      ];

      let pillsWrap = filterBar.querySelector('.du-filter-pills');
      let searchInp = filterBar.querySelector('.du-plan-search');
      if (!pillsWrap) {
        pillsWrap = document.createElement('div');
        pillsWrap.className = 'du-filter-pills';
        searchInp = document.createElement('input');
        searchInp.type = 'search';
        searchInp.className = 'du-plan-search';
        searchInp.placeholder = 'Пошук дисципліни або викладача...';
        searchInp.value = activeSearch;
        searchInp.addEventListener('input', () => {
          filterBar.dataset.duSearch = searchInp.value;
          applySessionFilters();
        });
        filterBar.append(pillsWrap, searchInp);
      }

      pillsWrap.textContent = '';
      filterDefs.forEach((fd) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'du-filter-pill';
        btn.textContent = fd.label;
        btn.setAttribute('aria-pressed', String(fd.id === activeFilter));
        btn.addEventListener('click', () => {
          filterBar.dataset.duFilter = fd.id;
          pillsWrap.querySelectorAll('.du-filter-pill').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
          applySessionFilters();
        });
        pillsWrap.appendChild(btn);
      });

      applySessionFilters();
    };

    syncPoints();
    if (!container.dataset.duTeachersBound) {
      container.dataset.duTeachersBound = 'true';
      let activeTrigger = null;

      const closeTeachersPopover = () => {
        const pop = document.getElementById('du-teachers-popover');
        if (pop) pop.remove();
        activeTrigger = null;
      };

      const extractTeachers = (card) => {
        const modal = card?.querySelector('.teacher-modal, .teachers-modal, .modal, [class*="modal"]');
        if (!modal) return [];
        const nodes = modal.querySelectorAll('li, p, .teacher-item');
        const rawList = nodes.length
          ? [...nodes].map((n) => (n.textContent || '').trim())
          : (modal.textContent || '').split(/\r?\n/).map((s) => s.trim());
        const out = [];
        for (const raw of rawList) {
          const cleaned = raw.replace(/^[-•\u2013\s]+/, '').trim();
          if (!cleaned || cleaned.length < 3) continue;
          if (/^(список\s+викладачів|викладачі|закрити|close|×|x)$/i.test(cleaned)) continue;
          if (!out.includes(cleaned)) out.push(cleaned);
        }
        return out;
      };

      container.addEventListener('click', (e) => {
        const trigger = e.target?.closest?.('.show-more');
        if (!trigger) return;
        const card = trigger.closest('.point-item');
        const names = extractTeachers(card);
        if (!names.length) return;

        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

        if (activeTrigger === trigger && document.getElementById('du-teachers-popover')) {
          closeTeachersPopover();
          return;
        }
        closeTeachersPopover();
        activeTrigger = trigger;

        const pop = document.createElement('div');
        pop.id = 'du-teachers-popover';
        pop.className = 'du-teachers-popover';
        pop.setAttribute('role', 'dialog');
        pop.setAttribute('aria-label', 'Список викладачів');

        const headEl = document.createElement('div');
        headEl.className = 'du-teachers-popover__head';
        const titleEl = document.createElement('span');
        titleEl.className = 'du-teachers-popover__title';
        titleEl.textContent = `Викладачі (${names.length})`;
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'du-teachers-popover__close';
        closeBtn.setAttribute('aria-label', 'Закрити');
        closeBtn.textContent = '×';
        closeBtn.addEventListener('click', closeTeachersPopover);
        headEl.append(titleEl, closeBtn);

        const listEl = document.createElement('ul');
        listEl.className = 'du-teachers-popover__list';
        names.forEach((name) => {
          const li = document.createElement('li');
          li.textContent = name;
          listEl.appendChild(li);
        });

        pop.append(headEl, listEl);
        document.body.appendChild(pop);

        const rect = trigger.getBoundingClientRect();
        const popRect = pop.getBoundingClientRect();
        const pad = 12;
        let left = rect.left;
        if (left + popRect.width > window.innerWidth - pad) {
          left = Math.max(pad, window.innerWidth - popRect.width - pad);
        }
        let top = rect.bottom + 8;
        if (top + popRect.height > window.innerHeight - pad) {
          top = Math.max(pad, rect.top - popRect.height - 8);
        }
        pop.style.left = `${Math.round(left)}px`;
        pop.style.top = `${Math.round(top)}px`;
      }, true);

      document.addEventListener('click', (e) => {
        const pop = document.getElementById('du-teachers-popover');
        if (!pop) return;
        if (pop.contains(e.target) || (activeTrigger && activeTrigger.contains(e.target))) return;
        closeTeachersPopover();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeTeachersPopover();
      });
      window.addEventListener('scroll', closeTeachersPopover, { passive: true });
      window.addEventListener('resize', closeTeachersPopover, { passive: true });
    }
    if (!sessionObserver) {
      sessionObserver = new MutationObserver(syncPoints);
      sessionObserver.observe(container, { childList: true });
    }
  };

  // =========================================================================
  // 7. Individual Plan (/student/individual-plan) - Weighted GPA & 6 Filters
  // =========================================================================

  const enhanceIndividualPlanPage = () => {
    const wrap = document.querySelector('.inp-student');
    if (!wrap || wrap.dataset.duEnhanced === 'true') return;
    wrap.dataset.duEnhanced = 'true';

    wrap.querySelectorAll('.inp-schedule__empty').forEach((el) => {
      if (!el.textContent.trim()) el.textContent = 'Не заплановано';
    });

    // Tag any light/white host metadata strips and sign banner inside .inp-student
    wrap.querySelectorAll('div, section, dl').forEach((el) => {
      if (el.closest('.du-gpa-bar, .du-plan-tools, .inp-table-wrap')) return;
      const bg = getComputedStyle(el).backgroundColor;
      if (/^rgb\(\s*2[3-5]\d,\s*2[3-5]\d,\s*2[3-5]\d\s*\)$/.test(bg)) {
        el.classList.add('du-inp-surface');
      }
      if (
        el.querySelector('button') &&
        /підписати|кеп|дія\.підпис/i.test(el.textContent || '') &&
        !el.querySelector('.inp-table') &&
        !el.parentElement?.closest('.du-inp-sign-bar') &&
        el.children.length <= 4
      ) {
        el.classList.add('du-inp-sign-bar');
      }
    });

    const rows = [...wrap.querySelectorAll('.inp-table tbody tr:not(.inp-total-row)')];
    if (!rows.length) return;

    let weightedSum = 0;
    let weighted5Sum = 0;
    let gradedCredits = 0;
    let unweightedSum = 0;
    let unweightedCount = 0;
    let totalCredits = 0;
    let passedCount = 0;
    let failedCount = 0;
    const ects = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };

    const detectColumns = (table) => {
      const headRows = [...table.querySelectorAll('thead tr')];
      const grid = [];
      headRows.forEach((tr, rIdx) => {
        if (!grid[rIdx]) grid[rIdx] = [];
        let cIdx = 0;
        [...tr.children].forEach((cell) => {
          while (grid[rIdx][cIdx] !== undefined) cIdx++;
          const rs = Math.max(1, parseInt(cell.getAttribute('rowspan') || '1', 10) || 1);
          const cs = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10) || 1);
          const text = (cell.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
          for (let r = 0; r < rs; r++) {
            if (!grid[rIdx + r]) grid[rIdx + r] = [];
            for (let c = 0; c < cs; c++) {
              grid[rIdx + r][cIdx + c] = text;
            }
          }
          cIdx += cs;
        });
      });

      const lastRow = grid[grid.length - 1] || [];
      let creditsCol = -1;
      let scoreCol = -1;
      lastRow.forEach((leaf, idx) => {
        if (!leaf) return;
        if (creditsCol === -1 && /кредит|ects|єктс/.test(leaf)) creditsCol = idx;
        if (/оцінк|бал|100|результат/.test(leaf) && !/самост|годин|лекц|практ|лаб/.test(leaf)) {
          scoreCol = idx;
        }
      });
      return { creditsCol, scoreCol, totalCols: lastRow.length };
    };

    const parseCreditCell = (cell) => {
      if (!cell) return NaN;
      const txt = (cell.textContent || '').trim();
      if (!txt || /^[-\u2013\u2014]+$/.test(txt)) return NaN;
      const m = txt.match(/^(\d{1,2}(?:[.,]\d+)?)$/);
      return m ? parseFloat(m[1].replace(',', '.')) : NaN;
    };

    const parseGradeCell = (cell) => {
      if (!cell) return NaN;
      const txt = (cell.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || /^[-\u2013\u2014]+$/.test(txt) || /звільнено|не\s+складено|незарах|немає/i.test(txt)) return NaN;
      const m = txt.match(/^(\d{1,3}(?:[.,]\d+)?)(?:\s*(?:[A-FА-ЕFX]|\/|\(|$))/i);
      return m ? parseFloat(m[1].replace(',', '.')) : NaN;
    };

    const colCache = new WeakMap();
    const subjectRows = [];
    rows.forEach((tr) => {
      const cells = [...tr.querySelectorAll('td')];
      const rowText = (tr.textContent || '').replace(/\s+/g, ' ').trim();
      const hasColspan = cells.some((td) => (parseInt(td.getAttribute('colspan') || '1', 10) || 1) > 1);
      if (hasColspan || cells.length < 4 || /^всього|обов.?язков|вибірков|дисципліни\s+не/i.test(rowText)) {
        return;
      }
      subjectRows.push(tr);

      const table = tr.closest('table');
      let cols = table ? colCache.get(table) : null;
      if (table && !cols) {
        cols = detectColumns(table);
        colCache.set(table, cols);
      }
      let credits = NaN;
      let score = NaN;
      let gradeText = '';

      if (cols && cols.creditsCol >= 0 && cells[cols.creditsCol]) {
        const v = parseCreditCell(cells[cols.creditsCol]);
        if (Number.isFinite(v) && v > 0 && v <= 60) credits = v;
      }
      if (cols && cols.scoreCol >= 0 && cells[cols.scoreCol]) {
        gradeText = (cells[cols.scoreCol].textContent || '').trim();
        const v = parseGradeCell(cells[cols.scoreCol]);
        if (Number.isFinite(v) && v >= 0 && v <= 100) score = v;
      }

      // Fallback only if headers were absent: inspect explicit grade/credit classes
      cells.forEach((td) => {
        const txt = (td.textContent || '').trim();
        if (/не\s+складено|незарах/i.test(txt)) td.classList.add('du-grade-muted');
        const cls = td.className || '';
        if (!Number.isFinite(credits) && /credit|ects/i.test(cls)) {
          const v = parseCreditCell(td);
          if (Number.isFinite(v) && v > 0 && v <= 60) credits = v;
        }
        if (!Number.isFinite(score) && /grade|score|point|mark|ball/i.test(cls)) {
          const v = parseGradeCell(td);
          if (Number.isFinite(v) && v >= 0 && v <= 100) score = v;
        }
      });

      const isExemptOrCredited = /звільнено|зараховано/i.test(gradeText) && !/незарах/i.test(gradeText);
      const isFail = tr.classList.contains('inp-row--fail') || /не\s+складено|незарах/i.test(gradeText) || (Number.isFinite(score) && score > 0 && score < 60);
      const isExam = /екзамен|іспит/i.test(rowText);
      const isCredit = /залік/i.test(rowText);
      const isPassed = (Number.isFinite(score) && score >= 60) || isExemptOrCredited;

      if (isFail) {
        tr.setAttribute('data-du-row-status', 'fail');
        failedCount += 1;
      } else if (isPassed) {
        tr.setAttribute('data-du-row-status', 'pass');
        passedCount += 1;
      } else {
        tr.setAttribute('data-du-row-status', 'ungraded');
      }

      tr.dataset.duCtrl = isExam ? 'exam' : (isCredit ? 'credit' : 'other');

      let ectsLetter = '';
      if (Number.isFinite(credits) && credits > 0) totalCredits += credits;
      if (Number.isFinite(score) && score > 0) {
        unweightedSum += score;
        unweightedCount += 1;
        if (score >= 90) { ects.A += 1; ectsLetter = 'A'; }
        else if (score >= 82) { ects.B += 1; ectsLetter = 'B'; }
        else if (score >= 74) { ects.C += 1; ectsLetter = 'C'; }
        else if (score >= 64) { ects.D += 1; ectsLetter = 'D'; }
        else if (score >= 60) { ects.E += 1; ectsLetter = 'E'; }
        else { ects.F += 1; ectsLetter = 'F'; }

        if (Number.isFinite(credits) && credits > 0) {
          weightedSum += score * credits;
          gradedCredits += credits;
          const nat5 = score >= 90 ? 5 : (score >= 74 ? 4 : (score >= 60 ? 3 : 2));
          weighted5Sum += nat5 * credits;
        }
      }
      if (ectsLetter) tr.dataset.duEcts = ectsLetter;
    });

    const hasWeighted = gradedCredits > 0;
    const hasAnyGrades = hasWeighted || unweightedCount > 0;
    const simpleAvg = unweightedCount ? (unweightedSum / unweightedCount) : 0;
    const gpa100 = hasWeighted ? (weightedSum / gradedCredits) : simpleAvg;
    const gpa5 = hasWeighted
      ? (weighted5Sum / gradedCredits)
      : (hasAnyGrades ? (gpa100 >= 90 ? 5.0 : (gpa100 >= 74 ? 4.0 : (gpa100 >= 60 ? 3.0 : 2.0))) : 0);

    const fmtCr = (n) => (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1));
    const ectsParts = [
      ['A', ects.A], ['B', ects.B], ['C', ects.C], ['D', ects.D], ['E', ects.E], ['F', ects.F]
    ].filter(([, count]) => count > 0).map(([k, count]) => `${k}: ${count}`);

    const gpaBar = document.createElement('div');
    gpaBar.className = 'du-gpa-bar du-gpa-bar--4';
    const statCards = [
      {
        label: hasWeighted ? 'Середній бал (за ECTS)' : 'Середній бал',
        value: hasAnyGrades ? `${gpa100.toFixed(2)} / 100` : '-',
        meta: `Простий середній: ${hasAnyGrades ? simpleAvg.toFixed(2) : '-'}`,
        tone: 'accent'
      },
      {
        label: 'GPA (5-бальна шкала)',
        value: hasAnyGrades ? `${gpa5.toFixed(2)} / 5.00` : '-',
        meta: `Оцінених дисциплін: ${unweightedCount}`,
        tone: 'green'
      },
      {
        label: 'Кредити ECTS',
        value: `${fmtCr(gradedCredits)} / ${fmtCr(totalCredits)}`,
        meta: 'Закрито з оцінкою / Усього в плані',
        tone: 'ink'
      },
      {
        label: 'Розподіл ECTS',
        value: ectsParts.length ? ectsParts.join(' · ') : '-',
        meta: `Всього предметів: ${subjectRows.length}`,
        tone: 'ects'
      }
    ];
    statCards.forEach((c) => {
      const card = document.createElement('div');
      card.className = `du-gpa-card du-gpa-card--${c.tone}`;
      card.innerHTML = '<span class="du-gpa-card__label"></span><strong class="du-gpa-card__value"></strong><span class="du-gpa-card__meta"></span>';
      card.children[0].textContent = c.label;
      card.children[1].textContent = c.value;
      card.children[2].textContent = c.meta;
      gpaBar.appendChild(card);
    });

    const tools = document.createElement('div');
    tools.className = 'du-plan-tools';
    const pillsWrap = document.createElement('div');
    pillsWrap.className = 'du-filter-pills';

    const FILTERS = [
      { id: 'all', label: 'Усі' },
      { id: 'exam', label: 'Екзамени' },
      { id: 'credit', label: 'Заліки' },
      { id: 'gradeA', label: 'Відмінно (A)' },
      { id: 'gradeDE', label: 'Задовільно (D/E)' },
      { id: 'ungraded', label: 'Без оцінки' }
    ];

    let activeFilter = 'all';
    let searchTerm = '';

    const searchInp = document.createElement('input');
    searchInp.type = 'search';
    searchInp.className = 'du-plan-search';
    searchInp.placeholder = 'Пошук дисципліни в індивідуальному плані...';

    const countEl = document.createElement('span');
    countEl.className = 'du-plan-count';
    countEl.textContent = `Показано: ${subjectRows.length}`;

    const applyFilters = () => {
      let shown = 0;
      subjectRows.forEach((tr) => {
        const status = tr.getAttribute('data-du-row-status') || 'ungraded';
        const ctrl = tr.dataset.duCtrl || 'other';
        const ectsCode = tr.dataset.duEcts || '';
        const text = (tr.textContent || '').toLowerCase();

        const matchesPill =
          activeFilter === 'all' ||
          activeFilter === status ||
          activeFilter === ctrl ||
          (activeFilter === 'gradeA' && ectsCode === 'A') ||
          (activeFilter === 'gradeDE' && (ectsCode === 'D' || ectsCode === 'E'));
        const matchesSearch = !searchTerm || text.includes(searchTerm);
        const visible = matchesPill && matchesSearch;
        tr.style.display = visible ? '' : 'none';
        if (visible) shown += 1;
      });
      countEl.textContent = `Показано: ${shown}`;
    };

    FILTERS.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'du-filter-pill';
      btn.textContent = f.label;
      btn.setAttribute('aria-pressed', String(f.id === 'all'));
      btn.addEventListener('click', () => {
        activeFilter = f.id;
        pillsWrap.querySelectorAll('.du-filter-pill').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        applyFilters();
      });
      pillsWrap.appendChild(btn);
    });

    searchInp.addEventListener('input', () => {
      searchTerm = searchInp.value.trim().toLowerCase();
      applyFilters();
    });

    tools.append(searchInp, pillsWrap, countEl);

    const anchor =
      wrap.querySelector('.du-inp-surface') ||
      wrap.querySelector('.du-inp-sign-bar') ||
      wrap.querySelector('.inp-view__header') ||
      wrap.firstElementChild;
    if (anchor) {
      anchor.insertAdjacentElement('afterend', tools);
      anchor.insertAdjacentElement('afterend', gpaBar);
    } else {
      wrap.prepend(gpaBar, tools);
    }
  };

  // =========================================================================
  // 8. Fee (/student/fee) & Electives (/student/elective-choice)
  // =========================================================================

  let feeObserver = null;
  let isEnhancingFee = false;
  const enhanceFeePage = () => {
    const page = document.querySelector('.sfee-page');
    if (!page) return;

    const markFeeNodes = () => {
      if (isEnhancingFee) return;
      isEnhancingFee = true;
      try {
        const head = page.querySelector('.sfee-head');
        const tabs = page.querySelector(':scope > .sfee-tabs');
        if (head && tabs && !head.contains(tabs)) {
          head.classList.add('du-sfee-head-row');
          head.appendChild(tabs);
        }

        page.querySelectorAll('.sfee-summary').forEach((sum) => {
          let isDebt = sum.classList.contains('sfee-summary--debt');
          const isExplicitClear = sum.classList.contains('sfee-summary--ok') ||
            sum.classList.contains('sfee-summary--paid') ||
            sum.classList.contains('sfee-summary--zero') ||
            sum.classList.contains('sfee-summary--overpay');
          if (!isDebt && !isExplicitClear) {
            const badgeText = (sum.querySelector('.sfee-summary__badge')?.textContent || '').trim();
            isDebt = /заборгованіст|борг/i.test(badgeText) && !/немає/i.test(badgeText);
          }
          sum.setAttribute('data-du-fee-state', isDebt ? 'debt' : 'clear');
        });

        page.querySelectorAll('.sfee-history__item').forEach((item) => {
          const amt = item.querySelector('.sfee-history__amount');
          const txt = (amt?.textContent || '').trim();
          const isPlusClass = item.classList.contains('sfee-history__item--pay') ||
            item.classList.contains('sfee-history__item--payment') ||
            amt?.classList.contains('sfee-history__amount--plus') ||
            amt?.classList.contains('sfee-history__amount--in');
          const isMinusClass = item.classList.contains('sfee-history__item--charge') ||
            amt?.classList.contains('sfee-history__amount--minus') ||
            amt?.classList.contains('sfee-history__amount--out');
          const plus = isPlusClass || (!isMinusClass && /^\+/.test(txt));
          item.setAttribute('data-du-history-kind', plus ? 'plus' : 'minus');
        });
      } finally {
        isEnhancingFee = false;
      }
    };

    markFeeNodes();
    if (!feeObserver) {
      feeObserver = new MutationObserver(markFeeNodes);
      feeObserver.observe(page, { childList: true, subtree: true });
    }
  };

  const enhanceElectivePage = () => {
    if (!/elective/i.test(window.location.pathname)) return;

    // 1. Wrap long algorithm explanation in a collapsible accordion
    document.querySelectorAll('.er-explanation, .site-content .alert-info').forEach((box) => {
      if (box.closest('.du-er-accordion') || (box.textContent || '').trim().length < 200) return;
      const details = document.createElement('details');
      details.className = 'du-er-accordion';
      const sum = document.createElement('summary');
      sum.textContent = 'Як спрацювали пріоритети?';
      const body = document.createElement('div');
      body.className = 'du-er-accordion__body';
      box.parentNode.insertBefore(details, box);
      body.appendChild(box);
      details.append(sum, body);
    });

    // 2. Group unboxed semester headings and detailed breakdown into clean rounded cards
    const allSemHeads = Array.from(document.querySelectorAll('.site-content h2, .site-content h3, .site-content h4, .site-content div, .site-content p')).filter((el) => {
      if (el.children.length > 1) return false;
      const t = (el.textContent || '').trim();
      return /^Семестр\s+\d/i.test(t) && t.length < 90;
    });

    // 2a. Wrap detailed breakdown ("Семестр N - детальний розбір") into one rounded .du-er-detail-card
    const detailHeads = allSemHeads.filter((el) => /детальн/i.test(el.textContent || '') && !el.closest('.du-er-detail-card'));
    if (detailHeads.length) {
      const firstDetail = detailHeads[0];
      const detailParent = firstDetail.parentNode;
      if (detailParent && !detailParent.classList.contains('du-er-detail-card')) {
        const detailCard = document.createElement('section');
        detailCard.className = 'du-er-detail-card';
        detailParent.insertBefore(detailCard, firstDetail);
        let cur = firstDetail;
        while (cur) {
          const next = cur.nextElementSibling;
          if (cur !== firstDetail && cur.matches('.er-status-section, .er-submitted, .er-need-section, details.du-er-accordion')) {
            break;
          }
          if (cur !== firstDetail && /Запис успішно завершено|Дякуємо! Ваш вибір/i.test(cur.textContent || '') && !cur.querySelector('.er-card')) {
            break;
          }
          detailCard.appendChild(cur);
          cur = next;
        }
      }
    }

    // 2b. Wrap top summary semesters if they aren't already inside .er-section or .du-er-sem-card
    const summaryHeads = allSemHeads.filter((el) => !/детальн/i.test(el.textContent || '') && !el.closest('.er-section, .du-er-sem-card, .du-er-detail-card'));
    if (summaryHeads.length) {
      summaryHeads.forEach((head) => {
        if (head.closest('.er-section, .du-er-sem-card')) return;
        const card = document.createElement('section');
        card.className = 'du-er-sem-card';
        head.parentNode.insertBefore(card, head);
        let cur = head;
        while (cur) {
          const next = cur.nextElementSibling;
          card.appendChild(cur);
          if (!next || summaryHeads.includes(next) || next.matches('details.du-er-accordion, .er-explanation, .er-status-section, .er-submitted, .du-er-detail-card, .alert, h2')) {
            break;
          }
          cur = next;
        }
      });
    }

    // 2c. Mark confirmation banners ("Дякуємо! Ваш вибір збережено" / "Запис успішно завершено") for guaranteed high-contrast text
    document.querySelectorAll('.er-submitted, .er-status-section').forEach((el) => {
      if (el.querySelector('.er-card') || el.parentElement?.closest('.du-er-confirm-banner, .er-submitted, .er-status-section')) return;
      el.classList.add('du-er-confirm-banner');
    });

    // 3. Restructure each .er-card into clean left (title + status pill) and right (label + square priority badge)
    document.querySelectorAll('.er-card').forEach((card) => {
      if (card.dataset.duErEnhanced === 'true') return;
      card.dataset.duErEnhanced = 'true';

      const fullText = (card.textContent || '').replace(/\s+/g, ' ').trim();
      const cls = card.className || '';
      let status = 'summary';
      if (/Призначено/i.test(fullText) || /\b(assigned|success|selected)\b/i.test(cls)) {
        status = 'assigned';
      } else if (/місткост|відхилено|недостатн/i.test(fullText) || /\b(full|danger|error|rejected)\b/i.test(cls)) {
        status = 'full';
      } else if (/Вичерпано норму|норму вибору|ліміт/i.test(fullText) || /\b(quota|limit|skipped|muted)\b/i.test(cls)) {
        status = 'quota';
      }
      card.dataset.duErStatus = status;

      // Find deepest leaf nodes for priority number, priority label, and status text
      const leaves = Array.from(card.querySelectorAll('*')).filter((el) => el.children.length === 0 && (el.textContent || '').trim().length > 0);
      let prioNumEl = null;
      let prioLabelEl = null;
      let statusEl = null;

      for (const el of leaves) {
        const t = (el.textContent || '').trim();
        if (!prioNumEl && /^\d{1,2}$/.test(t)) {
          prioNumEl = el;
        } else if (!prioLabelEl && /пріоритет/i.test(t) && t.length < 24) {
          prioLabelEl = el;
        } else if (!statusEl && /^(Призначено|Досягнуто максимальної місткості|Вичерпано норму вибору|Не призначено|Відхилено)/i.test(t)) {
          statusEl = el;
        }
      }

      if (!prioNumEl && !statusEl) return;

      const left = document.createElement('div');
      left.className = 'du-er-left';
      const right = document.createElement('div');
      right.className = 'du-er-right';

      if (prioLabelEl) {
        prioLabelEl.classList.add('du-er-prio-label');
        prioLabelEl.textContent = 'Пріоритет';
        right.appendChild(prioLabelEl);
      } else if (prioNumEl) {
        const lbl = document.createElement('span');
        lbl.className = 'du-er-prio-label';
        lbl.textContent = 'Пріоритет';
        right.appendChild(lbl);
      }

      if (prioNumEl) {
        prioNumEl.classList.add('du-er-prio-num');
        right.appendChild(prioNumEl);
      }

      if (statusEl) {
        statusEl.classList.add('du-er-status-pill');
      }

      // Move all remaining non-empty children (discipline title etc.) into left
      Array.from(card.childNodes).forEach((node) => {
        if (node === left || node === right) return;
        if (node.nodeType === 1) {
          // Prune empty wrappers left behind after extracting priority/status
          if (!(node.textContent || '').trim() && !node.querySelector('svg, img, i')) {
            node.remove();
            return;
          }
          if (node !== statusEl) left.appendChild(node);
        } else if (node.nodeType === 3 && (node.textContent || '').trim()) {
          const titleSpan = document.createElement('span');
          titleSpan.className = 'er-disc-name';
          titleSpan.textContent = node.textContent.trim();
          left.appendChild(titleSpan);
          node.remove();
        }
      });

      if (statusEl) {
        left.appendChild(statusEl);
      }

      card.append(left, right);
    });
  };

  const enhancePollPage = () => {
    const content = document.querySelector('.site-content');
    const isPoll = /poll|survey/i.test(window.location.pathname) ||
      Boolean(content && /Опитування є анонімним/i.test(content.textContent || ''));

    if (!isPoll || !content) {
      if (document.documentElement.getAttribute('data-du-page') === 'poll') {
        document.documentElement.removeAttribute('data-du-page');
      }
      return;
    }

    document.documentElement.setAttribute('data-du-page', 'poll');

    // 1. Hide redundant native banner title when .du-page-head already displays the exact survey title
    const duHead = content.querySelector('.du-page-head');
    if (duHead) {
      const duTitleText = (duHead.querySelector('.du-page-title')?.textContent || '').replace(/\s+/g, ' ').trim();
      const shortTitle = duTitleText.includes('|') ? duTitleText.split('|').slice(1).join('|').trim() : duTitleText;
      content.querySelectorAll('h1, h2, h3, h4, header, section, div, p, span').forEach((el) => {
        if (el.closest('.du-page-head') || el.querySelector('table, form, input, textarea, .du-page-head')) return;
        const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!t || t.length > 220) return;
        if (/^Опитування\s+щодо/i.test(t) || (shortTitle.length > 15 && t === shortTitle)) {
          let target = el;
          while (
            target.parentElement &&
            target.parentElement !== content &&
            !target.parentElement.querySelector('table, form, input, textarea, .du-page-head, .du-poll-info') &&
            (target.parentElement.textContent || '').replace(/\s+/g, ' ').trim() === t
          ) {
            target = target.parentElement;
          }
          target.classList.add('du-poll-dup-head');
          target.hidden = true;
          target.style.setProperty('display', 'none', 'important');
        }
      });
    }

    // 2. Mark anonymous info notice so it renders as a clean info bar
    content.querySelectorAll('div, p, .alert').forEach((el) => {
      if (el.querySelector('table, form, input, textarea')) return;
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (/Опитування є анонімним/i.test(t) && t.length < 220) {
        if (!el.parentElement?.closest('.du-poll-info')) {
          el.classList.add('du-poll-info');
        }
      }
    });

    // 3. Mark Roman-numeral section rows (I. Зміст..., II. Якість..., etc.)
    content.querySelectorAll('tr, div').forEach((row) => {
      if (row.tagName === 'TR') {
        const cells = row.querySelectorAll('th, td');
        if (cells.length === 1 && /^[IVX]+\.\s+/i.test((row.textContent || '').trim())) {
          row.classList.add('du-poll-sec-row');
        }
      } else if (row.children.length === 0 && /^[IVX]+\.\s+/i.test((row.textContent || '').trim()) && (row.textContent || '').trim().length < 120) {
        row.classList.add('du-poll-sec-row');
      }
    });

    // 4. Mark sticky/bottom progress & submit footer ("Відповідей ... Завершити")
    content.querySelectorAll('div, footer, section').forEach((el) => {
      if (el.querySelector('table, textarea')) return;
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (/Відповідей\s+\d+/i.test(t) && t.length < 400) {
        if (!el.parentElement?.closest('.du-poll-footer')) {
          el.classList.add('du-poll-footer');
        }
      }
    });

    // 5. Sync selected radio/checkbox cells (single element only to avoid double borders)
    const syncPollSelections = () => {
      content.querySelectorAll('.du-poll-selected').forEach((el) => el.classList.remove('du-poll-selected'));
      content.querySelectorAll('input[type="radio"]:checked, input[type="checkbox"]:checked').forEach((inp) => {
        const target = inp.closest('td, th') || inp.closest('label') || inp.parentElement;
        if (target && target !== content) target.classList.add('du-poll-selected');
      });
    };

    syncPollSelections();
    if (!content.dataset.duPollBound) {
      content.dataset.duPollBound = 'true';
      content.addEventListener('change', syncPollSelections, true);
      content.addEventListener('click', () => requestAnimationFrame(syncPollSelections), true);
    }

    // 6. On poll list cards, move "Період: DD.MM.YYYY - DD.MM.YYYY" right before the "Відкрито" status badge
    Array.from(content.querySelectorAll('div, p, span')).forEach((periodEl) => {
      if (periodEl.classList.contains('du-poll-period-pill') || periodEl.querySelector('a, button, table')) return;
      const pt = (periodEl.textContent || '').replace(/\s+/g, ' ').trim();
      if (!/^Період:\s*\d{2}\.\d{2}\.\d{4}/i.test(pt) || pt.length >= 60 || periodEl.children.length > 2) return;

      // Walk up to the innermost card container that holds this poll's status badge ("Відкрито" / "Завершено" / "Закрито")
      let card = periodEl.parentElement;
      let statusEl = null;
      while (card && card !== content) {
        const badges = Array.from(card.querySelectorAll('span, div, a, button')).filter((el) => {
          if (el.contains(periodEl) || periodEl.contains(el) || el.children.length > 1) return false;
          const st = (el.textContent || '').replace(/\s+/g, ' ').trim();
          return /^(Відкрито|Завершено|Закрито|Очікується)$/i.test(st);
        });
        if (badges.length === 1) {
          statusEl = badges[0];
          break;
        }
        card = card.parentElement;
      }

      if (!statusEl || !statusEl.parentElement) return;
      periodEl.classList.add('du-poll-period-pill');
      const rightGroup = document.createElement('div');
      rightGroup.className = 'du-poll-head-right';
      statusEl.parentElement.insertBefore(rightGroup, statusEl);
      rightGroup.append(periodEl, statusEl);
    });
  };

  // =========================================================================
  // 9. Login & Standalone Password Screen Enhancers
  // =========================================================================

  const enhanceLoginPage = () => {
    const login = document.querySelector('.site-login');
    if (!login || login.dataset.duEnhanced === 'true') return;
    login.dataset.duEnhanced = 'true';

    const brand = U?.current || { name: 'Житомирська політехніка', subtitle: 'Вхід до кабінету', monogram: '' };
    const head = document.createElement('div');
    head.className = 'du-login-head';

    const brandEl = document.createElement('div');
    brandEl.className = 'du-login-brand';
    const logo = document.createElement('span');
    logo.innerHTML = brand.monogram || '';
    const txt = document.createElement('div');
    txt.className = 'du-login-brand__text';
    txt.innerHTML = '<span class="du-login-brand__name"></span>';
    txt.firstChild.textContent = brand.name;
    brandEl.append(logo, txt);

    const themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'du-top-btn';
    const syncLoginThemeBtn = () => {
      const dark = document.documentElement.getAttribute('data-du-theme') === 'dark';
      themeBtn.innerHTML = `<span class="du-top-btn__icon">${dark ? uiIcon('sun') : uiIcon('moon')}</span>`;
      themeBtn.setAttribute('aria-label', dark ? 'Світла тема' : 'Темна тема');
    };
    syncLoginThemeBtn();
    themeBtn.addEventListener('click', () => {
      if (P && T?.computeTogglePatch) {
        P.save(T.computeTogglePatch(P.read()));
        syncLoginThemeBtn();
      }
    });

    head.append(brandEl, themeBtn);

    const form = login.querySelector('form');
    if (form && form.parentElement) {
      const formWrap = form.parentElement;
      formWrap.classList.add('du-login-form-col');

      const card = document.createElement('div');
      card.className = 'du-login-card';
      formWrap.insertBefore(card, form);
      card.append(head, form);

      // Hide any redundant native "Кабінет Здобувача" heading outside .du-login-card
      login.querySelectorAll('h1, h2, h3, h4, p, div, span').forEach((el) => {
        if (el.closest('.du-login-card') || el.querySelector('form, img, svg, .du-login-card')) return;
        const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (/^кабінет\s+здобувача$/i.test(t)) {
          el.hidden = true;
          el.style.setProperty('display', 'none', 'important');
        }
      });
    } else {
      login.prepend(head);
    }

    // Keep the colorful Digital University illustration intact (never invert it!)
    login.querySelectorAll('img, svg').forEach((el) => {
      if (!el.closest('.du-login-card')) {
        el.classList.add('du-login-art');
      }
    });
  };

  const enhanceChangePasswordPage = () => {
    if (!/change-password/i.test(window.location.pathname) || document.querySelector('aside.menu-aside')) return;
    if (document.querySelector('.du-standalone-bar')) return;

    const bar = document.createElement('div');
    bar.className = 'du-standalone-bar';

    const back = document.createElement('a');
    back.className = 'du-standalone-bar__back';
    back.href = '/student/session';
    back.innerHTML = `${uiIcon('arrowLeft')}<span>Повернутися до кабінету</span>`;

    bar.appendChild(back);
    (document.querySelector('.site-content, main, body') || document.body)?.prepend(bar);
  };

  // =========================================================================
  // 10. Global Spinner Taming, Early Shell Mount & Soft-Navigation Lifecycle
  // =========================================================================

  let spinnerTamed = false;
  const tameLoadingOverlay = () => {
    const overlay = document.getElementById('loading-indicator');
    if (!overlay || overlay.dataset.duTamed === 'true') return;
    overlay.dataset.duTamed = 'true';

    let initialDone = false;
    const sync = () => {
      const shown = overlay.style.display === 'flex';
      if (!shown) initialDone = true;
      overlay.toggleAttribute('data-du-allow', shown && initialDone);
    };
    sync();
    new MutationObserver(sync).observe(overlay, { attributes: true, attributeFilter: ['style'] });

    if (!spinnerTamed) {
      spinnerTamed = true;
      const allowNow = () => {
        const el = document.getElementById('loading-indicator');
        if (el) el.setAttribute('data-du-allow', '');
      };
      document.addEventListener('submit', allowNow, true);
    }
  };

  const enhanceReservePage = () => {
    const content = document.querySelector('.site-content');
    const headingText = (content?.querySelector('h1, .du-page-head .du-page-title')?.textContent || '').trim();
    const bodyText = (content?.textContent || '').slice(0, 1800);
    const isReserve =
      /reserv|rezerv|military/i.test(window.location.pathname) ||
      /резерв\+/i.test(headingText) ||
      /PDF із застосунку «Резерв\+»|Усі подані версії/i.test(bodyText);

    if (!isReserve) {
      if (document.documentElement.getAttribute('data-du-page') === 'reserve') {
        document.documentElement.removeAttribute('data-du-page');
      }
      return;
    }

    document.documentElement.setAttribute('data-du-page', 'reserve');
    if (!content) return;

    // Clear stale markers on re-run
    content.querySelectorAll('.du-reserve-card, .du-reserve-status, .du-reserve-pdf-btn').forEach((el) => {
      el.classList.remove('du-reserve-card', 'du-reserve-status', 'du-reserve-status--ok', 'du-reserve-status--err', 'du-reserve-status--warn', 'du-reserve-status--info', 'du-reserve-pdf-btn');
    });

    const isShellOrMeta = (el) =>
      el.matches('.du-topbar, .du-page-head, .alert, [role="alert"], script, style, link, h1');

    // Unwrap outer page wrapper(s) so we style each individual card instead of the whole page
    let root = content;
    for (let depth = 0; depth < 3; depth += 1) {
      const directBlocks = [...root.children].filter((el) => !isShellOrMeta(el));
      if (directBlocks.length === 1 && directBlocks[0].children.length >= 2 && !directBlocks[0].matches('form, table')) {
        root = directBlocks[0];
      } else {
        break;
      }
    }

    const statusRe = /(документ\s+(прийнято|відхилено|на\s+перевірці|не\s+подано|очікує)|розглянуто\s+\d|перевірено\s+\d)/i;
    [...root.children].forEach((el) => {
      if (isShellOrMeta(el)) return;
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!t) return;
      if (statusRe.test(t) && t.length < 280 && !el.querySelector('table, form, input[type="file"]')) {
        el.classList.add('du-reserve-status');
        if (/відхил|помилк|простроч|недійсн/i.test(t)) el.classList.add('du-reserve-status--err');
        else if (/перевірці|очіку|не\s+подано|відсутн/i.test(t)) el.classList.add('du-reserve-status--warn');
        else if (/прийнято|підтвердж|актуальн/i.test(t)) el.classList.add('du-reserve-status--ok');
        else el.classList.add('du-reserve-status--info');
      } else {
        el.classList.add('du-reserve-card');
      }
    });

    // Mark "Переглянути PDF" button explicitly (host may use a plain <a> without .btn)
    root.querySelectorAll('a, button').forEach((el) => {
      if (el.closest('.du-topbar, .du-page-head')) return;
      const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^переглянути\s+pdf$/i.test(t)) {
        el.classList.add('du-reserve-pdf-btn');
      }
    });

    // Mark inline status pills ("Прийнято", "Відхилено", "На перевірці")
    root.querySelectorAll('span, div, small').forEach((el) => {
      if (el.children.length > 0 || el.closest('.du-topbar, .du-page-head, .alert, [role="alert"]')) return;
      const t = (el.textContent || '').trim();
      if (!t || t.length > 28) return;
      if (/^(прийнято|підтверджено)$/i.test(t)) {
        el.classList.add('du-reserve-badge', 'du-reserve-badge--ok');
      } else if (/^(відхилено|помилка|недійсний)$/i.test(t)) {
        el.classList.add('du-reserve-badge', 'du-reserve-badge--err');
      } else if (/^(на\s+перевірці|очікує|нове|подано)$/i.test(t)) {
        el.classList.add('du-reserve-badge', 'du-reserve-badge--warn');
      }
    });
  };

  const enhancePages = () => {
    if (!isEnabled()) return;
    syncActiveSidebarLink();
    syncTopbar();
    applyEducationGuard();
    markProfilePhotoLoading();
    enhanceSchedulePage();
    enhanceSessionPage();
    enhanceIndividualPlanPage();
    enhanceFeePage();
    enhanceElectivePage();
    enhancePollPage();
    enhanceReservePage();
    enhanceLoginPage();
    enhanceChangePasswordPage();
  };

  let shellBuilt = false;
  const buildShell = () => {
    if (shellBuilt || !isEnabled()) return;
    try {
      enhanceSidebar();
      const aside = document.querySelector('aside.menu-aside');
      if (!aside || aside.dataset.duEnhanced !== 'true') return;
      mountTopbar();
      ensurePageHeader();
      shellBuilt = true;
      document.documentElement.setAttribute('data-du-shell-ready', '1');
    } catch (err) {
      console.error('[DU Studio] Early shell build failed', err);
      const aside = document.querySelector('aside.menu-aside');
      if (aside) delete aside.dataset.duEnhanced;
    }
  };

  // Wait until sidebar links and user card exist before mounting early shell
  const shellReadyInDom = () => Boolean(
    document.querySelector('aside.menu-aside .menu-link') &&
    document.querySelector('aside.menu-aside .user-card') &&
    document.querySelector('.site-index .site-content')
  );

  const refreshAfterSoftNavigation = () => {
    if (!isEnabled()) return;
    scheduleObserver?.disconnect();
    sessionObserver?.disconnect();
    feeObserver?.disconnect();
    scheduleObserver = null;
    sessionObserver = null;
    feeObserver = null;
    mountTopbar();
    ensurePageHeader();
    dropRedundantInjectedHeader();
    enhancePages();
  };

  const init = () => {
    if (!isEnabled()) return;
    buildShell();
    // Failsafe if page is login / standalone screen with no sidebar
    if (!document.querySelector('aside.menu-aside') && !document.documentElement.hasAttribute('data-du-shell-ready')) {
      document.documentElement.setAttribute('data-du-shell-ready', '1');
    }
    dropRedundantInjectedHeader();
    tameLoadingOverlay();
    enhancePages();
    checkUpdateNotice();

    window.__DU_APP__ = {
      refresh: refreshAfterSoftNavigation,
      openSearch: openCommandPalette
    };
  };

  document.addEventListener('du:prefs-changed', () => {
    if (!isEnabled()) return;
    syncTopbar();
  });

  document.addEventListener('du:soft-navigated', () => refreshAfterSoftNavigation());

  if (document.readyState === 'loading') {
    if (shellReadyInDom()) {
      buildShell();
    } else {
      const earlyWatcher = new MutationObserver(() => {
        if (!shellReadyInDom()) return;
        earlyWatcher.disconnect();
        buildShell();
      });
      earlyWatcher.observe(document.documentElement, { childList: true, subtree: true });
      document.addEventListener('DOMContentLoaded', () => earlyWatcher.disconnect(), { once: true });
    }
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
