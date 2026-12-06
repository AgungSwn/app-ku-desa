'use strict';
const { Pool, types } = require('pg');
const { AsyncLocalStorage } = require('async_hooks');

types.setTypeParser(1082, v => v);          // DATE -> 'yyyy-mm-dd'
types.setTypeParser(20, v => Number(v));    // BIGINT -> number (rupiah aman < 2^53)

const url = process.env.DATABASE_URL || '';
if (!url) console.error('DATABASE_URL belum diisi. Isi dengan connection string dari Neon.');
// Neon (dan database online lain) wajib SSL. Database lokal (localhost) tidak.
const lokal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const ssl = lokal || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: true };
const pool = new Pool({ connectionString: url, ssl, max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 20000 });
// Neon menutup koneksi yang menganggur; jangan sampai server mati karenanya.
pool.on('error', e => console.warn('Koneksi database terputus (akan dibuka ulang otomatis):', e.message));
const als = new AsyncLocalStorage();

/** Jalankan query. Di dalam tx() otomatis memakai koneksi transaksi yang sama. */
async function q(sql, params) {
  const c = als.getStore();
  const r = await (c || pool).query(sql, params);
  return r.rows;
}

// Pengganti LockService: semua penulisan berjalan bergiliran + dalam satu transaksi database.
let antrian = Promise.resolve();
function tx(fn) {
  if (als.getStore()) return fn();             // sudah di dalam transaksi
  const jalan = antrian.then(async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Pengganti LockService antar-server (Vercel bisa menjalankan beberapa salinan sekaligus)
      await client.query('SELECT pg_advisory_xact_lock(727001)');
      const hasil = await als.run(client, fn);
      await client.query('COMMIT');
      return hasil;
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch (e2) { }
      throw e;
    } finally {
      client.release();
    }
  });
  antrian = jalan.catch(() => { });
  return jalan;
}

/** Simpan banyak baris sekaligus (jauh lebih cepat daripada satu per satu lewat internet). */
async function insertBanyak(tabel, kolom, rows, akhiran) {
  const per = Math.max(1, Math.floor(30000 / kolom.length));
  for (let i = 0; i < rows.length; i += per) {
    const potong = rows.slice(i, i + per), params = [];
    const values = potong.map(r => '(' + kolom.map((_, j) => { params.push(r[j]); return '$' + params.length; }).join(',') + ')').join(',');
    await q('INSERT INTO ' + tabel + ' (' + kolom.join(',') + ') VALUES ' + values + ' ' + (akhiran || ''), params);
  }
}

module.exports = { pool, q, tx, insertBanyak };
