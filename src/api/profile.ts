import * as Crypto from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { squareCrop, type PickedImage } from '@/lib/image';
import { getSupabase } from '@/lib/supabase';
import type { ProfileInput } from '@/lib/validation/profile';
import type { ProfileRow } from '@/types/domain';

const BUCKET = 'avatars';

/**
 * Profilin bütün kolonları açıkça yazılır (`*` değil): tablo herkese okunur olduğu için yeni
 * eklenen bir kolon fark edilmeden ekranlara ve önbelleğe akmasın.
 */
export const PROFILE_COLUMNS =
  'id, full_name, avatar_url, bio, city, district, self_level, elo, trust_score, plays_singles, plays_doubles, availability, role, is_supporter, last_active_at, suspended_until, created_at, updated_at';
const AVATAR_SIZE = 512;

const toColumns = (input: ProfileInput) => ({
  full_name: input.fullName,
  bio: input.bio || null,
  city: input.city,
  district: input.district,
  self_level: input.selfLevel,
  plays_singles: input.playsSingles,
  plays_doubles: input.playsDoubles,
  availability: input.availability,
  role: input.role,
});

/** Profil yoksa `null`: onboarding tamamlanmamış demektir. */
export async function getProfile(userId: string): Promise<ProfileRow | null> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createProfile(
  userId: string,
  input: ProfileInput,
  avatarPath: string | null,
): Promise<ProfileRow> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .insert({ id: userId, ...toColumns(input), avatar_url: avatarPath })
    .select(PROFILE_COLUMNS)
    .single();
  if (error) throw error;
  return data;
}

/** `avatarPath` verilmezse fotoğrafa dokunulmaz; `null` fotoğrafı kaldırır. */
export async function updateProfile(
  current: ProfileRow,
  input: ProfileInput,
  avatarPath?: string | null,
): Promise<ProfileRow> {
  // Rolü istemcinin seçemediği (admin) bir hesapta rol alanı gönderilmez.
  const { role, ...columns } = toColumns(input);
  const { data, error } = await getSupabase()
    .from('profiles')
    .update({
      ...columns,
      ...(current.role === 'admin' ? {} : { role }),
      ...(avatarPath === undefined ? {} : { avatar_url: avatarPath }),
    })
    .eq('id', current.id)
    .select(PROFILE_COLUMNS)
    .single();
  if (error) throw error;
  return data;
}

/** Fotoğrafı kare kırpar, küçültür ve kullanıcının klasörüne yükler; dosya yolunu döner. */
export async function uploadAvatar(userId: string, image: PickedImage): Promise<string> {
  const context = ImageManipulator.manipulate(image.uri);
  const crop = squareCrop(image.width, image.height);
  if (crop) context.crop(crop);
  context.resize({ width: AVATAR_SIZE, height: AVATAR_SIZE });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });

  const bytes = await (await fetch(saved.uri)).arrayBuffer();
  const path = `${userId}/${Crypto.randomUUID()}.jpg`;
  const { error } = await getSupabase()
    .storage.from(BUCKET)
    .upload(path, bytes, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return path;
}

/** Kullanılmayan fotoğrafı siler. Başarısızlık akışı bozmaz; hesap silinirken yine temizlenir. */
export async function removeAvatar(path: string): Promise<void> {
  const { error } = await getSupabase().storage.from(BUCKET).remove([path]);
  if (error) throw error;
}

export function getAvatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return getSupabase().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Son aktifliği sunucuda gün başına yuvarlanmış olarak işaretler. Hata akışı bozmaz. */
export async function touchLastActive(): Promise<void> {
  const { error } = await getSupabase().rpc('touch_last_active');
  if (error) throw error;
}
