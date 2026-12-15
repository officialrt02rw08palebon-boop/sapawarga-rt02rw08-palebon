/* konfigurasi.js: memilih proyek Supabase menurut alamat website.
   ATURAN KESELAMATAN (jangan diubah tanpa persetujuan pemilik):
   - Hanya alamat yang tertulis di DAFTAR_PRODUKSI yang memakai database PRODUCTION.
   - Alamat lain (Staging, pratinjau, localhost, berkas lokal) SELALU memakai database STAGING (gagal-aman).
   - Berkas ini harus SAMA PERSIS di branch develop dan main. Jangan memberi nilai berbeda per branch.
   - Menambah domain kustom Production (mis. sapawarga.id): tambahkan di DAFTAR_PRODUKSI pada Pull Request yang sama.
   Kunci di bawah adalah kunci PUBLIK (publishable); aman ada di repo. Jangan menaruh kunci rahasia di sini. */
(function () {
  'use strict';
  var PRODUKSI = { lingkungan: 'produksi', url: 'https://wqwzctkmourfnwiofggm.supabase.co', kunci: 'sb_publishable_zpnYx8u8sVHDQVVpbYZRHA_XqpgQU6F' };
  var STAGING = { lingkungan: 'staging', url: 'https://xeoouywrzdbhbjhxahwc.supabase.co', kunci: 'sb_publishable_sYnETEMbOm8P6A8ERim5gQ_sj3yMJ3c' };
  var DAFTAR_PRODUKSI = ['sapa-warga-palebon.officialrt02rw08palebon.workers.dev'];
  window.RT_KONFIG = DAFTAR_PRODUKSI.indexOf(String(location.hostname).toLowerCase()) >= 0 ? PRODUKSI : STAGING;
})();
