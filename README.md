# Aplikasi Keuangan Desa Candi Badut — versi Node.js + PostgreSQL

Pindahan dari Google Apps Script + Google Sheet. Tampilan dan cara pakai **sama persis**;
yang berubah hanya tempat data disimpan (PostgreSQL) dan server (Node.js).
Username & password lama tetap bisa dipakai (cara enkripsinya sama).

## Isi folder
| File | Fungsi |
|---|---|
| `db/schema.sql` | Struktur tabel PostgreSQL (1 tabel = 1 sheet lama) |
| `src/app.js` | Semua logika aplikasi (salinan `code.gs` yang diubah ke PostgreSQL) |
| `src/server.js` | Server web. Tampilan memanggil `/api/<namaFungsi>` (pengganti `google.script.run`) |
| `public/index.html` | Tampilan aplikasi (dari `aplikasi.html`, dibuat dengan `scripts/buat-tampilan.js`) |
| `public/ikon*.png`, `ikon.svg` | Ikon brankas (tab browser, layar utama HP, logo aplikasi) |
| `public/migrasi.html` | Halaman untuk pindah data dari file Excel Google Sheet |
| `scripts/migrasi.js` | Pindah data lewat komputer (alternatif halaman migrasi) |

## Pasang gratis: Render (aplikasi) + Neon (database)
Database gratis Render terhapus setelah 30 hari, jadi databasenya pakai **Neon** (gratis, tidak kedaluwarsa).

**A. Database di Neon**
1. Daftar di https://neon.com (bisa pakai akun Google/GitHub).
2. Buat project baru, pilih region **Singapore** (AWS ap-southeast-1) supaya dekat.
3. Di halaman project klik **Connect**, salin *connection string* (diawali `postgresql://…` dan ada `sslmode=require`).
   Simpan baik-baik, ini kunci database Anda.

**B. Kode di GitHub**
1. Buat repository baru, pilih **Private**, klik **uploading an existing file**.
2. Seret SEMUA isi folder hasil ekstrak zip (folder `db`, `public`, `scripts`, `src` dan file-file lainnya) → **Commit changes**.

**C. Aplikasi di Render**
1. Daftar di https://render.com dengan akun GitHub.
2. **New → Blueprint** → pilih repository tadi (Render membaca file `render.yaml`).
   (Atau **New → Web Service**: Build `npm ci --omit=dev`, Start `npm start`, Instance **Free**.)
3. Saat diminta mengisi variabel:
   - `DATABASE_URL` = connection string dari Neon
   - `MIGRASI_KUNCI` = kata sandi bebas, minimal 8 huruf (hanya untuk pindah data)
4. Tunggu sampai status **Live**. Alamat aplikasi: `https://keuangan-desa-xxxx.onrender.com`.
   Tabel database dibuat otomatis saat aplikasi pertama kali jalan.

**Perlu diketahui (paket gratis):**
- Kalau 15 menit tidak ada yang membuka, aplikasi "tidur". Pembukaan berikutnya menunggu **± 1 menit**, setelah itu normal lagi.
- Neon gratis: penyimpanan 0,5 GB — cukup untuk bertahun-tahun data transaksi desa.
- Data aman tersimpan di Neon; aplikasi tidur tidak menghapus data.

## Pindah data dari Google Sheet
1. Buka Google Sheet aplikasi Keuangan → **File → Download → Microsoft Excel (.xlsx)**.
2. (Opsional) Lakukan hal sama untuk spreadsheet **Aplikasi Jamaah**.
3. Buka `https://<alamat-aplikasi>.onrender.com/migrasi.html`, pilih file, isi kunci, tekan **Mulai**.
4. Cocokkan "Saldo per pos" di laporan dengan Beranda aplikasi lama.
5. Isi ulang menu **Akun → Pengaturan** (nama Kyai, KU, kota, daftar KU penyetor) — bagian ini
   dulu tersimpan di Script Properties sehingga tidak ikut file Excel.
6. Setelah yakin, **hapus variabel `MIGRASI_KUNCI`** di Render (menu Environment) supaya halaman migrasi mati.

Pindah data boleh diulang: setiap kali dijalankan, isi database diganti dengan isi file.
Saran: uji coba dulu, lalu pada hari pindah hentikan input di aplikasi lama, download ulang, pindah sekali lagi.

## Data jamaah
Dulu dibaca langsung dari spreadsheet Aplikasi Jamaah. Sekarang disalin ke tabel `jamaah`:
- otomatis tiap 10 menit dari spreadsheet itu, **hanya jika** spreadsheet dibagikan
  "Siapa saja yang memiliki link dapat melihat"; atau
- dari file Excel lewat halaman migrasi (kalau tidak mau dibagikan lewat link).
  Isi `JAMAAH_SINKRON=mati` agar aplikasi tidak mencoba mengambil otomatis.

## Yang belum ikut pindah
- **Masuk lewat Portal (SSO)**: Portal masih di Apps Script; untuk sementara login pakai username/password.

## Menjalankan di komputer sendiri (untuk pengembang)
```
npm install
DATABASE_URL=postgres://... npm start          # http://localhost:3000
DATABASE_URL=postgres://... node scripts/migrasi.js keuangan.xlsx --jamaah jamaah.xlsx
node scripts/buat-tampilan.js aplikasi.html    # kalau tampilan Apps Script diperbarui
```
