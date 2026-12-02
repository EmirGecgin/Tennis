// Yerel test: ÖRNEK bir oyuncu olarak giriş yapıp simülatördeki kullanıcıya karşı tarafı oynatır.
// Yalnızca yerel yığında çalışır. Kullanım:
//   node scripts/dev-player.mjs <ornek-eposta> <hedef ad> send [saat sonra]
//   node scripts/dev-player.mjs <ornek-eposta> <hedef ad> accept
//   node scripts/dev-player.mjs <ornek-eposta> <hedef ad> message <metin...>
//   node scripts/dev-player.mjs <ornek-eposta> <hedef ad> read
// Örnek: node scripts/dev-player.mjs ornek-zeynep@test.local "Elif Test" message Selam!
import { newClient, signInAs } from './dev-player-auth.mjs';

const [email, targetName, action, ...rest] = process.argv.slice(2);
if (!email || !targetName || !action) {
  console.error('Kullanım için dosyanın başındaki açıklamaya bak.');
  process.exit(1);
}

const client = newClient();
const me = await signInAs(client, email);
const target = await client.from('profiles').select('id').eq('full_name', targetName).single();
if (target.error) throw new Error(`Hedef bulunamadı: ${targetName}`);
const other = target.data.id;

async function sharedConversation() {
  const mine = await client
    .from('conversation_members')
    .select('conversation_id')
    .eq('user_id', me);
  const shared = await client
    .from('conversation_members')
    .select('conversation_id')
    .eq('user_id', other)
    .in(
      'conversation_id',
      mine.data.map((row) => row.conversation_id),
    );
  const id = shared.data?.[0]?.conversation_id;
  if (!id) throw new Error('Ortak sohbet yok; önce bir teklif kabul edilmeli.');
  return id;
}

if (action === 'send') {
  const hours = Number(rest[0] ?? 26);
  const times = [hours, hours + 24].map((h) => {
    const d = new Date(Date.now() + h * 3600e3);
    d.setUTCMinutes(0, 0, 0);
    return d.toISOString();
  });
  const { data: profile } = await client.from('profiles').select('city').eq('id', me).single();
  const r = await client
    .from('match_requests')
    .insert({
      to_user: other,
      type: 'singles',
      proposed_times: times,
      city: profile.city,
      message: 'ÖRNEK teklif',
    })
    .select('id')
    .single();
  console.log(r.error?.message ?? `teklif gönderildi: ${r.data.id}`);
} else if (action === 'accept') {
  const req = await client
    .from('match_requests')
    .select('id, proposed_times')
    .eq('from_user', other)
    .eq('to_user', me)
    .eq('status', 'pending')
    .limit(1)
    .single();
  if (req.error) throw new Error('Bekleyen teklif yok.');
  const future = req.data.proposed_times.find((t) => Date.parse(t) > Date.now());
  const r = await client.rpc('respond_to_match_request', {
    request_id: req.data.id,
    action: 'accept',
    chosen_time: future,
  });
  console.log(r.error?.message ?? `kabul edildi, sohbet: ${r.data}`);
} else if (action === 'message') {
  const r = await client
    .from('messages')
    .insert({ conversation_id: await sharedConversation(), body: rest.join(' ') });
  console.log(r.error?.message ?? 'mesaj gönderildi');
} else if (action === 'read') {
  const r = await client
    .from('conversation_members')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', await sharedConversation())
    .eq('user_id', me);
  console.log(r.error?.message ?? 'okundu işaretlendi');
} else {
  console.error(`Bilinmeyen işlem: ${action}`);
  process.exit(1);
}
process.exit(0);
