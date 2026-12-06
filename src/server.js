'use strict';
/**
 * Server web. Dipakai dua cara:
 *  - Vercel: file ini di-export (module.exports = app); folder public/ dilayani CDN Vercel.
 *  - Komputer sendiri / server biasa: `npm start` → mendengarkan di PORT (default 3000).
 */
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { API, setupAwal } = require('./app');
const { infoUrl } = require('./db');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'same-origin');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// Siapkan tabel database sekali per server yang menyala. Database gratis (Neon) bisa sedang "tidur": coba beberapa kali.
async function siapkanDb(coba) {
  try { return await setupAwal(); }
  catch (e) {
    if (coba >= 4) throw e;
    console.warn('Database belum siap (' + e.message + '), coba lagi 3 detik...');
    await new Promise(r => setTimeout(r, 3000));
    return siapkanDb(coba + 1);
  }
}
let siap = null;
function pastikanDb() {
  if (!siap) siap = siapkanDb(1).catch(e => { siap = null; throw e; });
  return siap;
}
app.use(['/api', '/migrasi'], async (req, res, next) => {
  try { await pastikanDb(); next(); }
  catch (e) {
    console.error('Gagal menyiapkan database:', e);
    res.status(503).json({ ok: false, error: 'Database belum bisa dihubungi. Periksa DATABASE_URL, lalu coba lagi sebentar.\n' +
      'Detail: ' + ((e && (e.message || e.code)) || String(e)) + '\nAlamat yang dipakai: ' + infoUrl() });
  }
});

// Halaman pindah data (hanya aktif kalau variabel MIGRASI_KUNCI diisi). Hapus variabel itu setelah selesai pindah.
app.post('/migrasi', express.json({ limit: '60mb' }), async (req, res) => {
  const kunci = process.env.MIGRASI_KUNCI || '';
  if (kunci.length < 8) return res.status(404).json({ ok: false, error: 'Halaman pindah data tidak aktif (variabel MIGRASI_KUNCI belum diisi).' });
  const b = req.body || {};
  const a = Buffer.from(String(b.kunci || '')), k = Buffer.from(kunci);
  if (a.length !== k.length || !crypto.timingSafeEqual(a, k)) return res.status(403).json({ ok: false, error: 'Kunci salah.' });
  try {
    const { migrasi } = require('../scripts/migrasi');
    const laporan = await migrasi(Buffer.from(String(b.keuangan || ''), 'base64'), b.jamaah ? Buffer.from(String(b.jamaah), 'base64') : null);
    res.json({ ok: true, laporan });
  } catch (e) {
    res.json({ ok: false, error: e.message });
  }
});

// Pengganti google.script.run: tampilan memanggil POST /api/<namaFungsi> dengan { args: [...] }
app.post('/api/:fn', express.json({ limit: '4mb' }), async (req, res) => {
  const fn = Object.prototype.hasOwnProperty.call(API, req.params.fn) ? API[req.params.fn] : null;
  if (!fn) return res.status(404).json({ ok: false, error: 'Fungsi tidak dikenal.' });
  const args = Array.isArray(req.body && req.body.args) ? req.body.args : [];
  try {
    const hasil = await fn(...args);
    res.json({ ok: true, hasil: hasil === undefined ? null : hasil });
  } catch (e) {
    const pesan = (e && e.message) || String(e);
    if (e && e.code) console.error(req.params.fn, e); // error database dll.
    res.json({ ok: false, error: e && e.code ? 'Terjadi kesalahan di server, coba lagi.' : pesan });
  }
});

app.get('/health', (req, res) => res.send('ok'));

// Cek sambungan database (tanpa membuka data apa pun). Buka di browser: /cek-db
app.get('/cek-db', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const hasil = { alamat: infoUrl() };
  try {
    const r = await require('./db').q('SELECT version() AS v, now() AS w');
    hasil.sambung = 'OK: ' + String(r[0].v).split(' ').slice(0, 2).join(' ');
    try { await pastikanDb(); hasil.tabel = 'OK'; } catch (e) { hasil.tabel = 'GAGAL: ' + e.message; }
  } catch (e) {
    hasil.sambung = 'GAGAL: ' + (e.message || e.code || String(e));
  }
  res.json(hasil);
});

// Di Vercel baris ini diabaikan (public/ dilayani CDN); dipakai saat dijalankan di komputer sendiri.
app.use(express.static(path.join(__dirname, '..', 'public'), { index: 'index.html', maxAge: 0 }));

// Jangan biarkan error tak tertangkap membuat Express menampilkan halaman error bawaan.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ ok: false, error: err.type === 'entity.too.large' ? 'File terlalu besar.' : 'Terjadi kesalahan di server.' });
});

module.exports = app;

if (require.main === module && !process.env.VERCEL) {
  const PORT = Number(process.env.PORT) || 3000;
  pastikanDb()
    .then(pesan => {
      console.log(pesan);
      app.listen(PORT, () => console.log('Aplikasi Keuangan berjalan di port ' + PORT));
    })
    .catch(e => { console.error('Gagal menyiapkan database:', e); process.exit(1); });
}
