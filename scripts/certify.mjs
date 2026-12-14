#!/usr/bin/env node
/**
 * Digital University Studio — Automated Quality Certification Engine
 * Enforces CERT-01 through CERT-07 from QUALITY_STANDARD.md.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const EXT = path.join(ROOT, 'extension');
const DIST = path.join(ROOT, 'dist');

const results = [];
const pass = (code, msg) => results.push({ ok: true, code, msg });
const fail = (code, msg) => results.push({ ok: false, code, msg });

const walk = (dir, exts, out = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, exts, out);
    else if (!exts || exts.test(entry.name)) out.push(full);
  }
  return out;
};

// CERT-01: JavaScript syntax validation
{
  const jsFiles = [
    ...walk(EXT, /\.js$/i),
    ...walk(path.join(ROOT, 'scripts'), /\.(js|mjs)$/i)
  ];
  const distUserJs = walk(DIST, /\.user\.js$/i);
  const allJs = [...jsFiles, ...distUserJs];
  const bad = [];
  for (const file of allJs) {
    try {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (err) {
      bad.push(path.relative(ROOT, file));
    }
  }
  if (bad.length) fail('CERT-01', `Syntax errors in: ${bad.join(', ')}`);
  else pass('CERT-01', `JavaScript syntax OK (${allJs.length} files)`);
}

// CERT-02: Manifest V3 validation (Chromium + Firefox + domain parity)
{
  const manifestPath = path.join(EXT, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    fail('CERT-02', 'Missing extension/manifest.json');
  } else {
    try {
      const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      const issues = [];
      if (m.manifest_version !== 3) issues.push('manifest_version must be 3');
      if (!/^\d+\.\d+\.\d+$/.test(m.version || '')) issues.push(`invalid version "${m.version}"`);
      if (!m.browser_specific_settings?.gecko?.id) issues.push('missing browser_specific_settings.gecko.id');

      const hosts = new Set(m.host_permissions || []);
      const warMatches = new Set((m.web_accessible_resources || []).flatMap((r) => r.matches || []));
      for (const h of hosts) {
        if (warMatches.size > 0 && !warMatches.has(h)) {
          issues.push(`host "${h}" missing from web_accessible_resources.matches`);
        }
      }

      const referenced = [];
      for (const cs of (m.content_scripts || [])) {
        referenced.push(...(cs.js || []), ...(cs.css || []));
      }
      if (m.background?.service_worker) referenced.push(m.background.service_worker);
      if (m.action?.default_popup) referenced.push(m.action.default_popup);
      for (const iconPath of Object.values(m.icons || {})) referenced.push(iconPath);

      for (const rel of referenced) {
        if (!fs.existsSync(path.join(EXT, rel))) {
          issues.push(`missing file referenced in manifest: ${rel}`);
        }
      }

      const firstCsJs = m.content_scripts?.[0]?.js || [];
      if (firstCsJs[0] !== 'scripts/webext.js') {
        issues.push('content_scripts[0].js must load scripts/webext.js first');
      }

      const popupHtmlPath = path.join(EXT, 'popup', 'popup.html');
      if (fs.existsSync(popupHtmlPath) && !fs.readFileSync(popupHtmlPath, 'utf8').includes('scripts/webext.js')) {
        issues.push('popup/popup.html must load scripts/webext.js');
      }

      const deprecatedHits = [];
      for (const jsFile of walk(EXT, /\.js$/i)) {
        const src = fs.readFileSync(jsFile, 'utf8');
        if (/\bchrome\.(extension|browserAction)\.|tabs\.executeScript\b/.test(src)) {
          deprecatedHits.push(path.relative(ROOT, jsFile));
        }
      }
      if (deprecatedHits.length) {
        issues.push(`deprecated MV2 WebExtension APIs in: ${deprecatedHits.join(', ')}`);
      }

      if (issues.length) fail('CERT-02', issues.join('; '));
      else pass('CERT-02', `Manifest V3 & WebExtensions API valid (v${m.version}, ${hosts.size} host origins)`);
    } catch (err) {
      fail('CERT-02', `Invalid JSON in manifest.json: ${err.message}`);
    }
  }
}

// CERT-03: WCAG AA >= 4.5:1 across all presets (when themes.js exists)
{
  const themesPath = path.join(EXT, 'scripts', 'themes.js');
  if (!fs.existsSync(themesPath)) {
    pass('CERT-03', 'Skipped (themes.js not migrated yet)');
  } else {
    try {
      const sb = { window: {} };
      vm.runInNewContext(fs.readFileSync(themesPath, 'utf8'), sb);
      const T = sb.window.__DU_THEMES__;
      if (!T?.PRESETS || !T?.evaluateContrast) {
        fail('CERT-03', 'themes.js must expose window.__DU_THEMES__ with PRESETS and evaluateContrast');
      } else {
        let fails = 0;
        let minRatio = 999;
        let worst = '';
        for (const preset of T.PRESETS) {
          const cfg = T.buildActiveConfig({ theme: preset.id, customTheme: null });
          const res = T.evaluateContrast(cfg);
          if (res.minRatio < minRatio) {
            minRatio = res.minRatio;
            worst = `${preset.id} (${res.worstLabel})`;
          }
          if (!res.passesAA) fails += 1;
        }
        if (fails > 0) fail('CERT-03', `${fails} presets failed WCAG AA >= 4.5:1 (worst: ${worst} ${minRatio.toFixed(2)}:1)`);
        else pass('CERT-03', `WCAG AA OK (${T.PRESETS.length} presets, min ${minRatio.toFixed(2)}:1)`);
      }
    } catch (err) {
      fail('CERT-03', `Failed evaluating themes.js: ${err.message}`);
    }
  }
}

// CERT-04: Zero external fonts or CDN leaks
{
  const files = walk(EXT, /\.(js|css|html|json)$/i);
  const hits = [];
  for (const file of files) {
    const txt = fs.readFileSync(file, 'utf8');
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com/i.test(txt)) {
      hits.push(path.relative(ROOT, file));
    }
  }
  if (hits.length) fail('CERT-04', `External CDN/font references found in: ${hits.join(', ')}`);
  else pass('CERT-04', 'Zero external CDN or Google Fonts requests');
}

// CERT-05: UI typography hygiene (0 em dash) and 100% clean-room namespace (0 legacy --ztu-*)
{
  const extFiles = walk(EXT, /\.(js|css|html|json)$/i);
  const files = [...extFiles, path.join(ROOT, 'README.md')].filter((f) => fs.existsSync(f));
  const emDashHits = [];
  const legacyHits = [];
  for (const file of files) {
    const txt = fs.readFileSync(file, 'utf8');
    if (txt.includes('\u2014')) emDashHits.push(path.relative(ROOT, file));
  }
  for (const file of extFiles) {
    const txt = fs.readFileSync(file, 'utf8');
    if (/--ztu-|__ZTU_|data-ztu-/i.test(txt)) legacyHits.push(path.relative(ROOT, file));
  }
  const errs = [];
  if (emDashHits.length) errs.push(`em dash found in: ${emDashHits.join(', ')}`);
  if (legacyHits.length) errs.push(`legacy namespace found in: ${legacyHits.join(', ')}`);
  if (errs.length) fail('CERT-05', errs.join('; '));
  else pass('CERT-05', 'Zero em dashes and 100% clean --du-* namespace');
}

// CERT-06: Security, accessibility, and FX performance guards
{
  const studioPath = path.join(EXT, 'scripts', 'studio.js');
  if (!fs.existsSync(studioPath)) {
    pass('CERT-06', 'Skipped (studio.js not migrated yet)');
  } else {
    const src = fs.readFileSync(studioPath, 'utf8');
    const missing = [];
    if (!src.includes('inert')) missing.push('drawer.inert guard');
    if (!src.includes('tabpanel')) missing.push('role="tabpanel"');
    if (!src.includes('prefers-reduced-motion')) missing.push('prefers-reduced-motion');
    if (!src.includes('visibilitychange')) missing.push('visibilitychange FX pause');
    if (missing.length) fail('CERT-06', `Missing in studio.js: ${missing.join(', ')}`);
    else pass('CERT-06', 'Accessibility and FX performance guards verified');
  }
}

// CERT-07: Bundle size budget (when dist/ exists)
{
  if (!fs.existsSync(DIST)) {
    pass('CERT-07', 'Skipped (dist/ not built yet)');
  } else {
    const over = [];
    for (const f of walk(DIST, /\.(zip|xpi|js)$/i)) {
      const kb = fs.statSync(f).size / 1024;
      const limit = f.endsWith('.user.js') ? 800 : 650;
      if (kb > limit) over.push(`${path.basename(f)} (${kb.toFixed(1)} KB > ${limit} KB)`);
    }
    if (over.length) fail('CERT-07', `Bundle size budget exceeded: ${over.join(', ')}`);
    else pass('CERT-07', 'All dist/ artifacts within size budget');
  }
}

console.log('\n=== Digital University Studio Certification Report ===');
for (const r of results) {
  console.log(`  [${r.ok ? 'PASS' : 'FAIL'}] ${r.code}: ${r.msg}`);
}
const failed = results.filter((r) => !r.ok);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed.\n`);
process.exit(failed.length ? 1 : 0);
