// Fungsi server khusus SUPER ADMIN untuk mengelola akun pengurus (butuh kunci service role yang tidak boleh ada di website).
// Keamanan: token pemanggil divalidasi ke server Auth, sesinya harus aal2 (lolos Google Authenticator),
// dan perannya di tabel rt_peran harus super_admin yang aktif.
import { createClient } from 'npm:@supabase/supabase-js@2.49.4';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const balas = (status: number, isi: unknown) =>
  new Response(JSON.stringify(isi), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const JABATAN = ['super_admin', 'ketua', 'sekretaris', 'bendahara'];     // 'pengurus' = peran lama: tetap sah di database, tidak bisa dipilih baru
const jabatanSah = (x: unknown): string | null => (typeof x === 'string' && JABATAN.includes(x) ? x : null);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function aalDari(token: string): string {
  try {
    const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(p)).aal ?? '';
  } catch { return ''; }
}
function pesan(e: unknown): string {
  const m = String((e as Error)?.message ?? e ?? '');
  if (/already|registered|exists/i.test(m)) return 'Email itu sudah terdaftar.';
  if (/weak|password/i.test(m)) return 'Kata sandi ditolak (terlalu lemah atau tidak valid).';
  return m || 'Gagal.';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return balas(405, { error: 'Metode tidak diizinkan.' });

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return balas(401, { error: 'Belum masuk.' });
  const { data: u, error: eu } = await admin.auth.getUser(token);
  if (eu || !u?.user) return balas(401, { error: 'Sesi tidak berlaku. Masuk lagi.' });
  if (aalDari(token) !== 'aal2') return balas(403, { error: 'Butuh verifikasi Google Authenticator.' });
  const { data: p } = await admin.from('rt_peran').select('peran, aktif').eq('user_id', u.user.id).maybeSingle();
  if (!p || !p.aktif || p.peran !== 'super_admin') return balas(403, { error: 'Hanya super admin yang boleh melakukan ini.' });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return balas(400, { error: 'Permintaan tidak valid.' }); }
  const diri = u.user.id;
  const emailDiri = u.user.email ?? null;
  // Catatan aktivitas (append-only). Tidak pernah memuat kata sandi atau isi data pribadi.
  const catat = async (aksi: string, objek: string, detail: Record<string, unknown>, hasil = 'berhasil') => {
    try { await admin.from('rt_audit').insert({ user_id: diri, email: emailDiri, peran: 'super_admin', aksi, objek, detail, hasil }); } catch { /* pencatatan tidak boleh menggagalkan aksi */ }
  };
  const aksiNama = String(b.aksi ?? '');
  const id = String(b.id ?? '');
  const butuhId = () => { if (!UUID.test(id)) throw new Error('Akun tidak dikenali.'); if (id === diri) throw new Error('Tidak bisa mengubah akun Anda sendiri.'); };

  const emailTarget = async (): Promise<string> => {              // nama target yang terbaca manusia untuk catatan audit
    const { data } = await admin.from('rt_peran').select('email').eq('user_id', id).maybeSingle();
    return data?.email ?? id;
  };

  try {
    switch (b.aksi) {
      case 'daftar': {
        const { data: baris, error } = await admin.from('rt_peran').select('user_id,email,nama,peran,aktif,dibuat').order('dibuat');
        if (error) throw error;
        const pengguna = [];
        for (const r of baris ?? []) {
          let totp = false;
          try {
            const { data } = await admin.auth.admin.mfa.listFactors({ userId: r.user_id });
            totp = (data?.factors ?? []).some((f: { factor_type: string; status: string }) => f.factor_type === 'totp' && f.status === 'verified');
          } catch { /* abaikan */ }
          pengguna.push({ id: r.user_id, email: r.email, nama: r.nama, peran: r.peran, aktif: r.aktif, totp, saya: r.user_id === diri });
        }
        return balas(200, { pengguna });
      }
      case 'buat': {
        const email = String(b.email ?? '').trim().toLowerCase();
        const nama = String(b.nama ?? '').trim().slice(0, 80);
        const sandi = String(b.sandi ?? '');
        const peran = jabatanSah(b.peran);
        if (!peran) throw new Error('Pilih jabatan: Super Admin, Ketua RT, Sekretaris, atau Bendahara.');
        if (!EMAIL.test(email)) throw new Error('Email tidak valid.');
        if (sandi.length < 10 || sandi.length > 128) throw new Error('Kata sandi sementara 10 sampai 128 karakter.');
        const { data: baru, error } = await admin.auth.admin.createUser({ email, password: sandi, email_confirm: true });
        if (error || !baru?.user) throw error ?? new Error('Gagal membuat akun.');
        const { error: e2 } = await admin.from('rt_peran').insert({ user_id: baru.user.id, email, nama: nama || null, peran });
        if (e2) { await admin.auth.admin.deleteUser(baru.user.id); throw e2; }
        await catat('buat_akun', email, { jabatan: peran });
        return balas(200, { ok: true });
      }
      case 'aktif': {
        butuhId();
        const aktif = b.aktif === true;
        const { error } = await admin.from('rt_peran').update({ aktif }).eq('user_id', id);
        if (error) throw error;
        await admin.auth.admin.updateUserById(id, { ban_duration: aktif ? 'none' : '876000h' });
        await catat('ubah_status_akun', await emailTarget(), { aktif });
        return balas(200, { ok: true });
      }
      case 'peran': {
        butuhId();
        const peran = jabatanSah(b.peran);
        if (!peran) throw new Error('Jabatan tidak dikenal.');
        const { error } = await admin.from('rt_peran').update({ peran }).eq('user_id', id);
        if (error) throw error;
        await catat('ubah_peran', await emailTarget(), { jabatan_baru: peran });
        return balas(200, { ok: true });
      }
      case 'reset_sandi': {
        butuhId();
        const sandi = String(b.sandi ?? '');
        if (sandi.length < 10 || sandi.length > 128) throw new Error('Kata sandi sementara 10 sampai 128 karakter.');
        const { error } = await admin.auth.admin.updateUserById(id, { password: sandi });
        if (error) throw error;
        await catat('reset_sandi', await emailTarget(), {});
        return balas(200, { ok: true });
      }
      case 'reset_totp': {
        butuhId();
        const { data, error } = await admin.auth.admin.mfa.listFactors({ userId: id });
        if (error) throw error;
        for (const f of data?.factors ?? []) {
          const { error: e3 } = await admin.auth.admin.mfa.deleteFactor({ id: f.id, userId: id });
          if (e3) throw e3;
        }
        await catat('reset_authenticator', await emailTarget(), {});
        return balas(200, { ok: true });
      }
      case 'hapus': {
        butuhId();
        const { data: lama } = await admin.from('rt_peran').select('email,peran').eq('user_id', id).maybeSingle();
        const { error } = await admin.auth.admin.deleteUser(id);
        if (error) throw error;
        await catat('hapus_akun', lama?.email ?? id, { jabatan_terakhir: lama?.peran ?? null });
        return balas(200, { ok: true });
      }
      default:
        return balas(400, { error: 'Aksi tidak dikenal.' });
    }
  } catch (e) {
    if (aksiNama && aksiNama !== 'daftar') await catat(aksiNama, UUID.test(id) ? await emailTarget() : '-', {}, 'gagal');
    return balas(400, { error: pesan(e) });
  }
});
