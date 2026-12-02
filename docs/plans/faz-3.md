# Faz 3 planı: rakip/partner bulma ve mesajlaşma

> Durum: **tamamlandı** (2026-12-02); açık maddeler için ROADMAP'e bak.
> Branch: `phase-3-matchmaking`

## Sıra

Her adım ayrı commit(ler) olur.

1. **Profil görünürlüğü.** Başkalarının profilini görmeyi açmadan önce gizli alanları ayrı tabloya taşı (karar 1). `src/api/profile.ts` içindeki `select('*')` çağrıları açık kolon listesine çevrilir.
2. **Veritabanı.** Engelleme, şikâyet, maç teklifi, sohbet ve mesaj tabloları; RLS, sunucu kuralları, pgTAP testleri, tip üretimi.
3. **Örnek oyuncular.** `seed.sql` içine yerel için 10 "ÖRNEK" oyuncu (karar 12).
4. **Keşfet.** Oyuncu kartları, filtre sayfası, oyuncu profili.
5. **Teklifler.** Teklif gönderme (saat önerileri, isteğe bağlı kort, mesaj); gelen/giden teklifler; kabul, ret, iptal; açık ilan.
6. **Sohbet.** Teklif kabul edilince açılır; Realtime, okundu bilgisi, fotoğraf.
7. **Engelleme ve şikâyet.** Profil ve mesaj üzerinden.
8. **Kapanış.** `npm run check`, `test:db`, `test:e2e` (iki kullanıcı uçtan uca), simülatörde açık/karanlık ekran görüntüleri, buluta migration, DEVIR ve "Durum" güncellemesi.

**Yeni native paket yok:** Realtime `supabase-js` içinde, fotoğraf seçme zaten var, tarih/saat seçici kendi bileşenimiz olacak (karar 7). Bu yüzden **yeni EAS build gerekmiyor**.

## Veritabanı

### `..._profile_private.sql` (karar 1)

- `profile_private` tablosu: `user_id`, `invite_code`, `invited_by`, `expo_push_token`. Bu kolonlar `profiles`'tan buraya taşınır. Şu an hepsi boş, taşınacak veri yok.
- RLS: kullanıcı yalnızca kendi satırını okur. İstemci yazamaz; bu alanları Faz 6'daki sunucu fonksiyonları doldurur.
- Bu ayrımdan sonra `profiles` giriş yapmış herkese okunur hale gelir. İstisna engelleme: engellenen ya da engelleyen kullanıcıyı göremezsin.
- `last_active_at` herkese açık kalır ama tam saat değil, kaba bir değer gösterilir: "bugün aktif", "bu hafta aktif" (karar 2). Uygulama açıldığında, en fazla saatte bir, sunucu fonksiyonuyla güncellenir.

### `..._blocks_reports.sql`

- `blocks` (`blocker_id`, `blocked_id`, tekil): kullanıcı yalnızca kendi engellerini görür, ekler ve kaldırır.
- `public.is_blocked_between(a, b)` fonksiyonu (security definer): iki yönde de engel var mı? Keşfet, teklif ve mesaj policy'leri bunu kullanır.
- `reports`: ROADMAP'teki kolonlar. Bu fazda hedef türü `user` ve `message`, diğer türler enum'da hazır durur.
  - `reason` bir enum (karar 10), `details` en fazla 500 karakter.
  - Kullanıcı şikâyet ekler ve kendi şikâyetlerini görür. Admin hepsini görür. İnceleme ekranı Faz 6'da.

### `..._match_requests.sql`

- Enum'lar: `match_request_type` (`singles`, `doubles_fourth`, `practice`), `match_request_status` (`pending`, `accepted`, `declined`, `cancelled`, `expired`).
- `match_requests`: ROADMAP'teki kolonlar ve şu eklemeler:
  - `proposed_times`: jsonb yerine `timestamptz[]`, 1–3 somut saat, hepsi gelecekte (karar 6).
  - `accepted_time`, `accepted_by`, `responded_at`.
  - Açık ilanda `to_user` boştur, `city` ve `district` ilanın yeri olur.
