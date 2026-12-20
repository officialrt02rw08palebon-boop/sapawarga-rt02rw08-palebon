-- Super Admin boleh MELIHAT semua menu dan data untuk pengecekan (hanya-baca). Menulis tetap hanya identitas RT dan kontak pengurus.
-- Jabatan lain tidak berubah. Hanya mengganti definisi matriks izin_peran(); tidak mengubah data.
create or replace function public.izin_peran(p_peran text) returns jsonb language sql immutable set search_path = '' as $$
  select (case p_peran
    when 'super_admin' then '{"baca": ["warga", "surat", "info", "keuangan", "identitas", "uang_pengaturan"], "tulis": ["identitas"], "tanpa_pii": false}'
    when 'ketua'       then '{"baca": ["warga", "surat", "info", "keuangan", "identitas", "uang_pengaturan"], "tulis": ["identitas"], "tanpa_pii": false}'
    when 'sekretaris'  then '{"baca": ["warga", "surat", "info", "identitas"], "tulis": ["warga", "surat", "info"], "tanpa_pii": false}'
    when 'bendahara'   then '{"baca": ["warga", "info", "keuangan", "identitas", "uang_pengaturan"], "tulis": ["keuangan", "uang_pengaturan"], "tanpa_pii": true}'
    else '{"baca": [], "tulis": [], "tanpa_pii": false}'
  end)::jsonb;
$$;
