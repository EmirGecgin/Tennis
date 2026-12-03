import * as Crypto from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { PickedImage } from '@/lib/image';
import { getSupabase } from '@/lib/supabase';
import type { CoachInput } from '@/lib/validation/coach';
import type { CoachProfileRow } from '@/types/domain';

const GALLERY_BUCKET = 'coach-gallery';
/** Galeri fotoğrafının uzun kenarı (Faz 5 karar 9); bucket sınırı 1 MB. */
const GALLERY_MAX_SIDE = 1280;
const GALLERY_MAX_BYTES = 1024 * 1024;

export const COACH_COLUMNS =
  'user_id, headline, description, price_min, price_max, districts, certifications, gallery, verification_status, verification_note, verification_requested_at, verified_at, is_listed, listed_until, is_featured_until, is_founding_coach, rating_avg, rating_count, created_at, updated_at';

export type CoachErrorReason = 'notCoach' | 'invalidDistricts' | 'unknown';

export class CoachProfileError extends Error {
  constructor(readonly reason: CoachErrorReason) {
    super(reason);
    this.name = 'CoachProfileError';
  }
}

function toCoachError(error: { hint?: string | null }): CoachProfileError {
  if (error.hint === 'not_coach') return new CoachProfileError('notCoach');
  if (error.hint === 'invalid_districts') return new CoachProfileError('invalidDistricts');
  return new CoachProfileError('unknown');
}

const toColumns = (input: CoachInput, gallery: string[]) => ({
  headline: input.headline,
  description: input.description,
  price_min: input.priceMin,
  price_max: input.priceMax,
  districts: input.districts,
  certifications: input.certifications,
  gallery,
  is_listed: input.isListed,
});

