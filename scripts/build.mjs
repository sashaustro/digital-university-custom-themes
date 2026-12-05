#!/usr/bin/env node
/**
 * Digital University Studio — Zero-dependency Browser Package Builder
 * Outputs Chromium (.zip), Firefox (.xpi), Safari (.zip), Userscript (.user.js),
 * updates.json, and SHA256SUMS.txt into dist/.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'extension');
const DIST = path.join(ROOT, 'dist');
const REPO_SLUG = 'sashaustro/digital-university-custom-themes';
const FIREFOX_ID = 'du-studio@sashaustro.dev';

const baseManifest = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
const VERSION = baseManifest.version || '1.0.0';

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const writeZip = (dirPath, outFile) => {
  const entries = [];
  const walk = (cur, rel = '') => {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(cur, entry.name);
      const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(full, nextRel);
      else entries.push({ name: nextRel, data: fs.readFileSync(full) });
    }
  };
  walk(dirPath);

  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const item of entries) {
    const nameBuf = Buffer.from(item.name, 'utf8');
    const raw = item.data;
    const deflated = zlib.deflateRawSync(raw, { level: 9 });
    const useDeflate = deflated.length < raw.length;
    const payload = useDeflate ? deflated : raw;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(raw);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(0x5421, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(payload.length, 18);
    lh.writeUInt32LE(raw.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    localParts.push(lh, nameBuf, payload);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(0x5421, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(payload.length, 20);
    ch.writeUInt32LE(raw.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt32LE(offset, 42);
    centralParts.push(ch, nameBuf);

    offset += lh.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);

  fs.writeFileSync(outFile, Buffer.concat([...localParts, centralDir, eocd]));
};

const stageTree = (destDir, mutate) => {
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.cpSync(SRC, destDir, { recursive: true });
  const m = structuredClone(baseManifest);
  mutate(m);
  fs.writeFileSync(path.join(destDir, 'manifest.json'), JSON.stringify(m, null, 2) + '\n', 'utf8');
};

fs.mkdirSync(DIST, { recursive: true });

// 1. Chromium
const chromiumDir = path.join(DIST, 'chromium');
stageTree(chromiumDir, (m) => {
  delete m.browser_specific_settings;
  if (fs.existsSync(path.join(SRC, 'scripts', 'background.js'))) {
    m.background = { service_worker: 'scripts/background.js' };
  }
});
const chromiumZip = path.join(DIST, `du-studio-chromium-v${VERSION}.zip`);
writeZip(chromiumDir, chromiumZip);

// 2. Firefox
const firefoxDir = path.join(DIST, 'firefox');
stageTree(firefoxDir, (m) => {
  if (fs.existsSync(path.join(SRC, 'scripts', 'background.js'))) {
    m.background = { scripts: ['scripts/webext.js', 'scripts/background.js'] };
  }
  m.browser_specific_settings = {
    gecko: {
      id: FIREFOX_ID,
      strict_min_version: '109.0',
      update_url: `https://raw.githubusercontent.com/${REPO_SLUG}/main/updates.json`
    },
    gecko_android: { strict_min_version: '120.0' }
  };
});
const firefoxXpi = path.join(DIST, `du-studio-firefox-v${VERSION}.xpi`);
writeZip(firefoxDir, firefoxXpi);

// Self-hosted Firefox updates.json
const updatesManifest = {
  addons: {
    [FIREFOX_ID]: {
      updates: [
        {
          version: VERSION,
          update_link: `https://github.com/${REPO_SLUG}/releases/download/v${VERSION}/du-studio-firefox-v${VERSION}.xpi`
        }
      ]
    }
  }
};
fs.writeFileSync(path.join(ROOT, 'updates.json'), JSON.stringify(updatesManifest, null, 2) + '\n', 'utf8');

// 3. Safari Web Extension
const safariDir = path.join(DIST, 'safari');
stageTree(safariDir, (m) => {
  delete m.browser_specific_settings;
  if (fs.existsSync(path.join(SRC, 'scripts', 'background.js'))) {
    m.background = { scripts: ['scripts/webext.js', 'scripts/background.js'], persistent: false };
  }
});
const safariZip = path.join(DIST, `du-studio-safari-v${VERSION}.zip`);
writeZip(safariDir, safariZip);

// 4. Universal Userscript (.user.js)
const readIf = (rel) => {
  const full = path.join(SRC, rel);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
};

const cssBundle = ['styles/tokens.css', 'styles/layout.css', 'styles/pages.css', 'styles/studio.css']
  .map(readIf)
  .filter(Boolean)
  .join('\n\n');

const startScripts = ['scripts/webext.js', 'scripts/fonts.js', 'scripts/universities.js', 'scripts/themes.js', 'scripts/theme-boot.js', 'scripts/app.js']
  .map(readIf)
  .filter(Boolean)
  .join('\n\n');

const endScripts = ['scripts/router.js', 'scripts/studio.js']
  .map(readIf)
  .filter(Boolean)
  .join('\n\n');

const fontUrls = Object.fromEntries(['cyrillic', 'cyrillic-ext', 'latin'].filter((s) => fs.existsSync(path.join(SRC, 'fonts', `montserrat-${s}.woff2`))).map((subset) => [
  subset,
  'data:font/woff2;base64,' + fs.readFileSync(path.join(SRC, 'fonts', `montserrat-${subset}.woff2`)).toString('base64')
]));

const userscript = `// ==UserScript==
// @name         Digital University Studio
// @namespace    https://t.me/sashaustro
// @version      ${VERSION}
// @description  Студія тем (40+ пресетів, Canvas FX, 2K-шпалери) та інструменти студента для кабінетів українських університетів (ZTU, КАІ, НАУ).
// @author       @sashaustro
// @match        https://cabinet.ztu.edu.ua/*
// @match        https://newcabinet.ztu.edu.ua/*
// @match        https://cabinet.kai.edu.ua/*
// @match        https://cabinet.nau.edu.ua/*
// @updateURL    https://github.com/${REPO_SLUG}/releases/latest/download/du-studio.user.js
// @downloadURL  https://github.com/${REPO_SLUG}/releases/latest/download/du-studio.user.js
// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  window.__DU_VERSION__ = ${JSON.stringify(VERSION)};
  const DU_CSS = ${JSON.stringify(cssBundle)};

  const injectStyles = () => {
    if (!DU_CSS || document.getElementById('du-userscript-styles')) return;
    const style = document.createElement('style');
    style.id = 'du-userscript-styles';
    style.textContent = DU_CSS;
    (document.head || document.documentElement).appendChild(style);
  };

  injectStyles();

  window.__DU_FONT_URLS__ = ${JSON.stringify(fontUrls)};
${startScripts}

  const runEnd = () => {
    injectStyles();
${endScripts}
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runEnd, { once: true });
  } else {
    runEnd();
  }
})();
`;

const userJsVer = path.join(DIST, `du-studio-v${VERSION}.user.js`);
const userJsLatest = path.join(DIST, 'du-studio.user.js');
fs.writeFileSync(userJsVer, userscript, 'utf8');
fs.writeFileSync(userJsLatest, userscript, 'utf8');

const artifacts = [chromiumZip, firefoxXpi, safariZip, userJsVer, userJsLatest];
const checksums = artifacts.map((p) => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  return `${hash}  ${path.basename(p)}`;
});
const sumsPath = path.join(DIST, 'SHA256SUMS.txt');
fs.writeFileSync(sumsPath, checksums.join('\n') + '\n', 'utf8');

console.log(`Built Digital University Studio v${VERSION}:`);
for (const p of [...artifacts, sumsPath]) {
  console.log(`  - ${path.relative(ROOT, p)} (${(fs.statSync(p).size / 1024).toFixed(1)} KB)`);
}
