// Pemeriksa keselamatan lingkungan. Dijalankan otomatis di GitHub Actions untuk setiap Pull Request,
// dan bisa dijalankan manual: node skrip/periksa-lingkungan.js
// Tujuan: memastikan Staging tidak pernah menyentuh database Production dan sebaliknya.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const akar = path.join(__dirname, '..');
const gagal = []; const lulus = (n) => console.log('LULUS ' + n); const catat = (n, ok, rinci) => { if (ok) lulus(n); else { gagal.push(n); console.log('GAGAL ' + n + (rinci ? ' :: ' + rinci : '')); } };

// 1. Muat konfigurasi.js dengan berbagai alamat website, lalu periksa pemilihan database
const kode = fs.readFileSync(path.join(akar, 'konfigurasi.js'), 'utf8');
function konfigDi(host) { const w = { location: { hostname: host } }; w.window = w; vm.runInNewContext(kode, w); return w.RT_KONFIG; }
const produksi = konfigDi('sapa-warga-palebon.officialrt02rw08palebon.workers.dev');
const staging = konfigDi('sapa-warga-staging.officialrt02rw08palebon.workers.dev');
catat('alamat Production memakai database Production', produksi.lingkungan === 'produksi');
catat('alamat Staging memakai database Staging', staging.lingkungan === 'staging');
catat('proyek Production dan Staging berbeda (alamat dan kunci)', produksi.url !== staging.url && produksi.kunci !== staging.kunci);
['', 'localhost', '127.0.0.1', 'pratinjau-abc.sapa-warga-palebon.officialrt02rw08palebon.workers.dev', 'domain-tak-dikenal.example', 'SAPA-WARGA-PALEBON.OFFICIALRT02RW08PALEBON.WORKERS.DEV.evil.test'].forEach((h) =>
  catat('alamat tak dikenal "' + h + '" memakai Staging (gagal-aman)', konfigDi(h).lingkungan === 'staging'));
catat('alamat Production tidak peka huruf besar-kecil', konfigDi('SAPA-WARGA-PALEBON.OFFICIALRT02RW08PALEBON.WORKERS.DEV').lingkungan === 'produksi');

// 2. Alamat/ref proyek hanya boleh tertulis di konfigurasi.js (tidak boleh tertanam di berkas lain)
const refs = [produksi.url, staging.url].map((u) => u.replace(/^https:\/\//, '').split('.')[0]);
const tanpaCek = new Set(['konfigurasi.js']);
const folderDilewati = new Set(['.git', 'node_modules', 'supabase', 'skrip', '.github', '.claude', 'img']);
function telusuri(dir, hasil) { fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => { if (folderDilewati.has(e.name)) return; const p = path.join(dir, e.name); if (e.isDirectory()) telusuri(p, hasil); else hasil.push(p); }); return hasil; }
const berkas = telusuri(akar, []).filter((p) => /\.(js|html|css|webmanifest|jsonc?)$/i.test(p));
berkas.forEach((p) => { const nama = path.relative(akar, p); if (tanpaCek.has(nama)) return; const isi = fs.readFileSync(p, 'utf8');
  refs.forEach((r) => catat(nama + ' tidak menanam ref proyek ' + r.slice(0, 4) + '…', isi.indexOf(r) < 0)); });

// 3. Tidak ada kunci rahasia
berkas.forEach((p) => { const isi = fs.readFileSync(p, 'utf8'); catat(path.relative(akar, p) + ' tidak berisi kunci rahasia', !/sb_secret_[A-Za-z0-9_-]{10,}|service_role['"]?\s*[:=]\s*['"]eyJ|SUPABASE_SERVICE_ROLE_KEY\s*=\s*['"]/.test(isi)); });

// 4. Sintaks semua JavaScript dan konfigurasi Worker Staging
berkas.filter((p) => p.endsWith('.js')).forEach((p) => { let ok = true, rinci = ''; try { new vm.Script(fs.readFileSync(p, 'utf8'), { filename: p }); } catch (e) { ok = false; rinci = e.message; } catat('sintaks ' + path.relative(akar, p), ok, rinci); });
const stg = fs.readFileSync(path.join(akar, 'wrangler.staging.jsonc'), 'utf8'), prd = fs.readFileSync(path.join(akar, 'wrangler.jsonc'), 'utf8');
catat('nama Worker Staging dan Production berbeda', /"name":\s*"sapa-warga-staging"/.test(stg) && /"name":\s*"sapa-warga-palebon"/.test(prd));

// 5. Setiap menu panel wajib punya halaman (mencegah layar kosong seperti kasus HAL.ringkas yang hilang)
const app = fs.readFileSync(path.join(akar, 'app.js'), 'utf8');
const menu = (app.match(/var MENU = \[([\s\S]*?)\];/) || [, ''])[1];
const idMenu = [...menu.matchAll(/id:\s*'(\w+)'/g)].map((m) => m[1]);
catat('daftar menu panel terbaca (' + idMenu.join(', ') + ')', idMenu.length >= 5);
idMenu.forEach((id) => catat('menu "' + id + '" punya halaman HAL.' + id, new RegExp('HAL\\.' + id + '\\s*=\\s*function').test(app)));

// 6. Peramban tidak boleh menyentuh tabel data langsung (hanya lewat fungsi server yang memeriksa jabatan)
const semuaJs = berkas.filter((p) => p.endsWith('.js') && !/xlsx\.js$/.test(p));
semuaJs.forEach((p) => { const isi = fs.readFileSync(p, 'utf8'); const nama = path.relative(akar, p);
  catat(nama + ' tidak mengakses tabel rt_data langsung', isi.indexOf('/rest/v1/rt_data') < 0);
  const tulisPublik = /rest\/v1\/rt_publik[^']*'\s*,\s*\{\s*method:\s*'(POST|PATCH|PUT|DELETE)'/.test(isi);
  catat(nama + ' tidak menulis ke rt_publik (dibuat server)', !tulisPublik); });
catat('sinkron.js memakai fungsi server ambil_data, simpan_data, izin_saya', ['rpc/ambil_data', 'rpc/simpan_data', 'rpc/izin_saya'].every((k) => fs.readFileSync(path.join(akar, 'sinkron.js'), 'utf8').indexOf(k) > 0));

console.log(gagal.length ? '\n' + gagal.length + ' pemeriksaan GAGAL. Jangan digabung ke main.' : '\nSemua pemeriksaan lulus.');
process.exit(gagal.length ? 1 : 0);
