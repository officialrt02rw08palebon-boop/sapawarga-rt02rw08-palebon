-- PEMULIHAN DATA dari berkas cadangan JSON (hasil "Unduh cadangan JSON" oleh Super Admin atau Ketua RT).
-- Dijalankan oleh pengelola di SQL Editor Supabase, sesudah persetujuan pemilik. Latihannya sudah berhasil di Staging.
-- LANGKAH:
--   1. Unduh cadangan JSON TERBARU dari kondisi sekarang (jika masih bisa), sebagai jaring pengaman tambahan.
--   2. Ganti ISI_CADANGAN_DI_SINI dengan seluruh isi berkas cadangan (satu blok, di dalam tanda $cadangan$ ... $cadangan$).
--   3. Jalankan semuanya. Versi data naik otomatis, sehingga HP pengurus menarik data yang dipulihkan pada sinkronisasi berikutnya.
--   4. Minta satu pengurus membuka aplikasi dan memeriksa Ringkas, Warga, dan Kas.
-- Jangan menyimpan berkas yang sudah berisi data warga di repo (repo ini publik).
update public.rt_data set data = $cadangan$ISI_CADANGAN_DI_SINI$cadangan$::jsonb where id = 1;
select public.perbarui_publik((select data from public.rt_data where id = 1));
insert into public.rt_audit (aksi, objek, detail, hasil) values ('pulihkan_cadangan', 'rt_data', '{"catatan":"dipulihkan oleh pengelola dari berkas cadangan"}'::jsonb, 'berhasil');
-- Catatan: foto galeri ada di Storage dan TIDAK ada di cadangan JSON; unduh foto secara terpisah bila perlu.
