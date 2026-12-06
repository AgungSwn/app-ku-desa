'use strict';
/**
 * Ubah file tampilan Apps Script (aplikasi.html) menjadi public/index.html untuk server Node.
 * Pakai: node scripts/buat-tampilan.js "path/ke/aplikasi.txt"
 * Yang diubah hanya cara memanggil server (google.script.run -> fetch). Tampilan lain tetap sama.
 */
const fs = require('fs');
const path = require('path');
const src = process.argv[2];
if (!src) { console.error('Pakai: node scripts/buat-tampilan.js <aplikasi.html>'); process.exit(1); }
let h = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n');

const apiLama = /    google\.script\.run\n      \.withSuccessHandler\(r => \{ selesai\(\); res\(r\); \}\)\n      \.withFailureHandler\(e => \{([\s\S]*?)\n      \}\)\[fn\]\(\.\.\.args\);/;
if (!apiLama.test(h)) throw new Error('Pola fungsi api() tidak ditemukan — tampilan mungkin sudah berubah.');
h = h.replace(apiLama, (_, gagal) =>
  "    panggilServer(fn, args)\n      .then(r => { selesai(); res(r); })\n      .catch(e => {" + gagal + "\n      });");

const ssoLama = /  try \{ tiket = await new Promise\(r => google\.script\.url\.getLocation\(l => r\(\(l && l\.parameter && l\.parameter\.sso\) \|\| ''\)\)\); \} catch\(e\)\{\}/;
if (!ssoLama.test(h)) throw new Error('Pola SSO tidak ditemukan.');
h = h.replace(ssoLama, "  try { tiket = new URLSearchParams(location.search).get('sso') || ''; } catch(e){}");
h = h.replace("const tk = await new Promise((ok, no) => google.script.run.withSuccessHandler(ok).withFailureHandler(no).masukSSOKeuangan(tiket));",
  "const tk = await panggilServer('masukSSOKeuangan', [tiket]);");

const helper = `
/* Memanggil server Node.js + PostgreSQL (dulu lewat Apps Script) */
async function panggilServer(fn, args){
  let r;
  try {
    r = await fetch('/api/' + encodeURIComponent(fn), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ args: args || [] }) });
  } catch(e) { throw new Error('Tidak bisa terhubung ke server. Periksa internet.'); }
  let j = null;
  try { j = await r.json(); } catch(e) {}
  if (!j) throw new Error('Server sedang bermasalah (' + r.status + ').');
  if (!j.ok) throw new Error(j.error || 'Terjadi kesalahan.');
  return j.hasil;
}
`;
h = h.replace('<script>\n', '<script>\n' + helper);
h = h.replace('<base target="_top">\n', '');
// Ikon brankas: tab browser, layar utama HP, dan logo di aplikasi
h = h.replace('<meta charset="utf-8">\n', '<meta charset="utf-8">\n<link rel="icon" href="/ikon.svg" type="image/svg+xml">\n<link rel="icon" href="/ikon-32.png" sizes="32x32">\n' +
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/manifest.webmanifest">\n<meta name="theme-color" content="#0f766e">\n');
h = h.split('<div class="logo"><i class="fa-solid fa-mosque"></i></div>').join('<div class="logo" style="background:none;box-shadow:none;padding:0;overflow:hidden"><img src="/ikon.svg" alt="Brankas" style="width:100%;height:100%;display:block"></div>');
const sisa = h.split('\n').filter(l => /google\.script/.test(l)); if (sisa.length) console.error(sisa.join('\n'));
if (sisa.length) throw new Error('Masih ada google.script yang belum diganti.');
const out = path.join(__dirname, '..', 'public', 'index.html');
fs.writeFileSync(out, h);
console.log('Tampilan ditulis ke', out);
