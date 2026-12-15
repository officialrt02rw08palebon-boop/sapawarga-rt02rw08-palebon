-- Dokumentasi migrasi. Di Production perubahan ini SUDAH dijalankan (14 Des 2026) lewat SQL biasa.
-- Fungsi bawaan Supabase rls_auto_enable() adalah pengaman (event trigger ensure_rls), tetapi tidak boleh bisa dipanggil lewat API.
-- Aman dijalankan ulang, dan aman di proyek yang tidak punya fungsi itu (mis. Staging).
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
