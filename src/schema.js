'use strict';
/* Struktur tabel PostgreSQL (disimpan di file JS supaya ikut terbawa saat dipasang di Vercel). */
module.exports = `
-- Skema PostgreSQL Aplikasi Keuangan Desa Candi Badut
-- Setiap tabel = 1 sheet di Google Sheet lama. Kolom "urut" menyimpan urutan baris seperti di sheet.
-- Aman dijalankan ulang (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS kelompok (
  nama   text PRIMARY KEY,
  aktif  boolean NOT NULL DEFAULT true,
  urut   serial
);

CREATE TABLE IF NOT EXISTS pos (
  nama      text PRIMARY KEY,
  golongan  text NOT NULL CHECK (golongan IN ('Titipan Daerah/Pusat','Dana Desa','Kas Khusus','Kas Kelompok')),
  aktif     boolean NOT NULL DEFAULT true,
  urut      serial
);

CREATE TABLE IF NOT EXISTS kategori (
  nama          text PRIMARY KEY,
  jenis         text NOT NULL CHECK (jenis IN ('Masuk','Keluar')),
  pos           text NOT NULL DEFAULT '',          -- '' = dipilih saat input, '[Kas Kelompok]' = kas kelompok masing-masing
  form_setoran  boolean NOT NULL DEFAULT false,
  aktif         boolean NOT NULL DEFAULT true,
  per_jamaah    boolean NOT NULL DEFAULT false,
  urut          serial
);

CREATE TABLE IF NOT EXISTS target (
  id        serial PRIMARY KEY,
  program   text NOT NULL,
  kategori  text NOT NULL,
  kelompok  text NOT NULL,
  target    bigint NOT NULL DEFAULT 0,
  mulai     text NOT NULL DEFAULT '',   -- yyyy-mm
  selesai   text NOT NULL DEFAULT ''    -- yyyy-mm
);

CREATE TABLE IF NOT EXISTS transaksi (
  id            text PRIMARY KEY,                 -- TRX-…, SK-…, RJ-…, SD-…, IMP-…, OPR-…
  urut          bigserial,
  tanggal       date NOT NULL,
  jenis         text NOT NULL CHECK (jenis IN ('Masuk','Keluar')),
  pos           text NOT NULL,
  kategori      text NOT NULL,
  kelompok      text NOT NULL,
  keterangan    text NOT NULL DEFAULT '',
  jumlah        bigint NOT NULL CHECK (jumlah >= 0),
  dicatat_oleh  text NOT NULL DEFAULT '',
  waktu_input   timestamptz NOT NULL DEFAULT now(),
  diubah        text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS transaksi_tanggal_idx  ON transaksi (tanggal);
CREATE INDEX IF NOT EXISTS transaksi_kelompok_idx ON transaksi (kelompok);
CREATE INDEX IF NOT EXISTS transaksi_pos_idx      ON transaksi (pos);

CREATE TABLE IF NOT EXISTS setoran_jamaah (
  urut          bigserial PRIMARY KEY,
  bulan         text NOT NULL,                    -- yyyy-mm
  tanggal       date NOT NULL,
  id_jamaah     text NOT NULL,
  nama          text NOT NULL DEFAULT '',
  kelompok      text NOT NULL,
  uraian        text NOT NULL,
  jumlah        bigint NOT NULL DEFAULT 0,
  dicatat_oleh  text NOT NULL DEFAULT '',
  waktu         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sj_bulan_idx ON setoran_jamaah (bulan, kelompok);
CREATE INDEX IF NOT EXISTS sj_jamaah_idx ON setoran_jamaah (id_jamaah);

CREATE TABLE IF NOT EXISTS bukti_setor (
  bulan          text NOT NULL,                   -- yyyy-mm
  kelompok       text NOT NULL,
  tanggal_setor  text NOT NULL DEFAULT '',
  jam            text NOT NULL DEFAULT '',
  disetor_oleh   text NOT NULL DEFAULT '',
  diterima_oleh  text NOT NULL DEFAULT '',
  tempat         text NOT NULL DEFAULT '',
  total_daerah   bigint NOT NULL DEFAULT 0,
  total_desa     bigint NOT NULL DEFAULT 0,
  total          bigint NOT NULL DEFAULT 0,
  keterangan     text NOT NULL DEFAULT '',
  dicatat_oleh   text NOT NULL DEFAULT '',
  waktu          timestamptz NOT NULL DEFAULT now(),
  status         text NOT NULL DEFAULT 'Draft',  -- Draft | Disetor
  urut           serial,
  PRIMARY KEY (bulan, kelompok)
);

CREATE TABLE IF NOT EXISTS pengguna (
  username       text PRIMARY KEY,
  nama           text NOT NULL,
  peran          text NOT NULL CHECK (peran IN ('admin','bendahara','pengurus','mumi')),
  kelompok       text NOT NULL DEFAULT '',
  password_hash  text NOT NULL,                   -- format sama dengan Apps Script: 'h$' + sha256(salt|password)
  salt           text NOT NULL,
  aktif          boolean NOT NULL DEFAULT true,
  urut           serial
);

CREATE TABLE IF NOT EXISTS log (
  id        bigserial PRIMARY KEY,
  waktu     timestamptz NOT NULL DEFAULT now(),
  username  text NOT NULL DEFAULT '',
  aksi      text NOT NULL,
  detail    text NOT NULL DEFAULT ''
);

-- Pengganti CacheService (sesi login) dan PropertiesService (pengaturan)
CREATE TABLE IF NOT EXISTS sesi (
  token       text PRIMARY KEY,
  username    text NOT NULL,
  kadaluarsa  timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS pengaturan (
  kunci  text PRIMARY KEY,
  nilai  text NOT NULL DEFAULT ''
);

-- Salinan data jamaah dari Aplikasi Jamaah (dulu dibaca langsung dari spreadsheet lain)
CREATE TABLE IF NOT EXISTS jamaah (
  id           text PRIMARY KEY,
  nama         text NOT NULL,
  panggilan    text NOT NULL DEFAULT '',
  kelompok     text NOT NULL DEFAULT '',
  kategori     text NOT NULL DEFAULT '',
  gender       text NOT NULL DEFAULT '',
  klasifikasi  text NOT NULL DEFAULT '',
  diperbarui   timestamptz NOT NULL DEFAULT now()
);
`;
