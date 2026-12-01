// Hesap silme (App Store zorunluluğu). Yalnızca oturum sahibinin kendi hesabını siler.
// Gizli anahtar sadece burada, sunucuda kullanılır (ROADMAP 9.6).
import { withSupabase } from 'npm:@supabase/server@1.10.0';

const BUCKET = 'avatars';

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return Response.json({ error: 'method_not_allowed' }, { status: 405 });
    }

    // Silinecek kimlik istekten değil, doğrulanmış oturumdan alınır.
    const userId = ctx.userClaims?.id;
    if (!userId) return Response.json({ error: 'unauthorized' }, { status: 401 });

    const storage = ctx.supabaseAdmin.storage.from(BUCKET);

    // Dosyalar veritabanı cascade'ine dahil değil; önce onlar silinir.
    // Silme başarısız olursa hesap korunur ve kullanıcı tekrar deneyebilir.
    for (;;) {
      const { data: files, error: listError } = await storage.list(userId, { limit: 100 });
      if (listError) {
        console.error('avatar list failed', listError.message);
        return Response.json({ error: 'delete_failed' }, { status: 500 });
      }
      if (!files || files.length === 0) break;

      const { data: removed, error: removeError } = await storage.remove(
        files.map((file) => `${userId}/${file.name}`),
      );
      if (removeError || !removed || removed.length === 0) {
        console.error('avatar remove failed', removeError?.message ?? 'nothing removed');
        return Response.json({ error: 'delete_failed' }, { status: 500 });
      }
    }

    // profiles satırı auth.users üzerinden cascade ile silinir.
    const { error } = await ctx.supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) {
      console.error('delete user failed', error.message);
      return Response.json({ error: 'delete_failed' }, { status: 500 });
    }

    return Response.json({ ok: true });
  }),
};
