# Database SAPA WARGA (Supabase)

Dua proyek terpisah. **Jangan pernah mencampur.**

| Lingkungan | Proyek | Dipakai oleh |
|---|---|---|
| Production | `sapawarga` | `sapa-warga-palebon` (branch `main`) |
| Staging | `sapawarga-staging` | `sapa-warga-staging` (branch `develop`) |

## Aturan
1. Setiap perubahan database dibuat sebagai **berkas baru** di `migrations/` (nama: `TAHUNBULANTANGGALJAM_deskripsi.sql`), tidak pernah mengubah berkas lama.
2. Jalankan di **Staging** dulu dan uji. Production hanya setelah persetujuan pemilik, dan didahului backup (ekspor JSON/Excel dari Pengaturan).
3. Hindari perintah yang menghapus atau mengosongkan data (`drop`, `truncate`, `delete` tanpa `where`). Gunakan pola expand-and-contract: tambah dulu, pindahkan, baru (setelah terbukti) rapikan.
4. Berkas migrasi ini ada di repo publik: **jangan menulis email, kata sandi, kunci rahasia, atau data warga di dalamnya.**

## Urutan migrasi
1. `20261213150048_skema_sapa_warga.sql`: tabel `rt_peran`, `rt_data`, `rt_publik`, RLS, bucket `galeri`.
2. `20261214000000_cabut_akses_rls_auto_enable.sql`: merapikan akses fungsi bawaan (aman di semua lingkungan).
3. `20261215100000_peran_jabatan.sql`: menambah jabatan `ketua`, `sekretaris`, `bendahara` (peran `pengurus` lama tetap sah).
4. `20261215100100_audit_log.sql`: tabel `rt_audit` (hanya-tambah), pencatat otomatis perubahan data, dan `catat_aktivitas`.

5. `20261216100000_akses_per_jabatan.sql`: fungsi server baca/tulis per jabatan (hanya menambah).
6. `20261216100100_tutup_akses_langsung.sql`: menutup akses langsung ke tabel dan membatasi galeri per jabatan. **Terapkan hanya setelah tampilan baru berjalan di lingkungan itu.**

7. `20261216100200_cadangan_lengkap.sql`: fungsi `ambil_cadangan()` untuk Super Admin dan Ketua RT (hanya menambah fungsi).

8. `20261217100000_super_admin_baca_semua.sql`: Super Admin boleh melihat semua bagian data (hanya-baca); menulis tetap hanya identitas dan kontak.

Rencana mundur dan pemulihan data ada di `rollback/`. Panduan rilis: `../PANDUAN-RILIS-PRODUCTION.md`.

**Status per lingkungan:** migrasi 1 dan 2 ada di Production dan Staging. Migrasi 3 sampai 5, 7, dan 8 **baru di Staging**; migrasi 6 belum diterapkan di mana pun. Production menunggu persetujuan pemilik.

## Akun super admin pertama (per lingkungan)
1. Dasbor Supabase proyek yang bersangkutan, **Authentication, Users, Add user** (centang Auto Confirm).
2. Jalankan di SQL (ganti emailnya, jangan simpan di repo):
```sql
insert into public.rt_peran (user_id, email, nama, peran)
select id, email, 'Super Admin', 'super_admin' from auth.users where email = 'EMAIL_ANDA'
on conflict (user_id) do update set peran = 'super_admin', aktif = true;
```

## Fungsi server
`functions/kelola-pengurus`: dipasang di kedua proyek dengan isi yang sama (hash identik). Memakai kunci service role milik Supabase di server, tidak pernah ada di repo.
