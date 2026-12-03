// Hesap silme (App Store zorunluluğu). Yalnızca oturum sahibinin kendi hesabını siler.
// Gizli anahtar sadece burada, sunucuda kullanılır (ROADMAP 9.6).
import { withSupabase } from 'npm:@supabase/server@1.10.0';

// Kullanıcı klasörü (`<id>/…`) tutan bucket'lar: profil fotoğrafı, hoca galerisi ve hoca
// doğrulama belgeleri (kişisel veri). Sohbet fotoğrafları sohbet klasöründedir, burada değil.
const BUCKETS = ['avatars', 'coach-gallery', 'coach-docs'] as const;

type Bucket = {
  list(
    path: string,
    options: { limit: number },
  ): Promise<{ data: { name: string }[] | null; error: { message: string } | null }>;
  remove(paths: string[]): Promise<{ data: unknown[] | null; error: { message: string } | null }>;
};

/** Kullanıcının klasöründeki tüm dosyaları siler; tamamlanamazsa `false`. */
async function removeFolder(bucket: Bucket, folder: string, label: string): Promise<boolean> {
  for (;;) {
    const { data: files, error: listError } = await bucket.list(folder, { limit: 100 });
    if (listError) {
      console.error(`${label} list failed`, listError.message);
      return false;
    }
    if (!files || files.length === 0) return true;

    const { data: removed, error } = await bucket.remove(
      files.map((file) => `${folder}/${file.name}`),
    );
    if (error || !removed || removed.length === 0) {
      console.error(`${label} remove failed`, error?.message ?? 'nothing removed');
      return false;
    }
  }
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return Response.json({ error: 'method_not_allowed' }, { status: 405 });
    }

    // Silinecek kimlik istekten değil, doğrulanmış oturumdan alınır.
    const userId = ctx.userClaims?.id;
    if (!userId) return Response.json({ error: 'unauthorized' }, { status: 401 });

    const removeAll = async () => {
      for (const name of BUCKETS) {
        if (!(await removeFolder(ctx.supabaseAdmin.storage.from(name), userId, name))) return false;
      }
      return true;
    };

    // Dosyalar veritabanı cascade'ine dahil değil; önce onlar silinir.
    // Silme başarısız olursa hesap korunur ve kullanıcı tekrar deneyebilir.
    if (!(await removeAll())) {
      return Response.json({ error: 'delete_failed' }, { status: 500 });
    }

    // profiles satırı auth.users üzerinden cascade ile silinir.
    // 404: hesap zaten silinmiş (ör. yanıtı kaybolan istek tekrarlandı); başarı sayılır.
    const { error } = await ctx.supabaseAdmin.auth.admin.deleteUser(userId);
    if (error && error.status !== 404) {
      console.error('delete user failed', error.message);
      return Response.json({ error: 'delete_failed' }, { status: 500 });
    }

    // Silme sürerken yüklenmiş bir dosya kalmasın.
    await removeAll();

    return Response.json({ ok: true });
  }),
};
