(() => {
  const wrapIcon = (paths, size = 18) =>
    `<svg class="du-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${paths}</svg>`;

  const makeCrest = (label, bgColor, accentColor) =>
    `<svg class="du-crest-svg" width="30" height="30" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="128" height="128" rx="26" fill="${bgColor}"/>
      <rect x="6" y="6" width="116" height="116" rx="20" stroke="${accentColor}" stroke-opacity="0.72" stroke-width="6"/>
      <text x="64" y="77" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, system-ui, sans-serif" font-size="38" font-weight="800" letter-spacing="1.5">${label}</text>
    </svg>`;

  const UNIVERSITIES = {
    ztu: {
      id: 'ztu',
      hosts: ['cabinet.ztu.edu.ua', 'newcabinet.ztu.edu.ua'],
      origin: 'https://cabinet.ztu.edu.ua',
      name: 'Житомирська політехніка',
      shortName: 'ЖП',
      subtitle: 'Кабінет здобувача',
      monogram: makeCrest('ZTU', '#1E3A78', '#EE781C')
    },
    kai: {
      id: 'kai',
      hosts: ['cabinet.kai.edu.ua'],
      origin: 'https://cabinet.kai.edu.ua',
      name: 'Київський авіаційний інститут',
      shortName: 'КАІ',
      subtitle: 'Кабінет здобувача',
      monogram: makeCrest('КАІ', '#173A80', '#38BDF8')
    },
    nau: {
      id: 'nau',
      hosts: ['cabinet.nau.edu.ua'],
      origin: 'https://cabinet.nau.edu.ua',
      name: 'Національний авіаційний університет',
      shortName: 'НАУ',
      subtitle: 'Кабінет здобувача',
      monogram: makeCrest('НАУ', '#1B365D', '#818CF8')
    }
  };

  const ROUTE_ICONS = {
    '/student/session': wrapIcon('<path d="M4 19h16M7 15v-4M12 15V7M17 15v-6"/>'),
    '/student/schedule': wrapIcon('<rect x="3" y="4" width="18" height="17"/><path d="M8 2v4M16 2v4M3 9h18M8 14h3M13 14h3M8 18h3"/>'),
    '/student/session-schedule': wrapIcon('<rect x="3" y="4" width="18" height="17"/><path d="M8 2v4M16 2v4M3 9h18"/><circle cx="15" cy="15" r="3"/><path d="M15 13.5V15l1 1"/>'),
    '/student/qualification-work': wrapIcon('<path d="M2 9l10-5 10 5-10 5-10-5z"/><path d="M6 11.5V17c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5"/><path d="M22 9v6"/>'),
    '/student/elective-choice': wrapIcon('<path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5L12 21l9-4.5"/>'),
    '/student/individual-plan': wrapIcon('<path d="M4 5h16M4 10h16M4 15h10M4 20h10M17 15l2 2 3-4"/>'),
    '/student/poll': wrapIcon('<path d="M4 4h16v12H9l-5 4V4z"/><path d="M8 9h8M8 12.5h5"/>'),
    '/student/bypass-sheet': wrapIcon('<path d="M9 6h11M9 12h11M9 18h11M4 6l1.5 1.5L7.5 5M4 12l1.5 1.5L7.5 11M4 18h2"/>'),
    '/student/financial-documents': wrapIcon('<path d="M3 10h18M5 10v8M10 10v8M14 10v8M19 10v8M2 18h20M12 3l9 5H3l9-5z"/>'),
    '/student/fee': wrapIcon('<rect x="2" y="5" width="20" height="14"/><path d="M2 10h20M16 14h2"/>'),
    '/student/contract': wrapIcon('<path d="M6 2h9l5 5v15H6V2z"/><path d="M14 2v6h6M9 12h6M9 16h4"/>'),
    '/student/acknowledgement': wrapIcon('<path d="M4 4h16v16H4V4z"/><path d="M8 12l3 3 5-6"/>'),
    '/student/student/personal-info': wrapIcon('<rect x="3" y="4" width="18" height="16"/><circle cx="9" cy="10" r="2.2"/><path d="M6 16c.6-1.8 2-2.6 3-2.6s2.4.8 3 2.6M14 9h4M14 13h4"/>'),
    '/student/name-transliteration': wrapIcon('<path d="M3 6h10M8 4v2M4 15c2.5-1.5 4.5-4.5 5.5-9M5.5 9c1 2.2 2.4 4.2 4.5 5.5"/><path d="M13 19l4-10 4 10M14.5 16h5"/>'),
    '/student/settings': wrapIcon('<rect x="3" y="4" width="18" height="16"/><circle cx="12" cy="10" r="2.5"/><path d="M7.5 17.5c1-2.2 2.6-3.3 4.5-3.3s3.5 1.1 4.5 3.3"/>'),
    '/site/change-password': wrapIcon('<rect x="4" y="10" width="16" height="11"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/>')
  };

  const ROUTE_ALIASES = {
    '/student/profile': '/student/student/personal-info',
    '/student/transliteration': '/student/name-transliteration'
  };

  const UI_ICONS = {
    search: wrapIcon('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', 16),
    sun: wrapIcon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', 17),
    moon: wrapIcon('<path d="M20 14.5A8 8 0 0 1 9.5 4 7 7 0 1 0 20 14.5z"/>', 17),
    menu: wrapIcon('<path d="M3 6h18M3 12h18M3 18h18"/>', 18),
    close: wrapIcon('<path d="M5 5l14 14M19 5L5 19"/>', 17),
    collapse: wrapIcon('<path d="M15 4v16M9 8l-4 4 4 4"/>', 17),
    expand: wrapIcon('<path d="M9 4v16M15 8l4 4-4 4"/>', 17),
    logout: wrapIcon('<path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9"/>', 17),
    group: wrapIcon('<circle cx="9" cy="8" r="3"/><path d="M3 19c.6-3 2.8-4.5 6-4.5s5.4 1.5 6 4.5"/><circle cx="17" cy="9" r="2.2"/><path d="M17 14.5c2 0 3.6 1 4 3.5"/>', 16),
    eye: wrapIcon('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', 15),
    eyeOff: wrapIcon('<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>', 15),
    arrowLeft: wrapIcon('<path d="M19 12H5M11 6l-6 6 6 6"/>', 16),
    palette: wrapIcon('<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.2" fill="currentColor"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="10" r="1.2" fill="currentColor"/><circle cx="15" cy="14.5" r="1.4" fill="currentColor"/>', 17),
    clock: wrapIcon('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', 16),
    sparkles: wrapIcon('<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z"/>', 16),
    calculator: wrapIcon('<rect x="4" y="2" width="16" height="20"/><path d="M8 6h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M16 15v4M8 19h2M12 19h2"/>', 16),
    fallback: wrapIcon('<rect x="4" y="4" width="16" height="16"/><path d="M9 12h6"/>', 18)
  };

  const resolveByHost = (hostname) => {
    const h = String(hostname || (typeof window !== 'undefined' ? window.location?.hostname : '') || '').toLowerCase();
    for (const uni of Object.values(UNIVERSITIES)) {
      if (uni.hosts.includes(h)) return uni;
    }
    return UNIVERSITIES.ztu;
  };

  const current = resolveByHost();

  const forRoute = (href) => {
    if (!href) return UI_ICONS.fallback;
    try {
      const url = new URL(href, 'https://localhost');
      const clean = url.pathname.replace(/\/+$/, '');
      const resolved = ROUTE_ALIASES[clean] || clean;
      return ROUTE_ICONS[resolved] || UI_ICONS.fallback;
    } catch {
      const clean = String(href).split('?')[0].replace(/\/+$/, '');
      return ROUTE_ICONS[ROUTE_ALIASES[clean] || clean] || UI_ICONS.fallback;
    }
  };

  window.__DU_UNIVERSITIES__ = {
    UNIVERSITIES,
    current,
    resolveByHost,
    ui: UI_ICONS,
    forRoute,
    monograms: {
      ztu: UNIVERSITIES.ztu.monogram,
      kai: UNIVERSITIES.kai.monogram,
      nau: UNIVERSITIES.nau.monogram
    }
  };
})();
