(() => {
  'use strict';

  const makeSvg = (inner, size = 18) =>
    `<svg class="du-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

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

  // Original rounded vector icon set authored for Digital University Studio
  const ROUTE_ICONS = {
    '/student/session': makeSvg('<line x1="5" y1="20" x2="19" y2="20"/><rect x="6" y="12" width="3" height="5" rx="1"/><rect x="10.5" y="7" width="3" height="10" rx="1"/><rect x="15" y="10" width="3" height="7" rx="1"/>'),
    '/student/schedule': makeSvg('<rect x="3" y="5" width="18" height="16" rx="2.5"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/><line x1="3" y1="10" x2="21" y2="10"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="12" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/>'),
    '/student/session-schedule': makeSvg('<rect x="3" y="5" width="15" height="15" rx="2.5"/><line x1="7" y1="3" x2="7" y2="6.5"/><line x1="14" y1="3" x2="14" y2="6.5"/><line x1="3" y1="9.5" x2="18" y2="9.5"/><circle cx="16.5" cy="16.5" r="4"/><polyline points="16.5 14.5 16.5 16.5 18 17.5"/>'),
    '/student/qualification-work': makeSvg('<polygon points="12 4 21 8.5 12 13 3 8.5 12 4"/><polyline points="6.5 10.8 6.5 16.2 12 19 17.5 16.2 17.5 10.8"/><line x1="21" y1="9" x2="21" y2="14.5"/>'),
    '/student/elective-choice': makeSvg('<polygon points="12 3.5 20 7.5 12 11.5 4 7.5 12 3.5"/><polyline points="4 12 12 16 20 12"/><polyline points="4 16.5 12 20.5 20 16.5"/>'),
    '/student/individual-plan': makeSvg('<rect x="4" y="3.5" width="16" height="17" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/><polyline points="14.5 16 16 17.5 18.5 14.5"/>'),
    '/student/poll': makeSvg('<rect x="3.5" y="4.5" width="17" height="12" rx="2.5"/><polyline points="8 16.5 6 20 11 16.5"/><line x1="7.5" y1="9" x2="16.5" y2="9"/><line x1="7.5" y1="12.5" x2="13.5" y2="12.5"/>'),
    '/student/bypass-sheet': makeSvg('<polyline points="4.5 7 6 8.5 8.5 5.5"/><line x1="11" y1="7" x2="19.5" y2="7"/><polyline points="4.5 12.5 6 14 8.5 11"/><line x1="11" y1="12.5" x2="19.5" y2="12.5"/><circle cx="6" cy="18" r="1.2"/><line x1="11" y1="18" x2="19.5" y2="18"/>'),
    '/student/financial-documents': makeSvg('<polygon points="12 3.5 20.5 8 3.5 8 12 3.5"/><line x1="5.5" y1="10.5" x2="5.5" y2="17.5"/><line x1="10" y1="10.5" x2="10" y2="17.5"/><line x1="14" y1="10.5" x2="14" y2="17.5"/><line x1="18.5" y1="10.5" x2="18.5" y2="17.5"/><line x1="3" y1="19.5" x2="21" y2="19.5"/>'),
    '/student/fee': makeSvg('<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><line x1="2.5" y1="10" x2="21.5" y2="10"/><line x1="15.5" y1="14.5" x2="18.5" y2="14.5"/>'),
    '/student/contract': makeSvg('<polygon points="6 3 14.5 3 19 7.5 19 21 6 21 6 3"/><polyline points="14 3 14 8 19 8"/><line x1="9" y1="12.5" x2="15.5" y2="12.5"/><line x1="9" y1="16" x2="13.5" y2="16"/>'),
    '/student/acknowledgement': makeSvg('<rect x="4" y="4" width="16" height="16" rx="3"/><polyline points="8.5 12.2 11 14.8 16 9.5"/>'),
    '/student/student/personal-info': makeSvg('<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="9" cy="10.2" r="2.2"/><line x1="14" y1="9.5" x2="18" y2="9.5"/><line x1="14" y1="13" x2="17.5" y2="13"/><polyline points="6 16.2 7.5 14.5 10.5 14.5 12 16.2"/>'),
    '/student/name-transliteration': makeSvg('<line x1="4" y1="6.5" x2="11.5" y2="6.5"/><line x1="7.8" y1="4.5" x2="7.8" y2="6.5"/><polyline points="5 15 8 11 10 6.5"/><line x1="6.2" y1="9.8" x2="10.2" y2="14.2"/><polyline points="13.5 19 17 10 20.5 19"/><line x1="14.8" y1="16" x2="19.2" y2="16"/>'),
    '/student/settings': makeSvg('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="12" cy="10" r="2.6"/><polyline points="7.5 17 9.5 14.8 14.5 14.8 16.5 17"/>'),
    '/site/change-password': makeSvg('<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><polyline points="8.5 10.5 8.5 7 10 5 14 5 15.5 7 15.5 10.5"/><circle cx="12" cy="15.5" r="1.2"/>')
  };

  const ROUTE_ALIASES = {
    '/student/profile': '/student/student/personal-info',
    '/student/transliteration': '/student/name-transliteration'
  };

  const UI_ICONS = {
    search: makeSvg('<circle cx="10.5" cy="10.5" r="6.5"/><line x1="15.5" y1="15.5" x2="20" y2="20"/>', 16),
    sun: makeSvg('<circle cx="12" cy="12" r="4"/><line x1="12" y1="2.5" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="21.5" y2="12"/><line x1="5.2" y1="5.2" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="18.8" y2="18.8"/><line x1="18.8" y1="5.2" x2="17.3" y2="6.7"/><line x1="6.7" y1="17.3" x2="5.2" y2="18.8"/>', 17),
    moon: makeSvg('<path d="M19.5 14.8A7.8 7.8 0 0 1 9.2 4.5a7.2 7.2 0 1 0 10.3 10.3Z"/>', 17),
    menu: makeSvg('<line x1="3.5" y1="6.5" x2="20.5" y2="6.5"/><line x1="3.5" y1="12" x2="20.5" y2="12"/><line x1="3.5" y1="17.5" x2="20.5" y2="17.5"/>', 18),
    close: makeSvg('<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>', 17),
    collapse: makeSvg('<line x1="16" y1="4.5" x2="16" y2="19.5"/><polyline points="10.5 8 6.5 12 10.5 16"/>', 17),
    expand: makeSvg('<line x1="8" y1="4.5" x2="8" y2="19.5"/><polyline points="13.5 8 17.5 12 13.5 16"/>', 17),
    logout: makeSvg('<polyline points="9.5 20 5 20 5 4 9.5 4"/><polyline points="15.5 16.5 20 12 15.5 7.5"/><line x1="20" y1="12" x2="9.5" y2="12"/>', 17),
    group: makeSvg('<circle cx="9" cy="8.2" r="2.8"/><polyline points="4 18.5 6 15 12 15 14 18.5"/><circle cx="16.8" cy="9.2" r="2"/><polyline points="16.5 15 19.2 15 20.5 18"/>', 16),
    eye: makeSvg('<ellipse cx="12" cy="12" rx="9" ry="5.5"/><circle cx="12" cy="12" r="2.5"/>', 15),
    eyeOff: makeSvg('<ellipse cx="12" cy="12" rx="9" ry="5.5"/><line x1="4" y1="4" x2="20" y2="20"/>', 15),
    arrowLeft: makeSvg('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="10.5 6.5 5 12 10.5 17.5"/>', 16),
    palette: makeSvg('<circle cx="12" cy="12" r="8.8"/><circle cx="8.5" cy="10" r="1.2" fill="currentColor"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="10" r="1.2" fill="currentColor"/><circle cx="15" cy="14.8" r="1.3" fill="currentColor"/>', 17),
    clock: makeSvg('<circle cx="12" cy="12" r="8.2"/><polyline points="12 7.8 12 12 15.2 13.8"/>', 16),
    sparkles: makeSvg('<polygon points="12 3.5 13.8 9.2 19.5 11 13.8 12.8 12 18.5 10.2 12.8 4.5 11 10.2 9.2 12 3.5"/>', 16),
    calculator: makeSvg('<rect x="4.5" y="2.5" width="15" height="19" rx="2"/><line x1="8" y1="6.5" x2="16" y2="6.5"/><circle cx="8.5" cy="11.5" r="0.8"/><circle cx="12" cy="11.5" r="0.8"/><circle cx="15.5" cy="11.5" r="0.8"/><circle cx="8.5" cy="15.5" r="0.8"/><circle cx="12" cy="15.5" r="0.8"/><line x1="15.5" y1="15" x2="15.5" y2="18.5"/>', 16),
    shieldPlus: makeSvg('<path d="M12 3L5 6v5.5c0 4.6 3 8.4 7 9.5 4-1.1 7-4.9 7-9.5V6l-7-3z"/><line x1="12" y1="9" x2="12" y2="15"/><line x1="9" y1="12" x2="15" y2="12"/>', 18),
    fallback: makeSvg('<rect x="4.5" y="4.5" width="15" height="15" rx="2.5"/><line x1="9" y1="12" x2="15" y2="12"/>', 18)
  };

  const resolveByHost = (hostname) => {
    const h = String(hostname || (typeof window !== 'undefined' ? window.location?.hostname : '') || '').toLowerCase();
    for (const uni of Object.values(UNIVERSITIES)) {
      if (uni.hosts.includes(h)) return uni;
    }
    return UNIVERSITIES.ztu;
  };

  const current = resolveByHost();
  const brand = { ...current, crest: current.monogram };

  const forRoute = (href) => {
    if (!href) return UI_ICONS.fallback;
    try {
      const url = new URL(href, 'https://localhost');
      const clean = url.pathname.replace(/\/+$/, '');
      const resolved = ROUTE_ALIASES[clean] || clean;
      if (ROUTE_ICONS[resolved]) return ROUTE_ICONS[resolved];
      if (/reserv|rezerv|military/i.test(resolved)) return UI_ICONS.shieldPlus;
      return UI_ICONS.fallback;
    } catch {
      const clean = String(href).split('?')[0].replace(/\/+$/, '');
      const resolved = ROUTE_ALIASES[clean] || clean;
      if (ROUTE_ICONS[resolved]) return ROUTE_ICONS[resolved];
      if (/reserv|rezerv|military/i.test(resolved)) return UI_ICONS.shieldPlus;
      return UI_ICONS.fallback;
    }
  };

  const monograms = {
    ztu: UNIVERSITIES.ztu.monogram,
    kai: UNIVERSITIES.kai.monogram,
    nau: UNIVERSITIES.nau.monogram
  };

  window.__DU_UNIVERSITIES__ = {
    UNIVERSITIES,
    current,
    brand,
    crest: current.monogram,
    crests: monograms,
    resolveByHost,
    ui: UI_ICONS,
    forRoute,
    monograms
  };
})();
