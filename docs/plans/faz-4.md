# Faz 4 planı: maç sonucu, Elo, güven puanı, skor kartı

> Durum: **tamamlandı** (2026-12-02); açık maddeler için ROADMAP'e bak.
> Branch: `phase-4-matches`

## Sıra

Her adım ayrı commit(ler) olur.

1. **Veritabanı.** `matches`, `elo_history`, maç durum geçişleri, `confirm_match_result()`, güven puanı, otomatik onay (`pg_cron`); RLS, pgTAP, tip üretimi.
2. **Teklif → maç.** Kabul edilen teklif `matches` satırına dönüşür (karar 1); örnek veriye birkaç geçmiş maç.
3. **Skor girme ve onay.** Maç detay ekranı, set set skor girişi (tiebreak dahil), onay/itiraz, gelmeme bildirimi, iptal.
4. **Profil.** Maç geçmişi, galibiyet/mağlubiyet, Elo grafiği.
5. **Skor kartı ve kutlama.** Paylaşılabilir görsel, kazanınca kısa animasyon. **Yeni native paket → yeni EAS build** (karar 9).
6. **Kapanış.** `npm run check`, `test:db`, `test:e2e`, simülatörde açık/karanlık ekran görüntüleri, buluta migration, DEVIR ve "Durum" güncellemesi.

## Veritabanı

### `..._matches.sql`

- Enum `match_status`: `scheduled`, `awaiting_result`, `completed`, `disputed`, `no_show`, `cancelled` (ROADMAP 6).
- `matches`: ROADMAP'teki kolonlar (`request_id`, `player_a`, `player_b`, `player_c`, `player_d`, `court_id`, `scheduled_at`, `status`, `score`, `winner`, `submitted_by`, `confirmed_by`, `no_show_user`) ve şu eklemeler:
  - `type` (teklifin türü), `submitted_at` (72 saat sayacı için), `cancelled_by`, `cancelled_at`, `dispute_reason`.
  - `score` biçimi: `[{ "a": 6, "b": 4 }, { "a": 7, "b": 6, "tb": [7, 5] }]`. Maç tiebreak'i (10'a) son set olarak `{ "a": 1, "b": 0, "mtb": [10, 8] }` (karar 3).
  - Skor kuralları sunucuda doğrulanır: geçerli set skoru (6–0…6–4, 7–5, 7–6 + tiebreak), en fazla 3 set, kazanan setlerden hesaplanır (istemci `winner` göndermez).
- Durum geçişleri yalnızca sunucu fonksiyonlarıyla; istemci tabloya doğrudan yazamaz (tüm yazma `security definer` fonksiyonlardan):
  - `submit_match_result(match_id, score)`: maç saati geçmiş, gönderen oyuncu; durum `awaiting_result` kalır, `submitted_by/at` dolar.
  - `respond_to_match_result(match_id, 'confirm' | 'dispute', reason)`: yalnızca karşı taraf; onayda `confirm_match_result()` çağrılır.
  - `report_no_show(match_id)`: karşı taraf gelmedi; diğerine itiraz hakkı (karar 6).
  - `cancel_match(match_id)`: maç saatinden önce; 12 saatten az kala −5 güven.
- `pg_cron` (saatte bir):
  - Saati geçen `scheduled` maçlar `awaiting_result` olur.
  - 72 saattir yanıtlanmayan sonuç otomatik onaylanır.
  - 72 saattir itiraz edilmeyen gelmeme bildirimi kesinleşir (−15).
  - Hiç sonuç girilmeyen maçlar 7 gün sonra kapanır (karar 7).
- RLS: maçı yalnızca oyuncuları görür. Profilde başkasının maç geçmişi için yalnızca özet fonksiyonu (`player_match_summary(user_id)`): galibiyet, mağlubiyet, son 10 maç; engel varsa boş.

### `..._elo.sql`

