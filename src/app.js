'use strict';
/* Konstanta disalin apa adanya dari code.gs (Apps Script). */
const APP_NAME = 'Keuangan Desa Candi Badut';
const SESSION_DETIK = 6 * 3600;
const SH = { TRX: 'Transaksi', POS: 'Pos', KAT: 'Kategori', KEL: 'Kelompok', TGT: 'Target', SJ: 'SetoranJamaah', USR: 'Pengguna', LOG: 'Log' };
const JAMAAH_SS_ID_AWAL = '1XxF464yafl6Oi5K4c23K8Y5WZpTiryl4Xjp8IFw_BqI';
const JAMAAH_SHEET = 'Jamaah';
const KATEGORI_PEMBELA_AWAL = 'Bapak Bapak, Ibu Ibu, Muda Mudi';

const G_TITIPAN = 'Titipan Daerah/Pusat';
const G_DESA = 'Dana Desa';
const G_KHUSUS = 'Kas Khusus';
const G_KELOMPOK = 'Kas Kelompok';
const GOLONGAN = [G_TITIPAN, G_DESA, G_KHUSUS, G_KELOMPOK];
const POS_KAS_KELOMPOK = '[Kas Kelompok]'; // diganti otomatis menjadi "Kas <nama kelompok>"
const PREFIX_RJ = 'RJ-';                    // ID transaksi hasil rekap setoran jamaah

const KEL_DESA = 'Desa';
const KELOMPOK_AWAL = ['Candi Badut', 'Dinoyo', 'Gasek', 'Landungsari', KEL_DESA];

const POS_AWAL = [
  ['SR/IR (%)', G_TITIPAN], ['KCM ke Pusat', G_TITIPAN], ['Jatah Daerah', G_TITIPAN],
  ['Siar-Siar Daerah', G_TITIPAN], ['Infaq Masjid Daerah', G_TITIPAN], ['Shodaqoh Jimpitan', G_TITIPAN],
  ['Shodaqoh Kematian', G_TITIPAN], ['Kesanggupan PGSBI', G_TITIPAN], ['Angsuran ke Pusat', G_TITIPAN],
  ['Majalah Nuansa', G_TITIPAN], ['Hadist', G_TITIPAN], ['Kalender', G_TITIPAN],
  ['Shodaqoh Kotak GSBI', G_TITIPAN], ["Dhuafa' & Keilmuan Daerah", G_TITIPAN], ['Lain-lain Daerah', G_TITIPAN],
  ['Dana Operasional Desa', G_DESA], ['Dana Jariyah Desa', G_DESA], ['Dana Kesehatan', G_DESA],
  ["Dana Duafa'", G_DESA], ['Dana Anak Yatim', G_DESA], ['Dana Tim Pernikahan Desa', G_DESA],
  ['Kas Muda-Mudi', G_KHUSUS],
  ['Kas Candi Badut', G_KELOMPOK], ['Kas Dinoyo', G_KELOMPOK], ['Kas Gasek', G_KELOMPOK], ['Kas Landungsari', G_KELOMPOK]
];

// Uraian yang diisi per jamaah (kolom "Per Jamaah" di sheet Kategori)
const URAIAN_PER_JAMAAH = ['SR (%)', 'Dana KCM', 'Siar-Siar Daerah', 'Masjid Daerah', 'Beras Jimpitan', 'Jatah Daerah',
  'Jatah Desa', 'Masjid/Jariyah Desa', "Duafa' Desa", 'Pernikahan',
  'Kas Kelompok', 'Keilmuan', 'Masjid Kelompok', 'Kesmub', 'Qurban'];
// Uraian kas kelompok (tetap di kelompok, tidak disetor ke Desa)
const KATEGORI_KELOMPOK = [
  ['Kas Kelompok', 'Masuk', POS_KAS_KELOMPOK, false],
  ['Keilmuan', 'Masuk', POS_KAS_KELOMPOK, false],
  ['Masjid Kelompok', 'Masuk', POS_KAS_KELOMPOK, false],
  ['Kesmub', 'Masuk', POS_KAS_KELOMPOK, false],
  ['Qurban', 'Masuk', POS_KAS_KELOMPOK, false]
];

// [Nama, Jenis, Pos default ('' = dipilih saat input), tampil di Form Setoran Kelompok]
const KATEGORI_AWAL = [
  // --- urutan mengikuti "Rekap Pembelaan Bulanan" kelompok ---
  ['SR (%)', 'Masuk', 'SR/IR (%)', true],
  ['Siar-Siar Daerah', 'Masuk', 'Siar-Siar Daerah', true],
  ['Masjid Daerah', 'Masuk', 'Infaq Masjid Daerah', true],
  ['Jatah Daerah', 'Masuk', 'Jatah Daerah', true],
  ['Kematian', 'Masuk', 'Shodaqoh Kematian', true],
  ['Dana KCM', 'Masuk', 'KCM ke Pusat', true],
  ['Majalah Nuansa', 'Masuk', 'Majalah Nuansa', true],
  ['Beras Jimpitan', 'Masuk', 'Shodaqoh Jimpitan', true],
  ['GSBI', 'Masuk', 'Kesanggupan PGSBI', true],
  ['Jatah Desa', 'Masuk', 'Dana Operasional Desa', true],
  ['Masjid/Jariyah Desa', 'Masuk', 'Dana Jariyah Desa', true],
  ["Duafa' Desa", 'Masuk', "Dana Duafa'", true],
  ['Infaq Teks', 'Masuk', 'Dana Operasional Desa', true],
  ["Infaq Jum'at", 'Masuk', 'Dana Operasional Desa', true],
  ['Pernikahan', 'Masuk', 'Dana Tim Pernikahan Desa', true],
  ['Snack Daerahan', 'Masuk', 'Dana Operasional Desa', true],
  ['Snack Pengajian Desa', 'Masuk', 'Dana Operasional Desa', true],
  ['Kalender', 'Masuk', 'Kalender', true],
  ['Hadist', 'Masuk', 'Hadist', true],
  ['Kotak GSBI', 'Masuk', 'Shodaqoh Kotak GSBI', true],
  ["Dhuafa' & Keilmuan", 'Masuk', "Dhuafa' & Keilmuan Daerah", true],
  ['Angsuran ke Pusat', 'Masuk', 'Angsuran ke Pusat', true],
  ['Infaq Kesehatan', 'Masuk', 'Dana Kesehatan', true],
  ['Infaq Anak Yatim', 'Masuk', 'Dana Anak Yatim', true],
  ['Sumbangan Bencana', 'Masuk', 'Lain-lain Daerah', true],
  // --- pemasukan tingkat Desa (infaq pengajian/musyawarah) ---
  ['Infaq Pengurus Total Desa', 'Masuk', 'Dana Operasional Desa', false],
  ['Infaq Pengajian MT/MS', 'Masuk', 'Dana Operasional Desa', false],
  ['Infaq Musyawarah Pleno Desa', 'Masuk', 'Dana Operasional Desa', false],
  ['Infaq Pengajian Ibu Ibu Desa', 'Masuk', 'Dana Operasional Desa', false],
  ['Infaq Sambung Total Desa', 'Masuk', 'Dana Operasional Desa', false],
  ['Infaq Turba Desa', 'Masuk', 'Dana Operasional Desa', false],
  // --- pemasukan lain ---
  ['Pemasukan Lain', 'Masuk', '', false],
  ['Hasil Rombeng', 'Masuk', 'Kas Muda-Mudi', false],
  ['Iuran Muda-Mudi', 'Masuk', 'Kas Muda-Mudi', false],
  ['Infaq Muda-Mudi', 'Masuk', 'Kas Muda-Mudi', false],
  ['Kegiatan Muda-Mudi', 'Keluar', 'Kas Muda-Mudi', false],
  // --- pengeluaran ---
  ['Setor ke Daerah/Pusat', 'Keluar', '', false],
  ['Konsumsi / Snack', 'Keluar', '', false],
  ['Operasional & ATK', 'Keluar', '', false],
  ['Kegiatan / Acara', 'Keluar', '', false],
  ["Santunan Duafa'", 'Keluar', "Dana Duafa'", false],
  ['Santunan Anak Yatim', 'Keluar', 'Dana Anak Yatim', false],
  ['Bantuan Kesehatan / Jenguk', 'Keluar', 'Dana Kesehatan', false],
  ['Bantuan Pernikahan', 'Keluar', 'Dana Tim Pernikahan Desa', false],
  ['Pembangunan / Pemeliharaan', 'Keluar', '', false],
  ['Lain-lain', 'Keluar', '', false]
];

// Kategori sistem (tidak ada di sheet Kategori, boleh Masuk/Keluar)
const KAT_SALDO_AWAL = 'Saldo Awal';
const KAT_PINDAH = 'Pindah Dana';
const KAT_SETOR = 'Setor ke Daerah/Pusat';

const TARGET_AWAL = [
  ['Jatah Desa 2026', 'Jatah Desa', 'Candi Badut', 27000000, '2026-01', '2026-12'],
  ['Jatah Desa 2026', 'Jatah Desa', 'Gasek', 5500000, '2026-01', '2026-12'],
  ['Jatah Desa 2026', 'Jatah Desa', 'Dinoyo', 7000000, '2026-01', '2026-12'],
  ['Jatah Desa 2026', 'Jatah Desa', 'Landungsari', 14500000, '2026-01', '2026-12'],
  ['Jatah Daerah 2026', 'Jatah Daerah', 'Candi Badut', 57000000, '2026-01', '2026-12'],
  ['Jatah Daerah 2026', 'Jatah Daerah', 'Gasek', 11500000, '2026-01', '2026-12'],
  ['Jatah Daerah 2026', 'Jatah Daerah', 'Dinoyo', 15000000, '2026-01', '2026-12'],
  ['Jatah Daerah 2026', 'Jatah Daerah', 'Landungsari', 30500000, '2026-01', '2026-12'],
  ['GSBI Tahap VII', 'GSBI', 'Candi Badut', 31095000, '2026-08', '2027-01'],
  ['GSBI Tahap VII', 'GSBI', 'Gasek', 5370000, '2026-08', '2027-01'],
  ['GSBI Tahap VII', 'GSBI', 'Dinoyo', 6085000, '2026-08', '2027-01'],
  ['GSBI Tahap VII', 'GSBI', 'Landungsari', 11115000, '2026-08', '2027-01']
];

const PERAN = ['admin', 'bendahara', 'pengurus', 'mumi'];
const POS_MUMI = 'Kas Muda-Mudi'; // dikelola akun peran "mumi" (Ketua Muda-Mudi Desa)

const crypto = require('crypto');
const { q, tx } = require('./db');

const TZ = 'Asia/Jakarta';

/* ===================================================================
 *  PENGGANTI LAYANAN GOOGLE (Utilities, Cache, Properties)
 * =================================================================== */

/** Format tanggal zona Asia/Jakarta. pola: 'yyyy-MM-dd' | 'yyyy-MM' | 'yyyy' | 'yyMMdd' | 'yyMMddHHmmss' | 'yyyy-MM-dd HH:mm' */
function fmt_(d, pola) {
  const p = {};
  new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).forEach(x => { p[x.type] = x.value; });
  return pola.replace('yyyy', p.year).replace('yy', p.year.slice(2)).replace('MM', p.month).replace('dd', p.day)
    .replace('HH', p.hour).replace('mm', p.minute).replace('ss', p.second);
}
function uuid_() { return crypto.randomUUID(); }
function sleep_(ms) { return new Promise(r => setTimeout(r, ms)); }
function rp_(n) { return Number(n).toLocaleString('id-ID'); }

