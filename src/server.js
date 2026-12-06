'use strict';
const path = require('path');
const express = require('express');
const { API, setupAwal } = require('./app');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
// Halaman pindah data (hanya aktif kalau variabel MIGRASI_KUNCI diisi). Hapus variabel itu setelah selesai pindah.
app.post('/migrasi', express.json({ limit: '60mb' }), async (req, res) => {
  const kunci = process.env.MIGRASI_KUNCI || '';
  if (kunci.length < 8) return res.status(404).json({ ok: false, error: 'Halaman pindah data tidak aktif.' });
  const b = req.body || {};
  const a = Buffer.from(String(b.kunci || '')), k = Buffer.from(kunci);
  if (a.length !== k.length || !require('crypto').timingSafeEqual(a, k)) return res.status(403).json({ ok: false, error: 'Kunci salah.' });
  try {
    const { migrasi } = require('../scripts/migrasi');
    const laporan = await migrasi(Buffer.from(String(b.keuangan || ''), 'base64'), b.jamaah ? Buffer.from(String(b.jamaah), 'base64') : null);
    res.json({ ok: true, laporan });
  } catch (e) {
    res.json({ ok: false, error: e.message });
  }
});

app.use(express.json({ limit: '5mb' }));

app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'same-origin');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// Pengganti google.script.run: tampilan memanggil POST /api/<namaFungsi> dengan { args: [...] }
app.post('/api/:fn', async (req, res) => {
  const fn = Object.prototype.hasOwnProperty.call(API, req.params.fn) ? API[req.params.fn] : null;
  if (!fn) return res.status(404).json({ ok: false, error: 'Fungsi tidak dikenal.' });
  const args = Array.isArray(req.body && req.body.args) ? req.body.args : [];
  try {
    const hasil = await fn(...args);
    res.json({ ok: true, hasil: hasil === undefined ? null : hasil });
  } catch (e) {
    const pesan = (e && e.message) || String(e);
    if (!/SESI_HABIS/.test(pesan) && (!e || e.code)) console.error(req.params.fn, e); // error database dll.
    res.status(200).json({ ok: false, error: e && e.code ? 'Terjadi kesalahan di server, coba lagi.' : pesan });
  }
});

app.get('/health', (req, res) => res.send('ok'));
app.use(express.static(path.join(__dirname, '..', 'public'), { index: 'index.html', maxAge: 0 }));

const PORT = Number(process.env.PORT) || 3000;
setupAwal()
  .then(pesan => {
    console.log(pesan);
    app.listen(PORT, () => console.log('Aplikasi Keuangan berjalan di port ' + PORT));
  })
  .catch(e => { console.error('Gagal menyiapkan database:', e); process.exit(1); });
