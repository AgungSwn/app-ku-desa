'use strict';
const { Pool, types } = require('pg');
const { AsyncLocalStorage } = require('async_hooks');

types.setTypeParser(1082, v => v);          // DATE -> 'yyyy-mm-dd'
types.setTypeParser(20, v => Number(v));    // BIGINT -> number (rupiah aman < 2^53)

const ssl = process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl, max: 5 });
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

module.exports = { pool, q, tx };
