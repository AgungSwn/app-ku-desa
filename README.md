# Aplikasi Keuangan Desa Candi Badut — versi Node.js + PostgreSQL

Pindahan dari Google Apps Script + Google Sheet. Tampilan dan cara pakai **sama persis**;
yang berubah hanya tempat data disimpan (PostgreSQL) dan server (Node.js).
Username & password lama tetap bisa dipakai (cara enkripsinya sama).

## Isi folder
| File | Fungsi |
|---|---|
| `src/schema.js` | Struktur tabel PostgreSQL (1 tabel = 1 sheet lama) |
| `vercel.json` | Pengaturan Vercel (server di Singapura) |
| `src/app.js` | Semua logika aplikasi (salinan `code.gs` yang diubah ke PostgreSQL) |
| `src/server.js` | Server web. Tampilan memanggil `/api/<namaFungsi>` (pengganti `google.script.run`) |
| `public/index.html` | Tampilan aplikasi (dari `aplikasi.html`, dibuat dengan `scripts/buat-tampilan.js`) |
| `public/ikon*.png`, `ikon.svg` | Ikon brankas (tab browser, layar utama HP, logo aplikasi) |
| `public/migrasi.html` | Halaman untuk pindah data dari file Excel Google Sheet |
| `scripts/migrasi.js` | Pindah data lewat komputer (alternatif halaman migrasi) |

## Pasang gratis: Vercel (aplikasi) + Neon (database) — tanpa kartu kredit

**A. Database di Neon**
1. Daftar di https://neon.com, buat project, pilih region **Singapore** (AWS ap-southeast-1).
2. Klik **Connect**, nyalakan pilihan **Connection pooling**, lalu salin connection string-nya
   (alamatnya mengandung `-pooler` dan diakhiri `sslmode=require`).

**B. Kode di GitHub**
1. Repository **Private**, klik **Add file → Upload files**.
2. Seret SEMUA isi folder hasil ekstrak zip (folder `public`, `scripts`, `src` dan file-file lainnya) → **Commit changes**.

**C. Aplikasi di Vercel**
1. Buka https://vercel.com → **Sign Up** → **Continue with GitHub** (paket **Hobby**, gratis, tanpa kartu).
2. **Add New… → Project** → pada repository Anda klik **Import**.
   Kalau repository tidak muncul, klik "Adjust GitHub App Permissions" dan izinkan repository itu.
3. Biarkan pengaturan build apa adanya. Buka **Environment Variables**, tambah:
   - `DATABASE_URL` = connection string dari Neon (yang `-pooler`)
   - `MIGRASI_KUNCI` = kata sandi bebas, minimal 8 huruf (hanya untuk pindah data)
4. Klik **Deploy**. Setelah selesai, alamat aplikasinya seperti `https://app-ku-desa.vercel.app`.
   Tabel database dibuat otomatis saat aplikasi pertama kali dibuka.

**Perlu diketahui (paket gratis):**
- Pembukaan pertama setelah lama sepi kadang lambat beberapa detik karena database Neon gratis bangun dulu.
- Unggahan di halaman pindah data maksimal ± 3 MB (batas Vercel).
- Neon gratis: penyimpanan 0,5 GB — cukup untuk bertahun-tahun data transaksi desa.
- Setiap kali isi GitHub diubah, Vercel memasang versi baru secara otomatis.

## Pindah data dari Google Sheet
1. Buka Google Sheet aplikasi Keuangan → **File → Download → Microsoft Excel (.xlsx)**.
2. (Opsional) Lakukan hal sama untuk spreadsheet **Aplikasi Jamaah**.
3. Buka `https://<alamat-aplikasi>.vercel.app/migrasi.html`, pilih file, isi kunci, tekan **Mulai**.
4. Cocokkan "Saldo per pos" di laporan dengan Beranda aplikasi lama.
5. Isi ulang menu **Akun → Pengaturan** (nama Kyai, KU, kota, daftar KU penyetor) — bagian ini
   dulu tersimpan di Script Properties sehingga tidak ikut file Excel.
6. Setelah yakin, **hapus variabel `MIGRASI_KUNCI`** di Vercel (Settings → Environment Variables), lalu **Deployments → Redeploy**, supaya halaman migrasi mati.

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
