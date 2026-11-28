// Jalankan dari root proyek dengan node docs/screenshots/tugas11/uji.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const file = name => fileURLToPath(new URL(name, import.meta.url));
const backend = createRequire(new URL('../../../playhub-backend/package.json', import.meta.url));
const env = backend('dotenv').parse(await readFile(file('../../../playhub-backend/.env')));
const db = new (backend('pg').Client)({ connectionString: env.DATABASE_URL });
const bcrypt = backend('bcrypt');
const { JwtService } = backend('@nestjs/jwt');
const frontend = 'http://localhost:5173';
const api = 'http://localhost:3001';
const email = 'uji-' + randomUUID() + '@example.test';
const password = randomBytes(24).toString('hex') + 'é'.repeat(12); // 72 byte UTF-8
const nama = 'Mahasiswa Uji';
const gameName = 'Game Uji ' + randomUUID().slice(0, 8);
const checks = [];
const check = label => { checks.push(label); console.log('Lulus - ' + label); };
const snap = (page, name) => page.screenshot({ path: file(name + '.png') });
const games = async () => (await db.query('SELECT * FROM games ORDER BY id')).rows;
const fingerprint = rows => createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const browser = await chromium.launch({
  channel: 'chromium',
  args: ['--remote-debugging-port=0', '--enable-automation', '--remote-allow-origins=devtools://devtools'],
});
let gameId, userId, token, before;
let step = 'Koneksi database';
let failed = false;
const report = { waktu: new Date().toISOString(), chromium: browser.version(), lulus: checks };
const request = (method, path, body, bearer) => fetch(api + path, {
  method,
  headers: {
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}),
  },
  body: body ? JSON.stringify(body) : undefined,
});
function tunggu(page, method, path) {
  return page.waitForResponse(r => r.url() === api + path && r.request().method() === method);
}
async function bukaNetwork(context, page) {
  const session = await context.newCDPSession(page);
  const { arguments: args } = await session.send('Browser.getBrowserCommandLine');
  const profile = args.find(arg => arg.startsWith('--user-data-dir=')).slice('--user-data-dir='.length);
  const port = (await readFile(profile + '/DevToolsActivePort', 'utf8')).split(/\r?\n/)[0];
  const { targetInfo } = await session.send('Target.getTargetInfo');
  const devtools = await context.newPage();
  await devtools.goto('devtools://devtools/bundled/inspector.html?panel=network&ws=127.0.0.1:' + port + '/devtools/page/' + targetInfo.targetId);
  await devtools.getByRole('tab', { name: 'Network', exact: true }).click();
  await devtools.getByRole('button', { name: 'Toggle screencast' }).click();
  await devtools.getByRole('combobox', { name: 'Filter', exact: true }).fill('method:GET status-code:200');
  return devtools;
}
async function login(page) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  const response = tunggu(page, 'POST', '/auth/login');
  const koleksi = tunggu(page, 'GET', '/games');
  await page.getByRole('button', { name: 'Login' }).click();
  const hasil = await response;
  assert.equal(hasil.status(), 200);
  const daftar = await koleksi;
  assert.equal(daftar.status(), 200);
  await page.getByRole('heading', { name: 'Minecraft' }).waitFor();
  return { hasil, daftar };
}
async function bukti(page, namaFile, judul, sumber, record) {
  // Isi halaman bukti berasal dari respons HTTP / SELECT dalam sesi ini.
  await page.setContent('<html lang="id"><meta charset="utf-8"><style>body{max-width:980px;margin:60px auto;font:18px/1.5 system-ui;color:#0f172a;background:#f1f5f9}h1{border-bottom:4px solid #0891b2;padding-bottom:12px}pre{background:white;padding:24px;white-space:pre-wrap;overflow-wrap:anywhere;border:1px solid #cbd5e1}</style><h1></h1><p></p><pre></pre></html>');
  await page.evaluate(({ judul, sumber, record, waktu }) => {
    document.querySelector('h1').textContent = judul;
    document.querySelector('p').textContent = sumber + ' · ' + waktu;
    document.querySelector('pre').textContent = JSON.stringify(record, null, 2);
  }, { judul, sumber, record, waktu: new Date().toISOString() });
  await snap(page, namaFile);
}

