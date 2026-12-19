-- Fase 3A (tahap 1 dari 2, hanya MENAMBAH): akses data per jabatan, dijaga SERVER.
-- Data RT tetap satu baris JSON (rt_data), tetapi pembacaan dan penyimpanan kini lewat fungsi yang memeriksa jabatan:
--   ambil_data()      : hanya mengirim bagian yang boleh dibaca jabatan itu (Bendahara: tanpa NIK dan No. KK)
--   simpan_data()     : hanya menerapkan bagian yang boleh ditulis jabatan itu; yang lain diabaikan, upaya mengubah bagian "hanya-baca" dicatat
--   buat_data_awal()  : membuat data pertama (hanya Super Admin atau Ketua RT)
--   izin_saya()       : daftar izin untuk tampilan (menu, penjaga)
-- Ringkasan publik (rt_publik) kini dibuat oleh server dari data lengkap, bukan oleh peramban.
-- Tahap 2 (20261216100100) menutup akses langsung ke tabel. Matriks izin ada di izin_peran() SATU-SATUNYA tempat.

-- 1. Definisi kelompok data dan izin per jabatan ------------------------------------------------------------
create or replace function public.kelompok_data() returns jsonb language sql immutable set search_path = '' as $$
  select '{
    "warga":           {"atas": ["kk", "mutasi"],                       "pengaturan": []},
    "surat":           {"atas": ["surat", "nomorSurat"],                "pengaturan": []},
    "info":            {"atas": ["info", "galeri"],                     "pengaturan": []},
    "keuangan":        {"atas": ["kas", "iuran", "arisan", "tuanRumah"], "pengaturan": []},
    "identitas":       {"atas": ["pengurus"],                           "pengaturan": ["rt", "rw", "kelurahan", "kecamatan", "kota", "provinsi", "alamat", "logo"]},
    "uang_pengaturan": {"atas": [],                                     "pengaturan": ["iuran", "iuranKontrak", "iuranMeja", "iuranMulai", "iuranSampah", "caraBayar", "pembagian"]}
  }'::jsonb;
$$;

create or replace function public.izin_peran(p_peran text) returns jsonb language sql immutable set search_path = '' as $$
  select (case p_peran
    when 'super_admin' then '{"baca": ["identitas"], "tulis": ["identitas"], "tanpa_pii": false}'
    when 'ketua'       then '{"baca": ["warga", "surat", "info", "keuangan", "identitas", "uang_pengaturan"], "tulis": ["identitas"], "tanpa_pii": false}'
    when 'sekretaris'  then '{"baca": ["warga", "surat", "info", "identitas"], "tulis": ["warga", "surat", "info"], "tanpa_pii": false}'
    when 'bendahara'   then '{"baca": ["warga", "info", "keuangan", "identitas", "uang_pengaturan"], "tulis": ["keuangan", "uang_pengaturan"], "tanpa_pii": true}'
    else '{"baca": [], "tulis": [], "tanpa_pii": false}'
  end)::jsonb;
$$;

create or replace function public.kunci_izin(p_daftar jsonb, p_jenis text) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct x), '{}'::text[]) from (
    select jsonb_array_elements_text(public.kelompok_data() -> g -> p_jenis) as x
    from jsonb_array_elements_text(p_daftar) as g) t;
$$;

create or replace function public.kosong_json(x jsonb) returns boolean language sql immutable set search_path = '' as $$
  select x is null or x in ('null'::jsonb, '[]'::jsonb, '{}'::jsonb);
$$;

