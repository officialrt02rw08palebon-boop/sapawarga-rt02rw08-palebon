-- ============================================================================
-- SAPA WARGA RT 02 RW 08 Palebon: skema Supabase (login email + Google Authenticator + peran)
-- Jalankan sekali di Supabase (SQL Editor) atau lewat Claude. Aman dijalankan ulang.
-- Aturan inti: data hanya bisa dibaca/ditulis oleh akun yang (1) punya peran AKTIF di tabel rt_peran
-- dan (2) sesinya sudah lolos kode Google Authenticator (jwt aal = 'aal2').
-- Publik hanya bisa MEMBACA ringkasan publik (rt_publik) dan melihat foto galeri.
-- ============================================================================

-- 1. Peran akun -------------------------------------------------------------
create table if not exists public.rt_peran (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email   text not null,
  nama    text,
  peran   text not null check (peran in ('super_admin', 'pengurus')),
  aktif   boolean not null default true,
  dibuat  timestamptz not null default now()
);
alter table public.rt_peran enable row level security;
drop policy if exists peran_sendiri on public.rt_peran;
create policy peran_sendiri on public.rt_peran for select to authenticated
  using (user_id = (select auth.uid()));            -- tiap akun hanya melihat barisnya sendiri; pengelolaan lewat fungsi server

-- 2. Fungsi bantu (tanpa SECURITY DEFINER: berjalan dengan hak pemanggil) ------
create or replace function public.pengurus_aal2() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
     and exists (select 1 from public.rt_peran p where p.user_id = (select auth.uid()) and p.aktif);
$$;
create or replace function public.saya_peran() returns text
language sql stable set search_path = '' as $$
  select p.peran from public.rt_peran p where p.user_id = (select auth.uid()) and p.aktif;
$$;
revoke execute on function public.pengurus_aal2() from public, anon;
revoke execute on function public.saya_peran() from public, anon;
grant  execute on function public.pengurus_aal2() to authenticated;
grant  execute on function public.saya_peran() to authenticated;

-- 3. Data lengkap RT (satu baris JSON, dengan nomor versi untuk menghindari tabrakan) ----
create table if not exists public.rt_data (
  id          integer primary key check (id = 1),
  data        jsonb not null,
  versi       integer not null default 1,
  diubah      timestamptz not null default now(),
  diubah_oleh uuid
);
create or replace function public.rt_data_versi() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.versi := old.versi + 1; new.diubah := now(); new.diubah_oleh := (select auth.uid());
  return new;
end $$;
drop trigger if exists rt_data_versi on public.rt_data;
create trigger rt_data_versi before update on public.rt_data for each row execute function public.rt_data_versi();
alter table public.rt_data enable row level security;
drop policy if exists data_baca on public.rt_data;   drop policy if exists data_tambah on public.rt_data;   drop policy if exists data_ubah on public.rt_data;
create policy data_baca   on public.rt_data for select to authenticated using (public.pengurus_aal2());
create policy data_tambah on public.rt_data for insert to authenticated with check (public.pengurus_aal2());
create policy data_ubah   on public.rt_data for update to authenticated using (public.pengurus_aal2()) with check (public.pengurus_aal2());

-- 4. Ringkasan publik (tanpa data pribadi) ----------------------------------
create table if not exists public.rt_publik (
  id     integer primary key check (id = 1),
  data   jsonb not null,
  diubah timestamptz not null default now()
);
alter table public.rt_publik enable row level security;
drop policy if exists publik_baca on public.rt_publik;   drop policy if exists publik_tambah on public.rt_publik;   drop policy if exists publik_ubah on public.rt_publik;
create policy publik_baca   on public.rt_publik for select to anon, authenticated using (true);
create policy publik_tambah on public.rt_publik for insert to authenticated with check (public.pengurus_aal2());
create policy publik_ubah   on public.rt_publik for update to authenticated using (public.pengurus_aal2()) with check (public.pengurus_aal2());

-- 5. Foto galeri kegiatan (bucket publik untuk dilihat, hanya pengurus aal2 yang bisa unggah/hapus) ----
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('galeri', 'galeri', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists galeri_lihat_pengurus on storage.objects;   drop policy if exists galeri_unggah on storage.objects;   drop policy if exists galeri_hapus on storage.objects;
create policy galeri_lihat_pengurus on storage.objects for select to authenticated using (bucket_id = 'galeri' and public.pengurus_aal2());
create policy galeri_unggah         on storage.objects for insert to authenticated with check (bucket_id = 'galeri' and public.pengurus_aal2());
create policy galeri_hapus          on storage.objects for delete to authenticated using (bucket_id = 'galeri' and public.pengurus_aal2());

-- 6. Super admin pertama: setelah akun dibuat di Authentication > Users, jalankan (ganti emailnya):
-- insert into public.rt_peran (user_id, email, nama, peran)
--   select id, email, 'Super Admin', 'super_admin' from auth.users where email = 'EMAIL_ANDA@contoh.com'
--   on conflict (user_id) do update set peran = 'super_admin', aktif = true;
