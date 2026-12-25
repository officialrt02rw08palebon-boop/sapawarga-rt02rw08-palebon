# Panduan uji manual Fase 3A: hak akses per jabatan (STAGING saja)

Alamat Staging: `https://sapa-warga-staging.officialrt02rw08palebon.workers.dev` (spanduk oranye). Pakai **tab penyamaran**.
Database Staging sudah memakai fungsi akses baru. Akses langsung ke tabel **belum** ditutup (migrasi 6 menyusul setelah Anda mengonfirmasi tampilan baru bekerja).
Jangan memasukkan data warga asli.

## Persiapan
Unggah isi paket ke branch **develop**, tunggu build Staging **Success**. Saat pertama dibuka, mungkin perlu satu kali muat ulang karena tampilan baru mengambil izin dari server.

## Uji 1: Sekretaris
- Menu: **Ringkas, Warga, Info, Surat, Pengaturan**. Tidak ada **Iuran** dan **Kas**. (Super Admin melihat semuanya, hanya-baca.)
- Ringkas: ada kepala keluarga, jiwa, dan agenda. **Tidak ada** saldo kas, iuran, atau grafik kas.
- Tambah satu KK atau satu pengumuman: harus tersimpan. Buka `#/panel/kas` di alamat: harus dialihkan ke halaman lain.
- Formulir KK: pilihan **Jenis iuran** hanya berisi nama tarif, **tanpa angka rupiah**. Detail KK **tanpa** lencana "Nunggak" atau "Iuran lancar".
- **Pengaturan**: tidak ada kolom iuran dan kartu Pembagian iuran; identitas RT terkunci (hanya-baca).

## Uji 2: Bendahara
- Menu: **Ringkas, Warga, Iuran, Kas, Info, Pengaturan**. Tidak ada **Surat**.
- Halaman **Warga**: hanya nama; NIK dan No. KK **tidak ada**.
- Catat satu transaksi kas: harus tersimpan. Coba tambah atau ubah warga: harus muncul pesan "tidak berwenang ... Perubahan dibatalkan".
- **Pengaturan**: kolom besaran iuran bisa diubah (mis. 50.000, lalu **Simpan identitas**); kolom identitas RT terkunci. Setelah itu, masuk sebagai **Ketua**: besaran 50.000 terlihat tetapi terkunci, dan formulir KK (Bendahara atau Ketua) menampilkan nominal 50.000.

## Uji 3: Ketua RT
- Semua menu terlihat, tetapi hanya untuk **melihat**. Coba ubah data warga atau kas: dibatalkan dengan pesan.
- Di **Pengaturan**, ubah satu kata di identitas RT atau kontak pengurus: harus tersimpan.

## Uji 4: Super Admin
- **Semua menu terlihat** (Ringkas, Warga, Iuran, Kas, Info, Surat, Pengaturan) untuk pengecekan. Isinya hanya untuk **dilihat**.
- Coba ubah data warga atau kas: harus dibatalkan dengan pesan "tidak berwenang". Identitas RT dan kontak pengurus bisa diubah.
- **Kelola pengurus**, **Riwayat aktivitas**, dan **Unduh cadangan** tersedia.
- Supaya sama dengan yang dilihat jabatan lain, masuk juga sebagai Sekretaris atau Bendahara bila perlu membandingkan tampilan.

## Uji 5: riwayat
Sebagai Ketua atau Super Admin, buka **Riwayat aktivitas**: upaya yang dibatalkan server tampil sebagai "DITOLAK server: mencoba mengubah bagian di luar wewenang ...", lengkap dengan pelaku dan jabatannya.

## Uji 6: halaman publik
Buka alamat Staging tanpa login: pengumuman, agenda, kontak pengurus, galeri, dan jumlah KK/jiwa tampil, tanpa NIK dan tanpa angka keuangan.

## Uji 7: cadangan lengkap
- Sebagai **Super Admin** atau **Ketua RT**: **Pengaturan, Unduh cadangan JSON**. Berkas yang terunduh harus **lengkap** (data warga dengan NIK, kas, surat, iuran). Di **Riwayat aktivitas** harus tercatat "Mengunduh cadangan lengkap" atas nama Anda.
- Sebagai **Sekretaris** atau **Bendahara**: tombol yang sama harus menolak dengan pesan "Hanya Super Admin dan Ketua RT yang dapat mengunduh cadangan lengkap".
- Berkas cadangan memuat data pribadi warga: simpan di tempat **privat** (jangan ke GitHub).

## Kabari hasilnya
Tulis uji mana yang berhasil atau janggal (tangkapan layar sangat membantu).
