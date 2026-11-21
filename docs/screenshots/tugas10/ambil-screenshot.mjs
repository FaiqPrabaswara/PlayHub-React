// Jalankan dari root: node docs/screenshots/tugas10/ambil-screenshot.mjs
// Browser nyata, API GET aktual, dan arsip CRUD aktual; tidak ada mutasi database.
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';

const output = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(output, '../../..');
const backendRequire = createRequire(path.join(root, 'playhub-backend/package.json'));
const { Pool } = backendRequire('pg');
const env = backendRequire('dotenv').parse(await fs.readFile(path.join(root, 'playhub-backend/.env')));
const pool = new Pool({ connectionString: env.DATABASE_URL });
const manifest = { capturedAt: new Date().toISOString(), screenshots: [], frontend: [], databaseMutations: false };
const records = new Map();
let browser;
let server;
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const json = value => escape(JSON.stringify(value, null, 2));
const read = name => fs.readFile(path.join(output, name + '.json'), 'utf8').then(JSON.parse);
const write = (name, value) => fs.writeFile(path.join(output, name + '.json'), JSON.stringify(value, null, 2) + '\n');
async function liveGet(name, route) {
  const startedAt = new Date().toISOString();
  const response = await fetch('http://localhost:3001' + route, { signal: AbortSignal.timeout(10000) });
  const record = { startedAt, request: { method: 'GET', url: response.url }, response: { status: response.status, statusText: response.statusText, body: await response.json() } };
  assert.equal(response.status, 200);
  await write(name + '-playwright', record);
  records.set(name, { label: 'REQUEST AKTUAL PADA SESI SCREENSHOT INI', record });
  return record.response.body;
}
function html(name) {
  const entry = records.get(name);
  if (!entry) return '<h1>Dokumentasi tidak ditemukan</h1>';
  const r = entry.record;
  let content;
  if (entry.database) {
    const fields = Object.keys(r.rows[0] || {});
    content = `<h2>Database ${escape(r.database)} · ${r.rows.length} baris</h2><pre>${escape(r.sql)}</pre><table><thead><tr>${fields.map(f => `<th>${escape(f)}</th>`).join('')}</tr></thead><tbody>${r.rows.map(row => `<tr>${fields.map(f => `<td>${escape(row[f])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  } else {
    content = `<h2>Request</h2><pre>${escape(r.request.method)} ${escape(r.request.url)}${r.request.body ? '\nContent-Type: application/json\n\n' + json(r.request.body) : ''}</pre><h2>Response · <span>${r.response.status} ${escape(r.response.statusText)}</span></h2><pre>${json(r.response.body)}</pre>`;
    if (entry.restart) content += `<h2>Catatan restart dari arsip pengujian</h2><pre>${json(entry.restart)}</pre>`;
  }
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>PlayHub · ${escape(name)}</title><style>body{margin:0;background:#eef2f6;color:#152438;font:16px Arial,sans-serif}main{max-width:1280px;margin:28px auto;background:white;padding:28px;border:1px solid #d3dce7;border-radius:10px}h1{margin:0 0 14px}h2{font-size:20px;margin:22px 0 10px}.label{background:#e0f2fe;padding:12px;border-left:5px solid #0284c7;font-weight:bold}.meta{font-size:14px;color:#42556b;line-height:1.7}pre{background:#f5f7fa;border:1px solid #d3dce7;padding:16px;font:15px/1.4 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}span{color:#166534}table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:12px 10px;border:1px solid #cbd5e1;text-align:left}th{background:#e2e8f0}footer{margin-top:22px;font-size:14px;color:#42556b}</style></head><body><main><h1>PlayHub — Dokumentasi Tugas 10</h1><div class="label">${escape(entry.label)}</div><p class="meta">Sumber: ${escape(entry.source || 'HTTP backend lokal, tanpa mock/intersepsi respons')}<br>Waktu data: ${escape(r.startedAt || r.checkedAt)}<br>Waktu screenshot: ${escape(manifest.capturedAt)}</p>${content}<footer>Halaman dokumentasi lokal. ${entry.database ? 'Hasil query PostgreSQL langsung; konfigurasi koneksi tidak ditampilkan.' : entry.source ? 'Rekaman request/response aktual dari pengujian sebelumnya. Request ini tidak dijalankan ulang saat screenshot.' : 'Request GET dijalankan pada sesi ini ke backend yang sedang berjalan.'}</footer></main></body></html>`;
}
async function capture(page, filename, fullPage = false) {
  await page.screenshot({ path: path.join(output, filename), fullPage });
  const png = await fs.readFile(path.join(output, filename));
  manifest.screenshots.push({ filename, width: png.readUInt32BE(16), height: png.readUInt32BE(20), url: page.url(), fullPage });
  console.log('TERSIMPAN: ' + filename);
}

try {
  const before = (await pool.query('SELECT * FROM games ORDER BY id')).rows;
  assert.equal(before.length, 6, 'Harus ada enam game utama untuk dokumentasi ini');
  const database = (await pool.query('SELECT current_database() AS name')).rows[0].name;
  const dbRecord = { checkedAt: new Date().toISOString(), database, sql: 'SELECT * FROM games ORDER BY id;', rows: before };
  await write('01-database-games-playwright', dbRecord);
  records.set('01-database-games', { label: 'QUERY POSTGRESQL AKTUAL PADA SESI INI', record: dbRecord, database: true, source: 'Koneksi pg langsung ke database lokal (read-only SELECT)' });
  assert.deepEqual((await liveGet('02-get-all', '/games')).sort((a,b) => a.id-b.id), before);
  await liveGet('03-get-by-id', '/games/' + before[0].id);
  for (const name of ['04-post-game', '05-patch-game', '06-persistensi-setelah-restart', '07-delete-game', '07b-get-setelah-delete']) {
    records.set(name, { label: 'ARSIP RESPONS AKTUAL — PENGUJIAN SEBELUMNYA', source: name + '.json', record: await read(name), ...(name.startsWith('06-') ? { restart: (await read('hasil-pengujian')).restart } : {}) });
  }
  browser = await chromium.launch({ headless: true });
  manifest.chromium = browser.version();
  for (const { name, viewport, mobile } of [
    { name: 'desktop', viewport: { width: 1440, height: 900 }, mobile: false },
    { name: 'mobile', viewport: { width: 390, height: 844 }, mobile: true },
  ]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const apiPromise = page.waitForResponse(response => response.url() === 'http://localhost:3001/games' && response.request().method() === 'GET');
    const navigation = await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
    const api = await apiPromise;
    assert.equal(navigation.status(), 200);
    assert.equal(api.status(), 200);
    await page.getByRole('heading', { name: 'PlayHub', exact: true }).waitFor({ state: 'visible' });
    await page.locator('.kartu-game').last().waitFor({ state: 'attached' });
    assert.equal(await page.locator('.kartu-game').count(), before.length);
    assert.equal(await page.getByText('Gagal mengambil data game', { exact: true }).count(), 0);
    assert.equal(await page.getByText('Memuat data game...', { exact: true }).count(), 0);
    for (const game of before) assert.equal(await page.locator('.kartu-game h3').getByText(game.nama, { exact: true }).count(), 1);
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(errors, []);
    const prefix = name === 'desktop' ? '08' : '09';
    await capture(page, `${prefix}-frontend-${name}.png`);
    await capture(page, `${prefix}-frontend-${name}-full.png`, true);
    await page.getByRole('heading', { name: 'Daftar Game', exact: true }).scrollIntoViewIfNeeded();
    await capture(page, `${prefix}-frontend-${name}-daftar-game.png`);
    manifest.frontend.push({ name, viewport, httpStatus: navigation.status(), apiStatus: api.status(), gameCount: before.length, pageErrors: errors, horizontalOverflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) });
    await context.close();
  }
  server = createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname.slice(1));
    res.writeHead(records.has(name) ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html(name));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const evidencePage = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  for (const name of records.keys()) {
    await evidencePage.goto(`http://127.0.0.1:${server.address().port}/${name}`, { waitUntil: 'networkidle' });
    await capture(evidencePage, name + '.png', true);
  }
  const after = (await pool.query('SELECT * FROM games ORDER BY id')).rows;
  assert.deepEqual(after, before);
  manifest.databaseUnchanged = true;
  manifest.success = true;
} catch (error) {
  manifest.success = false;
  // Hanya simpan pesan error browser/assertion; jangan cetak objek koneksi PostgreSQL.
  manifest.error = error.name === 'AssertionError' || error.message?.includes('browserType.launch') ? error.message : (error.code || error.name);
  console.error(manifest.error);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await pool.end();
  manifest.finishedAt = new Date().toISOString();
  await write('hasil-screenshot-playwright', manifest);
}
