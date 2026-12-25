/* kredit-maliki: Template oleh Maliki Saputra (@malikisaputra) — https://malikisaputra.biz.id. Lisensi Nonkomersial Maliki Studio: wajib kredit, dilarang dijual (lihat LICENSE). */
/* Website RT/RW — aplikasi statis (tanpa server). Data di localStorage perangkat ini.
   Susunan: 1) utilitas  2) data & simpan  3) tema  4) router & kerangka  5) halaman publik
            6) halaman pengurus (ringkas, warga, iuran, kas, info, surat, pengaturan)  7) modal/toast  8) Excel/JSON  9) mulai */
(function () {
  'use strict';

  /* ========== 1. Utilitas ========== */
  var DEMO = /[?&]demo\b/.test(location.search);
  var KUNCI = DEMO ? 'website-rt-demo' : 'website-rt-data';
  var KUNCI_TAMPILAN = 'website-rt-tampilan';
  var VERSI = 1;
  var RM = matchMedia('(prefers-reduced-motion: reduce)');
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var fmtRp = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  function rp(n) { return fmtRp.format(n || 0).replace(/\s/g, ''); }
  // Nominal iuran belum ditetapkan disimpan sebagai 0. Tampilkan keterangan jelas, bukan Rp0 (perhitungan tidak diubah).
  function iuranAda() { return Number(D.pengaturan.iuran) > 0; }
  function rpPendek(n) { var a = Math.abs(n); return (n < 0 ? '-' : '') + (a >= 1e6 ? (a / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + 'jt' : a >= 1e3 ? Math.round(a / 1e3) + 'rb' : a); }
  function idBaru(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function hariIni() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function bulanKey(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function geserBulan(k, n) { var p = k.split('-'); return bulanKey(new Date(+p[0], +p[1] - 1 + n, 1)); }
  function namaBulan(k, pendek) { var p = k.split('-'); var b = BULAN[+p[1] - 1]; return (pendek ? b.slice(0, 3) : b) + ' ' + p[0]; }
  function tglPanjang(s) { if (!s) return '-'; var d = new Date(s + 'T00:00'); return d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
  function tglHari(s) { var d = new Date(s + 'T00:00'); return HARI[d.getDay()] + ', ' + tglPanjang(s); }
  var G = window.GAMBAR || {};
  /* <img> dengan fallback: bila gagal dimuat, gambar dihapus sehingga isi cadangan (ikon/inisial) tampil. */
  function gbr(src, alt, kelas) { return src ? '<img class="' + (kelas || '') + '" src="' + e(src) + '" alt="' + e(alt || '') + '" loading="lazy" onerror="this.remove()">' : ''; }
  (function () { var mg = document.querySelector('.merek-gambar'); if (!mg) return; if (G.logo) { mg.src = G.logo; mg.hidden = false; } else mg.remove(); })();
  function inisial(n) { return String(n || '?').replace(/^(hj?\.|bpk\.|ibu)\s*/i, '').split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
  function waNomor(n) { n = String(n || '').replace(/\D/g, ''); if (n[0] === '0') n = '62' + n.slice(1); return n; }
  function waLink(nomor, teks) { return 'https://wa.me/' + waNomor(nomor) + '?text=' + encodeURIComponent(teks); }
  function hormat(a) { return (a && a.jk === 'P' ? 'Ibu ' : 'Bapak ') + a.nama; }
  function umur(t) { if (!t) return ''; var d = new Date(t), k = new Date(); var u = k.getFullYear() - d.getFullYear(); if (k < new Date(k.getFullYear(), d.getMonth(), d.getDate())) u--; return u; }

  var IKON = {
    rumah: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    ringkas: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    warga: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    iuran: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M7 15h3"/>',
    kas: '<path d="M4 19V9M10 19V5M16 19v-7M21 19H3"/>',
    info: '<path d="M4 10v4a1 1 0 0 0 1 1h3l6 4V5L8 9H5a1 1 0 0 0-1 1z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
    surat: '<path d="M6 2.5h8l4 4V21.5H6z"/><path d="M14 2.5v4h4M9 12h6M9 16h6"/>',
    atur: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    tambah: '<path d="M12 5v14M5 12h14"/>', cari: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    wa: '<path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3 3z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/>',
    kiri: '<path d="m15 18-6-6 6-6"/>', kanan: '<path d="m9 18 6-6-6-6"/>', tutup: '<path d="M18 6 6 18M6 6l12 12"/>',
    cek: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', unduh: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>', unggah: '<path d="M12 21V9m-5 5 5-5 5 5M4 4h16"/>',
    kalender: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>', jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lokasi: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    cetak: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/>', bagikan: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
    keluar: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', kunci: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
    sunting: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', pin: '<path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/>', jiwa: '<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    dompet: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H19v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16.5" cy="13.5" r="1.3"/>'
  };
  function ik(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || '') + '</svg>'; }

  /* ========== 2. Data & penyimpanan ========== */
  var D;
  function muat() {
    var mentah = null;
    try { mentah = JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (x) { mentah = null; }
    if (DEMO || !mentah || !mentah.pengaturan) mentah = window.buatDataContoh();
    return migrasi(mentah);
  }
  // Migrasi: tambahkan bidang baru di sini supaya data lama pengguna tidak rusak.
  function migrasi(d) {
    d.versi = d.versi || 1;
    d.pengurus = d.pengurus || []; d.kk = d.kk || []; d.iuran = d.iuran || {}; d.kas = d.kas || []; d.info = d.info || []; d.surat = d.surat || [];
    d.nomorSurat = d.nomorSurat || { tahun: new Date().getFullYear(), urut: 0 };
    d.pengaturan = Object.assign({ rt: '01', rw: '01', kelurahan: '', kecamatan: '', kota: '', provinsi: '', alamat: '', iuran: 25000, iuranMeja: 0, iuranSampah: 0, iuranKontrak: 0, pembagian: {}, iuranMulai: bulanKey(), caraBayar: '', pin: '1234', logo: '' }, d.pengaturan);
    d.mutasi = d.mutasi || [];
    d.tuanRumah = d.tuanRumah || {};
    d.arisan = d.arisan || { mulai: '', lama: {} };
    d.galeri = d.galeri || [];
    d.kk.forEach(function (k) { k.anggota = k.anggota || []; k.status = k.status || 'tetap'; k.anggota.forEach(function (a) { if (!a.id) a.id = idBaru('ag'); }); });
    d.versi = VERSI;
    return d;
  }
  function simpan() {
    try { localStorage.setItem(KUNCI, JSON.stringify(D)); }
    catch (x) { toast('Gagal menyimpan: memori browser penuh', 'bahaya'); }
  }
  function cariKK(id) { return D.kk.filter(function (k) { return k.id === id; })[0]; }
  // Mutasi: KK/anggota yang pindah atau meninggal ditandai aktif:false (tidak dihapus). Hitungan warga hanya untuk yang aktif.
  function aktifK(k) { return k.aktif !== false; }
  function aktifA(a) { return a.aktif !== false; }
  function angAktif(k) { return k.anggota.filter(aktifA); }
  function kkAktif() { return D.kk.filter(aktifK); }
  function jiwaTotal() { return kkAktif().reduce(function (s, k) { return s + angAktif(k).length; }, 0); }
  function bulanKeluar(k) { return k.keluar && k.keluar.tgl ? String(k.keluar.tgl).slice(0, 7) : ''; }
  // Tarif iuran per KK (bukan permanen): penuh (bapak), hanya sampah (janda), kontrak, nominal manual, atau tidak ikut. Nominal diatur di Pengaturan.
  var TARIF = [['penuh', 'Penuh'], ['sampah', 'Hanya sampah'], ['kontrak', 'Kontrak'], ['manual', 'Nominal manual'], ['tidak', 'Tidak ikut iuran']];
  function tarifKK(k) { return k.tarif || (k.status === 'kontrak' ? 'kontrak' : 'penuh'); }
  function nominalKK(k) {
    var p = D.pengaturan, t = tarifKK(k);
    return t === 'penuh' ? (Number(p.iuran) || 0) : t === 'sampah' ? (Number(p.iuranSampah) || 0) : t === 'kontrak' ? (Number(p.iuranKontrak) || Number(p.iuran) || 0) : t === 'manual' ? (Number(k.tarifNominal) || 0) : 0;
  }
  // Jabatan tanpa akses keuangan hanya melihat nama tarif, tanpa angka bawaan yang menyesatkan.
  function labelTarif(k) { var t = tarifKK(k), n = nominalKK(k), nm = {}; TARIF.forEach(function (x) { nm[x[0]] = x[1]; }); if (!izinBaca('kas')) return nm[t]; return nm[t] + (t === 'tidak' ? '' : n ? ' ' + rp(n) : ' (nominal belum diatur)'); }
  function jmlNominal(daftar) { return daftar.reduce(function (s, k) { return s + nominalKK(k); }, 0); }
  function subIuran() { var p = D.pengaturan, a = []; if (+p.iuran > 0) a.push('Penuh ' + rp(p.iuran)); if (+p.iuranSampah > 0) a.push('Hanya sampah ' + rp(p.iuranSampah)); if (+p.iuranKontrak > 0) a.push('Kontrak ' + rp(p.iuranKontrak)); return a.length ? a.join(' · ') : 'Nominal iuran belum ditetapkan'; }
  // Pembagian satu pembayaran ke pos: iuran penuh dibagi sesuai Pengaturan; tarif lain seluruhnya masuk pos sampah.
  function bagianIuran(k, nominal) {
    var p = D.pengaturan, bg = p.pembagian || {};
    if (tarifKK(k) !== 'penuh') return { sampah: nominal };
    var o = { meja: Math.min(nominal, Number(p.iuranMeja) || 0), sosial: Number(bg.sosial) || 0, sampah: Number(bg.sampah) || 0, pemeliharaan: Number(bg.pemeliharaan) || 0, wajib: Number(bg.wajib) || 0 };
    var jml = o.meja + o.sosial + o.sampah + o.pemeliharaan + o.wajib;
    if (jml > nominal) return { meja: Math.min(nominal, o.meja) };          // pembagian tidak sesuai nominal: jangan melebihi pembayaran
    if (jml < nominal) o.belum = nominal - jml;                              // sisa yang belum dibagi (pembagian belum diatur)
    return o;
  }
  function terkumpulBulan(b) { return D.kas.reduce(function (s, x) { return (x.ref && x.ref.indexOf('iuran:' + b + ':') === 0) ? s + x.jumlah : s; }, 0); }
  function ditagih(k, b) { var kb = bulanKeluar(k); return tarifKK(k) !== 'tidak' && !(kb && b > kb); }   // KK yang pindah berhenti ditagih setelah bulan keluarnya; KK tidak ikut iuran tidak ditagih
  function kkBulan(b) { return D.kk.filter(function (k) { return ditagih(k, b); }); }
  function sudahBayar(b, id) { return !!(D.iuran[b] && D.iuran[b][id]); }
  function bulanTagihan() { var a = [], b = D.pengaturan.iuranMulai || bulanKey(), kini = bulanKey(); var aman = 0; while (b <= kini && aman++ < 120) { a.push(b); b = geserBulan(b, 1); } return a; }
  function tunggakan(kk) {
    var awal = kk.dibuat ? kk.dibuat.slice(0, 7) : '';
    return bulanTagihan().filter(function (b) { return b >= awal && ditagih(kk, b) && !sudahBayar(b, kk.id); });
  }
  function setLunas(b, id, lunas) {
    D.iuran[b] = D.iuran[b] || {};
    var ref = 'iuran:' + b + ':' + id, k = cariKK(id);
    D.kas = D.kas.filter(function (x) { return x.ref !== ref; });
    if (lunas) {
      D.iuran[b][id] = hariIni();
      var nominal = nominalKK(k), bagian = bagianIuran(k, nominal);   // nominal sesuai tarif KK; sebagian = uang meja (diserahkan ke tuan rumah bulan berikutnya)
      D.kas.push({ id: idBaru('ks'), tgl: hariIni(), jenis: 'masuk', kategori: 'Iuran', ket: 'Iuran ' + b + ' — ' + k.kepala, jumlah: nominal, meja: bagian.meja || 0, bagian: bagian, ref: ref });
    } else delete D.iuran[b][id];
    simpan();
  }
  function saldo(sampai) { return D.kas.reduce(function (s, x) { return (!sampai || x.tgl <= sampai) ? s + (x.jenis === 'masuk' ? 1 : -1) * x.jumlah : s; }, 0); }
  // Kas bapak: saldo awal bukan pemasukan. Dari iuran, bagian "meja" dicatat terpisah dan diserahkan ke tuan rumah bulan berikutnya
  // (kategori pengeluaran "Uang meja"). Sisanya adalah kas gabungan (sampah, sosial, pembangunan).
  function kasAwal(x) { return x.kategori === 'Saldo awal'; }
  function mejaMasuk(x) { return x.jenis === 'masuk' ? (Number(x.meja) || 0) : 0; }
  function mejaKeluar(x) { return x.jenis === 'keluar' && x.kategori === 'Uang meja' ? x.jumlah : 0; }
  function mejaBelum(sampai) { return D.kas.reduce(function (s, x) { return (!sampai || x.tgl <= sampai) ? s + mejaMasuk(x) - mejaKeluar(x) : s; }, 0); }
  function mejaJatuhTempo() {                                  // terkumpul sebelum bulan ini (termasuk bagian saldo awal) dikurangi yang sudah diserahkan
    var awal = bulanKey() + '-01', t = 0, h = 0;
    D.kas.forEach(function (x) { if (x.tgl < awal || kasAwal(x)) t += mejaMasuk(x); h += mejaKeluar(x); });
    return Math.max(0, t - h);
  }
  function mejaBulanIni() { var b = bulanKey(); return D.kas.reduce(function (s, x) { return (x.tgl.slice(0, 7) === b && !kasAwal(x)) ? s + mejaMasuk(x) : s; }, 0); }
  function hariSebelum(tgl) { var d = new Date(tgl + 'T00:00:00'); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function kasBulan(b) { var m = 0, k = 0; D.kas.forEach(function (x) { if (x.tgl.slice(0, 7) === b && !kasAwal(x)) { if (x.jenis === 'masuk') m += x.jumlah; else k += x.jumlah; } }); return { masuk: m, keluar: k }; }
  function namaRT() { var p = D.pengaturan; return 'RT ' + p.rt + ' / RW ' + p.rw; }

  /* ========== 3. Tema (kontrak customizer Maliki Studio) ========== */
  var FONT = ['Plus Jakarta Sans', 'Inter', 'Poppins', 'DM Sans', 'Space Grotesk', 'Nunito'];
  var tampilan = {};
  try { tampilan = JSON.parse(localStorage.getItem(KUNCI_TAMPILAN) || '{}') || {}; } catch (x) { tampilan = {}; }
  function modeAktif(m) { if (m === 'auto' || !m) return matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'; return m; }
  function muatFont(f) {
    var nama = String(f || '').split(',')[0].replace(/["']/g, '').trim();
    if (FONT.indexOf(nama) < 0) return;
    var href = 'https://fonts.googleapis.com/css2?family=' + nama.replace(/ /g, '+') + ':wght@400;500;600;700;800&display=swap';
    var l = $('#fontTema'); if (l && l.getAttribute('href') !== href) l.setAttribute('href', href);
  }
  function terapkan(t) {
    t = t || {}; var r = document.documentElement.style;
    if (t.utama) r.setProperty('--tema-utama', t.utama);
    if (t.aksen) r.setProperty('--tema-aksen', t.aksen);
    if (t.radius != null && t.radius !== '') r.setProperty('--tema-radius', /px$/.test(String(t.radius)) ? t.radius : t.radius + 'px');
    if (t.font) { var nm = String(t.font).split(',')[0].replace(/["']/g, '').trim(); r.setProperty('--tema-font', '"' + nm + '", system-ui, sans-serif'); muatFont(nm); }
    if (t.mode) document.documentElement.setAttribute('data-mode', modeAktif(t.mode));
    if (t.nama) { window.TEMA.nama = t.nama; $$('[data-tema-nama]').forEach(function (el) { el.textContent = t.nama; }); }
    if (t.bagian) {
      var peta = { latar: ['--latar', '--tema-latar'], panel: ['--permukaan', '--tema-panel'], nav: ['--nav', '--tema-nav'], teks: ['--teks', '--tema-teks'] };
      Object.keys(peta).forEach(function (k) { var v = t.bagian[k]; if (v) { r.setProperty(peta[k][0], v); r.setProperty(peta[k][1], v); } else if (v === null) { r.removeProperty(peta[k][0]); r.removeProperty(peta[k][1]); } });
    }
    hitungTeksKontras();
    var meta = $('meta[name="theme-color"]'); if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--tema-utama').trim();
  }
  // Luminansi: pilih teks hitam/putih yang paling kontras di atas nav & tombol utama.
  function luminansi(c) { var x = hex(c); var v = [1, 3, 5].map(function (i) { var n = parseInt(x.substr(i, 2), 16) / 255; return n <= .03928 ? n / 12.92 : Math.pow((n + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
  function teksUntuk(c) { var L = luminansi(c); return (1.05 / (L + .05)) >= ((L + .05) / .05) ? '#ffffff' : '#111111'; }
  function hitungTeksKontras() {
    var r = document.documentElement.style, cs = getComputedStyle(document.documentElement);
    r.setProperty('--tema-utama-teks', teksUntuk(cs.getPropertyValue('--tema-utama').trim()));
    var nav = cs.getPropertyValue('--nav').trim();
    if (nav) r.setProperty('--tema-nav-teks', teksUntuk(nav));
  }
  // Tandai bagian untuk customizer (sorot & tap-untuk-pilih).
  function tandaiBagian(root) {
    root = root || document;
    $$('.kartu,.tabel-wadah,.anggota-baris,.langkah,.sapa-kartu', root).forEach(function (el) { el.setAttribute('data-bagian', 'panel'); });
    $$('.btn:not(.btn-garis):not(.btn-hapus):not(.btn-wa),.chip[aria-pressed="true"],.merek-logo,.pahlawan', root).forEach(function (el) { el.setAttribute('data-bagian', 'utama'); });
    $$('.lencana,.grafik,.tgl-blok,.batang,.cincin,.hitung-mundur', root).forEach(function (el) { el.setAttribute('data-bagian', 'aksen'); });
    $$('h1,h2,h3,p', root).forEach(function (el) { if (!el.closest('.pahlawan')) el.setAttribute('data-bagian', 'teks'); });
  }
  var NAMA_BAGIAN = { nav: 'Navigasi', latar: 'Latar', panel: 'Panel', utama: 'Warna utama', aksen: 'Aksen', teks: 'Teks' };
  var bagianSorot = null;
  function sorot(b) {
    bagianSorot = b || null;
    $$('[data-sorot]').forEach(function (el) { el.removeAttribute('data-sorot'); });
    $$('.label-sorot').forEach(function (el) { el.parentNode.removeChild(el); });
    if (!b) return;
    $$('[data-bagian="' + b + '"]').forEach(function (el, i) {
      el.setAttribute('data-sorot', '');
      if (i > 5) return;
      var k = el.getBoundingClientRect(); if (!k.width) return;
      var l = document.createElement('div'); l.className = 'label-sorot'; l.textContent = NAMA_BAGIAN[b] || b;
      l.style.left = (k.left + scrollX + 4) + 'px'; l.style.top = (k.top + scrollY + 4) + 'px'; document.body.appendChild(l);
    });
  }
  var modePilih = false, hoverEl = null;
  function bagianDari(el) { return el && el.closest ? el.closest('[data-bagian]') : null; }
  ['click', 'pointerdown', 'mousedown', 'submit', 'touchstart', 'keydown'].forEach(function (t) {
    document.addEventListener(t, function (ev) {
      if (!modePilih) return;
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
      if (t === 'click') { var x = bagianDari(ev.target); if (x && window.parent !== window) window.parent.postMessage({ tipe: 'bagian-dipilih', bagian: x.getAttribute('data-bagian') }, '*'); }
    }, { capture: true, passive: false });
  });
  document.addEventListener('mouseover', function (ev) {
    if (!modePilih) return; var x = bagianDari(ev.target);
    if (hoverEl && hoverEl !== x) hoverEl.removeAttribute('data-pilih-hover');
    hoverEl = x; if (x) x.setAttribute('data-pilih-hover', '');
  }, true);
  window.addEventListener('message', function (ev) {
    var d = ev.data; if (!d) return;
    if (d.tipe === 'tema') terapkan(d);
    if (d.tipe === 'sorot') sorot(d.bagian);
    if (d.tipe === 'mode-pilih') { modePilih = !!d.aktif; document.documentElement.classList.toggle('mode-pilih', modePilih); if (!modePilih && hoverEl) { hoverEl.removeAttribute('data-pilih-hover'); hoverEl = null; } }
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if ((tampilan.mode || TEMA.mode) === 'auto') terapkan({ mode: 'auto' }); });
  function namaUsaha() { return tampilan.nama || window.TEMA.nama; }

  /* ========== 4. Router & kerangka ========== */
  var MENU = [
    { id: 'ringkas', label: 'Ringkas', ikon: 'ringkas' },
    { id: 'warga', label: 'Warga', ikon: 'warga' },
    { id: 'iuran', label: 'Iuran', ikon: 'iuran' },
    { id: 'kas', label: 'Kas', ikon: 'kas' },
    { id: 'info', label: 'Info', ikon: 'info' },
    { id: 'surat', label: 'Surat', ikon: 'surat' },
    { id: 'pengaturan', label: 'Pengaturan', ikon: 'atur' }
  ];
  // Izin jabatan dari server (window.RT_IZIN diisi sinkron.js). Tanpa izin (mode demo/pengunjung): semua boleh. Penegakan sebenarnya di server.
  function izinBaca(k) { var z = window.RT_IZIN; return !z || !!z.menunggu || z.baca.atas.indexOf(k) >= 0; }
  function izinTulis(k) { var z = window.RT_IZIN; return !z || !!z.menunggu || z.tulis.atas.indexOf(k) >= 0; }
  function izinBacaPeng(k) { var z = window.RT_IZIN; return !z || !!z.menunggu || z.baca.pengaturan.indexOf(k) >= 0; }
  function izinTulisPeng(k) { var z = window.RT_IZIN; return !z || !!z.menunggu || z.tulis.pengaturan.indexOf(k) >= 0; }
  var MENU_KUNCI = { warga: 'kk', iuran: 'kas', kas: 'kas', info: 'info', surat: 'surat' };
  function menuBoleh(id) {
    if (id === 'pengaturan') return true;
    if (id === 'ringkas') return izinBaca('kk') || izinBaca('kas') || izinBaca('info') || izinBaca('surat');
    return izinBaca(MENU_KUNCI[id]);
  }
  function menuPertama() { for (var i = 0; i < MENU.length; i++) if (menuBoleh(MENU[i].id)) return MENU[i].id; return 'pengaturan'; }
  var terbuka = DEMO || sessionStorage.getItem('website-rt-buka') === '1';
  var HAL = {};
  var halSebelum = '';

  function rute() {
    var h = location.hash.replace(/^#\/?/, '');
    var bag = h.split('/');
    if (bag[0] !== 'panel') return { hal: 'publik' };
    var id = bag[1] || 'ringkas';
    if (!MENU.some(function (m) { return m.id === id; })) id = 'ringkas';
    if (!menuBoleh(id)) id = menuPertama();            // halaman di luar wewenang jabatan: alihkan ke halaman yang boleh
    return { hal: id, arg: bag[2] };
  }
  function pergi(h) { if (location.hash === h) render(); else location.hash = h; }

  function render() {
    var r = rute();
    if (r.hal !== 'publik' && !terbuka) { location.replace('#/'); bukaPin(r.hal); return; }
    var panel = r.hal !== 'publik';
    document.body.classList.toggle('panel', panel);
    $('#merekSub').textContent = panel ? 'Panel pengurus' : 'Layanan warga';
    var bp = $('#btnPanel');
    bp.innerHTML = panel ? ik('keluar') + '<span>Keluar</span>' : ik('kunci') + '<span>Pengurus</span>';
    bp.setAttribute('aria-label', panel ? 'Keluar dari panel pengurus' : 'Masuk panel pengurus');
    $('#btnAtur').hidden = !panel; $('#btnAtur').innerHTML = ik('atur');
    if (panel) gambarNav(r.hal);
    var isi = $('#isi');
    isi.innerHTML = '<div class="halaman">' + (panel ? HAL[r.hal](r.arg) : halPublik()) + '</div>';
    stagger(isi);
    tandaiBagian();
    if (bagianSorot) sorot(bagianSorot);
    if (HAL[r.hal + 'Pasca']) HAL[r.hal + 'Pasca'](r.arg);
    hitungNaik(isi);
    if (halSebelum && halSebelum !== r.hal) { window.scrollTo(0, 0); isi.focus({ preventScroll: true }); }
    halSebelum = r.hal;
    document.title = (panel ? MENU.filter(function (m) { return m.id === r.hal; })[0].label + ' · ' : '') + namaUsaha();
  }
  function gambarNav(aktif) {
    var html = MENU.filter(function (m) { return menuBoleh(m.id); }).map(function (m) {
      return '<a class="nav-item' + (m.id === 'pengaturan' ? ' nav-pisah pengaturan-nav' : '') + '" href="#/panel/' + m.id + '"' + (m.id === aktif ? ' aria-current="page"' : '') + '>' + ik(m.ikon) + '<span>' + m.label + '</span></a>';
    }).join('');
    $('#navSamping').innerHTML = html;
    $('#navBawah').innerHTML = html;
  }
  function stagger(root) { $$('.stagger', root).forEach(function (g) { Array.prototype.forEach.call(g.children, function (c, i) { c.style.setProperty('--i', Math.min(i, 14)); }); }); }
  function hitungNaik(root) {
    $$('[data-hitung]', root).forEach(function (el) {
      var target = Number(el.getAttribute('data-hitung')), uang = el.hasAttribute('data-rp');
      var tulis = function (v) { el.textContent = uang ? rp(Math.round(v)) : Math.round(v).toLocaleString('id-ID'); };
      if (RM.matches) { tulis(target); return; }
      var mulai = performance.now(), dur = 900;
      (function langkah(t) { var p = Math.min(1, (t - mulai) / dur); tulis(target * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(langkah); })(mulai);
    });
  }
  function kepalaHal(judul, sub, aksi) { return '<div class="kepala-hal"><div><h1>' + judul + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (aksi ? '<div class="baris-aksi">' + aksi + '</div>' : '') + '</div>'; }
  function kosong(teks, ikon) { return '<div class="kosong">' + ik(ikon || 'cari') + '<p>' + teks + '</p></div>'; }

  /* ========== 5. Halaman publik ========== */
  function infoDatang() { var h = hariIni(); return D.info.filter(function (i) { return i.jenis === 'agenda' && i.tgl >= h; }).sort(function (a, b) { return (a.tgl + (a.jam || '')).localeCompare(b.tgl + (b.jam || '')); }); }
  function pengumumanUrut() { return D.info.filter(function (i) { return i.jenis === 'pengumuman'; }).sort(function (a, b) { return (b.sematkan ? 1 : 0) - (a.sematkan ? 1 : 0) || b.tgl.localeCompare(a.tgl); }); }
  function kartuInfo(i, aksiPengurus) {
    var d = new Date(i.tgl + 'T00:00');
    return '<article class="kartu info-kartu' + (i.sematkan ? ' sematan' : '') + '">' +
      '<div class="tgl-blok" aria-hidden="true"><b>' + d.getDate() + '</b><small>' + BULAN[d.getMonth()].slice(0, 3) + '</small></div>' +
      '<div style="flex:1;min-width:0"><div class="baris-aksi" style="margin-bottom:4px">' + (i.sematkan ? '<span class="lencana">' + 'Disematkan</span>' : '') + '<span class="lencana ' + (i.jenis === 'agenda' ? 'aksen' : 'netral') + '">' + (i.jenis === 'agenda' ? 'Agenda' : 'Pengumuman') + '</span></div>' +
      '<h3>' + e(i.judul) + '</h3><p>' + e(i.isi) + '</p>' +
      '<div class="info-meta"><span>' + ik('kalender') + tglHari(i.tgl) + '</span>' + (i.jam ? '<span>' + ik('jam') + e(i.jam) + ' WIB</span>' : '') + (i.tempat ? '<span>' + ik('lokasi') + e(i.tempat) + '</span>' : '') + '</div>' +
      '<div class="baris-aksi" style="margin-top:12px"><button class="btn btn-garis btn-kecil" data-bagikan="' + i.id + '">' + ik('bagikan') + 'Bagikan ke WA</button>' +
      (aksiPengurus ? '<button class="btn btn-garis btn-kecil" data-ubah-info="' + i.id + '">' + ik('sunting') + 'Ubah</button><button class="btn btn-hapus btn-kecil" data-hapus-info="' + i.id + '">Hapus</button>' : '') + '</div></div></article>';
  }
  // Ilustrasi lingkungan (SVG orisinal, warna dari token lewat kelas .il-*)
  function ilustrasiKampung() {
    var rumah = function (x, w, h, kelas, atap) {
      var y = 200 - h;
      return '<g class="il-rumah ' + kelas + '"><rect class="dinding" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/>' +
        '<path class="atap ' + (atap || '') + '" d="M' + (x - 8) + ' ' + (y + 2) + ' L' + (x + w / 2) + ' ' + (y - w * 0.42) + ' L' + (x + w + 8) + ' ' + (y + 2) + 'Z"/>' +
        '<rect class="pintu" x="' + (x + w / 2 - 9) + '" y="' + (200 - 30) + '" width="18" height="30" rx="9"/>' +
        '<rect class="jendela" x="' + (x + 10) + '" y="' + (y + 14) + '" width="16" height="14" rx="3"/><rect class="jendela" x="' + (x + w - 26) + '" y="' + (y + 14) + '" width="16" height="14" rx="3"/></g>';
    };
    var pohon = function (x, s, d) { return '<g class="il-pohon" style="--d:' + d + 's;transform-origin:' + x + 'px 200px"><rect class="batang-p" x="' + (x - 3) + '" y="' + (200 - 26 * s) + '" width="6" height="' + 26 * s + '" rx="3"/><circle class="daun" cx="' + x + '" cy="' + (200 - 40 * s) + '" r="' + 20 * s + '"/><circle class="daun-2" cx="' + (x + 9 * s) + '" cy="' + (200 - 46 * s) + '" r="' + 11 * s + '"/></g>'; };
    var orang = function (x, kelas, lambai) {
      return '<g class="il-orang ' + kelas + '"><circle class="kepala" cx="' + x + '" cy="160" r="8"/><path class="badan" d="M' + (x - 11) + ' 200 v-20 a11 11 0 0 1 22 0 v20z"/>' +
        (lambai ? '<path class="lengan lambai" style="transform-origin:' + (x + 9) + 'px 178px" d="M' + (x + 9) + ' 178 l12 -16" />' : '<path class="lengan" d="M' + (x - 9) + ' 180 l-6 12"/>') + '</g>';
    };
    var bendera = ''; for (var i = 0; i < 9; i++) { var bx = 30 + i * 46; bendera += '<path class="umbul ' + (i % 2 ? 'putih' : 'merah') + '" style="--i:' + i + '" d="M' + bx + ' ' + (34 + Math.sin(i / 1.4) * 6) + ' l10 16 l10 -16z"/>'; }
    return '<svg class="ilustrasi" viewBox="0 0 440 224" role="img" aria-label="Ilustrasi rumah-rumah warga, pepohonan, dan dua tetangga saling menyapa">' +
      '<circle class="il-matahari" cx="372" cy="58" r="26"/>' +
      '<g class="il-awan"><path d="M70 82a14 14 0 0 1 26-6 11 11 0 0 1 18 9H62a8 8 0 0 1 8-3z"/></g><g class="il-awan dua"><path d="M250 64a12 12 0 0 1 22-5 9 9 0 0 1 15 8h-44a7 7 0 0 1 7-3z"/></g>' +
      '<path class="il-tali" d="M20 30 Q220 70 430 30"/>' + bendera +
      '<path class="il-bukit" d="M0 200 C80 150 160 160 230 176 S380 150 440 168 V224 H0z"/>' +
      pohon(28, 1.1, 0) + rumah(56, 92, 74, 'r1') + rumah(170, 76, 92, 'r2', 'tua') + pohon(268, .9, .6) + rumah(290, 98, 66, 'r3') + pohon(414, 1.2, 1.1) +
      orang(150, 'o1', true) + orang(264, 'o2', true) +
      '<rect class="il-jalan" x="0" y="200" width="440" height="24"/><path class="il-marka" d="M10 213h420"/></svg>';
  }
  function halPublik() {
    if (G.hero) window.__ilustrasi = ilustrasiKampung();
    var ag = infoDatang(), dekat = ag[0], peng = pengumumanUrut();
    var mundur = '';
    if (dekat) { var sel = Math.round((new Date(dekat.tgl + 'T00:00') - new Date(hariIni() + 'T00:00')) / 864e5); mundur = '<div class="hitung-mundur"><span class="titik"></span><b>' + (sel === 0 ? 'Hari ini' : sel === 1 ? 'Besok' : sel + ' hari lagi') + '</b>' + e(dekat.judul) + '</div>'; }
    var sek = D.pengurus.filter(function (p) { return /sekretaris/i.test(p.jabatan) && p.wa; })[0] || D.pengurus.filter(function (p) { return p.wa; })[0];
    var langkah = [
      { w: 'hijau', ik: 'info', j: 'Baca kabar terbaru', d: peng.length + ' pengumuman di papan warga', a: '#pengumuman', t: 'Buka papan' },
      { w: 'kuning', ik: 'kalender', j: 'Ikut kegiatan', d: ag.length ? ag.length + ' agenda menunggu kehadiran Anda' : 'Belum ada agenda baru', a: '#agenda', t: 'Lihat agenda' },
      { w: 'ungu', ik: 'surat', j: 'Urus surat pengantar', d: 'Kirim nama & keperluan ke Sekretaris', a: sek ? waLink(sek.wa, 'Assalamualaikum ' + sek.jabatan + ' ' + namaRT() + ', saya ingin minta surat pengantar untuk keperluan: ') : '#kontak', t: 'Minta via WA', luar: !!sek },
      { w: 'oranye', ik: 'iuran', j: 'Bayar iuran bulanan', d: 'Dibayar langsung ke bendahara RT atau saat pertemuan warga', a: '#kontak', t: 'Hubungi Bendahara' }
    ];
    return '<section class="pahlawan">' +
      '<div class="pahlawan-teks"><small>' + e(namaRT()) + ' · Kel. ' + e(D.pengaturan.kelurahan) + '</small>' +
      '<h1>Lingkungan yang guyub dimulai dari <em>satu sapaan.</em></h1>' +
      '<p>Melalui SAPA WARGA, akses pengumuman, jadwal kegiatan, dan kontak pengurus RT ' + e(D.pengaturan.rt) + ' RW ' + e(D.pengaturan.rw) + ' ' + e(D.pengaturan.kelurahan) + ' menjadi lebih mudah dan cepat.</p>' + mundur +
      '<div class="baris-aksi"><a class="btn" href="#pengumuman">' + ik('info') + 'Lihat pengumuman</a><a class="btn btn-garis" href="#kontak">' + ik('wa') + 'Kontak pengurus</a></div></div>' +
      '<div class="pahlawan-gambar">' + (G.hero ? '<img class="hero-foto" src="' + e(G.hero) + '" alt="Foto lingkungan ' + e(namaRT()) + '" onerror="this.outerHTML=window.__ilustrasi">' : ilustrasiKampung()) + '</div></section>' +
      '<section class="langkah-wadah" aria-labelledby="judulLangkah"><div class="judul-baris"><h2 id="judulLangkah">Yang bisa Anda lakukan</h2><span class="judul-sub">4 hal penting untuk warga</span></div>' +
      '<ol class="langkah-grid stagger">' + langkah.map(function (l, i) {
        return '<li class="langkah p-' + l.w + '"><span class="langkah-no">0' + (i + 1) + '</span><span class="langkah-ikon">' + ik(l.ik) + '</span><h3>' + l.j + '</h3><p>' + l.d + '</p>' +
          '<a class="langkah-cta" href="' + l.a + '"' + (l.luar ? ' target="_blank" rel="noopener"' : '') + '>' + l.t + ik('kanan') + '</a></li>';
      }).join('') + '</ol></section>' +
      '<div class="publik-grid">' +
      '<section aria-labelledby="pengumuman"><div class="judul-baris"><h2 id="pengumuman">Papan pengumuman</h2><span class="judul-sub">' + peng.length + ' kabar</span></div><div class="tumpuk stagger">' + (peng.length ? peng.map(function (i) { return kartuInfo(i); }).join('') : kosong('Belum ada pengumuman.', 'info')) + '</div></section>' +
      '<div class="tumpuk"><section aria-labelledby="agenda"><div class="judul-baris"><h2 id="agenda">Agenda terdekat</h2></div><div class="tumpuk stagger">' + (ag.length ? ag.slice(0, 4).map(function (i) { return kartuInfo(i); }).join('') : kosong('Belum ada agenda.', 'kalender')) + '</div></section>' +
      '<section class="kartu" aria-labelledby="kontak"><h2 id="kontak">Kontak pengurus</h2><ul class="daftar stagger">' + D.pengurus.map(function (p, i) {
        return '<li class="pengurus-kartu"><span class="avatar">' + e(inisial(p.nama)) + gbr(p.foto || (G.pengurus || [])[i], 'Foto ' + p.nama, 'avatar-foto') + '</span><div class="utama-baris"><b>' + e(p.nama) + '</b><small>' + e(p.jabatan) + '</small></div>' + (p.wa ? '<a class="btn btn-wa btn-kecil" target="_blank" rel="noopener" href="' + waLink(p.wa, 'Assalamualaikum ' + p.jabatan + ' ' + namaRT() + ', saya warga ingin bertanya…') + '" aria-label="Chat WhatsApp ' + e(p.nama) + '">' + ik('wa') + 'Chat</a>' : '') + '</li>';
      }).join('') + '</ul><p style="color:var(--redup);font-size:13px;margin:12px 0 0">Sekretariat: ' + e(D.pengaturan.alamat) + '</p></section>' +
      '<section class="kartu warga-kita"><h2>Warga kita</h2><div class="grid" style="grid-template-columns:1fr 1fr"><div class="stat p-hijau"><div class="label">Kepala keluarga</div><div class="nilai" data-hitung="' + kkAktif().length + '">0</div></div><div class="stat p-kuning"><div class="label">Jiwa</div><div class="nilai" data-hitung="' + jiwaTotal() + '">0</div></div></div></section>' +
      '</div></div>' + galeri();
  }
  // Galeri kegiatan: foto yang diunggah pengurus (disimpan di cloud, D.galeri) ditambah foto statis dari data.js.
  function urlFoto(path) { return window.RTCloud ? window.RTCloud.urlFoto(path) : ''; }
  function galeri() {
    var cloud = (D.galeri || []).slice().sort(function (a, c) { return String(c.tgl).localeCompare(String(a.tgl)); }).map(function (x) { return { src: urlFoto(x.path), ket: x.judul + (x.tgl ? ' · ' + tglPanjang(x.tgl) : '') + (x.ket ? ' — ' + x.ket : '') }; });
    var g = cloud.concat((G.galeri || []).filter(function (x) { return x && x.src; }));
    if (!g.length) return '';
    var item = function (x) { return '<figure class="galeri-item">' + gbr(x.src, x.ket) + '<figcaption>' + e(x.ket || '') + '</figcaption></figure>'; }, sisa = g.slice(12);
    return '<section class="galeri-wadah" aria-labelledby="galeri"><div class="judul-baris"><h2 id="galeri">Galeri kegiatan</h2><span class="judul-sub">' + g.length + ' foto</span></div><div class="galeri stagger">' + g.slice(0, 12).map(item).join('') + '</div>' +
      (sisa.length ? '<details class="galeri-lain"><summary class="btn btn-garis">Lihat ' + sisa.length + ' foto lainnya</summary><div class="galeri" style="margin-top:16px">' + sisa.map(item).join('') + '</div></details>' : '') + '</section>';
  }

  function grafikKas(n) {
    var W = 600, H = 230, kiri = 46, bawah = 28, atas = 14, data = [], b = geserBulan(bulanKey(), -(n - 1));
    for (var i = 0; i < n; i++) { var k = kasBulan(b); var akhir = new Date(+b.slice(0, 4), +b.slice(5), 0); data.push({ b: b, m: k.masuk, k: k.keluar, s: saldo(akhir.getFullYear() + '-' + String(akhir.getMonth() + 1).padStart(2, '0') + '-' + String(akhir.getDate()).padStart(2, '0')) }); b = geserBulan(b, 1); }
    var maks = Math.max.apply(null, data.map(function (d) { return Math.max(d.m, d.k, d.s); }).concat([1]));
    var lang = Math.pow(10, Math.floor(Math.log10(maks))); maks = Math.ceil(maks / lang) * lang;
    var lebar = (W - kiri) / n, bw = Math.min(22, lebar / 4), y = function (v) { return atas + (H - atas - bawah) * (1 - v / maks); };
    var s = '<div class="grafik"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik pemasukan, pengeluaran, dan saldo kas ' + n + ' bulan terakhir">';
    for (var g = 0; g <= 4; g++) { var v = maks * g / 4; s += '<line class="grid-garis" x1="' + kiri + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (kiri - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + rpPendek(v) + '</text>'; }
    var titik = [];
    data.forEach(function (d, i) {
      var cx = kiri + lebar * i + lebar / 2;
      s += '<rect class="bar" style="animation-delay:' + i * 70 + 'ms" x="' + (cx - bw - 2) + '" y="' + y(d.m) + '" width="' + bw + '" height="' + (H - bawah - y(d.m)) + '" rx="4" fill="var(--tema-utama)"><title>Masuk ' + namaBulan(d.b) + ': ' + rp(d.m) + '</title></rect>';
      s += '<rect class="bar" style="animation-delay:' + (i * 70 + 35) + 'ms" x="' + (cx + 2) + '" y="' + y(d.k) + '" width="' + bw + '" height="' + (H - bawah - y(d.k)) + '" rx="4" fill="var(--tema-aksen)"><title>Keluar ' + namaBulan(d.b) + ': ' + rp(d.k) + '</title></rect>';
      s += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + namaBulan(d.b, true).slice(0, 3) + '</text>';
      titik.push(cx + ',' + y(d.s));
    });
    s += '<polyline class="garis-saldo" points="' + titik.join(' ') + '" fill="none" stroke="var(--teks)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
    titik.forEach(function (t, i) { var p = t.split(','); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="var(--permukaan)" stroke="var(--teks)" stroke-width="2"><title>Saldo akhir ' + namaBulan(data[i].b) + ': ' + rp(data[i].s) + '</title></circle>'; });
    return s + '</svg><div class="legenda"><span style="--c:var(--tema-utama)">Pemasukan</span><span style="--c:var(--tema-aksen)">Pengeluaran</span><span style="--c:var(--teks)">Saldo akhir bulan</span></div></div>';
  }

  // --- Warga
  /* Mutasi warga: yang pindah atau meninggal TIDAK dihapus. Anggota/KK ditandai nonaktif (aktif:false) berikut tanggal dan
     keterangan (keluar), dan setiap kejadian dicatat di D.mutasi sebagai riwayat. Anggota nonaktif selalu di akhir daftar
     anggota agar anggota[0] tetap kepala keluarga yang aktif. Bantuan sosial disimpan di KK (bansos). */
  var JENIS_MUTASI = [['lahir', 'Lahir'], ['pindah_masuk', 'Pindah masuk'], ['meninggal', 'Meninggal dunia'], ['pindah_keluar', 'Pindah keluar'], ['lainnya', 'Lainnya']];
  var NAMA_MUTASI = {}; JENIS_MUTASI.forEach(function (j) { NAMA_MUTASI[j[0]] = j[1]; });
  var KELAS_MUTASI = { lahir: '', pindah_masuk: '', meninggal: 'netral', pindah_keluar: 'aksen', lainnya: 'netral' };
  function kelasMutasi(j) { return Object.prototype.hasOwnProperty.call(KELAS_MUTASI, j) ? KELAS_MUTASI[j] : 'netral'; }
  var PROGRAM = ['PKH', 'BPNT / Sembako', 'PIP', 'BLT', 'KIS / PBI-JKN', 'Bantuan lansia', 'Bantuan disabilitas', 'Lainnya'];
  var RENTAN = [['disabilitas', 'Disabilitas'], ['hamil', 'Ibu hamil'], ['yatim', 'Yatim'], ['piatu', 'Piatu'], ['yatimpiatu', 'Yatim piatu'], ['sakit', 'Sakit kronis']];
  // Yatim, piatu, dan yatim piatu saling lepas: yang bertanda yatim sekaligus piatu dihitung sebagai yatim piatu.
  function rentanBersih(r) { r = (r || []).slice(); if (r.indexOf('yatimpiatu') >= 0 || (r.indexOf('yatim') >= 0 && r.indexOf('piatu') >= 0)) { r = r.filter(function (x) { return x !== 'yatim' && x !== 'piatu' && x !== 'yatimpiatu'; }); r.push('yatimpiatu'); } return r; }
  var TAB_WARGA = [['aktif', 'Aktif'], ['arsip', 'Arsip'], ['mutasi', 'Mutasi'], ['bantuan', 'Bantuan'], ['arisan', 'Arisan'], ['rekap', 'Rekap']];
  var saringWarga = { q: '', status: 'semua' };
  var wargaTab = 'aktif', mutasiBulan = bulanKey(), mutasiSaring = 'semua', bantuanSaring = 'semua';

  function urutAlamat(a, b) { return String(a.alamat || '').localeCompare(String(b.alamat || ''), 'id', { numeric: true }); }
  function umurAngka(t) { if (!t) return null; var d = new Date(t); if (isNaN(d)) return null; var k = new Date(), u = k.getFullYear() - d.getFullYear(); if (k < new Date(k.getFullYear(), d.getMonth(), d.getDate())) u--; return u; }
  function lencanaRentan(a) {
    var u = umurAngka(a.tglLahir), s = [];
    if (u !== null && u < 5) s.push('Balita');
    if (u !== null && u >= 60) s.push('Lansia');
    rentanBersih(a.rentan).forEach(function (r) { RENTAN.forEach(function (x) { if (x[0] === r) s.push(x[1]); }); });
    return s;
  }
  function namaProgram(x) { return x.program === 'Lainnya' && x.nama ? x.nama : x.program; }
  function namaAnggota(k, id) { var a = k.anggota.filter(function (x) { return x.id === id; })[0]; return a ? a.nama : '-'; }
  function rapikanAnggota(k) {
    var aktif = k.anggota.filter(aktifA), arsip = k.anggota.filter(function (a) { return !aktifA(a); });
    var i = -1; aktif.forEach(function (a, n) { if (i < 0 && a.hubungan === 'Kepala Keluarga') i = n; });
    if (i > 0) aktif.unshift(aktif.splice(i, 1)[0]);
    k.anggota = aktif.concat(arsip);
    if (aktif.length) k.kepala = aktif[0].nama;
  }
  function catatMutasi(m) { m.id = idBaru('mt'); m.dibuat = hariIni(); D.mutasi.push(m); return m; }
  function dasarM(k, a, jenis, tgl, ket) {
    return { jenis: jenis, tgl: tgl, kkId: k.id, kepala: k.kepala, anggotaId: a ? a.id : '', nama: a ? a.nama : k.kepala, nik: a ? (a.nik || '') : '', jk: a ? (a.jk || '') : '', ket: ket || '' };
  }
  function keluarkan(k, a, jenis, tgl, tujuan, ket, kepalaBaruId) {
    var m = dasarM(k, a, jenis, tgl, ket), kepala = a.hubungan === 'Kepala Keluarga';
    m.tujuan = tujuan || '';
    a.aktif = false; a.keluar = { tgl: tgl, jenis: jenis, tujuan: tujuan || '', ket: ket || '' };
    if (kepala) {
      var sisa = angAktif(k), pengganti = sisa.filter(function (x) { return x.id === kepalaBaruId; })[0] || sisa[0];
      if (pengganti) { m.pengganti = { id: pengganti.id, hubungan: pengganti.hubungan }; pengganti.hubungan = 'Kepala Keluarga'; }
    }
    rapikanAnggota(k); catatMutasi(m);
    if (!angAktif(k).length) { k.aktif = false; k.keluar = { tgl: tgl, jenis: jenis, tujuan: tujuan || '', ket: ket || '' }; }
  }
  function keluarkanKK(k, jenis, tgl, tujuan, ket) {
    var grup = idBaru('gr');
    angAktif(k).slice().forEach(function (a) {
      var m = dasarM(k, a, jenis, tgl, ket); m.tujuan = tujuan; m.grup = grup;
      a.aktif = false; a.keluar = { tgl: tgl, jenis: jenis, tujuan: tujuan, ket: ket }; catatMutasi(m);
    });
    k.aktif = false; k.keluar = { tgl: tgl, jenis: jenis, tujuan: tujuan, ket: ket }; rapikanAnggota(k);
  }
  function tambahAnggotaBaru(k, jenis, tgl, d) {
    var a = { id: idBaru('ag'), nama: d.nama, nik: d.nik || '', hubungan: d.hubungan, jk: d.jk, tempatLahir: d.tempatLahir || '', tglLahir: d.tglLahir || '', agama: d.agama || 'Islam', kawin: d.kawin || 'Belum Kawin', pekerjaan: d.pekerjaan || '' };
    k.anggota.push(a); rapikanAnggota(k);
    var m = dasarM(k, a, jenis, tgl, d.ket); m.asal = d.asal || ''; catatMutasi(m);
  }
  function batalkanMutasi(m) {
    var k = cariKK(m.kkId), a = k && k.anggota.filter(function (x) { return x.id === m.anggotaId; })[0];
    if (k && a) {
      if (m.jenis === 'meninggal' || m.jenis === 'pindah_keluar') {
        a.aktif = true; delete a.keluar;
        if (k.aktif === false) { k.aktif = true; delete k.keluar; }
        if (m.pengganti) { var p = k.anggota.filter(function (x) { return x.id === m.pengganti.id; })[0]; if (p) p.hubungan = m.pengganti.hubungan; }
        rapikanAnggota(k);
      } else if (m.jenis === 'lahir' || (m.jenis === 'pindah_masuk' && m.tingkat !== 'kk')) {
        k.anggota = k.anggota.filter(function (x) { return x !== a; }); rapikanAnggota(k);
      }
    }
    D.mutasi = D.mutasi.filter(function (x) { return x.id !== m.id; });
  }
  function mutasiBulanan(b) { return D.mutasi.filter(function (m) { return String(m.tgl || '').slice(0, 7) === b; }).sort(function (x, y) { return String(x.tgl).localeCompare(String(y.tgl)) || String(x.dibuat || '').localeCompare(String(y.dibuat || '')); }); }
  function ringkasMutasi(list) { var r = { lahir: 0, pindah_masuk: 0, meninggal: 0, pindah_keluar: 0, lainnya: 0 }; list.forEach(function (m) { r[m.jenis] = (r[m.jenis] || 0) + 1; }); return r; }
  // Jumlah jiwa aktif pada akhir tanggal tertentu, dihitung mundur dari keadaan sekarang dengan membalik mutasi setelah tanggal itu.
  function pendudukPada(tglAkhir) {
    var l = 0, p = 0;
    kkAktif().forEach(function (k) { angAktif(k).forEach(function (a) { if (a.jk === 'P') p++; else l++; }); });
    D.mutasi.forEach(function (m) {
      if (String(m.tgl || '') <= tglAkhir) return;
      var d = (m.jenis === 'lahir' || m.jenis === 'pindah_masuk') ? -1 : (m.jenis === 'meninggal' || m.jenis === 'pindah_keluar') ? 1 : 0;
      if (m.jk === 'P') p += d; else l += d;
    });
    return { l: l, p: p, t: l + p };
  }
  function akhirBulan(b) { var p = b.split('-'); var d = new Date(+p[0], +p[1], 0); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function asalTujuan(m) { return m.jenis === 'pindah_masuk' ? (m.asal ? 'Dari ' + m.asal : '') : (m.tujuan ? 'Ke ' + m.tujuan : ''); }

  HAL.ringkas = function () {
    var adaWarga = izinBaca('kk'), adaUang = izinBaca('kas'), adaInfo = izinBaca('info');
    var b = bulanKey(), kkB = kkBulan(b), lunas = kkB.filter(function (k) { return sudahBayar(b, k.id); }).length, pers = kkB.length ? Math.round(lunas / kkB.length * 100) : 0;
    var tetap = kkAktif().filter(function (k) { return k.status === 'tetap'; }).length;
    var l = 0, p = 0; kkAktif().forEach(function (k) { angAktif(k).forEach(function (a) { if (a.jk === 'P') p++; else l++; }); });
    var km = kasBulan(b);
    var nunggak = kkAktif().map(function (k) { return { k: k, t: tunggakan(k) }; }).filter(function (x) { return x.t.length; }).sort(function (a, c) { return c.t.length - a.t.length; });
    var jam = new Date().getHours(), sapa = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
    var ag = infoDatang().slice(0, 3);
    var nama = window.RT_AKUN && window.RT_AKUN.nama ? String(window.RT_AKUN.nama).split(' ')[0] : 'Pengurus';
    var ket = [];
    if (adaUang) ket.push(nunggak.length ? nunggak.length + ' KK perlu diingatkan iurannya' : 'Semua iuran lancar');
    if (adaInfo && ag.length) ket.push('agenda berikutnya: ' + e(ag[0].judul));
    var aksiSapa = (izinTulis('kk') ? '<a class="btn" href="#/panel/warga/baru">' + ik('tambah') + 'Tambah KK</a>' : '') + (izinTulis('info') ? '<a class="btn btn-garis" href="#/panel/info/baru">' + ik('info') + 'Umumkan</a>' : '');
    var html = '<section class="sapa-kartu"><div><small>' + tglHari(hariIni()) + ' · ' + e(namaRT()) + '</small><h1>' + sapa + ', ' + e(nama) + '</h1><p>' + (ket.length ? ket.join(' · ') + '.' : 'Selamat bekerja.') + '</p></div>' + (aksiSapa ? '<div class="baris-aksi">' + aksiSapa + '</div>' : '') + '</section>';
    var kartu = '';
    if (adaWarga) kartu += '<div class="kartu stat p-hijau"><div class="label"><i>' + ik('warga') + '</i>Kepala keluarga</div><div class="nilai" data-hitung="' + kkAktif().length + '">0</div><div class="sub">' + tetap + ' tetap · ' + (D.kk.length - tetap) + ' kontrak</div></div>' +
      '<div class="kartu stat p-kuning"><div class="label"><i>' + ik('jiwa') + '</i>Jumlah jiwa</div><div class="nilai" data-hitung="' + (l + p) + '">0</div><div class="sub">' + l + ' laki-laki · ' + p + ' perempuan</div></div>';
    if (adaUang) kartu += '<div class="kartu stat p-oranye"><div class="label"><i class="aksen">' + ik('iuran') + '</i>Iuran ' + BULAN[new Date().getMonth()] + '</div><div class="nilai">' + pers + '%</div><div class="batang" role="progressbar" aria-label="Persentase KK lunas" aria-valuenow="' + pers + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pers + '%"></span></div><div class="sub" style="margin-top:6px">' + lunas + ' dari ' + D.kk.length + ' KK lunas</div></div>' +
      '<div class="kartu stat p-ungu"><div class="label"><i>' + ik('dompet') + '</i>Saldo kas</div><div class="nilai" data-rp data-hitung="' + saldo() + '">0</div><div class="sub"><span class="masuk">+' + rpPendek(km.masuk) + '</span> · <span class="keluar">−' + rpPendek(km.keluar) + '</span> bulan ini</div></div>';
    if (kartu) html += '<div class="grid grid-4 stagger" style="margin-bottom:16px">' + kartu + '</div>';
    var bagian = '';
    if (adaUang) bagian += '<section class="kartu"><h2>Kas 6 bulan terakhir <a class="btn btn-garis btn-kecil" href="#/panel/kas">Detail</a></h2>' + grafikKas(6) + '</section>' +
      '<section class="kartu"><h2>Perlu diingatkan <span class="lencana bahaya">' + nunggak.length + ' KK</span></h2>' + (nunggak.length ? '<ul class="daftar stagger">' + nunggak.slice(0, 5).map(function (x) {
        return '<li><span class="avatar aksen">' + e(inisial(x.k.kepala)) + '</span><div class="utama-baris"><b>' + e(x.k.kepala) + '</b><small>' + x.t.length + ' bulan' + (nominalKK(x.k) ? ' · ' + rp(x.t.length * nominalKK(x.k)) : '') + '</small></div><a class="btn btn-wa btn-kecil" target="_blank" rel="noopener" href="' + linkPengingat(x.k) + '" aria-label="Kirim pengingat WA ke ' + e(x.k.kepala) + '">' + ik('wa') + 'Ingatkan</a></li>';
      }).join('') + '</ul>' : kosong('Semua KK lunas. Mantap!', 'cek')) + '</section>';
    if (adaInfo) bagian += '<section class="kartu"><h2>Agenda terdekat <a class="btn btn-garis btn-kecil" href="#/panel/info">' + (izinTulis('info') ? 'Kelola' : 'Lihat') + '</a></h2>' + (ag.length ? '<ul class="daftar stagger">' + ag.map(function (i) { var d = new Date(i.tgl + 'T00:00'); return '<li><div class="tgl-blok" aria-hidden="true"><b>' + d.getDate() + '</b><small>' + BULAN[d.getMonth()].slice(0, 3) + '</small></div><div class="utama-baris"><b>' + e(i.judul) + '</b><small>' + HARI[d.getDay()] + (i.jam ? ', ' + e(i.jam) : '') + (i.tempat ? ' · ' + e(i.tempat) : '') + '</small></div></li>'; }).join('') + '</ul>' : kosong('Belum ada agenda.', 'kalender')) + '</section>';
    var aksi = (izinTulis('kas') ? '<a class="btn btn-garis" href="#/panel/iuran">' + ik('iuran') + 'Catat iuran</a><a class="btn btn-garis" href="#/panel/kas/baru">' + ik('kas') + 'Catat kas</a>' : '') +
      (izinTulis('surat') ? '<a class="btn btn-garis" href="#/panel/surat">' + ik('surat') + 'Buat surat</a>' : '') + (izinTulis('info') ? '<a class="btn btn-garis" href="#/panel/info/baru">' + ik('info') + 'Umumkan</a>' : '');
    if (aksi) bagian += '<section class="kartu"><h2>Aksi cepat</h2><div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">' + aksi + '</div></section>';
    if (bagian) html += '<div class="grid grid-2" style="align-items:start">' + bagian + '</div>';
    return html;
  };
  HAL.ringkasPasca = pasangBagikan;

  HAL.warga = function () {
    return kepalaHal('Data warga', kkAktif().length + ' KK · ' + jiwaTotal() + ' jiwa', '<button class="btn btn-garis" data-xls="warga">' + ik('unduh') + 'Excel</button><button class="btn btn-garis" data-mutasi-baru>' + ik('warga') + 'Catat mutasi</button><button class="btn" data-kk-baru>' + ik('tambah') + 'Tambah KK</button>') +
      '<div class="chip-grup" role="tablist" aria-label="Bagian data warga" style="margin-bottom:14px">' + TAB_WARGA.map(function (t) { return '<button class="chip" role="tab" data-wtab="' + t[0] + '" aria-pressed="' + (wargaTab === t[0]) + '" aria-selected="' + (wargaTab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="alat" id="alatWarga"><div class="cari">' + ik('cari') + '<label class="sr" for="cariWarga">Cari warga</label><input id="cariWarga" type="search" placeholder="Cari nama, NIK, No. KK, alamat…" value="' + e(saringWarga.q) + '"></div>' +
      '<div class="chip-grup" role="group" aria-label="Saring status">' + ['semua', 'tetap', 'kontrak'].map(function (s) { return '<button class="chip" data-status="' + s + '" aria-pressed="' + (saringWarga.status === s) + '">' + (s === 'semua' ? 'Semua' : s === 'tetap' ? 'Tetap' : 'Kontrak') + '</button>'; }).join('') + '</div></div>' +
      '<div id="daftarWarga"></div>';
  };
  function kartuKK(k, arsip) {
    var t = izinBaca('kas') ? tunggakan(k).length : 0, jml = arsip ? k.anggota.length : angAktif(k).length;
    var lencanaArsip = arsip ? '<span class="lencana ' + (k.keluar && k.keluar.jenis === 'meninggal' ? 'netral' : 'aksen') + '">' + (k.keluar && k.keluar.jenis === 'meninggal' ? 'Meninggal' : 'Pindah') + (k.keluar && k.keluar.tgl ? ' · ' + e(tglPanjang(k.keluar.tgl)) : '') + '</span>' : '<span class="lencana ' + (k.status === 'kontrak' ? 'aksen' : '') + '">' + (k.status === 'kontrak' ? 'Kontrak' : 'Tetap') + '</span>';
    var bantuan = (k.bansos || []).length ? '<span class="lencana netral">Bantuan ' + k.bansos.length + '</span>' : '';
    return '<button class="kartu kk-kartu" data-kk="' + k.id + '" aria-label="Detail KK ' + e(k.kepala) + '"><div class="atas-kk"><span class="avatar' + (k.status === 'kontrak' ? ' aksen' : '') + '">' + e(inisial(k.kepala)) + '</span><div class="utama-baris" style="min-width:0;flex:1"><b style="display:block">' + e(k.kepala) + '</b><small class="mono" style="color:var(--redup)">KK ' + e(k.noKK) + '</small></div></div>' +
      '<div class="meta">' + lencanaArsip + '<span class="lencana netral">' + jml + ' jiwa</span>' + bantuan + (t && !arsip ? '<span class="lencana bahaya">Nunggak ' + t + ' bln</span>' : '') + '</div><div class="meta">' + ik('lokasi').replace('<svg', '<svg width="14" height="14" style="fill:none;stroke:currentColor;stroke-width:2"') + e(k.alamat) + '</div></button>';
  }
  function gambarWarga() {
    var w = $('#daftarWarga'); $('#alatWarga').hidden = !(wargaTab === 'aktif' || wargaTab === 'arsip');
    if (wargaTab === 'mutasi') return gambarMutasi(w);
    if (wargaTab === 'bantuan') return gambarBantuan(w);
    if (wargaTab === 'arisan') return gambarArisan(w);
    if (wargaTab === 'rekap') return gambarRekapWarga(w);
    var arsip = wargaTab === 'arsip', q = saringWarga.q.toLowerCase();
    var hasil = D.kk.filter(function (k) {
      if (arsip ? aktifK(k) : !aktifK(k)) return false;
      if (saringWarga.status !== 'semua' && k.status !== saringWarga.status) return false;
      if (!q) return true;
      return [k.kepala, k.noKK, k.alamat].concat(k.anggota.map(function (a) { return a.nama + ' ' + a.nik; })).join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort(urutAlamat);
    var html = hasil.length ? '<div class="kk-grid stagger">' + hasil.map(function (k) { return kartuKK(k, arsip); }).join('') + '</div>' : kosong(q ? 'Tidak ada warga yang cocok dengan "' + e(saringWarga.q) + '".' : arsip ? 'Belum ada KK yang pindah atau tidak lagi tercatat.' : 'Belum ada data KK. Klik "Tambah KK" untuk mulai.', 'warga');
    if (arsip) {
      var keluar = [];
      kkAktif().forEach(function (k) { k.anggota.forEach(function (a) { if (!aktifA(a) && (!q || (a.nama + ' ' + (a.nik || '') + ' ' + k.kepala).toLowerCase().indexOf(q) >= 0)) keluar.push({ k: k, a: a }); }); });
      if (keluar.length) html += '<h2 style="font-size:var(--t-bagian);margin:28px 0 12px">Anggota yang tidak lagi tercatat</h2><div class="tabel-wadah"><table><thead><tr><th>Nama</th><th>KK</th><th>Keterangan</th><th>Tanggal</th></tr></thead><tbody>' + keluar.map(function (r) { var x = r.a.keluar || {}; return '<tr><td><b>' + e(r.a.nama) + '</b></td><td>' + e(r.k.kepala) + '</td><td><span class="lencana ' + kelasMutasi(x.jenis) + '">' + e(NAMA_MUTASI[x.jenis] || 'Nonaktif') + '</span>' + (x.tujuan ? ' <small>ke ' + e(x.tujuan) + '</small>' : '') + '</td><td>' + e(tglPanjang(x.tgl)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    w.innerHTML = html; stagger(w);
  }
  function gambarMutasi(w) {
    var b = mutasiBulan, semua = mutasiBulanan(b), r = ringkasMutasi(semua), daftar = semua.filter(function (m) { return mutasiSaring === 'semua' || m.jenis === mutasiSaring; });
    w.innerHTML = '<div class="kartu" style="margin-bottom:14px"><div class="bulan-nav"><button class="btn btn-garis btn-ikon" data-mgeser="-1" aria-label="Bulan sebelumnya">' + ik('kiri') + '</button><b aria-live="polite">' + namaBulan(b) + '</b><button class="btn btn-garis btn-ikon" data-mgeser="1" aria-label="Bulan berikutnya"' + (b >= bulanKey() ? ' disabled' : '') + '>' + ik('kanan') + '</button></div>' +
      '<p style="margin:10px 0 0;color:var(--redup)">Lahir <b style="color:var(--teks)">' + r.lahir + '</b> · Pindah masuk <b style="color:var(--teks)">' + r.pindah_masuk + '</b> · Meninggal <b style="color:var(--teks)">' + r.meninggal + '</b> · Pindah keluar <b style="color:var(--teks)">' + r.pindah_keluar + '</b> <span>(jumlah orang)</span></p>' +
      '<div class="baris-aksi" style="margin-top:12px"><button class="btn" data-cetak-mutasi>' + ik('cetak') + 'Laporan bulan ini</button><button class="btn btn-garis" data-xls="mutasi">' + ik('unduh') + 'Excel semua mutasi</button></div></div>' +
      '<div class="chip-grup" role="group" aria-label="Saring jenis mutasi" style="margin-bottom:14px">' + [['semua', 'Semua']].concat(JENIS_MUTASI).map(function (j) { return '<button class="chip" data-mjenis="' + j[0] + '" aria-pressed="' + (mutasiSaring === j[0]) + '">' + j[1] + '</button>'; }).join('') + '</div>' +
      (daftar.length ? '<div class="tabel-wadah"><table><thead><tr><th>Tanggal</th><th>Jenis</th><th>Nama</th><th>Asal / tujuan</th><th>Keterangan</th><th></th></tr></thead><tbody>' + daftar.map(function (m) {
        return '<tr><td>' + e(tglPanjang(m.tgl)) + '</td><td><span class="lencana ' + kelasMutasi(m.jenis) + '">' + e(NAMA_MUTASI[m.jenis] || m.jenis) + '</span></td><td><b>' + e(m.nama) + '</b><br><small style="color:var(--redup)">KK ' + e(m.kepala) + '</small></td><td>' + e(asalTujuan(m)) + '</td><td style="white-space:normal;min-width:140px">' + e(m.ket) + '</td><td><button class="btn btn-hapus btn-kecil" data-batal-mutasi="' + m.id + '">' + (m.tingkat === 'kk' ? 'Hapus catatan' : 'Batalkan') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' : kosong('Belum ada mutasi pada ' + namaBulan(b) + '.', 'warga'));
  }
  function gambarBantuan(w) {
    var baris = [];
    kkAktif().forEach(function (k) { (k.bansos || []).forEach(function (x) { baris.push({ k: k, x: x }); }); });
    var hitung = {}; baris.forEach(function (r) { var n = namaProgram(r.x); hitung[n] = (hitung[n] || 0) + 1; });
    var tampil = baris.filter(function (r) { return bantuanSaring === 'semua' || namaProgram(r.x) === bantuanSaring; }).sort(function (a, c) { return urutAlamat(a.k, c.k); });
    var daftarProgram = Object.keys(hitung).sort();
    w.innerHTML = '<div class="kartu" style="margin-bottom:14px"><p style="margin:0;color:var(--redup)"><b style="color:var(--teks)">' + baris.length + '</b> catatan bantuan di <b style="color:var(--teks)">' + (function () { var s = {}; baris.forEach(function (r) { s[r.k.id] = 1; }); return Object.keys(s).length; })() + '</b> KK. Hanya terlihat oleh pengurus. Tambahkan lewat detail KK (tombol Bantuan).</p>' +
      (daftarProgram.length ? '<div class="baris-aksi" style="margin-top:10px">' + daftarProgram.map(function (n) { return '<span class="lencana netral">' + e(n) + ' · ' + hitung[n] + '</span>'; }).join('') + '</div>' : '') +
      '<div class="baris-aksi" style="margin-top:12px"><button class="btn btn-garis" data-xls="bantuan">' + ik('unduh') + 'Excel bantuan</button></div></div>' +
      '<div class="alat"><label class="sr" for="bProgramSaring">Saring program</label><select id="bProgramSaring"><option value="semua">Semua program</option>' + daftarProgram.map(function (n) { return '<option' + (bantuanSaring === n ? ' selected' : '') + '>' + e(n) + '</option>'; }).join('') + '</select></div>' +
      (tampil.length ? '<div class="tabel-wadah"><table><thead><tr><th>Program</th><th>Penerima</th><th>KK / alamat</th><th>Tahun</th><th>Keterangan</th></tr></thead><tbody>' + tampil.map(function (r) {
        return '<tr><td><b>' + e(namaProgram(r.x)) + '</b></td><td>' + (r.x.anggotaId ? e(namaAnggota(r.k, r.x.anggotaId)) : 'Seluruh KK') + '</td><td>' + e(r.k.kepala) + '<br><small style="color:var(--redup)">' + e(r.k.alamat) + '</small></td><td>' + e(r.x.tahun || '') + '</td><td style="white-space:normal;min-width:120px">' + e(r.x.ket) + '</td></tr>';
      }).join('') + '</tbody></table></div>' : kosong('Belum ada catatan bantuan sosial.', 'warga'));
  }
  // Arisan: peserta = KK aktif dengan iuran penuh (bapak). Tuan rumah dicatat per bulan dari hasil kocokan (D.tuanRumah); yang sudah dapat sebelum
  // memakai aplikasi ditandai tanpa bulan (D.arisan.lama). "Putaran baru" memulai hitungan dari bulan tertentu.
  function arisanPeserta() { return kkAktif().filter(function (k) { return tarifKK(k) === 'penuh'; }).sort(urutAlamat); }
  function sudahTuan(k) {
    var mulai = (D.arisan || {}).mulai || '', b = '';
    Object.keys(D.tuanRumah || {}).sort().forEach(function (m) { if (D.tuanRumah[m].kkId === k.id && (!mulai || m >= mulai)) b = m; });
    return b ? b : (((D.arisan || {}).lama || {})[k.id] ? '?' : '');
  }
  function gambarArisan(w) {
    var ps = arisanPeserta(), sudah = ps.filter(function (k) { return sudahTuan(k); }).sort(function (a, c) { var x = sudahTuan(a), y = sudahTuan(c); return x === '?' ? -1 : y === '?' ? 1 : x.localeCompare(y); }), belum = ps.filter(function (k) { return !sudahTuan(k); });
    var ini = tuanRumahBulan(bulanKey()), dpn = tuanRumahBulan(geserBulan(bulanKey(), 1)), mulai = (D.arisan || {}).mulai;
    var baris = function (k, i, adaSudah) {
      var b = sudahTuan(k);
      return '<tr><td>' + (i + 1) + '</td><td><b>' + e(k.kepala) + '</b></td><td>' + e(k.alamat) + '</td><td>' + (adaSudah ? '<span class="lencana">Sudah dapat</span>' : '<span class="lencana aksen">Belum dapat</span>') + '</td><td>' + (adaSudah ? (b === '?' ? '<small style="color:var(--redup)">bulan tidak dicatat</small>' : e(namaBulan(b))) : '') + '</td><td>' +
        (adaSudah ? '<button class="btn btn-hapus btn-kecil" data-batal-tuan="' + k.id + '">Batalkan</button>' : '<button class="btn btn-garis btn-kecil" data-tandai-tuan="' + k.id + '">Tandai sudah dapat</button>') + '</td></tr>';
    };
    var tabel = function (judul, daftar, adaSudah) { return '<h2 style="font-size:var(--t-bagian);margin:24px 0 12px">' + judul + ' (' + daftar.length + ')</h2>' + (daftar.length ? '<div class="tabel-wadah"><table><thead><tr><th>No</th><th>Bapak</th><th>Alamat</th><th>Status</th><th>Bulan</th><th></th></tr></thead><tbody>' + daftar.map(function (k, i) { return baris(k, i, adaSudah); }).join('') + '</tbody></table></div>' : kosong(adaSudah ? 'Belum ada yang tercatat sudah dapat.' : 'Semua peserta sudah dapat giliran. Mulai putaran baru bila perlu.', 'warga')); };
    w.innerHTML = '<div class="kartu" style="margin-bottom:6px"><p style="margin:0;color:var(--redup)">Sudah dapat <b style="color:var(--teks)">' + sudah.length + '</b> · Belum dapat <b style="color:var(--teks)">' + belum.length + '</b> dari <b style="color:var(--teks)">' + ps.length + '</b> peserta (KK dengan iuran penuh)' + (mulai ? ' · putaran dimulai ' + e(namaBulan(mulai)) : '') + '.</p>' +
      '<dl class="rincian-meja"><div><dt>Tuan rumah bulan ini</dt><dd>' + (ini ? e(ini.nama) : 'belum dicatat') + '</dd></div><div><dt>Tuan rumah bulan depan (hasil kocokan)</dt><dd>' + (dpn ? e(dpn.nama) : 'belum dikocok') + '</dd></div></dl>' +
      '<div class="baris-aksi"><button class="btn" data-kocok-arisan>' + ik('warga') + 'Catat hasil kocokan</button><button class="btn btn-garis" data-putaran-baru>Mulai putaran baru</button></div></div>' +
      tabel('Belum dapat', belum, false) + tabel('Sudah dapat', sudah, true);
  }
  function formTandaiTuan(id) {
    var k = cariKK(id); if (!k) return;
    modal('<form id="fTandai" novalidate><div class="modal-kepala"><h2 id="modalJudul">Tandai sudah dapat</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<p style="margin:0 0 12px;color:var(--redup)"><b style="color:var(--teks)">Bp ' + e(k.kepala) + '</b> sudah pernah menjadi tuan rumah arisan pada putaran ini.</p>' +
      bid('tdBulan', 'Bulan menjadi tuan rumah (opsional)', '<input id="tdBulan" name="bulan" type="month">', 'Kosongkan bila bulannya tidak diketahui.') +
      '<p id="galatTD" role="alert" style="color:var(--bahaya);font-weight:600;margin:8px 0 0"></p><div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Simpan</button></div></form>', function (m) {
      $('#fTandai', m).addEventListener('submit', function (ev) {
        ev.preventDefault(); var b = ev.target.bulan.value; D.tuanRumah = D.tuanRumah || {}; D.arisan = D.arisan || { mulai: '', lama: {} };
        if (b && D.tuanRumah[b] && D.tuanRumah[b].kkId !== k.id) { $('#galatTD', m).textContent = 'Bulan itu sudah tercatat untuk ' + D.tuanRumah[b].nama + '.'; return; }
        if (b) D.tuanRumah[b] = { kkId: k.id, nama: 'Bp ' + k.kepala, manual: true }; else D.arisan.lama[k.id] = true;
        simpan(); tutupModal(); render(); toast('Bp ' + k.kepala + ' ditandai sudah dapat');
      });
    });
  }
  function batalTuan(id) {
    var k = cariKK(id), mulai = (D.arisan || {}).mulai || ''; if (!k) return;
    konfirmasi('Batalkan tanda sudah dapat?', 'Bp ' + k.kepala + ' dikembalikan ke daftar belum dapat. Catatan tuan rumah bulan yang bersangkutan ikut dihapus.', 'Batalkan', function () {
      Object.keys(D.tuanRumah || {}).forEach(function (m) { if (D.tuanRumah[m].kkId === k.id && (!mulai || m >= mulai)) delete D.tuanRumah[m]; });
      if (D.arisan && D.arisan.lama) delete D.arisan.lama[k.id];
      simpan(); render(); toast('Tanda sudah dapat dibatalkan');
    });
  }
  function formPutaranBaru() {
    modal('<form id="fPutaran" novalidate><div class="modal-kepala"><h2 id="modalJudul">Mulai putaran baru</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<p style="margin:0 0 12px;color:var(--redup)">Semua peserta kembali ke daftar belum dapat. Catatan tuan rumah sebelum bulan yang dipilih tetap tersimpan sebagai riwayat.</p>' +
      bid('prBulan', 'Putaran dimulai bulan', '<input id="prBulan" name="bulan" type="month" value="' + geserBulan(bulanKey(), 1) + '">', 'Biasanya bulan setelah semua peserta mendapat giliran.') +
      '<div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Mulai putaran baru</button></div></form>', function (m) {
      $('#fPutaran', m).addEventListener('submit', function (ev) { ev.preventDefault(); var b = ev.target.bulan.value; if (!b) return; D.arisan = { mulai: b, lama: {} }; simpan(); tutupModal(); render(); toast('Putaran baru dimulai ' + namaBulan(b)); });
    });
  }
  function gambarRekapWarga(w) {
    var kk = kkAktif(), l = 0, p = 0, u = { balita: 0, anak: 0, dewasa: 0, lansia: 0, tanpa: 0 }, rentan = {}, bantuanKK = {}, progHitung = {};
    kk.forEach(function (k) {
      angAktif(k).forEach(function (a) {
        if (a.jk === 'P') p++; else l++;
        var n = umurAngka(a.tglLahir);
        if (n === null) u.tanpa++; else if (n < 5) u.balita++; else if (n < 18) u.anak++; else if (n < 60) u.dewasa++; else u.lansia++;
        rentanBersih(a.rentan).forEach(function (r) { rentan[r] = (rentan[r] || 0) + 1; });
      });
      (k.bansos || []).forEach(function (x) { bantuanKK[k.id] = 1; var nm = namaProgram(x); progHitung[nm] = (progHitung[nm] || 0) + 1; });
    });
    var kartu = function (judul, nilai, sub, kelas) { return '<div class="kartu stat ' + kelas + '"><div class="label">' + judul + '</div><div class="nilai">' + nilai + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>'; };
    w.innerHTML = '<h2 style="font-size:var(--t-bagian);margin:0 0 12px">Penduduk</h2><div class="grid grid-4">' + kartu('KK aktif', kk.length, '', 'p-hijau') + kartu('Jiwa', jiwaTotal(), '', 'p-kuning') + kartu('Laki-laki', l, '', 'p-oranye') + kartu('Perempuan', p, '', 'p-ungu') + '</div>' +
      '<h2 style="font-size:var(--t-bagian);margin:28px 0 12px">Kelompok umur</h2><div class="grid grid-4">' + kartu('Balita (0–4)', u.balita, '', 'p-hijau') + kartu('Anak (5–17)', u.anak, '', 'p-kuning') + kartu('Dewasa (18–59)', u.dewasa, '', 'p-oranye') + kartu('Lansia (60+)', u.lansia, u.tanpa ? u.tanpa + ' belum ada tanggal lahir' : '', 'p-ungu') + '</div>' +
      '<h2 style="font-size:var(--t-bagian);margin:28px 0 12px">Kelompok rentan dan bantuan</h2><div class="grid grid-4">' + RENTAN.map(function (r, i) { return kartu(r[1], rentan[r[0]] || 0, '', ['p-hijau', 'p-kuning', 'p-oranye', 'p-ungu', 'p-hijau', 'p-kuning'][i]); }).join('') + kartu('KK penerima bantuan', Object.keys(bantuanKK).length, Object.keys(progHitung).map(function (n) { return e(n) + ' ' + progHitung[n]; }).join(' · '), 'p-kuning') + '</div>';
  }
  HAL.wargaPasca = function (arg) {
    gambarWarga();
    $('#cariWarga').addEventListener('input', function () { saringWarga.q = this.value; gambarWarga(); });
    $$('[data-status]').forEach(function (b) { b.addEventListener('click', function () { saringWarga.status = b.dataset.status; $$('[data-status]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); gambarWarga(); }); });
    $$('[data-wtab]').forEach(function (b) { b.addEventListener('click', function () { wargaTab = b.dataset.wtab; $$('[data-wtab]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); x.setAttribute('aria-selected', x === b); }); gambarWarga(); }); });
    $('#daftarWarga').addEventListener('click', function (ev) {
      var kk = ev.target.closest('[data-kk]'); if (kk) return detailKK(kk.dataset.kk);
      var g = ev.target.closest('[data-mgeser]'); if (g) { mutasiBulan = geserBulan(mutasiBulan, +g.dataset.mgeser); return gambarWarga(); }
      var j = ev.target.closest('[data-mjenis]'); if (j) { mutasiSaring = j.dataset.mjenis; return gambarWarga(); }
      if (ev.target.closest('[data-cetak-mutasi]')) return pratinjauLaporanMutasi(mutasiBulan);
      var td = ev.target.closest('[data-tandai-tuan]'); if (td) return formTandaiTuan(td.dataset.tandaiTuan);
      var bt = ev.target.closest('[data-batal-tuan]'); if (bt) return batalTuan(bt.dataset.batalTuan);
      if (ev.target.closest('[data-kocok-arisan]')) return formKocok();
      if (ev.target.closest('[data-putaran-baru]')) return formPutaranBaru();
      var bm = ev.target.closest('[data-batal-mutasi]');
      if (bm) {
        var m = D.mutasi.filter(function (x) { return x.id === bm.dataset.batalMutasi; })[0]; if (!m) return;
        var serumpun = m.grup ? D.mutasi.filter(function (x) { return x.grup === m.grup; }) : [m];
        var catatan = m.tingkat === 'kk';
        konfirmasi(catatan ? 'Hapus catatan mutasi?' : 'Batalkan mutasi?', catatan ? 'Hanya catatan riwayatnya yang dihapus. Data KK dan anggota tidak diubah.' : (serumpun.length > 1 ? 'Seluruh keluarga (' + serumpun.length + ' orang) akan dikembalikan menjadi aktif dan catatannya dihapus.' : m.nama + ' dikembalikan menjadi warga aktif dan catatan mutasinya dihapus.'), catatan ? 'Hapus catatan' : 'Batalkan mutasi', function () {
          serumpun.slice().forEach(batalkanMutasi); simpan(); render(); toast('Mutasi dibatalkan');
        });
      }
    });
    $('#daftarWarga').addEventListener('change', function (ev) { if (ev.target.id === 'bProgramSaring') { bantuanSaring = ev.target.value; gambarWarga(); } });
    $('[data-kk-baru]').addEventListener('click', function () { formKK(); });
    $('[data-mutasi-baru]').addEventListener('click', function () { formMutasi(); });
    if (arg === 'baru') { history.replaceState(null, '', '#/panel/warga'); formKK(); }
  };
  function htmlBansos(k) {
    var b = k.bansos || []; if (!b.length) return '';
    return '<h3 style="font-size:15px;margin:16px 0 8px">Bantuan sosial</h3><ul class="daftar">' + b.map(function (x) { return '<li><div class="utama-baris"><b>' + e(namaProgram(x)) + (x.tahun ? ' · ' + e(x.tahun) : '') + '</b><small>' + (x.anggotaId ? 'Penerima: ' + e(namaAnggota(k, x.anggotaId)) : 'Seluruh KK') + (x.ket ? ' · ' + e(x.ket) : '') + '</small></div><button class="btn btn-hapus btn-kecil" data-hapus-bansos="' + x.id + '">Hapus</button></li>'; }).join('') + '</ul>';
  }
  function detailKK(id) {
    var k = cariKK(id), t = izinBaca('kas') ? tunggakan(k) : [], arsip = !aktifK(k), tampil = arsip ? k.anggota : angAktif(k), keluar = arsip ? [] : k.anggota.filter(function (a) { return !aktifA(a); });
    var ket = function (a) { var s = lencanaRentan(a); return s.length ? s.map(function (x) { return '<span class="lencana netral">' + e(x) + '</span>'; }).join(' ') : ''; };
    modal('<div class="modal-kepala"><div><h2 id="modalJudul">' + e(k.kepala) + '</h2><p style="margin:4px 0 0;color:var(--redup)"><span class="mono">KK ' + e(k.noKK) + '</span> · ' + e(k.alamat) + '</p></div><button class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<div class="baris-aksi" style="margin-bottom:14px">' + (arsip ? '<span class="lencana ' + (k.keluar && k.keluar.jenis === 'meninggal' ? 'netral' : 'aksen') + '">' + (k.keluar && k.keluar.jenis === 'meninggal' ? 'Meninggal' : 'Pindah keluar') + (k.keluar && k.keluar.tgl ? ' · ' + e(tglPanjang(k.keluar.tgl)) : '') + '</span>' : '<span class="lencana ' + (k.status === 'kontrak' ? 'aksen' : '') + '">' + (k.status === 'kontrak' ? 'Kontrak' : 'Tetap') + '</span>') + '<span class="lencana netral">' + tampil.length + ' jiwa</span>' + (arsip ? '' : '<span class="lencana netral">Iuran ' + e(labelTarif(k)) + '</span>') + (t.length ? '<span class="lencana bahaya">Tunggakan ' + t.length + ' bln' + (nominalKK(k) ? ' · ' + rp(t.length * nominalKK(k)) : '') + '</span>' : (arsip || !izinBaca('kas') ? '' : '<span class="lencana">Iuran lancar</span>')) + '</div>' +
      (arsip && k.keluar && (k.keluar.tujuan || k.keluar.ket) ? '<p style="margin:0 0 12px;color:var(--redup)">' + (k.keluar.tujuan ? 'Tujuan: ' + e(k.keluar.tujuan) + '. ' : '') + e(k.keluar.ket) + '</p>' : '') +
      '<div class="tabel-wadah"><table><thead><tr><th>Nama</th><th>Hubungan</th><th>NIK</th><th>L/P</th><th class="angka">Umur</th><th>Pekerjaan</th><th>Keterangan</th></tr></thead><tbody>' + tampil.map(function (a) { return '<tr><td><b>' + e(a.nama) + '</b></td><td>' + e(a.hubungan) + '</td><td class="mono">' + e(a.nik) + '</td><td>' + e(a.jk) + '</td><td class="angka">' + umur(a.tglLahir) + '</td><td>' + e(a.pekerjaan) + '</td><td style="white-space:normal">' + ket(a) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (keluar.length ? '<h3 style="font-size:15px;margin:16px 0 8px">Tidak lagi tercatat</h3><ul class="daftar">' + keluar.map(function (a) { var x = a.keluar || {}; return '<li><div class="utama-baris"><b>' + e(a.nama) + '</b><small>' + e(NAMA_MUTASI[x.jenis] || 'Nonaktif') + ' · ' + e(tglPanjang(x.tgl)) + (x.tujuan ? ' · ke ' + e(x.tujuan) : '') + (x.ket ? ' · ' + e(x.ket) : '') + '</small></div></li>'; }).join('') + '</ul>' : '') +
      htmlBansos(k) +
      '<div class="modal-kaki"><button class="btn btn-hapus kiri" data-hapus>Hapus KK</button>' + (arsip ? '' : '<button class="btn btn-garis" data-mutasi-kk>' + ik('warga') + 'Catat mutasi</button><button class="btn btn-garis" data-bantuan-kk>' + ik('dompet') + 'Bantuan</button>') + (k.wa && !arsip ? '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + (t.length ? linkPengingat(k) : waLink(k.wa, 'Halo ' + hormat(k.anggota[0]) + ', ')) + '">' + ik('wa') + (t.length ? 'Ingatkan iuran' : 'Chat') + '</a>' : '') + (arsip ? '' : '<button class="btn" data-ubah>' + ik('sunting') + 'Ubah</button>') + '</div>', function (m) {
      var u = $('[data-ubah]', m); if (u) u.addEventListener('click', function () { tutupModal(function () { formKK(k); }); });
      var mk = $('[data-mutasi-kk]', m); if (mk) mk.addEventListener('click', function () { tutupModal(function () { formMutasi(k.id); }); });
      var bk = $('[data-bantuan-kk]', m); if (bk) bk.addEventListener('click', function () { tutupModal(function () { formBantuan(k.id); }); });
      $$('[data-hapus-bansos]', m).forEach(function (b) { b.addEventListener('click', function () { k.bansos = (k.bansos || []).filter(function (x) { return x.id !== b.dataset.hapusBansos; }); simpan(); render(); detailKK(k.id); toast('Catatan bantuan dihapus'); }); });
      $('[data-hapus]', m).addEventListener('click', function () {
        konfirmasi('Hapus KK ' + k.kepala + '?', 'Data anggota dan riwayat iurannya ikut terhapus. Transaksi kas tetap tersimpan. Untuk warga yang pindah atau meninggal, gunakan "Catat mutasi" agar riwayatnya tersimpan.', 'Hapus', function () {
          D.kk = D.kk.filter(function (x) { return x !== k; }); Object.keys(D.iuran).forEach(function (b) { delete D.iuran[b][k.id]; }); simpan(); render(); toast('KK ' + k.kepala + ' dihapus');
        });
      });
    });
  }
  var HUB = ['Kepala Keluarga', 'Istri', 'Suami', 'Anak', 'Menantu', 'Cucu', 'Orang Tua', 'Mertua', 'Famili Lain', 'Lainnya'];
  var AGAMA = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya'];
  var KAWIN = ['Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati'];
  function opsi(arr, nilai) { return arr.map(function (x) { return '<option' + (x === nilai ? ' selected' : '') + '>' + e(x) + '</option>'; }).join(''); }
  function barisAnggota(a, i) {
    a = a || { jk: 'L', hubungan: i === 0 ? 'Kepala Keluarga' : 'Anak', agama: 'Islam', kawin: i === 0 ? 'Kawin' : 'Belum Kawin' };
    var p = 'a' + i + '-' + Math.random().toString(36).slice(2, 6);
    return '<div class="anggota-baris" data-anggota data-aid="' + e(a.id || '') + '"><div class="kepala-baris"><span>' + (i === 0 ? 'Kepala keluarga' : 'Anggota') + '</span>' + (i === 0 ? '' : '<button type="button" class="btn btn-hapus btn-kecil" data-hapus-anggota>Hapus</button>') + '</div><div class="form-grid">' +
      bid(p + 'n', 'Nama lengkap', '<input id="' + p + 'n" name="nama" required autocomplete="off" value="' + e(a.nama) + '">') +
      bid(p + 'k', 'NIK', '<input id="' + p + 'k" name="nik" inputmode="numeric" pattern="\\d{16}" maxlength="16" title="NIK 16 angka" value="' + e(a.nik) + '">') +
      bid(p + 'h', 'Hubungan', '<select id="' + p + 'h" name="hubungan">' + opsi(HUB, a.hubungan) + '</select>') +
      bid(p + 'j', 'Jenis kelamin', '<select id="' + p + 'j" name="jk"><option value="L"' + (a.jk === 'L' ? ' selected' : '') + '>Laki-laki</option><option value="P"' + (a.jk === 'P' ? ' selected' : '') + '>Perempuan</option></select>') +
      bid(p + 't', 'Tempat lahir', '<input id="' + p + 't" name="tempatLahir" value="' + e(a.tempatLahir) + '">') +
      bid(p + 'd', 'Tanggal lahir', '<input id="' + p + 'd" name="tglLahir" type="date" value="' + e(a.tglLahir) + '">') +
      bid(p + 'g', 'Agama', '<select id="' + p + 'g" name="agama">' + opsi(AGAMA, a.agama) + '</select>') +
      bid(p + 'w', 'Status kawin', '<select id="' + p + 'w" name="kawin">' + opsi(KAWIN, a.kawin) + '</select>') +
      bid(p + 'p', 'Pekerjaan', '<input id="' + p + 'p" name="pekerjaan" value="' + e(a.pekerjaan) + '">') + '</div>' +
      '<fieldset class="rentan"><legend>Kelompok rentan (lansia dan balita dihitung otomatis dari tanggal lahir)</legend>' + RENTAN.map(function (r) { return '<label class="cek"><input type="checkbox" name="rentan" value="' + r[0] + '"' + ((a.rentan || []).indexOf(r[0]) >= 0 ? ' checked' : '') + '> ' + r[1] + '</label>'; }).join('') + '</fieldset></div>';
  }
  function bid(id, label, kontrol, bantuan) { return '<div class="bidang"><label for="' + id + '">' + label + '</label>' + kontrol + (bantuan ? '<small>' + bantuan + '</small>' : '') + '</div>'; }
  function formKK(k) {
    var baru = !k; k = k || { status: 'tetap', anggota: [] };
    var ang = angAktif(k).length ? angAktif(k) : [null];
    modal('<form id="fKK" novalidate><div class="modal-kepala"><h2 id="modalJudul">' + (baru ? 'Tambah KK' : 'Ubah KK') + '</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<div class="form-grid">' + bid('fNoKK', 'No. KK', '<input id="fNoKK" name="noKK" inputmode="numeric" maxlength="16" value="' + e(k.noKK) + '">', '16 angka sesuai kartu keluarga') +
      bid('fAlamat', 'Alamat / blok', '<input id="fAlamat" name="alamat" required value="' + e(k.alamat) + '" placeholder="Blok A No. 1">') +
      bid('fStatus', 'Status tinggal', '<select id="fStatus" name="status"><option value="tetap"' + (k.status === 'tetap' ? ' selected' : '') + '>Tetap</option><option value="kontrak"' + (k.status === 'kontrak' ? ' selected' : '') + '>Kontrak / kos</option></select>') +
      bid('fWA', 'No. WhatsApp', '<input id="fWA" name="wa" inputmode="tel" value="' + e(k.wa) + '" placeholder="0812…">') +
      bid('fTarif', 'Jenis iuran', '<select id="fTarif" name="tarif">' + TARIF.map(function (t) { var tt = { tarif: t[0], status: k.status }; var nm = t[0] === 'penuh' ? D.pengaturan.iuran : t[0] === 'sampah' ? D.pengaturan.iuranSampah : t[0] === 'kontrak' ? D.pengaturan.iuranKontrak : 0; return '<option value="' + t[0] + '"' + (t[0] === tarifKK(k) ? ' selected' : '') + '>' + t[1] + (izinBaca('kas') && +nm > 0 ? ' (' + rp(nm) + ')' : '') + '</option>'; }).join('') + '</select>', 'Penuh untuk bapak, "Hanya sampah" untuk janda, dan seterusnya. Nominal tiap jenis diatur di Pengaturan. Bisa diubah kapan saja.') +
      '<div data-blok="manual"' + (k.tarif === 'manual' ? '' : ' hidden') + '>' + bid('fTarifNom', 'Nominal iuran manual (Rp)', '<input id="fTarifNom" name="tarifNominal" inputmode="numeric" value="' + e(k.tarifNominal || '') + '">') + '</div>' +
      (baru ? bid('fAsal', 'Pindah masuk dari (opsional)', '<input id="fAsal" name="asal" placeholder="Alamat sebelumnya, bila warga pindahan">', 'Bila diisi, tercatat sebagai mutasi pindah masuk.') + bid('fTglMasuk', 'Tanggal masuk', '<input id="fTglMasuk" name="tglMasuk" type="date" value="' + hariIni() + '">', 'Awal tagihan iuran dan tanggal mutasi.') : '') + '</div>' +
      '<h3 style="font-size:15px;margin:6px 0 10px">Anggota keluarga</h3><div id="wadahAnggota">' + ang.map(barisAnggota).join('') + '</div>' +
      '<button type="button" class="btn btn-garis btn-kecil" id="tambahAnggota">' + ik('tambah') + 'Tambah anggota</button>' +
      '<p id="galatKK" role="alert" style="color:var(--bahaya);font-weight:600;margin:12px 0 0"></p>' +
      '<div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Simpan</button></div></form>', function (m) {
      var wadah = $('#wadahAnggota', m);
      $('#tambahAnggota', m).addEventListener('click', function () { wadah.insertAdjacentHTML('beforeend', barisAnggota(null, wadah.children.length)); $('input', wadah.lastElementChild).focus(); });
      wadah.addEventListener('click', function (ev) { if (ev.target.closest('[data-hapus-anggota]')) ev.target.closest('[data-anggota]').remove(); });
      wadah.addEventListener('change', function (ev) {   // yatim, piatu, dan yatim piatu saling meniadakan
        var c = ev.target; if (!c.matches || !c.matches('input[name="rentan"]') || !c.checked) return; var baris = c.closest('[data-anggota]');
        if (c.value === 'yatimpiatu') { $$('input[name="rentan"][value="yatim"],input[name="rentan"][value="piatu"]', baris).forEach(function (x) { x.checked = false; }); }
        else if (c.value === 'yatim' || c.value === 'piatu') { $$('input[name="rentan"][value="yatimpiatu"]', baris).forEach(function (x) { x.checked = false; }); }
      });
      $('#fTarif', m).addEventListener('change', function () { $('[data-blok="manual"]', m).hidden = this.value !== 'manual'; });
      $('#fKK', m).addEventListener('submit', function (ev) {
        ev.preventDefault();
        var f = ev.target, galat = '', lama = {};
        (k.anggota || []).forEach(function (a) { if (a.id) lama[a.id] = a; });
        var anggota = $$('[data-anggota]', f).map(function (b) {
          var o = {}; $$('input,select', b).forEach(function (x) { if (x.type !== 'checkbox') o[x.name] = x.value.trim(); });
          var gabung = Object.assign({}, lama[b.dataset.aid] || {}, o, { id: b.dataset.aid || idBaru('ag') });
          var rentan = $$('input[type=checkbox]:checked', b).map(function (x) { return x.value; });
          rentan = rentanBersih(rentan); if (rentan.length) gabung.rentan = rentan; else delete gabung.rentan;
          return gabung;
        }).filter(function (a) { return a.nama; });
        if (!f.alamat.value.trim()) galat = 'Alamat wajib diisi.';
        else if (!anggota.length) galat = 'Isi minimal nama kepala keluarga.';
        else if (f.noKK.value && !/^\d{16}$/.test(f.noKK.value)) galat = 'No. KK harus 16 angka.';
        else if (anggota.some(function (a) { return a.nik && !/^\d{16}$/.test(a.nik); })) galat = 'NIK harus 16 angka (atau kosongkan dulu).';
        else if (f.tarif.value === 'manual' && !angkaIsian(f.tarifNominal.value)) galat = 'Isi nominal iuran manual.';
        $('#galatKK', f).textContent = galat;
        if (galat) { var p = $('#galatKK', f); p.classList.remove('cap'); void p.offsetWidth; p.classList.add('cap'); return; }
        var arsipAnggota = (k.anggota || []).filter(function (a) { return !aktifA(a); });
        var data = { noKK: f.noKK.value.trim(), alamat: f.alamat.value.trim(), status: f.status.value, wa: f.wa.value.trim(), tarif: f.tarif.value, tarifNominal: f.tarif.value === 'manual' ? angkaIsian(f.tarifNominal.value) : 0, anggota: anggota.concat(arsipAnggota), kepala: anggota[0].nama };
        if (baru) {
          data.id = idBaru('kk'); data.dibuat = (f.tglMasuk && f.tglMasuk.value) || hariIni(); D.kk.push(data);
          var asal = f.asal ? f.asal.value.trim() : '';
          if (asal) { var grup = idBaru('gr'); anggota.forEach(function (a) { var mm = dasarM(data, a, 'pindah_masuk', data.dibuat, ''); mm.asal = asal; mm.tingkat = 'kk'; mm.grup = grup; catatMutasi(mm); }); }
        } else Object.assign(k, data);
        simpan(); tutupModal(); render(); toast(baru ? 'KK ' + data.kepala + ' ditambahkan' : 'Perubahan disimpan');
      });
    });
  }
  function opsiKK(daftar, pilih) { return daftar.map(function (k) { return '<option value="' + k.id + '"' + (k.id === pilih ? ' selected' : '') + '>' + e(k.kepala) + ' · ' + e(k.alamat) + '</option>'; }).join(''); }
  function formMutasi(kkId, jenisAwal) {
    var lst = kkAktif().sort(urutAlamat);
    if (!lst.length) { toast('Belum ada KK aktif untuk dicatat mutasinya', 'bahaya'); return; }
    var k0 = cariKK(kkId) && aktifK(cariKK(kkId)) ? kkId : lst[0].id;
    modal('<form id="fMutasi" novalidate><div class="modal-kepala"><h2 id="modalJudul">Catat mutasi</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<div class="form-grid">' + bid('mJenis', 'Jenis mutasi', '<select id="mJenis" name="jenis">' + JENIS_MUTASI.map(function (j) { return '<option value="' + j[0] + '"' + (j[0] === (jenisAwal || 'lahir') ? ' selected' : '') + '>' + j[1] + '</option>'; }).join('') + '</select>') + bid('mTgl', 'Tanggal kejadian', '<input id="mTgl" name="tgl" type="date" value="' + hariIni() + '">') + '</div>' +
      bid('mKK', 'Keluarga (KK)', '<select id="mKK" name="kk">' + opsiKK(lst, k0) + '</select>') +
      '<div data-blok="ruang">' + bid('mRuang', 'Yang pindah', '<select id="mRuang" name="ruang"><option value="anggota">Satu anggota</option><option value="kk">Seluruh keluarga (KK)</option></select>') + '</div>' +
      '<div data-blok="anggota">' + bid('mAng', 'Anggota', '<select id="mAng" name="ang"></select>') + '</div>' +
      '<div data-blok="kepalabaru">' + bid('mKepala', 'Kepala keluarga yang baru', '<select id="mKepala" name="kepalaBaru"></select>', 'Yang bersangkutan adalah kepala keluarga. Pilih penggantinya.') + '</div>' +
      '<div data-blok="baru"><div class="form-grid">' + bid('mNama', 'Nama lengkap', '<input id="mNama" name="namaBaru" autocomplete="off">') + bid('mNik', 'NIK (bila ada)', '<input id="mNik" name="nikBaru" inputmode="numeric" maxlength="16">') +
      bid('mJk', 'Jenis kelamin', '<select id="mJk" name="jkBaru"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>') + bid('mHub', 'Hubungan dalam KK', '<select id="mHub" name="hubBaru">' + opsi(HUB.filter(function (h) { return h !== 'Kepala Keluarga'; }), 'Anak') + '</select>') +
      bid('mLahir', 'Tanggal lahir', '<input id="mLahir" name="lahirBaru" type="date">') + bid('mTempat', 'Tempat lahir', '<input id="mTempat" name="tempatBaru">') + '</div></div>' +
      '<div data-blok="tujuan">' + bid('mTujuan', 'Alamat tujuan', '<input id="mTujuan" name="tujuan" placeholder="Alamat tempat tinggal yang baru">') + '</div>' +
      '<div data-blok="asal">' + bid('mAsal', 'Asal (alamat sebelumnya)', '<input id="mAsal" name="asal">', 'Untuk satu keluarga baru yang pindah masuk, gunakan Tambah KK lalu isi "Pindah masuk dari".') + '</div>' +
      bid('mKet', 'Keterangan', '<textarea id="mKet" name="ket" placeholder="mis. nomor surat pindah, tempat pemakaman, atau catatan lain"></textarea>') +
      '<p id="galatM" role="alert" style="color:var(--bahaya);font-weight:600;margin:8px 0 0"></p><div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Simpan mutasi</button></div></form>', function (m) {
      var f = $('#fMutasi', m);
      function tampilBlok(n, ya) { var el = $('[data-blok="' + n + '"]', f); if (el) el.hidden = !ya; }
      function sesuaikan() {
        var jenis = f.jenis.value, k = cariKK(f.kk.value), aktifList = angAktif(k), pilih = f.ang.value, keluarAng = jenis === 'meninggal' || (jenis === 'pindah_keluar' && f.ruang.value === 'anggota');
        f.ang.innerHTML = (jenis === 'lainnya' ? '<option value="">— seluruh keluarga —</option>' : '') + aktifList.map(function (a) { return '<option value="' + a.id + '">' + e(a.nama) + ' (' + e(a.hubungan) + ')</option>'; }).join('');
        if (pilih) f.ang.value = pilih; if (!f.ang.value && f.ang.options.length) f.ang.selectedIndex = 0;
        var a = aktifList.filter(function (x) { return x.id === f.ang.value; })[0];
        var perluKepala = keluarAng && a && a.hubungan === 'Kepala Keluarga' && aktifList.length > 1;
        f.kepalaBaru.innerHTML = aktifList.filter(function (x) { return x !== a; }).map(function (x) { return '<option value="' + x.id + '">' + e(x.nama) + ' (' + e(x.hubungan) + ')</option>'; }).join('');
        tampilBlok('ruang', jenis === 'pindah_keluar'); tampilBlok('anggota', keluarAng || jenis === 'lainnya'); tampilBlok('kepalabaru', !!perluKepala);
        tampilBlok('baru', jenis === 'lahir' || jenis === 'pindah_masuk'); tampilBlok('tujuan', jenis === 'pindah_keluar'); tampilBlok('asal', jenis === 'pindah_masuk');
        f.hubBaru.value = jenis === 'lahir' ? 'Anak' : f.hubBaru.value;
      }
      ['jenis', 'kk', 'ruang', 'ang'].forEach(function (n) { f[n].addEventListener('change', sesuaikan); });
      sesuaikan();
      f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var jenis = f.jenis.value, tgl = f.tgl.value, k = cariKK(f.kk.value), ket = f.ket.value.trim(), galat = '';
        var a = k && angAktif(k).filter(function (x) { return x.id === f.ang.value; })[0], keluarAng = jenis === 'meninggal' || (jenis === 'pindah_keluar' && f.ruang.value === 'anggota');
        if (!tgl) galat = 'Tanggal kejadian wajib diisi.';
        else if (!k) galat = 'Pilih KK.';
        else if ((jenis === 'lahir' || jenis === 'pindah_masuk') && !f.namaBaru.value.trim()) galat = 'Nama wajib diisi.';
        else if (f.nikBaru.value && !/^\d{16}$/.test(f.nikBaru.value)) galat = 'NIK harus 16 angka (atau kosongkan dulu).';
        else if (keluarAng && !a) galat = 'Pilih anggota yang bersangkutan.';
        $('#galatM', f).textContent = galat;
        if (galat) return;
        if (jenis === 'lahir' || jenis === 'pindah_masuk') tambahAnggotaBaru(k, jenis, tgl, { nama: f.namaBaru.value.trim(), nik: f.nikBaru.value.trim(), jk: f.jkBaru.value, hubungan: f.hubBaru.value, tglLahir: f.lahirBaru.value || (jenis === 'lahir' ? tgl : ''), tempatLahir: f.tempatBaru.value.trim(), asal: f.asal.value.trim(), ket: ket });
        else if (jenis === 'meninggal') keluarkan(k, a, 'meninggal', tgl, '', ket, f.kepalaBaru.value);
        else if (jenis === 'pindah_keluar') { if (f.ruang.value === 'kk') keluarkanKK(k, 'pindah_keluar', tgl, f.tujuan.value.trim(), ket); else keluarkan(k, a, 'pindah_keluar', tgl, f.tujuan.value.trim(), ket, f.kepalaBaru.value); }
        else catatMutasi(dasarM(k, a || null, 'lainnya', tgl, ket));
        simpan(); tutupModal(); render(); toast('Mutasi dicatat: ' + NAMA_MUTASI[jenis]);
      });
    });
  }
  function formBantuan(kkId) {
    var k = cariKK(kkId); if (!k) return;
    modal('<form id="fBantuan" novalidate><div class="modal-kepala"><h2 id="modalJudul">Tambah bantuan sosial</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<p style="margin:0 0 12px;color:var(--redup)">KK <b style="color:var(--teks)">' + e(k.kepala) + '</b> · ' + e(k.alamat) + '</p>' +
      '<div class="form-grid">' + bid('bProg', 'Program', '<select id="bProg" name="program">' + opsi(PROGRAM, 'PKH') + '</select>') + bid('bTahun', 'Tahun', '<input id="bTahun" name="tahun" inputmode="numeric" maxlength="4" value="' + new Date().getFullYear() + '">') + '</div>' +
      '<div data-blok="lain" hidden>' + bid('bNama', 'Nama program', '<input id="bNama" name="nama" placeholder="mis. Bantuan beras daerah">') + '</div>' +
      bid('bPenerima', 'Penerima', '<select id="bPenerima" name="penerima"><option value="">Seluruh KK</option>' + angAktif(k).map(function (a) { return '<option value="' + a.id + '">' + e(a.nama) + '</option>'; }).join('') + '</select>', 'Pilih satu anggota bila bantuan untuk perorangan, misalnya PIP untuk seorang anak.') +
      bid('bKet', 'Keterangan', '<input id="bKet" name="ket" placeholder="mis. periode atau catatan">') +
      '<p id="galatB" role="alert" style="color:var(--bahaya);font-weight:600;margin:8px 0 0"></p><div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Simpan</button></div></form>', function (m) {
      var f = $('#fBantuan', m);
      f.program.addEventListener('change', function () { $('[data-blok="lain"]', f).hidden = f.program.value !== 'Lainnya'; });
      f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var galat = f.program.value === 'Lainnya' && !f.nama.value.trim() ? 'Isi nama programnya.' : (f.tahun.value && !/^\d{4}$/.test(f.tahun.value) ? 'Tahun harus 4 angka.' : '');
        $('#galatB', f).textContent = galat; if (galat) return;
        k.bansos = k.bansos || [];
        k.bansos.push({ id: idBaru('bs'), program: f.program.value, nama: f.nama.value.trim(), tahun: f.tahun.value.trim(), ket: f.ket.value.trim(), anggotaId: f.penerima.value });
        simpan(); tutupModal(function () { render(); detailKK(k.id); }); toast('Bantuan dicatat');
      });
    });
  }
  function htmlKop() {
    var p = D.pengaturan, logo = logoKop(), huruf = function (v) { return e(String(v || '').toUpperCase()); };
    return '<div class="kop">' + (logo ? '<img class="kop-logo" src="' + e(logo) + '" alt="Logo">' : '') + '<div class="kop-teks"><div class="k1">PEMERINTAH ' + huruf(p.kota) + '</div><div class="k2">KECAMATAN ' + huruf(p.kecamatan) + '</div><div class="k2">KELURAHAN ' + huruf(p.kelurahan) + '</div><div class="k2">RT. ' + e(p.rt) + ' / RW. ' + e(p.rw) + '</div>' + (terisi(p.alamat) ? '<div class="k3">Sekretariat: ' + e(p.alamat) + '</div>' : '') + '</div>' + (logo ? '<div class="kop-sisi"></div>' : '') + '</div>';
  }
  function htmlLaporanMutasi(b) {
    var p = D.pengaturan, kt = ketuaRT(), namaKetua = kt && terisi(kt.nama) ? kt.nama : '……………………………', daftar = mutasiBulanan(b), r = ringkasMutasi(daftar);
    var awal = pendudukPada(akhirBulan(geserBulan(b, -1))), akhir = pendudukPada(akhirBulan(b));
    var hitungJk = function (jenis) { var l = 0, pr = 0; daftar.forEach(function (m) { if (m.jenis === jenis) { if (m.jk === 'P') pr++; else l++; } }); return [l, pr, l + pr]; };
    var baris = [['Penduduk awal bulan', [awal.l, awal.p, awal.t]], ['Lahir', hitungJk('lahir')], ['Pindah masuk (datang)', hitungJk('pindah_masuk')], ['Meninggal', hitungJk('meninggal')], ['Pindah keluar', hitungJk('pindah_keluar')], ['Penduduk akhir bulan', [akhir.l, akhir.p, akhir.t]]];
    var kota = String(p.kota || '').replace(/^(kota|kabupaten|kab\.)\s+/i, '');
    return '<div class="surat laporan">' + htmlKop() + '<h3>LAPORAN MUTASI PENDUDUK</h3><div class="nomor">Bulan ' + e(namaBulan(b)) + '</div>' +
      '<table class="lap" style="margin:10px 0 14px;width:100%"><thead><tr><th style="text-align:left">Uraian</th><th>L</th><th>P</th><th>Jumlah</th></tr></thead><tbody>' + baris.map(function (x, i) { var tebal = i === 0 || i === 5; return '<tr' + (tebal ? ' class="tebal"' : '') + '><td>' + x[0] + '</td><td>' + x[1][0] + '</td><td>' + x[1][1] + '</td><td>' + x[1][2] + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p style="margin:12px 0 6px;font-weight:bold;text-align:left">Rincian mutasi</p>' +
      (daftar.length ? '<table class="lap" style="margin:0;width:100%"><thead><tr><th>No</th><th>Tanggal</th><th style="text-align:left">Nama</th><th>L/P</th><th style="text-align:left">Jenis</th><th style="text-align:left">Asal / tujuan</th><th style="text-align:left">Keterangan</th></tr></thead><tbody>' + daftar.map(function (m, i) { return '<tr><td>' + (i + 1) + '</td><td>' + e(tglPanjang(m.tgl)) + '</td><td style="text-align:left">' + e(m.nama) + (m.nik ? '<br><span style="font-size:9pt">NIK ' + e(m.nik) + '</span>' : '') + '</td><td>' + e(m.jk) + '</td><td style="text-align:left">' + e(NAMA_MUTASI[m.jenis] || m.jenis) + '</td><td style="text-align:left">' + e(asalTujuan(m)) + '</td><td style="text-align:left">' + e(m.ket) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p style="text-align:left">Tidak ada mutasi penduduk pada bulan ini (nihil).</p>') +
      '<div class="ttd"><div>&nbsp;</div><div>' + e(kota) + ', ' + e(tglPanjang(hariIni())) + '<br>Ketua RT ' + e(p.rt) + '<div class="ruang"></div><b><u>' + e(namaKetua) + '</u></b></div></div></div>';
  }
  function pratinjauLaporanMutasi(b) {
    modal('<div class="modal-kepala"><div><h2 id="modalJudul">Laporan mutasi penduduk</h2><p class="mono" style="margin:4px 0 0;color:var(--redup)">' + e(namaBulan(b)) + '</p></div><button class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      (dataSuratKurang().length ? '<p class="peringatan-surat" role="status"><b>Data belum dilengkapi di Pengaturan:</b> ' + dataSuratKurang().join(', ') + '. Bagian ini dikosongkan pada laporan. <a href="#/panel/pengaturan" data-tutup>Buka Pengaturan</a></p>' : '') +
      '<div class="pratinjau-surat">' + htmlLaporanMutasi(b) + '</div>' +
      '<div class="modal-kaki"><button class="btn btn-garis" data-tutup>Tutup</button><button class="btn" data-cetak>' + ik('cetak') + 'Cetak / simpan PDF</button></div>', function (m) {
      $('[data-cetak]', m).addEventListener('click', function () { $('#cetak').innerHTML = htmlLaporanMutasi(b); window.print(); });
    });
  }

  // --- Iuran
  var iuranBulan = bulanKey(), iuranSaring = 'semua', iuranTab = 'bulan';
  HAL.iuran = function () {
    return kepalaHal('Iuran bulanan', subIuran(), '<div class="chip-grup" role="tablist" aria-label="Tampilan iuran"><button class="chip" role="tab" data-tab="bulan" aria-selected="' + (iuranTab === 'bulan') + '" aria-pressed="' + (iuranTab === 'bulan') + '">Per bulan</button><button class="chip" role="tab" data-tab="rekap" aria-selected="' + (iuranTab === 'rekap') + '" aria-pressed="' + (iuranTab === 'rekap') + '">Rekap</button></div>') + '<div id="isiIuran"></div>';
  };
  function gambarIuran() {
    var w = $('#isiIuran'); if (!w) return;
    if (iuranTab === 'rekap') return gambarRekap(w);
    var b = iuranBulan, kkB = kkAktif().length || kkBulan(b).length ? kkBulan(b) : [], lunas = kkB.filter(function (k) { return sudahBayar(b, k.id); }), pers = kkB.length ? Math.round(lunas.length / kkB.length * 100) : 0;
    var daftar = kkB.filter(function (k) { var l = sudahBayar(b, k.id); return iuranSaring === 'semua' || (iuranSaring === 'lunas' ? l : !l); }).sort(function (a, c) { return a.alamat.localeCompare(c.alamat, 'id', { numeric: true }); });
    w.innerHTML = '<div class="kartu" style="margin-bottom:16px"><div class="ringkas-iuran"><div class="cincin" style="--p:' + pers + '" data-label="' + pers + '%" role="img" aria-label="' + pers + ' persen lunas"></div><div style="flex:1;min-width:180px">' +
      '<div class="bulan-nav"><button class="btn btn-garis btn-ikon" data-geser="-1" aria-label="Bulan sebelumnya">' + ik('kiri') + '</button><b aria-live="polite">' + namaBulan(b) + '</b><button class="btn btn-garis btn-ikon" data-geser="1" aria-label="Bulan berikutnya"' + (b >= geserBulan(bulanKey(), 11) ? ' disabled' : '') + '>' + ik('kanan') + '</button></div>' +
      '<p style="margin:10px 0 0;color:var(--redup)">' + (jmlNominal(kkB) > 0 ? 'Terkumpul <b style="color:var(--teks)">' + rp(jmlNominal(lunas)) + '</b> dari ' + rp(jmlNominal(kkB)) + ' · ' + lunas.length + '/' + kkB.length + ' KK' : '<b style="color:var(--teks)">Nominal iuran belum ditetapkan</b> · ' + lunas.length + '/' + kkB.length + ' KK lunas. Isi nominal di Pengaturan sebelum mencatat pembayaran agar pemasukan kas tercatat benar.') + '</p></div>' +
      '<div class="baris-aksi"><button class="btn btn-garis" id="salinRekapWA">' + ik('bagikan') + 'Salin daftar belum bayar</button></div></div></div>' +
      '<div class="alat"><div class="chip-grup" role="group" aria-label="Saring status bayar">' + [['semua', 'Semua'], ['belum', 'Belum bayar'], ['lunas', 'Lunas']].map(function (s) { return '<button class="chip" data-saring="' + s[0] + '" aria-pressed="' + (iuranSaring === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="kartu" style="padding:6px 18px">' + (daftar.length ? '<ul class="daftar stagger">' + daftar.map(function (k) {
        var l = sudahBayar(b, k.id), t = tunggakan(k);
        return '<li><span class="avatar' + (l ? '' : ' aksen') + '">' + e(inisial(k.kepala)) + '</span><div class="utama-baris"><b>' + e(k.kepala) + '</b><small>' + e(k.alamat) + (tarifKK(k) !== 'penuh' ? ' · ' + e(labelTarif(k)) : '') + (l ? ' · dibayar ' + tglPanjang(D.iuran[b][k.id]) : t.length > 1 ? ' · <span class="keluar">nunggak ' + t.length + ' bln</span>' : '') + '</small></div>' +
          (!l && k.wa ? '<a class="btn btn-wa btn-kecil btn-ikon" target="_blank" rel="noopener" href="' + linkPengingat(k) + '" aria-label="Kirim pengingat WA ke ' + e(k.kepala) + '" title="Kirim pengingat WA">' + ik('wa') + '</a>' : '') +
          '<button class="btn btn-garis btn-kecil btn-ikon" data-bayar-muka="' + k.id + '" aria-label="Bayar beberapa bulan sekaligus untuk ' + e(k.kepala) + '" title="Bayar beberapa bulan sekaligus">' + ik('dompet') + '</button>' +
          '<button class="btn btn-garis btn-kecil tombol-lunas" data-lunas="' + k.id + '" aria-pressed="' + l + '" aria-label="' + (l ? 'Batalkan lunas ' : 'Tandai lunas ') + e(k.kepala) + '">' + (l ? ik('cek') + 'Lunas' : 'Tandai lunas') + '</button></li>';
      }).join('') + '</ul>' : kosong(iuranSaring === 'belum' ? 'Semua KK sudah bayar bulan ini.' : 'Tidak ada data.', 'cek')) + '</div>';
    stagger(w);
  }
  function gambarRekap(w) {
    var bln = bulanTagihan().slice(-6);
    w.innerHTML = '<div class="alat"><p style="margin:0;color:var(--redup);flex:1">Rekap ' + bln.length + ' bulan terakhir. ✓ = lunas.</p><button class="btn btn-garis" data-xls="iuran">' + ik('unduh') + 'Ekspor Excel</button></div>' +
      '<div class="tabel-wadah"><table><thead><tr><th>Kepala keluarga</th>' + bln.map(function (b) { return '<th class="angka">' + namaBulan(b, true) + '</th>'; }).join('') + '<th class="angka">Tunggakan</th></tr></thead><tbody>' +
      kkAktif().map(function (k) { var t = tunggakan(k); return '<tr><td><b>' + e(k.kepala) + '</b><br><small style="color:var(--redup)">' + e(k.alamat) + '</small></td>' + bln.map(function (b) { var l = sudahBayar(b, k.id); return '<td class="' + (l ? 'sel-lunas' : 'sel-belum') + '"><span aria-hidden="true">' + (l ? '✓' : '–') + '</span><span class="sr">' + (l ? 'lunas' : 'belum') + '</span></td>'; }).join('') + '<td class="angka ' + (t.length ? 'keluar' : '') + '">' + (t.length ? (nominalKK(k) ? rp(t.length * nominalKK(k)) : t.length + ' bln') : '–') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><th>Terkumpul</th>' + bln.map(function (b) { return '<th class="angka">' + (terkumpulBulan(b) ? rpPendek(terkumpulBulan(b)) : D.kk.filter(function (k) { return sudahBayar(b, k.id); }).length + ' KK') + '</th>'; }).join('') + '<th></th></tr></tfoot></table></div>';
  }
  HAL.iuranPasca = function () {
    gambarIuran();
    $$('[data-tab]').forEach(function (t) { t.addEventListener('click', function () { iuranTab = t.dataset.tab; $$('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x === t); x.setAttribute('aria-pressed', x === t); }); gambarIuran(); }); });
    $('#isiIuran').addEventListener('click', function (ev) {
      var g = ev.target.closest('[data-geser]'), s = ev.target.closest('[data-saring]'), l = ev.target.closest('[data-lunas]');
      if (g) { iuranBulan = geserBulan(iuranBulan, +g.dataset.geser); gambarIuran(); }
      if (s) { iuranSaring = s.dataset.saring; gambarIuran(); }
      if (ev.target.closest('#salinRekapWA')) salinBelumBayar();
      var bm = ev.target.closest('[data-bayar-muka]'); if (bm) formBayarMuka(bm.dataset.bayarMuka);
      if (l) {
        var id = l.dataset.lunas, jadi = !sudahBayar(iuranBulan, id), k = cariKK(id);
        setLunas(iuranBulan, id, jadi); gambarIuran();
        var tb = $('[data-lunas="' + id + '"]'); if (tb) { tb.classList.add('cap'); tb.focus(); }
        toast(jadi ? k.kepala + ' lunas ' + namaBulan(iuranBulan) + ' · masuk kas' : 'Status lunas ' + k.kepala + ' dibatalkan');
      }
    });
  };
  // Bayar sekaligus: melunasi semua bulan yang belum lunas mulai dari bulan tertua yang belum dibayar sampai bulan yang dipilih (bulan berjalan sampai 12 bulan ke depan).
  function formBayarMuka(id) {
    var k = cariKK(id), nom = nominalKK(k), skrg = bulanKey();
    if (!k) return; if (!nom) { toast('Nominal iuran untuk KK ini belum diatur di Pengaturan', 'bahaya'); return; }
    var tung = tunggakan(k), mulai = tung.length ? tung[0] : skrg;
    while (sudahBayar(mulai, id)) mulai = geserBulan(mulai, 1);
    var akhirMaks = geserBulan(skrg, 11), pilihan = [], b = mulai;
    function belumDi(sampai) { var r = [], x = mulai; while (x <= sampai) { if (!sudahBayar(x, id)) r.push(x); x = geserBulan(x, 1); } return r; }
    while (b <= akhirMaks) { pilihan.push(b); b = geserBulan(b, 1); }
    if (!pilihan.length) { toast('Iuran 12 bulan ke depan sudah lunas semua', 'bahaya'); return; }
    var def = pilihan.indexOf(skrg) >= 0 ? skrg : pilihan[0];
    modal('<form id="fMuka" novalidate><div class="modal-kepala"><h2 id="modalJudul">Bayar iuran sekaligus</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<p style="margin:0 0 12px;color:var(--redup)"><b style="color:var(--teks)">' + e(k.kepala) + '</b> · ' + e(labelTarif(k)) + (tung.length ? ' · menunggak ' + tung.length + ' bulan' : '') + '. Semua bulan yang belum lunas dari ' + e(namaBulan(mulai)) + ' sampai bulan yang dipilih dicatat lunas hari ini.</p>' +
      bid('mkSampai', 'Bayar sampai bulan', '<select id="mkSampai" name="sampai">' + pilihan.map(function (m) { var n = belumDi(m).length; return '<option value="' + m + '"' + (m === def ? ' selected' : '') + '>' + (m === skrg ? 'Bulan berjalan · ' : m === akhirMaks ? '12 bulan penuh · ' : '') + e(namaBulan(m)) + ' (' + n + ' bln · ' + rp(n * nom) + ')</option>'; }).join('') + '</select>', 'Pilih bulan terakhir yang ingin dilunasi.') +
      '<p class="petunjuk-logo" style="margin:0">Total dibayar: <b id="mkTotal" class="mono" style="color:var(--teks)"></b></p>' +
      '<div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Catat lunas</button></div></form>', function (m) {
      var f = $('#fMuka', m), total = function () { var n = belumDi(f.sampai.value).length; $('#mkTotal', m).textContent = n + ' bulan · ' + rp(n * nom); };
      total(); f.sampai.addEventListener('change', total);
      f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var daftar = belumDi(f.sampai.value); if (!daftar.length) { tutupModal(); return; }
        daftar.forEach(function (x) { setLunas(x, id, true); });
        tutupModal(); render(); toast(k.kepala + ' lunas ' + daftar.length + ' bulan (' + namaBulan(daftar[0], true) + (daftar.length > 1 ? ' – ' + namaBulan(daftar[daftar.length - 1], true) : '') + ') · ' + rp(daftar.length * nom));
      });
    });
  }
  function teksPengingat(k) {
    var t = tunggakan(k), p = D.pengaturan, wilayah = ('RT ' + p.rt + ' RW ' + p.rw + ' ' + (p.kelurahan || '')).trim();
    var periode = t.map(function (b) { return namaBulan(b); }).join(', ');
    var kurang = nominalKK(k) ? 'sebesar *' + rp(t.length * nominalKK(k)) + '* (' + t.length + ' bulan: ' + periode + ')' : 'untuk periode ' + periode + ' (nominal iuran belum ditetapkan)';
    return 'Assalamu’alaikum warahmatullahi wabarakatuh.\n\nYth. Bapak/Ibu warga ' + wilayah + ',\n\nKami mengingatkan bahwa masih terdapat kekurangan pembayaran iuran lingkungan ' + kurang + '.\n\nPembayaran dapat dilakukan secara manual kepada bendahara RT atau pada pertemuan warga berikutnya.\n\nApabila sudah melakukan pembayaran, mohon konfirmasi kepada bendahara agar pencatatan dapat diperbarui.\n\nTerima kasih atas partisipasi dan kerja sama Bapak/Ibu dalam menjaga lingkungan kita.\n\nWassalamu’alaikum warahmatullahi wabarakatuh.';
  }
  function linkPengingat(k) { return waLink(k.wa, teksPengingat(k)); }
  function salinBelumBayar() {
    var b = iuranBulan, belum = kkBulan(b).filter(function (k) { return !sudahBayar(b, k.id); });
    var teks = '*Iuran ' + namaRT() + ' — ' + namaBulan(b) + '*\nYang belum tercatat bayar (' + belum.length + ' KK):\n' + belum.map(function (k, i) { return (i + 1) + '. ' + k.kepala + ' (' + k.alamat + ')' + (nominalKK(k) ? ' — ' + rp(nominalKK(k)) : ''); }).join('\n') + '\n\n' + D.pengaturan.caraBayar + '\nTerima kasih 🙏';
    salin(teks, 'Daftar disalin. Tempel di grup WA warga.');
  }

  // --- Kas
  var kasSaring = 'semua';
  HAL.kas = function () {
    var b = bulanKey(), km = kasBulan(b);
    return kepalaHal('Kas RT', 'Saldo per hari ini', '<button class="btn btn-garis" data-xls="kas">' + ik('unduh') + 'Excel</button><button class="btn btn-garis" data-saldo-awal>' + ik('dompet') + 'Saldo awal</button><button class="btn" data-kas-baru>' + ik('tambah') + 'Catat transaksi</button>') +
      '<div class="grid grid-4 stagger" style="margin-bottom:16px"><div class="kartu stat"><div class="label"><i>' + ik('dompet') + '</i>Saldo</div><div class="nilai" data-rp data-hitung="' + saldo() + '">0</div></div>' +
      '<div class="kartu stat"><div class="label"><i>' + ik('unduh') + '</i>Masuk ' + BULAN[new Date().getMonth()] + '</div><div class="nilai masuk" data-rp data-hitung="' + km.masuk + '">0</div></div>' +
      '<div class="kartu stat"><div class="label"><i class="aksen">' + ik('unggah') + '</i>Keluar ' + BULAN[new Date().getMonth()] + '</div><div class="nilai keluar" data-rp data-hitung="' + km.keluar + '">0</div></div></div>' +
      kartuKasMeja() + '<section class="kartu" style="margin-bottom:16px"><h2>Arus kas 6 bulan</h2>' + grafikKas(6) + '</section>' +
      '<div class="alat"><div class="chip-grup" role="group" aria-label="Saring jenis">' + [['semua', 'Semua'], ['masuk', 'Pemasukan'], ['keluar', 'Pengeluaran']].map(function (s) { return '<button class="chip" data-kas-saring="' + s[0] + '" aria-pressed="' + (kasSaring === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div></div><div id="daftarKas"></div>';
  };
  function gambarKas() {
    var d = D.kas.filter(function (x) { return kasSaring === 'semua' || x.jenis === kasSaring; }).sort(function (a, b) { return b.tgl.localeCompare(a.tgl); }).slice(0, 80);
    $('#daftarKas').innerHTML = d.length ? '<div class="tabel-wadah"><table><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="angka">Jumlah</th><th><span class="sr">Aksi</span></th></tr></thead><tbody>' + d.map(function (x) {
      return '<tr><td>' + tglPanjang(x.tgl) + '</td><td style="white-space:normal;min-width:180px">' + e(x.ket) + (x.meja ? ' <small style="color:var(--redup)">· uang meja ' + rp(x.meja) + '</small>' : '') + '</td><td><span class="lencana ' + (x.jenis === 'masuk' ? '' : 'aksen') + '">' + e(x.kategori) + '</span></td><td class="angka ' + x.jenis + '"><b>' + (x.jenis === 'masuk' ? '+' : '−') + rp(x.jumlah) + '</b></td><td>' + (x.ref ? '<small style="color:var(--redup)">otomatis</small>' : kasAwal(x) ? '<button class="btn btn-garis btn-kecil btn-ikon" data-ubah-saldo aria-label="Ubah saldo awal">' + ik('sunting') + '</button>' : '<button class="btn btn-garis btn-kecil btn-ikon" data-ubah-kas="' + x.id + '" aria-label="Ubah transaksi ' + e(x.ket) + '">' + ik('sunting') + '</button>') + '</td></tr>';
    }).join('') + '</tbody></table></div>' + (D.kas.length > 80 ? '<p style="color:var(--redup);font-size:13px">Menampilkan 80 transaksi terbaru. Ekspor Excel untuk melihat semua.</p>' : '') : kosong('Belum ada transaksi.', 'kas');
  }
  HAL.kasPasca = function (arg) {
    gambarKas();
    $$('[data-kas-saring]').forEach(function (b) { b.addEventListener('click', function () { kasSaring = b.dataset.kasSaring; $$('[data-kas-saring]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); gambarKas(); }); });
    $('[data-kas-baru]').addEventListener('click', function () { formKas(); });
    $('[data-saldo-awal]').addEventListener('click', formSaldoAwal);
    var ms = $('[data-meja-serah]'); if (ms) ms.addEventListener('click', formSerahMeja);
    $('[data-kocok]').addEventListener('click', formKocok);
    $$('[data-lkgeser]').forEach(function (g) { g.addEventListener('click', function () { kasLaporanBulan = geserBulan(kasLaporanBulan, +g.dataset.lkgeser); render(); }); });
    $('[data-laporan-kas]').addEventListener('click', function () { pratinjauLaporanKas(kasLaporanBulan); });
    $('#daftarKas').addEventListener('click', function (ev) { if (ev.target.closest('[data-ubah-saldo]')) formSaldoAwal(); });
    $('#daftarKas').addEventListener('click', function (ev) { var b = ev.target.closest('[data-ubah-kas]'); if (b) formKas(D.kas.filter(function (x) { return x.id === b.dataset.ubahKas; })[0]); });
    if (arg === 'baru') { history.replaceState(null, '', '#/panel/kas'); formKas(); }
  };
  var kasLaporanBulan = bulanKey();
  var BLN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function tglPendek(t) { var p = String(t || '').split('-'); return p.length === 3 ? p[2] + '-' + BLN_PENDEK[+p[1] - 1] + '-' + p[0].slice(2) : ''; }
  function kartuKasMeja() {
    var jt = mejaJatuhTempo(), ini = mejaBulanIni(), belum = mejaBelum(), bersih = saldo() - belum, lb = kasLaporanBulan;
    return '<div class="grid grid-2" style="margin-bottom:16px"><section class="kartu" id="kartuMeja"><h2>Kas dan uang meja</h2>' +
      (Number(D.pengaturan.iuranMeja) > 0 || belum ? '' : '<p class="petunjuk-logo">Bagian uang meja dari iuran belum diatur. Atur di Pengaturan agar tiap iuran otomatis dibagi ke kas dan uang meja.</p>') +
      '<dl class="rincian-meja"><div><dt>Kas gabungan (sampah, sosial, pembangunan)</dt><dd>' + rp(bersih) + '</dd></div><div><dt>Uang meja untuk diserahkan bulan ini</dt><dd>' + rp(jt) + '</dd></div><div><dt>Uang meja terkumpul bulan ini (untuk bulan depan)</dt><dd>' + rp(ini) + '</dd></div><div><dt>Tuan rumah bulan ini</dt><dd>' + (tuanRumahBulan(bulanKey()) ? e(tuanRumahBulan(bulanKey()).nama) : 'belum dicatat') + '</dd></div><div><dt>Tuan rumah bulan depan (hasil kocokan)</dt><dd>' + (tuanRumahBulan(geserBulan(bulanKey(), 1)) ? e(tuanRumahBulan(geserBulan(bulanKey(), 1)).nama) : 'belum dikocok') + '</dd></div></dl>' +
      '<div class="baris-aksi"><button class="btn" data-meja-serah' + (belum > 0 ? '' : ' disabled') + '>' + ik('cek') + 'Serahkan ke tuan rumah</button><button class="btn btn-garis" data-kocok>' + ik('warga') + 'Catat hasil kocokan</button></div></section>' +
      '<section class="kartu"><h2>Laporan keuangan bulanan</h2><p class="petunjuk-logo">Format: saldo awal, penerimaan, pengeluaran, total saldo, dan rincian dana. Siap cetak A4 dengan kop RT.</p>' +
      '<div class="bulan-nav"><button class="btn btn-garis btn-ikon" data-lkgeser="-1" aria-label="Bulan sebelumnya">' + ik('kiri') + '</button><b aria-live="polite">' + namaBulan(lb) + '</b><button class="btn btn-garis btn-ikon" data-lkgeser="1" aria-label="Bulan berikutnya"' + (lb >= bulanKey() ? ' disabled' : '') + '>' + ik('kanan') + '</button></div>' +
      '<div class="baris-aksi" style="margin-top:12px"><button class="btn" data-laporan-kas>' + ik('cetak') + 'Lihat dan cetak laporan</button></div></section></div>';
  }
  function tuanRumahBulan(b) { return (D.tuanRumah || {})[b] || null; }
  function formKocok() {
    var bulanDepan = geserBulan(bulanKey(), 1), peserta = arisanPeserta();
    var pernah = {}; peserta.forEach(function (k) { if (sudahTuan(k)) pernah[k.id] = sudahTuan(k); });
    var belum = peserta.filter(function (k) { return !pernah[k.id]; });
    if (!peserta.length) { toast('Belum ada KK peserta iuran penuh', 'bahaya'); return; }
    modal('<form id="fKocok" novalidate><div class="modal-kepala"><h2 id="modalJudul">Hasil kocokan tuan rumah</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<p style="margin:0 0 12px;color:var(--redup)">Catat tuan rumah hasil kocokan di akhir kegiatan. Pada pertemuan bulan itu, uang meja yang terkumpul diserahkan kepada tuan rumah tersebut.</p>' +
      '<div class="form-grid">' + bid('kcBulan', 'Untuk bulan', '<input id="kcBulan" name="bulan" type="month" value="' + bulanDepan + '">') + bid('kcKK', 'Tuan rumah', '<select id="kcKK" name="kk">' + peserta.map(function (k) { return '<option value="' + k.id + '">' + e(k.kepala) + ' · ' + e(k.alamat) + (pernah[k.id] ? ' (sudah dapat)' : '') + '</option>'; }).join('') + '</select>') + '</div>' +
      '<p class="petunjuk-logo" style="margin:0">' + (belum.length ? 'Belum pernah jadi tuan rumah (' + belum.length + '): ' + belum.map(function (k) { return e(k.kepala); }).join(', ') + '.' : 'Semua peserta sudah pernah jadi tuan rumah. Putaran baru dimulai.') + '</p>' +
      '<p id="galatKC" role="alert" style="color:var(--bahaya);font-weight:600;margin:8px 0 0"></p><div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Simpan</button></div></form>', function (m) {
      $('#fKocok', m).addEventListener('submit', function (ev) {
        ev.preventDefault();
        var f = ev.target, k = cariKK(f.kk.value), galat = !f.bulan.value ? 'Pilih bulan.' : !k ? 'Pilih tuan rumah.' : '';
        $('#galatKC', f).textContent = galat; if (galat) return;
        D.tuanRumah = D.tuanRumah || {}; D.tuanRumah[f.bulan.value] = { kkId: k.id, nama: 'Bp ' + k.kepala };
        simpan(); tutupModal(); render(); toast('Tuan rumah ' + namaBulan(f.bulan.value) + ': Bp ' + k.kepala);
      });
    });
  }
  function angkaIsian(v) { return Number(String(v || '').replace(/\D/g, '')) || 0; }
  function formSaldoAwal() {
    var ada = D.kas.filter(kasAwal)[0];
    modal('<form id="fSaldoAwal" novalidate><div class="modal-kepala"><h2 id="modalJudul">' + (ada ? 'Ubah saldo awal' : 'Atur saldo awal') + '</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<p style="margin:0 0 12px;color:var(--redup)">Saldo awal adalah uang kas yang sudah ada ketika pencatatan di aplikasi ini dimulai (kas mengendap). Ini bukan pemasukan bulan berjalan, jadi tidak masuk ke angka "Masuk bulan ini". Transaksi lain yang bertanggal lebih awal tetap dihitung.</p>' +
      '<div class="form-grid">' + bid('saTgl', 'Tanggal saldo awal', '<input id="saTgl" name="tgl" type="date" value="' + e(ada ? ada.tgl : bulanKey() + '-01') + '">') + bid('saJml', 'Jumlah saldo awal (Rp)', '<input id="saJml" name="jumlah" inputmode="numeric" value="' + e(ada ? ada.jumlah : '') + '" placeholder="mis. 15545000">') + '</div>' +
      bid('saMeja', 'Termasuk uang meja yang belum diserahkan (Rp)', '<input id="saMeja" name="meja" inputmode="numeric" value="' + e(ada && ada.meja ? ada.meja : '') + '" placeholder="0">', 'Isi bila di dalam saldo awal ada uang meja yang belum diberikan kepada tuan rumah.') +
      bid('saKet', 'Keterangan', '<input id="saKet" name="ket" value="' + e(ada ? ada.ket : 'Saldo awal') + '">') +
      '<p id="galatSA" role="alert" style="color:var(--bahaya);font-weight:600;margin:8px 0 0"></p><div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Simpan</button></div></form>', function (m) {
      $('#fSaldoAwal', m).addEventListener('submit', function (ev) {
        ev.preventDefault();
        var f = ev.target, jml = angkaIsian(f.jumlah.value), meja = angkaIsian(f.meja.value), galat = '';
        if (!f.tgl.value) galat = 'Tanggal wajib diisi.'; else if (!f.jumlah.value.trim()) galat = 'Jumlah saldo awal wajib diisi (isi 0 bila nihil).'; else if (meja > jml) galat = 'Uang meja tidak boleh melebihi saldo awal.';
        $('#galatSA', f).textContent = galat; if (galat) return;
        D.kas = D.kas.filter(function (x) { return !kasAwal(x); });
        D.kas.push({ id: idBaru('ks'), tgl: f.tgl.value, jenis: 'masuk', kategori: 'Saldo awal', ket: f.ket.value.trim() || 'Saldo awal', jumlah: jml, meja: meja });
        simpan(); tutupModal(); render(); toast('Saldo awal disimpan');
      });
    });
  }
  function formSerahMeja() {
    var belum = mejaBelum(), jt = mejaJatuhTempo();
    if (belum <= 0) { toast('Belum ada uang meja yang perlu diserahkan', 'bahaya'); return; }
    var calon = kkAktif().sort(urutAlamat).map(function (k) { return 'Bp ' + k.kepala; });
    modal('<form id="fSerahMeja" novalidate><div class="modal-kepala"><h2 id="modalJudul">Serahkan uang meja</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<p style="margin:0 0 12px;color:var(--redup)">Uang meja belum diserahkan: <b style="color:var(--teks)">' + rp(belum) + '</b>' + (jt ? ' (jatuh tempo bulan ini: ' + rp(jt) + ')' : '') + '. Penyerahan dicatat sebagai pengeluaran kas.</p>' +
      bid('smNama', 'Tuan rumah', '<input id="smNama" name="nama" list="daftarTuan" autocomplete="off" placeholder="mis. Bp Djoko Purwoko" value="' + e((tuanRumahBulan(bulanKey()) || {}).nama || '') + '"><datalist id="daftarTuan">' + calon.map(function (c) { return '<option value="' + e(c) + '">'; }).join('') + '</datalist>') +
      '<div class="form-grid">' + bid('smTgl', 'Tanggal diserahkan', '<input id="smTgl" name="tgl" type="date" value="' + hariIni() + '">') + bid('smJml', 'Jumlah diserahkan (Rp)', '<input id="smJml" name="jumlah" inputmode="numeric" value="' + (jt || belum) + '">') + '</div>' +
      '<p id="galatSM" role="alert" style="color:var(--bahaya);font-weight:600;margin:8px 0 0"></p><div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Catat penyerahan</button></div></form>', function (m) {
      $('#fSerahMeja', m).addEventListener('submit', function (ev) {
        ev.preventDefault();
        var f = ev.target, jml = angkaIsian(f.jumlah.value), nama = f.nama.value.trim(), galat = '';
        if (!nama) galat = 'Isi nama tuan rumah.'; else if (!f.tgl.value) galat = 'Tanggal wajib diisi.'; else if (jml <= 0) galat = 'Jumlah harus lebih dari 0.'; else if (jml > mejaBelum()) galat = 'Melebihi uang meja yang belum diserahkan (' + rp(mejaBelum()) + ').';
        $('#galatSM', f).textContent = galat; if (galat) return;
        D.kas.push({ id: idBaru('ks'), tgl: f.tgl.value, jenis: 'keluar', kategori: 'Uang meja', ket: 'Uang Meja (' + nama + ')', jumlah: jml });
        simpan(); tutupModal(); render(); toast('Uang meja diserahkan kepada ' + nama);
      });
    });
  }
  function htmlLaporanKas(b) {
    var p = D.pengaturan, awalB = b + '-01', akhirB = akhirBulan(b), thn = b.slice(0, 4), namaB = BULAN[+b.slice(5) - 1];
    var bulanIni = D.kas.filter(function (x) { return x.tgl.slice(0, 7) === b; }), urut = function (a, c) { return a.tgl.localeCompare(c.tgl); };
    var awalSaldo = saldo(hariSebelum(awalB)) + bulanIni.filter(kasAwal).reduce(function (s, x) { return s + x.jumlah; }, 0);
    var masuk = bulanIni.filter(function (x) { return x.jenis === 'masuk' && !kasAwal(x); }).sort(urut), keluar = bulanIni.filter(function (x) { return x.jenis === 'keluar'; }).sort(urut);
    var barisM = [], grup = {};
    masuk.forEach(function (x) {
      if (x.ref && /^iuran:/.test(x.ref)) { var g = grup[x.tgl]; if (!g) { g = grup[x.tgl] = { tgl: x.tgl, ids: {}, n: 0, jumlah: 0 }; barisM.push(g); } g.ids[x.ref.split(':')[2]] = 1; g.n = Object.keys(g.ids).length; g.jumlah += x.jumlah; }
      else barisM.push({ tgl: x.tgl, ket: x.ket, jumlah: x.jumlah });
    });
    barisM.forEach(function (r) { if (!r.ket) r.ket = 'Iuran warga (' + r.n + ' KK)'; });
    var jM = barisM.reduce(function (s, r) { return s + r.jumlah; }, 0), jK = keluar.reduce(function (s, x) { return s + x.jumlah; }, 0), sisa = jM - jK, akhir = awalSaldo + sisa, meja = mejaBelum(akhirB), kasGab = akhir - meja;
    var kt = ketuaRT(), namaKetua = kt && terisi(kt.nama) ? kt.nama : '……………………………', bd = D.pengurus.filter(function (x) { return /bendahara/i.test(x.jabatan); })[0], namaBd = bd && terisi(bd.nama) ? bd.nama : '……………………………';
    var kota = String(p.kota || '').replace(/^(kota|kabupaten|kab\.)\s+/i, '');
    var kiri = function (t) { return '<td style="text-align:left">' + t + '</td>'; }, ang = function (v) { return '<td class="r">' + (v === '' ? '' : rp(v)) + '</td>'; }, kosongS = '<td></td>';
    var tabel = '<table class="lap lapkas"><thead><tr><th style="width:6%">NO</th><th style="width:13%">TANGGAL</th><th>KETERANGAN</th><th style="width:17%">MASUK</th><th style="width:17%">KELUAR</th><th style="width:17%">SALDO</th></tr></thead><tbody>' +
      '<tr class="tebal"><td>1.</td><td>' + tglPendek(awalB) + '</td>' + kiri('Saldo Awal Bulan ' + e(namaB)) + kosongS + kosongS + ang(awalSaldo) + '</tr>' +
      '<tr class="tebal"><td>2.</td><td></td>' + kiri('Penerimaan Kas') + kosongS + kosongS + kosongS + '</tr>' +
      (barisM.length ? barisM.map(function (r, i) { return '<tr><td></td><td>' + tglPendek(r.tgl) + '</td>' + kiri((i + 1) + '. ' + e(r.ket)) + ang(r.jumlah) + kosongS + kosongS + '</tr>'; }).join('') : '<tr><td></td><td></td>' + kiri('(nihil)') + kosongS + kosongS + kosongS + '</tr>') +
      '<tr class="tebal"><td></td><td></td>' + kiri('JUMLAH') + ang(jM) + kosongS + kosongS + '</tr>' +
      '<tr class="tebal"><td>3.</td><td></td>' + kiri('Pengeluaran Kas') + kosongS + kosongS + kosongS + '</tr>' +
      (keluar.length ? keluar.map(function (x, i) { return '<tr><td></td><td>' + tglPendek(x.tgl) + '</td>' + kiri((i + 1) + '. ' + e(x.ket)) + kosongS + ang(x.jumlah) + kosongS + '</tr>'; }).join('') : '<tr><td></td><td></td>' + kiri('(nihil)') + kosongS + kosongS + kosongS + '</tr>') +
      '<tr class="tebal"><td></td><td></td>' + kiri('JUMLAH') + kosongS + ang(jK) + kosongS + '</tr>' +
      '<tr><td></td><td></td>' + kiri('Sisa saldo bulan ini (penerimaan − pengeluaran)') + kosongS + kosongS + ang(sisa) + '</tr>' +
      '<tr class="tebal"><td>4.</td><td>' + tglPendek(akhirB) + '</td>' + kiri('Total Saldo Bulan ' + e(namaB)) + kosongS + kosongS + ang(akhir) + '</tr></tbody></table>';
    var pos = { meja: 0, sosial: 0, sampah: 0, pemeliharaan: 0, wajib: 0, belum: 0 }, jIuran = 0;
    masuk.forEach(function (x) {
      if (!(x.ref && /^iuran:/.test(x.ref))) return;
      var bg = x.bagian || { meja: x.meja || 0 }, tot = 0; jIuran += x.jumlah;
      ['meja', 'sosial', 'sampah', 'pemeliharaan', 'wajib'].forEach(function (n) { var v = Number(bg[n]) || 0; pos[n] += v; tot += v; });
      pos.belum += Math.max(0, x.jumlah - tot);
    });
    var namaPos = [['meja', 'Uang meja (untuk tuan rumah)'], ['sosial', 'Sosial'], ['sampah', 'Sampah'], ['pemeliharaan', 'Pemeliharaan'], ['wajib', 'Iuran wajib'], ['belum', 'Belum dibagi (pembagian belum diatur)']];
    var bagi = jIuran ? '<p style="margin:12px 0 6px;font-weight:bold;text-align:left">Pembagian iuran yang terkumpul bulan ini</p><table class="lap lapkas" style="width:70%"><tbody>' + namaPos.filter(function (n) { return pos[n[0]] > 0; }).map(function (n, i) { return '<tr><td style="width:8%">' + (i + 1) + '.</td>' + kiri(n[1]) + ang(pos[n[0]]) + '</tr>'; }).join('') + '<tr class="tebal"><td></td>' + kiri('Jumlah iuran') + ang(jIuran) + '</tr></tbody></table>' : '';
    var thI = tuanRumahBulan(b), thD = tuanRumahBulan(geserBulan(b, 1));
    var catatTuan = (thI || thD) ? '<p style="margin:10px 0 0;text-align:left">' + (thI ? 'Tuan rumah bulan ' + e(namaB) + ': ' + e(thI.nama) + '. ' : '') + (thD ? 'Tuan rumah bulan berikutnya: ' + e(thD.nama) + '.' : '') + '</p>' : '';
    var rincian = '<p style="margin:12px 0 6px;font-weight:bold;text-align:left">Rincian dana</p><table class="lap lapkas" style="width:70%"><tbody>' +
      '<tr><td style="width:8%">1.</td>' + kiri('Kas gabungan (sampah, sosial, pembangunan)') + ang(kasGab) + '</tr><tr><td>2.</td>' + kiri('Uang meja belum diserahkan') + ang(meja) + '</tr><tr class="tebal"><td></td>' + kiri('Jumlah') + ang(akhir) + '</tr></tbody></table>' + bagi + catatTuan;
    return '<div class="surat laporan">' + htmlKop() + '<h3>LAPORAN KEUANGAN RT ' + e(p.rt) + ' RW ' + e(p.rw) + ' TAHUN ' + e(thn) + '</h3><div class="nomor">Bulan ' + e(namaB) + '</div>' +
      '<div style="margin-top:10px">' + tabel + '</div>' + rincian +
      '<div class="ttd"><div>Bendahara<div class="ruang"></div><b><u>' + e(namaBd) + '</u></b></div><div>' + e(kota) + ', ' + e(tglPanjang(hariIni())) + '<br>Ketua RT ' + e(p.rt) + '<div class="ruang"></div><b><u>' + e(namaKetua) + '</u></b></div></div></div>';
  }
  function pratinjauLaporanKas(b) {
    var bd = D.pengurus.filter(function (x) { return /bendahara/i.test(x.jabatan); })[0], kurang = dataSuratKurang().slice(); if (!bd || !terisi(bd.nama)) kurang.push('Nama Bendahara');
    modal('<div class="modal-kepala"><div><h2 id="modalJudul">Laporan keuangan</h2><p class="mono" style="margin:4px 0 0;color:var(--redup)">' + e(namaBulan(b)) + '</p></div><button class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      (kurang.length ? '<p class="peringatan-surat" role="status"><b>Data belum dilengkapi di Pengaturan:</b> ' + kurang.join(', ') + '. Bagian ini dikosongkan pada laporan. <a href="#/panel/pengaturan" data-tutup>Buka Pengaturan</a></p>' : '') +
      '<div class="pratinjau-surat">' + htmlLaporanKas(b) + '</div>' +
      '<div class="modal-kaki"><button class="btn btn-garis" data-tutup>Tutup</button><button class="btn" data-cetak>' + ik('cetak') + 'Cetak / simpan PDF</button></div>', function (m) {
      $('[data-cetak]', m).addEventListener('click', function () { $('#cetak').innerHTML = htmlLaporanKas(b); window.print(); });
    });
  }
  var KATEGORI = { masuk: ['Iuran', 'Donasi', 'Sewa fasilitas', 'Saldo awal', 'Lainnya'], keluar: ['Uang meja', 'Kebersihan', 'Keamanan', 'Listrik', 'Perbaikan', 'Sosial', 'Kegiatan', 'Administrasi', 'Lainnya'] };
  function formKas(x) {
    var baru = !x; x = x || { jenis: 'keluar', tgl: hariIni(), kategori: 'Kebersihan' };
    modal('<form id="fKas"><div class="modal-kepala"><h2 id="modalJudul">' + (baru ? 'Catat transaksi' : 'Ubah transaksi') + '</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<div class="chip-grup" role="radiogroup" aria-label="Jenis transaksi" style="margin-bottom:14px">' + ['masuk', 'keluar'].map(function (j) { return '<button type="button" class="chip" data-jenis="' + j + '" role="radio" aria-checked="' + (x.jenis === j) + '" aria-pressed="' + (x.jenis === j) + '">' + (j === 'masuk' ? 'Pemasukan' : 'Pengeluaran') + '</button>'; }).join('') + '</div>' +
      '<div class="form-grid">' + bid('kJml', 'Jumlah (Rp)', '<input id="kJml" name="jumlah" inputmode="numeric" required value="' + (x.jumlah ? Number(x.jumlah).toLocaleString('id-ID') : '') + '" placeholder="50.000">') +
      bid('kTgl', 'Tanggal', '<input id="kTgl" name="tgl" type="date" required value="' + e(x.tgl) + '">') +
      bid('kKat', 'Kategori', '<select id="kKat" name="kategori"></select>') + '</div>' +
      bid('kKet', 'Keterangan', '<input id="kKet" name="ket" required value="' + e(x.ket) + '" placeholder="mis. Honor petugas sampah">') +
      '<p id="galatKas" role="alert" style="color:var(--bahaya);font-weight:600;margin:0"></p>' +
      '<div class="modal-kaki">' + (baru ? '' : '<button type="button" class="btn btn-hapus kiri" data-hapus>Hapus</button>') + '<button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Simpan</button></div></form>', function (m) {
      var jenis = x.jenis, sel = $('#kKat', m);
      function isiKat() { sel.innerHTML = opsi(KATEGORI[jenis], x.kategori); }
      isiKat();
      $$('[data-jenis]', m).forEach(function (b) { b.addEventListener('click', function () { jenis = b.dataset.jenis; $$('[data-jenis]', m).forEach(function (y) { y.setAttribute('aria-checked', y === b); y.setAttribute('aria-pressed', y === b); }); isiKat(); }); });
      var jml = $('#kJml', m);
      jml.addEventListener('input', function () { var v = this.value.replace(/\D/g, ''); this.value = v ? Number(v).toLocaleString('id-ID') : ''; });
      if (!baru) $('[data-hapus]', m).addEventListener('click', function () { D.kas = D.kas.filter(function (y) { return y !== x; }); simpan(); tutupModal(); render(); toast('Transaksi dihapus'); });
      $('#fKas', m).addEventListener('submit', function (ev) {
        ev.preventDefault(); var f = ev.target, n = Number(f.jumlah.value.replace(/\D/g, ''));
        if (!n) { $('#galatKas', m).textContent = 'Jumlah harus lebih dari 0.'; jml.focus(); return; }
        if (!f.ket.value.trim()) { $('#galatKas', m).textContent = 'Keterangan wajib diisi.'; f.ket.focus(); return; }
        var data = { jenis: jenis, jumlah: n, tgl: f.tgl.value || hariIni(), kategori: f.kategori.value, ket: f.ket.value.trim() };
        if (baru) { data.id = idBaru('ks'); D.kas.push(data); } else Object.assign(x, data);
        simpan(); tutupModal(); render(); toast((jenis === 'masuk' ? 'Pemasukan ' : 'Pengeluaran ') + rp(n) + ' dicatat');
      });
    });
  }

  // --- Info (pengumuman & agenda)
  HAL.info = function () {
    var peng = pengumumanUrut(), ag = D.info.filter(function (i) { return i.jenis === 'agenda'; }).sort(function (a, b) { var h = hariIni(), ka = a.tgl + (a.jam || ''), kb = b.tgl + (b.jam || ''), la = a.tgl < h, lb = b.tgl < h; return la !== lb ? (la ? 1 : -1) : la ? kb.localeCompare(ka) : ka.localeCompare(kb); });
    return kepalaHal('Pengumuman & agenda', 'Tampil di halaman publik warga', '<a class="btn btn-garis" href="#/" target="_blank" rel="noopener">Lihat halaman publik</a><button class="btn" data-info-baru>' + ik('tambah') + 'Buat baru</button>') +
      '<div class="grid grid-2" style="align-items:start"><section><h2 style="font-size:18px;margin-bottom:12px">Pengumuman</h2><div class="tumpuk stagger">' + (peng.length ? peng.map(function (i) { return kartuInfo(i, true); }).join('') : kosong('Belum ada pengumuman.', 'info')) + '</div></section>' +
      '<section><h2 style="font-size:18px;margin-bottom:12px">Agenda</h2><div class="tumpuk stagger">' + (ag.length ? ag.map(function (i) { return kartuInfo(i, true); }).join('') : kosong('Belum ada agenda.', 'kalender')) + '</div></section></div>' + kartuGaleri();
  };
  HAL.infoPasca = function (arg) {
    pasangBagikan();
    $('[data-info-baru]').addEventListener('click', function () { formInfo(); });
    $('#isi').addEventListener('click', infoKlik);
    $('[data-foto-baru]').addEventListener('click', formFoto);
    $$('[data-hapus-foto]').forEach(function (b) { b.addEventListener('click', function () { hapusFoto(b.dataset.hapusFoto); }); });
    if (arg === 'baru') { history.replaceState(null, '', '#/panel/info'); formInfo(); }
  };
  // ----- Galeri kegiatan (foto diunggah ke penyimpanan cloud; metadata di D.galeri) -----
  function kartuGaleri() {
    var f = (D.galeri || []).slice().sort(function (a, b) { return String(b.tgl).localeCompare(String(a.tgl)); });
    return '<section class="kartu" id="kartuGaleri" style="margin-top:20px"><div class="judul-baris"><h2>Galeri kegiatan</h2><button class="btn" data-foto-baru>' + ik('tambah') + 'Tambah foto</button></div>' +
      '<p class="petunjuk-logo">Foto kegiatan yang sudah dilaksanakan tampil di halaman publik. Foto dikecilkan otomatis sebelum diunggah.</p>' +
      (f.length ? '<div class="galeri-admin">' + f.map(function (x) { return '<figure class="galeri-adm"><img src="' + e(urlFoto(x.path)) + '" alt="' + e(x.judul) + '" loading="lazy"><figcaption><b>' + e(x.judul) + '</b><small>' + e(tglPanjang(x.tgl)) + (x.ket ? ' · ' + e(x.ket) : '') + '</small><button class="btn btn-hapus btn-kecil" data-hapus-foto="' + x.id + '">Hapus</button></figcaption></figure>'; }).join('') + '</div>' : kosong('Belum ada foto kegiatan.', 'info')) + '</section>';
  }
  function kecilkanFoto(file, maks) {
    return new Promise(function (ok, gagal) {
      var fr = new FileReader();
      fr.onerror = function () { gagal(new Error('Foto tidak dapat dibaca')); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { gagal(new Error('Foto tidak dapat dibaca')); };
        im.onload = function () {
          var r = Math.min(1, maks / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'), g;
          c.width = Math.max(1, Math.round(im.naturalWidth * r)); c.height = Math.max(1, Math.round(im.naturalHeight * r));
          g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          c.toBlob(function (b) { if (b) ok(b); else gagal(new Error('Foto gagal diproses')); }, 'image/jpeg', 0.82);
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function formFoto() {
    if (!window.RTCloud || !window.RTCloud.tersambung()) { toast('Unggah foto butuh perangkat yang sudah masuk sebagai pengurus dan terhubung internet', 'bahaya'); return; }
    modal('<form id="fFoto" novalidate><div class="modal-kepala"><h2 id="modalJudul">Tambah foto kegiatan</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      bid('ftBerkas', 'Foto (maksimal 10 foto sekali unggah)', '<input id="ftBerkas" type="file" accept="image/jpeg,image/png,image/webp" multiple>') + '<div id="ftPratinjau" class="galeri-pratinjau"></div>' +
      bid('ftJudul', 'Nama kegiatan', '<input id="ftJudul" name="judul" autocomplete="off" placeholder="mis. Kerja bakti lingkungan">') +
      '<div class="form-grid">' + bid('ftTgl', 'Tanggal kegiatan', '<input id="ftTgl" name="tgl" type="date" value="' + hariIni() + '">') + bid('ftKet', 'Keterangan (opsional)', '<input id="ftKet" name="ket" autocomplete="off">') + '</div>' +
      '<p id="galatFT" role="alert" style="color:var(--bahaya);font-weight:600;margin:8px 0 0"></p><div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit" id="ftKirim">' + ik('unggah') + 'Unggah</button></div></form>', function (m) {
      var f = $('#fFoto', m), berkas = $('#ftBerkas', m);
      berkas.addEventListener('change', function () {
        var daftar = Array.prototype.slice.call(berkas.files || []); $('#ftPratinjau', m).innerHTML = daftar.slice(0, 10).map(function (x) { return '<img src="' + URL.createObjectURL(x) + '" alt="">'; }).join('');
        $('#galatFT', m).textContent = daftar.length > 10 ? 'Maksimal 10 foto sekali unggah.' : '';
      });
      f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var daftar = Array.prototype.slice.call(berkas.files || []), judul = f.judul.value.trim(), galat = '';
        if (!daftar.length) galat = 'Pilih minimal satu foto.'; else if (daftar.length > 10) galat = 'Maksimal 10 foto sekali unggah.'; else if (!judul) galat = 'Isi nama kegiatan.'; else if (!f.tgl.value) galat = 'Tanggal kegiatan wajib diisi.';
        else if (daftar.some(function (x) { return !/^image\/(jpeg|png|webp)$/.test(x.type); })) galat = 'Hanya foto JPG, PNG, atau WebP.';
        $('#galatFT', m).textContent = galat; if (galat) return;
        var tombol = $('#ftKirim', m), ok = 0; tombol.disabled = true;
        daftar.reduce(function (p, file, i) {
          return p.then(function () {
            tombol.textContent = 'Mengunggah ' + (i + 1) + '/' + daftar.length + '…';
            return kecilkanFoto(file, 1280).then(function (blob) {
              var path = 'kegiatan/' + f.tgl.value + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.jpg';
              return window.RTCloud.unggah(blob, path).then(function () { D.galeri.push({ id: idBaru('gl'), tgl: f.tgl.value, judul: judul, ket: f.ket.value.trim(), path: path }); ok++; });
            });
          });
        }, Promise.resolve()).then(function () {
          simpan(); tutupModal(); render(); toast(ok + ' foto kegiatan ditambahkan');
        }, function (er) {
          if (ok) { simpan(); render(); }
          tombol.disabled = false; tombol.textContent = 'Unggah'; $('#galatFT', m).textContent = (ok ? ok + ' foto berhasil, sisanya gagal: ' : 'Gagal mengunggah: ') + (er && er.message || 'periksa koneksi internet') + '.';
        });
      });
    });
  }
  function hapusFoto(id) {
    var x = D.galeri.filter(function (g) { return g.id === id; })[0]; if (!x) return;
    konfirmasi('Hapus foto ini?', 'Foto "' + x.judul + '" dihapus dari galeri publik dan dari penyimpanan.', 'Hapus', function () {
      var selesai = function () { D.galeri = D.galeri.filter(function (g) { return g.id !== id; }); simpan(); render(); toast('Foto dihapus'); };
      if (window.RTCloud && window.RTCloud.tersambung()) window.RTCloud.hapus(x.path).then(selesai, function () { toast('Foto belum terhapus dari penyimpanan, coba lagi saat terhubung internet', 'bahaya'); }); else selesai();
    });
  }
  function infoKlik(ev) {
    var u = ev.target.closest('[data-ubah-info]'), h = ev.target.closest('[data-hapus-info]');
    if (u) formInfo(D.info.filter(function (i) { return i.id === u.dataset.ubahInfo; })[0]);
    if (h) { var i = D.info.filter(function (x) { return x.id === h.dataset.hapusInfo; })[0]; konfirmasi('Hapus "' + i.judul + '"?', 'Informasi ini akan hilang dari halaman publik.', 'Hapus', function () { D.info = D.info.filter(function (x) { return x !== i; }); simpan(); render(); toast('Dihapus'); }); }
  }
  function teksBagikan(i) {
    return '📢 *' + i.judul + '*\n' + namaRT() + ' · Kel. ' + D.pengaturan.kelurahan + '\n\n' + i.isi + '\n\n🗓️ ' + tglHari(i.tgl) + (i.jam ? '\n⏰ ' + i.jam + ' WIB' : '') + (i.tempat ? '\n📍 ' + i.tempat : '') + '\n\nTerima kasih. — Pengurus ' + namaRT();
  }
  function pasangBagikan() {
    $$('[data-bagikan]').forEach(function (b) { b.addEventListener('click', function () { var i = D.info.filter(function (x) { return x.id === b.dataset.bagikan; })[0]; window.open('https://wa.me/?text=' + encodeURIComponent(teksBagikan(i)), '_blank', 'noopener'); }); });
  }
  function formInfo(i) {
    var baru = !i; i = i || { jenis: 'pengumuman', tgl: hariIni() };
    modal('<form id="fInfo"><div class="modal-kepala"><h2 id="modalJudul">' + (baru ? 'Buat pengumuman / agenda' : 'Ubah informasi') + '</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<div class="form-grid">' + bid('iJenis', 'Jenis', '<select id="iJenis" name="jenis"><option value="pengumuman"' + (i.jenis === 'pengumuman' ? ' selected' : '') + '>Pengumuman</option><option value="agenda"' + (i.jenis === 'agenda' ? ' selected' : '') + '>Agenda / kegiatan</option></select>') +
      bid('iTgl', 'Tanggal', '<input id="iTgl" type="date" name="tgl" required value="' + e(i.tgl) + '">') + '</div>' +
      bid('iJudul', 'Judul', '<input id="iJudul" name="judul" required maxlength="90" value="' + e(i.judul) + '">') +
      bid('iIsi', 'Isi', '<textarea id="iIsi" name="isi" required>' + e(i.isi) + '</textarea>') +
      '<div class="form-grid">' + bid('iJam', 'Jam (opsional)', '<input id="iJam" type="time" name="jam" value="' + e(i.jam) + '">') + bid('iTempat', 'Tempat (opsional)', '<input id="iTempat" name="tempat" value="' + e(i.tempat) + '">') + '</div>' +
      '<label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" name="sematkan" style="width:20px;min-height:20px"' + (i.sematkan ? ' checked' : '') + '> Sematkan di paling atas</label>' +
      '<div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Simpan</button></div></form>', function (m) {
      $('#fInfo', m).addEventListener('submit', function (ev) {
        ev.preventDefault(); var f = ev.target;
        if (!f.judul.value.trim() || !f.isi.value.trim()) { (f.judul.value.trim() ? f.isi : f.judul).focus(); toast('Judul dan isi wajib diisi', 'bahaya'); return; }
        var data = { jenis: f.jenis.value, tgl: f.tgl.value || hariIni(), judul: f.judul.value.trim(), isi: f.isi.value.trim(), jam: f.jam.value, tempat: f.tempat.value.trim(), sematkan: f.sematkan.checked };
        if (baru) { data.id = idBaru('in'); D.info.push(data); } else Object.assign(i, data);
        simpan(); tutupModal(); render(); toast('Tersimpan & tampil di halaman publik');
      });
    });
  }

  // --- Surat pengantar
  var KEPERLUAN = ['Pembuatan / perpanjangan KTP', 'Pembuatan / perubahan KK', 'Pengurusan SKCK', 'Surat keterangan domisili', 'Surat keterangan tidak mampu (SKTM)', 'Pengantar nikah', 'Pindah domisili', 'Pengurusan akta kelahiran', 'Lainnya'];
  function semuaOrang() { var o = []; kkAktif().forEach(function (k) { k.anggota.forEach(function (a, j) { if (!aktifA(a)) return; o.push({ kk: k, a: a, kunci: k.id + ':' + j }); }); }); return o; }
  HAL.surat = function () {
    var org = semuaOrang();
    return kepalaHal('Surat pengantar', 'Nomor otomatis · siap cetak A4 dengan kop RT') +
      '<div class="grid grid-2" style="align-items:start"><form class="kartu" id="fSurat"><h2>Buat surat</h2>' +
      bid('sWarga', 'Pilih warga', '<select id="sWarga"><option value="">— ketik/isi manual —</option>' + org.map(function (o) { return '<option value="' + o.kunci + '">' + e(o.a.nama) + ' · ' + e(o.kk.alamat) + '</option>'; }).join('') + '</select>', 'Data terisi otomatis dari data warga') +
      '<div class="form-grid">' + bid('sNama', 'Nama', '<input id="sNama" name="nama" required>') + bid('sNik', 'NIK', '<input id="sNik" name="nik" inputmode="numeric" maxlength="16">') +
      bid('sTempat', 'Tempat lahir', '<input id="sTempat" name="tempatLahir">') + bid('sTgl', 'Tanggal lahir', '<input id="sTgl" type="date" name="tglLahir">') +
      bid('sJk', 'Jenis kelamin', '<select id="sJk" name="jk"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>') + bid('sAgama', 'Agama', '<select id="sAgama" name="agama">' + opsi(AGAMA, 'Islam') + '</select>') +
      bid('sKawin', 'Status kawin', '<select id="sKawin" name="kawin">' + opsi(KAWIN, 'Kawin') + '</select>') + bid('sKerja', 'Pekerjaan', '<input id="sKerja" name="pekerjaan">') + '</div>' +
      bid('sAlamat', 'Alamat', '<input id="sAlamat" name="alamat">') +
      bid('sPerlu', 'Keperluan', '<select id="sPerlu" name="keperluan">' + opsi(KEPERLUAN) + '</select>') +
      bid('sKet', 'Keterangan tambahan', '<textarea id="sKet" name="ket" placeholder="mis. Untuk melamar pekerjaan"></textarea>') +
      '<p style="color:var(--redup);font-size:13px;margin:0 0 12px">Nomor berikutnya: <b class="mono" style="color:var(--teks)">' + nomorBerikut() + '</b> <button type="button" class="btn btn-garis btn-kecil" data-atur-nomor>Atur nomor</button></p>' +
      '<button class="btn" type="submit" style="width:100%">' + ik('surat') + 'Buat & pratinjau surat</button></form>' +
      '<section class="kartu"><h2>Riwayat surat <span class="lencana netral">' + D.surat.length + '</span></h2>' + (D.surat.length ? '<ul class="daftar stagger">' + D.surat.slice().reverse().map(function (s) { return '<li><span class="avatar">' + ik('surat').replace('<svg', '<svg width="20" height="20" style="fill:none;stroke:currentColor;stroke-width:1.9"') + '</span><div class="utama-baris"><b>' + e(s.nama) + '</b><small><span class="mono">' + e(s.no) + '</span> · ' + e(s.keperluan) + '</small></div><button class="btn btn-garis btn-kecil" data-cetak-ulang="' + s.id + '">' + ik('cetak') + 'Buka</button></li>'; }).join('') + '</ul>' : kosong('Belum ada surat dibuat.', 'surat')) + '</section></div>';
  };
  function nomorBerikut() { var th = new Date().getFullYear(), u = D.nomorSurat.tahun === th ? D.nomorSurat.urut + 1 : 1; return String(u).padStart(3, '0') + '/RT' + D.pengaturan.rt + '/RW' + D.pengaturan.rw + '/' + ROMAWI[new Date().getMonth()] + '/' + th; }
  function urutBerikut() { var th = new Date().getFullYear(); return D.nomorSurat.tahun === th ? D.nomorSurat.urut + 1 : 1; }
  function formNomorSurat() {
    var th = new Date().getFullYear(), pakai = {};
    D.surat.forEach(function (x) { var p = String(x.no || '').split('/'); if (p[p.length - 1] === String(th)) pakai[parseInt(p[0], 10)] = x.no; });
    var maks = Object.keys(pakai).reduce(function (m, n) { return Math.max(m, +n); }, 0);
    modal('<form id="fNomor" novalidate><div class="modal-kepala"><h2 id="modalJudul">Atur nomor surat</h2><button type="button" class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' +
      '<p style="margin:0 0 12px;color:var(--redup)">Isi nomor urut untuk surat yang akan dibuat berikutnya, misalnya bila surat berjalan sudah bernomor besar. Surat sesudahnya otomatis bertambah satu. Nomor yang sudah dipakai di aplikasi ini tidak bisa dipakai lagi.</p>' +
      bid('nsUrut', 'Nomor urut berikutnya', '<input id="nsUrut" name="urut" inputmode="numeric" value="' + urutBerikut() + '">', maks ? 'Nomor tertinggi yang tercatat di aplikasi tahun ini: ' + maks + '.' : 'Belum ada surat yang dibuat di aplikasi tahun ' + th + '.') +
      '<p class="petunjuk-logo" style="margin:0">Contoh hasil: <b class="mono" id="contohNomor"></b></p>' +
      '<p id="galatNS" role="alert" style="color:var(--bahaya);font-weight:600;margin:8px 0 0"></p><div class="modal-kaki"><button type="button" class="btn btn-garis" data-tutup>Batal</button><button class="btn" type="submit">' + ik('cek') + 'Simpan</button></div></form>', function (m) {
      var f = $('#fNomor', m), contoh = function () { var n = parseInt(f.urut.value, 10); return (n > 0 ? String(n).padStart(3, '0') : '…') + '/RT' + D.pengaturan.rt + '/RW' + D.pengaturan.rw + '/' + ROMAWI[new Date().getMonth()] + '/' + th; };
      $('#contohNomor', m).textContent = contoh(); f.urut.addEventListener('input', function () { $('#contohNomor', m).textContent = contoh(); });
      f.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var n = parseInt(f.urut.value, 10), galat = !(n > 0) || !/^\d+$/.test(f.urut.value.trim()) ? 'Isi nomor urut berupa angka lebih dari 0.' : pakai[n] ? 'Nomor ' + pakai[n] + ' sudah dipakai.' : '';
        $('#galatNS', f).textContent = galat; if (galat) return;
        D.nomorSurat = { tahun: th, urut: n - 1 }; simpan(); tutupModal(); render(); toast('Nomor surat berikutnya: ' + nomorBerikut().split('/')[0]);
      });
    });
  }
  HAL.suratPasca = function () {
    var f = $('#fSurat'), org = semuaOrang();
    $('[data-atur-nomor]').addEventListener('click', formNomorSurat);
    $('#sWarga').addEventListener('change', function () {
      var o = org.filter(function (x) { return x.kunci === this.value; }, this)[0]; if (!o) return;
      ['nama', 'nik', 'tempatLahir', 'tglLahir', 'jk', 'agama', 'kawin', 'pekerjaan'].forEach(function (k) { if (f[k]) f[k].value = o.a[k] || ''; });
      f.alamat.value = o.kk.alamat + ', ' + namaRT() + ', Kel. ' + D.pengaturan.kelurahan + ', Kec. ' + D.pengaturan.kecamatan + ', ' + D.pengaturan.kota;
      $$('input,select', f).forEach(function (x) { if (x.value && x.id !== 'sWarga') { x.classList.remove('cap'); void x.offsetWidth; x.classList.add('cap'); } });
    });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!f.nama.value.trim()) { f.nama.focus(); toast('Nama wajib diisi', 'bahaya'); return; }
      var th = new Date().getFullYear();
      if (D.nomorSurat.tahun !== th) D.nomorSurat = { tahun: th, urut: 0 };
      var s = { id: idBaru('sr'), no: nomorBerikut(), tgl: hariIni() };
      ['nama', 'nik', 'tempatLahir', 'tglLahir', 'jk', 'agama', 'kawin', 'pekerjaan', 'alamat', 'keperluan', 'ket'].forEach(function (k) { s[k] = f[k].value.trim(); });
      D.nomorSurat.urut++; D.surat.push(s); simpan(); render(); pratinjauSurat(s); toast('Surat ' + s.no + ' dibuat');
    });
    $('#isi').addEventListener('click', function (ev) { var b = ev.target.closest('[data-cetak-ulang]'); if (b) pratinjauSurat(D.surat.filter(function (s) { return s.id === b.dataset.cetakUlang; })[0]); });
  };
  // Placeholder bawaan untuk data yang belum diisi di Pengaturan. Placeholder tidak pernah dicetak pada surat.
  var PH_KETUA = '[ISI: nama Ketua RT]', PH_ALAMAT = '[ISI: alamat sekretariat RT]';
  function terisi(v) { v = String(v || '').trim(); return v !== '' && !/^\[ISI/i.test(v); }
  function ketuaRT() { return D.pengurus.filter(function (x) { return /ketua\s*rt/i.test(x.jabatan); })[0] || D.pengurus.filter(function (x) { return /ketua/i.test(x.jabatan); })[0] || null; }
  function dataSuratKurang() { var k = ketuaRT(), r = []; if (!k || !terisi(k.nama)) r.push('Nama Ketua RT'); if (!terisi(D.pengaturan.alamat)) r.push('Alamat sekretariat RT'); return r; }
  function logoKop() { var l = D.pengaturan.logo; return /^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(l || '') ? l : ''; }
  function htmlSurat(s) {
    var p = D.pengaturan, kt = ketuaRT(), namaKetua = kt && terisi(kt.nama) ? kt.nama : '……………………………', logo = logoKop(), huruf = function (v) { return e(String(v || '').toUpperCase()); };
    var baris = [['Nama', s.nama], ['NIK', s.nik], ['Tempat/Tgl. Lahir', (s.tempatLahir || '-') + ', ' + tglPanjang(s.tglLahir)], ['Jenis Kelamin', s.jk === 'P' ? 'Perempuan' : 'Laki-laki'], ['Agama', s.agama], ['Status Perkawinan', s.kawin], ['Pekerjaan', s.pekerjaan], ['Alamat', s.alamat]];
    return '<div class="surat"><div class="kop">' + (logo ? '<img class="kop-logo" src="' + e(logo) + '" alt="Logo">' : '') + '<div class="kop-teks"><div class="k1">PEMERINTAH ' + huruf(p.kota) + '</div><div class="k2">KECAMATAN ' + huruf(p.kecamatan) + '</div><div class="k2">KELURAHAN ' + huruf(p.kelurahan) + '</div><div class="k2">RT. ' + e(p.rt) + ' / RW. ' + e(p.rw) + '</div>' + (terisi(p.alamat) ? '<div class="k3">Sekretariat: ' + e(p.alamat) + '</div>' : '') + '</div>' + (logo ? '<div class="kop-sisi"></div>' : '') + '</div>' +
      '<h3>SURAT PENGANTAR</h3><div class="nomor">Nomor: ' + e(s.no) + '</div>' +
      '<p>Yang bertanda tangan di bawah ini, Ketua Rukun Tetangga ' + e(p.rt) + ' Rukun Warga ' + e(p.rw) + ' Kelurahan ' + e(p.kelurahan) + ', Kecamatan ' + e(p.kecamatan) + ', ' + e(p.kota) + ', dengan ini menerangkan bahwa:</p>' +
      '<table>' + baris.map(function (b) { return '<tr><td style="width:150px">' + b[0] + '</td><td>:</td><td>' + e(b[1] || '-') + '</td></tr>'; }).join('') + '</table>' +
      '<p>Orang tersebut benar adalah warga kami yang berdomisili di wilayah RT ' + e(p.rt) + ' / RW ' + e(p.rw) + ' dan berkelakuan baik. Surat pengantar ini diberikan untuk keperluan:</p><p style="text-align:center;font-weight:bold">' + e(s.keperluan) + '</p>' + (s.ket ? '<p>Keterangan: ' + e(s.ket) + '</p>' : '') +
      '<p>Demikian surat pengantar ini dibuat untuk dapat dipergunakan sebagaimana mestinya.</p>' +
      '<div class="ttd"><div><br>Mengetahui,<br>Ketua RW ' + e(p.rw) + '<div class="ruang"></div><b>(………………………………)</b></div><div>' + e(p.kota.replace(/^Kota |^Kabupaten /, '')) + ', ' + tglPanjang(s.tgl) + '<br>Ketua RT ' + e(p.rt) + '<div class="ruang"></div><b><u>' + e(namaKetua) + '</u></b></div></div></div>';
  }
  function pratinjauSurat(s) {
    modal('<div class="modal-kepala"><div><h2 id="modalJudul">Surat pengantar</h2><p class="mono" style="margin:4px 0 0;color:var(--redup)">' + e(s.no) + '</p></div><button class="ikon-btn" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></div>' + (dataSuratKurang().length ? '<p class="peringatan-surat" role="status"><b>Data belum dilengkapi di Pengaturan:</b> ' + dataSuratKurang().join(', ') + '. Bagian ini dikosongkan pada surat. <a href="#/panel/pengaturan" data-tutup>Buka Pengaturan</a></p>' : '') + '<div class="pratinjau-surat">' + htmlSurat(s) + '</div>' +
      '<div class="modal-kaki"><button class="btn btn-garis" data-tutup>Tutup</button><button class="btn" data-cetak>' + ik('cetak') + 'Cetak / simpan PDF</button></div>', function (m) {
      $('[data-cetak]', m).addEventListener('click', function () { $('#cetak').innerHTML = htmlSurat(s); window.print(); });
    });
  }

  // --- Pengaturan
  HAL.pengaturan = function () {
    var p = D.pengaturan, t = Object.assign({ utama: css('--tema-utama'), aksen: css('--tema-aksen'), radius: parseInt(css('--tema-radius'), 10), font: css('--tema-font').split(',')[0].replace(/"/g, '').trim(), mode: TEMA.mode, nama: TEMA.nama }, tampilan);
    return kepalaHal('Pengaturan', 'Identitas RT, tampilan, dan data') +
      '<div class="grid grid-2" style="align-items:start"><div class="tumpuk">' +
      '<form class="kartu" id="fIdentitas"><h2>Identitas RT</h2><div class="form-grid">' +
      bid('pRt', 'Nomor RT', '<input id="pRt" name="rt" value="' + e(p.rt) + '" maxlength="3">') + bid('pRw', 'Nomor RW', '<input id="pRw" name="rw" value="' + e(p.rw) + '" maxlength="3">') +
      bid('pKel', 'Kelurahan / desa', '<input id="pKel" name="kelurahan" value="' + e(p.kelurahan) + '">') + bid('pKec', 'Kecamatan', '<input id="pKec" name="kecamatan" value="' + e(p.kecamatan) + '">') +
      bid('pKota', 'Kota / kabupaten', '<input id="pKota" name="kota" value="' + e(p.kota) + '">') + bid('pProv', 'Provinsi', '<input id="pProv" name="provinsi" value="' + e(p.provinsi) + '">') + '</div>' +
      bid('pKetua', 'Nama Ketua RT', '<input id="pKetua" name="ketua" value="' + e(ketuaRT() && terisi(ketuaRT().nama) ? ketuaRT().nama : '') + '" placeholder="Belum diisi">', 'Dipakai pada tanda tangan surat. Sama dengan Ketua RT di daftar Pengurus.') +
      bid('pAlamat', 'Alamat sekretariat RT', '<input id="pAlamat" name="alamat" value="' + e(terisi(p.alamat) ? p.alamat : '') + '" placeholder="Belum diisi">', 'Dipakai di kop surat.') +
      '<div class="form-grid">' + bid('pIuran', 'Iuran per bulan (Rp)', '<input id="pIuran" name="iuran" inputmode="numeric" value="' + e(p.iuran || '') + '" placeholder="Belum ditetapkan">') + bid('pMulai', 'Iuran dihitung sejak', '<input id="pMulai" name="iuranMulai" type="month" value="' + e(p.iuranMulai) + '">') + '</div><div class="form-grid">' + bid('pMeja', 'Bagian uang meja dari iuran (Rp)', '<input id="pMeja" name="iuranMeja" inputmode="numeric" value="' + e(p.iuranMeja || '') + '" placeholder="Belum diatur">', 'Dari iuran per KK, sebesar ini dicatat sebagai uang meja untuk diserahkan kepada tuan rumah bulan berikutnya. Sisanya masuk kas (sampah, sosial, pembangunan).') + '</div>' +
      bid('pBayar', 'Cara bayar (muncul di pesan pengingat)', '<textarea id="pBayar" name="caraBayar">' + e(p.caraBayar) + '</textarea>') +
      '<button class="btn" type="submit">' + ik('cek') + 'Simpan identitas</button></form>' +
      '<section class="kartu" id="kartuPembagian"><h2>Pembagian iuran</h2><p class="petunjuk-logo">Iuran penuh dibagi ke pos berikut. Uang meja diatur di kolom "Bagian uang meja" pada Identitas RT. Jumlah semua pos harus sama dengan iuran penuh. Kas tetap satu (gabungan); pembagian ini dipakai untuk rincian di laporan.</p><form id="fPembagian" novalidate><div class="form-grid">' +
      bid('pSosial', 'Sosial (Rp)', '<input id="pSosial" name="sosial" inputmode="numeric" value="' + e((p.pembagian || {}).sosial || '') + '">') + bid('pSampah', 'Sampah (Rp)', '<input id="pSampah" name="sampah" inputmode="numeric" value="' + e((p.pembagian || {}).sampah || '') + '">') +
      bid('pPem', 'Pemeliharaan (Rp)', '<input id="pPem" name="pemeliharaan" inputmode="numeric" value="' + e((p.pembagian || {}).pemeliharaan || '') + '">') + bid('pWajib', 'Iuran wajib (Rp)', '<input id="pWajib" name="wajib" inputmode="numeric" value="' + e((p.pembagian || {}).wajib || '') + '">') + '</div>' +
      '<p id="ringkasBagi" class="petunjuk-logo" aria-live="polite"></p><div class="form-grid">' +
      bid('pSampahKK', 'Iuran "hanya sampah" (Rp)', '<input id="pSampahKK" name="iuranSampah" inputmode="numeric" value="' + e(p.iuranSampah || '') + '">', 'Untuk KK tanpa kepala keluarga laki-laki (janda). Seluruhnya masuk pos sampah.') + bid('pKontrakKK', 'Iuran KK kontrak (Rp)', '<input id="pKontrakKK" name="iuranKontrak" inputmode="numeric" value="' + e(p.iuranKontrak || '') + '">', 'Seluruhnya masuk pos sampah.') + '</div>' +
      '<p id="galatBagi" role="alert" style="color:var(--bahaya);font-weight:600;margin:8px 0 0"></p><button class="btn" type="submit">' + ik('cek') + 'Simpan pembagian</button></form></section>' +
      '<section class="kartu" id="kartuLogo"><h2>Logo kop surat</h2><p class="petunjuk-logo">Logo tampil di kiri kop surat. Pilih gambar PNG, JPG, WebP, atau SVG; gambar otomatis diperkecil. Tanpa logo, kop surat tampil tanpa gambar.</p><div class="logo-baris"><div class="logo-kotak" id="logoPratinjau"></div><div class="logo-aksi"><label class="btn btn-garis" for="logoBerkas" style="margin:0">' + ik('unggah') + 'Pilih gambar</label><input type="file" id="logoBerkas" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="sr"><button class="btn" type="button" id="logoSimpan" disabled>' + ik('cek') + 'Simpan logo</button><button class="btn btn-hapus btn-kecil" type="button" id="logoHapus">Hapus logo</button></div></div><p class="petunjuk-logo" id="logoCatatan" aria-live="polite"></p></section>' +
      '<section class="kartu"><h2>Pengurus <button class="btn btn-garis btn-kecil" id="tambahPengurus">' + ik('tambah') + 'Tambah</button></h2><div id="daftarPengurus"></div><button class="btn" id="simpanPengurus" style="margin-top:12px">' + ik('cek') + 'Simpan pengurus</button></section>' +
      '</div><div class="tumpuk">' +
      '<form class="kartu" id="fTampilan"><h2>Tampilan</h2>' + bid('tNama', 'Nama di kop & judul', '<input id="tNama" name="nama" value="' + e(t.nama) + '">') +
      '<div class="form-grid">' + bid('tUtama', 'Warna utama', '<input id="tUtama" name="utama" type="color" value="' + hex(t.utama) + '">', 'Pilih warna cukup gelap agar teks putih terbaca') + bid('tAksen', 'Warna aksen', '<input id="tAksen" name="aksen" type="color" value="' + hex(t.aksen) + '">') +
      bid('tFont', 'Huruf', '<select id="tFont" name="font">' + opsi(FONT, t.font) + '</select>') + bid('tMode', 'Mode', '<select id="tMode" name="mode"><option value="auto"' + (t.mode === 'auto' ? ' selected' : '') + '>Ikuti perangkat</option><option value="terang"' + (t.mode === 'terang' ? ' selected' : '') + '>Terang</option><option value="gelap"' + (t.mode === 'gelap' ? ' selected' : '') + '>Gelap</option></select>') + '</div>' +
      bid('tRadius', 'Sudut membulat: <output id="oRadius">' + t.radius + 'px</output>', '<input id="tRadius" name="radius" type="range" min="0" max="24" value="' + t.radius + '" style="padding:0">') +
      '<div class="baris-aksi"><button class="btn" type="submit">' + ik('cek') + 'Simpan tampilan</button><button class="btn btn-garis" type="button" id="resetTampilan">Kembalikan bawaan</button></div></form>' +
      '<section class="kartu"><h2>Data & cadangan</h2><p style="color:var(--redup);margin:0 0 12px;font-size:14px">Data tersimpan di cloud dan disalin ke perangkat ini. Rutin unduh cadangan JSON supaya aman.</p><div class="baris-aksi" style="margin-bottom:10px">' +
      '<button class="btn" id="cadangan">' + ik('unduh') + 'Unduh cadangan JSON</button><label class="btn btn-garis" for="impJson" style="margin:0">' + ik('unggah') + 'Pulihkan JSON</label><input type="file" id="impJson" accept=".json,application/json" class="sr"></div>' +
      '<div class="baris-aksi" style="margin-bottom:10px"><button class="btn btn-garis btn-kecil" data-xls="warga">Excel warga</button><button class="btn btn-garis btn-kecil" data-xls="kas">Excel kas</button><button class="btn btn-garis btn-kecil" data-xls="iuran">Excel iuran</button>' +
      '<label class="btn btn-garis btn-kecil" for="impWarga" style="margin:0">Impor Excel warga</label><input type="file" id="impWarga" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="sr"><label class="btn btn-garis btn-kecil" for="impKas" style="margin:0">Impor Excel kas</label><input type="file" id="impKas" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="sr"></div>' +
      '<div class="baris-aksi"><button class="btn btn-garis btn-kecil" id="isiContoh">Muat data contoh</button><button class="btn btn-hapus btn-kecil" id="kosongkan">Kosongkan semua data</button></div></section></div></div>';
  };
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function hex(c) { if (/^#[0-9a-f]{6}$/i.test(c)) return c; var x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; return x.fillStyle; }
  function gambarPengurus() {
    $('#daftarPengurus').innerHTML = D.pengurus.map(function (p, i) {
      return '<div class="anggota-baris" data-pengurus><div class="kepala-baris"><span>' + e(p.jabatan || 'Pengurus') + '</span><button type="button" class="btn btn-hapus btn-kecil" data-hapus-pengurus="' + i + '">Hapus</button></div><div class="form-grid">' +
        bid('pj' + i, 'Jabatan', '<input id="pj' + i + '" name="jabatan" value="' + e(p.jabatan) + '">') + bid('pn' + i, 'Nama', '<input id="pn' + i + '" name="nama" value="' + e(p.nama) + '">') + bid('pw' + i, 'WhatsApp', '<input id="pw' + i + '" name="wa" inputmode="tel" value="' + e(p.wa) + '">') + '</div></div>';
    }).join('') || kosong('Belum ada pengurus.', 'warga');
  }
  function bacaPengurus() { return $$('[data-pengurus]').map(function (b) { return { jabatan: $('[name=jabatan]', b).value.trim(), nama: $('[name=nama]', b).value.trim(), wa: waNomor($('[name=wa]', b).value) }; }); }
  // Halaman Pengaturan menurut jabatan: yang tidak boleh dilihat disembunyikan (bukan angka bawaan), yang tidak boleh diubah dikunci.
  function sesuaikanIzinPengaturan() {
    var f = $('#fIdentitas'); if (!f) return;
    var tulisIden = izinTulisPeng('rt'), bacaUang = izinBacaPeng('iuran'), tulisUang = izinTulisPeng('iuran');
    ['rt', 'rw', 'kelurahan', 'kecamatan', 'kota', 'provinsi', 'alamat', 'ketua'].forEach(function (n) { var e1 = f.elements[n]; if (e1) e1.disabled = !tulisIden; });
    ['iuran', 'iuranMulai', 'iuranMeja', 'caraBayar'].forEach(function (n) {
      var e2 = f.elements[n]; if (!e2) return; e2.disabled = !tulisUang;
      if (!bacaUang) { var w = e2.closest('.bidang'); if (w) w.style.display = 'none'; }
    });
    var kirim = f.querySelector('button[type=submit]'); if (kirim && !tulisIden && !tulisUang) kirim.style.display = 'none';
    var kp = $('#kartuPembagian');
    if (kp) { if (!bacaUang) kp.style.display = 'none'; else if (!tulisUang) $$('input, textarea, select, button', kp).forEach(function (x) { x.disabled = true; }); }
    if (!izinTulis('pengurus')) ['#tambahPengurus', '#simpanPengurus'].forEach(function (s) { var b = $(s); if (b) b.style.display = 'none'; }), $$('#daftarPengurus input, #daftarPengurus button').forEach(function (x) { x.disabled = true; });
    if (!izinTulisPeng('logo')) $$('#kartuLogo input, #kartuLogo button, #kartuLogo label.btn').forEach(function (x) { if (x.tagName === 'LABEL') x.style.display = 'none'; else x.disabled = true; });
  }
  HAL.pengaturanPasca = function () {
    setTimeout(sesuaikanIzinPengaturan, 0);
    gambarPengurus();
    $('#fIdentitas').addEventListener('submit', function (ev) {
      ev.preventDefault(); var f = ev.target;
      ['rt', 'rw', 'kelurahan', 'kecamatan', 'kota', 'provinsi', 'alamat', 'iuranMulai', 'caraBayar'].forEach(function (k) { D.pengaturan[k] = f[k].value.trim(); });
      D.pengaturan.iuran = Number(String(f.iuran.value).replace(/\D/g, '')) || 0;
      D.pengaturan.iuranMeja = Math.min(Number(String(f.iuranMeja.value).replace(/\D/g, '')) || 0, D.pengaturan.iuran);   // tidak boleh melebihi iuran
      if (!D.pengaturan.alamat) D.pengaturan.alamat = PH_ALAMAT;
      var namaK = f.ketua.value.trim(), kt = ketuaRT();
      if (kt) kt.nama = namaK || PH_KETUA; else if (namaK) D.pengurus.unshift({ jabatan: 'Ketua RT', nama: namaK, wa: '' });
      simpan(); toast('Identitas RT disimpan'); render();
    });
    var fBagi = $('#fPembagian');
    function ringkasBagi() {
      var q = function (n) { return angkaIsian(fBagi.elements[n].value); }, meja = Number(D.pengaturan.iuranMeja) || 0, jml = meja + q('sosial') + q('sampah') + q('pemeliharaan') + q('wajib'), iur = Number(D.pengaturan.iuran) || 0;
      $('#ringkasBagi').textContent = 'Uang meja ' + rp(meja) + ' + pos di atas = ' + rp(jml) + (iur ? (jml === iur ? ' (sama dengan iuran penuh ' + rp(iur) + ')' : ' · iuran penuh ' + rp(iur) + (jml < iur ? ', kurang ' + rp(iur - jml) : ', lebih ' + rp(jml - iur))) : ' · isi dulu iuran penuh di Identitas RT');
    }
    fBagi.addEventListener('input', ringkasBagi); ringkasBagi();
    fBagi.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var q = function (n) { return angkaIsian(fBagi.elements[n].value); }, meja = Number(D.pengaturan.iuranMeja) || 0, iur = Number(D.pengaturan.iuran) || 0, jml = meja + q('sosial') + q('sampah') + q('pemeliharaan') + q('wajib');
      var galat = iur && jml !== iur ? 'Jumlah pembagian ' + rp(jml) + ' harus sama dengan iuran penuh ' + rp(iur) + '.' : '';
      $('#galatBagi').textContent = galat; if (galat) return;
      D.pengaturan.pembagian = { sosial: q('sosial'), sampah: q('sampah'), pemeliharaan: q('pemeliharaan'), wajib: q('wajib') };
      D.pengaturan.iuranSampah = q('iuranSampah'); D.pengaturan.iuranKontrak = q('iuranKontrak');
      simpan(); toast('Pembagian iuran disimpan');
    });
    var logoBaru = null;
    function tampilLogo(src) { $('#logoPratinjau').innerHTML = src ? '<img src="' + e(src) + '" alt="Pratinjau logo">' : '<span>Belum ada logo</span>'; $('#logoHapus').hidden = !logoKop(); }
    tampilLogo(logoKop());
    $('#logoBerkas').addEventListener('change', function () {
      var inp = this, b = inp.files && inp.files[0]; if (!b) return;
      if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(b.type)) { toast('Gunakan gambar PNG, JPG, WebP, atau SVG', 'bahaya'); inp.value = ''; return; }
      if (b.size > 5 * 1024 * 1024) { toast('Ukuran gambar maksimal 5 MB', 'bahaya'); inp.value = ''; return; }
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var w0 = im.naturalWidth || 320, h0 = im.naturalHeight || 320, r = Math.min(1, 320 / Math.max(w0, h0)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w0 * r)); c.height = Math.max(1, Math.round(h0 * r));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          var u = c.toDataURL('image/png');
          if (u.length > 600000) { toast('Gambar terlalu besar, pilih gambar yang lebih sederhana', 'bahaya'); inp.value = ''; return; }
          logoBaru = u; tampilLogo(u); $('#logoSimpan').disabled = false; $('#logoCatatan').textContent = 'Pratinjau logo baru. Belum disimpan: tekan Simpan logo.';
        };
        im.onerror = function () { toast('Gambar tidak dapat dibaca', 'bahaya'); inp.value = ''; };
        im.src = fr.result;
      };
      fr.readAsDataURL(b);
    });
    $('#logoSimpan').addEventListener('click', function () { if (!logoBaru) return; D.pengaturan.logo = logoBaru; logoBaru = null; simpan(); this.disabled = true; $('#logoBerkas').value = ''; $('#logoCatatan').textContent = 'Logo tersimpan dan dipakai di kop surat.'; tampilLogo(logoKop()); toast('Logo disimpan'); });
    $('#logoHapus').addEventListener('click', function () { konfirmasi('Hapus logo?', 'Kop surat akan tampil tanpa logo. Anda bisa mengunggah logo lagi kapan saja.', 'Hapus logo', function () { D.pengaturan.logo = ''; logoBaru = null; simpan(); render(); toast('Logo dihapus'); }); });
    $('#tambahPengurus').addEventListener('click', function () { D.pengurus = bacaPengurus(); D.pengurus.push({ jabatan: '', nama: '', wa: '' }); gambarPengurus(); $('#daftarPengurus [data-pengurus]:last-child input').focus(); });
    $('#daftarPengurus').addEventListener('click', function (ev) { var b = ev.target.closest('[data-hapus-pengurus]'); if (b) { D.pengurus = bacaPengurus(); D.pengurus.splice(+b.dataset.hapusPengurus, 1); gambarPengurus(); } });
    $('#simpanPengurus').addEventListener('click', function () { D.pengurus = bacaPengurus().filter(function (p) { return p.nama; }); simpan(); gambarPengurus(); toast('Pengurus disimpan'); });

    var fT = $('#fTampilan');
    function bacaT() { return { nama: fT.nama.value.trim() || TEMA.nama, utama: fT.utama.value, aksen: fT.aksen.value, font: fT.font.value, mode: fT.mode.value, radius: fT.radius.value }; }
    fT.addEventListener('input', function () { $('#oRadius').textContent = fT.radius.value + 'px'; terapkan(bacaT()); });
    fT.addEventListener('submit', function (ev) { ev.preventDefault(); tampilan = bacaT(); try { localStorage.setItem(KUNCI_TAMPILAN, JSON.stringify(tampilan)); } catch (x) {} toast('Tampilan disimpan'); });
    $('#resetTampilan').addEventListener('click', function () { try { localStorage.removeItem(KUNCI_TAMPILAN); } catch (x) {} tampilan = {}; document.documentElement.removeAttribute('style'); terapkan({ mode: TEMA.mode, nama: TEMA.nama, font: 'Nunito' }); render(); toast('Tampilan kembali ke bawaan'); });

    $('#cadangan').addEventListener('click', function () {
      if (window.RT_CADANGAN) {                                  // mode cloud: cadangan lengkap dari server (hanya jabatan berwenang)
        window.RT_CADANGAN().then(function (teks) { unduh('cadangan-rt-' + hariIni() + '.json', teks, 'application/json'); toast('Cadangan lengkap diunduh'); }, function (err) { toast((err && err.message) || 'Cadangan gagal diunduh', 'bahaya'); });
        return;
      }
      unduh('cadangan-rt-' + hariIni() + '.json', JSON.stringify(D, null, 2), 'application/json'); toast('Cadangan diunduh');
    });
    $('#impJson').addEventListener('change', function () {
      bacaBerkas(this, function (teks) {
        var d; try { d = JSON.parse(teks); } catch (x) { toast('Berkas JSON tidak valid', 'bahaya'); return; }
        if (!d || !d.pengaturan || !Array.isArray(d.kk)) { toast('Ini bukan cadangan Website RT', 'bahaya'); return; }
        konfirmasi('Pulihkan cadangan?', 'Data sekarang (' + D.kk.length + ' KK) akan diganti dengan isi cadangan (' + d.kk.length + ' KK).', 'Pulihkan', function () { D = migrasi(d); simpan(); render(); toast('Cadangan dipulihkan'); }, true);
      });
    });
    $('#impWarga').addEventListener('change', function () { bacaExcel(this, imporWarga); });
    $('#impKas').addEventListener('change', function () { bacaExcel(this, imporKas); });
    $('#isiContoh').addEventListener('click', function () { konfirmasi('Muat data contoh?', 'Semua data sekarang diganti data contoh RT 05/RW 02. Unduh cadangan dulu kalau perlu.', 'Muat contoh', function () { var pin = D.pengaturan.pin; D = migrasi(window.buatDataContoh()); D.pengaturan.pin = pin; simpan(); render(); toast('Data contoh dimuat'); }); });
    $('#kosongkan').addEventListener('click', function () {
      konfirmasi('Kosongkan semua data?', 'Data warga, iuran, kas, info, dan surat dihapus dari perangkat ini. Identitas RT tetap. Tindakan ini tidak bisa dibatalkan.', 'Kosongkan', function () {
        D = migrasi({ pengaturan: D.pengaturan, pengurus: D.pengurus }); simpan(); render(); toast('Semua data dikosongkan');
      });
    });
  };

  /* ========== 7. Modal, konfirmasi, toast, PIN ========== */
  var modalEl = $('#modal'), fokusSebelum = null;
  function modal(html, pasang) {
    var buka = function () {
      fokusSebelum = document.activeElement;
      $('#modalIsi').innerHTML = html;
      modalEl.classList.remove('tutup');
      if (!modalEl.open) modalEl.showModal();
      $$('[data-tutup]', modalEl).forEach(function (b) { b.addEventListener('click', function () { tutupModal(); }); });
      if (pasang) pasang(modalEl);
      tandaiBagian(modalEl);
      var f = $('input:not([type=hidden]):not(.sr),select,textarea', modalEl) || $('.btn,[data-tutup]', modalEl); if (f) f.focus();
    };
    if (modalEl.open) tutupModal(buka); else buka();
  }
  function tutupModal(lalu) {
    if (!modalEl.open) { if (lalu) lalu(); return; }
    var selesai = function () { modalEl.classList.remove('tutup'); modalEl.close(); if (fokusSebelum && document.contains(fokusSebelum) && !lalu) fokusSebelum.focus(); if (lalu) lalu(); };
    if (RM.matches) return selesai();
    modalEl.classList.add('tutup'); setTimeout(selesai, 200);
  }
  modalEl.addEventListener('cancel', function (ev) { ev.preventDefault(); tutupModal(); });
  modalEl.addEventListener('click', function (ev) { if (ev.target === modalEl) tutupModal(); });
  function konfirmasi(judul, isi, tombol, ok, bukanBahaya) {
    modal('<div class="modal-kepala"><h2 id="modalJudul">' + e(judul) + '</h2></div><p style="margin:0;color:var(--redup)">' + e(isi) + '</p><div class="modal-kaki"><button class="btn btn-garis" data-tutup>Batal</button><button class="btn ' + (bukanBahaya ? '' : 'btn-hapus') + '" data-ya>' + e(tombol) + '</button></div>', function (m) {
      $('[data-ya]', m).addEventListener('click', function () { tutupModal(ok); });
    });
  }
  function toast(teks, jenis) {
    var t = document.createElement('div'); t.className = 'toast';
    t.innerHTML = ik(jenis === 'bahaya' ? 'tutup' : 'cek') + '<span>' + e(teks) + '</span>';
    if (jenis === 'bahaya') t.style.background = 'var(--bahaya)';
    $('#toast').appendChild(t);
    setTimeout(function () { t.classList.add('pergi'); setTimeout(function () { t.remove(); }, RM.matches ? 0 : 260); }, 2800);
  }
  function salin(teks, pesan) {
    var jadi = function () { toast(pesan); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(teks).then(jadi, cadangan); else cadangan();
    function cadangan() { var a = document.createElement('textarea'); a.value = teks; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); jadi(); } catch (x) { toast('Gagal menyalin', 'bahaya'); } a.remove(); }
  }
  function bukaPin(tujuan) {
    var isian = '';
    modal('<div style="text-align:center"><span class="avatar" style="margin:0 auto 12px;width:56px;height:56px">' + ik('kunci').replace('<svg', '<svg width="26" height="26" style="fill:none;stroke:currentColor;stroke-width:2"') + '</span><h2 id="modalJudul" style="font-size:20px">Masuk panel pengurus</h2><p style="color:var(--redup);margin:6px 0 0">Masukkan PIN. Contoh: <b>1234</b></p>' +
      '<div class="pin-titik" id="pinTitik" aria-hidden="true"><span></span><span></span><span></span><span></span></div><label class="sr" for="pinInput">PIN</label><input id="pinInput" class="sr" type="password" inputmode="numeric" autocomplete="off" maxlength="6">' +
      '<div class="papan-pin">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 'hapus', 0, 'tutup'].map(function (n) { return n === 'hapus' ? '<button class="btn btn-garis" data-hapus-pin aria-label="Hapus angka">⌫</button>' : n === 'tutup' ? '<button class="btn btn-garis" data-tutup aria-label="Batal">' + ik('tutup') + '</button>' : '<button class="btn btn-garis" data-angka="' + n + '">' + n + '</button>'; }).join('') + '</div></div>', function (m) {
      var inp = $('#pinInput', m), titik = $('#pinTitik', m), panjang = String(D.pengaturan.pin).length;
      titik.innerHTML = new Array(panjang + 1).join('<span></span>');
      function gambar() { $$('span', titik).forEach(function (s, i) { s.classList.toggle('isi', i < isian.length); }); }
      function cek() {
        gambar();
        if (isian.length < panjang) return;
        if (isian === String(D.pengaturan.pin)) { terbuka = true; sessionStorage.setItem('website-rt-buka', '1'); tutupModal(function () { location.hash = '#/panel/' + (tujuan && tujuan !== 'publik' ? tujuan : 'ringkas'); toast('Selamat datang, pengurus'); }); }
        else { titik.classList.remove('salah'); void titik.offsetWidth; titik.classList.add('salah'); isian = ''; inp.value = ''; setTimeout(gambar, 350); if (navigator.vibrate) navigator.vibrate(120); }
      }
      m.addEventListener('click', function (ev) { var a = ev.target.closest('[data-angka]'); if (a) { isian += a.dataset.angka; cek(); } if (ev.target.closest('[data-hapus-pin]')) { isian = isian.slice(0, -1); gambar(); } });
      inp.addEventListener('input', function () { isian = inp.value.replace(/\D/g, '').slice(0, panjang); inp.value = isian; cek(); });
      setTimeout(function () { inp.focus(); }, 30);
      m.addEventListener('keydown', function (ev) { if (/^\d$/.test(ev.key) && document.activeElement !== inp) { isian += ev.key; cek(); } });
    });
  }

  /* ========== 8. Excel & berkas ========== */
  function unduh(nama, isi, tipe) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: tipe })); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function bacaBerkas(input, lalu) { var f = input.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { lalu(String(r.result)); input.value = ''; }; r.readAsText(f); }
  function bacaExcel(input, lalu) {
    var f = input.files[0]; if (!f) return;
    if (!/\.xlsx$/i.test(f.name)) { input.value = ''; toast('Pilih berkas Excel berformat .xlsx', 'bahaya'); return; }
    if (!window.XlsxMini) { input.value = ''; toast('Fitur Excel belum termuat. Muat ulang halaman.', 'bahaya'); return; }
    var r = new FileReader();
    r.onload = function () {
      window.XlsxMini.baca(r.result).then(function (baris) { input.value = ''; lalu(baris); }, function (e) { input.value = ''; toast((e && e.message) || 'Berkas Excel tidak bisa dibaca', 'bahaya'); });
    };
    r.readAsArrayBuffer(f);
  }
  var KOLOM_WARGA = ['no_kk', 'alamat', 'status', 'wa', 'nama', 'nik', 'hubungan', 'jk', 'tempat_lahir', 'tgl_lahir', 'agama', 'status_kawin', 'pekerjaan'];
  function eksporExcel(jenis) {
    var b = [], teks = [], nama = { warga: 'Warga', kas: 'Kas', iuran: 'Iuran', mutasi: 'Mutasi', bantuan: 'Bantuan' }[jenis] || 'Data';
    if (!window.XlsxMini) { toast('Fitur Excel belum termuat. Muat ulang halaman.', 'bahaya'); return; }
    if (jenis === 'warga') { teks = [0, 3, 5]; b.push(KOLOM_WARGA); kkAktif().forEach(function (k) { angAktif(k).forEach(function (a) { b.push([k.noKK, k.alamat, k.status, k.wa, a.nama, a.nik, a.hubungan, a.jk, a.tempatLahir, a.tglLahir, a.agama, a.kawin, a.pekerjaan]); }); }); }
    if (jenis === 'kas') { b.push(['tanggal', 'jenis', 'kategori', 'keterangan', 'jumlah', 'uang_meja']); D.kas.slice().sort(function (x, y) { return x.tgl.localeCompare(y.tgl); }).forEach(function (x) { b.push([x.tgl, x.jenis, x.kategori, x.ket, x.jumlah, x.meja || 0]); }); }
    if (jenis === 'iuran') { var bln = bulanTagihan(); b.push(['kepala_keluarga', 'alamat'].concat(bln).concat(['tunggakan_bulan', 'tunggakan_rp'])); kkAktif().forEach(function (k) { var t = tunggakan(k); b.push([k.kepala, k.alamat].concat(bln.map(function (x) { return D.iuran[x] && D.iuran[x][k.id] ? 'lunas ' + D.iuran[x][k.id] : ''; })).concat([t.length, nominalKK(k) ? t.length * nominalKK(k) : ''])); }); }
    if (jenis === 'mutasi') { teks = [3]; b.push(['tanggal', 'jenis', 'nama', 'nik', 'jk', 'kepala_keluarga', 'asal', 'tujuan', 'keterangan']); D.mutasi.slice().sort(function (x, y) { return String(x.tgl).localeCompare(String(y.tgl)); }).forEach(function (m) { b.push([m.tgl, NAMA_MUTASI[m.jenis] || m.jenis, m.nama, m.nik, m.jk, m.kepala, m.asal || '', m.tujuan || '', m.ket]); }); }
    if (jenis === 'bantuan') { b.push(['program', 'tahun', 'penerima', 'kepala_keluarga', 'alamat', 'keterangan']); kkAktif().forEach(function (k) { (k.bansos || []).forEach(function (x) { b.push([namaProgram(x), x.tahun, x.anggotaId ? namaAnggota(k, x.anggotaId) : 'Seluruh KK', k.kepala, k.alamat, x.ket]); }); }); }
    unduh(jenis + '-rt-' + hariIni() + '.xlsx', window.XlsxMini.tulis(nama, b, { teks: teks }), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('Excel ' + jenis + ' diunduh');
  }
  document.addEventListener('click', function (ev) { var c = ev.target.closest('[data-xls]'); if (c) eksporExcel(c.dataset.xls); });
  function imporWarga(r) {
    if (r.length < 2) { toast('Berkas Excel kosong', 'bahaya'); return; }
    var kepala = r[0].map(function (h) { return h.trim().toLowerCase(); }), idx = function (n) { return kepala.indexOf(n); };
    if (idx('nama') < 0) { toast('Kolom "nama" tidak ditemukan. Pakai format Excel hasil ekspor.', 'bahaya'); return; }
    var peta = {}, baru = 0;
    r.slice(1).forEach(function (s) {
      var g = function (n) { var i = idx(n); return i < 0 ? '' : (s[i] || '').trim(); };
      if (!g('nama')) return;
      var kunci = g('no_kk') || g('alamat') || g('nama');
      var k = peta[kunci] || D.kk.filter(function (x) { return aktifK(x) && (g('no_kk') ? x.noKK === g('no_kk') : (!x.noKK && x.alamat === g('alamat'))); })[0];   // tanpa No. KK: cocokkan lewat alamat agar tidak menggandakan KK
      if (!k) { k = { id: idBaru('kk'), noKK: g('no_kk'), alamat: g('alamat') || '-', status: g('status') === 'kontrak' ? 'kontrak' : 'tetap', wa: g('wa'), anggota: [], kepala: g('nama'), dibuat: hariIni() }; D.kk.push(k); baru++; }
      else if (!peta[kunci]) { k._lama = k.anggota.filter(aktifA); k._arsip = k.anggota.filter(function (a) { return !aktifA(a); }); k.anggota = []; }
      peta[kunci] = k;
      var calon = { id: idBaru('ag'), nama: g('nama'), nik: g('nik'), hubungan: g('hubungan') || (k.anggota.length ? 'Lainnya' : 'Kepala Keluarga'), jk: g('jk') === 'P' ? 'P' : 'L', tempatLahir: g('tempat_lahir'), tglLahir: g('tgl_lahir'), agama: g('agama') || 'Islam', kawin: g('status_kawin'), pekerjaan: g('pekerjaan') };
      var lamaA = (k._lama || []).filter(function (o) { return calon.nik ? o.nik === calon.nik : o.nama === calon.nama; })[0];
      if (lamaA) calon = Object.assign({}, lamaA, calon, { id: lamaA.id });   // pertahankan id, kelompok rentan, dll. milik anggota yang sama
      k.anggota.push(calon);
      k.kepala = k.anggota[0].nama;
    });
    Object.keys(peta).forEach(function (kunci) { var x = peta[kunci]; if (x._arsip) x.anggota = x.anggota.concat(x._arsip); delete x._lama; delete x._arsip; rapikanAnggota(x); });   // anggota nonaktif tidak hilang
    simpan(); render(); toast(Object.keys(peta).length + ' KK diimpor (' + baru + ' baru)');
  }
  function imporKas(r) {
    var kepala = (r[0] || []).map(function (h) { return h.trim().toLowerCase(); }), n = 0;
    var i = function (k) { return kepala.indexOf(k); };
    if (i('jumlah') < 0 || i('tanggal') < 0) { toast('Butuh kolom tanggal & jumlah', 'bahaya'); return; }
    r.slice(1).forEach(function (s) {
      var jml = Number(String(s[i('jumlah')] || '').replace(/[^\d]/g, '')); if (!jml) return;
      D.kas.push({ id: idBaru('ks'), tgl: (s[i('tanggal')] || hariIni()).trim(), jenis: /keluar/i.test(s[i('jenis')] || '') ? 'keluar' : 'masuk', kategori: (s[i('kategori')] || 'Lainnya').trim(), ket: (s[i('keterangan')] || '-').trim(), jumlah: jml, meja: Math.min(jml, Number(String(i('uang_meja') >= 0 ? s[i('uang_meja')] : '').replace(/[^\d]/g, '')) || 0) }); n++;
    });
    simpan(); render(); toast(n + ' transaksi kas diimpor');
  }

  /* ========== 9. Mulai ========== */
  D = muat();
  if (!DEMO) simpan();
  terapkan(Object.assign({ nama: TEMA.nama }, tampilan));
  $('#btnMode').addEventListener('click', function () {
    var jadi = document.documentElement.getAttribute('data-mode') === 'gelap' ? 'terang' : 'gelap';
    terapkan({ mode: jadi }); tampilan.mode = jadi; try { localStorage.setItem(KUNCI_TAMPILAN, JSON.stringify(tampilan)); } catch (x) {}
  });
  $('#btnPanel').addEventListener('click', function () {
    if (document.body.classList.contains('panel')) { if (!DEMO) { terbuka = false; sessionStorage.removeItem('website-rt-buka'); } location.hash = '#/'; toast('Anda keluar dari panel'); }
    else if (terbuka) location.hash = '#/panel/ringkas'; else bukaPin('ringkas');
  });
  window.addEventListener('hashchange', function () { if (modalEl.open) tutupModal(); render(); });
  window.addEventListener('afterprint', function () { $('#cetak').innerHTML = ''; });
  if (DEMO && !location.hash) history.replaceState(null, '', '#/panel/ringkas');
  render();
  if (/^https?:/.test(location.protocol)) { var mf = document.createElement('link'); mf.rel = 'manifest'; mf.href = 'manifest.webmanifest'; document.head.appendChild(mf); }
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !DEMO) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
