'use strict';
const { Pool, types } = require('pg');
const { AsyncLocalStorage } = require('async_hooks');

types.setTypeParser(1082, v => v);          // DATE -> 'yyyy-mm-dd'
types.setTypeParser(20, v => Number(v));    // BIGINT -> number (rupiah aman < 2^53)

/**
 * Bersihkan DATABASE_URL: bisa saja tersalin dengan spasi, tanda kutip, atau awalan "psql '...'"
 * dari dashboard Neon. Ambil hanya bagian postgresql://... saja.
 */
function bersihkanUrl(mentah) {
  const s = String(mentah || '').trim();
  const m = s.match(/postgres(?:ql)?:\/\/[^\s'"]+/i);
  return m ? m[0] : s;
}
const url = bersihkanUrl(process.env.DATABASE_URL);
if (!url) console.error('DATABASE_URL belum diisi. Isi dengan connection string dari Neon.');

// Neon memberi "?sslmode=require&channel_binding=require". Parameter itu khusus psql/libpq,
// jadi dibuang dari URL. Keamanan tetap terjaga: koneksi selalu SSL dengan sertifikat yang diperiksa.
let connStr = url;
try {
  const u = new URL(url);
  u.searchParams.delete('channel_binding');
  // SSL diatur di bawah (lebih jelas daripada lewat sslmode di URL)
  u.searchParams.delete('sslmode');
  connStr = u.toString();
} catch (e) { /* URL tidak valid: biarkan, error akan terlihat saat menyambung */ }

const lokal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const ssl = lokal ? undefined : { rejectUnauthorized: true };
const pool = new Pool({ connectionString: connStr, ssl, max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 20000 });
// Neon menutup koneksi yang menganggur; jangan sampai server mati karenanya.
pool.on('error', e => console.warn('Koneksi database terputus (akan dibuka ulang otomatis):', e.message));

/** Info aman untuk diagnosa (tanpa password). */
function infoUrl() {
  if (!url) return 'DATABASE_URL KOSONG / tidak terbaca';
  try { const u = new URL(url); return u.protocol + '//' + decodeURIComponent(u.username) + ':***@' + u.host + u.pathname; }
  catch (e) { return 'DATABASE_URL tidak berbentuk alamat yang benar (awalnya: "' + url.slice(0, 12) + '...")'; }
}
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

module.exports = { pool, q, tx, insertBanyak, infoUrl };