- `elo_history` (`user_id`, `match_id`, `elo_before`, `elo_after`, `created_at`); yalnızca sahibi okur (grafik için), kimse yazamaz, fonksiyon yazar.
- `confirm_match_result(match_id)` (ROADMAP 7):
  - Standart Elo: beklenen skor `1 / (1 + 10^((Rb − Ra)/400))`, K = ilk 10 tamamlanmış maçta 40, sonra 24. Her oyuncu kendi K'sıyla değişir.
  - Çiftlerde takım ortalaması (karar 2'ye bağlı).
  - Aynı işlemde `elo_history` yazılır, iki oyuncuya +2 güven (üst sınır 100), maç `completed` olur. Aynı maç iki kez işlenemez (satır kilidi).
  - Profil trigger'ı "seviye değişince Elo'yu sıfırla" kuralını ilk tamamlanmış maçtan sonra uygulamaz (Karar Günlüğü 2026-12-01).
- İtirazlı (`disputed`) maç Elo'yu etkilemez; Faz 6'daki admin ekranı karara bağlar. O zamana kadar SQL ile.

## Ekranlar

**Referans:** `design/references/` boşsa ROADMAP 5.4: Strava (maç kartı, paylaşılabilir özet), Revolut (Elo grafiği), Apple Sports (skor kartı).

- **Maçlar sekmesi:** mevcut "Teklifler" ve "Sohbetler" yanına **"Maçlar"** bölümü: yaklaşan maçlar, sonuç bekleyenler (en üstte, `accent` ile), geçmiş. Sekme rozetine "skor girmen/onaylaman gereken maç" eklenir.
- **Maç detayı (`app/match/[id].tsx`):** oyuncular, saat, kort; duruma göre tek ana eylem: "Skoru gir" / "Onayla" + "İtiraz et" / "Paylaş". Sohbete geçiş. Menüde "Gelmedi" ve "Maçı iptal et" (12 saat uyarısıyla).
- **Skor girişi:** set set, her set için iki büyük sayaç (`ScoreDisplay` tabela tarzı, rakam dönme animasyonu), 7–6'da tiebreak satırı açılır, 1–1'de üçüncü set ya da maç tiebreak'i seçimi. Önizlemede kazanan ve tahmini Elo değişimi.
- **Profil:** galibiyet/mağlubiyet, Elo grafiği (son 20 maç, `react-native-svg` ile kendi çizgimiz; yeni paket yok), maç geçmişi listesi. Oyuncu profilinde özet + son maçlar.
- **Skor kartı:** 1080×1920 (Stories) görsel: oyuncular, skor tabelası, kort, tarih, uygulama adı, kort çizgisi deseni. Açık/koyu iki tema. Paylaş: sistem paylaşım sayfası (karar 8).
- **Kutlama:** kazanan onay anında kısa Lottie animasyonu + haptic; kaybeden için animasyon yok, nötr "İyi maçtı" metni.

## Dosyalar

| Alan | Dosyalar |
|---|---|
| Ekranlar | `app/(tabs)/matches.tsx`, `app/match/[id].tsx`, `app/match/[id]/score.tsx`, `app/match/[id]/share.tsx`, `app/(tabs)/profile.tsx`, `app/player/[id].tsx` |
| Bileşenler | `src/components/matches/` (maç kartı, set girişi, skor kartı); `src/components/ui/` içine gerekirse `EloChart`, `ScoreStepper` |
| Veri | `src/api/matches.ts`, `src/hooks/use-matches.ts` |
| Kurallar | `src/lib/score.ts` (skor doğrulama, istemci tarafı önizleme; sunucuyla aynı kurallar), `src/lib/elo.ts` (yalnızca önizleme), `src/lib/validation/score.ts` |
| Sunucu | `supabase/migrations/`, `supabase/seed.sql`, `supabase/tests/database/matches.test.sql`, `elo.test.sql`, `supabase/tests/e2e/` |

## Test

- **pgTAP:** Elo hesabı bilinen örneklerle (eşit Elo, 200 fark, K 40→24 geçişi); itirazlı maç Elo'yu değiştirmez; aynı maç iki kez onaylanamaz; yalnızca karşı taraf onaylar; geçersiz skorlar reddedilir; 72 saat otomatik onay; gelmeme −15, geç iptal −5, tamamlanan +2 ve 100 sınırı; başkasının maçı görünmez; engel durumunda özet boş.
- **Jest:** skor doğrulama ve kazanan hesabı, Elo önizlemesi, skor girişi ekran durumları.
- **e2e:** iki kullanıcı teklif → kabul → (saat geçirilmiş) maç → skor → onay → Elo ve güven değişti.
- **Simülatör:** karşı taraf `scripts/dev-player.mjs`'e eklenecek `score` / `confirm` komutlarıyla oynatılır; maç saati beklememek için yerelde maçı geçmişe çeken komut.

## Karar bekleyenler (öneriler)

| # | Konu | Öneri |
|---|---|---|
| 1 | Teklif ne zaman maç olur | Kabul anında `matches` satırı (`scheduled`) oluşur; `respond_to_match_request` aynı işlemde yapar. Saat gelince `awaiting_result`. |
| 2 | Hangi maçlar Elo'yu etkiler | Yalnızca **tekler**. "Çiftlere 4. kişi" ilanında diğer iki oyuncu uygulamada olmayabilir; bu maçlar ve antrenman kayda geçer, Elo ve galibiyet sayısına girmez, tamamlanınca güven +2 yine verilir. Çiftler Elo'su (takım ortalaması) dört kişi de uygulamadayken sonraya. |
| 3 | Skor biçimi | En iyi 3 set. 6–6'da 7 puanlık tiebreak. Üçüncü set yerine 10 puanlık maç tiebreak'i seçilebilir (amatörde yaygın). Yarıda kalan maç (sakatlık, yağmur): "Yarım kaldı" seçeneği, Elo'ya girmez. |
| 3b | Çiftler/antrenman skoru | İsteğe bağlı (Emir onayladı, 2026-12-02): "Oynadık" yeter, kazanan tutulmaz. Yarım kalan maç Elo'ya girmez, +2 güven verir. |
| 4 | Skoru kim girer | İki oyuncudan ilk giren; diğeri onaylar ya da itiraz eder. İtirazda karşı skor girilmez, yalnızca neden (Faz 6 admin karar verir). |
| 5 | Otomatik onay | 72 saat (ROADMAP 7). Sonuç beklenirken uygulama içi rozet; push Faz 6'da. |
| 6 | Gelmeme | Maç saatinden sonra 72 saat içinde bildirilebilir; karşı taraf 72 saat içinde itiraz etmezse −15. İtiraz ederse `disputed`. |
| 7 | Sonuç hiç girilmezse | 7 gün sonra maç `cancelled` olur, kimseye ceza yok. |
| 8 | Instagram Stories'e doğrudan paylaşım | Bu fazda **yok**: Facebook App ID ve ek native kurulum ister. Sistem paylaşım sayfası (oradan Instagram seçilebilir) yeterli; doğrudan Stories sonraya. |
| 9 | Yeni paketler | `react-native-view-shot` (görsel üretme), `expo-sharing` (paylaşım), `lottie-react-native` (kutlama). Üçü de native → **yeni EAS iOS build**. Elo grafiği mevcut `react-native-svg` ile. |
| 10 | Maç geçmişi görünürlüğü | Başkasının profilinde galibiyet/mağlubiyet ve son 10 maçın skoru (rakip adıyla) görünür; Elo grafiği yalnızca sahibine. |

## Bu fazda yok

- Push bildirimleri (skor onayı bekliyor, maç hatırlatma): Faz 6
- İtirazlı maçların admin ekranı: Faz 6 (o zamana kadar SQL)
- Çiftler Elo'su ve dört kişilik maç kaydı (karar 2)
- Instagram Stories doğrudan paylaşım (karar 8)
- Sıralama/lig: Faz 11

## Riskler

- **Yeni EAS build:** üç native paket bir build'de toplanır; build ~20 dk ve ücretsiz kotadan düşer. Skor kartı adımı en sona konduğu için öncesi build beklemeden ilerler.
- **Zaman:** maç saati İstanbul saatiyle, UTC saklanır (Tuzak 23); cron ve testler "saat geçti" durumunu sahte zamanla değil, `scheduled_at`'i geçmişe yazarak dener.
- **Elo'nun geri alınması:** Faz 6'da admin itirazı sonradan kabul ederse Elo geri alınması gerekebilir; `elo_history` bunun için maç bazında tutulur.