- Kurallar (sunucuda):
  - Kendine teklif yok, engelli kişiye teklif yok.
  - Aynı kişiye aynı anda yalnızca bir bekleyen teklif. Kullanıcı başına en fazla 10 bekleyen giden teklif (karar 8).
  - Durum geçişleri yalnızca izinli yönlere: alıcı kabul veya ret eder; gönderen iptal eder; açık ilanı ilk kabul eden alır (karar 5).
  - Kabul, önerilen saatlerden biri seçilerek yapılır.
- `respond_to_match_request(id, action, time)` fonksiyonu kabulü, sohbet açmayı ve ilk sistem mesajını tek işlemde yapar. Böylece aynı anda iki kabul gelirse yalnızca biri geçer.
- Süre dolması: önerilen saatlerin hepsi geçen bekleyen teklifler `pg_cron` ile saatte bir `expired` olur.
- RLS: teklifi gönderen ve alan görür. Açık ilanı aynı şehirdeki, seviyesi aralıkta olan ve engelli olmayan herkes görür.

### `..._conversations.sql`

- `conversations` (`match_request_id` isteğe bağlı; Faz 5 hoca ve Faz 8 satıcı mesajları da aynı tabloyu kullanacak).
- `conversation_members` (`conversation_id`, `user_id`, `last_read_at`, `hidden_at`).
- `messages` (`conversation_id`, `sender_id`, `body`, `image_path`, `created_at`):
  - Gövde ya da fotoğraftan en az biri olmalı, gövde en fazla 2000 karakter.
  - Mesajı yalnızca üye yazar; araya engel girdiyse yazamaz.
  - Silme ve düzenleme yok (şikâyet kanıtı kaybolmasın).
- Okundu bilgisi mesaj başına `read_at` yerine üye başına `last_read_at` ile tutulur (karar 9). Kullanıcı yalnızca kendi `last_read_at` değerini ileri alabilir.
- Sohbet listesi için `my_conversations()` fonksiyonu: karşı taraf, son mesaj ve okunmamış sayısı.
- Realtime: `messages` ve `match_requests` yayınlanır, RLS'ye tabi.
- `message-images` bucket'ı:
  - Gizli. Yalnızca sohbetin üyeleri okuyabilir, imzalı adresle.
  - Fotoğraf en fazla 1 MB JPEG, telefonda 1280 px'e küçültülür, konum bilgisi silinir.
  - Yol `<sohbet id>/<uuid>.jpg`.

## Ekranlar

**Referans:** `design/references/` hâlâ boş. ROADMAP 5.4'teki tabloya göre ilerliyorum:
- Oyuncu kartlarında Strava ve Playtomic'e bakılacak, ama Playtomic'ten farklı görünmeli.
- Filtre sayfasında Airbnb'ye bakılacak.

### Sekmeler (karar 3)

- Hocalar ile Kortlar arasına **Maçlar** sekmesi gelir. İçinde iki bölüm var: **Teklifler** (gelen, giden ve açık ilanlar) ve **Sohbetler**. Okunmamış ve bekleyen öğeler için bir rozet sayısı gösterir.
- Faz 4'teki maç geçmişi de bu sekmeye girer.

### Keşfet (`app/(tabs)/index.tsx`)