/** Kullanıcının kendi hoca profili; henüz açılmadıysa `null`. */
export async function getCoachProfile(userId: string): Promise<CoachProfileRow | null> {
  const { data, error } = await getSupabase()
    .from('coach_profiles')
    .select(COACH_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Hoca profilini açar ya da günceller. `upsert` kullanılmaz: çakışmada `user_id` da güncellenmeye
 * çalışılır, o kolona güncelleme yetkisi yok.
 */
export async function saveCoachProfile(
  userId: string,
  exists: boolean,
  input: CoachInput,
  gallery: string[],
): Promise<CoachProfileRow> {
  const columns = toColumns(input, gallery);
  const query = exists
    ? getSupabase().from('coach_profiles').update(columns).eq('user_id', userId)
    : getSupabase()
        .from('coach_profiles')
        .insert({ user_id: userId, ...columns });
  const { data, error } = await query.select(COACH_COLUMNS).single();
  if (error) throw toCoachError(error);
  return data;
}

/** Fotoğrafı uzun kenarı 1280 px olacak şekilde küçültür (konum bilgisi gider), JPEG yükler. */
export async function uploadGalleryPhoto(userId: string, image: PickedImage): Promise<string> {
  const context = ImageManipulator.manipulate(image.uri);
  if (Math.max(image.width, image.height) > GALLERY_MAX_SIDE) {
    context.resize(
      image.width >= image.height ? { width: GALLERY_MAX_SIDE } : { height: GALLERY_MAX_SIDE },
    );
  }
  const rendered = await context.renderAsync();
  let bytes: ArrayBuffer | undefined;
  // Ayrıntılı fotoğraf ilk sıkıştırmada sınırı aşabilir.
  for (const compress of [0.8, 0.6, 0.4]) {
    const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress });
    bytes = await (await fetch(saved.uri)).arrayBuffer();
    if (bytes.byteLength <= GALLERY_MAX_BYTES) break;
  }
  const path = `${userId}/${Crypto.randomUUID()}.jpg`;
  const { error } = await getSupabase()
    .storage.from(GALLERY_BUCKET)
    .upload(path, bytes as ArrayBuffer, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return path;
}

/** Kullanılmayan galeri fotoğraflarını siler. */
export async function removeGalleryPhotos(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await getSupabase().storage.from(GALLERY_BUCKET).remove(paths);
  if (error) throw error;
}

export function getGalleryUrl(path: string): string {
  return getSupabase().storage.from(GALLERY_BUCKET).getPublicUrl(path).data.publicUrl;
}

// Doğrulama belgeleri -----------------------------------------------------------

const DOCS_BUCKET = 'coach-docs';
/** Belgenin uzun kenarı (Faz 5 karar 9); bucket sınırı 2 MB. */
const DOC_MAX_SIDE = 2000;
const DOC_MAX_BYTES = 2 * 1024 * 1024;
/** Belge adresleri kısa ömürlü (kişisel veri; Faz 5 riskler). */
export const DOC_URL_SECONDS = 60;

export type CoachDoc = { path: string; url: string | null };

/** Hocanın yüklediği belgeler (en eskisi önce), kısa ömürlü adresleriyle. */
export async function listCoachDocs(userId: string): Promise<CoachDoc[]> {
  const storage = getSupabase().storage.from(DOCS_BUCKET);
  const { data, error } = await storage.list(userId, {
    sortBy: { column: 'created_at', order: 'asc' },
  });
  if (error) throw error;
  const paths = data
    .filter((item) => item.name.endsWith('.jpg'))
    .map((item) => `${userId}/${item.name}`);
  if (paths.length === 0) return [];
  const signed = await storage.createSignedUrls(paths, DOC_URL_SECONDS);
  if (signed.error) throw signed.error;
  return paths.map((path) => ({
    path,
    url: signed.data.find((item) => item.path === path)?.signedUrl ?? null,
  }));
}

/** Belge fotoğrafını 2000 px'e küçültür (konum bilgisi gider) ve gizli klasöre yükler. */
export async function uploadCoachDoc(userId: string, image: PickedImage): Promise<string> {
  const context = ImageManipulator.manipulate(image.uri);
  if (Math.max(image.width, image.height) > DOC_MAX_SIDE) {
    context.resize(
      image.width >= image.height ? { width: DOC_MAX_SIDE } : { height: DOC_MAX_SIDE },
    );
  }
  const rendered = await context.renderAsync();
  let bytes: ArrayBuffer | undefined;
  for (const compress of [0.85, 0.65, 0.45]) {
    const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress });
    bytes = await (await fetch(saved.uri)).arrayBuffer();
    if (bytes.byteLength <= DOC_MAX_BYTES) break;
  }
  const path = `${userId}/${Crypto.randomUUID()}.jpg`;
  const { error } = await getSupabase()
    .storage.from(DOCS_BUCKET)
    .upload(path, bytes as ArrayBuffer, { contentType: 'image/jpeg' });
  if (error) throw error;
  return path;
}

/** Doğrulama beklerken sunucu silmeyi reddeder (incelenen belge değişmesin). */
export async function removeCoachDoc(path: string): Promise<void> {
  const { data, error } = await getSupabase().storage.from(DOCS_BUCKET).remove([path]);
  if (error) throw error;
  // RLS silmeyi engellerse hata dönmez, yalnızca liste boş gelir.
  if (data.length === 0) throw new VerificationError('locked');
}

export type VerificationErrorReason =
  | 'noProfile'
  | 'noDocuments'
  | 'tooManyDocuments'
  | 'alreadyPending'
  | 'alreadyVerified'
  | 'locked'
  | 'unknown';

export class VerificationError extends Error {
  constructor(readonly reason: VerificationErrorReason) {
    super(reason);
    this.name = 'VerificationError';
  }
}

const VERIFICATION_HINTS: Record<string, VerificationErrorReason> = {
  no_profile: 'noProfile',
  no_documents: 'noDocuments',
  too_many_documents: 'tooManyDocuments',
  already_pending: 'alreadyPending',
  already_verified: 'alreadyVerified',
};

export async function requestCoachVerification(): Promise<void> {
  const { error } = await getSupabase().rpc('request_coach_verification');
  if (error) throw new VerificationError(VERIFICATION_HINTS[error.hint ?? ''] ?? 'unknown');
}
