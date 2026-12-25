# SAPA WARGA: Sistem Informasi dan Pelayanan Warga RT 02 RW 08 Palebon

Website untuk pengurus dan warga RT 02 RW 08, Kelurahan Palebon, Kecamatan Pedurungan, Kota Semarang.
Warga membaca pengumuman, agenda, kontak pengurus, dan galeri kegiatan. Pengurus mengelola data warga, iuran, kas, dan surat pengantar lewat panel yang dilindungi login.

Frontend-nya murni HTML, CSS, dan JavaScript (tanpa framework dan tanpa build). Data tersimpan online di Supabase.

## Cara kerja (arsitektur saat ini)

| Bagian | Teknologi | Keterangan |
|---|---|---|
| Website | Cloudflare Workers (static assets) | Deploy otomatis dari branch `main` lewat `wrangler.jsonc`. |
| Data | Supabase (Postgres + Row Level Security) | Data lengkap RT di tabel `rt_data`, ringkasan publik di `rt_publik`. |
| Login | Supabase Auth | Email + kata sandi, lalu kode 6 angka Google Authenticator (TOTP). |
| Peran | Tabel `rt_peran` | `super_admin` dan `pengurus`. Hanya akun aktif yang lolos Authenticator (aal2) yang boleh membaca atau menulis data. |
| Galeri | Supabase Storage (bucket `galeri`) | Publik boleh melihat, hanya pengurus aal2 yang boleh unggah atau hapus. |
| Kelola pengurus | Edge Function `kelola-pengurus` | Khusus super admin: tambah, nonaktifkan, reset kata sandi dan Authenticator. |

Penghubung antara halaman dan Supabase ada di `sinkron.js`. File `app.js` tetap berisi logika aplikasi (warga, iuran, kas, surat).

- **Pengunjung biasa** hanya menerima ringkasan publik. Tidak ada data pribadi warga (NIK, KK) di perangkat mereka.
- **Pengurus** yang sudah login punya salinan data di perangkatnya; tiap perubahan dikirim ke Supabase dan perubahan pengurus lain digabung otomatis.
- PIN 4 angka bawaan template tidak dipakai lagi. Di perangkat yang sudah terhubung, tiap sesi baru (tab atau browser dibuka ulang) panel meminta **kode 6 angka Google Authenticator**.

Panduan rilis ke Production: `PANDUAN-RILIS-PRODUCTION.md`.

Skema database dan fungsi server ada di `supabase/` dan panduan pemasangannya di `PANDUAN-SETUP.md`. Berkas `*.md`, `supabase/`, dan `.claude/` tidak ikut tayang di website (lihat `.assetsignore`).

## Fitur

- **Halaman publik:** hero dengan hitung mundur agenda terdekat, papan pengumuman (bisa disematkan), agenda, kontak pengurus dengan tombol WhatsApp, galeri kegiatan.
- **Ringkas:** jumlah KK dan jiwa, persentase iuran bulan ini, saldo kas, grafik kas, daftar warga yang perlu diingatkan.
- **Data warga dan KK:** tambah, ubah, hapus, anggota keluarga lengkap, pencarian dan penyaringan.
- **Iuran bulanan per KK:** tandai lunas sekali ketuk (otomatis masuk kas), tunggakan, rekap, pengingat WhatsApp.
- **Kas RT:** pemasukan dan pengeluaran per kategori, saldo, grafik.
- **Pengumuman, agenda, dan galeri:** dikelola dari panel, tampil di halaman publik.
- **Surat pengantar:** isi otomatis dari data warga, nomor surat otomatis, siap cetak A4 atau simpan PDF.
- **Ekspor dan impor Excel (.xlsx):** data warga, kas, dan iuran dapat diekspor; warga dan kas dapat diimpor kembali. Cadangan lengkap tetap berupa JSON.
- **Tampilan:** mode terang atau gelap, warna dan huruf bisa diatur. Bisa dipasang di HP (PWA).

## Akun, jabatan, dan riwayat aktivitas

Setiap orang punya akun sendiri (email, kata sandi, Google Authenticator sendiri). Jabatan: **Super Admin, Ketua RT, Sekretaris, Bendahara**. Super Admin bukan otomatis Ketua RT. Di header panel tampil penanda "jabatan · nama"; **Ganti akun** tersedia di penanda itu dan di layar kode Authenticator, dan menghapus data serta sesi di HP. Riwayat aktivitas (siapa, kapan, bagian mana yang berubah; tanpa isi data pribadi) hanya bisa dilihat Super Admin dan Ketua RT, dicatat oleh server, dan tidak dapat diubah atau dihapus.

### Hak akses per jabatan (dijaga SERVER)

Pembacaan dan penyimpanan data lewat fungsi database yang memeriksa jabatan. Yang di luar wewenang **tidak dikirim** (dibaca) dan **ditolak** (ditulis), dan upaya melanggar tercatat di riwayat aktivitas.

| Bagian data | Super Admin | Ketua RT | Sekretaris | Bendahara |
|---|---|---|---|---|
| Data warga, KK, mutasi | baca | baca | **tulis** | baca, tanpa NIK dan No. KK |
| Surat dan nomor surat | baca | baca | **tulis** | tidak ada |
| Pengumuman, agenda, galeri | baca | baca | **tulis** | baca |
| Kas, iuran, arisan | baca | baca | tidak ada | **tulis** |
| Besaran iuran dan cara bayar | baca | baca | tidak ada | **tulis** |
| Identitas RT dan kontak pengurus | **tulis** | **tulis** | baca | baca |
| Riwayat aktivitas | baca | baca | tidak ada | tidak ada |
| Unduh cadangan lengkap (tercatat) | **ya** | **ya** | tidak | tidak |
| Kelola akun dan jabatan | **ya** | tidak | tidak | tidak |

