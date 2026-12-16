# Panduan uji manual Fase 2 (di STAGING saja)

Alamat: `https://sapa-warga-staging.officialrt02rw08palebon.workers.dev` (harus ada spanduk oranye).
Jangan memasukkan data warga asli. Database Staging sudah memakai migrasi Fase 2; Production belum.

## Persiapan
Unggah isi paket Fase 2 ke branch **develop** (bukan main), tunggu build Staging **Success**, lalu buka alamat di atas di **tab penyamaran**.

## Uji 0: halaman Ringkas tidak kosong
Setelah masuk, menu **Ringkas** harus menampilkan kartu sapaan, 4 kartu angka (kepala keluarga, jiwa, persentase iuran, saldo kas), grafik kas 6 bulan, "Perlu diingatkan", "Agenda terdekat", dan "Aksi cepat". Bila areanya kosong, kirim tangkapan layar.

## Uji 1: ganti akun dan penanda
1. Masuk sebagai akun uji (email, kata sandi, kode Authenticator).
2. Di header harus tampil penanda **"Super Admin · nama"** di sebelah tombol Keluar. Ketuk penanda: muncul nama, email, jabatan, dan tombol **Ganti akun**.
3. Tutup tab, buka lagi, tekan **Pengurus**: layar kode Authenticator harus punya tombol **"Bukan Anda? Ganti akun"**.

## Uji 2: jabatan
1. Pengaturan, **Kelola pengurus**, **Tambah pengurus**: buat 3 akun uji dengan email berbeda (boleh `namaanda+ketua@gmail.com`, `+sekretaris`, `+bendahara`), jabatan sesuai, kata sandi sementara dari tombol acak.
2. Daftar akun harus menampilkan jabatan masing-masing, dengan pilihan untuk mengubah jabatan.

## Uji 3: satu HP, empat akun bergantian
Untuk tiap akun: masuk, pasang Authenticator (beri nama jelas, mis. "STAGING - Sekretaris"), ubah satu data uji (mis. tambah transaksi kas contoh), lalu **Ganti akun**. Pastikan akun berikutnya tidak melihat sesi akun sebelumnya.

## Uji 4: riwayat aktivitas
Sebagai Super Admin, buka Pengaturan, **Riwayat aktivitas**. Harus tampil: masuk, buka panel, perubahan data (nama bagian dan jumlah), pembuatan akun, perubahan jabatan, keluar, masing-masing dengan akun dan jabatan pelakunya. Isi data tidak boleh tampil.
Sebagai Sekretaris atau Bendahara, tombol **Riwayat aktivitas** tidak boleh ada.

## Kabari hasilnya
Tulis uji mana yang berhasil atau gagal, dan kirim tangkapan layar bila ada yang janggal.
