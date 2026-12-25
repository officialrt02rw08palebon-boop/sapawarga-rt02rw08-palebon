# Panduan rilis ke Production (website utama)

Rilis hanya dilakukan dengan persetujuan eksplisit pemilik. Tiap langkah SQL di Production perlu persetujuan sendiri. Urutan di bawah **tidak boleh dibalik**.

## Syarat sebelum mulai (semua harus terpenuhi)
1. Uji manual Staging lulus untuk **keempat jabatan** (`PANDUAN-UJI-FASE3A.md`), termasuk Sekretaris dan Bendahara.
2. Migrasi B (tutup akses langsung) sudah diterapkan dan diuji **di Staging**.
3. **Cadangan Production** sudah diunduh (Pengaturan, Unduh cadangan JSON) dan disimpan di tempat privat. Foto galeri di Storage dicadangkan terpisah (unduh manual).
4. Pemeriksaan GitHub (Periksa lingkungan) hijau pada Pull Request `develop` ke `main`.
5. Pemilik sudah menentukan: tombol Keluar, dan peringatan kontak pengurus tanpa nama.

## Urutan rilis
| # | Langkah | Siapa | Catatan |
|---|---|---|---|
| 1 | Terapkan migrasi **peran_jabatan, audit_log, akses_per_jabatan, cadangan_lengkap, super_admin_baca_semua** ke Production, satu per satu | Claude (dengan persetujuan) | Hanya menambah. Tampilan lama tetap berjalan karena akses langsung belum ditutup. Periksa tiap langkah. |
| 2 | Pasang fungsi server **kelola-pengurus** versi baru | Claude | Daftar jabatan baru dan pencatatan audit |
| 3 | Gabungkan `develop` ke `main` lewat Pull Request | Pemilik | Cloudflare membangun otomatis. Tunggu **Success**. |
| 4 | Periksa website utama: login Super Admin, semua menu tampil, Ringkas tidak kosong, tidak ada spanduk oranye | Pemilik dan Claude | Muat ulang paksa (cache) |
| 5 | Terapkan migrasi **tutup_akses_langsung** ke Production | Claude (dengan persetujuan) | HANYA setelah langkah 4 berhasil |
| 6 | Buat akun **Ketua RT, Sekretaris, Bendahara** di Production lewat Kelola pengurus (email milik masing-masing) | Pemilik | Tiap orang memasang Authenticator di HP sendiri dan mengganti kata sandi sementara |
| 7 | Isi data oleh jabatan yang berwenang. Unduh cadangan setelah sesi pertama | Pengurus | |

Penting: sesudah langkah 5, Super Admin **tidak bisa lagi memasukkan** data warga atau kas. Akun jabatan harus sudah siap (langkah 6).

## Rencana mundur
| Masalah | Tindakan |
|---|---|
| Tampilan baru bermasalah | Cloudflare, Worker `sapa-warga-palebon`, Deployments, pilih deployment 14 Des, **Rollback**. Aman selama migrasi B belum diterapkan. |
| Setelah migrasi B ada masalah | Jalankan `supabase/rollback/mundur_tutup_akses_langsung.sql` (mengembalikan akses langsung), lalu rollback tampilan bila perlu. |
| Izin Super Admin perlu dikembalikan | `supabase/rollback/mundur_super_admin_baca_semua.sql` |
| Migrasi tambahan (peran, audit, fungsi) | Boleh dibiarkan. Hanya menambah, tidak mengganggu tampilan lama. |
| Data rusak atau terhapus | `supabase/rollback/pulihkan_dari_cadangan.sql` dengan cadangan terbaru. Latihannya sudah berhasil di Staging. |

## Setelah rilis
Periksa Riwayat aktivitas (login, perubahan), pastikan hanya jabatan berwenang yang mengubah bagiannya, dan jadwalkan cadangan rutin (minimal setelah setiap sesi input besar).
