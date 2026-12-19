-- Fase 3A (tahap 2 dari 2): MENUTUP akses langsung ke tabel data. Terapkan HANYA setelah tampilan baru (yang memakai
-- ambil_data/simpan_data) sudah berjalan di lingkungan itu. Sesudah ini, satu-satunya jalan baca/tulis data RT adalah fungsi
-- server yang memeriksa jabatan. Pengunjung tetap bisa membaca ringkasan publik. Bersifat membatasi (bukan menghapus data).

-- 1. rt_data: tidak ada lagi akses tabel langsung untuk akun login
drop policy if exists data_baca   on public.rt_data;
drop policy if exists data_tambah on public.rt_data;
drop policy if exists data_ubah   on public.rt_data;
revoke all on public.rt_data from anon, authenticated;

-- 2. rt_publik: hanya baca; penulisan dilakukan server
drop policy if exists publik_tambah on public.rt_publik;
drop policy if exists publik_ubah   on public.rt_publik;
revoke insert, update, delete, truncate on public.rt_publik from anon, authenticated;

-- 3. Galeri foto: hanya jabatan yang berhak menulis bagian "info" (Sekretaris) yang boleh unggah atau hapus
create or replace function public.bisa_tulis(p_kunci text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
     and exists (select 1 from public.rt_peran p where p.user_id = (select auth.uid()) and p.aktif
                 and p_kunci = any (public.kunci_izin(public.izin_peran(p.peran) -> 'tulis', 'atas')));
$$;
create or replace function public.bisa_baca(p_kunci text) returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
     and exists (select 1 from public.rt_peran p where p.user_id = (select auth.uid()) and p.aktif
                 and p_kunci = any (public.kunci_izin(public.izin_peran(p.peran) -> 'baca', 'atas')));
$$;
revoke execute on function public.bisa_tulis(text), public.bisa_baca(text) from public, anon;
grant  execute on function public.bisa_tulis(text), public.bisa_baca(text) to authenticated;

drop policy if exists galeri_lihat_pengurus on storage.objects;
drop policy if exists galeri_unggah         on storage.objects;
drop policy if exists galeri_hapus          on storage.objects;
create policy galeri_lihat_pengurus on storage.objects for select to authenticated using (bucket_id = 'galeri' and public.bisa_baca('galeri'));
create policy galeri_unggah         on storage.objects for insert to authenticated with check (bucket_id = 'galeri' and public.bisa_tulis('galeri'));
create policy galeri_hapus          on storage.objects for delete to authenticated using (bucket_id = 'galeri' and public.bisa_tulis('galeri'));
