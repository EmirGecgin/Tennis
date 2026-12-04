import * as Crypto from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { PickedImage } from '@/lib/image';
import { getSupabase } from '@/lib/supabase';
import type { CoachInput } from '@/lib/validation/coach';
import type { CoachDetail, CoachListing, CoachProfileRow } from '@/types/domain';

const GALLERY_BUCKET = 'coach-gallery';
/** Galeri fotoğrafının uzun kenarı (Faz 5 karar 9); bucket sınırı 1 MB. */
const GALLERY_MAX_SIDE = 1280;
const GALLERY_MAX_BYTES = 1024 * 1024;

export const COACH_COLUMNS =
  'user_id, headline, description, price_min, price_max, districts, certifications, gallery, verification_status, verification_note, verification_requested_at, verified_at, is_listed, listed_until, is_featured_until, is_founding_coach, admin_hidden_at, rating_avg, rating_count, created_at, updated_at';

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

/** Bir şehirde listelenen en fazla hoca; filtre ve sıra telefonda yapılır (Keşfet'teki gibi). */
const COACH_LIMIT = 300;

const LISTING_COLUMNS =
  'user_id, headline, price_min, price_max, districts, gallery, verification_status, listed_until, is_featured_until, rating_avg, rating_count, created_at, profile:profiles!coach_profiles_user_id_fkey!inner(full_name, avatar_url, city)';

/**
 * Şehrin listelenen hocaları. Gizli, rolü artık hoca olmayan ya da aranızda engel bulunan
 * hocalar RLS ile zaten gelmez.
 */
export async function listCoaches(city: string): Promise<CoachListing[]> {
  const { data, error } = await getSupabase()
    .from('coach_profiles')
    .select(LISTING_COLUMNS)
    .eq('is_listed', true)
    .eq('profile.city', city)
    .order('created_at', { ascending: false })
    .limit(COACH_LIMIT);
  if (error) throw error;
  return data;
}

const DETAIL_COLUMNS =
  'user_id, headline, description, price_min, price_max, districts, certifications, gallery, verification_status, is_listed, is_featured_until, rating_avg, rating_count, created_at, profile:profiles!coach_profiles_user_id_fkey!inner(full_name, avatar_url, city, self_level)';

/** Hoca detayı (başkasına açık alanlar); gizli, engelli ya da yoksa `null`. */
export async function getCoach(userId: string): Promise<CoachDetail | null> {
  const { data, error } = await getSupabase()
    .from('coach_profiles')
    .select(DETAIL_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Profil görüntülenmesi; sunucu kişi başı günde bir sayar, hoca kendini saymaz. */
export async function recordCoachView(coachId: string): Promise<void> {
  const { error } = await getSupabase().rpc('record_coach_view', { coach: coachId });
  if (error) throw error;
}

export type CoachChatErrorReason = 'self' | 'notFound' | 'blocked' | 'unknown';

export class CoachChatError extends Error {
  constructor(readonly reason: CoachChatErrorReason) {
    super(reason);
    this.name = 'CoachChatError';
  }
}

const CHAT_HINTS: Record<string, CoachChatErrorReason> = {
  self: 'self',
  not_found: 'notFound',
  blocked: 'blocked',
};

/**
 * Hocayla tek sohbet: varsa aynısı döner. `trial`: başına "deneme dersi istedi" sistem mesajı
 * eklenir (24 saatte bir).
 */
export async function startCoachConversation(coachId: string, trial: boolean): Promise<string> {
  const { data, error } = await getSupabase().rpc('start_coach_conversation', {
    coach: coachId,
    trial,
  });
  if (error) throw new CoachChatError(CHAT_HINTS[error.hint ?? ''] ?? 'unknown');
  return data;
}

export type CoachStats = { views30d: number; conversations30d: number };

/** Oturumdaki hocanın son 30 gündeki profil görüntülenmesi ve yeni sohbet sayısı. */
export async function getMyCoachStats(): Promise<CoachStats> {
  const { data, error } = await getSupabase().rpc('my_coach_stats').single();
  if (error) throw error;
  return { views30d: data.views_30d, conversations30d: data.conversations_30d };
}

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

// Doğrulama (belge alınmaz; admin profildeki bilgiye bakar) -------------------------

export type VerificationErrorReason =
  'noProfile' | 'alreadyPending' | 'alreadyVerified' | 'unknown';

export class VerificationError extends Error {
  constructor(readonly reason: VerificationErrorReason) {
    super(reason);
    this.name = 'VerificationError';
  }
}

const VERIFICATION_HINTS: Record<string, VerificationErrorReason> = {
  no_profile: 'noProfile',
  already_pending: 'alreadyPending',
  already_verified: 'alreadyVerified',
};

export async function requestCoachVerification(): Promise<void> {
  const { error } = await getSupabase().rpc('request_coach_verification');
  if (error) throw new VerificationError(VERIFICATION_HINTS[error.hint ?? ''] ?? 'unknown');
}
