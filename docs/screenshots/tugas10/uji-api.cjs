// Pengujian aktual lokal; tidak mencetak konfigurasi koneksi atau kredensial.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createRequire } = require('node:module');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../../..');
const backend = path.join(root, 'playhub-backend');
const backendRequire = createRequire(path.join(backend, 'package.json'));
const env = backendRequire('dotenv').parse(fs.readFileSync(path.join(backend, '.env')));
const { Pool } = backendRequire('pg');
const pool = new Pool({ connectionString: env.DATABASE_URL });
const base = 'http://localhost:3001';
const result = { startedAt: new Date().toISOString(), checks: [] };
let backendProcess;
let createdId;
let initial;
function save(name, value) {
  fs.writeFileSync(path.join(__dirname, name + '.json'), JSON.stringify(value, null, 2) + '\n');
}
function check(message) { result.checks.push(message); console.log('PASS: ' + message); }
async function request(name, method, route, body) {
  const startedAt = new Date().toISOString();
  const response = await fetch(base + route, {
    method, headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(10000),
  });
  const record = { startedAt, request: { method, url: base + route, ...(body ? { body } : {}) },
    response: { status: response.status, statusText: response.statusText,
      allowOrigin: response.headers.get('access-control-allow-origin'), body: await response.json() } };
  save(name, record);
  return record.response;
}
async function waitFor(test, label) {
  for (let i = 0; i < 80; i++) {
    if (await test()) return;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error(label);
}
async function available() {
  try { return (await fetch(base + '/games', { signal: AbortSignal.timeout(600) })).ok; }
  catch { return false; }
}
async function startBackend() {
  backendProcess = spawn(process.execPath, ['dist/main.js'], {
    cwd: backend, detached: true, windowsHide: true, stdio: 'ignore',
  });
  backendProcess.unref();
  await waitFor(available, 'Backend belum siap dalam 20 detik');
  return backendProcess.pid;
}
(async () => {
  try {
    const database = (await pool.query('SELECT current_database() AS database, version() AS version')).rows[0];
    assert.equal(database.database, 'playhub_db');
    initial = (await pool.query('SELECT * FROM games ORDER BY id')).rows;
    save('01-database-games', { checkedAt: new Date().toISOString(), sql: 'SELECT * FROM games ORDER BY id;', database, count: initial.length, rows: initial });
    check('PostgreSQL playhub_db terhubung; data awal ' + initial.length + ' game: ' + initial.map(g => g.nama).join(', '));
    assert.ok(initial.length >= 6, 'Data awal kurang dari enam game');
    assert.ok(!initial.some(g => g.nama === 'Game Testing Tugas 10'), 'Nama game sementara sudah ada; pengujian dihentikan agar tidak menghapus data lama');
    assert.equal(await available(), false, 'Port backend sudah digunakan; tidak menghentikan proses milik pengguna');
    result.firstBackendPid = await startBackend();
    check('Backend NestJS berhasil dijalankan pada port 3001');
    const all = await request('02-get-all', 'GET', '/games');
    assert.equal(all.status, 200);
    assert.equal(all.allowOrigin, 'http://localhost:5173');
    assert.deepEqual([...all.body].sort((a,b) => a.id-b.id), initial);
    check('GET /games: HTTP 200, data cocok PostgreSQL, CORS frontend sesuai');
    const one = await request('03-get-by-id', 'GET', '/games/' + initial[0].id);
    assert.equal(one.status, 200);
    assert.deepEqual(one.body, initial[0]);
    check('GET /games/:id: HTTP 200 dan data sesuai');
    const payload = { nama: 'Game Testing Tugas 10', genre: 'Adventure', platform: 'PC', developer: 'Testing Pengweb', tahunRilis: 2026, sudahDimainkan: false };
    const post = await request('04-post-game', 'POST', '/games', payload);
    assert.equal(post.status, 201);
    createdId = post.body.id;
    assert.ok(Number.isInteger(createdId));
    assert.deepEqual(post.body, { id: createdId, ...payload });
    result.createdId = createdId;
    check('POST: HTTP 201, seluruh field DTO valid; ID aktual ' + createdId);
    const patch = await request('05-patch-game', 'PATCH', '/games/' + createdId, { genre: 'RPG Testing' });
    assert.equal(patch.status, 200);
    assert.equal(patch.body.genre, 'RPG Testing');
    check('PATCH: HTTP 200; genre berubah menjadi RPG Testing');
    const beforeRestart = (await pool.query('SELECT * FROM games WHERE id = $1', [createdId])).rows;
    assert.deepEqual(beforeRestart, [patch.body]);
    save('05b-postgresql-setelah-patch', { checkedAt: new Date().toISOString(), sql: 'SELECT * FROM games WHERE id = $1;', parameters: [createdId], rows: beforeRestart });
    process.kill(backendProcess.pid);
    await waitFor(async () => !(await available()), 'Backend lama belum berhenti');
    result.restart = { stoppedPid: result.firstBackendPid, stoppedAt: new Date().toISOString() };
    result.restart.startedPid = await startBackend();
    result.restart.startedAt = new Date().toISOString();
    assert.notEqual(result.restart.startedPid, result.firstBackendPid);
    const persisted = await request('06-persistensi-setelah-restart', 'GET', '/games/' + createdId);
    assert.equal(persisted.status, 200);
    assert.deepEqual(persisted.body, patch.body);
    const persistedRows = (await pool.query('SELECT * FROM games WHERE id = $1', [createdId])).rows;
    assert.deepEqual(persistedRows, [patch.body]);
    save('06b-postgresql-setelah-restart', { checkedAt: new Date().toISOString(), restart: result.restart, sql: 'SELECT * FROM games WHERE id = $1;', parameters: [createdId], rows: persistedRows });
    check('Persistensi: proses backend benar-benar direstart; GET HTTP 200 dan query PostgreSQL membuktikan perubahan tetap tersimpan');
    const deleted = await request('07-delete-game', 'DELETE', '/games/' + createdId);
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.id, createdId);
    const missing = await request('07b-get-setelah-delete', 'GET', '/games/' + createdId);
    assert.equal(missing.status, 404);
    const final = (await pool.query('SELECT * FROM games ORDER BY id')).rows;
    assert.deepEqual(final, initial);
    save('07c-postgresql-setelah-delete', { checkedAt: new Date().toISOString(), sql: 'SELECT * FROM games ORDER BY id;', count: final.length, rows: final, initialDataUnchanged: true });
    check('DELETE: HTTP 200; GET ulang HTTP 404; PostgreSQL kembali sama persis dengan data awal');
    result.success = true;
  } catch (error) {
    result.success = false;
    // Jangan menuliskan stack/objek koneksi yang mungkin berisi kredensial.
    result.error = error.code || (error.name === 'AssertionError' ? error.message.split('\n')[0] : error.name);
    console.log('FAIL: ' + result.error);
    if (createdId) {
      try {
        await pool.query('DELETE FROM games WHERE id = $1 AND nama = $2', [createdId, 'Game Testing Tugas 10']);
        result.failureCleanup = 'Game sementara milik pengujian dibersihkan berdasarkan ID hasil POST dan nama';
      } catch { result.failureCleanup = 'Gagal; periksa ID sementara di hasil-pengujian.json'; }
    }
  } finally {
    await pool.end();
    result.finishedAt = new Date().toISOString();
    save('hasil-pengujian', result);
    if (!result.success) process.exitCode = 1;
  }
})();
