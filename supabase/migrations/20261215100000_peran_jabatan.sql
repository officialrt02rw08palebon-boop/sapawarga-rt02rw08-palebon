-- Fase 2.2: peran jabatan. Memperluas pilihan peran di rt_peran (tidak menghapus atau mengubah data yang ada).
-- 'pengurus' dipertahankan sebagai peran lama agar akun yang sudah ada tetap sah.
-- Catatan: pembatasan akses per modul menyusul di Fase 3 dan 4; saat ini semua peran aktif yang lolos Authenticator
-- masih memiliki akses data yang sama. Peran dicatat dan ditampilkan, serta dipakai untuk akses audit log.
do $$
declare c text;
begin
  select conname into c from pg_constraint
   where conrelid = 'public.rt_peran'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%peran%';
  if c is not null then execute format('alter table public.rt_peran drop constraint %I', c); end if;
end $$;
alter table public.rt_peran add constraint rt_peran_peran_check
  check (peran in ('super_admin', 'ketua', 'sekretaris', 'bendahara', 'pengurus'));
