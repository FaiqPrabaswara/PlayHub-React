// Jalankan dari root proyek. Petunjuk pemasangan Lighthouse ada di LAPORAN.md.
import assert from 'node:assert/strict';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const tahap = process.argv[2];
assert.ok(['before', 'after'].includes(tahap));
const alat = createRequire(join(tmpdir(), 'playhub-t12-audit', 'package.json'));
const { navigation, desktopConfig, generateReport } = alat('lighthouse');
const puppeteer = alat('puppeteer-core');
const backend = createRequire(new URL('../../../playhub-backend/package.json', import.meta.url));
const env = backend('dotenv').parse(await readFile(new URL('../../../playhub-backend/.env', import.meta.url)));
const db = new (backend('pg').Client)({ connectionString: env.DATABASE_URL });
const folder = new URL('./lighthouse/', import.meta.url);
const email = 'audit-' + randomUUID() + '@example.test';
const password = randomBytes(24).toString('hex');
const api = 'http://localhost:3001';
const web = 'http://localhost:5173/';
const viewport = { width: 1440, height: 900 };
const flags = {
  onlyCategories: ['performance'],
  screenEmulation: { ...viewport, deviceScaleFactor: 1, mobile: false, disabled: false },
  throttlingMethod: 'simulate',
};
await mkdir(folder, { recursive: true });
await db.connect();
let id;
try {
  const games = (await db.query('SELECT * FROM games ORDER BY id')).rows;
  assert.equal(games.length, 6);
  console.log('Sidik jari koleksi:', createHash('sha256').update(JSON.stringify(games)).digest('hex'));
  const akun = await fetch(api + '/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nama: 'Audit PlayHub', email, password }),
  });
  assert.equal(akun.status, 201);
  id = (await akun.json()).id;

  for (let nomor = 1; nomor <= 3; nomor++) {
    const browser = await puppeteer.launch({
      executablePath: chromium.executablePath(), headless: true, defaultViewport: viewport,
    });
    try {
      const page = await browser.newPage();
      const { lhr } = await navigation(page, async () => {
        await page.goto(web);
        await page.waitForSelector('#email');
        const koleksi = page.waitForResponse(r => r.url() === api + '/games' && r.status() === 200);
        // Isi dan kirim form React dalam satu giliran agar filmstrip tidak merekam email.
        await page.evaluate(({ email, password }) => {
          const form = document.querySelector('.auth-form');
          form.querySelector('#email').style.webkitTextSecurity = 'disc';
          const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          for (const [id, value] of Object.entries({ email, password })) {
            const input = form.querySelector('#' + id);
            setValue.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }
          form.requestSubmit();
        }, { email, password });
        const response = await koleksi;
        assert.deepEqual((await response.json()).sort((a, b) => a.id - b.id), games);
        await page.waitForFunction(() => document.querySelectorAll('.kartu-game').length === 6);
      }, { config: desktopConfig, flags });
      assert.equal(lhr.finalDisplayedUrl, web);
      assert.ok(Number.isFinite(lhr.categories.performance.score));
      const rekaman = lhr.audits['network-requests'].details.items;
      assert.ok(rekaman.some(r => r.url === api + '/games' && r.statusCode === 200));
      const json = JSON.stringify(lhr, null, 2);
      const html = generateReport(lhr, 'html');
      for (const data of [json, html]) {
        assert.ok(![email, password, env.JWT_SECRET, env.DATABASE_URL].some(secret => data.includes(secret)));
        assert.ok(!/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/.test(data));
      }
      const nama = tahap + '-' + nomor;
      await writeFile(new URL(nama + '.json', folder), json);
      await writeFile(new URL(nama + '.html', folder), html);
      console.log(nama, 'Performance', lhr.categories.performance.score * 100);
    } finally {
      await browser.close();
    }
  }
} finally {
  try {
    if (id) await db.query('DELETE FROM users WHERE id = $1 AND email = $2', [id, email]);
  } finally {
    await db.end();
  }
}
