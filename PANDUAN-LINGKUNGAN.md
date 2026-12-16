# Panduan Lingkungan: Production, Staging, Development

Alur wajib: **Development, lalu Staging, lalu persetujuan pemilik, lalu Production.** Tidak ada jalur langsung ke Production.

| | Production | Staging |
|---|---|---|
| Branch GitHub | `main` | `develop` |
| Worker Cloudflare | `sapa-warga-palebon` | `sapa-warga-staging` |
| Supabase | `sapawarga` | `sapawarga-staging` |
| Data | data RT asli | data uji (dummy) |
| Tanda di layar | tanpa spanduk | spanduk oranye "LINGKUNGAN UJI (STAGING)" |

Cara kerja pemilihan database ada di `konfigurasi.js`: hanya alamat Production yang terdaftar memakai database Production; **semua alamat lain otomatis Staging.** Pemeriksa otomatis (`skrip/periksa-lingkungan.js`, jalan di GitHub Actions) menggagalkan perubahan yang menanam alamat database di berkas lain.

## A. GitHub (sekali saja)
1. **Buat branch `develop`:** di halaman repo klik tombol branch (tertulis `main`), ketik `develop`, pilih **Create branch**.
2. **Unggah paket Fase 1 ke branch `develop`, bukan `main`:** pilih branch `develop`, **Add file, Upload files**, seret semua berkas paket (isi ZIP), **Commit changes** ke `develop`.
   Folder tersembunyi `.github` sering tidak ikut terseret. Buat manual: **Add file, Create new file**, ketik nama `.github/workflows/periksa.yml`, tempel isi berkas itu dari ZIP, commit.
3. **Lindungi `main`:** Settings, Branches (atau Rules), tambahkan aturan untuk `main`: wajib Pull Request sebelum merge, wajib pemeriksaan **Periksa lingkungan** lulus, larang force push dan penghapusan branch. (Nama menu bisa sedikit berbeda; kirim tangkapan layar bila bingung.)

## B. Cloudflare (sekali saja)
1. **Production:** Workers & Pages, `sapa-warga-palebon`, Settings, Builds. Pastikan production branch `main`, dan matikan build untuk branch selain production bila ada pilihannya.
2. **Buat Staging:** Create application, From Git repository, GitHub, pilih repo yang sama.
   - Project name: `sapa-warga-staging` (harus sama dengan `name` di `wrangler.staging.jsonc`)
   - Production branch: `develop`
   - Build command: kosongkan
   - Deploy command: `npx wrangler deploy -c wrangler.staging.jsonc`
3. Setelah sukses, alamatnya `sapa-warga-staging.officialrt02rw08palebon.workers.dev`. Harus tampil **spanduk oranye**.

## C. Supabase Staging (sekali saja)
Dasbor proyek `sapawarga-staging`:
1. **Authentication, Sign In / Providers:** matikan **Allow new users to sign up**; pastikan **TOTP (MFA)** aktif.
2. **Authentication, Users, Add user** (Auto Confirm): buat satu akun uji. Gunakan email yang berbeda dari akun Production bila memungkinkan.
3. Minta Claude menetapkannya sebagai super admin di Staging.

## D. Alur kerja untuk setiap perubahan
1. Perubahan diunggah ke `develop` (atau cabang `feature/nama`). Staging ter-deploy otomatis.
2. Uji di Staging memakai akun dan data uji. **Jangan memasukkan data warga asli di Staging.**
3. Laporkan hasil ke pemilik; **tunggu persetujuan eksplisit.**
4. Buat **Pull Request** dari `develop` ke `main`; pastikan pemeriksaan hijau; merge.
5. Cloudflare men-deploy Production. Cek situs utama. Bila bermasalah, kembalikan ke deployment sebelumnya (Cloudflare, Deployments, Rollback).
6. Selalu **naikkan `CACHE` di `sw.js`** untuk setiap rilis.

## Uji manual Fase 2
Lihat `PANDUAN-UJI-FASE2.md`.

## E. Backup
- Sebelum rilis berisiko: **Pengaturan, Unduh cadangan JSON** (dan Excel). Simpan di tempat **privat** (Google Drive pribadi), **jangan ke GitHub** (repo ini publik). Cadangan memuat seluruh data RT.
- Pemulihan diuji dengan mengimpor cadangan ke **Staging**, bukan ke Production.
