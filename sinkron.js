/* Sinkronisasi cloud RT 02 RW 08 Palebon (Supabase). Berkas terpisah: app.js tidak diubah.
   Cara kerja:
   - Pengunjung biasa: halaman publik memakai "ringkasan publik" (pengumuman, agenda, kontak pengurus, jumlah warga).
     Tidak ada data pribadi warga di perangkat pengunjung dan panel pengurus tidak bisa dibuka.
   - Pengurus: masuk dengan kode pengurus (Supabase Auth). Perangkat lalu "terhubung": data lengkap disalin ke
     perangkat, setiap perubahan dikirim ke cloud, dan perubahan pengurus lain digabung (penggabungan 3 arah).
   - Keamanan data ada di database (Row Level Security), bukan di berkas ini. Kunci di bawah adalah kunci PUBLIK. */
(function () {
  'use strict';

  var CFG = {
    url: 'https://qkshlnqohcimrlohwsnl.supabase.co',
    kunci: 'sb_publishable_JZW1Apjubc90_0iz9cVR2A_4HglDABN',   // kunci publik (aman ditaruh di website)
    email: 'pengurus@rt02rw08palebon.id'                         // akun bersama pengurus (dibuat di dasbor Supabase)
  };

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
  var K_SESI = 'rt-cloud-sesi', K_DASAR = 'rt-cloud-dasar', K_PUBLIK = 'rt-cloud-publik', K_TERKIRIM = 'rt-cloud-publik-terkirim', K_CADANGAN = 'rt-cloud-cadangan-lokal';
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
  if (!DEMO) {
    Storage.prototype.getItem = function (k) {
      if (this === LS && k === KUNCI && !terhubung()) return dataPublik();
      return asli.get.apply(this, arguments);
    };
    Storage.prototype.setItem = function (k, v) {
      if (this === LS && k === KUNCI) {
        if (!terhubung()) return;                      // pengunjung biasa tidak menyimpan data apa pun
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
  function simpanSesi(j) {
    tulis(K_SESI, JSON.stringify({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || (Math.floor(Date.now() / 1000) + (j.expires_in || 3600)), user_id: j.user && j.user.id }));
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
  function masuk(kode) {
    return api('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: CFG.email, password: kode }) }).then(function (r) {
      return r.json().then(function (j) {
        if (r.status === 429) throw new Error('Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.');
        if (r.status === 400 || r.status === 401) throw new Error('Kode pengurus salah.');
        if (!r.ok) throw new Error('Tidak dapat masuk saat ini. Periksa koneksi internet.');
        return j;
      });
    }).then(function (j) {
      return api('/rest/v1/rpc/saya_pengurus', { method: 'POST', body: '{}' }, j.access_token).then(function (r) { return r.json(); }).then(function (ok) {
        if (ok !== true) { api('/auth/v1/logout', { method: 'POST' }, j.access_token); throw new Error('Akun ini belum diizinkan sebagai pengurus.'); }
        return j;
      });
    });
  }

  /* ===== Tarik, gabung, kirim ===== */
  var status = { s: 'diam', waktu: null, pesan: '' }, jalan = null, ulang = false, perluMuatUlang = false, pemuatanAwal = true;
  function setStatus(s, pesan) { status.s = s; status.pesan = pesan || ''; if (s === 'ok') status.waktu = new Date(); tampilStatus(); }
  function ambilCloud(token) { return api('/rest/v1/rt_data?id=eq.1&select=data,versi', {}, token).then(periksa).then(function (r) { return r.json(); }).then(function (a) { return a[0] || null; }); }
  function catatDasar(versi, raw) { tulis(K_DASAR, JSON.stringify({ versi: versi, raw: raw })); }
  function terbitPublik(token, raw) {
    var d = json(raw); if (!d) return Promise.resolve();
    var snap = ringkasPublik(d), str = JSON.stringify(snap);
    if (str === baca(K_TERKIRIM)) return Promise.resolve();
    return api('/rest/v1/rt_publik', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ id: 1, data: snap, diubah: new Date().toISOString() }) }, token)
      .then(periksa).then(function () { tulis(K_TERKIRIM, str); });
  }
  function buatCloud(token, raw, n) {
    return api('/rest/v1/rt_data', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ id: 1, data: json(raw) }) }, token).then(function (r) {
      if (r.status === 409) { if ((n || 0) >= 3) throw new Error('Konflik berulang'); return siklus(token, (n || 0) + 1); }
      periksa(r); return r.json().then(function (a) { catatDasar(a[0].versi, raw); return terbitPublik(token, raw); });
    });
  }
  function kirim(token, raw, versi, n) {
    return api('/rest/v1/rt_data?id=eq.1&versi=eq.' + versi, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ data: json(raw) }) }, token)
      .then(periksa).then(function (r) { return r.json(); }).then(function (a) {
        if (!a.length) { if (n >= 4) throw new Error('Konflik berulang, coba lagi nanti'); return siklus(token, n + 1); }   // seseorang menyimpan lebih dulu
        catatDasar(a[0].versi, raw); return terbitPublik(token, raw);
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
    jalan = tokenSah().then(function (t) { return siklus(t, 0); }).then(function () {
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
  function bangunUI() {
    if (dlg) return;
    dlg = document.createElement('dialog'); dlg.className = 'sinkron-dialog'; dlg.setAttribute('aria-labelledby', 'sinkronJudul');
    dlg.innerHTML = '<form id="sinkronForm" novalidate><h2 id="sinkronJudul">Masuk pengurus</h2>' +
      '<p>Masukkan kode pengurus untuk membuka panel dan menyinkronkan data RT 02 RW 08.</p>' +
      '<label for="sinkronKode">Kode pengurus</label>' +
      '<input id="sinkronKode" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" maxlength="64">' +
      '<p class="sinkron-galat" id="sinkronGalat" role="alert" hidden></p>' +
      '<div class="baris-aksi"><button type="button" class="btn btn-garis" id="sinkronBatal">Batal</button><button type="submit" class="btn" id="sinkronKirim">Masuk</button></div></form>';
    document.body.appendChild(dlg);
    bar = document.createElement('div'); bar.className = 'sinkron-bar'; bar.setAttribute('role', 'status'); bar.hidden = true;
    bar.innerHTML = '<span></span><button type="button" class="btn btn-kecil"></button>';
    document.body.appendChild(bar);
    dlg.querySelector('#sinkronBatal').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('#sinkronForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var kode = dlg.querySelector('#sinkronKode').value, galat = dlg.querySelector('#sinkronGalat'), tombol = dlg.querySelector('#sinkronKirim');
      galat.hidden = true;
      if (kode.length < 6) { galat.textContent = 'Kode pengurus minimal 6 karakter.'; galat.hidden = false; return; }
      tombol.disabled = true; tombol.textContent = 'Memeriksa…';
      masuk(kode).then(function (j) { return hubungkan(j); }).catch(function (e) {
        galat.textContent = (e && e.message) || 'Gagal masuk.'; galat.hidden = false; tombol.disabled = false; tombol.textContent = 'Masuk';
      });
    });
  }
  function bukaMasuk() {
    bangunUI(); var i = dlg.querySelector('#sinkronKode'); i.value = ''; dlg.querySelector('#sinkronGalat').hidden = true;
    var t = dlg.querySelector('#sinkronKirim'); t.disabled = false; t.textContent = 'Masuk';
    if (!dlg.open) dlg.showModal(); setTimeout(function () { i.focus(); }, 50);
  }
  function tampilBar(teks, aksi, fn) {
    bangunUI(); bar.querySelector('span').textContent = teks;
    var b = bar.querySelector('button'); b.textContent = aksi; b.onclick = function () { bar.hidden = true; fn(); }; bar.hidden = false;
  }
  function hubungkan(j) {
    var sudahTerhubung = !!json(baca(K_DASAR));
    simpanSesi(j);
    var awal = sudahTerhubung ? Promise.resolve() : ambilCloud(j.access_token).then(function (jauh) {
      var lokalRaw = baca(KUNCI);
      if (jauh) {
        var raw = JSON.stringify(jauh.data);
        if (lokalRaw && adaIsi(lokalRaw) && kanon(json(lokalRaw)) !== kanon(jauh.data)) tulis(K_CADANGAN, lokalRaw);   // simpan salinan data lama perangkat ini
        tulis(KUNCI, raw); catatDasar(jauh.versi, raw);
      } else if (lokalRaw) { return buatCloud(j.access_token, lokalRaw, 0); }                                         // data lama perangkat ini menjadi data awal cloud
    });
    return awal.then(function () {
      try { SS.setItem('website-rt-buka', '1'); } catch (x) { /* abaikan */ }
      location.hash = '#/panel/ringkas'; location.reload();
    });
  }
  function putuskan() {
    if (!window.confirm('Putuskan perangkat ini dari cloud?\n\nData di perangkat ini akan dihapus. Data tetap aman di cloud dan bisa dipulihkan dengan masuk lagi.')) return;
    sinkron().then(function () {
      var s = sesi();
      var selesai = function () { [K_SESI, K_DASAR, K_TERKIRIM, K_CADANGAN, KUNCI].forEach(hapus); try { SS.removeItem('website-rt-buka'); } catch (x) { /* abaikan */ } location.hash = '#/'; location.reload(); };
      if (s && s.access_token) api('/auth/v1/logout', { method: 'POST' }, s.access_token).then(selesai, selesai); else selesai();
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
  function suntikKartu() {
    if (!terhubung() || document.getElementById('kartuCloud')) return;
    var anchor = document.getElementById('kartuLogo'); if (!anchor) return;
    anchor.insertAdjacentHTML('beforebegin', '<section class="kartu" id="kartuCloud"><h2>Sinkronisasi cloud</h2><p class="petunjuk-logo" id="cloudStatus" aria-live="polite"></p><div class="baris-aksi"><button class="btn" type="button" id="cloudSinkron">Sinkronkan sekarang</button><button class="btn btn-hapus btn-kecil" type="button" id="cloudPutus">Putuskan perangkat ini</button></div></section>');
    document.getElementById('cloudSinkron').addEventListener('click', function () { sinkron(); });
    document.getElementById('cloudPutus').addEventListener('click', putuskan);
    tampilStatus();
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
  function mulai() {
    if (DEMO) return;
    var isi = document.getElementById('isi');
    if (terhubung()) {
      setTimeout(function () { sinkron(); setTimeout(function () { pemuatanAwal = false; }, 6000); }, 500);
      setInterval(function () { if (!document.hidden) sinkron(); }, 45000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) sinkron(); });
      window.addEventListener('online', function () { sinkron(); });
      if (isi) { new MutationObserver(suntikKartu).observe(isi, { childList: true, subtree: true }); suntikKartu(); }
    } else {
      ambilPublik();
      document.addEventListener('click', function (ev) {                      // tombol "Pengurus": masuk dengan kode, bukan PIN
        var t = ev.target.closest && ev.target.closest('#btnPanel');
        if (t && !document.body.classList.contains('panel')) { ev.preventDefault(); ev.stopImmediatePropagation(); bukaMasuk(); }
      }, true);
      var m = document.getElementById('modal');
      if (m) new MutationObserver(function () {                                // tautan langsung ke panel memunculkan papan PIN: ganti dengan layar masuk
        if (m.open && m.querySelector('.papan-pin')) { try { m.close(); } catch (x) { /* abaikan */ } bukaMasuk(); }
      }).observe(m, { attributes: true, attributeFilter: ['open'], childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else mulai();
})();
