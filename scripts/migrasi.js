'use strict';
/**
 * PINDAH DATA dari Google Sheet aplikasi Keuangan ke PostgreSQL.
 *
 * 1. Buka Google Sheet aplikasi Keuangan → File → Download → Microsoft Excel (.xlsx)
 * 2. (Opsional) Buka spreadsheet Aplikasi Jamaah → download .xlsx juga
 * 3. Jalankan:
 *      DATABASE_URL=postgres://... node scripts/migrasi.js keuangan.xlsx [--jamaah jamaah.xlsx]
 *
 * Semua isi tabel di PostgreSQL DIGANTI dengan isi file (aman dijalankan ulang,
 * misalnya H-1 lalu sekali lagi pada hari pindah).
 */
const ExcelJS = require('exceljs');
const { pool, q, tx, insertBanyak } = require('../src/db');
const { setupAwal, simpanJamaahDariTabel_ } = require('../src/app');


/* ---------- membaca sel Excel ---------- */
function nilai(c) {
  if (c == null) return '';
  if (c instanceof Date) return c;
  if (typeof c === 'object') {
    if ('result' in c) return nilai(c.result);
    if (c.richText) return c.richText.map(t => t.text).join('');
    if ('text' in c) return String(c.text);
    if (c.error) return '';
  }
  return c;
}
const teks = v => { v = nilai(v); return v instanceof Date ? tgl(v) : String(v == null ? '' : v).trim(); };
const angka = v => { v = nilai(v); if (typeof v === 'number') return Math.round(v); const s = String(v || '').replace(/[^\d-]/g, ''); return Number(s) || 0; };
const bool = v => { v = nilai(v); return v === true || String(v).trim().toUpperCase() === 'TRUE'; };
const pad = n => ('0' + n).slice(-2);
/** Tanggal di file Excel dari Google Sheets = jam dinding WIB, dibaca ExcelJS sebagai UTC. */
function tgl(v) {
  v = nilai(v);
  if (v instanceof Date) return v.getUTCFullYear() + '-' + pad(v.getUTCMonth() + 1) + '-' + pad(v.getUTCDate());
  const s = String(v || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return m[3] + '-' + pad(m[2]) + '-' + pad(m[1]);
  return '';
}
function bulan(v) {
  v = nilai(v);
  if (v instanceof Date) return v.getUTCFullYear() + '-' + pad(v.getUTCMonth() + 1);
  const m = String(v || '').trim().match(/^(\d{4})-(\d{1,2})/);
  return m ? m[1] + '-' + pad(m[2]) : '';
}
/** Waktu (tanggal+jam) WIB → timestamp. */
function waktu(v) {
  v = nilai(v);
  if (v instanceof Date) return new Date(v.getTime() - 7 * 3600 * 1000).toISOString();
  return null;
}

function bacaSheet(wb, nama, wajib) {
  const ws = wb.getWorksheet(nama);
  if (!ws) { if (wajib) throw new Error('Sheet "' + nama + '" tidak ada di file.'); return null; }
  const rows = [], nKolom = Math.max(ws.columnCount, 16);
  ws.eachRow({ includeEmpty: false }, row => {
    const r = [];
    for (let i = 1; i <= nKolom; i++) r.push(nilai(row.getCell(i).value));
    rows.push(r);
  });
  const h = (rows.shift() || []).map(x => String(x || '').trim());
  return { h, rows };
}

/** keu, jamaah: path file atau Buffer .xlsx. Mengembalikan teks laporan. */
async function migrasi(keu, jamaah) {
  const out = [];
  const console = { log: (...a) => out.push(a.join(' ')), warn: (...a) => out.push(a.join(' ')) };
  const baca = async (wb, x) => { if (Buffer.isBuffer(x)) await wb.xlsx.load(x); else await wb.xlsx.readFile(x); };
  const wb = new ExcelJS.Workbook();
  await baca(wb, keu);
  console.log('Sheet di file:', wb.worksheets.map(w => w.name).join(', '));
  await setupAwal(); // buat tabel bila belum ada

  const S = {};
  ['Kelompok', 'Pos', 'Kategori', 'Target', 'Transaksi', 'SetoranJamaah', 'Pengguna', 'BuktiSetor', 'Log'].forEach(n => {
    S[n] = bacaSheet(wb, n, ['Kelompok', 'Pos', 'Kategori', 'Transaksi', 'Pengguna'].indexOf(n) >= 0);
  });

  const hitung = {};
  // Siapkan semua baris dulu (cek dobel di sini), lalu simpan sekaligus.
  const unik = (rows, kunci) => { const ada = {}, out = []; rows.forEach(r => { const k = kunci(r); if (ada[k]) return; ada[k] = 1; out.push(r); }); return out; };
  const GOL = ['Titipan Daerah/Pusat', 'Dana Desa', 'Kas Khusus', 'Kas Kelompok'];
  const kel = unik(S.Kelompok.rows.filter(r => teks(r[0])).map(r => [teks(r[0]), bool(r[1])]), r => r[0]);
  const pos = unik(S.Pos.rows.filter(r => teks(r[0])).map(r => [teks(r[0]), GOL.indexOf(teks(r[1])) >= 0 ? teks(r[1]) : 'Dana Desa', bool(r[2])]), r => r[0]);
  const kat = unik(S.Kategori.rows.filter(r => teks(r[0])).map(r => [teks(r[0]), teks(r[1]) === 'Keluar' ? 'Keluar' : 'Masuk', teks(r[2]), bool(r[3]), bool(r[4]), bool(r[5])]), r => r[0]);
  const tgt = S.Target ? S.Target.rows.filter(r => teks(r[0])).map(r => [teks(r[0]), teks(r[1]), teks(r[2]), angka(r[3]), bulan(r[4]), bulan(r[5])]) : [];
  const trx = [], idAda = {};
  let lewat = 0, dobel = 0;
  for (const r of S.Transaksi.rows) {
    const id = teks(r[0]); if (!id) continue;
    const t = tgl(r[1]);
    if (!t) { lewat++; console.warn('  Lewati transaksi tanpa tanggal valid:', id); continue; }
    if (idAda[id]) { dobel++; console.warn('  ID transaksi dobel, baris kedua dilewati:', id); continue; }
    idAda[id] = 1;
    trx.push([id, t, teks(r[2]) === 'Keluar' ? 'Keluar' : 'Masuk', teks(r[3]), teks(r[4]), teks(r[5]), teks(r[6]), Math.abs(angka(r[7])), teks(r[8]), waktu(r[9]) || new Date().toISOString(), teks(r[10])]);
  }
  hitung.transaksiDilewati = lewat; hitung.transaksiDobel = dobel;
  const sj = S.SetoranJamaah ? S.SetoranJamaah.rows.filter(r => teks(r[2])).map(r =>
    [bulan(r[0]) || teks(r[0]), tgl(r[1]) || (bulan(r[0]) + '-01'), teks(r[2]), teks(r[3]), teks(r[4]), teks(r[5]), angka(r[6]), teks(r[7]), waktu(r[8]) || new Date().toISOString()]) : [];
  const usr = unik(S.Pengguna.rows.filter(r => teks(r[0])).map(r => {
    const peran = teks(r[2]).toLowerCase();
    return [teks(r[0]).toLowerCase(), teks(r[1]), ['admin', 'bendahara', 'pengurus', 'mumi'].indexOf(peran) >= 0 ? peran : 'pengurus', teks(r[3]), teks(r[4]), teks(r[5]), bool(r[6])];
  }), r => r[0]);
  const bsMap = {};
  if (S.BuktiSetor) S.BuktiSetor.rows.forEach(r => {
    const b = bulan(r[0]) || teks(r[0]); if (!b || !teks(r[1])) return;
    bsMap[b + '|' + teks(r[1])] = [b, teks(r[1]), tgl(r[2]) || teks(r[2]), jamStr(r[3]), teks(r[4]), teks(r[5]), teks(r[6]), angka(r[7]), angka(r[8]), angka(r[9]), teks(r[10]), teks(r[11]), waktu(r[12]) || new Date().toISOString(), teks(r[13]) || 'Draft'];
  });
  const lg = S.Log ? S.Log.rows.filter(r => teks(r[2])).map(r => [waktu(r[0]) || new Date().toISOString(), teks(r[1]), teks(r[2]), teks(r[3])]) : [];

  await tx(async () => {
    await q('TRUNCATE kelompok, pos, kategori, target, transaksi, setoran_jamaah, bukti_setor, pengguna, log, sesi RESTART IDENTITY');
    await insertBanyak('kelompok', ['nama', 'aktif'], kel);
    await insertBanyak('pos', ['nama', 'golongan', 'aktif'], pos);
    await insertBanyak('kategori', ['nama', 'jenis', 'pos', 'form_setoran', 'aktif', 'per_jamaah'], kat);
    await insertBanyak('target', ['program', 'kategori', 'kelompok', 'target', 'mulai', 'selesai'], tgt);
    await insertBanyak('transaksi', ['id', 'tanggal', 'jenis', 'pos', 'kategori', 'kelompok', 'keterangan', 'jumlah', 'dicatat_oleh', 'waktu_input', 'diubah'], trx);
    await insertBanyak('setoran_jamaah', ['bulan', 'tanggal', 'id_jamaah', 'nama', 'kelompok', 'uraian', 'jumlah', 'dicatat_oleh', 'waktu'], sj);
    await insertBanyak('pengguna', ['username', 'nama', 'peran', 'kelompok', 'password_hash', 'salt', 'aktif'], usr);
    await insertBanyak('bukti_setor', ['bulan', 'kelompok', 'tanggal_setor', 'jam', 'disetor_oleh', 'diterima_oleh', 'tempat', 'total_daerah', 'total_desa', 'total', 'keterangan', 'dicatat_oleh', 'waktu', 'status'], Object.values(bsMap));
    await insertBanyak('log', ['waktu', 'username', 'aksi', 'detail'], lg);
  });

  if (jamaah) {
    const wj = new ExcelJS.Workbook();
    await baca(wj, jamaah);
    const s = bacaSheet(wj, 'Jamaah', true);
    const n = await simpanJamaahDariTabel_([s.h].concat(s.rows.map(r => r.map(x => teks(x)))));
    console.log('Jamaah:', n, 'orang');
  }

  // Ringkasan untuk dicocokkan dengan Google Sheet
  for (const t of ['kelompok', 'pos', 'kategori', 'target', 'transaksi', 'setoran_jamaah', 'bukti_setor', 'pengguna', 'log', 'jamaah']) {
    console.log(('  ' + t).padEnd(18), (await q('SELECT count(*)::int AS n FROM ' + t))[0].n, 'baris');
  }
  if (hitung.transaksiDilewati || hitung.transaksiDobel) console.log('  PERHATIAN: transaksi dilewati', hitung.transaksiDilewati, '| ID dobel', hitung.transaksiDobel);
  console.log('\nSaldo per pos (semua transaksi, cocokkan dengan Beranda aplikasi lama):');
  const saldo = await q(`SELECT pos, SUM(CASE WHEN jenis='Masuk' THEN jumlah ELSE -jumlah END)::bigint AS saldo FROM transaksi GROUP BY pos ORDER BY pos`);
  saldo.forEach(r => console.log('  ' + r.pos.padEnd(32), Number(r.saldo).toLocaleString('id-ID')));
  console.log('\nSelesai. Catatan: Pengaturan (nama Kyai, KU, kota, daftar KU penyetor) diisi ulang lewat menu Pengaturan di aplikasi baru.');
  return out.join('\n');
}

function jamStr(v) {
  v = nilai(v);
  if (v instanceof Date) return pad(v.getUTCHours()) + ':' + pad(v.getUTCMinutes());
  if (typeof v === 'number') { const m = Math.round(v * 24 * 60); return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); }
  return String(v || '').trim();
}

module.exports = { migrasi };

if (require.main === module) {
  const argv = process.argv.slice(2);
  const iJ = argv.indexOf('--jamaah');
  const fileJamaah = iJ >= 0 ? argv[iJ + 1] : '';
  const fileKeu = argv.filter((a, i) => /\.xlsx$/i.test(a) && (iJ < 0 || i !== iJ + 1))[0];
  if (!fileKeu) { console.error('Pakai: node scripts/migrasi.js keuangan.xlsx [--jamaah jamaah.xlsx]'); process.exit(1); }
  migrasi(fileKeu, fileJamaah).then(t => { console.log(t); return pool.end(); })
    .catch(e => { console.error('GAGAL:', e.message); pool.end(); process.exit(1); });
}