const cache_ = new Map(); // pengganti CacheService untuk data kecil (jamaah, KU)
function cacheGet_(k) { const c = cache_.get(k); if (!c || c.t < Date.now()) return null; return c.v; }
function cachePut_(k, v, detik) { cache_.set(k, { v, t: Date.now() + detik * 1000 }); }
function cacheDel_(k) { cache_.delete(k); }

async function props_() {
  const o = {};
  (await q('SELECT kunci, nilai FROM pengaturan')).forEach(r => { o[r.kunci] = r.nilai; });
  return o;
}
async function setProps_(o) {
  for (const k of Object.keys(o)) {
    await q('INSERT INTO pengaturan (kunci, nilai) VALUES ($1,$2) ON CONFLICT (kunci) DO UPDATE SET nilai = EXCLUDED.nilai', [k, String(o[k] == null ? '' : o[k])]);
  }
}

/* ===================================================================
 *  HELPER (sama dengan versi Apps Script)
 * =================================================================== */

function aktif_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }

function hash_(password, salt) {
  return 'h$' + crypto.createHash('sha256').update(salt + '|' + password, 'utf8').digest('hex');
}

function teks_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max || 200);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function angka_(v, bolehMinus) {
  if (typeof v === 'number') return Math.round(bolehMinus ? v : Math.abs(v));
  const s = String(v == null ? '' : v).trim();
  const n = Number(s.replace(/[^\d]/g, '')) || 0;
  return bolehMinus && /^\s*-/.test(s) ? -n : n;
}

function tanggalStr_(v) {
  if (v instanceof Date) return fmt_(v, 'yyyy-MM-dd');
  const s = String(v || '').trim();
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  const m2 = s.match(/^(\d{1,2})\/\s*(\d{1,2})\/\s*(\d{4})/);
  if (m2) return m2[3] + '-' + ('0' + m2[2]).slice(-2) + '-' + ('0' + m2[1]).slice(-2);
  return s;
}

function bulanStr_(v) {
  if (v instanceof Date) return fmt_(v, 'yyyy-MM');
  const m = String(v || '').trim().match(/^(\d{4})-(\d{1,2})/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) : '';
}

function daftarBulan_(mulai, selesai) {
  const out = [];
  if (!mulai || !selesai) return out;
  let y = Number(mulai.substr(0, 4)), m = Number(mulai.substr(5, 2));
  for (let i = 0; i < 60; i++) {
    const s = y + '-' + ('0' + m).slice(-2);
    out.push(s);
    if (s >= selesai) break;
    m++; if (m > 12) { m = 1; y++; }
  }
  return out;
}

function slug_(s) { return String(s).toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 20); }
function bukanArus_(t) { return t.kategori === KAT_SALDO_AWAL || t.kategori === KAT_PINDAH; }
function hariIni_() { return fmt_(new Date(), 'yyyy-MM-dd'); }

/* ===================================================================
 *  BACA DATA (pengganti getDataRange().getValues())
 * =================================================================== */

async function readTrx_() {
  const v = await q('SELECT urut, id, tanggal, jenis, pos, kategori, kelompok, keterangan, jumlah, dicatat_oleh, diubah FROM transaksi ORDER BY urut');
  return v.map(r => ({ row: r.urut, id: r.id, tanggal: r.tanggal, jenis: r.jenis === 'Keluar' ? 'Keluar' : 'Masuk', pos: r.pos, kategori: r.kategori,
    kelompok: r.kelompok, keterangan: r.keterangan, jumlah: r.jumlah || 0, oleh: r.dicatat_oleh, diubah: r.diubah || '' }));
}

async function cariTrx_(id) {
  const r = (await q('SELECT urut, id, tanggal, jenis, pos, kategori, kelompok, keterangan, jumlah, dicatat_oleh, diubah FROM transaksi WHERE id = $1', [String(id || '')]))[0];
  if (!r) return null;
  return { row: r.urut, id: r.id, tanggal: r.tanggal, jenis: r.jenis, pos: r.pos, kategori: r.kategori, kelompok: r.kelompok, keterangan: r.keterangan, jumlah: r.jumlah, oleh: r.dicatat_oleh, diubah: r.diubah };
}

async function readSJ_() {
  const v = await q('SELECT urut, bulan, tanggal, id_jamaah, nama, kelompok, uraian, jumlah FROM setoran_jamaah ORDER BY urut');
  return v.map(r => ({ row: r.urut, bulan: r.bulan, tanggal: r.tanggal, id: r.id_jamaah, nama: r.nama, kelompok: r.kelompok, uraian: r.uraian, jumlah: r.jumlah || 0 }));
}

async function readBS_() {
  const v = await q('SELECT * FROM bukti_setor ORDER BY urut');
  return v.map(r => ({ bulan: r.bulan, kelompok: r.kelompok, tanggal: r.tanggal_setor, jam: r.jam, penyetor: r.disetor_oleh, penerima: r.diterima_oleh,
    tempat: r.tempat, tDaerah: r.total_daerah, tDesa: r.total_desa, total: r.total, keterangan: r.keterangan, oleh: r.dicatat_oleh, status: r.status || '' }));
}

async function readUsers_() {
  const v = await q('SELECT * FROM pengguna ORDER BY urut');
  return v.map(r => ({ username: r.username, nama: r.nama, peran: r.peran, kelompok: r.kelompok || '', hash: r.password_hash, salt: r.salt, aktif: r.aktif }));
}

async function cariUser_(username) {
  username = String(username || '').trim().toLowerCase();
  const r = (await q('SELECT * FROM pengguna WHERE username = $1', [username]))[0];
  return r ? { username: r.username, nama: r.nama, peran: r.peran, kelompok: r.kelompok || '', hash: r.password_hash, salt: r.salt, aktif: r.aktif } : null;
}

function publik_(u) { return { username: u.username, nama: u.nama, peran: u.peran, kelompok: (u.peran === 'admin' || u.peran === 'mumi') ? '' : u.kelompok }; }

async function listKelompok_(hanyaAktif) {
  const v = await q('SELECT nama, aktif FROM kelompok ORDER BY urut');
  return v.filter(r => !hanyaAktif || r.aktif).map(r => r.nama);
}

async function listPos_(hanyaAktif) {
  const v = await q('SELECT nama, golongan, aktif FROM pos ORDER BY urut');
  return v.filter(r => !hanyaAktif || r.aktif).map(r => ({ nama: r.nama, golongan: GOLONGAN.indexOf(r.golongan) >= 0 ? r.golongan : G_DESA, aktif: r.aktif }));
}

async function cariPos_(nama) { return (await listPos_(false)).filter(p => p.nama === nama)[0] || null; }

async function listKategori_(hanyaAktif) {
  const v = await q('SELECT * FROM kategori ORDER BY urut');
  return v.filter(r => !hanyaAktif || r.aktif)
    .map(r => ({ nama: r.nama, jenis: r.jenis === 'Keluar' ? 'Keluar' : 'Masuk', pos: r.pos || '', setoran: r.form_setoran, aktif: r.aktif, perJamaah: r.per_jamaah }));
}

async function pengaturan_() {
  const p = await props_();
  return { kyai: p.KYAI || '', ku: p.KU || '', kota: p.KOTA || 'Malang', jamaahSsId: p.JAMAAH_SS_ID || JAMAAH_SS_ID_AWAL, kuPenyetor: p.KU_PENYETOR || '', pembela: p.KATEGORI_PEMBELA || KATEGORI_PEMBELA_AWAL };
}

async function log_(username, aksi, detail) {
  try { await q('INSERT INTO log (username, aksi, detail) VALUES ($1,$2,$3)', [username, aksi, String(detail || '').slice(0, 1000)]); } catch (e) { }
}

/* ===================================================================
 *  TULIS TRANSAKSI
 * =================================================================== */

