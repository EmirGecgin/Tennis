import * as Crypto from 'expo-crypto';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { PickedImage } from '@/lib/image';
import { getSupabase } from '@/lib/supabase';

const BUCKET = 'message-images';
/** Uzun kenar en fazla bu kadar piksel; konum bilgisi yeniden kodlamada düşer. */
const IMAGE_MAX_SIDE = 1280;
/** İmzalı fotoğraf adresi bu kadar saniye geçerli. */
const SIGNED_URL_SECONDS = 60 * 60;
export const MESSAGE_PAGE = 50;
export const MESSAGE_MAX = 2000;

const PERSON = 'id, full_name, avatar_url';

export type ChatPerson = { id: string; full_name: string; avatar_url: string | null };

/** Sohbet listesi: karşı taraf, son mesaj, okunmamış sayısı. */
export async function listConversations() {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('my_conversations');
  if (error) throw error;
  const ids = [...new Set(data.map((row) => row.other_user_id).filter(Boolean))] as string[];
  // Engel varsa RLS kişiyi göstermez; satır "görünmeyen oyuncu" olarak kalır.
  const people = ids.length
    ? await supabase.from('profiles').select(PERSON).in('id', ids)
    : { data: [] as ChatPerson[], error: null };
  if (people.error) throw people.error;
  const byId = new Map(people.data.map((person) => [person.id, person]));
  return data.map((row) => ({ ...row, other: byId.get(row.other_user_id) ?? null }));
}

export type ConversationSummary = Awaited<ReturnType<typeof listConversations>>[number];

/** Sohbet başlığı için: üyeler (okundu bilgisi), bağlı teklif (maç saati, kort) ya da hoca. */
export async function getConversation(id: string) {
  const { data, error } = await getSupabase()
    .from('conversations')
    .select(
      `id, match_request_id, coach_id,
       members:conversation_members (user_id, last_read_at),
       request:match_requests (accepted_time, type, court:courts (id, name))`,
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type ConversationDetail = NonNullable<Awaited<ReturnType<typeof getConversation>>>;

/** Teklifin açtığı sohbet (kabul edilmişse). */
export async function getConversationIdForRequest(requestId: string): Promise<string | null> {
  const { data, error } = await getSupabase()
    .from('conversations')
    .select('id')
    .eq('match_request_id', requestId)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

const MESSAGE_COLUMNS = 'id, conversation_id, sender_id, is_system, body, image_path, created_at';

/** En yeniden eskiye; `before` verilirse o andan eskiler (sayfalama). */
export async function listMessages(conversationId: string, before?: string) {
  let query = getSupabase()
    .from('messages')
    .select(MESSAGE_COLUMNS)
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(MESSAGE_PAGE);
  if (before) query = query.lt('created_at', before);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export type ChatMessage = Awaited<ReturnType<typeof listMessages>>[number];

export class MessageError extends Error {
  constructor(readonly reason: 'rateLimit' | 'blocked' | 'unknown') {
    super(`Message failed: ${reason}`);
    this.name = 'MessageError';
  }
}

export async function sendMessage(
  conversationId: string,
  content: { body?: string; imagePath?: string },
): Promise<ChatMessage> {
  const { data, error } = await getSupabase()
    .from('messages')
    .insert({
      conversation_id: conversationId,
      body: content.body?.trim() || null,
      image_path: content.imagePath ?? null,
    })
    .select(MESSAGE_COLUMNS)
    .single();
  if (error) {
    if (error.hint === 'rate_limit') throw new MessageError('rateLimit');
    if (error.code === '42501') throw new MessageError('blocked');
    throw new MessageError('unknown');
  }
  return data;
}

/** Sohbeti şu ana kadar okundu sayar (sunucu yalnızca ileri alır). */
export async function markConversationRead(conversationId: string, userId: string) {
  const { error } = await getSupabase()
    .from('conversation_members')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
  if (error) throw error;
}

/** Fotoğrafı küçültür, JPEG'e çevirir ve sohbetin klasörüne yükler; dosya yolunu döner. */
export async function uploadMessageImage(conversationId: string, image: PickedImage) {
  const context = ImageManipulator.manipulate(image.uri);
  const longest = Math.max(image.width, image.height);
  if (longest > IMAGE_MAX_SIDE) {
    context.resize(
      image.width >= image.height ? { width: IMAGE_MAX_SIDE } : { height: IMAGE_MAX_SIDE },
    );
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.75 });
  const bytes = await (await fetch(saved.uri)).arrayBuffer();
  const path = `${conversationId}/${Crypto.randomUUID()}.jpg`;
  const { error } = await getSupabase()
    .storage.from(BUCKET)
    .upload(path, bytes, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw new MessageError(error.message.includes('row-level') ? 'blocked' : 'unknown');
  return path;
}

/** Gizli bucket: yalnızca üyeler için süreli adres. */
export async function getMessageImageUrl(path: string): Promise<string> {
  const { data, error } = await getSupabase()
    .storage.from(BUCKET)
    .createSignedUrl(path, SIGNED_URL_SECONDS);
  if (error) throw error;
  return data.signedUrl;
}
