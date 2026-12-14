#!/usr/bin/env node
/**
 * Digital University Studio - Multi-Target Extension & Userscript Packager
 * Supports --unpacked-only to refresh dist/chromium without emitting archives.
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
const UNPACKED_ONLY = process.argv.includes('--unpacked-only');

const baseManifest = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
const VERSION = baseManifest.version || '1.0.0';

class SimpleZipWriter {
  constructor() {
    this.records = [];
    this.table = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let val = i;
      for (let bit = 0; bit < 8; bit += 1) {
        val = (val & 1) ? (0xedb88320 ^ (val >>> 1)) : (val >>> 1);
      }
      this.table[i] = val >>> 0;
    }
  }

  checksum(bytes) {
    let acc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
      acc = this.table[(acc ^ bytes[i]) & 0xff] ^ (acc >>> 8);
    }
    return (acc ^ 0xffffffff) >>> 0;
  }

  addDirectory(rootDir) {
    const collect = (dir, prefix) => {
      const items = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
      for (const item of items) {
        const abs = path.join(dir, item.name);
        const rel = prefix ? `${prefix}/${item.name}` : item.name;
        if (item.isDirectory()) collect(abs, rel);
        else this.records.push({ name: rel, raw: fs.readFileSync(abs) });
      }
    };
    collect(rootDir, '');
    return this;
  }

  save(targetFile) {
    const chunks = [];
    const directory = [];
    let cursor = 0;

    for (const rec of this.records) {
      const nameBytes = Buffer.from(rec.name, 'utf8');
      const zipped = zlib.deflateRawSync(rec.raw, { level: 9 });
      const compressed = zipped.length < rec.raw.length;
      const body = compressed ? zipped : rec.raw;
      const algo = compressed ? 8 : 0;
      const crc = this.checksum(rec.raw);

      const local = Buffer.alloc(30);
      local.writeUInt32LE(0x04034b50, 0);
      local.writeUInt16LE(20, 4);
      local.writeUInt16LE(0x0800, 6);
      local.writeUInt16LE(algo, 8);
      local.writeUInt16LE(0x5421, 12);
      local.writeUInt32LE(crc, 14);
      local.writeUInt32LE(body.length, 18);
      local.writeUInt32LE(rec.raw.length, 22);
      local.writeUInt16LE(nameBytes.length, 26);

      const central = Buffer.alloc(46);
      central.writeUInt32LE(0x02014b50, 0);
      central.writeUInt16LE(20, 4);
      central.writeUInt16LE(20, 6);
      central.writeUInt16LE(0x0800, 8);
      central.writeUInt16LE(algo, 10);
      central.writeUInt16LE(0x5421, 14);
      central.writeUInt32LE(crc, 16);
      central.writeUInt32LE(body.length, 20);
      central.writeUInt32LE(rec.raw.length, 24);
      central.writeUInt16LE(nameBytes.length, 28);
      central.writeUInt32LE(cursor, 42);

      chunks.push(local, nameBytes, body);
      directory.push(central, nameBytes);
      cursor += local.length + nameBytes.length + body.length;
    }

    const centralBuf = Buffer.concat(directory);
    const footer = Buffer.alloc(22);
    footer.writeUInt32LE(0x06054b50, 0);
    footer.writeUInt16LE(this.records.length, 8);
    footer.writeUInt16LE(this.records.length, 10);
    footer.writeUInt32LE(centralBuf.length, 12);
    footer.writeUInt32LE(cursor, 16);

    fs.writeFileSync(targetFile, Buffer.concat([...chunks, centralBuf, footer]));
  }
}

const copyTarget = (destDir, transformManifest) => {
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.cpSync(SRC, destDir, { recursive: true });
  const licensePath = path.join(ROOT, 'LICENSE');
  if (fs.existsSync(licensePath)) {
    fs.copyFileSync(licensePath, path.join(destDir, 'LICENSE'));
  }
  const next = structuredClone(baseManifest);
  transformManifest(next);
  fs.writeFileSync(path.join(destDir, 'manifest.json'), JSON.stringify(next, null, 2) + '\n', 'utf8');
};

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// 1. Chromium unpacked
const chromiumDir = path.join(DIST, 'chromium');
copyTarget(chromiumDir, (m) => {
  delete m.browser_specific_settings;
  if (fs.existsSync(path.join(SRC, 'scripts', 'background.js'))) {
    m.background = { service_worker: 'scripts/background.js' };
  }
});

// 2. Firefox unpacked (self-hosted with update_url)
const firefoxDir = path.join(DIST, 'firefox');
copyTarget(firefoxDir, (m) => {
  if (fs.existsSync(path.join(SRC, 'scripts', 'background.js'))) {
    m.background = { scripts: ['scripts/webext.js', 'scripts/background.js'] };
  }
  m.browser_specific_settings = {
    gecko: {
      id: FIREFOX_ID,
      strict_min_version: '121.0',
      update_url: `https://raw.githubusercontent.com/${REPO_SLUG}/main/updates.json`,
      data_collection_permissions: { required: ['none'] }
    },
    gecko_android: { strict_min_version: '121.0' }
  };
});

// 2b. Firefox AMO Listed unpacked (no update_url, dedicated AMO ID, with data_collection_permissions)
const firefoxAmoDir = path.join(DIST, 'firefox-amo');
copyTarget(firefoxAmoDir, (m) => {
  if (fs.existsSync(path.join(SRC, 'scripts', 'background.js'))) {
    m.background = { scripts: ['scripts/webext.js', 'scripts/background.js'] };
  }
  m.browser_specific_settings = {
    gecko: {
      id: 'du-studio-amo@sashaustro.dev',
      strict_min_version: '121.0',
      data_collection_permissions: { required: ['none'] }
    },
    gecko_android: { strict_min_version: '121.0' }
  };
});

// 3. Safari unpacked
const safariDir = path.join(DIST, 'safari');
copyTarget(safariDir, (m) => {
  delete m.browser_specific_settings;
  if (fs.existsSync(path.join(SRC, 'scripts', 'background.js'))) {
    m.background = { scripts: ['scripts/webext.js', 'scripts/background.js'], persistent: false };
  }
});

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

if (UNPACKED_ONLY) {
  console.log(`Prepared unpacked targets for Digital University Studio v${VERSION} in dist/{chromium,firefox,safari}.`);
  process.exit(0);
}

const chromiumZip = path.join(DIST, `du-studio-chromium-v${VERSION}.zip`);
const firefoxXpi = path.join(DIST, `du-studio-firefox-v${VERSION}.xpi`);
const firefoxAmoXpi = path.join(DIST, `du-studio-firefox-amo-v${VERSION}.xpi`);
const safariZip = path.join(DIST, `du-studio-safari-v${VERSION}.zip`);
new SimpleZipWriter().addDirectory(chromiumDir).save(chromiumZip);
new SimpleZipWriter().addDirectory(firefoxDir).save(firefoxXpi);
new SimpleZipWriter().addDirectory(firefoxAmoDir).save(firefoxAmoXpi);
new SimpleZipWriter().addDirectory(safariDir).save(safariZip);

const readSrc = (rel) => {
  const full = path.join(SRC, rel);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
};

const cssBundle = ['styles/tokens.css', 'styles/layout.css', 'styles/pages.css', 'styles/studio.css']
  .map(readSrc)
  .filter(Boolean)
  .join('\n\n');

const startScripts = ['scripts/webext.js', 'scripts/fonts.js', 'scripts/universities.js', 'scripts/themes.js', 'scripts/theme-boot.js', 'scripts/app.js']
  .map(readSrc)
  .filter(Boolean)
  .join('\n\n');

const endScripts = ['scripts/router.js', 'scripts/studio.js']
  .map(readSrc)
  .filter(Boolean)
  .join('\n\n');

const fontUrls = Object.fromEntries(
  ['cyrillic', 'cyrillic-ext', 'latin']
    .filter((s) => fs.existsSync(path.join(SRC, 'fonts', `montserrat-${s}.woff2`)))
    .map((s) => [s, 'data:font/woff2;base64,' + fs.readFileSync(path.join(SRC, 'fonts', `montserrat-${s}.woff2`)).toString('base64')])
);

const userscript = `// ==UserScript==
// @name         Digital University Studio
// @namespace    https://t.me/sashaustro
// @version      ${VERSION}
// @description  Студія тем (40+ пресетів, Canvas FX, 2K-шпалери) та інструменти студента для кабінетів українських університетів (ZTU, КАІ, НАУ).
// @author       @sashaustro
// @license      MIT
// @copyright    2026 Шевчук Едуард Леонідович (@mallar2d) - original project (The Amazing Digital University); 2026 @sashaustro - Digital University Studio (fork, rewrite, and original additions)
// @homepageURL  https://github.com/${REPO_SLUG}
// @match        https://cabinet.ztu.edu.ua/*
// @match        https://newcabinet.ztu.edu.ua/*
// @match        https://cabinet.kai.edu.ua/*
// @match        https://cabinet.nau.edu.ua/*
// @updateURL    https://github.com/${REPO_SLUG}/releases/latest/download/du-studio.user.js
// @downloadURL  https://github.com/${REPO_SLUG}/releases/latest/download/du-studio.user.js
// @run-at       document-start
// @grant        none
// ==/UserScript==
/*
 * MIT License
 *
 * Copyright (c) 2026 Шевчук Едуард Леонідович (@mallar2d) - original project (The Amazing Digital University)
 * Copyright (c) 2026 @sashaustro - Digital University Studio (fork, rewrite, and original additions)
 *
 * Original project: https://github.com/mallardask-ops/The-Amazing-Digital-University
 * Full license text: https://github.com/${REPO_SLUG}/blob/main/LICENSE
 */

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

const artifacts = [chromiumZip, firefoxXpi, firefoxAmoXpi, safariZip, userJsVer, userJsLatest];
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
