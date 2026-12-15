# Panduan setup: login email + Google Authenticator + super admin + galeri

Proyek Supabase: `https://wqwzctkmourfnwiofggm.supabase.co` (sudah diisi di `sinkron.js`).
Kunci di `sinkron.js` adalah kunci PUBLIK (aman). Jangan pernah menaruh kunci `service_role`/`secret` di repo.

## A. Sisi Supabase (dikerjakan sekali)
1. Jalankan `supabase/skema.sql` (tabel, aturan keamanan RLS, bucket foto `galeri`).
2. Deploy fungsi `supabase/functions/kelola-pengurus` (untuk tombol "Kelola pengurus" super admin).
3. Dasbor Supabase, **Authentication → Users → Add user**: buat akun Anda (email + kata sandi kuat, centang Auto Confirm).
4. Jadikan akun itu super admin dengan SQL di bagian 6 `skema.sql` (ganti emailnya).
5. **Authentication → Sign In / Providers**: matikan **Allow new users to sign up**. Pastikan MFA (TOTP) aktif.
   (Tanpa langkah ini pun orang asing tidak bisa membaca data karena tidak punya peran, tetapi tetap matikan.)

## B. Sisi website
1. Unggah semua berkas proyek ini ke repo GitHub (timpa yang lama), termasuk `wrangler.jsonc` dan `.assetsignore`.
   Hubungkan repo ke Cloudflare: Workers & Pages → Create application → From Git repository → GitHub → pilih repo.
   Nama proyek harus sama dengan `name` di `wrangler.jsonc` (`sapa-warga-palebon`). Build command: kosong. Deploy command: `npx wrangler deploy`.
   Setiap `git push` ke `main` lalu deploy otomatis. (Worker yang dibuat lewat "Upload your static files" TIDAK terhubung ke GitHub.)
2. Buka website, klik **Pengurus**, masuk dengan email + kata sandi. Pertama kali Anda diminta memindai kode QR
   dengan Google Authenticator, lalu mengetik kode 6 angka. Daftarkan Authenticator di 2 HP bila perlu (cadangan).
3. Di **Pengaturan**: ubah identitas RT, lalu **Kosongkan data contoh** sebelum mengisi data warga asli.
4. **Pengaturan → Kelola pengurus**: tambah akun pengurus lain (kata sandi sementara); mereka memasang Authenticator saat login pertama.

## Aturan penting
- Hanya akun dengan peran AKTIF + kode Authenticator yang boleh membaca data warga. Pengunjung hanya melihat ringkasan publik.
- Kehilangan HP: super admin memakai **Reset Authenticator** pada akun itu. Kalau super admin sendiri terkunci, reset lewat
  dasbor Supabase (Authentication → Users → akun → hapus faktor MFA).
- Foto galeri: JPG/PNG/WebP, dikecilkan otomatis, maksimal 5 MB per berkas. Minta izin warga untuk foto yang jelas menampakkan wajah, terutama anak.
- Jangan hapus kredit `@malikisaputra` (syarat lisensi).
