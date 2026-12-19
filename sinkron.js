/* Sinkronisasi cloud RT 02 RW 08 Palebon (Supabase). Berkas terpisah: app.js hampir tidak diubah.
   Cara kerja:
   - Pengunjung biasa: halaman publik memakai "ringkasan publik" (pengumuman, agenda, kontak pengurus, galeri, jumlah warga).
     Tidak ada data pribadi warga di perangkat pengunjung dan panel pengurus tidak bisa dibuka.
   - Pengurus: masuk dengan email + kata sandi, lalu kode Google Authenticator (TOTP). Hanya sesi yang lolos kode
     Authenticator (aal2) dan punya peran aktif yang boleh membaca/menulis data. Peran: super_admin dan pengurus.
   - Perangkat pengurus "terhubung": data lengkap disalin ke perangkat, setiap perubahan dikirim ke cloud, dan
     perubahan pengurus lain digabung (penggabungan 3 arah). Foto galeri disimpan di Supabase Storage.
   - Super admin dapat menambah/menonaktifkan pengurus dan mereset sandi/Authenticator (fungsi server "kelola-pengurus").
   - Keamanan data ada di database (Row Level Security), bukan di berkas ini. Kunci di bawah adalah kunci PUBLIK. */
(function () {
  'use strict';
  if (!window.RT_KONFIG || !window.RT_KONFIG.url) { if (window.console) console.error('konfigurasi.js tidak termuat: sinkronisasi cloud dimatikan.'); return; }

  var KONFIG = window.RT_KONFIG;
  var CFG = { url: KONFIG.url, kunci: KONFIG.kunci, fungsi: '/functions/v1/kelola-pengurus' };   // dipilih oleh konfigurasi.js (gagal-aman ke Staging)


  /* ===== Penggabungan 3 arah (fungsi murni, diuji terpisah) ===== */
  function kanon(v) {
    if (Array.isArray(v)) return '[' + v.map(kanon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + kanon(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  function sama(a, b) { return kanon(a) === kanon(b); }
  function kunciItem(x) { return x && x.id != null ? 'i:' + x.id : 'k:' + kanon(x); }
  function peta(arr) { var m = {}; (arr || []).forEach(function (x) { m[kunciItem(x)] = x; }); return m; }
  // Per bidang: bila sisi lokal tidak mengubah bidang, ambil nilai dari cloud; bila lokal mengubah, lokal menang.
  function gabungObjek(b, l, r) {
    b = b || {}; l = l || {}; r = r || {};
    var out = {}, semua = {};
    [b, l, r].forEach(function (o) { Object.keys(o).forEach(function (k) { semua[k] = 1; }); });
    Object.keys(semua).forEach(function (k) {
      var v = sama(l[k], b[k]) ? r[k] : l[k];
      if (v !== undefined) out[k] = v;
    });
    return out;
  }
  function gabungDaftar(base, lokal, jauh) {
    var B = peta(base), L = peta(lokal), R = peta(jauh), out = [];
    (jauh || []).forEach(function (r) {
      var k = kunciItem(r), dasar = B[k], lok = L[k];
      if (!dasar && !lok) { out.push(r); return; }                              // ditambah pengurus lain
      if (!dasar && lok) { out.push(gabungObjek({}, lok, r)); return; }         // id sama ditambah di dua sisi
      if (dasar && !lok) { if (!sama(r, dasar)) out.push(r); return; }           // dihapus lokal: hapus bila cloud tak berubah
      out.push(sama(lok, dasar) ? r : (sama(r, dasar) ? lok : gabungObjek(dasar, lok, r)));
    });
    (lokal || []).forEach(function (l) {
      var k = kunciItem(l);
      if (R[k]) return;
      if (B[k]) { if (!sama(l, B[k])) out.push(l); return; }                    // dihapus di cloud: pertahankan bila lokal mengubah
      out.push(l);                                                              // ditambah lokal
    });
    return out;
  }
  function gabungIuran(b, l, r) {
    b = b || {}; l = l || {}; r = r || {};
    var out = {}, bulan = {};
    [b, l, r].forEach(function (o) { Object.keys(o).forEach(function (k) { bulan[k] = 1; }); });
    Object.keys(bulan).forEach(function (m) {
      var v = gabungObjek(b[m], l[m], r[m]);
      if (Object.keys(v).length || b[m] || l[m] || r[m]) out[m] = v;
    });
    return out;
  }
  function gabung3(base, lokal, jauh) {
    base = base || {}; lokal = lokal || {}; jauh = jauh || {};
    var out = Object.assign({}, jauh);
    out.pengaturan = gabungObjek(base.pengaturan, lokal.pengaturan, jauh.pengaturan);
    out.pengurus = sama(lokal.pengurus, base.pengurus) ? jauh.pengurus : lokal.pengurus;
    ['kk', 'kas', 'info', 'surat', 'mutasi', 'galeri'].forEach(function (n) { out[n] = gabungDaftar(base[n], lokal[n], jauh[n]); });
    out.iuran = gabungIuran(base.iuran, lokal.iuran, jauh.iuran);
    out.tuanRumah = gabungObjek(base.tuanRumah, lokal.tuanRumah, jauh.tuanRumah);
    var ab = base.arisan || {}, al = lokal.arisan || {}, aj = jauh.arisan || {};
    out.arisan = { mulai: sama(al.mulai, ab.mulai) ? aj.mulai : al.mulai, lama: gabungObjek(ab.lama, al.lama, aj.lama) };
    var nl = lokal.nomorSurat || {}, nr = jauh.nomorSurat || {};
    out.nomorSurat = (nl.tahun === nr.tahun) ? { tahun: nl.tahun, urut: Math.max(nl.urut || 0, nr.urut || 0) } : ((nl.tahun || 0) > (nr.tahun || 0) ? nl : nr);
    if (lokal.versi != null) out.versi = lokal.versi;
    return out;
  }
  function ringkasPublik(d) {
    var p = d.pengaturan || {}, pilih = {};
    ['rt', 'rw', 'kelurahan', 'kecamatan', 'kota', 'provinsi', 'alamat', 'caraBayar'].forEach(function (k) { if (p[k] !== undefined) pilih[k] = p[k]; });
    var kkAktif = (d.kk || []).filter(function (k) { return k.aktif !== false; });
    var jiwa = kkAktif.reduce(function (s, k) { return s + (k.anggota || []).filter(function (a) { return a.aktif !== false; }).length; }, 0);
    return {
      pengaturan: pilih,
      pengurus: (d.pengurus || []).map(function (x) { return { jabatan: x.jabatan, nama: x.nama, wa: x.wa }; }),
      info: d.info || [],
      galeri: d.galeri || [],
      statistik: { kk: kkAktif.length, jiwa: jiwa }
    };
  }

  if (typeof window === 'undefined') { module.exports = { gabung3: gabung3, kanon: kanon, ringkasPublik: ringkasPublik }; return; }

  /* ===== Penyimpanan lokal & pengait localStorage ===== */
  var KUNCI = 'website-rt-data';
  var K_SESI = 'rt-cloud-sesi', K_DASAR = 'rt-cloud-dasar', K_PUBLIK = 'rt-cloud-publik', K_TERKIRIM = 'rt-cloud-publik-terkirim', K_CADANGAN = 'rt-cloud-cadangan-lokal', K_IZIN = 'rt-cloud-izin';
  var DEMO = /[?&]demo\b/.test(location.search);
  var LS = window.localStorage, SS = window.sessionStorage;
  var asli = { get: Storage.prototype.getItem, set: Storage.prototype.setItem, hapus: Storage.prototype.removeItem };
  function baca(k) { try { return asli.get.call(LS, k); } catch (x) { return null; } }
  function tulis(k, v) { try { asli.set.call(LS, k, v); return true; } catch (x) { return false; } }
  function hapus(k) { try { asli.hapus.call(LS, k); } catch (x) { /* abaikan */ } }
  function json(s) { try { return JSON.parse(s); } catch (x) { return null; } }
  function sesi() { return json(baca(K_SESI)); }
  function terhubung() { var s = sesi(); return !!(s && s.refresh_token); }
  function adaIsi(raw) { var d = json(raw) || {}; return !!((d.kk || []).length || (d.kas || []).length || (d.info || []).length || (d.surat || []).length); }

  // Dataset yang dilihat app.js untuk pengunjung biasa: ringkasan publik, tanpa data pribadi, tanpa PIN yang cocok.
  function dataPublik() {
    var c = json(baca(K_PUBLIK)); if (!c || !c.data) return null;
    var p = c.data, s = p.statistik || { kk: 0, jiwa: 0 }, kk = [], n = Math.max(0, s.kk | 0);
    var dasar = n ? Math.floor((s.jiwa | 0) / n) : 0, sisa = n ? (s.jiwa | 0) - dasar * n : 0;
    for (var i = 0; i < n; i++) { var a = [], jml = dasar + (i < sisa ? 1 : 0); for (var j = 0; j < jml; j++) a.push({}); kk.push({ id: 'kk' + i, anggota: a, status: 'tetap' }); }
    return JSON.stringify({
      versi: 1, pengaturan: Object.assign({}, p.pengaturan, { pin: '' }), pengurus: p.pengurus || [], info: p.info || [], galeri: p.galeri || [],
      kk: kk, iuran: {}, kas: [], surat: [], nomorSurat: { tahun: new Date().getFullYear(), urut: 0 }
    });
  }
  // Izin jabatan berasal dari SERVER (fungsi izin_saya). Di peramban hanya dipakai untuk menu dan penjaga kenyamanan; penegakan sebenarnya di server.
  var IZIN_KOSONG = { menunggu: true, baca: { atas: [], pengaturan: [] }, tulis: { atas: [], pengaturan: [] } };
  if (!DEMO && terhubung()) {
    window.RT_IZIN = json(baca(K_IZIN)) || IZIN_KOSONG;
    var akun0 = sesi() || {}; window.RT_AKUN = { nama: akun0.nama || '', peran: akun0.peran || '', email: akun0.email || '' };
    // Cadangan lengkap diambil dari SERVER (hanya Super Admin dan Ketua RT; setiap unduhan tercatat). Salinan di HP hanya sebagian sesuai jabatan.
    window.RT_CADANGAN = function () {
      return tokenSah().then(function (t) { return api('/rest/v1/rpc/ambil_cadangan', { method: 'POST', body: '{}' }, t); }).then(function (r) {
        if (r.status === 403) throw new Error('Hanya Super Admin dan Ketua RT yang dapat mengunduh cadangan lengkap.');
        periksa(r); return r.json();
      }).then(function (a) { if (!a) throw new Error('Belum ada data di cloud untuk dicadangkan.'); return JSON.stringify(a.data, null, 2); });
    };
  }
  var sedangTolak = false;
  function izinLanggar(raw) {                                    // bagian "hanya-baca" yang diubah oleh penyimpanan ini
    var iz = window.RT_IZIN; if (!iz || iz.menunggu) return [];
    var baru = json(raw), lama = json(baca(KUNCI)); if (!baru || !lama) return [];
    var hasil = [], pl = lama.pengaturan || {}, pb = baru.pengaturan || {};
    iz.baca.atas.forEach(function (k) { if (iz.tulis.atas.indexOf(k) < 0 && !sama(lama[k], baru[k])) hasil.push(k); });
    iz.baca.pengaturan.forEach(function (k) { if (iz.tulis.pengaturan.indexOf(k) < 0 && !sama(pl[k], pb[k])) hasil.push('pengaturan.' + k); });
    return hasil;
  }
  function labelBagian(k) { return k.indexOf('pengaturan.') === 0 ? 'Pengaturan ' + k.slice(11) : (BAGIAN[k] || k); }
  function jagaTolak(daftar) {                                   // perubahan dibatalkan, tampilan dimuat ulang dari data yang sah
    if (sedangTolak) return; sedangTolak = true;
    setTimeout(function () {
      window.alert('Jabatan Anda (' + labelPeran((window.RT_AKUN || {}).peran) + ') tidak berwenang mengubah: ' + daftar.map(labelBagian).join(', ') + '.\n\nPerubahan dibatalkan.');
      location.reload();
    }, 0);
  }
  if (!DEMO) {
    Storage.prototype.getItem = function (k) {
      if (this === LS && k === KUNCI && !terhubung()) return dataPublik();
      return asli.get.apply(this, arguments);
    };
    Storage.prototype.setItem = function (k, v) {
      if (this === LS && k === KUNCI) {
        if (!terhubung()) return;                      // pengunjung biasa tidak menyimpan data apa pun
        var larang = izinLanggar(v); if (larang.length) { jagaTolak(larang); return; }
        var h = asli.set.apply(this, arguments); jadwalKirim(); return h;
      }
      return asli.set.apply(this, arguments);
    };
  }

  /* ===== Panggilan ke Supabase ===== */
  function api(path, opsi, token) {
    opsi = opsi || {};
    var h = Object.assign({ apikey: CFG.kunci, 'Content-Type': 'application/json' }, opsi.headers || {});
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(CFG.url + path, Object.assign({}, opsi, { headers: h }));
  }
  function periksa(r) {
    if (r.status === 401 || r.status === 403) { var e = new Error('Sesi tidak berlaku'); e.sesi = true; throw e; }
    if (!r.ok) throw new Error('Kesalahan server (' + r.status + ')');
    return r;
  }
  function simpanSesi(j, info) {
    var lama = sesi() || {}, u = j.user || {}; info = info || {};
    tulis(K_SESI, JSON.stringify({
      access_token: j.access_token, refresh_token: j.refresh_token,
      expires_at: j.expires_at || (Math.floor(Date.now() / 1000) + (j.expires_in || 3600)),
      user_id: u.id || lama.user_id, email: u.email || lama.email, peran: info.peran || lama.peran, nama: info.nama || lama.nama
    }));
  }
  var sedangRefresh = null;
  function tokenSah() {
    var s = sesi(); if (!s) return Promise.reject(new Error('Belum masuk'));
    if (s.expires_at && s.expires_at * 1000 - Date.now() > 60000) return Promise.resolve(s.access_token);
    if (sedangRefresh) return sedangRefresh;
    sedangRefresh = api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) })
      .then(function (r) { if (r.status === 400 || r.status === 401 || r.status === 403) { var e = new Error('Sesi berakhir'); e.sesi = true; throw e; } if (!r.ok) throw new Error('Kesalahan server (' + r.status + ')'); return r.json(); })
      .then(function (j) { simpanSesi(j); sedangRefresh = null; return j.access_token; }, function (e) { sedangRefresh = null; throw e; });
    return sedangRefresh;
  }
  /* ===== Masuk: email + kata sandi + kode Google Authenticator (TOTP) ===== */
  function jsonRespon(r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, ok: r.ok, j: j }; }); }
  function masukSandi(email, sandi) {
    return api('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email, password: sandi }) }).then(jsonRespon).then(function (x) {
      if (x.status === 429) throw new Error('Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.');
      if (x.status === 400 || x.status === 401) throw new Error('Email atau kata sandi salah.');
      if (!x.ok) throw new Error('Tidak dapat masuk saat ini. Periksa koneksi internet.');
      return x.j;
    });
  }
  // Peran akun (super_admin / pengurus) dari database; null bila akun belum diizinkan atau dinonaktifkan.
  function cekPeran(token) {
    return api('/rest/v1/rpc/saya_peran', { method: 'POST', body: '{}' }, token).then(function (r) { return r.ok ? r.json() : null; }).then(function (p) { return typeof p === 'string' ? p : null; });
  }
  function keluarToken(token) { return api('/auth/v1/logout', { method: 'POST' }, token).catch(function () { return null; }); }
  function ambilFaktor(token) {
    return api('/auth/v1/user', {}, token).then(periksa).then(function (r) { return r.json(); }).then(function (u) {
      return (u.factors || []).filter(function (f) { return f.factor_type === 'totp'; });
    });
  }
  function bersihkanFaktor(token, daftar) {                           // buang pendaftaran Authenticator yang tidak selesai
    return Promise.all(daftar.filter(function (f) { return f.status !== 'verified'; }).map(function (f) {
      return api('/auth/v1/factors/' + encodeURIComponent(f.id), { method: 'DELETE' }, token).catch(function () { return null; });
    }));
  }
  function buatFaktor(token) {
    return api('/auth/v1/factors', { method: 'POST', body: JSON.stringify({ factor_type: 'totp', friendly_name: 'Authenticator ' + Date.now(), issuer: 'SAPA WARGA RT 02 RW 08' }) }, token).then(jsonRespon).then(function (x) {
      if (!x.ok) throw new Error('Gagal menyiapkan Authenticator. Coba lagi.');
      return x.j;
    });
  }
  function verifikasi(token, faktorId, kode) {                        // hasilnya sesi baru dengan tingkat keamanan aal2
    var dasar = '/auth/v1/factors/' + encodeURIComponent(faktorId);
    return api(dasar + '/challenge', { method: 'POST', body: '{}' }, token).then(jsonRespon).then(function (c) {
      if (!c.ok) throw new Error('Gagal memulai verifikasi. Coba lagi.');
      return api(dasar + '/verify', { method: 'POST', body: JSON.stringify({ challenge_id: c.j.id, code: kode }) }, token).then(jsonRespon);
    }).then(function (v) {
      if (v.status === 429) throw new Error('Terlalu banyak percobaan. Tunggu sebentar.');
      if (!v.ok) throw new Error('Kode salah atau sudah kedaluwarsa. Coba kode berikutnya.');
      return v.j;
    });
  }

  /* ===== Tarik, gabung, kirim ===== */
  var status = { s: 'diam', waktu: null, pesan: '' }, jalan = null, ulang = false, perluMuatUlang = false, pemuatanAwal = true;
  function setStatus(s, pesan) { status.s = s; status.pesan = pesan || ''; if (s === 'ok') status.waktu = new Date(); tampilStatus(); }
  // Pembacaan dan penyimpanan lewat fungsi server yang memeriksa jabatan (lihat supabase/migrations/20261216100000_akses_per_jabatan.sql).
  function ambilCloud(token) { return api('/rest/v1/rpc/ambil_data', { method: 'POST', body: '{}' }, token).then(periksa).then(function (r) { return r.json(); }).then(function (a) { return a || null; }); }
  function ambilIzin(token) { return api('/rest/v1/rpc/izin_saya', { method: 'POST', body: '{}' }, token).then(periksa).then(function (r) { return r.json(); }); }
  function simpanIzin(iz) {
    if (!iz) return; tulis(K_IZIN, JSON.stringify(iz));
    var s = sesi(); if (s && iz.peran && s.peran !== iz.peran) { s.peran = iz.peran; tulis(K_SESI, JSON.stringify(s)); }
  }
  function segarkanIzin(token) {                                 // jabatan bisa diubah Super Admin kapan saja; muat ulang bila izin berubah
    return ambilIzin(token).then(function (iz) { var lama = json(baca(K_IZIN)); simpanIzin(iz); if (!lama || kanon(lama) !== kanon(iz)) perluMuatUlang = true; });
  }
  function catatDasar(versi, raw) { tulis(K_DASAR, JSON.stringify({ versi: versi, raw: raw })); }
  function terbitPublik() { return Promise.resolve(); }                 // ringkasan publik kini dibuat SERVER saat data disimpan
  function buatCloud(token, raw, n) {
    return api('/rest/v1/rpc/buat_data_awal', { method: 'POST', body: JSON.stringify({ p_data: json(raw) }) }, token).then(function (r) {
      if (r.status === 403) return r.json().then(function (j) {
        if (/Hanya Super Admin/.test(String((j && j.message) || ''))) throw new Error('Data cloud belum ada. Minta Super Admin atau Ketua RT masuk lebih dulu untuk membuatnya.');
        var e = new Error('Sesi tidak berlaku'); e.sesi = true; throw e;
      });
      periksa(r); return r.json();
    }).then(function (a) {
      if (a && a.konflik) { if ((n || 0) >= 3) throw new Error('Konflik berulang'); return siklus(token, (n || 0) + 1); }
      catatDasar(a.versi, raw);
    });
  }
  function kirim(token, raw, versi, n) {
    return api('/rest/v1/rpc/simpan_data', { method: 'POST', body: JSON.stringify({ p_versi: versi, p_data: json(raw) }) }, token)
      .then(periksa).then(function (r) { return r.json(); }).then(function (a) {
        if (a && (a.konflik || a.belum_ada)) { if (n >= 4) throw new Error('Konflik berulang, coba lagi nanti'); return siklus(token, n + 1); }   // seseorang menyimpan lebih dulu
        if (!a || !a.ok) throw new Error('Penyimpanan gagal');
        if (a.ditolak && a.ditolak.length) {                    // server menolak sebagian: tampilan kembali ke data yang sah
          var proy = JSON.stringify(a.data); tulis(KUNCI, proy); catatDasar(a.versi, proy); perluMuatUlang = true;
          tampilBar('Sebagian perubahan ditolak server karena di luar wewenang jabatan Anda: ' + a.ditolak.map(labelBagian).join(', ') + '.', 'Muat ulang', function () { location.reload(); });
          return;
        }
        catatDasar(a.versi, raw);
      });
  }
  function siklus(token, n) {
    return ambilCloud(token).then(function (jauh) {
      var lokalRaw = baca(KUNCI), dsr = json(baca(K_DASAR));
      if (!jauh) { return lokalRaw ? buatCloud(token, lokalRaw, 0) : undefined; }
      var jauhRaw = JSON.stringify(jauh.data), lokalObj = json(lokalRaw);
      var kotor = !!(lokalObj && dsr && kanon(lokalObj) !== kanon(json(dsr.raw)));
      if (!dsr) {                                          // perangkat belum pernah disinkronkan: cloud menang
        if (lokalRaw && adaIsi(lokalRaw) && kanon(lokalObj) !== kanon(jauh.data)) tulis(K_CADANGAN, lokalRaw);
        tulis(KUNCI, jauhRaw); catatDasar(jauh.versi, jauhRaw); perluMuatUlang = true; return;
      }
      if (dsr.versi !== jauh.versi) {                      // cloud berubah sejak sinkron terakhir
        if (!kotor) { tulis(KUNCI, jauhRaw); catatDasar(jauh.versi, jauhRaw); perluMuatUlang = true; return; }
        var gabungan = JSON.stringify(gabung3(json(dsr.raw), lokalObj, jauh.data));
        tulis(KUNCI, gabungan); perluMuatUlang = true;
        return kirim(token, gabungan, jauh.versi, n);
      }
      if (kotor) return kirim(token, lokalRaw, jauh.versi, n);
      return terbitPublik(token, lokalRaw || jauhRaw);
    });
  }
  function sinkron() {
    if (!terhubung()) return Promise.resolve();
    if (jalan) { ulang = true; return jalan; }
    setStatus('proses');
    jalan = tokenSah().then(function (t) { return segarkanIzin(t).then(function () { return siklus(t, 0); }); }).then(function () {
      setStatus('ok'); selesaiSinkron();
    }, function (e) {
      if (e && e.sesi) { setStatus('sesi', 'Sesi cloud berakhir. Masuk lagi untuk melanjutkan sinkronisasi.'); tampilBar('Sesi cloud berakhir. Data tetap aman di perangkat ini.', 'Masuk lagi', bukaMasuk); }
      else setStatus('gagal', (e && e.message) || 'Gagal menyinkronkan');
    }).then(function () { jalan = null; if (ulang) { ulang = false; return sinkron(); } });
    return jalan;
  }
  var timerKirim = null;
  function jadwalKirim() { clearTimeout(timerKirim); timerKirim = setTimeout(sinkron, 1500); }
  function selesaiSinkron() {
    if (!perluMuatUlang) return;
    perluMuatUlang = false;
    var sibuk = document.querySelector('dialog[open], #isi input:focus, #isi textarea:focus, #isi select:focus');
    var terakhir = +(SS.getItem('rt-muat-ulang') || 0);
    if (pemuatanAwal && !sibuk && Date.now() - terakhir > 8000) { SS.setItem('rt-muat-ulang', String(Date.now())); location.reload(); return; }
    tampilBar('Ada pembaruan data dari pengurus lain.', 'Muat ulang', function () { location.reload(); });
  }

  /* ===== Pengunjung biasa: ambil ringkasan publik ===== */
  function ambilPublik() {
    api('/rest/v1/rt_publik?id=eq.1&select=data,diubah').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (a) {
      if (!a[0]) return;
      var baru = JSON.stringify(a[0].data), lama = json(baca(K_PUBLIK));
      if (lama && JSON.stringify(lama.data) === baru) return;
      tulis(K_PUBLIK, JSON.stringify({ data: a[0].data, diubah: a[0].diubah }));
      var terakhir = +(SS.getItem('rt-muat-ulang') || 0);
      if (Date.now() - terakhir > 8000) { SS.setItem('rt-muat-ulang', String(Date.now())); location.reload(); }
    }).catch(function () { /* offline: tetap pakai salinan terakhir */ });
  }

  /* ===== Antarmuka: dialog masuk, bilah info, kartu status ===== */
  var dlg = null, bar = null;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var LABEL_PERAN = { super_admin: 'Super Admin', ketua: 'Ketua RT', sekretaris: 'Sekretaris', bendahara: 'Bendahara', pengurus: 'Pengurus' };
  function labelPeran(p) { return LABEL_PERAN[p] || 'Pengurus'; }
  function catatAktivitas(aksi, token) {                         // jejak sesi di server (masuk, buka panel, keluar); kegagalan tidak boleh mengganggu
    return api('/rest/v1/rpc/catat_aktivitas', { method: 'POST', body: JSON.stringify({ p_aksi: aksi }) }, token).then(function () { return null; }, function () { return null; });
  }
  function ambilProfil(j) {                                      // nama tampilan dari baris milik sendiri di rt_peran
    var id = j && j.user && j.user.id; if (!id) return Promise.resolve('');
    return api('/rest/v1/rt_peran?select=nama&user_id=eq.' + encodeURIComponent(id), {}, j.access_token).then(function (r) { return r.ok ? r.json() : []; }).then(function (a) { return (a && a[0] && a[0].nama) || ''; }).catch(function () { return ''; });
  }
  function bangunUI() {
    if (dlg) return;
    dlg = document.createElement('dialog'); dlg.className = 'sinkron-dialog'; dlg.setAttribute('aria-labelledby', 'sinkronJudul');
    dlg.innerHTML = '<form id="sinkronForm" novalidate></form>';
    document.body.appendChild(dlg);
    bar = document.createElement('div'); bar.className = 'sinkron-bar'; bar.setAttribute('role', 'status'); bar.hidden = true;
    bar.innerHTML = '<span></span><button type="button" class="btn btn-kecil"></button>';
    document.body.appendChild(bar);
  }
  // Satu dialog dipakai untuk semua langkah (masuk, kode Authenticator, pendaftaran, ganti kata sandi).
  function tampilForm(o) {
    bangunUI();
    var f = dlg.querySelector('#sinkronForm');
    f.innerHTML = '<h2 id="sinkronJudul">' + esc(o.judul) + '</h2>' + (o.petunjuk ? '<p>' + esc(o.petunjuk) + '</p>' : '') + (o.sisip || '') +
      (o.kolom || []).map(function (k) {
        return '<label for="' + k.id + '">' + esc(k.label) + '</label><input id="' + k.id + '" type="' + (k.type || 'text') + '"' + (k.auto ? ' autocomplete="' + k.auto + '"' : '') + (k.mode ? ' inputmode="' + k.mode + '"' : '') + (k.max ? ' maxlength="' + k.max + '"' : '') + ' autocapitalize="off" spellcheck="false">';
      }).join('') +
      '<p class="sinkron-galat" id="sinkronGalat" role="alert" hidden></p>' +
      '<div class="baris-aksi"><button type="button" class="btn btn-garis" id="sinkronBatal">' + esc(o.batal || 'Batal') + '</button>' + (o.tanpaKirim ? '' : '<button type="submit" class="btn" id="sinkronKirim">' + esc(o.tombol || 'Lanjut') + '</button>') + '</div>' +
      (o.aksiLain ? '<div class="baris-aksi sinkron-lain"><button type="button" class="btn btn-garis btn-kecil" id="sinkronLain">' + esc(o.aksiLain.teks) + '</button></div>' : '');
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var nilai = {}; (o.kolom || []).forEach(function (k) { nilai[k.id] = f.querySelector('#' + k.id).value; });
      var galat = f.querySelector('#sinkronGalat'), tombol = f.querySelector('#sinkronKirim'), teks = tombol.textContent;
      galat.hidden = true; tombol.disabled = true; tombol.textContent = 'Memeriksa…';
      Promise.resolve().then(function () { return o.kirim(nilai); }).catch(function (e) {
        galat.textContent = (e && e.message) || 'Gagal. Coba lagi.'; galat.hidden = false; tombol.disabled = false; tombol.textContent = teks;
      });
    };
    f.querySelector('#sinkronBatal').onclick = function () { dlg.close(); };
    var lain = f.querySelector('#sinkronLain'); if (lain) lain.onclick = function () { dlg.close(); o.aksiLain.fn(); };
    if (!dlg.open) dlg.showModal();
    var pertama = f.querySelector('input'); if (pertama) setTimeout(function () { pertama.focus(); }, 50);
    return f;
  }
  function bukaMasuk() {
    tampilForm({
      judul: 'Masuk pengurus',
      petunjuk: 'Masuk dengan email dan kata sandi akun pengurus. Langkah berikutnya: kode 6 angka dari Google Authenticator.',
      kolom: [
        { id: 'sinkronEmail', label: 'Email', type: 'email', auto: 'username', mode: 'email', max: 120 },
        { id: 'sinkronSandi', label: 'Kata sandi', type: 'password', auto: 'current-password', max: 128 }
      ],
      tombol: 'Lanjut',
      kirim: function (n) {
        var email = n.sinkronEmail.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Isi email dengan benar.');
        if (n.sinkronSandi.length < 6) throw new Error('Kata sandi minimal 6 karakter.');
        return masukSandi(email, n.sinkronSandi).then(function (j) {
          return cekPeran(j.access_token).then(function (peran) {
            if (!peran) { keluarToken(j.access_token); throw new Error('Akun ini belum diizinkan sebagai pengurus atau sudah dinonaktifkan. Hubungi super admin.'); }
            return ambilFaktor(j.access_token).then(function (fak) {
              var sah = fak.filter(function (x) { return x.status === 'verified'; })[0];
              if (sah) return langkahKode(j.access_token, sah.id, peran);
              return bersihkanFaktor(j.access_token, fak).then(function () { return langkahDaftar(j.access_token, peran); });
            });
          });
        });
      }
    });
  }
  function kolomKode() { return [{ id: 'sinkronKode', label: 'Kode 6 angka', type: 'text', auto: 'one-time-code', mode: 'numeric', max: 7 }]; }
  function bacaKode(n) { var kode = n.sinkronKode.replace(/\s/g, ''); if (!/^\d{6}$/.test(kode)) throw new Error('Kode terdiri dari 6 angka.'); return kode; }
  function langkahKode(token, faktorId, peran) {
    tampilForm({
      judul: 'Kode Google Authenticator',
      petunjuk: 'Buka aplikasi Google Authenticator di HP Anda, lalu ketik kode 6 angka untuk SAPA WARGA RT 02 RW 08. Kode berganti tiap 30 detik. Kehilangan HP? Minta super admin mengatur ulang Authenticator Anda.',
      kolom: kolomKode(), tombol: 'Masuk',
      kirim: function (n) { return verifikasi(token, faktorId, bacaKode(n)).then(function (j) { return hubungkan(j, peran); }); }
    });
  }
  // API Supabase mengirim qr_code sebagai teks SVG mentah (SDK-lah yang menambah awalan "data:").
  // Di sini dua-duanya ditangani, dan SVG di-encode penuh agar karakter "#" tidak memotong gambar.
  function srcQR(qr) {
    if (typeof qr !== 'string') return '';
    var svg = qr;
    if (/^data:/i.test(svg)) { svg = svg.slice(svg.indexOf(',') + 1); if (/%3C/i.test(svg)) { try { svg = decodeURIComponent(svg); } catch (x) { return ''; } } }
    var awal = svg.indexOf('<svg'); if (awal < 0) return '';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.slice(awal));
  }
  function kunciManual(k) { return String(k || '').replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim(); }
  function langkahDaftar(token, peran) {
    return buatFaktor(token).then(function (fak) {
      var qr = fak.totp && fak.totp.qr_code, rahasia = fak.totp && fak.totp.secret;
      var f = tampilForm({
        judul: 'Pasang Google Authenticator',
        petunjuk: 'Langkah satu kali. (1) Pasang aplikasi Google Authenticator di HP. (2) Pindai kode QR di bawah, atau ketik kunci manual. (3) Ketik kode 6 angka yang muncul.',
        sisip: '<div class="sinkron-qr"><img id="sinkronQR" alt="Kode QR untuk Google Authenticator" width="180" height="180"><p class="sinkron-galat" id="sinkronQRGagal" hidden>Kode QR tidak tampil. Pakai tombol di bawah atau ketik kunci manual.</p><a class="btn btn-garis btn-kecil" id="sinkronBuka" hidden>Buka di aplikasi Authenticator</a><p>Kunci manual (jenis: berbasis waktu): <code id="sinkronRahasia"></code></p></div>',
        kolom: kolomKode(), tombol: 'Aktifkan dan masuk',
        kirim: function (n) { return verifikasi(token, fak.id, bacaKode(n)).then(function (j) { return hubungkan(j, peran); }); }
      });
      var img = f.querySelector('#sinkronQR'), src = srcQR(qr), gagal = f.querySelector('#sinkronQRGagal');
      var tampilGagal = function () { if (img) img.hidden = true; if (gagal) gagal.hidden = false; };
      if (img) { img.onerror = tampilGagal; if (src) img.src = src; else tampilGagal(); }
      var uri = fak.totp && fak.totp.uri, buka = f.querySelector('#sinkronBuka');
      if (buka && typeof uri === 'string' && /^otpauth:\/\//i.test(uri)) { buka.href = uri; buka.hidden = false; }   // hanya skema otpauth
      var c = f.querySelector('#sinkronRahasia'); if (c) c.textContent = kunciManual(rahasia);
    });
  }
  function tampilBar(teks, aksi, fn) {
    bangunUI(); bar.querySelector('span').textContent = teks;
    var b = bar.querySelector('button'); b.textContent = aksi; b.onclick = function () { bar.hidden = true; fn(); }; bar.hidden = false;
  }
  function hubungkan(j, peran) {
    var sudahTerhubung = !!json(baca(K_DASAR));
    simpanSesi(j, { peran: peran });
    var awal0 = sudahTerhubung ? Promise.resolve() : ambilCloud(j.access_token).then(function (jauh) {
      var lokalRaw = baca(KUNCI);
      if (jauh) {
        var raw = JSON.stringify(jauh.data);
        if (lokalRaw && adaIsi(lokalRaw) && kanon(json(lokalRaw)) !== kanon(jauh.data)) tulis(K_CADANGAN, lokalRaw);   // simpan salinan data lama perangkat ini
        tulis(KUNCI, raw); catatDasar(jauh.versi, raw);
      } else if (lokalRaw) { return buatCloud(j.access_token, lokalRaw, 0); }                                         // data lama perangkat ini menjadi data awal cloud
    });
    var awal = awal0.then(function () { return ambilProfil(j); }).then(function (nama) { if (nama) simpanSesi(j, { peran: peran, nama: nama }); return catatAktivitas('masuk', j.access_token); }).then(function () { return ambilIzin(j.access_token).then(simpanIzin); });
    return awal.then(function () {
      try { SS.setItem('website-rt-buka', '1'); } catch (x) { /* abaikan */ }
      location.hash = '#/panel/ringkas'; location.reload();
    });
  }
  function putuskan() {
    if (!window.confirm('Keluar dari perangkat ini?\n\nData di perangkat ini akan dihapus. Data tetap aman di cloud dan bisa dipulihkan dengan masuk lagi.')) return;
    sinkron().then(function () {
      var s = sesi();
      var selesai = function () { [K_SESI, K_DASAR, K_TERKIRIM, K_CADANGAN, K_IZIN, KUNCI].forEach(hapus); try { SS.removeItem('website-rt-buka'); } catch (x) { /* abaikan */ } location.hash = '#/'; location.reload(); };
      if (s && s.access_token) catatAktivitas('keluar', s.access_token).then(function () { return api('/auth/v1/logout', { method: 'POST' }, s.access_token); }).then(selesai, selesai); else selesai();
    });
  }
  function teksStatus() {
    var w = status.waktu ? ' Terakhir sinkron: ' + status.waktu.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + '.' : '';
    if (status.s === 'proses') return 'Menyinkronkan…';
    if (status.s === 'ok') return 'Terhubung. Data tersimpan di cloud dan dibagi ke pengurus lain.' + w;
    if (status.s === 'sesi') return status.pesan;
    if (status.s === 'gagal') return 'Belum tersinkron: ' + status.pesan + ' Data tetap aman di perangkat ini dan akan dikirim saat koneksi pulih.';
    return 'Terhubung ke cloud.' + w;
  }
  function tampilStatus() { var e = document.getElementById('cloudStatus'); if (e) e.textContent = teksStatus(); }
  function dialogAkun() {
    var s = sesi() || {};
    tampilForm({
      judul: 'Akun yang sedang dipakai',
      petunjuk: (s.nama ? s.nama + ' · ' : '') + (s.email || '') + ' · ' + labelPeran(s.peran) + '. Ganti akun bila HP ini akan dipakai pengurus lain: data di HP dihapus dan sesi diakhiri.',
      tanpaKirim: true, batal: 'Tutup',
      aksiLain: { teks: 'Ganti akun (keluar dari perangkat ini)', fn: function () { putuskan(); } }
    });
  }
  function pasangLencana() {                                      // penanda "masuk sebagai" di header, tampil hanya saat panel terbuka
    var aksi = document.querySelector('.atas-aksi'), btn = document.getElementById('btnPanel');
    if (!aksi || !btn || document.getElementById('lencanaAkun')) return;
    var s = sesi() || {}, l = document.createElement('button');
    l.type = 'button'; l.id = 'lencanaAkun'; l.className = 'btn btn-garis btn-kecil lencana-akun';
    l.textContent = labelPeran(s.peran) + (s.nama ? ' · ' + String(s.nama).split(' ')[0] : '');
    l.setAttribute('aria-label', 'Akun yang sedang dipakai: ' + (s.nama || s.email || '') + ', ' + labelPeran(s.peran) + '. Buka pilihan akun.');
    l.addEventListener('click', dialogAkun); aksi.insertBefore(l, btn);
  }
  function suntikKartu() {
    if (!terhubung() || document.getElementById('kartuCloud')) return;
    var anchor = document.getElementById('kartuLogo'); if (!anchor) return;
    var s = sesi() || {}, admin = s.peran === 'super_admin';
    anchor.insertAdjacentHTML('beforebegin', '<section class="kartu" id="kartuCloud"><h2>Akun &amp; sinkronisasi cloud</h2>' +
      '<p class="petunjuk-logo">Masuk sebagai <b id="cloudAkun"></b> · ' + labelPeran(s.peran) + (s.nama ? ' · <span id="cloudNama"></span>' : '') + '</p>' +
      '<p class="petunjuk-logo" id="cloudStatus" aria-live="polite"></p><div class="baris-aksi">' +
      '<button class="btn" type="button" id="cloudSinkron">Sinkronkan sekarang</button>' +
      '<button class="btn btn-garis" type="button" id="cloudSandi">Ganti kata sandi</button>' +
      (admin ? '<button class="btn btn-garis" type="button" id="cloudKelola">Kelola pengurus</button>' : '') +
      (admin || s.peran === 'ketua' ? '<button class="btn btn-garis" type="button" id="cloudRiwayat">Riwayat aktivitas</button>' : '') +
      '<button class="btn btn-hapus btn-kecil" type="button" id="cloudPutus">Keluar dari perangkat ini</button></div></section>');
    document.getElementById('cloudAkun').textContent = s.email || '';
    document.getElementById('cloudSinkron').addEventListener('click', function () { sinkron(); });
    document.getElementById('cloudSandi').addEventListener('click', formSandi);
    if (s.nama) document.getElementById('cloudNama').textContent = s.nama;
    if (admin) document.getElementById('cloudKelola').addEventListener('click', bukaKelola);
    var riw = document.getElementById('cloudRiwayat'); if (riw) riw.addEventListener('click', bukaRiwayat);
    document.getElementById('cloudPutus').addEventListener('click', putuskan);
    tampilStatus();
  }
  function formSandi() {
    tampilForm({
      judul: 'Ganti kata sandi', petunjuk: 'Gunakan minimal 10 karakter dan jangan dipakai di tempat lain.',
      kolom: [
        { id: 'sinkronSandiBaru', label: 'Kata sandi baru', type: 'password', auto: 'new-password', max: 128 },
        { id: 'sinkronSandiUlang', label: 'Ulangi kata sandi baru', type: 'password', auto: 'new-password', max: 128 }
      ],
      tombol: 'Simpan',
      kirim: function (n) {
        if (n.sinkronSandiBaru.length < 10) throw new Error('Kata sandi minimal 10 karakter.');
        if (n.sinkronSandiBaru !== n.sinkronSandiUlang) throw new Error('Kedua kata sandi belum sama.');
        return tokenSah().then(function (t) { return api('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: n.sinkronSandiBaru }) }, t); }).then(jsonRespon).then(function (x) {
          if (!x.ok) {
            var m = String((x.j && (x.j.msg || x.j.message)) || '');
            if (/different/i.test(m)) throw new Error('Kata sandi baru harus berbeda dari yang lama.');
            if (/weak|short|characters/i.test(m)) throw new Error('Kata sandi terlalu lemah. Campur huruf, angka, dan simbol.');
            throw new Error('Gagal mengganti kata sandi. Coba lagi.');
          }
          dlg.close(); tampilBar('Kata sandi berhasil diganti.', 'Tutup', function () { /* selesai */ });
        });
      }
    });
  }

  /* ===== Riwayat aktivitas (hanya Super Admin dan Ketua RT; dibaca langsung dari database dengan aturan akses server) ===== */
  var BAGIAN = { kk: 'Data warga/KK', kas: 'Kas', iuran: 'Iuran', surat: 'Surat', nomorSurat: 'Nomor surat', info: 'Pengumuman/agenda', galeri: 'Galeri', mutasi: 'Mutasi', pengurus: 'Kontak pengurus', pengaturan: 'Pengaturan', arisan: 'Arisan', tuanRumah: 'Tuan rumah arisan', versi: 'Versi' };
  function ketAudit(a) {
    var d = a.detail || {}, aks = a.aksi, hasil = a.hasil === 'gagal' ? ' (GAGAL)' : '';
    if (aks === 'ubah') return 'Mengubah ' + Object.keys(d.bagian || {}).map(function (k) { var b = d.bagian[k] || {}; return (BAGIAN[k] || k) + (b.sebelum != null || b.sesudah != null ? ' (' + (b.sebelum == null ? '?' : b.sebelum) + ' → ' + (b.sesudah == null ? '?' : b.sesudah) + ')' : ''); }).join(', ');
    if (aks === 'tolak') return 'DITOLAK server: mencoba mengubah bagian di luar wewenang (' + (d.bagian || []).map(labelBagian).join(', ') + ')';
    if (aks === 'cadangan') return 'Mengunduh cadangan lengkap';
    if (aks === 'buat') return 'Data awal dibuat';
    if (aks === 'masuk') return 'Masuk dengan Authenticator';
    if (aks === 'buka_panel') return 'Membuka panel';
    if (aks === 'keluar') return 'Keluar dari perangkat';
    if (aks === 'buat_akun') return 'Membuat akun ' + a.objek + (d.jabatan ? ' (' + labelPeran(d.jabatan) + ')' : '') + hasil;
    if (aks === 'ubah_status_akun') return (d.aktif ? 'Mengaktifkan akun ' : 'Menonaktifkan akun ') + a.objek + hasil;
    if (aks === 'ubah_peran') return 'Mengubah jabatan ' + a.objek + (d.jabatan_baru ? ' menjadi ' + labelPeran(d.jabatan_baru) : '') + hasil;
    if (aks === 'reset_sandi') return 'Mereset kata sandi ' + a.objek + hasil;
    if (aks === 'reset_authenticator') return 'Mereset Authenticator ' + a.objek + hasil;
    if (aks === 'hapus_akun') return 'Menghapus akun ' + a.objek + hasil;
    return aks + ' ' + a.objek + hasil;
  }
  var dlgRiw = null;
  function bukaRiwayat() {
    if (!dlgRiw) { dlgRiw = document.createElement('dialog'); dlgRiw.className = 'sinkron-dialog sinkron-lebar'; dlgRiw.setAttribute('aria-labelledby', 'riwJudul'); document.body.appendChild(dlgRiw); }
    dlgRiw.innerHTML = '<h2 id="riwJudul">Riwayat aktivitas</h2><p id="riwPesan" class="petunjuk-logo" role="status">Memuat…</p><div id="riwDaftar"></div><div class="baris-aksi"><button type="button" class="btn" id="riwTutup">Tutup</button></div>';
    dlgRiw.querySelector('#riwTutup').addEventListener('click', function () { dlgRiw.close(); });
    var pesan = dlgRiw.querySelector('#riwPesan'), daftar = dlgRiw.querySelector('#riwDaftar');
    tokenSah().then(function (t) { return api('/rest/v1/rt_audit?select=waktu,email,peran,aksi,objek,detail,hasil&order=waktu.desc&limit=100', {}, t); }).then(periksa).then(function (r) { return r.json(); }).then(function (baris) {
      pesan.textContent = baris.length ? baris.length + ' catatan terbaru. Isi data warga tidak pernah disimpan di sini; hanya siapa, kapan, dan bagian mana yang berubah.' : 'Belum ada catatan.';
      baris.forEach(function (a) {
        var b = document.createElement('div'); b.className = 'adm-baris';
        var i = document.createElement('div'); i.className = 'adm-info';
        var k = document.createElement('b'); k.textContent = ketAudit(a); i.appendChild(k);
        var m = document.createElement('small'); m.textContent = new Date(a.waktu).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' + (a.email || '-') + ' · ' + labelPeran(a.peran); i.appendChild(m);
        b.appendChild(i); daftar.appendChild(b);
      });
    }).catch(function () { pesan.textContent = 'Riwayat tidak bisa dimuat. Anda mungkin tidak berhak, atau koneksi bermasalah.'; });
    dlgRiw.showModal();
  }

  /* ===== Kelola pengurus (khusus super admin; dijalankan di server lewat fungsi "kelola-pengurus") ===== */
  var dlgAdm = null;
  function panggilAdmin(aksi, muatan) {
    return tokenSah().then(function (t) {
      return fetch(CFG.url + CFG.fungsi, { method: 'POST', headers: { apikey: CFG.kunci, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ aksi: aksi }, muatan || {})) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || ('Gagal (' + r.status + ')')); return j; });
    });
  }
  function sandiAcak() {
    var huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', b = new Uint32Array(14), s = '';
    window.crypto.getRandomValues(b); for (var i = 0; i < b.length; i++) s += huruf.charAt(b[i] % huruf.length);
    return s;
  }
  function bukaKelola() {
    if (!dlgAdm) { dlgAdm = document.createElement('dialog'); dlgAdm.className = 'sinkron-dialog sinkron-lebar'; dlgAdm.setAttribute('aria-labelledby', 'admJudul'); document.body.appendChild(dlgAdm); }
    dlgAdm.innerHTML = '<h2 id="admJudul">Kelola pengurus</h2><p id="admPesan" class="petunjuk-logo" role="status">Memuat…</p><div id="admDaftar"></div>' +
      '<details class="adm-tambah"><summary class="btn btn-garis">Tambah pengurus</summary><form id="admForm" novalidate>' +
      '<label for="admNama">Nama</label><input id="admNama" maxlength="80" autocomplete="off">' +
      '<label for="admEmail">Email</label><input id="admEmail" type="email" maxlength="120" autocomplete="off" autocapitalize="off">' +
      '<label for="admSandi">Kata sandi sementara (minimal 10 karakter)</label><input id="admSandi" maxlength="128" autocomplete="off" autocapitalize="off" spellcheck="false">' +
      '<label for="admPeran">Jabatan</label><select id="admPeran"><option value="sekretaris">Sekretaris</option><option value="bendahara">Bendahara</option><option value="ketua">Ketua RT</option><option value="super_admin">Super Admin</option></select>' +
      '<p class="sinkron-galat" id="admGalat" role="alert" hidden></p>' +
      '<div class="baris-aksi"><button type="button" class="btn btn-garis" id="admAcak">Buat kata sandi acak</button><button type="submit" class="btn" id="admSimpan">Buat akun</button></div></form></details>' +
      '<div class="baris-aksi"><button type="button" class="btn" id="admTutup">Tutup</button></div>';
    var $ = function (id) { return dlgAdm.querySelector('#' + id); };
    var pesan = function (t) { $('admPesan').textContent = t; };
    function muat() {
      return panggilAdmin('daftar').then(function (j) { gambar(j.pengguna || []); pesan((j.pengguna || []).length + ' akun. Pengurus baru diminta memasang Google Authenticator saat masuk pertama kali.'); }, function (e) { pesan(e.message || 'Gagal memuat.'); });
    }
    function aksi(nama, muatan, sukses) {
      pesan('Memproses…');
      return panggilAdmin(nama, muatan).then(function () { return muat().then(function () { pesan(sukses); }); }, function (e) { pesan(e.message || 'Gagal.'); });
    }
    function tombol(teks, fn, gaya) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-kecil ' + (gaya || 'btn-garis'); b.textContent = teks; b.addEventListener('click', fn); return b; }
    function gambar(daftar) {
      var w = $('admDaftar'); w.textContent = '';
      daftar.forEach(function (p) {
        var baris = document.createElement('div'); baris.className = 'adm-baris';
        var info = document.createElement('div'); info.className = 'adm-info';
        var n = document.createElement('b'); n.textContent = p.nama || p.email; info.appendChild(n);
        var em = document.createElement('small'); em.textContent = p.email + (p.saya ? ' (Anda)' : ''); info.appendChild(em);
        var lencana = document.createElement('small'); lencana.textContent = labelPeran(p.peran) + ' · ' + (p.aktif ? 'aktif' : 'NONAKTIF') + ' · Authenticator ' + (p.totp ? 'terpasang' : 'belum dipasang'); info.appendChild(lencana);
        baris.appendChild(info);
        if (!p.saya) {
          var a = document.createElement('div'); a.className = 'baris-aksi';
          a.appendChild(tombol(p.aktif ? 'Nonaktifkan' : 'Aktifkan', function () { aksi('aktif', { id: p.id, aktif: !p.aktif }, p.aktif ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.'); }));
          var pilih = document.createElement('select'); pilih.className = 'adm-jabatan'; pilih.setAttribute('aria-label', 'Ubah jabatan ' + (p.nama || p.email));
          [['sekretaris', 'Sekretaris'], ['bendahara', 'Bendahara'], ['ketua', 'Ketua RT'], ['super_admin', 'Super Admin']].concat(p.peran === 'pengurus' ? [['pengurus', 'Pengurus (lama)']] : []).forEach(function (o) {
            var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; if (o[0] === p.peran) op.selected = true; pilih.appendChild(op);
          });
          pilih.addEventListener('change', function () {
            if (pilih.value !== p.peran && window.confirm('Ubah jabatan ' + (p.nama || p.email) + ' menjadi ' + labelPeran(pilih.value) + '?')) aksi('peran', { id: p.id, peran: pilih.value }, 'Jabatan diubah.'); else pilih.value = p.peran;
          });
          a.appendChild(pilih);
          a.appendChild(tombol('Reset kata sandi', function () {
            var baru = window.prompt('Kata sandi sementara baru untuk ' + (p.nama || p.email) + ' (minimal 10 karakter):', sandiAcak());
            if (baru) aksi('reset_sandi', { id: p.id, sandi: baru }, 'Kata sandi diganti. Sampaikan kata sandi sementara itu lewat jalur aman.');
          }));
          a.appendChild(tombol('Reset Authenticator', function () {
            if (window.confirm('Hapus Authenticator ' + (p.nama || p.email) + '? Orang ini harus memasang ulang saat masuk berikutnya.')) aksi('reset_totp', { id: p.id }, 'Authenticator direset.');
          }));
          a.appendChild(tombol('Hapus akun', function () {
            if (window.confirm('Hapus akun ' + (p.nama || p.email) + ' secara permanen?')) aksi('hapus', { id: p.id }, 'Akun dihapus.');
          }, 'btn-hapus'));
          baris.appendChild(a);
        }
        w.appendChild(baris);
      });
    }
    $('admTutup').addEventListener('click', function () { dlgAdm.close(); });
    $('admAcak').addEventListener('click', function () { $('admSandi').value = sandiAcak(); });
    $('admForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var galat = $('admGalat'), email = $('admEmail').value.trim().toLowerCase(), sandi = $('admSandi').value;
      galat.hidden = true;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { galat.textContent = 'Isi email dengan benar.'; galat.hidden = false; return; }
      if (sandi.length < 10) { galat.textContent = 'Kata sandi sementara minimal 10 karakter.'; galat.hidden = false; return; }
      $('admSimpan').disabled = true;
      panggilAdmin('buat', { nama: $('admNama').value.trim(), email: email, sandi: sandi, peran: $('admPeran').value }).then(function () {
        $('admForm').reset(); $('admSimpan').disabled = false; return muat().then(function () { pesan('Akun dibuat. Sampaikan email dan kata sandi sementara lewat jalur aman; pengurus akan diminta memasang Authenticator saat masuk pertama kali.'); });
      }, function (e) { $('admSimpan').disabled = false; galat.textContent = e.message || 'Gagal membuat akun.'; galat.hidden = false; });
    });
    muat();
    dlgAdm.showModal();
  }

  /* ===== Foto galeri kegiatan (Supabase Storage, bucket publik "galeri") ===== */
  function jalurFoto(p) { return String(p).split('/').map(encodeURIComponent).join('/'); }
  function galat(r) { return r.text().then(function (t) { var m = ''; try { m = JSON.parse(t).message || ''; } catch (x) { m = ''; } var e = new Error(m || 'Kesalahan server (' + r.status + ')'); if (r.status === 401 || r.status === 403) { e.sesi = true; e.message = 'Tidak diizinkan. Masuk lagi sebagai pengurus.'; } throw e; }); }
  window.RTCloud = {
    tersambung: terhubung,
    urlFoto: function (path) { return CFG.url + '/storage/v1/object/public/galeri/' + jalurFoto(path); },
    unggah: function (blob, path) {
      return tokenSah().then(function (t) { return fetch(CFG.url + '/storage/v1/object/galeri/' + jalurFoto(path), { method: 'POST', headers: { apikey: CFG.kunci, Authorization: 'Bearer ' + t, 'Content-Type': blob.type || 'image/jpeg', 'cache-control': 'max-age=31536000', 'x-upsert': 'false' }, body: blob }); }).then(function (r) { return r.ok ? r : galat(r); });
    },
    hapus: function (path) {
      return tokenSah().then(function (t) { return fetch(CFG.url + '/storage/v1/object/galeri/' + jalurFoto(path), { method: 'DELETE', headers: { apikey: CFG.kunci, Authorization: 'Bearer ' + t } }); }).then(function (r) { return r.ok || r.status === 404 ? r : galat(r); });
    }
  };

  /* ===== Mulai ===== */
  /* ===== Pintu panel: perangkat belum terhubung -> login penuh; sudah terhubung -> kode Authenticator (ganti PIN) ===== */
  function panelTerbuka() { try { return SS.getItem('website-rt-buka') === '1'; } catch (x) { return false; } }
  function tujuanPanel() { return /^#\/panel\/[a-z]/i.test(location.hash) ? location.hash : '#/panel/ringkas'; }
  function bukaKodePanel() {
    tampilForm({
      judul: 'Buka panel pengurus',
      petunjuk: 'Ketik kode 6 angka dari Google Authenticator untuk membuka panel di sesi ini.',
      kolom: kolomKode(), tombol: 'Buka panel',
      aksiLain: { teks: 'Bukan Anda? Ganti akun', fn: function () { putuskan(); } },
      kirim: function (n) {
        var kode = bacaKode(n);
        return tokenSah().then(function (t) {
          return ambilFaktor(t).then(function (fak) {
            var sah = fak.filter(function (x) { return x.status === 'verified'; })[0];
            if (!sah) throw new Error('Authenticator belum terpasang di akun ini. Pilih "Keluar dari perangkat ini" di Pengaturan lalu masuk lagi.');
            return verifikasi(t, sah.id, kode);
          });
        }).then(function (j) {
          simpanSesi(j);
          var tujuan = tujuanPanel(), lanjut = function () { try { SS.setItem('website-rt-buka', '1'); } catch (x) { /* abaikan */ } dlg.close(); location.hash = tujuan; location.reload(); };
          return catatAktivitas('buka_panel', j.access_token).then(function () { return ambilIzin(j.access_token).then(simpanIzin, function () { /* abaikan */ }); }).then(lanjut);
        }, function (e) {
          if (e && e.sesi) { dlg.close(); bukaMasuk(); return; }                   // sesi sudah berakhir: login penuh
          throw e;
        });
      }
    });
  }
  function pasangPintuPanel(aksi, periksaPenanda) {
    var perlu = function () { return !document.body.classList.contains('panel') && !(periksaPenanda && panelTerbuka()); };
    document.addEventListener('click', function (ev) {                          // tombol "Pengurus"
      var t = ev.target.closest && ev.target.closest('#btnPanel');
      if (t && perlu()) { ev.preventDefault(); ev.stopImmediatePropagation(); aksi(); }
    }, true);
    var m = document.getElementById('modal');
    if (m) new MutationObserver(function () {                                    // tautan langsung ke panel memunculkan papan PIN: ganti
      if (m.open && m.querySelector('.papan-pin') && perlu()) { try { m.close(); } catch (x) { /* abaikan */ } aksi(); }
    }).observe(m, { attributes: true, attributeFilter: ['open'], childList: true, subtree: true });
  }

  function tandaiLingkungan() {                                  // di Staging selalu tampil spanduk agar tidak tertukar dengan Production
    if (KONFIG.lingkungan !== 'staging' || document.getElementById('tandaStaging')) return;
    var d = document.createElement('div'); d.id = 'tandaStaging'; d.className = 'tanda-staging'; d.setAttribute('role', 'note');
    d.textContent = 'LINGKUNGAN UJI (STAGING). Data di sini hanya untuk percobaan, bukan data RT yang asli.';
    document.body.insertBefore(d, document.body.firstChild); document.title = '[STAGING] ' + document.title;
  }
  function mulai() {
    tandaiLingkungan();
    if (DEMO) return;
    var isi = document.getElementById('isi');
    if (terhubung()) {
      setTimeout(function () { sinkron(); setTimeout(function () { pemuatanAwal = false; }, 6000); }, 500);
      setInterval(function () { if (!document.hidden) sinkron(); }, 45000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) sinkron(); });
      window.addEventListener('online', function () { sinkron(); });
      if (isi) { new MutationObserver(suntikKartu).observe(isi, { childList: true, subtree: true }); suntikKartu(); }
      pasangLencana();
      pasangPintuPanel(bukaKodePanel, true);                                   // sesi baru: minta kode Authenticator, bukan PIN
    } else {
      ambilPublik();
      pasangPintuPanel(bukaMasuk, false);                                      // belum terhubung: login email + Authenticator
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