-- 2. Proyeksi data menurut jabatan ----------------------------------------------------------------------------
create or replace function public.hapus_pii(d jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(d -> 'kk') = 'array' then
    d := jsonb_set(d, '{kk}', coalesce((
      select jsonb_agg(case when jsonb_typeof(k) = 'object' then (k - 'noKK') ||
               case when jsonb_typeof(k -> 'anggota') = 'array' then jsonb_build_object('anggota', coalesce((
                 select jsonb_agg(case when jsonb_typeof(a) = 'object' then a - 'nik' else a end order by o2)
                 from jsonb_array_elements(k -> 'anggota') with ordinality as t2(a, o2)), '[]'::jsonb)) else '{}'::jsonb end
             else k end order by o1)
      from jsonb_array_elements(d -> 'kk') with ordinality as t1(k, o1)), '[]'::jsonb));
  end if;
  if jsonb_typeof(d -> 'mutasi') = 'array' then
    d := jsonb_set(d, '{mutasi}', coalesce((
      select jsonb_agg(case when jsonb_typeof(m) = 'object' then m - 'nik' else m end order by o)
      from jsonb_array_elements(d -> 'mutasi') with ordinality as t(m, o)), '[]'::jsonb));
  end if;
  return d;
end $$;

create or replace function public.proyeksi_data(d jsonb, p_peran text) returns jsonb language plpgsql stable set search_path = '' as $$
declare
  iz jsonb := public.izin_peran(p_peran);
  atas text[] := public.kunci_izin(iz -> 'baca', 'atas');
  peng text[] := public.kunci_izin(iz -> 'baca', 'pengaturan');
  hasil jsonb := '{}'::jsonb; sub jsonb := '{}'::jsonb; k text;
begin
  if jsonb_exists(d, 'versi') then hasil := jsonb_build_object('versi', d -> 'versi'); end if;
  foreach k in array atas loop if jsonb_exists(d, k) then hasil := hasil || jsonb_build_object(k, d -> k); end if; end loop;
  foreach k in array peng loop if jsonb_exists(d -> 'pengaturan', k) then sub := sub || jsonb_build_object(k, d -> 'pengaturan' -> k); end if; end loop;
  if sub <> '{}'::jsonb then hasil := hasil || jsonb_build_object('pengaturan', sub); end if;
  if (iz ->> 'tanpa_pii')::boolean then hasil := public.hapus_pii(hasil); end if;
  return hasil;
end $$;

-- 3. Ringkasan publik dibuat server (padanan ringkasPublik() di peramban: tanpa angka keuangan, tanpa data pribadi) ----
create or replace function public.bangun_publik(d jsonb) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'pengaturan', coalesce((select jsonb_object_agg(key, value) from jsonb_each(coalesce(d -> 'pengaturan', '{}'::jsonb))
                            where key in ('rt', 'rw', 'kelurahan', 'kecamatan', 'kota', 'provinsi', 'alamat', 'caraBayar')), '{}'::jsonb),
    'pengurus', coalesce((select jsonb_agg(jsonb_build_object('jabatan', x -> 'jabatan', 'nama', x -> 'nama', 'wa', x -> 'wa') order by o)
                          from jsonb_array_elements(coalesce(d -> 'pengurus', '[]'::jsonb)) with ordinality as t(x, o)), '[]'::jsonb),
    'info', coalesce(d -> 'info', '[]'::jsonb),
    'galeri', coalesce(d -> 'galeri', '[]'::jsonb),
    'statistik', jsonb_build_object(
      'kk', (select count(*) from jsonb_array_elements(coalesce(d -> 'kk', '[]'::jsonb)) k where (k -> 'aktif') is distinct from 'false'::jsonb),
      'jiwa', (select count(*) from jsonb_array_elements(coalesce(d -> 'kk', '[]'::jsonb)) k, jsonb_array_elements(coalesce(k -> 'anggota', '[]'::jsonb)) a
               where (k -> 'aktif') is distinct from 'false'::jsonb and (a -> 'aktif') is distinct from 'false'::jsonb)));
$$;

create or replace function public.perbarui_publik(d jsonb) returns void language sql security definer set search_path = '' as $$
  insert into public.rt_publik (id, data, diubah) values (1, public.bangun_publik(d), now())
  on conflict (id) do update set data = excluded.data, diubah = excluded.diubah;
$$;

-- 4. Pemeriksa sesi: akun aktif + Authenticator (aal2) ------------------------------------------------------------
create or replace function public.peran_aktif_aal2() returns text language plpgsql stable security definer set search_path = '' as $$
declare p text;
begin
  if coalesce((select auth.jwt() ->> 'aal'), '') <> 'aal2' then raise exception 'Butuh verifikasi Google Authenticator.' using errcode = '42501'; end if;
  select r.peran into p from public.rt_peran r where r.user_id = (select auth.uid()) and r.aktif;
  if p is null then raise exception 'Akun tidak berwenang.' using errcode = '42501'; end if;
  return p;
end $$;

-- 5. Fungsi yang dipanggil tampilan ---------------------------------------------------------------------------
create or replace function public.izin_saya() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_peran text := public.peran_aktif_aal2(); iz jsonb;
begin
  iz := public.izin_peran(v_peran);
  return jsonb_build_object('peran', v_peran, 'tanpa_pii', iz -> 'tanpa_pii',
    'baca',  jsonb_build_object('atas', to_jsonb(public.kunci_izin(iz -> 'baca', 'atas')),  'pengaturan', to_jsonb(public.kunci_izin(iz -> 'baca', 'pengaturan'))),
    'tulis', jsonb_build_object('atas', to_jsonb(public.kunci_izin(iz -> 'tulis', 'atas')), 'pengaturan', to_jsonb(public.kunci_izin(iz -> 'tulis', 'pengaturan'))));
end $$;

create or replace function public.ambil_data() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_peran text := public.peran_aktif_aal2(); r record;
begin
  select d.data, d.versi into r from public.rt_data d where d.id = 1;
  if not found then return null; end if;
  return jsonb_build_object('versi', r.versi, 'data', public.proyeksi_data(r.data, v_peran));
end $$;

