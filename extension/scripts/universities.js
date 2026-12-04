(() => {
  const makeMonogram = (letters, accentHex) => `
    <svg viewBox="0 0 40 40" width="32" height="32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="10" fill="rgba(255,255,255,0.08)" stroke="${accentHex}" stroke-width="2"/>
      <text x="20" y="24.5" text-anchor="middle" fill="#FFFFFF" font-family="Montserrat, system-ui, sans-serif" font-size="11.5" font-weight="800" letter-spacing="0.4">${letters}</text>
    </svg>
  `.trim();

  const UNIVERSITIES = {
    ztu: {
      id: 'ztu',
      hosts: ['cabinet.ztu.edu.ua', 'newcabinet.ztu.edu.ua'],
      origin: 'https://cabinet.ztu.edu.ua',
      name: 'Житомирська політехніка',
      shortName: 'ЖП / ZTU',
      subtitle: 'Кабінет здобувача',
      monogram: makeMonogram('ZTU', '#38BDF8')
    },
    kai: {
      id: 'kai',
      hosts: ['cabinet.kai.edu.ua'],
      origin: 'https://cabinet.kai.edu.ua',
      name: 'Київський авіаційний інститут',
      shortName: 'КАІ',
      subtitle: 'Кабінет здобувача',
      monogram: makeMonogram('КАІ', '#38BDF8')
    },
    nau: {
      id: 'nau',
      hosts: ['cabinet.nau.edu.ua'],
      origin: 'https://cabinet.nau.edu.ua',
      name: 'Національний авіаційний університет',
      shortName: 'НАУ',
      subtitle: 'Кабінет здобувача',
      monogram: makeMonogram('НАУ', '#818CF8')
    }
  };

  const resolveByHost = (hostname) => {
    const h = String(hostname || (typeof window !== 'undefined' ? window.location?.hostname : '') || '').toLowerCase();
    for (const uni of Object.values(UNIVERSITIES)) {
      if (uni.hosts.includes(h)) return uni;
    }
    return UNIVERSITIES.ztu;
  };

  const current = resolveByHost();

  window.__DU_UNIVERSITIES__ = {
    UNIVERSITIES,
    current,
    resolveByHost,
    monograms: {
      ztu: UNIVERSITIES.ztu.monogram,
      kai: UNIVERSITIES.kai.monogram,
      nau: UNIVERSITIES.nau.monogram
    }
  };
})();
