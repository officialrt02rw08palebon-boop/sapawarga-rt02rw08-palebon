-- RENCANA MUNDUR untuk 20261216100100_tutup_akses_langsung.sql. Mengembalikan akses langsung ke tabel dan kebijakan galeri lama.
-- Pakai HANYA bila penutupan akses langsung menimbulkan masalah dan tampilan lama (yang membaca tabel langsung) perlu dijalankan lagi.
grant select, insert, update on public.rt_data to authenticated;
drop policy if exists data_baca on public.rt_data; drop policy if exists data_tambah on public.rt_data; drop policy if exists data_ubah on public.rt_data;
create policy data_baca   on public.rt_data for select to authenticated using (public.pengurus_aal2());
create policy data_tambah on public.rt_data for insert to authenticated with check (public.pengurus_aal2());
create policy data_ubah   on public.rt_data for update to authenticated using (public.pengurus_aal2()) with check (public.pengurus_aal2());

grant insert, update on public.rt_publik to authenticated;
drop policy if exists publik_tambah on public.rt_publik; drop policy if exists publik_ubah on public.rt_publik;
create policy publik_tambah on public.rt_publik for insert to authenticated with check (public.pengurus_aal2());
create policy publik_ubah   on public.rt_publik for update to authenticated using (public.pengurus_aal2()) with check (public.pengurus_aal2());

drop policy if exists galeri_lihat_pengurus on storage.objects; drop policy if exists galeri_unggah on storage.objects; drop policy if exists galeri_hapus on storage.objects;
create policy galeri_lihat_pengurus on storage.objects for select to authenticated using (bucket_id = 'galeri' and public.pengurus_aal2());
create policy galeri_unggah         on storage.objects for insert to authenticated with check (bucket_id = 'galeri' and public.pengurus_aal2());
create policy galeri_hapus          on storage.objects for delete to authenticated using (bucket_id = 'galeri' and public.pengurus_aal2());
