/* kredit-maliki: Template oleh Maliki Saputra (@malikisaputra) — https://malikisaputra.biz.id. Lisensi Nonkomersial Maliki Studio: wajib kredit, dilarang dijual (lihat LICENSE). */
/* GAMBAR — SATU tempat untuk semua logo & foto. Ganti = timpa berkas di img/ (nama sama) atau ubah path di sini.
   Kosongkan ('') untuk menyembunyikan. Bila gagal dimuat, otomatis kembali ke ikon/inisial. */
window.GAMBAR = {
  logo: 'img/logo.svg',                 // header + kop surat (persegi, mis. 256×256)
  hero: 'img/hero-lingkungan.svg',     // siluet permukiman RT 02 RW 08 Palebon (1600×1000). Kosong = ilustrasi bawaan
  pengurus: [],                         // foto pengurus (1:1, 400×400), urut sesuai daftar pengurus. Kosong = inisial nama
  galeri: []                            // galeri kegiatan (4:3, 800×600): { src, ket }. Kosong = bagian galeri tidak tampil
};

/* Data awal RT 02 RW 08 Kelurahan Palebon, Kecamatan Pedurungan, Kota Semarang.
   Tidak ada data warga, iuran, kas, agenda, atau surat contoh: semuanya diisi pengurus lewat panel.
   Isian yang belum diketahui memakai placeholder [ISI: ...]. Struktur & nama field sama dengan versi asli. */
window.buatDataContoh = function () {
  var kini = new Date();
  var bulanIni = kini.getFullYear() + '-' + String(kini.getMonth() + 1).padStart(2, '0');
  return {
    versi: 1,
    pengaturan: {
      rt: '02', rw: '08', kelurahan: 'Palebon', kecamatan: 'Pedurungan', kota: 'Kota Semarang', provinsi: 'Jawa Tengah',
      alamat: '[ISI: alamat sekretariat RT]',
      iuran: 0, iuranMulai: bulanIni,   // nominal iuran angka: isi di Pengaturan ([ISI: nominal iuran])
      caraBayar: 'Pembayaran iuran dilakukan secara manual kepada bendahara RT atau pada pertemuan warga. Apabila terdapat kekurangan pembayaran, kekurangan tersebut dapat dilunasi pada pertemuan berikutnya sesuai kesepakatan warga. Tidak menggunakan pembayaran online atau transfer rekening.',
      pin: '1234'
    },
    pengurus: [
      { jabatan: 'Ketua RT', nama: '[ISI: nama Ketua RT]', wa: '' },
      { jabatan: 'Sekretaris', nama: '[ISI: nama Sekretaris]', wa: '' },
      { jabatan: 'Bendahara', nama: '[ISI: nama Bendahara]', wa: '' },
      { jabatan: 'Sie Keamanan', nama: '[ISI: nama Sie Keamanan]', wa: '' }
    ],
    kk: [], iuran: {}, kas: [], info: [],
    surat: [],
    nomorSurat: { tahun: kini.getFullYear(), urut: 0 }
  };
};