Super Admin dapat **melihat semua menu** untuk pengecekan, tetapi hanya mengubah identitas RT dan kontak pengurus (dan mengelola akun); data operasional hanya diubah jabatan yang berwenang.

Matriks ini hanya ditulis di satu tempat: fungsi `izin_peran()` di `supabase/migrations/20261216100000_akses_per_jabatan.sql`. Ringkasan publik dibuat server dari data lengkap. PIN lama tidak pernah dikirim ke siapa pun.

## Lingkungan: Production dan Staging

Ada dua lingkungan yang terpisah penuh: **Production** (branch `main`, data RT asli) dan **Staging** (branch `develop`, data uji). Alur wajib: Development, Staging, persetujuan pemilik, Production. Pemilihan database dilakukan `konfigurasi.js` (alamat tak dikenal selalu Staging) dan dijaga pemeriksa otomatis. Panduan lengkap: `PANDUAN-LINGKUNGAN.md`; database: `supabase/README.md`.

## Deploy dan perubahan

1. Ubah berkas di repo ini lalu `git push` ke `main`. Cloudflare membangun dan men-deploy otomatis (nama proyek di Cloudflare harus sama dengan `name` di `wrangler.jsonc`).
2. **Setiap kali berkas situs berubah, naikkan `CACHE` di `sw.js`** (mis. `website-rt-v17` menjadi `v18`). Kalau tidak, HP pengurus bisa terus memakai berkas lama dari cache.
3. Perubahan database (SQL, RLS) dan fungsi server dilakukan di Supabase, bukan lewat push ke GitHub.

## Keamanan

- Kunci yang ada di `sinkron.js` adalah kunci **publik** (publishable). Jangan pernah menaruh kunci `service_role` atau kunci rahasia lain di repo ini.
- Keamanan data dijaga oleh aturan database (RLS), bukan oleh tampilan. Jangan mematikan RLS pada tabel mana pun.
- Pendaftaran sendiri di Supabase Auth dimatikan. Akun pengurus dibuat oleh super admin.
- Kehilangan HP Authenticator: minta super admin memakai **Reset Authenticator**.
- Jangan mengunggah data warga asli (NIK, KK) ke berkas di repo, termasuk `data.js` (isinya data contoh fiktif).

## Struktur folder

```
├── index.html            kerangka halaman
├── tema.css / tema.js    token warna, huruf, sudut; nama RT
├── style.css             tampilan, animasi, gaya cetak A4
├── data.js               skema dan data contoh (fiktif)
├── app.js                logika aplikasi (router, warga, iuran, kas, surat)
├── sinkron.js            login Authenticator, sinkronisasi Supabase, galeri, kelola pengurus
├── xlsx.js               pembaca dan penulis berkas Excel (.xlsx), tanpa pustaka luar
├── konfigurasi.js        memilih database (Production atau Staging) menurut alamat website
├── wrangler.staging.jsonc  konfigurasi deploy Worker Staging
├── skrip/                pemeriksa keselamatan lingkungan (dijalankan GitHub Actions)
├── .github/workflows/    pemeriksaan otomatis untuk Pull Request
├── PANDUAN-LINGKUNGAN.md panduan Production/Staging/Development
├── sw.js                 service worker (offline); naikkan CACHE tiap perubahan
├── manifest.webmanifest  info PWA
├── wrangler.jsonc        konfigurasi deploy Cloudflare
├── .assetsignore         berkas yang tidak ikut tayang
├── supabase/             skema.sql dan fungsi server kelola-pengurus
├── PANDUAN-SETUP.md      panduan pemasangan Supabase dan Cloudflare
├── DESIGN.md             aturan desain
├── AGENTS.md             ringkasan untuk agen AI
└── img/                  logo, foto contoh
```

## Ganti logo dan foto

Semua path gambar ada di objek `window.GAMBAR` di bagian atas `data.js`. Cara termudah: timpa berkas di `img/` dengan nama yang sama.

| Berkas | Tampil di | Ukuran disarankan |
|---|---|---|
| `img/logo.svg` | header dan kop surat | persegi, 256x256 |
| `img/hero-lingkungan.svg` | foto besar di beranda | 1600x1000 |
| `img/pengurus-1..4.svg` | kontak pengurus | 400x400 |

Foto galeri kegiatan diunggah dari panel pengurus (disimpan di Supabase Storage), bukan dari folder `img/`.

## Ubah tampilan dan kode

Warna, huruf, dan sudut diatur di `tema.css` atau lewat **Pengaturan > Tampilan**. Aturan untuk agen AI dan penambahan fitur ada di `AGENTS.md` dan `DESIGN.md`.

## Lisensi

Lisensi Nonkomersial Maliki Studio (lihat `LICENSE`): gratis dipakai untuk organisasi sendiri dan boleh diubah, **wajib mencantumkan kreator** (Template oleh Maliki Saputra, @malikisaputra), dan **tidak boleh diperjualbelikan** tanpa izin.

---

**Kredit:** Template oleh Maliki Saputra (@malikisaputra) — [https://malikisaputra.biz.id](https://malikisaputra.biz.id). Kredit di footer dan kepala berkas wajib dipertahankan (lihat LICENSE).
