-- Cadangan lengkap: hanya Super Admin dan Ketua RT. Setiap unduhan tercatat di rt_audit (aksi 'cadangan').
-- Data dikirim utuh (termasuk NIK dan No. KK) KECUALI PIN lama. Super Admin tidak mendapat akses menjelajah data; hanya unduh cadangan.
-- Hanya menambah fungsi; tidak mengubah data.
create or replace function public.ambil_cadangan() returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_peran text := public.peran_aktif_aal2(); v_uid uuid := (select auth.uid()); r record; v_email text; d jsonb;
begin
  if v_peran not in ('super_admin', 'ketua') then
    raise exception 'Hanya Super Admin atau Ketua RT yang dapat mengunduh cadangan lengkap.' using errcode = '42501';
  end if;
  select x.data, x.versi into r from public.rt_data x where x.id = 1;
  if not found then return null; end if;
  d := r.data;
  if jsonb_typeof(d -> 'pengaturan') = 'object' then d := jsonb_set(d, '{pengaturan}', (d -> 'pengaturan') - 'pin'); end if;
  select p.email into v_email from public.rt_peran p where p.user_id = v_uid;
  insert into public.rt_audit (user_id, email, peran, aksi, objek, detail)
  values (v_uid, v_email, v_peran, 'cadangan', 'rt_data', jsonb_build_object('versi', r.versi));
  return jsonb_build_object('versi', r.versi, 'data', d);
end $$;
revoke execute on function public.ambil_cadangan() from public, anon;
grant  execute on function public.ambil_cadangan() to authenticated;