create or replace function public.buat_data_awal(p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_peran text := public.peran_aktif_aal2(); v integer; d jsonb := p_data;
begin
  if v_peran not in ('super_admin', 'ketua') then raise exception 'Hanya Super Admin atau Ketua RT yang dapat membuat data awal.' using errcode = '42501'; end if;
  if jsonb_typeof(d) is distinct from 'object' then raise exception 'Data tidak valid.' using errcode = '22023'; end if;
  if exists (select 1 from public.rt_data where id = 1) then return jsonb_build_object('konflik', true); end if;
  if jsonb_typeof(d -> 'pengaturan') = 'object' then d := jsonb_set(d, '{pengaturan}', (d -> 'pengaturan') - 'pin'); end if;
  insert into public.rt_data (id, data) values (1, d) returning versi into v;
  perform public.perbarui_publik(d);
  return jsonb_build_object('ok', true, 'versi', v);
end $$;

create or replace function public.simpan_data(p_versi integer, p_data jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid()); v_peran text := public.peran_aktif_aal2(); iz jsonb := public.izin_peran(v_peran);
  tulis_atas text[] := public.kunci_izin(iz -> 'tulis', 'atas');  tulis_peng text[] := public.kunci_izin(iz -> 'tulis', 'pengaturan');
  baca_atas  text[] := public.kunci_izin(iz -> 'baca', 'atas');   baca_peng  text[] := public.kunci_izin(iz -> 'baca', 'pengaturan');
  r record; baru jsonb; lama_proy jsonb; k text; v integer; tolak text[] := '{}'::text[]; v_email text;
begin
  if jsonb_typeof(p_data) is distinct from 'object' then raise exception 'Data tidak valid.' using errcode = '22023'; end if;
  select d.* into r from public.rt_data d where d.id = 1 for update;
  if not found then return jsonb_build_object('belum_ada', true); end if;
  if r.versi <> p_versi then return jsonb_build_object('konflik', true, 'versi', r.versi); end if;
  lama_proy := public.proyeksi_data(r.data, v_peran); baru := r.data;
  -- hanya bagian yang BOLEH DITULIS jabatan ini yang diterapkan
  foreach k in array tulis_atas loop
    if jsonb_exists(p_data, k) then baru := jsonb_set(baru, array[k], p_data -> k, true); end if;
  end loop;
  if cardinality(tulis_peng) > 0 and jsonb_typeof(p_data -> 'pengaturan') = 'object' then
    if jsonb_typeof(baru -> 'pengaturan') is distinct from 'object' then baru := jsonb_set(baru, '{pengaturan}', '{}'::jsonb, true); end if;
    foreach k in array tulis_peng loop
      if jsonb_exists(p_data -> 'pengaturan', k) then baru := jsonb_set(baru, array['pengaturan', k], p_data -> 'pengaturan' -> k, true); end if;
    end loop;
  end if;
  -- upaya mengubah bagian yang hanya boleh DIBACA dicatat (bagian yang tidak terlihat jabatan ini diabaikan tanpa catatan)
  foreach k in array baca_atas loop
    if not (k = any (tulis_atas)) and jsonb_exists(p_data, k) and (p_data -> k) is distinct from (lama_proy -> k)
       and not (public.kosong_json(p_data -> k) and public.kosong_json(lama_proy -> k)) then tolak := tolak || k; end if;
  end loop;
  foreach k in array baca_peng loop
    if not (k = any (tulis_peng)) and jsonb_exists(p_data -> 'pengaturan', k) and (p_data -> 'pengaturan' -> k) is distinct from (lama_proy -> 'pengaturan' -> k)
       and not (public.kosong_json(p_data -> 'pengaturan' -> k) and public.kosong_json(lama_proy -> 'pengaturan' -> k)) then tolak := tolak || ('pengaturan.' || k); end if;
  end loop;
  v := r.versi;
  if baru is distinct from r.data then
    update public.rt_data set data = baru where id = 1 returning versi into v;
    perform public.perbarui_publik(baru);
  end if;
  if cardinality(tolak) > 0 then
    select x.email into v_email from public.rt_peran x where x.user_id = v_uid;
    insert into public.rt_audit (user_id, email, peran, aksi, objek, detail, hasil)
    values (v_uid, v_email, v_peran, 'tolak', 'rt_data', jsonb_build_object('bagian', to_jsonb(tolak)), 'ditolak');
  end if;
  return jsonb_build_object('ok', true, 'versi', v, 'ditolak', to_jsonb(tolak), 'data', public.proyeksi_data(baru, v_peran));
end $$;

-- 6. Hak panggil: hanya akun yang login; fungsi bantu tidak bisa dipanggil dari luar -----------------------------------
revoke execute on function public.perbarui_publik(jsonb), public.peran_aktif_aal2() from public, anon, authenticated;
revoke execute on function public.izin_saya(), public.ambil_data(), public.buat_data_awal(jsonb), public.simpan_data(integer, jsonb) from public, anon;
grant  execute on function public.izin_saya(), public.ambil_data(), public.buat_data_awal(jsonb), public.simpan_data(integer, jsonb) to authenticated;

-- 7. Segarkan ringkasan publik dari data yang ada (sekali) -------------------------------------------------------------
do $$ begin
  if exists (select 1 from public.rt_data where id = 1) then perform public.perbarui_publik((select data from public.rt_data where id = 1)); end if;
end $$;
