-- Fase 2.3: catatan aktivitas (audit log) per akun. Hanya-tambah (append-only), diisi dari SERVER, tidak berisi data pribadi warga.
create table if not exists public.rt_audit (
  id      bigint generated always as identity primary key,
  waktu   timestamptz not null default now(),
  user_id uuid,
  email   text,
  peran   text,
  aksi    text not null,
  objek   text not null,
  detail  jsonb not null default '{}'::jsonb,
  hasil   text not null default 'berhasil'
);
create index if not exists rt_audit_waktu_idx on public.rt_audit (waktu desc);
alter table public.rt_audit enable row level security;
revoke all on public.rt_audit from anon, authenticated;
grant select on public.rt_audit to authenticated;

create or replace function public.bisa_lihat_audit() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
     and exists (select 1 from public.rt_peran p where p.user_id = (select auth.uid()) and p.aktif and p.peran in ('super_admin', 'ketua'));
$$;
revoke execute on function public.bisa_lihat_audit() from public, anon;
grant  execute on function public.bisa_lihat_audit() to authenticated;
drop policy if exists audit_baca on public.rt_audit;
create policy audit_baca on public.rt_audit for select to authenticated using (public.bisa_lihat_audit());

-- Catatan tidak boleh diubah atau dihapus lewat jalur mana pun (termasuk akun super admin).
create or replace function public.rt_audit_tolak_ubah() returns trigger
language plpgsql set search_path = '' as $$
begin raise exception 'Catatan aktivitas tidak boleh diubah atau dihapus.'; end $$;
drop trigger if exists rt_audit_tolak_ubah on public.rt_audit;
create trigger rt_audit_tolak_ubah before update or delete on public.rt_audit for each row execute function public.rt_audit_tolak_ubah();

-- Setiap perubahan rt_data dicatat: siapa, jabatan, dan BAGIAN mana yang berubah (hanya nama bagian dan jumlah butir, bukan isinya).
create or replace function public.rt_data_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare k text; rincian jsonb := '{}'::jsonb; uid uuid := (select auth.uid()); p record;
begin
  select email, peran into p from public.rt_peran where user_id = uid;
  if tg_op = 'INSERT' then
    insert into public.rt_audit (user_id, email, peran, aksi, objek, detail)
    values (uid, p.email, p.peran, 'buat', 'rt_data', jsonb_build_object('versi', new.versi));
    return new;
  end if;
  for k in select jsonb_object_keys(new.data) union select jsonb_object_keys(old.data) loop
    if (old.data -> k) is distinct from (new.data -> k) then
      rincian := rincian || jsonb_build_object(k, jsonb_build_object(
        'sebelum', case when jsonb_typeof(old.data -> k) = 'array' then jsonb_array_length(old.data -> k) end,
        'sesudah', case when jsonb_typeof(new.data -> k) = 'array' then jsonb_array_length(new.data -> k) end));
    end if;
  end loop;
  if rincian <> '{}'::jsonb then
    insert into public.rt_audit (user_id, email, peran, aksi, objek, detail)
    values (uid, p.email, p.peran, 'ubah', 'rt_data', jsonb_build_object('versi', new.versi, 'bagian', rincian));
  end if;
  return new;
end $$;
revoke execute on function public.rt_data_audit() from public, anon, authenticated;
drop trigger if exists rt_data_audit on public.rt_data;
create trigger rt_data_audit after insert or update on public.rt_data for each row execute function public.rt_data_audit();

-- Peristiwa sesi (masuk, buka panel, keluar) dicatat lewat fungsi ber-whitelist; hanya untuk akun sendiri, aktif, dan lolos Authenticator.
create or replace function public.catat_aktivitas(p_aksi text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); p record;
begin
  if p_aksi not in ('masuk', 'buka_panel', 'keluar') then raise exception 'Aksi tidak dikenal.'; end if;
  if uid is null or coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then return; end if;
  select email, peran, aktif into p from public.rt_peran where user_id = uid;
  if p.aktif is not true then return; end if;
  if exists (select 1 from public.rt_audit a where a.user_id = uid and a.aksi = p_aksi and a.waktu > now() - interval '10 seconds') then return; end if;
  insert into public.rt_audit (user_id, email, peran, aksi, objek) values (uid, p.email, p.peran, p_aksi, 'sesi');
end $$;
revoke execute on function public.catat_aktivitas(text) from public, anon;
grant  execute on function public.catat_aktivitas(text) to authenticated;
