// Bekleyen bildirimleri Expo Push Service ile gönderir (docs/plans/faz-6.md, karar 2).
// Kullanıcı çağırmaz: veritabanı `request_push_dispatch()` ile pg_net üzerinden dürter.
// Kimlik: `x-push-secret` başlığı, vault'taki `send_push_secret` ile fonksiyonun
// `PUSH_DISPATCH_SECRET` ortam değişkeninin aynı olması.
import { withSupabase } from 'npm:@supabase/server@1.10.0';

import { buildMessages, readTickets, type ExpoTicket, type PushRow } from './messages.ts';

// Yerel uçtan uca testte sahte Expo sunucusuna yönlendirilir.
const EXPO_PUSH_URL = Deno.env.get('EXPO_PUSH_URL') ?? 'https://exp.host/--/api/v2/push/send';
const CHUNK = 100; // Expo tek istekte en fazla 100 mesaj alır.
const MAX_ROUNDS = 5; // Bir dürtmede en fazla 500 bildirim; kalanı zamanlanmış görev dürter.

/** Sabit sürede karşılaştırma: sır tahmin edilemesin. */
function sameSecret(given: string | null, expected: string | undefined): boolean {
  if (!given || !expected) return false;
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

async function sendChunk(messages: unknown[]): Promise<(ExpoTicket | undefined)[]> {
  const accessToken = Deno.env.get('EXPO_ACCESS_TOKEN');
  try {
    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(messages),
    });
    if (!response.ok) {
      console.error('expo push failed', response.status, await response.text());
      return [];
    }
    const json = (await response.json()) as { data?: ExpoTicket[] };
    return json.data ?? [];
  } catch (error) {
    console.error('expo push error', error instanceof Error ? error.message : error);
    return [];
  }
}

export default {
  fetch: withSupabase({ auth: 'none' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return Response.json({ error: 'method_not_allowed' }, { status: 405 });
    }
    if (!sameSecret(req.headers.get('x-push-secret'), Deno.env.get('PUSH_DISPATCH_SECRET'))) {
      return Response.json({ error: 'unauthorized' }, { status: 401 });
    }

    let sentCount = 0;
    let failedCount = 0;
    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      const { data, error } = await ctx.supabaseAdmin.rpc('claim_push_batch', {
        max_count: CHUNK,
      });
      if (error) {
        console.error('claim failed', error.message);
        return Response.json({ error: 'claim_failed' }, { status: 500 });
      }
      const rows = (data ?? []) as PushRow[];
      if (rows.length === 0) break;

      const outgoing = buildMessages(rows);
      const tickets: (ExpoTicket | undefined)[] = [];
      for (let start = 0; start < outgoing.length; start += CHUNK) {
        const chunk = outgoing.slice(start, start + CHUNK);
        const result = await sendChunk(chunk.map((item) => item.message));
        chunk.forEach((_, index) => tickets.push(result[index]));
      }

      const { failed, deadTokens } = readTickets(outgoing, tickets);
      // Telefonu olmayan satır gelmez (notify() önceden `skipped` yapar); yine de sayılır.
      const noTokens = rows.filter((row) => row.tokens.length === 0).map((row) => row.id);
      const failedIds = [...failed, ...noTokens];
      if (failedIds.length > 0 || deadTokens.length > 0) {
        const { error: markError } = await ctx.supabaseAdmin.rpc('push_failed', {
          notification_ids: failedIds,
          dead_tokens: deadTokens,
        });
        if (markError) console.error('mark failed', markError.message);
      }
      sentCount += rows.length - failedIds.length;
      failedCount += failedIds.length;
      if (rows.length < CHUNK) break;
    }

    return Response.json({ sent: sentCount, failed: failedCount });
  }),
};