- Başta "Bu akşam boş olanlar" şeridi: bugünkü dilimine uyan oyuncular yatay kayar.
- Altında bir öne çıkan kart (en uygun eşleşme), sonra kompakt `PlayerCard` satırları.
- Kartta şunlar görünür: seviye ve Elo (`LevelBadge`), güven rozeti, ilçe, ortak müsaitlik ("Salı akşam, Cmt sabah"), tekler/çiftler ve kaba aktiflik.
- Sıralama (karar 4): aynı şehir; önce Elo yakınlığı, sonra ortak müsait dilim sayısı, sonra son aktiflik.
- Filtreler (alt sayfa): seviye aralığı, ilçe, gün/saat dilimi, tekler/çiftler.
- Durumlar: yükleniyor, boş ("Bu şehirde henüz kimse yok, arkadaşını davet et" mesajı; davet Faz 6'da), hata.

### Oyuncu profili (`app/player/[id].tsx`)

- `ProfileSummary` bileşeninin başkası için gösterilen hali; ortak müsaitlik vurgulanır.
- Ana eylem "Teklif gönder" (`accent`).
- Sağ üst menüde "Engelle" ve "Şikâyet et".

### Teklif gönder (`app/request/new.tsx`)

- Tür seçimi: tekler, çiftlere 4. kişi, antrenman.
- 1–3 saat önerisi: gün çipleri (önümüzdeki 14 gün) ve saat çipleri (07:00–22:30, yarım saatlik). Karşı tarafın müsait olduğu dilimler işaretli görünür.
- İsteğe bağlı kort: Faz 2 kort listesinden arama.
- İsteğe bağlı mesaj (en fazla 280 karakter).
- Açık ilan da aynı formdan verilir: "Herkese açık" seçilince kişi yerine seviye aralığı ve ilçe sorulur.

### Teklifler ve sohbet

- Teklif kartı: tür, saatler, kort, mesaj, durum. Gelen teklifte "Kabul et" (saat seçilir), "Reddet"; giden teklifte "İptal et".
- Kabul edilen teklifte kartın sohbete dönüşmesi animasyonla gösterilir (ROADMAP 5.3).
- Sohbet ekranı (`app/chat/[id].tsx`):
  - Üstte teklifin özeti (saat, kort).
  - Mesaj balonları, fotoğraf gönderme, "okundu" işareti.
  - Yeni mesaj Realtime ile anında düşer; bağlantı koparsa yeniden bağlanınca eksik mesajlar çekilir.
- Mesaja uzun basınca "Şikâyet et".

## Dosyalar

| Alan | Dosyalar |
|---|---|
| Ekranlar | `app/(tabs)/index.tsx`, `app/(tabs)/matches.tsx`, `app/player/[id].tsx`, `app/request/new.tsx`, `app/request/[id].tsx`, `app/chat/[id].tsx` |
| Bileşenler | `src/components/players/`, `src/components/requests/`, `src/components/chat/`; `src/components/ui/` içine gerekirse `TimeSlotPicker`, `MessageBubble`, `ActionMenu` |
| Veri | `src/api/players.ts`, `requests.ts`, `chat.ts`, `safety.ts` (engel, şikâyet); `src/hooks/` karşılıkları; Realtime aboneliği `src/hooks/use-realtime.ts` |
| Kurallar | `src/lib/matchmaking.ts` (sıralama, ortak müsaitlik), `src/lib/time-slots.ts` (İstanbul saat dilimi), `src/lib/validation/request.ts` |
| Sunucu | `supabase/migrations/`, `supabase/seed.sql`, `supabase/tests/database/*`, `supabase/tests/e2e/` |

## Test

- **pgTAP:**
  - Engellenen kullanıcı profili, açık ilanı ve teklifi göremez; mesaj atamaz.
  - Teklif durum geçişleri yalnızca izinli yönlerde çalışır.
  - Açık ilanı iki kişi aynı anda kabul ederse biri kazanır.
  - Sohbeti üye olmayan okuyamaz; `last_read_at` yalnızca ileri alınır.
  - Gizli alanlar (`profile_private`) başkasına görünmez.
  - Sınırlar çalışır (10 bekleyen teklif, kişi başı 1).
  - Süresi dolan teklif `expired` olur.
- **Jest:** sıralama ve ortak müsaitlik, saat dilimi (yaz saati yok ama UTC dönüşümü), form doğrulama, ekran durumları.
- **e2e:** iki kullanıcı birbirini bulur, teklif gönderir, kabul eder, Realtime ile mesajlaşır. Biri engelleyince diğeri Keşfet'te görünmez ve mesaj atamaz.
- **Simülatör:** tek simülatörde iki taraf aynı anda denenemez. Karşı tarafı e2e betiğindeki gibi bir test kullanıcısı olarak komut satırından oynatırım.

## Karar bekleyenler (öneriler)

| # | Konu | Öneri |
|---|---|---|
| 1 | Gizli profil alanları | `invite_code`, `invited_by`, `expo_push_token` yeni `profile_private` tablosuna taşınır; `profiles` herkese okunur hale gelir. **Veri modeli değişikliği.** |
| 2 | Görünen profil bilgisi | Ad, fotoğraf, bio, şehir/ilçe, seviye, Elo, güven puanı, tekler/çiftler, müsaitlik, rol. Son aktiflik yalnızca kaba olarak ("bugün", "bu hafta"). |
| 3 | Teklif ve mesajların yeri | Yeni **Maçlar** sekmesi (5 sekme). Faz 8'de Pazar gelince sekme sayısı yeniden konuşulur. |
| 4 | Keşfet'te kimler | Aynı şehirdeki, en az bir oyun türü ortak olan herkes (hocalar dahil, rol rozetiyle). Sıra: Elo yakınlığı, ortak müsaitlik, son aktiflik. |
| 5 | Açık ilan | Aynı şehirde ve seviye aralığındakiler görür; ilk kabul eden alır, ilan kapanır. |
| 6 | Saat önerisi | 1–3 somut saat (gün + yarım saat). Kabul eden birini seçer. Saatler İstanbul saatine göre. |
| 7 | Tarih/saat seçici | Native paket yerine kendi çip tabanlı seçicimiz (yeni build gerekmez, tasarıma uyar). |
| 8 | Sınırlar | Kişi başına en fazla 10 bekleyen giden teklif; aynı kişiye aynı anda 1. Mesajlarda saatte 120 mesaj sınırı (spam'e karşı). |
| 9 | Okundu bilgisi | Mesaj başına değil, üye başına `last_read_at`. **Veri modeli değişikliği** (ROADMAP'te `messages.read_at` vardı). |
| 10 | Şikâyet nedenleri | Taciz/hakaret, sahte profil, gelmedi/sorun çıkardı, uygunsuz fotoğraf, spam, diğer (açıklama ile). Şikâyet edilen otomatik engellenmez; ekranda "Ayrıca engelle" seçeneği sunulur. |
| 11 | Engelleme | İki yönlü görünmezlik: Keşfet, açık ilanlar, teklifler ve yeni mesajlar. Var olan sohbet engelleyenin listesinden gizlenir, karşı taraf mesaj atamaz. Engeli Ayarlar'dan kaldırabilirsin. |
| 12 | Örnek oyuncular | Yalnızca yerelde 10 kurgusal oyuncu: `@test.local` e-postaları, bio'larında "ÖRNEK" yazar, fotoğrafsız. Bulutta yok. |
| 13 | Bildirim | Push bildirimleri Faz 6'da. Bu fazda yalnızca uygulama içi rozetler ve Realtime güncellemeler var. |

## Bu fazda yok

- Maç sonucu, Elo değişimi, skor (Faz 4)
- Push bildirimleri (Faz 6)
- Admin şikâyet ekranı (Faz 6)
- Hocaya mesaj (Faz 5; aynı sohbet altyapısını kullanır)
- Grup sohbeti: çiftlerde 4. kişi aranınca bile sohbet ilan sahibiyle katılan arasında birebir olur

## Riskler

- **Realtime ve RLS:** Supabase Realtime, RLS'li tabloda her abonelik için yetki denetler. Ücretsiz planın eşzamanlı bağlantı sınırı test grubu için yeterli, ama sohbet ekranı dışında abonelik açık tutulmayacak.
- **Bulutta iki kullanıcıyla deneme e-posta kodu ister.** Bulut e-postası yalnızca ekip adreslerine gidiyor (SMTP açık maddesi). Bu yüzden uçtan uca deneme yerelde yapılır, bulutta yalnızca senin hesabınla tek taraflı bakılır.
- **`profiles` okumasının açılması:** Gizli alanları taşımadan açılırsa sızıntı olur. Sıra bu yüzden 1. adımda; pgTAP testi bunu korur.
