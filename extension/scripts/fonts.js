(() => {
  'use strict';
  if (document.getElementById('du-local-fonts')) return;

  const W = window.__DU_WEBEXT__;
  const embedded = window.__DU_FONT_URLS__ || null;

  const ranges = {
    'cyrillic-ext': 'U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F',
    'cyrillic': 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    'latin-ext': 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF',
    'latin': 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
  };

  const families = [
    { family: 'Montserrat', prefix: 'montserrat', subsets: ['cyrillic-ext', 'cyrillic', 'latin-ext', 'latin'], useEmbedded: true },
    { family: 'Nunito', prefix: 'nunito', subsets: ['cyrillic', 'latin'], useEmbedded: false },
    { family: 'Comfortaa', prefix: 'comfortaa', subsets: ['cyrillic', 'latin'], useEmbedded: false },
    { family: 'JetBrains Mono', prefix: 'jetbrains-mono', subsets: ['cyrillic', 'latin'], useEmbedded: false }
  ];

  const getUrl = (fam, subset) => {
    if (fam.useEmbedded && embedded && embedded[subset]) return embedded[subset];
    return W?.getURL?.(`fonts/${fam.prefix}-${subset}.woff2`) || '';
  };

  const rules = [];
  families.forEach((fam) => {
    fam.subsets.forEach((sub) => {
      const url = getUrl(fam, sub);
      if (!url) return;
      rules.push(`@font-face{font-family:"${fam.family}";font-style:normal;font-weight:400 700;font-display:swap;src:url("${url}") format("woff2");unicode-range:${ranges[sub]};}`);
    });
  });

  if (!rules.length) return;
  const style = document.createElement('style');
  style.id = 'du-local-fonts';
  style.textContent = rules.join('\n');
  (document.head || document.documentElement).appendChild(style);
})();