/** Pengganti barisTrx_ + appendRow. */
async function tambahTrx_(id, x, u) {
  await q('INSERT INTO transaksi (id, tanggal, jenis, pos, kategori, kelompok, keterangan, jumlah, dicatat_oleh) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [id, x.tanggal, x.jenis, x.pos, x.kategori, x.kelompok, x.ket, x.jumlah, u.username]);
}
async function ubahTrx_(id, x, u) {
  await q('UPDATE transaksi SET tanggal=$2, jenis=$3, pos=$4, kategori=$5, kelompok=$6, keterangan=$7, jumlah=$8, diubah=$9 WHERE id=$1',
    [id, x.tanggal, x.jenis, x.pos, x.kategori, x.kelompok, x.ket, x.jumlah, u.username + ' @ ' + fmt_(new Date(), 'yyyy-MM-dd HH:mm')]);
}

function idBaru_() {
  return 'TRX-' + fmt_(new Date(), 'yyMMdd') + '-' + uuid_().slice(0, 6).toUpperCase();
}

/** Validasi & normalisasi data transaksi. */
async function validasiTrx_(u, d) {
  const tanggal = String(d.tanggal || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw new Error('Tanggal tidak valid.');
  const jenis = d.jenis === 'Keluar' ? 'Keluar' : (d.jenis === 'Masuk' ? 'Masuk' : '');
  if (!jenis) throw new Error('Pilih jenis transaksi (Masuk/Keluar).');

  const kategoriNama = String(d.kategori || '');
  let pos = '';
  if (u.peran === 'mumi' && [KAT_SALDO_AWAL, KAT_PINDAH, KAT_SETOR].indexOf(kategoriNama) >= 0) throw new Error('Uraian ini tidak bisa dipakai Ketua Muda-Mudi.');
  if (kategoriNama === KAT_SALDO_AWAL || kategoriNama === KAT_PINDAH || kategoriNama === KAT_SETOR) {
    pos = String(d.pos || '');
  } else {
    const kat = (await listKategori_(false)).filter(k => k.nama === kategoriNama)[0];
    if (!kat) throw new Error('Kategori "' + kategoriNama + '" tidak ditemukan.');
    if (kat.jenis !== jenis) throw new Error('Kategori "' + kat.nama + '" bukan untuk transaksi ' + jenis + '.');
    pos = kat.pos || (u.peran === 'mumi' ? '' : String(d.pos || ''));
  }
  let kelompok = String(d.kelompok || '');
  if (u.kelompok) kelompok = u.kelompok;
  if (u.peran === 'mumi') {
    if (pos && pos !== POS_MUMI) throw new Error('Uraian "' + kategoriNama + '" bukan untuk Kas Muda-Mudi.');
    pos = POS_MUMI; kelompok = KEL_DESA;
  }
  if (pos === POS_KAS_KELOMPOK) {
    if (!kelompok || kelompok === KEL_DESA) throw new Error('Uraian "' + kategoriNama + '" harus untuk salah satu kelompok, bukan Desa.');
    pos = 'Kas ' + kelompok;
  }
  if (!pos) throw new Error('Pilih pos dana untuk kategori "' + kategoriNama + '".');
  if (!(await cariPos_(pos))) throw new Error('Pos dana "' + pos + '" tidak ditemukan.');
  if ((await listKelompok_(false)).indexOf(kelompok) < 0) throw new Error('Kelompok tidak ditemukan.');

  const jumlah = angka_(d.jumlah);
  if (!jumlah || jumlah <= 0) throw new Error('Jumlah harus lebih dari 0 (' + kategoriNama + ').');
  if (jumlah > 100000000000) throw new Error('Jumlah terlalu besar, periksa kembali.');
  return { tanggal, jenis, pos, kategori: kategoriNama, kelompok, jumlah, ket: teks_(d.keterangan, 300) };
}

function ringkas_(t) { return { id: t.id, tanggal: t.tanggal, jenis: t.jenis, pos: t.pos, kategori: t.kategori, kelompok: t.kelompok, jumlah: t.jumlah, keterangan: t.keterangan }; }
function ringkasX_(x) { return { tanggal: x.tanggal, jenis: x.jenis, pos: x.pos, kategori: x.kategori, kelompok: x.kelompok, jumlah: x.jumlah, keterangan: x.ket }; }

function urutTurun_(a, b) {
  if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
  return b.row - a.row;
}

/* ===================================================================
 *  SETUP (pengganti setupAwal: isi data awal kalau tabel masih kosong)
 * =================================================================== */

async function setupAwal() {
  const fs = require('fs'), path = require('path');
  await q(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
  return tx(async () => {
    if (!(await q('SELECT 1 FROM kelompok LIMIT 1')).length) for (const k of KELOMPOK_AWAL) await q('INSERT INTO kelompok (nama) VALUES ($1)', [k]);
    for (const p of POS_AWAL) await q('INSERT INTO pos (nama, golongan) VALUES ($1,$2) ON CONFLICT DO NOTHING', p);
    for (const k of KATEGORI_AWAL.concat(KATEGORI_KELOMPOK)) {
      await q('INSERT INTO kategori (nama, jenis, pos, form_setoran, per_jamaah) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING', [k[0], k[1], k[2], k[3], URAIAN_PER_JAMAAH.indexOf(k[0]) >= 0]);
    }
    if (!(await q('SELECT 1 FROM target LIMIT 1')).length) for (const t of TARGET_AWAL) await q('INSERT INTO target (program, kategori, kelompok, target, mulai, selesai) VALUES ($1,$2,$3,$4,$5,$6)', t);
    if (!(await q('SELECT 1 FROM pengguna LIMIT 1')).length) {
      const salt = uuid_();
      await q('INSERT INTO pengguna (username, nama, peran, kelompok, password_hash, salt) VALUES ($1,$2,$3,$4,$5,$6)', ['admin', 'Administrator', 'admin', '', hash_('admin123', salt), salt]);
    }
    const p = await props_();
    const awal = { KOTA: 'Malang', KYAI: 'H. Setiyono', KU: 'Royan N', JAMAAH_SS_ID: JAMAAH_SS_ID_AWAL, KATEGORI_PEMBELA: KATEGORI_PEMBELA_AWAL };
    const isi = {};
    Object.keys(awal).forEach(k => { if (!p[k]) isi[k] = awal[k]; });
    await setProps_(isi);
    return 'Setup selesai. Jika database baru: login admin / admin123, lalu segera ganti password.';
  });
}

/* ===================================================================
 *  LOGIN & SESI (pengganti CacheService -> tabel sesi)
 * =================================================================== */

async function login(username, password) {
  username = String(username || '').trim().toLowerCase();
  const u = await cariUser_(username);
  if (!u || !u.aktif || hash_(String(password || ''), u.salt) !== u.hash) {
    await sleep_(800);
    throw new Error('Username atau password salah.');
  }
  const token = uuid_();
  await q("INSERT INTO sesi (token, username, kadaluarsa) VALUES ($1,$2, now() + make_interval(secs => $3))", [token, u.username, SESSION_DETIK]);
  await q('DELETE FROM sesi WHERE kadaluarsa < now()');
  await log_(u.username, 'LOGIN', '');
  return { token, user: publik_(u) };
}

async function logout(token) {
  if (token) await q('DELETE FROM sesi WHERE token = $1', [String(token)]);
  return true;
}

async function sesi_(token, peranDiizinkan) {
  if (!token) throw new Error('SESI_HABIS');
  const s = (await q('UPDATE sesi SET kadaluarsa = now() + make_interval(secs => $2) WHERE token = $1 AND kadaluarsa > now() RETURNING username', [String(token), SESSION_DETIK]))[0];
  if (!s) throw new Error('SESI_HABIS');
  const u = await cariUser_(s.username);
  if (!u || !u.aktif) { await q('DELETE FROM sesi WHERE token = $1', [String(token)]); throw new Error('SESI_HABIS'); }
  if (peranDiizinkan && peranDiizinkan.indexOf(u.peran) < 0) throw new Error('Anda tidak punya akses untuk tindakan ini.');
  return publik_(u);
}

async function sesiDesa_(token) {
  const u = await sesi_(token, ['admin', 'bendahara']);
  if (u.kelompok) throw new Error('Tindakan ini hanya untuk KU Desa.');
  return u;
}

async function gantiPassword(token, lama, baru) {
  const u = await sesi_(token);
  const full = await cariUser_(u.username);
  if (hash_(String(lama || ''), full.salt) !== full.hash) throw new Error('Password lama salah.');
  baru = String(baru || '');
  if (baru.length < 6) throw new Error('Password baru minimal 6 karakter.');
  const salt = uuid_();
  await q('UPDATE pengguna SET password_hash=$2, salt=$3 WHERE username=$1', [full.username, hash_(baru, salt), salt]);
  await log_(u.username, 'GANTI_PASSWORD', '');
  return 'Password berhasil diganti.';
}

/** Masuk lewat Portal: Portal masih di Apps Script, jadi belum didukung di server baru. */
async function masukSSOKeuangan() {
  throw new Error('Masuk lewat Portal belum tersedia di versi baru. Silakan login dengan username dan password.');
}

/* ===================================================================
 *  DATA AWAL
 * =================================================================== */

async function getInit(token) {
  const u = await sesi_(token);
  return {
    appName: APP_NAME,
    user: u,
    kelompok: await listKelompok_(true),
    pos: await listPos_(true),
    golongan: GOLONGAN,
    kategori: await listKategori_(true),
    pengaturan: await pengaturan_(),
    hariIni: hariIni_()
  };
}

/* ===================================================================
 *  DATA JAMAAH
 *  Dulu dibaca langsung dari spreadsheet Aplikasi Jamaah. Sekarang disimpan di tabel "jamaah",
 *  yang diperbarui otomatis (tiap 10 menit) dari spreadsheet tsb lewat link CSV Google Sheets
 *  (spreadsheet perlu dibagikan "siapa saja yang memiliki link dapat melihat"),
 *  atau diisi dari file Excel lewat: npm run migrasi -- --jamaah file.xlsx
 * =================================================================== */

function parseCSV_(teks) {
  const rows = []; let row = [], cell = '', kutip = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (kutip) {
      if (c === '"') { if (teks[i + 1] === '"') { cell += '"'; i++; } else kutip = false; }
      else cell += c;
    } else if (c === '"') kutip = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Simpan tabel jamaah dari array 2D (baris pertama = judul kolom, sama seperti sheet "Jamaah"). */
async function simpanJamaahDariTabel_(v) {
  const h = (v[0] || []).map(x => String(x).trim().toLowerCase());
  const col = n => h.indexOf(n);
  const cNama = col('nama'), cPang = col('panggilan'), cKel = col('kelompok'), cKat = col('kategori'), cId = col('id jamaah'),
    cGen = col('gender') >= 0 ? col('gender') : col('jenis kelamin'), cKlas = col('klasifikasi');
  if (cNama < 0 || cKel < 0 || cId < 0) throw new Error('Kolom Nama / Kelompok / ID Jamaah tidak ditemukan di sheet Jamaah.');
  const s = (r, c) => c >= 0 ? String(r[c] == null ? '' : r[c]).trim() : '';
  const data = [];
  for (let i = 1; i < v.length; i++) {
    const idj = s(v[i], cId), nama = s(v[i], cNama);
    if (!idj || !nama) continue;
    data.push([idj, nama, s(v[i], cPang), s(v[i], cKel), s(v[i], cKat), s(v[i], cGen), s(v[i], cKlas)]);
  }
  if (!data.length) throw new Error('Sheet Jamaah kosong.');
  await tx(async () => {
    await q('DELETE FROM jamaah');
    for (const r of data) await q('INSERT INTO jamaah (id, nama, panggilan, kelompok, kategori, gender, klasifikasi) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING', r);
  });
  cacheDel_('JAMAAH_LIST2'); cacheDel_('KU_AUTO');
  return data.length;
}

async function sinkronJamaah_(paksa) {
  if (!paksa && (process.env.JAMAAH_SINKRON === 'mati' || cacheGet_('JAMAAH_SINKRON'))) return;
  cachePut_('JAMAAH_SINKRON', 1, 600);
  const id = (await props_()).JAMAAH_SS_ID || JAMAAH_SS_ID_AWAL;
  const url = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(id) + '/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent(JAMAAH_SHEET);
  try {
    const r = await fetch(url, { redirect: 'follow' });
    const t = await r.text();
    if (!r.ok || /^\s*</.test(t)) throw new Error('Spreadsheet Aplikasi Jamaah tidak bisa dibaca (pastikan dibagikan "siapa saja yang memiliki link").');
    await simpanJamaahDariTabel_(parseCSV_(t));
  } catch (e) {
    if (paksa) throw e;
    console.warn('Sinkron jamaah gagal, memakai data tersimpan:', e.message);
  }
}

async function bacaJamaah_(tanpaCache) {
  if (!tanpaCache) { const c = cacheGet_('JAMAAH_LIST2'); if (c) return c; }
  await sinkronJamaah_(false);
  const p = await props_();
  const pembela = String(p.KATEGORI_PEMBELA || KATEGORI_PEMBELA_AWAL).split(',').map(x => x.trim().toLowerCase()).filter(String);
  const out = (await q('SELECT id, nama, panggilan, kelompok, kategori, gender FROM jamaah'))
    .filter(j => !pembela.length || pembela.indexOf(j.kategori.toLowerCase()) >= 0);
  out.sort(urutJamaah_);
  cachePut_('JAMAAH_LIST2', out, 600);
  return out.map(j => Object.assign({}, j));
}

function urutJamaah_(a, b) {
  const grup = function (j) {
    if (/^P\.\s*/i.test(j.nama)) return 0;
    if (/^B\.\s*/i.test(j.nama)) return 1;
    const g = String(j.gender || '').toLowerCase().trim();
    if (/^(l|laki|pria|putra)/.test(g)) return 2;
    if (/^(p|perempuan|wanita|putri)/.test(g)) return 3;
    const k = String(j.kategori || '').toLowerCase();
    if (/bapak/.test(k)) return 2;
    if (/ibu/.test(k)) return 3;
    return 4;
  };
  const bersih = n => String(n).replace(/^(P|B)\.\s*/i, '').toLowerCase();
  return grup(a) - grup(b) || bersih(a.nama).localeCompare(bersih(b.nama)) || a.nama.localeCompare(b.nama);
}

async function getJamaah(token, periode, kelompok) {
  const u = await sesi_(token);
  if (u.kelompok) kelompok = u.kelompok;
  periode = String(periode || '');
  let list = await bacaJamaah_();
  if (kelompok) list = list.filter(j => j.kelompok === kelompok);
  const tot = {};
  (await readSJ_()).forEach(r => { if (r.bulan === periode) tot[r.id] = (tot[r.id] || 0) + r.jumlah; });
  return list.map(j => { j.total = tot[j.id] || 0; return j; });
}

async function getSetoranJamaah(token, idJamaah, periode) {
  await sesi_(token);
  periode = String(periode || '');
  const rinci = {}, riwayat = {};
  (await readSJ_()).forEach(r => {
    if (r.id !== idJamaah) return;
    riwayat[r.bulan] = (riwayat[r.bulan] || 0) + r.jumlah;
    if (r.bulan === periode) rinci[r.uraian] = (rinci[r.uraian] || 0) + r.jumlah;
  });
  const bulan = [];
  let y = Number(periode.substr(0, 4)), m = Number(periode.substr(5, 2));
  for (let i = 0; i < 12; i++) { bulan.push(y + '-' + ('0' + m).slice(-2)); m--; if (m < 1) { m = 12; y--; } }
  return { rinci, riwayat: bulan.map(b => ({ bulan: b, total: riwayat[b] || 0 })) };
}

async function simpanSetoranJamaah(token, d) {
  const u = await sesi_(token, ['admin', 'bendahara']);
  d = d || {};
  const periode = String(d.periode || '');
  if (!/^\d{4}-\d{2}$/.test(periode)) throw new Error('Bulan tidak valid.');
  const tanggal = String(d.tanggal || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw new Error('Tanggal tidak valid.');
  const j = (await bacaJamaah_()).filter(x => x.id === d.idJamaah)[0] || (await bacaJamaah_(true)).filter(x => x.id === d.idJamaah)[0];
  if (!j) throw new Error('Jamaah tidak ditemukan di data Aplikasi Jamaah.');
  if (u.kelompok && j.kelompok !== u.kelompok) throw new Error('Anda hanya boleh mengisi setoran jamaah kelompok ' + u.kelompok + '.');
  if ((await listKelompok_(false)).indexOf(j.kelompok) < 0) throw new Error('Kelompok "' + j.kelompok + '" belum ada di daftar Kelompok aplikasi keuangan.');
  const katPJ = (await listKategori_(false)).filter(k => k.perJamaah && k.jenis === 'Masuk').map(k => k.nama);
  const items = (d.items || []).map(it => ({ uraian: String(it.uraian), jumlah: angka_(it.jumlah) })).filter(it => it.jumlah > 0);
  items.forEach(it => { if (katPJ.indexOf(it.uraian) < 0) throw new Error('Uraian "' + it.uraian + '" bukan uraian per jamaah.'); });

  return tx(async () => {
    await q('DELETE FROM setoran_jamaah WHERE id_jamaah = $1 AND bulan = $2', [j.id, periode]);
    for (const it of items) {
      await q('INSERT INTO setoran_jamaah (bulan, tanggal, id_jamaah, nama, kelompok, uraian, jumlah, dicatat_oleh) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [periode, tanggal, j.id, j.nama, j.kelompok, it.uraian, it.jumlah, u.username]);
    }
    const total = items.reduce((a, it) => a + it.jumlah, 0);
    await log_(u.username, 'SETORAN_JAMAAH', j.nama + ' (' + j.kelompok + ') ' + periode + ' | ' + total);
    await rekapKelompok_(u, j.kelompok, periode, tanggal);
    return { pesan: 'Setoran ' + j.nama + ' tersimpan: ' + rp_(total) + '.', total };
  });
}

/** Sinkronkan total setoran jamaah (per kelompok, per bulan, per uraian) ke tabel transaksi. */
async function rekapKelompok_(u, kelompok, periode, tanggal) {
  const jumlah = {};
  (await readSJ_()).forEach(r => { if (r.kelompok === kelompok && r.bulan === periode) jumlah[r.uraian] = (jumlah[r.uraian] || 0) + r.jumlah; });
  const kode = PREFIX_RJ + periode.replace('-', '') + '-' + slug_(kelompok) + '-';
  const trx = (await readTrx_()).filter(t => t.id.indexOf(kode) === 0);
  const sudah = {};
  for (const t of trx) {
    sudah[t.kategori] = true;
    const n = jumlah[t.kategori] || 0;
    if (!n) await q('DELETE FROM transaksi WHERE id = $1', [t.id]);
    else if (n !== t.jumlah) await q('UPDATE transaksi SET jumlah = $2 WHERE id = $1', [t.id, n]);
  }
  for (const ur of Object.keys(jumlah)) {
    if (sudah[ur] || !jumlah[ur]) continue;
    const x = await validasiTrx_({ kelompok: '' }, { tanggal, jenis: 'Masuk', kategori: ur, kelompok, jumlah: jumlah[ur], keterangan: 'Rekap setoran jamaah ' + periode });
    await tambahTrx_(kode + slug_(ur), x, u);
  }
}

async function getRekapJamaah(token, periode, kelompok) {
  await sesi_(token);
  if (!/^\d{4}-\d{2}$/.test(String(periode || ''))) throw new Error('Pilih bulan.');
  if (!kelompok) throw new Error('Pilih kelompok.');
  const urutKat = (await listKategori_(false)).filter(k => k.perJamaah);
  const gol = {};
  (await listPos_(false)).forEach(p => { gol[p.nama] = p.golongan; });
  const grid = {}, pakai = {};
  (await readSJ_()).forEach(r => {
    if (r.bulan !== periode || r.kelompok !== kelompok) return;
    if (!grid[r.id]) grid[r.id] = { nama: r.nama, nilai: {} };
    grid[r.id].nilai[r.uraian] = (grid[r.id].nilai[r.uraian] || 0) + r.jumlah;
    pakai[r.uraian] = true;
  });
  let jamaah = [];
  try { jamaah = (await bacaJamaah_()).filter(j => j.kelompok === kelompok); } catch (e) { }
  const ids = jamaah.map(j => j.id);
  Object.keys(grid).forEach(id => { if (ids.indexOf(id) < 0) jamaah.push({ id, nama: grid[id].nama }); });
  const kolom = urutKat.filter(k => pakai[k.nama]).map(k => {
    const g = k.pos === POS_KAS_KELOMPOK ? G_KELOMPOK : (gol[k.pos] || G_DESA);
    return { nama: k.nama, golongan: g };
  });
  return {
    periode, kelompok, kolom,
    rows: jamaah.map(j => ({ id: j.id, nama: j.nama, nilai: (grid[j.id] || {}).nilai || {} })),
    pengaturan: await pengaturan_(), dicetak: hariIni_()
  };
}

async function simpanSambunganJamaah(token, d) {
  const u = await sesi_(token, ['admin']);
  d = d || {};
  let id = String(d.ssId || '').trim();
  const m = id.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
  if (m) id = m[1];
  if (!/^[a-zA-Z0-9_-]{20,}$/.test(id)) throw new Error('ID / link spreadsheet tidak valid.');
  await setProps_({ JAMAAH_SS_ID: id, KATEGORI_PEMBELA: teks_(d.pembela, 200) || KATEGORI_PEMBELA_AWAL });
  cacheDel_('JAMAAH_LIST2');
  await sinkronJamaah_(true);
  const n = (await bacaJamaah_(true)).length;
  await log_(u.username, 'SAMBUNGAN_JAMAAH', id + ' | ' + d.pembela);
  return 'Tersambung: ' + n + ' jamaah pembela ditemukan.';
}

/* ===================================================================
 *  DASHBOARD
 * =================================================================== */

async function getRincianPos(token, pos, tahun) {
  const u = await sesi_(token);
  pos = String(pos || '');
  tahun = String(tahun || fmt_(new Date(), 'yyyy'));
  if (u.kelompok) throw new Error('Rincian pos hanya untuk akun Desa.');
  if (u.peran === 'mumi' && pos !== POS_MUMI) throw new Error('Akun Muda-Mudi hanya bisa melihat ' + POS_MUMI + '.');
  const trx = (await readTrxDesa_()).filter(t => t.pos === pos);
  let awal = 0, akhir = 0;
  const bln = []; for (let i = 0; i < 12; i++) bln.push({ bulan: tahun + '-' + ('0' + (i + 1)).slice(-2), masuk: 0, keluar: 0, ada: false });
  const daftar = [];
  trx.forEach(t => {
    const v = t.jenis === 'Masuk' ? t.jumlah : -t.jumlah;
    akhir += v;
    if (t.tanggal < tahun + '-01-01') { awal += v; return; }
    if (t.tanggal.indexOf(tahun) !== 0) return;
    const b = bln[Number(t.tanggal.substr(5, 2)) - 1];
    if (b) { b[t.jenis === 'Masuk' ? 'masuk' : 'keluar'] += t.jumlah; b.ada = true; }
    daftar.push({ id: t.id, tanggal: t.tanggal, jenis: t.jenis, kategori: t.kategori, kelompok: t.kelompok, keterangan: t.keterangan, jumlah: t.jumlah });
  });
  let jalan = awal;
  bln.forEach(b => { b.awal = jalan; jalan += b.masuk - b.keluar; b.akhir = jalan; });
  daftar.sort((a, b) => a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0);
  return { pos, tahun, saldoAwalTahun: awal, saldoSekarang: akhir, bulanan: bln, trx: daftar };
}

async function getDashboard(token, tahun) {
  const u = await sesi_(token);
  const now = new Date();
  tahun = String(tahun || fmt_(now, 'yyyy'));
  const bulanIni = fmt_(now, 'yyyy-MM');
  let all = u.kelompok ? await readTrx_() : await readTrxDesa_();
  if (u.peran === 'mumi') all = all.filter(t => t.pos === POS_MUMI);
  if (u.kelompok) all = all.filter(t => t.kelompok === u.kelompok);
  const posKel = u.kelompok ? 'Kas ' + u.kelompok : '';
  let setorDesaBln = 0;
  all.forEach(t => { if (u.kelompok && t.jenis === 'Masuk' && t.pos !== posKel && !bukanArus_(t) && t.tanggal.indexOf(bulanIni) === 0) setorDesaBln += t.jumlah; });
  const posList = await listPos_(false);
  const gol = {};
  posList.forEach(p => { gol[p.nama] = p.golongan; });

  const saldoPos = {};
  posList.forEach(p => { saldoPos[p.nama] = 0; });
  let masukBln = 0, keluarBln = 0, jmlBln = 0;
  const bulanan = [];
  for (let i = 0; i < 12; i++) bulanan.push({ masuk: 0, keluar: 0 });
  const perKel = {};
  (await listKelompok_(false)).forEach(k => { perKel[k] = 0; });

  all.forEach(t => {
    const masuk = t.jenis === 'Masuk';
    saldoPos[t.pos] = (saldoPos[t.pos] || 0) + (masuk ? t.jumlah : -t.jumlah);
    if (bukanArus_(t)) return;
    if (t.tanggal.indexOf(bulanIni) === 0) { jmlBln++; if (masuk) masukBln += t.jumlah; else keluarBln += t.jumlah; }
    if (t.tanggal.indexOf(tahun) === 0) {
      const m = Number(t.tanggal.substr(5, 2)) - 1;
      if (m >= 0 && m < 12) bulanan[m][masuk ? 'masuk' : 'keluar'] += t.jumlah;
      if (masuk && t.kategori !== KAT_SETOR) perKel[t.kelompok] = (perKel[t.kelompok] || 0) + t.jumlah;
    }
  });

  const pos = Object.keys(saldoPos).map(n => ({ nama: n, golongan: gol[n] || G_DESA, saldo: saldoPos[n] }));
  const sum = g => pos.filter(p => p.golongan === g).reduce((a, p) => a + p.saldo, 0);
  const tahunAda = {};
  tahunAda[tahun] = true;
  tahunAda[fmt_(now, 'yyyy')] = true;
  all.forEach(t => { tahunAda[t.tanggal.substr(0, 4)] = true; });

  return {
    tahun,
    saldoDanaDesa: sum(G_DESA),
    saldoTitipan: sum(G_TITIPAN),
    saldoKhusus: sum(G_KHUSUS),
    lingkup: u.peran === 'mumi' ? 'mumi' : (u.kelompok ? 'kelompok' : 'desa'),
    saldoKasMumi: pos.filter(p => p.nama === POS_MUMI).reduce((a, p) => a + p.saldo, 0),
    saldoKasKelompok: pos.filter(p => p.nama === posKel).reduce((a, p) => a + p.saldo, 0),
    setorDesaBulanIni: setorDesaBln,
    masukBulanIni: masukBln,
    keluarBulanIni: keluarBln,
    transaksiBulanIni: jmlBln,
    pos: pos.filter(p => p.golongan !== G_TITIPAN || p.saldo !== 0),
    bulanan,
    perKelompok: Object.keys(perKel).map(k => ({ kelompok: k, masuk: perKel[k] })),
    terbaru: all.slice().sort(urutTurun_).slice(0, 8),
    daftarTahun: Object.keys(tahunAda).filter(y => /^\d{4}$/.test(y)).sort().reverse()
  };
}

/* ===================================================================
 *  TRANSAKSI
 * =================================================================== */

async function listTransaksi(token, f) {
  const u = await sesi_(token);
  f = f || {};
  if (u.peran === 'mumi') f.pos = POS_MUMI;
  if (u.kelompok) f.kelompok = u.kelompok;
  const qq = String(f.cari || '').toLowerCase().trim();
  let semua = await readTrx_();
  const mapSetor = await statusSetorMap_(), pk = await posKelompokSet_();
  if (f.kelompok) semua.forEach(t => { if (belumDisetor_(t, mapSetor, pk)) t.belumSetor = true; });
  else semua = semua.filter(t => !belumDisetor_(t, mapSetor, pk));
  if (f.kelompok && f.kelompok !== KEL_DESA && u.peran !== 'mumi') semua = semua.concat(await setorKeDesaVirtual_(f.kelompok));
  let rows = semua.filter(t => {
    if (f.periode && t.tanggal.indexOf(f.periode) !== 0) return false;
    if (f.kelompok && t.kelompok !== f.kelompok) return false;
    if (f.jenis && t.jenis !== f.jenis) return false;
    if (f.pos && t.pos !== f.pos) return false;
    if (qq && (t.keterangan + ' ' + t.kategori + ' ' + t.pos + ' ' + t.id).toLowerCase().indexOf(qq) < 0) return false;
    return true;
  });
  rows.sort(urutTurun_);
  let masuk = 0, keluar = 0;
  rows.forEach(t => { if (t.jenis === 'Masuk') masuk += t.jumlah; else keluar += t.jumlah; });
  const total = rows.length;
  if (rows.length > 1000) rows = rows.slice(0, 1000);
  return { rows, total, masuk, keluar };
}

const POS_SETOR_DESA = 'Setor ke Desa';

async function statusSetorMap_() {
  const m = {};
  (await readBS_()).forEach(b => { m[b.bulan + '|' + b.kelompok] = b.status; });
  return m;
}
function belumDisetor_(t, map, posKelompok) {
  if (t.id.indexOf(PREFIX_RJ) !== 0 && t.id.indexOf(PREFIX_SK) !== 0) return false;
  if (posKelompok[t.pos]) return false;
  const yyyymm = t.id.split('-')[1] || '';
  return map[yyyymm.substr(0, 4) + '-' + yyyymm.substr(4, 2) + '|' + t.kelompok] !== 'Disetor';
}
async function posKelompokSet_() {
  const o = {};
  (await listPos_(false)).forEach(p => { if (p.golongan === G_KELOMPOK) o[p.nama] = true; });
  return o;
}
async function readTrxDesa_() {
  const map = await statusSetorMap_(), pk = await posKelompokSet_();
  return (await readTrx_()).filter(t => !belumDisetor_(t, map, pk));
}
async function setorKeDesaVirtual_(kelompok) {
  const out = [];
  (await readBS_()).forEach((b, i) => {
    if (b.kelompok !== kelompok || b.status !== 'Disetor' || !b.total) return;
    const ket = 'Setoran ' + b.bulan + ' · Disetor: ' + b.penyetor + ' · Diterima: ' + b.penerima + (b.tempat ? ' · ' + b.tempat : '') + (b.jam ? ' · jam ' + b.jam : '');
    out.push({ row: 1e12 + i, id: 'BS-' + b.bulan.replace('-', '') + '-' + slug_(kelompok), tanggal: tanggalStr_(b.tanggal), jenis: 'Keluar',
      pos: POS_SETOR_DESA, kategori: POS_SETOR_DESA, kelompok, keterangan: ket, jumlah: b.total, oleh: b.oleh, diubah: '', otomatis: true });
  });
  return out;
}

async function simpanTransaksi(token, d) {
  const u = await sesi_(token, ['admin', 'bendahara', 'mumi']);
  d = d || {};
  const x = await validasiTrx_(u, d);
  return tx(async () => {
    if (d.id) {
      const lama = await cariTrx_(d.id);
      if (!lama) throw new Error('Transaksi tidak ditemukan (mungkin sudah dihapus).');
      if (lama.id.indexOf(PREFIX_RJ) === 0) throw new Error('Transaksi ini rekap otomatis dari setoran jamaah. Ubah lewat menu Setoran → Per Jamaah.');
      if (lama.id.indexOf(PREFIX_SK) === 0) throw new Error('Transaksi ini dari Setoran Per Kelompok. Ubah lewat menu Setoran Kelompok → Per Kelompok.');
      if (u.kelompok && lama.kelompok !== u.kelompok) throw new Error('Anda hanya boleh mengubah transaksi kelompok ' + u.kelompok + '.');
      if (u.peran === 'mumi' && lama.pos !== POS_MUMI) throw new Error('Anda hanya boleh mengubah transaksi Kas Muda-Mudi.');
      await ubahTrx_(lama.id, x, u);
      await log_(u.username, 'UBAH', d.id + ' | sebelum: ' + JSON.stringify(ringkas_(lama)) + ' | sesudah: ' + JSON.stringify(ringkasX_(x)));
      return { id: d.id, pesan: 'Transaksi berhasil diubah.' };
    }
    const id = idBaru_();
    await tambahTrx_(id, x, u);
    await log_(u.username, 'TAMBAH', id + ' | ' + JSON.stringify(ringkasX_(x)));
    return { id, pesan: 'Transaksi berhasil disimpan.' };
  });
}

async function hapusTransaksi(token, id) {
  const u = await sesi_(token, ['admin', 'bendahara', 'mumi']);
  return tx(async () => {
    const t = await cariTrx_(id);
    if (!t) throw new Error('Transaksi tidak ditemukan.');
    if (t.id.indexOf(PREFIX_RJ) === 0) throw new Error('Transaksi ini rekap otomatis dari setoran jamaah. Ubah lewat menu Setoran → Per Jamaah.');
    if (t.id.indexOf(PREFIX_SK) === 0) throw new Error('Transaksi ini dari Setoran Per Kelompok. Ubah lewat menu Setoran Kelompok → Per Kelompok.');
    if (u.kelompok && t.kelompok !== u.kelompok) throw new Error('Anda hanya boleh menghapus transaksi kelompok ' + u.kelompok + '.');
    if (u.peran === 'mumi' && t.pos !== POS_MUMI) throw new Error('Anda hanya boleh menghapus transaksi Kas Muda-Mudi.');
    await q('DELETE FROM transaksi WHERE id = $1', [t.id]);
    await log_(u.username, 'HAPUS', JSON.stringify(ringkas_(t)));
    return 'Transaksi dihapus.';
  });
}

/* ===================================================================
 *  SETORAN KELOMPOK
 * =================================================================== */

const PREFIX_SK = 'SK-';
function idSK_(periode, kelompok, kategori) { return PREFIX_SK + periode.replace('-', '') + '-' + slug_(kelompok) + '-' + slug_(kategori); }

async function getStatusSetoranBulan(token, periode) {
  await sesi_(token);
  periode = String(periode || '');
  const katSet = (await listKategori_(false)).filter(k => k.setoran && k.jenis === 'Masuk').map(k => k.nama);
  const out = {};
  (await listKelompok_(false)).forEach(k => { if (k !== KEL_DESA) out[k] = { kelompok: k, status: '', total: 0, tanggal: '', penyetor: '' }; });
  const kode = periode.replace('-', '') + '-';
  (await readTrx_()).forEach(t => {
    if (!out[t.kelompok] || t.jenis !== 'Masuk' || katSet.indexOf(t.kategori) < 0) return;
    const sk = t.id.indexOf(PREFIX_SK + kode) === 0 || t.id.indexOf(PREFIX_RJ + kode) === 0;
    if (sk || (t.id.indexOf(PREFIX_SK) !== 0 && t.id.indexOf(PREFIX_RJ) !== 0 && t.tanggal.indexOf(periode) === 0)) out[t.kelompok].total += t.jumlah;
  });
  (await readBS_()).forEach(b => {
    const k = b.kelompok;
    if (b.bulan !== periode || !out[k]) return;
    out[k].status = b.status || 'Draft'; out[k].tanggal = tanggalStr_(b.tanggal); out[k].penyetor = b.penyetor;
    if (out[k].status === 'Disetor') out[k].total = b.total || out[k].total;
  });
  return Object.keys(out).map(k => out[k]);
}

async function getSetoranSemua(token, periode) {
  const u = await sesi_(token);
  if (u.kelompok) throw new Error('Hanya untuk tingkat Desa.');
  const status = await getStatusSetoranBulan(token, periode);
  const nilai = {};
  for (const s of status) {
    const n = (await getSetoranKelompok(token, periode, s.kelompok)).nilai, o = {};
    Object.keys(n).forEach(k => { const t = n[k].dasar + n[k].manual; if (t) o[k] = t; });
    nilai[s.kelompok] = o;
  }
  return { status, nilai };
}

async function getRekapSemua(token, periode) {
  await sesi_(token);
  periode = String(periode || '');
  if (!/^\d{4}(-\d{2})?$/.test(periode)) throw new Error('Periode tidak valid.');
  const bulan = periode.length === 4 ? daftarBulan_(periode + '-01', periode + '-12') : [periode];
  const kel = (await listKelompok_(false)).filter(k => k !== KEL_DESA);
  const nilai = {}, status = {};
  kel.forEach(k => { nilai[k] = {}; status[k] = { disetor: 0, draft: 0, belum: 0 }; });
  for (const b of bulan) {
    const st = {};
    (await getStatusSetoranBulan(token, b)).forEach(s => { st[s.kelompok] = s.status; });
    for (const k of kel) {
      const n = (await getSetoranKelompok(token, b, k)).nilai;
      let ada = false;
      Object.keys(n).forEach(x => { const t = n[x].dasar + n[x].manual; if (t) { nilai[k][x] = (nilai[k][x] || 0) + t; ada = true; } });
      if (st[k] === 'Disetor') status[k].disetor++; else if (st[k] || ada) status[k].draft++; else status[k].belum++;
    }
  }
  const gol = {}; (await listPos_(false)).forEach(p => { gol[p.nama] = p.golongan; });
  const kat = (await listKategori_(false)).filter(k => k.setoran && k.jenis === 'Masuk')
    .map(k => ({ nama: k.nama, pos: k.pos, ke: gol[k.pos] === G_TITIPAN ? 'daerah' : 'desa' }));
  return { periode, kelompok: kel, kategori: kat, nilai, status, bulan: bulan.length, pengaturan: await pengaturan_(), dicetak: hariIni_() };
}

async function getSetoranKelompok(token, periode, kelompok) {
  const u = await sesi_(token);
  if (u.kelompok) kelompok = u.kelompok;
  periode = String(periode || '');
  const nilai = {};
  const kodeSK = PREFIX_SK + periode.replace('-', '') + '-' + slug_(kelompok) + '-';
  const kodeRJ = PREFIX_RJ + periode.replace('-', '') + '-' + slug_(kelompok) + '-';
  let beda = false;
  (await readTrx_()).forEach(t => {
    if (t.jenis !== 'Masuk' || t.kelompok !== kelompok) return;
    if (t.id.indexOf(kodeSK) === 0) { if (t.tanggal.indexOf(periode) !== 0) beda = true; (nilai[t.kategori] = nilai[t.kategori] || { dasar: 0, manual: 0 }).manual += t.jumlah; return; }
    if (t.id.indexOf(PREFIX_SK) === 0) return;
    if (t.id.indexOf(PREFIX_RJ) === 0) { if (t.id.indexOf(kodeRJ) !== 0) return; }
    else if (t.tanggal.indexOf(periode) !== 0) return;
    if (t.tanggal.indexOf(periode) !== 0) beda = true;
    (nilai[t.kategori] = nilai[t.kategori] || { dasar: 0, manual: 0 }).dasar += t.jumlah;
  });
  let info = null;
  (await readBS_()).forEach(b => {
    if (b.bulan === periode && b.kelompok === kelompok) {
      info = { tanggal: tanggalStr_(b.tanggal), jam: b.jam, penyetor: b.penyetor, penerima: b.penerima, tempat: b.tempat, keterangan: b.keterangan, status: b.status, total: b.total || 0 };
    }
  });
  if (info) info.catat = beda ? 'tanggal' : 'periode';
  return { nilai, info };
}

async function simpanSetoranKelompok(token, d) {
  const u = await sesi_(token, ['admin', 'bendahara']);
  d = d || {};
  const periode = String(d.periode || '');
  if (!/^\d{4}-\d{2}$/.test(periode)) throw new Error('Pilih bulan setoran.');
  const kelompok = u.kelompok || String(d.kelompok || '');
  if ((await listKelompok_(false)).indexOf(kelompok) < 0 || kelompok === KEL_DESA) throw new Error('Pilih kelompok.');
  const info = d.info || {};
  const final = !!d.setor;
  let tglSetor = String(info.tanggal || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tglSetor)) {
    if (final) throw new Error('Isi tanggal setor.');
    tglSetor = hariIni_();
  }
  const jam = String(info.jam || '').match(/^\d{1,2}:\d{2}$/) ? String(info.jam) : '';
  const penyetor = teks_(info.penyetor, 80), penerima = teks_(info.penerima, 80), tempat = teks_(info.tempat, 100);
  if (final && !penyetor) throw new Error('Isi siapa yang menyetor.');
  if (final && !penerima) throw new Error('Isi siapa penerimanya.');
  const ket = teks_(d.keterangan, 160) || ('Setoran bulan ' + periode);
  const akhir = new Date(Date.UTC(Number(periode.substr(0, 4)), Number(periode.substr(5, 2)), 0)).getUTCDate();
  const catat = d.catat === 'tanggal' ? 'tanggal' : 'periode';
  const tglTrx = (catat === 'tanggal' || tglSetor.indexOf(periode) === 0) ? tglSetor : periode + '-' + ('0' + akhir).slice(-2);

  const katSet = (await listKategori_(false)).filter(k => k.setoran && k.jenis === 'Masuk');
  const namaSet = katSet.map(k => k.nama);
  const gol = {}; (await listPos_(false)).forEach(p => { gol[p.nama] = p.golongan; });
  const isi = {};
  (d.items || []).forEach(it => { if (namaSet.indexOf(String(it.kategori)) >= 0) isi[it.kategori] = angka_(it.jumlah); });

  return tx(async () => {
    const ada = (await getSetoranKelompok(token, periode, kelompok)).nilai;
    const trx = await readTrx_();
    let tDaerah = 0, tDesa = 0;
    for (const k of katSet) {
      const dasar = (ada[k.nama] || {}).dasar || 0;
      const total = Object.prototype.hasOwnProperty.call(isi, k.nama) ? isi[k.nama] : dasar + ((ada[k.nama] || {}).manual || 0);
      if (total < dasar) throw new Error('"' + k.nama + '" tidak boleh kurang dari yang sudah tercatat (' + rp_(dasar) + '). Ubah lewat Per Jamaah / Transaksi.');
      if (gol[k.pos] === G_TITIPAN) tDaerah += total; else tDesa += total;
      const selisih = total - dasar;
      const id = idSK_(periode, kelompok, k.nama);
      const lama = trx.filter(t => t.id === id)[0];
      if (selisih > 0) {
        const x = await validasiTrx_(u, { tanggal: tglTrx, jenis: 'Masuk', kategori: k.nama, kelompok, jumlah: selisih, keterangan: ket });
        if (lama) await ubahTrx_(id, x, u); else await tambahTrx_(id, x, u);
      } else if (lama) await q('DELETE FROM transaksi WHERE id = $1', [id]);
    }
    const kodeRJ = PREFIX_RJ + periode.replace('-', '') + '-' + slug_(kelompok) + '-';
    for (const t of trx) if (t.id.indexOf(kodeRJ) === 0 && t.tanggal.substr(0, 7) !== tglTrx.substr(0, 7)) await q('UPDATE transaksi SET tanggal = $2 WHERE id = $1', [t.id, tglTrx]);

    const lamaBS = (await q('SELECT status FROM bukti_setor WHERE bulan = $1 AND kelompok = $2', [periode, kelompok]))[0];
    const status = final ? 'Disetor' : ((lamaBS && lamaBS.status) || 'Draft');
    await q(`INSERT INTO bukti_setor (bulan, kelompok, tanggal_setor, jam, disetor_oleh, diterima_oleh, tempat, total_daerah, total_desa, total, keterangan, dicatat_oleh, waktu, status)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, now(), $13)
             ON CONFLICT (bulan, kelompok) DO UPDATE SET tanggal_setor=EXCLUDED.tanggal_setor, jam=EXCLUDED.jam, disetor_oleh=EXCLUDED.disetor_oleh,
               diterima_oleh=EXCLUDED.diterima_oleh, tempat=EXCLUDED.tempat, total_daerah=EXCLUDED.total_daerah, total_desa=EXCLUDED.total_desa,
               total=EXCLUDED.total, keterangan=EXCLUDED.keterangan, dicatat_oleh=EXCLUDED.dicatat_oleh, waktu=now(), status=EXCLUDED.status`,
      [periode, kelompok, tglSetor, jam, penyetor, penerima, tempat, tDaerah, tDesa, tDaerah + tDesa, ket, u.username, status]);

    await log_(u.username, final ? 'SETOR_KELOMPOK' : 'SIMPAN_SETORAN_KELOMPOK', kelompok + ' ' + periode + ' | daerah ' + tDaerah + ' | desa ' + tDesa + ' | disetor ' + penyetor + ' | diterima ' + penerima);
    return (final ? 'Setoran ' + kelompok + ' ' + periode + ' tercatat SUDAH DISETOR' : 'Draft setoran ' + kelompok + ' ' + periode + ' tersimpan') + '. Total ' + rp_(tDaerah + tDesa) + '.';
  });
}

async function imporSetoranJamaah(token, d, cekSaja) {
  const u = await sesi_(token, ['admin', 'bendahara']);
  d = d || {};
  const periode = String(d.periode || '');
  if (!/^\d{4}-\d{2}$/.test(periode)) throw new Error('Bulan di file tidak terbaca. Isi sel Bulan dengan format 2026-11.');
  let tanggal = String(d.tanggal || '');
  const hariIni = hariIni_();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) tanggal = hariIni.indexOf(periode) === 0 ? hariIni : periode + '-01';
  const katPJ = (await listKategori_(false)).filter(k => k.perJamaah && k.jenis === 'Masuk').map(k => k.nama);
  const kecil = {}; katPJ.forEach(n => { kecil[n.toLowerCase().replace(/\s+/g, ' ').trim()] = n; });
  const semua = await bacaJamaah_(true);
  const perId = {}; semua.forEach(j => { perId[j.id] = j; });
  const nm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const sudah = {};
  (await readSJ_()).forEach(r => { if (r.bulan === periode) sudah[r.id] = (sudah[r.id] || 0) + r.jumlah; });
  const kelDaftar = await listKelompok_(false);
  const masuk = [], lewat = [], takDikenal = {};
  (d.data || []).forEach(e => {
    const items = {}; let ada = false;
    Object.keys(e.items || {}).forEach(k0 => {
      const n = angka_(e.items[k0]); if (!n) return;
      const k = kecil[nm(k0)];
      if (!k) { takDikenal[k0] = true; return; }
      items[k] = (items[k] || 0) + n; ada = true;
    });
    if (!ada) return;
    let j = perId[String(e.id || '').trim()];
    if (!j) j = semua.filter(x => nm(x.nama) === nm(e.nama) && (!d.kelompok || x.kelompok === d.kelompok))[0];
    const total = Object.keys(items).reduce((a, k) => a + items[k], 0);
    if (!j) { lewat.push({ nama: e.nama, total, alasan: 'tidak ada di data jamaah' }); return; }
    if (d.kelompok && j.kelompok !== d.kelompok) { lewat.push({ nama: j.nama, total, alasan: 'bukan jamaah kelompok ' + d.kelompok }); return; }
    if (u.kelompok && j.kelompok !== u.kelompok) { lewat.push({ nama: j.nama, total, alasan: 'bukan kelompok ' + u.kelompok }); return; }
    if (kelDaftar.indexOf(j.kelompok) < 0) { lewat.push({ nama: j.nama, total, alasan: 'kelompok ' + j.kelompok + ' belum terdaftar' }); return; }
    if (sudah[j.id]) { lewat.push({ nama: j.nama, total, alasan: 'sudah ada setoran ' + rp_(sudah[j.id]) }); return; }
    if (masuk.some(m => m.id === j.id)) { lewat.push({ nama: j.nama, total, alasan: 'nama dobel di file' }); return; }
    masuk.push({ id: j.id, nama: j.nama, kelompok: j.kelompok, items, total });
  });
  const hasil = { periode, tanggal, masuk, lewat, takDikenal: Object.keys(takDikenal), total: masuk.reduce((a, m) => a + m.total, 0) };
  if (cekSaja || !masuk.length) { hasil.pesan = masuk.length ? '' : 'Tidak ada data baru yang dimasukkan.'; return hasil; }

  return tx(async () => {
    const sudah2 = {}; (await readSJ_()).forEach(r => { if (r.bulan === periode) sudah2[r.id] = true; });
    const kel = {};
    const baru = masuk.filter(m => !sudah2[m.id]);
    for (const m of baru) {
      kel[m.kelompok] = true;
      for (const k of Object.keys(m.items)) {
        await q('INSERT INTO setoran_jamaah (bulan, tanggal, id_jamaah, nama, kelompok, uraian, jumlah, dicatat_oleh) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
          [periode, tanggal, m.id, m.nama, m.kelompok, k, m.items[k], u.username]);
      }
    }
    for (const k of Object.keys(kel)) await rekapKelompok_(u, k, periode, tanggal);
    await log_(u.username, 'IMPOR_SETORAN_JAMAAH', periode + ' | ' + Object.keys(kel).join(', ') + ' | ' + baru.length + ' jamaah | ' + hasil.total);
    hasil.pesan = 'Upload selesai: setoran ' + baru.length + ' jamaah (' + rp_(hasil.total) + ') masuk ke ' + periode + '.';
    return hasil;
  });
}

/* ===================================================================
 *  SETOR KE DAERAH / PUSAT
 * =================================================================== */

async function getTitipan(token, sampai) {
  await sesi_(token);
  sampai = String(sampai || '9999-12-31');
  const saldo = {};
  const titipan = (await listPos_(false)).filter(p => p.golongan === G_TITIPAN).map(p => p.nama);
  titipan.forEach(p => { saldo[p] = 0; });
  (await readTrxDesa_()).forEach(t => {
    if (titipan.indexOf(t.pos) < 0 || t.tanggal > sampai) return;
    saldo[t.pos] += t.jenis === 'Masuk' ? t.jumlah : -t.jumlah;
  });
  return titipan.map(p => ({ pos: p, saldo: saldo[p] }));
}

async function daftarKU_() {
  const manual = String((await props_()).KU_PENYETOR || '').split(',').map(x => x.trim()).filter(String);
  if (manual.length) return manual;
  const c = cacheGet_('KU_AUTO');
  if (c) return c;
  let out = [];
  try {
    await sinkronJamaah_(false);
    out = (await q('SELECT nama, klasifikasi FROM jamaah')).filter(r => r.klasifikasi.split(',').map(x => x.trim().toLowerCase()).indexOf('ku desa') >= 0).map(r => r.nama);
  } catch (e) { out = []; }
  cachePut_('KU_AUTO', out, 600);
  return out;
}

async function getInfoSetor(token) {
  await sesi_(token);
  const batch = {}, urut = [];
  (await readTrx_()).forEach(t => {
    if (t.id.indexOf('SD-') !== 0) return;
    const kode = t.id.split('-').slice(0, 3).join('-');
    if (!batch[kode]) {
      const m1 = t.keterangan.match(/Disetor:\s*([^·]+)/), m2 = t.keterangan.match(/Diterima:\s*([^·]+)/);
      batch[kode] = { kode, tanggal: t.tanggal, total: 0, pos: 0, penyetor: m1 ? m1[1].trim() : '', penerima: m2 ? m2[1].trim() : '', ket: t.keterangan.split(' · Disetor:')[0] };
      urut.push(kode);
    }
    batch[kode].total += t.jumlah; batch[kode].pos++;
  });
  const riwayat = urut.map(k => batch[k]).sort((a, b) => a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : (a.kode < b.kode ? 1 : -1));
  const penerimaLalu = [];
  riwayat.forEach(r => { if (r.penerima && penerimaLalu.indexOf(r.penerima) < 0) penerimaLalu.push(r.penerima); });
  return { ku: await daftarKU_(), riwayat: riwayat.slice(0, 30), penerimaLalu: penerimaLalu.slice(0, 10) };
}

async function setorKeDaerah(token, d) {
  const u = await sesiDesa_(token);
  d = d || {};
  const penyetor = teks_(d.penyetor, 80), penerima = teks_(d.penerima, 80);
  const ku = await daftarKU_();
  if (!penyetor) throw new Error('Pilih siapa KU yang menyetor.');
  if (ku.length && ku.indexOf(penyetor) < 0) throw new Error('Penyetor harus salah satu KU yang terdaftar.');
  if (!penerima) throw new Error('Isi nama penerima di Daerah.');
  const titipan = (await listPos_(false)).filter(p => p.golongan === G_TITIPAN).map(p => p.nama);
  const items = (d.items || []).filter(it => angka_(it.jumlah) > 0);
  if (!items.length) throw new Error('Tidak ada jumlah yang disetor.');
  const tglSetor = String(d.tanggal || ''), sampai = String(d.sampai || '');
  const pakaiSampai = d.catat === 'sampai' && /^\d{4}-\d{2}-\d{2}$/.test(sampai) && sampai.substr(0, 7) !== tglSetor.substr(0, 7);
  const tglTrx = pakaiSampai ? sampai : tglSetor;
  const ket = (teks_(d.keterangan, 160) || 'Setor ke Daerah') + ' · Disetor: ' + penyetor + ' · Diterima: ' + penerima + (pakaiSampai ? ' · tgl setor ' + tglSetor : '');
  const baris = [];
  for (const it of items) {
    if (titipan.indexOf(it.pos) < 0) throw new Error('Pos "' + it.pos + '" bukan pos titipan Daerah/Pusat.');
    baris.push(await validasiTrx_(u, { tanggal: tglTrx, jenis: 'Keluar', kategori: KAT_SETOR, pos: it.pos, kelompok: KEL_DESA, jumlah: it.jumlah, keterangan: ket }));
  }
  return tx(async () => {
    const kode = 'SD-' + fmt_(new Date(), 'yyMMddHHmmss') + '-' + uuid_().slice(0, 4).toUpperCase();
    for (let i = 0; i < baris.length; i++) await tambahTrx_(kode + '-' + (i + 1), baris[i], u);
    const total = baris.reduce((a, x) => a + x.jumlah, 0);
    await log_(u.username, 'SETOR_DAERAH', d.tanggal + ' | ' + total + ' | disetor ' + penyetor + ' | diterima ' + penerima);
    return 'Setoran ke Daerah tercatat: ' + rp_(total) + ' (disetor ' + penyetor + ', diterima ' + penerima + ').';
  });
}

/* ===================================================================
 *  PINDAH DANA & SALDO AWAL
 * =================================================================== */

async function pindahDana(token, d) {
  const u = await sesiDesa_(token);
  d = d || {};
  if (d.dari === d.ke) throw new Error('Pos asal dan tujuan tidak boleh sama.');
  const ket = teks_(d.keterangan, 200) || ('Pindah dana: ' + d.dari + ' → ' + d.ke);
  const a = await validasiTrx_(u, { tanggal: d.tanggal, jenis: 'Keluar', kategori: KAT_PINDAH, pos: d.dari, kelompok: KEL_DESA, jumlah: d.jumlah, keterangan: ket });
  const b = await validasiTrx_(u, { tanggal: d.tanggal, jenis: 'Masuk', kategori: KAT_PINDAH, pos: d.ke, kelompok: KEL_DESA, jumlah: d.jumlah, keterangan: ket });
  return tx(async () => {
    await tambahTrx_(idBaru_(), a, u);
    await tambahTrx_(idBaru_(), b, u);
    await log_(u.username, 'PINDAH_DANA', d.dari + ' → ' + d.ke + ' | ' + a.jumlah);
    return 'Dana ' + rp_(a.jumlah) + ' dipindah dari ' + d.dari + ' ke ' + d.ke + '.';
  });
}

async function simpanSaldoAwal(token, d) {
  const u = await sesi_(token, ['admin']);
  d = d || {};
  const items = (d.items || []).filter(it => angka_(it.jumlah, true) !== 0);
  if (!items.length) throw new Error('Belum ada saldo yang diisi.');
  const baris = [];
  for (const it of items) {
    const n = angka_(it.jumlah, true);
    baris.push(await validasiTrx_(u, { tanggal: d.tanggal, jenis: n < 0 ? 'Keluar' : 'Masuk', kategori: KAT_SALDO_AWAL, pos: it.pos, kelompok: KEL_DESA, jumlah: Math.abs(n), keterangan: 'Saldo awal per ' + d.tanggal }));
  }
  return tx(async () => {
    for (const x of baris) await tambahTrx_(idBaru_(), x, u);
    await log_(u.username, 'SALDO_AWAL', d.tanggal + ' | ' + baris.length + ' pos');
    return 'Saldo awal tersimpan untuk ' + baris.length + ' pos.';
  });
}

/* ===================================================================
 *  LAPORAN KEUANGAN
 * =================================================================== */

async function getLaporan(token, periode, kelompok, hanyaPos) {
  const u = await sesi_(token);
  hanyaPos = String(hanyaPos || '');
  if (u.peran === 'mumi') { hanyaPos = POS_MUMI; kelompok = ''; }
  periode = String(periode || '');
  if (!/^\d{4}(-\d{2})?$/.test(periode)) throw new Error('Periode tidak valid.');
  const mulai = periode.length === 4 ? periode + '-01-01' : periode + '-01';
  kelompok = String(kelompok || '');

  let all = kelompok ? await readTrx_() : await readTrxDesa_();
  if (kelompok) all = all.filter(t => t.kelompok === kelompok);
  if (hanyaPos) all = all.filter(t => t.pos === hanyaPos);

  const posList = (await listPos_(false)).filter(p => !hanyaPos || p.nama === hanyaPos);
  const per = {};
  posList.forEach(p => { per[p.nama] = { pos: p.nama, golongan: p.golongan, aktif: p.aktif, saldoAwal: 0, masuk: 0, keluar: 0 }; });

  let saldoAwal = 0;
  const rows = [];
  all.forEach(t => {
    if (!per[t.pos]) per[t.pos] = { pos: t.pos, golongan: G_DESA, aktif: true, saldoAwal: 0, masuk: 0, keluar: 0 };
    const v = t.jenis === 'Masuk' ? t.jumlah : -t.jumlah;
    if (t.tanggal < mulai) { per[t.pos].saldoAwal += v; saldoAwal += v; }
    else if (t.tanggal.indexOf(periode) === 0) {
      rows.push(t);
      per[t.pos][t.jenis === 'Masuk' ? 'masuk' : 'keluar'] += t.jumlah;
    }
  });

  const golongan = GOLONGAN.map((g, i) => {
    const r = Object.keys(per).map(k => per[k]).filter(p => {
      if (p.golongan !== g) return false;
      if (g === G_TITIPAN) return p.saldoAwal || p.masuk || p.keluar;
      return p.aktif || p.saldoAwal || p.masuk || p.keluar;
    }).map(p => { p.saldoAkhir = p.saldoAwal + p.masuk - p.keluar; return p; });
    const tot = r.reduce((a, p) => { a.saldoAwal += p.saldoAwal; a.masuk += p.masuk; a.keluar += p.keluar; a.saldoAkhir += p.saldoAkhir; return a; }, { saldoAwal: 0, masuk: 0, keluar: 0, saldoAkhir: 0 });
    return { nama: g, label: 'Jumlah ' + (i + 1), rows: r, total: tot };
  });

  rows.sort((a, b) => a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : a.row - b.row);
  const masukKat = {}, keluarKat = {}, perKel = {};
  let totalMasuk = 0, totalKeluar = 0, saldo = saldoAwal;
  rows.forEach(t => {
    const masuk = t.jenis === 'Masuk';
    saldo += masuk ? t.jumlah : -t.jumlah;
    t.saldo = saldo;
    if (masuk) { totalMasuk += t.jumlah; masukKat[t.kategori] = (masukKat[t.kategori] || 0) + t.jumlah; }
    else { totalKeluar += t.jumlah; keluarKat[t.kategori] = (keluarKat[t.kategori] || 0) + t.jumlah; }
    if (!perKel[t.kelompok]) perKel[t.kelompok] = { masuk: 0, keluar: 0 };
    perKel[t.kelompok][masuk ? 'masuk' : 'keluar'] += t.jumlah;
  });
  const toList = o => Object.keys(o).map(k => ({ nama: k, jumlah: o[k] })).sort((a, b) => b.jumlah - a.jumlah);
  const kelUrut = await listKelompok_(false);

  return {
    periode, kelompok, hanyaPos, golongan, saldoAwal, totalMasuk, totalKeluar,
    saldoAkhir: saldoAwal + totalMasuk - totalKeluar,
    masukPerKategori: toList(masukKat),
    keluarPerKategori: toList(keluarKat),
    perKelompok: Object.keys(perKel).sort((a, b) => kelUrut.indexOf(a) - kelUrut.indexOf(b)).map(k => ({ kelompok: k, masuk: perKel[k].masuk, keluar: perKel[k].keluar })),
    rows,
    pengaturan: await pengaturan_(),
    dicetak: hariIni_()
  };
}

async function getRekapSetoran(token, periode) {
  await sesi_(token);
  periode = String(periode || '');
  if (!/^\d{4}(-\d{2})?$/.test(periode)) throw new Error('Periode tidak valid.');
  const gol = {};
  (await listPos_(false)).forEach(p => { gol[p.nama] = p.golongan; });
  const katSetoran = (await listKategori_(false)).filter(k => k.setoran);
  const katNama = katSetoran.map(k => k.nama);
  const kelompok = await listKelompok_(false);
  const grid = {};
  kelompok.forEach(k => { grid[k] = {}; });
  (await readTrxDesa_()).forEach(t => {
    if (t.jenis !== 'Masuk' || t.tanggal.indexOf(periode) !== 0 || katNama.indexOf(t.kategori) < 0) return;
    if (!grid[t.kelompok]) { grid[t.kelompok] = {}; kelompok.push(t.kelompok); }
    grid[t.kelompok][t.kategori] = (grid[t.kelompok][t.kategori] || 0) + t.jumlah;
  });
  const kolom = katSetoran.map(k => {
    const total = kelompok.reduce((a, kel) => a + (grid[kel][k.nama] || 0), 0);
    return { nama: k.nama, pos: k.pos, golongan: gol[k.pos] || G_DESA, total };
  }).filter(k => k.total !== 0);
  return { periode, kelompok, kolom, grid, pengaturan: await pengaturan_(), dicetak: hariIni_() };
}

/* ===================================================================
 *  CAPAIAN TARGET
 * =================================================================== */

async function getTarget(token) {
  await sesi_(token);
  const v = await q('SELECT program, kategori, kelompok, target, mulai, selesai FROM target ORDER BY id');
  const prog = {}, urut = [];
  v.forEach(x => {
    const r = { program: x.program, kategori: x.kategori, kelompok: x.kelompok, target: x.target || 0, mulai: bulanStr_(x.mulai), selesai: bulanStr_(x.selesai) };
    if (!prog[r.program]) { prog[r.program] = { program: r.program, kategori: r.kategori, mulai: r.mulai, selesai: r.selesai, rows: [] }; urut.push(r.program); }
    const p = prog[r.program];
    if (r.mulai && (!p.mulai || r.mulai < p.mulai)) p.mulai = r.mulai;
    if (r.selesai && (!p.selesai || r.selesai > p.selesai)) p.selesai = r.selesai;
    p.rows.push(r);
  });
  const trx = (await readTrx_()).filter(t => t.jenis === 'Masuk');
  return urut.map(n => {
    const p = prog[n];
    const bulan = daftarBulan_(p.mulai, p.selesai);
    let tTarget = 0, tReal = 0;
    const totBulan = bulan.map(() => 0);
    p.rows.forEach(r => {
      r.perBulan = bulan.map(() => 0);
      trx.forEach(t => {
        if (t.kategori !== r.kategori || t.kelompok !== r.kelompok) return;
        const idx = bulan.indexOf(t.tanggal.substr(0, 7));
        if (idx >= 0) { r.perBulan[idx] += t.jumlah; totBulan[idx] += t.jumlah; }
      });
      r.realisasi = r.perBulan.reduce((a, b) => a + b, 0);
      r.kurang = r.target - r.realisasi;
      r.persen = r.target ? r.realisasi / r.target * 100 : 0;
      tTarget += r.target; tReal += r.realisasi;
    });
    return { program: p.program, kategori: p.kategori, bulan, rows: p.rows, perBulan: totBulan, target: tTarget, realisasi: tReal, kurang: tTarget - tReal, persen: tTarget ? tReal / tTarget * 100 : 0 };
  });
}

/* ===================================================================
 *  PENGATURAN (admin)
 * =================================================================== */

async function simpanPengaturan(token, d) {
  const u = await sesi_(token, ['admin']);
  d = d || {};
  await setProps_({
    KYAI: teks_(d.kyai, 80),
    KU: teks_(d.ku, 80),
    KOTA: teks_(d.kota, 60) || 'Malang',
    KU_PENYETOR: String(d.kuPenyetor || '').split(',').map(x => teks_(x, 60)).filter(String).join(', ')
  });
  cacheDel_('KU_AUTO');
  await log_(u.username, 'PENGATURAN', JSON.stringify(d));
  return 'Pengaturan disimpan.';
}

async function listPengguna(token) {
  await sesi_(token, ['admin']);
  return (await readUsers_()).map(u => ({ username: u.username, nama: u.nama, peran: u.peran, kelompok: u.kelompok, aktif: u.aktif }));
}

async function simpanPengguna(token, d) {
  const admin = await sesi_(token, ['admin']);
  d = d || {};
  const username = String(d.username || '').trim().toLowerCase();
  if (!/^[a-z0-9._]{3,30}$/.test(username)) throw new Error('Username 3-30 karakter: huruf kecil, angka, titik, atau garis bawah.');
  const nama = teks_(d.nama, 80);
  if (!nama) throw new Error('Nama wajib diisi.');
  const peran = String(d.peran || '');
  if (PERAN.indexOf(peran) < 0) throw new Error('Peran tidak valid.');
  const kelompok = (peran === 'admin' || peran === 'mumi') ? '' : String(d.kelompok || '');
  if (kelompok && (await listKelompok_(false)).indexOf(kelompok) < 0) throw new Error('Kelompok tidak ditemukan.');
  const aktif = d.aktif !== false;
  const password = String(d.password || '');
  return tx(async () => {
    const ada = await cariUser_(username);
    if (ada) {
      if (username === admin.username && (!aktif || peran !== 'admin')) throw new Error('Anda tidak bisa menonaktifkan atau menurunkan peran akun sendiri.');
      await q('UPDATE pengguna SET nama=$2, peran=$3, kelompok=$4, aktif=$5 WHERE username=$1', [username, nama, peran, kelompok, aktif]);
      if (password) {
        if (password.length < 6) throw new Error('Password minimal 6 karakter.');
        const salt = uuid_();
        await q('UPDATE pengguna SET password_hash=$2, salt=$3 WHERE username=$1', [username, hash_(password, salt), salt]);
      }
      if (!aktif) await q('DELETE FROM sesi WHERE username = $1', [username]);
      await log_(admin.username, 'UBAH_PENGGUNA', username + ' (' + peran + (kelompok ? ', ' + kelompok : '') + ', aktif=' + aktif + (password ? ', reset password' : '') + ')');
      return 'Pengguna ' + username + ' diperbarui.';
    }
    if (password.length < 6) throw new Error('Password minimal 6 karakter untuk pengguna baru.');
    const salt = uuid_();
    await q('INSERT INTO pengguna (username, nama, peran, kelompok, password_hash, salt, aktif) VALUES ($1,$2,$3,$4,$5,$6,$7)', [username, nama, peran, kelompok, hash_(password, salt), salt, aktif]);
    await log_(admin.username, 'TAMBAH_PENGGUNA', username + ' (' + peran + (kelompok ? ', ' + kelompok : '') + ')');
    return 'Pengguna ' + username + ' ditambahkan.';
  });
}

async function listKategoriAdmin(token) {
  await sesi_(token, ['admin']);
  return listKategori_(false);
}

async function simpanKategori(token, d) {
  const u = await sesi_(token, ['admin']);
  d = d || {};
  const nama = teks_(d.nama, 60);
  if (!nama) throw new Error('Nama kategori wajib diisi.');
  if ([KAT_SALDO_AWAL, KAT_PINDAH].indexOf(nama) >= 0) throw new Error('Nama itu dipakai sistem.');
  const jenis = d.jenis === 'Keluar' ? 'Keluar' : 'Masuk';
  const pos = String(d.pos || '');
  if (pos && pos !== POS_KAS_KELOMPOK && !(await cariPos_(pos))) throw new Error('Pos tidak ditemukan.');
  const setoran = jenis === 'Masuk' && !!d.setoran;
  const perJamaah = jenis === 'Masuk' && !!d.perJamaah;
  const aktif = d.aktif !== false;
  const ada = (await q('SELECT jenis FROM kategori WHERE nama = $1', [nama]))[0];
  if (ada) {
    if (ada.jenis !== jenis) throw new Error('Kategori "' + nama + '" sudah ada untuk jenis ' + ada.jenis + '.');
    if (d.hanyaAktif) await q('UPDATE kategori SET aktif=$2 WHERE nama=$1', [nama, aktif]);
    else await q('UPDATE kategori SET pos=$2, form_setoran=$3, aktif=$4, per_jamaah=$5 WHERE nama=$1', [nama, pos, setoran, aktif, perJamaah]);
    await log_(u.username, 'KATEGORI', nama + ' ' + JSON.stringify(d));
    return 'Kategori diperbarui.';
  }
  await q('INSERT INTO kategori (nama, jenis, pos, form_setoran, aktif, per_jamaah) VALUES ($1,$2,$3,$4,$5,$6)', [nama, jenis, pos, setoran, aktif, perJamaah]);
  await log_(u.username, 'KATEGORI', 'tambah ' + nama + ' (' + jenis + ', ' + (pos || 'pos dipilih') + ')');
  return 'Kategori ditambahkan.';
}

/* ===================================================================
 *  DAFTAR FUNGSI YANG BOLEH DIPANGGIL DARI TAMPILAN (pengganti google.script.run)
 * =================================================================== */

const API = {
  login, logout, gantiPassword, masukSSOKeuangan, getInit,
  getJamaah, getSetoranJamaah, simpanSetoranJamaah, getRekapJamaah, simpanSambunganJamaah,
  getRincianPos, getDashboard, listTransaksi, simpanTransaksi, hapusTransaksi,
  getStatusSetoranBulan, getSetoranSemua, getRekapSemua, getSetoranKelompok, simpanSetoranKelompok, imporSetoranJamaah,
  getTitipan, getInfoSetor, setorKeDaerah, pindahDana, simpanSaldoAwal,
  getLaporan, getRekapSetoran, getTarget, simpanPengaturan, listPengguna, simpanPengguna, listKategoriAdmin, simpanKategori
};

module.exports = { API, setupAwal, hash_, simpanJamaahDariTabel_, uuid_ };