try {
  await db.connect();
  assert.equal((await db.query('SELECT current_database() AS db')).rows[0].db, 'playhub_db');
  before = await games();
  assert.equal(before.length, 6);
  report.sidikJariAwal = fingerprint(before);
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const evidence = await context.newPage();
  const errors = [];
  page.on('pageerror', () => errors.push('pageerror'));

  step = 'Proteksi dan registrasi';
  await page.goto(frontend);
  await page.waitForURL('**/login');
  await snap(page, '03-login-page');
  await page.getByRole('link', { name: 'Daftar akun' }).click();
  await page.getByRole('heading', { name: 'Register' }).waitFor();
  await snap(page, '01-register-page');
  for (const data of [
    { nama, email, password: 'pendek' }, { nama, email, password: password + 'a' },
    { nama, email, password, role: 'tambahan' }, { nama: ' ', email, password },
    { nama, email: 'salah', password },
  ]) {
    assert.equal((await request('POST', '/auth/register', data)).status, 400);
  }
  check('Validasi nama, email, minimal 8 karakter, maksimal 72 byte dan field tambahan (400)');
  await page.getByLabel('Nama', { exact: true }).fill(nama);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  const registration = tunggu(page, 'POST', '/auth/register');
  await page.getByRole('button', { name: 'Daftar', exact: true }).click();
  const created = await registration;
  assert.equal(created.status(), 201);
  const user = await created.json();
  assert.deepEqual(Object.keys(user).sort(), ['createdAt', 'email', 'id', 'nama']);
  userId = user.id;
  await page.getByRole('status').waitFor();
  await snap(page, '02-register-success');
  check('Register dari UI (201), password tepat 72 byte diterima, respons berisi field publik');
  await page.goto(frontend + '/register');
  await page.getByLabel('Nama', { exact: true }).fill(nama);
  await page.getByLabel('Email').fill(email.toUpperCase());
  await page.getByLabel('Password', { exact: true }).fill(password);
  const duplicate = tunggu(page, 'POST', '/auth/register');
  await page.getByRole('button', { name: 'Daftar', exact: true }).click();
  assert.equal((await duplicate).status(), 409);
  await page.getByText('Email sudah terdaftar.').waitFor();
  check('Email duplikat termasuk beda kapital ditolak (409), pesan register tampil');

  step = 'Hash dan login';
  const { passwordHash } = (await db.query('SELECT "passwordHash" FROM users WHERE id = $1 AND email = $2', [userId, email])).rows[0];
  const cocok = await bcrypt.compare(password, passwordHash);
  assert.ok(cocok);
  assert.equal(bcrypt.getRounds(passwordHash), 10);
  await bukti(evidence, '07-database-password-hash', 'Hash password akun uji', 'PostgreSQL · playhub_db · users', {
    id: userId, email, passwordHash: passwordHash.slice(0, 7) + '[disamarkan]',
    panjangHash: passwordHash.length, cost: bcrypt.getRounds(passwordHash), cocokDenganPasswordUji: cocok,
  });
  check('Hash bcrypt di PostgreSQL cocok dengan password dummy, cost 10');
  await page.getByRole('link', { name: 'Login' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(randomUUID());
  const wrong = tunggu(page, 'POST', '/auth/login');
  await page.getByRole('button', { name: 'Login' }).click();
  assert.equal((await wrong).status(), 401);
  await page.getByText('Email atau password salah.').waitFor();
  assert.equal((await request('POST', '/auth/login', { email, password: password + 'x' })).status, 401);
  check('Password salah dan password yang melebihi 72 byte ditolak (401), pesan login tampil');
  const devtools = await bukaNetwork(context, page);
  const { hasil, daftar } = await login(page);
  token = (await hasil.json()).accessToken;
  const jwt = new JwtService({ secret: env.JWT_SECRET });
  const claims = jwt.verify(token, { algorithms: ['HS256'] });
  assert.equal(claims.sub, userId);
  assert.equal(claims.exp - claims.iat, 900);
  await bukti(evidence, '04-login-access-token', 'Login akun uji', 'POST ' + hasil.url(), {
    status: hasil.status(), response: { accessToken: token.slice(0, 8) + '…[disamarkan]' },
    masaBerlakuDetik: claims.exp - claims.iat,
  });
  check('Login dari UI (200), signature accessToken valid dan masa berlaku 900 detik');

  step = 'Panel Network Chromium';
  await devtools.getByText('games', {exact:true}).last().click();
  await devtools.getByRole('group', {name:'Response headers', exact:true}).locator('summary').click();
  const nilai = devtools.getByText(/^Bearer ey/).last();
  assert.ok(await nilai.textContent() === 'Bearer ' + token);
  await nilai.scrollIntoViewIfNeeded();
  // Tutup nilai token pada panel asli sebelum piksel screenshot disimpan.
  await nilai.evaluate(el => { el.textContent = 'Bearer [token disamarkan]'; });
  await devtools.getByText('Bearer [token disamarkan]', {exact:true}).waitFor();
  await snap(devtools, '05-authorization-bearer');
  await devtools.close();
  check('Panel Network Chromium menampilkan Authorization Bearer pada GET /games (200)');

  step = 'Guard, CORS dan Helmet';
  assert.ok((await daftar.request().allHeaders()).authorization === 'Bearer ' + token);
  assert.deepEqual((await daftar.json()).sort((a, b) => a.id - b.id), before);
  const headers = await daftar.allHeaders();
  assert.equal(headers['access-control-allow-origin'], frontend);
  const otherOrigin = await fetch(api + '/games', {headers:{Origin:'http://localhost:5174'}});
  assert.notEqual(otherOrigin.headers.get('access-control-allow-origin'), 'http://localhost:5174');
  const security = {};
  for (const h of ['content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy']) {
    assert.ok(headers[h]);
    security[h] = headers[h];
  }
  await bukti(evidence, '08-security-headers-helmet', 'Header keamanan respons', 'GET ' + daftar.url(), {status: daftar.status(), headers: security});
  await page.screenshot({path: file('09-playhub-after-login.png'), fullPage: true});
  const denied = await evidence.goto(api + '/games');
  assert.equal(denied.status(), 401);
  await snap(evidence, '06-unauthorized-401');
  const expired = jwt.sign({ sub: userId }, { expiresIn: -1 });
  assert.equal((await request('GET', '/games', null, expired)).status, 401);
  assert.equal((await request('GET', '/games', null, 'token-tidak-valid')).status, 401);
  for (const [method, route] of [['GET','/games/1'],['POST','/games'],['PATCH','/games/0'],['DELETE','/games/0']]) {
    assert.equal((await request(method, route)).status, 401);
  }
  check('Seluruh rute games terproteksi, token invalid dan kedaluwarsa ditolak (401)');
  check('GET dengan Bearer asli (200) berisi enam game, header Helmet dan CORS sesuai');

  step = 'CRUD dari UI';
  const dialogErrors = [];
  page.on('dialog', async dialog => {
    if (dialog.type() === 'alert' && !dialog.message().includes('berhasil')) dialogErrors.push(dialog.message());
    await dialog.accept(dialog.type() === 'prompt' ? gameName + ' Edit' : undefined);
  });
  const fields = page.locator('.form-game input');
  for (const [i, value] of [gameName, 'Puzzle', 'PC', 'Tim Uji', '2026'].entries()) await fields.nth(i).fill(value);
  const post = tunggu(page, 'POST', '/games');
  await page.getByRole('button', { name: 'Tambah Game' }).click();
  const added = await post;
  assert.equal(added.status(), 201);
  gameId = (await added.json()).id;
  assert.ok(!before.some(g => g.id === gameId));
  const route = '/games/' + gameId;
  const read = await request('GET', route, null, token);
  assert.equal(read.status, 200);
  assert.equal((await read.json()).nama, gameName);
  const patch = tunggu(page, 'PATCH', route);
  await page.locator('.kartu-game').filter({ hasText: gameName }).getByText('Edit', {exact:true}).click();
  const edited = await patch;
  assert.equal(edited.status(), 200);
  assert.equal((await edited.json()).nama, gameName + ' Edit');
  const del = tunggu(page, 'DELETE', route);
  await page.locator('.kartu-game').filter({ hasText: gameName + ' Edit' }).getByText('Hapus').click();
  const removed = await del;
  assert.equal(removed.status(), 200);
  const missing = await request('GET', route, null, token);
  assert.equal(missing.status, 404);
  const rows = [];
  for (const r of [added, edited, removed]) {
    assert.ok((await r.request().allHeaders()).authorization === 'Bearer ' + token);
    rows.push({ method: r.request().method(), url: r.url(), status: r.status(), nama: (await r.json()).nama });
  }
  await bukti(evidence, '10-crud-with-token', 'CRUD game sementara', 'Request Axios dari antarmuka PlayHub', {
    id: gameId, operasi: rows, getSesudahDelete: missing.status,
  });
  assert.equal(dialogErrors.length, 0);
  check('POST (201), GET detail (200), PATCH (200), DELETE (200), GET setelah hapus (404)');
  await page.getByText('Jumlah game: 6').waitFor();
  await page.locator('.komunitas .kartu-anggota, .komunitas .pesan-error').first().waitFor();
  report.anggotaKomunitasTampil = await page.locator('.kartu-anggota').count();
  await page.getByRole('button', { name: 'Logout' }).click();
  await page.getByText('Anda sudah logout.').waitFor();
  assert.equal(await page.locator('.daftar-game').count(), 0);
  await snap(page, '11-logout');
  check('Logout membersihkan sesi dan menampilkan login');

  step = 'Tampilan mobile dan sesi';
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const phone = await mobile.newPage();
  await phone.goto(frontend);
  await phone.getByRole('heading', { name: 'Login' }).waitFor();
  await snap(phone, '12-mobile-login');
  await login(phone);
  assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await phone.screenshot({path: file('13-mobile-playhub.png'), fullPage: true});
  await phone.reload();
  await phone.waitForURL('**/login');
  await phone.clock.install();
  await login(phone);
  await phone.clock.fastForward(901000);
  await phone.getByText('Sesi berakhir. Silakan login kembali.').waitFor();
  assert.equal(new URL(phone.url()).pathname, '/login');
  assert.equal(errors.length, 0);
  check('Mobile 390 px, login ulang setelah refresh dan kembali ke login saat timer JWT berakhir');
  // Kirim token yang sudah kedaluwarsa pada request sungguhan untuk menguji handler 401.
  await phone.route(api + '/games', route => route.continue({
    headers: { ...route.request().headers(), authorization: 'Bearer ' + expired },
  }));
  await phone.getByLabel('Email').fill(email);
  await phone.getByLabel('Password', {exact:true}).fill(password);
  const ditolak = tunggu(phone, 'GET', '/games');
  await phone.getByRole('button', {name:'Login'}).click();
  assert.equal((await ditolak).status(), 401);
  await phone.getByText('Sesi berakhir. Silakan login kembali.').waitFor();
  assert.equal(new URL(phone.url()).pathname, '/login');
  check('Respons 401 asli pada request Axios mengembalikan pengguna ke login');
} catch (error) {
  failed = true;
  // Detail assertion/network dapat memuat header. Tampilkan hanya lokasi dan tahap.
  console.error(step, error.name, error.stack?.split('\n').find(line => line.includes('uji.mjs:')));
} finally {
  try {
    if (gameId && token && before && !before.some(g => g.id === gameId)) {
      const row = (await db.query('SELECT nama FROM games WHERE id = $1', [gameId])).rows[0];
      if (row && [gameName, gameName + ' Edit'].includes(row.nama)) await request('DELETE', '/games/' + gameId, null, token);
    }
    if (userId) await db.query('DELETE FROM users WHERE id = $1 AND email = $2', [userId, email]);
    if (before) {
      const after = await games();
      assert.deepEqual(after, before);
      report.sidikJariAkhir = fingerprint(after);
      check('Enam baris game sama persis dengan kondisi awal');
    }
  } finally {
    await db.end();
    await browser.close();
  }
}
if (failed) process.exitCode = 1;
else await writeFile(file('hasil-pengujian.json'), JSON.stringify(report, null, 2) + '\n');
