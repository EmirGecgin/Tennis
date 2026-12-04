# Oturum devir notu

> Yeni bir sohbete (oturuma) başlarken: önce bu dosyayı, sonra [ROADMAP.md](ROADMAP.md) oku.
> ROADMAP "ne yapacağız ve hangi kurallarla" sorusunun cevabı; bu dosya "şu an neredeyiz ve neye dikkat etmeli" sorusunun cevabı.
> **Bu dosya her fazın sonunda ve her uzun oturumun sonunda güncellenir** (ROADMAP Bölüm 9, kural 11).

**Son güncelleme:** 2026-12-05, Faz 6A adım 9 (kapanış): testler, simülatör turu, bulut migration'ları ve `send-push` tamam; `main`'e birleştirildi ve pushlandı. Sırada 6B (yayın).

## 1. Kullanıcı ve çalışma biçimi

- Proje sahibi **Emir**. Samimi Türkçe yazar ("abi", "kanka"); cevaplar Türkçe, aynı rahat tonda olmalı. Zamir belirtmedi, nötr kal.
- Kısa ve net cevap sever; teknik terimi ilk geçtiği yerde açıkla (yerel Supabase, Docker, OAuth istemcisi gibi şeyleri soru olarak sordu).
- Karar gerektiren her şeyde **öneri + gerekçe** ver, tek bir soruyla bitir. Ürün kararını (metin, fiyat, kural, veri modeli) kendin uydurma.
- İzinler: **push ve `main`'e birleştirme için her seferinde sor** (onay: "Evet, pushla" / "Evet, kapat"). Faz branch'inde küçük commit'ler plan onayıyla serbest. Buluta migration/fonksiyon uygulamak, o fazın planında ve onayında açıkça yazıyorsa serbest; yoksa sor.
- Gizli değerler (Google secret, service_role, token) **sohbete yazılmaz**; kullanıcı kendi dosyasına/panele yazar, sen yalnızca biçimini kontrol edip değeri yazdırmadan doğrularsın.

## 2. Şu anki durum

| | |
|---|---|
| Aktif faz | **Faz 6A — devam ediyor.** Plan onaylı (2026-12-03): [plans/faz-6.md](plans/faz-6.md). Adım 1 (bildirim veritabanı) ve 2 (push gönderimi) bitti. Yeni iOS simülatör build'i `bd74a477` kuruldu ve denendi (2026-12-04): uygulama açılıyor, teklif sonrası izin kartı çıkıyor, "Şimdi değil" kapatıyor, bildirim satırı yazılıyor. Bildirime dokununca yönlendirme simülatörde denenmedi (sistem izin penceresini Emir onaylamalı; mantık birim testli). Adım 3 (bildirim merkezi ve tercihler), 4 (moderasyon veritabanı) 5 (admin ekranları) 6 (askıdaki kullanıcı) ve 7 (davet, zorunlu güncelleme; geri bildirim 6'da) bitti (2026-12-04). Adım 8 (cilalama: çevrimdışı şeridi, yükleme hatası durumları, kontrast) bitti (2026-12-05), yeni build `b0fcc32b` kuruldu. Adım 9 (kapanış): yerel testler (moderasyon e2e akışı eklendi) ve simülatörde açık/karanlık tur bitti; bulut migration'ları ve `send-push` uygulandı (2026-12-05). Push sırrı girildi ve doğrulandı. 6A bitti, `main`'de. **Sırada 6B** (yayın: SMTP, Apple girişi, ikon/splash, mağaza, EAS preview, TestFlight, Play kapalı test); Emir'in onayıyla başlar |
| Git | Faz 6A `main`'de (2026-12-05, `main` = `origin/main`). 6B için `phase-6b-release` branch'i açılacak (plan) |
| Repo | <https://github.com/EmirGecgin/Tennis> (private), kök klasör **`/Users/emirgecgin/Developer/Tennis/Tennis`** (2026-12-03'te Masaüstü'nden taşındı; Tuzak 31). Oturumu `~/Developer/Tennis` klasöründe aç |
| Testler | `npm run check` → 320 test, tip, lint, format geçiyor; `npm run test:db` 384 (profiles 41, districts 8, courts 38, matchmaking 63, matches 66, coaches 53, notifications 39, moderation 76); `npm run test:e2e` altı akış (hesap, eşleşme, maç sonucu, hoca, bildirim, moderasyon), 42 adım; `expo-doctor` 20/20 |
| Bulut | Tüm migration'lar bulutta (Faz 6: `…06090000_notifications`, `…07090000_moderation`, 2026-12-05, Emir'in onayıyla). `send-push` deploy edildi (v1, `verify_jwt` kapalı; sırsız çağrıya 401). Push sırrı (`PUSH_DISPATCH_SECRET`) ve vault'ta `send_push_url` / `send_push_secret` Emir tarafından girildi (2026-12-05); vault değerleriyle `net.http_post` → `send-push` 200 (`{sent:0, failed:0}`), yani eşleşiyor. Sır 11 karakter: 6B'de `openssl rand -hex 32` ile uzatılması önerildi (ikisi birlikte değişmeli). Not: CLI ajan modunda bulut işleminde `--yes` ister, o da ancak Emir'in onayıyla verilir |

**Faz 6A adım 1 (bildirim veritabanı):** `supabase/migrations/20261206090000_notifications.sql`:
- **Push adresleri:** `push_tokens` tablosu (çok telefon; istemci okumaz, `register_push_token` / `unregister_push_token` ile yazar). Eski `profile_private.expo_push_token` kaldırıldı.
- **Tercihler:** `profile_private.notify_*` alanları ve `set_notification_prefs`.
- **Bildirimler:** `notifications` tablosu: Realtime'da yayınlanıyor; istemci yalnızca okur ve `read_at` işaretler.
- **Bildirim üreten tetikleyiciler:** teklif geldi/kabul, mesaj (sohbet başına tek satır, 3 dakikada bir push), skor bekliyor, itiraz, deneme dersi, doğrulama sonucu. Sohbet okununca o sohbetin bildirimi de okunur.
- **Zamanlanmış görev:** `process_notifications` 10 dakikada bir çalışır. Maçtan 2 saat önce hatırlatır, 60 günden eski bildirimleri siler, takılan push'ları yeniden dürter.
- **Gönderim:** `notify()` push gerekiyorsa `request_push_dispatch()` ile `send-push`'u pg_net üzerinden dürter. Adres ve paylaşılan sır vault'ta `send_push_url` / `send_push_secret` adıyla durur (yerel seed ve bulut ayarı adım 2'de); yoksa satır `pending` kalır.
- **Not:** Migration sonrası ilk `test:e2e` koşusunda Realtime bir kez geç kaldı, tekrarında geçti.

**Faz 6A adım 2 (push gönderimi):**
- **`send-push` Edge Function'ı:** Bekleyen bildirimleri `claim_push_batch` ile kilitleyerek alır, Expo Push Service'e 100'lük parçalar halinde gönderir. Hiçbir telefona ulaşamayan bildirim `failed` olur; `DeviceNotRegistered` adresi silinir (`push_failed`).
- **Kimlik doğrulama:** `withSupabase({ auth: 'none' })` + `x-push-secret` başlığı, `PUSH_DISPATCH_SECRET` ile sabit sürede karşılaştırılır. `verify_jwt` kapalı (`config.jsonc`).
- **Push metinleri:** `supabase/functions/send-push/messages.ts` içinde (kilit ekranı metinleri). Bu, "her metin `tr.json`'da" kuralının bilinçli istisnası: Edge Function `src/`'yi içe aktaramıyor. Jest testi `__tests__/send-push.test.ts`.
- **Yerel ayar:** `supabase/functions/.env` (`.env.example`'dan; sahte Expo adresi ve yerel sır) ve `seed.sql`'deki vault kayıtları. Uçtan uca test `notification-flow.mjs` 54398 portunda sahte Expo sunucusu açar.
- **Uygulama — paketler ve adres kaydı:**
  - `expo-notifications` + `expo-device` eklendi (plugin: Android tek renk simge); `expo`, `expo-location`, `expo-router` yama sürümüne güncellendi.
  - `src/api/push.ts`: adres kaydı; çıkışta `forgetPushToken` (`signOut` içinde); `markNotificationRead`.
- **Uygulama — açılış, izin ve yönlendirme:**
  - `src/lib/push.ts`: ön plan davranışı; açık sohbetin mesajı üstten düşmez. Android kanalı. Simülatörde adres `null`.
  - `src/hooks/use-push.ts`: kök düzende adres eşitleme, bildirime dokununca ekran ve okundu.
  - `src/lib/notification-routes.ts`: tür → ekran eşlemesi.
  - `src/components/push/push-prompt.tsx`: izin kartı, teklif gönderince ya da mesaj yazınca. "Şimdi değil" denirse 14 gün sorulmaz; sistem izni reddedildiyse hiç sorulmaz.
- **Jest:** `standard-navigation` (yeni `expo-router`'ın ESM bağımlılığı) dönüştürme listesine eklendi.
- **Bulut için (Emir, adım 9'da, sohbete değer yazmadan):**
  1. `npx supabase secrets set PUSH_DISPATCH_SECRET=<uzun rastgele değer>`
  2. Panel > Project Settings > Vault: `send_push_url` = `https://<ref>.supabase.co/functions/v1/send-push`, `send_push_secret` = aynı değer.
  3. `npx supabase functions deploy send-push`.

**Faz 6A adım 3 (bildirim merkezi ve tercihler):**
- `app/notifications.tsx`: son 50 bildirim, çekip tazele, "Tümünü okundu say"; dokununca okundu + ilgili ekran (`routeForNotification`).
- Keşfet başlığında zil (`ui/IconButton`, okunmamış rozeti, 9 üstü "9+"); `notifications` tablosu realtime ile dinlenir, sayı hemen güncellenir.
- `app/notification-settings.tsx` (Ayarlar > Bildirimler): izin kartı (kapalıysa sistem ayarlarına, sorulmadıysa izin iste) ve 4 kategori anahtarı (`ui/SwitchRow`, `set_notification_prefs` RPC; iyimser, hata olursa geri alınır).
- `src/api/notifications.ts` (liste, sayı, okundu, tercihler; `markNotificationRead` push.ts'ten buraya taşındı), `src/hooks/use-notifications.ts`, `src/lib/notification-text.ts` (tür → başlık/gövde, liste zamanı), `components/notifications/notification-row.tsx`.
- Simülatörde zil rozeti, liste, satıra dokununca sohbet açılması ve okundu, tercih kaydı (`profile_private.notify_matches`) denendi.
- **Dikkat:** bu denemede simülatörün bildirim izni "izin verildi" oldu (büyük olasılıkla bir sistem izin penceresine dokunuşla). Sıfırlamak için uygulamayı simülatörden silip yeniden kur ya da Ayarlar > Bildirimler > Tenisle'den kapat.

**Faz 6A adım 4 (moderasyon veritabanı):** `supabase/migrations/20261207090000_moderation.sql`, testi `moderation.test.sql`.
- **Askıya alma:** `profiles.suspended_until`, `profile_private.suspension_reason`. `is_active_user()`. Askıdaki kişi yazamaz: tek tetikleyici `enforce_active_user` (teklif, sohbet, mesaj, maç, yorum, hoca ilanı, kort önerisi, şikâyet). JWT `security definer` fonksiyonların içinde de aynı olduğu için RPC yolunu da yakalar. Profil düzenleme RLS'de kapalı. Geri bildirim ve son aktiflik serbest. Hata `42501` + ipucu `suspended`.
- **Görünürlük:** askıdakinin profili ve hoca ilanı başkalarına görünmez; admin her profili ve ilanı görür. `my_suspension()` askı ekranı için.
- **Askının yan etkileri:** `admin_suspend_user` bekleyen teklifleri kapatır, yaklaşan maçları iptal eder. Biten askıyı `clear-expired-suspensions` (saatte bir) siler, eski askı profil satırında iz bırakmaz.
- **Admin fonksiyonları:** hepsi `assert_admin()` ister.
  - Liste ve özet: `admin_counts`, `admin_users(query)`, `admin_reports(status)`, `admin_pending_coaches`, `admin_pending_courts`, `admin_disputed_matches`, `admin_feedback`.
  - İşlemler: `admin_resolve_report(id, 'dismiss'|'remove', note)`, `admin_set_coach_hidden`, `admin_suspend_user` / `admin_unsuspend_user`, `admin_review_court`, `admin_resolve_dispute(match, 'confirm'|'void')`.
  - Hoca doğrulama için mevcut `review_coach_verification` kullanılır.
- **Şikâyet kapatma:** aynı hedefin bütün açık şikâyetleri birlikte kapanır. `remove` şunları yapar:
  - mesaj ve yorum silinir, kopyası `reports.target_snapshot`'ta kanıt olarak kalır;
  - hoca ilanında `coach_profiles.admin_hidden_at` dolar; hoca bunu kendisi geri açamaz.
  Admin yalnızca şikâyet edilen mesajların fotoğrafını görebilir (storage policy).
- **İtiraz:** `void` maçı iptal eder ve `elo_history`'den Elo'yu geri alır (sonraki maçların etkisi korunur). Not: itirazlı maçta Elo henüz işlenmemiş olur, bu yüzden geri alma pratikte güvenlik ağı. `confirm` normal onay yolundan geçer.
- **Yeni tablolar:** `feedback` (günde 5, yalnızca admin okur), `app_config` (anon da okur; `min_supported_version` "0.1.0", mağaza adresleri boş, `monetization_enabled` false).
- **Davet kodu:** profil oluşunca `profile_private` satırı ve 6 karakterlik kod kendiliğinden açılır (var olanlara da üretildi; 0/O/1/I/L yok). `redeem_invite_code` profil açıldıktan sonra 7 gün içinde ve bir kez kullanılabilir. `my_invite()` kod ve getirilen kişi sayısını döner.
- **Açık:** silinen mesajın fotoğraf dosyası storage'da kalıyor (SQL'den silinemiyor, `protect_objects_delete`); 6B'de `delete-account` ile birlikte bir temizlik görevi düşünülecek.
- **Yerel veri:** testler için `db reset` yapıldı; simülatördeki yerel Zeynep oturumu düşmüş olabilir (yeniden giriş: Tuzak 36).

**Faz 6A adım 5 (admin ekranları):**
- Giriş: Ayarlar > "Yönetim" bölümü yalnızca `role = 'admin'` olana görünür. `app/admin/*` rotaları `_layout.tsx`'te ayrı bir `Stack.Protected` içinde (üye + admin); sunucu tarafı yine `assert_admin()`.
- `app/admin/index.tsx`: bölümler ve bekleyen sayı rozetleri (`admin_counts`).
- Şikâyetler: liste (açık / işlem yapıldı / reddedildi), ayrıntıda içerik ya da kopyası, kaldır / reddet (not isteğe bağlı), hoca ilanını geri aç, "Kullanıcıyı yönet".
- Hoca doğrulama (onay; ret notu zorunlu, hocaya gösterilir), kort önerileri (onay / ret, haritada aç), itirazlı maçlar (puan kartı; sonuç geçerli / maçı iptal et), kullanıcılar (arama, 2 harften itibaren; askıya al 1 / 7 / 30 gün ya da kalıcı + kişiye gösterilen neden; askıyı kaldır; admin askıya alınamaz), geri bildirimler.
- Kod: `src/api/admin.ts` (RPC sarmalayıcıları; üretilen tipler boş olabilen kolonları dolu saydığı için `WithNull`), `src/hooks/use-admin.ts` (`['admin', …]` anahtarları, her işlemden sonra `['admin']` tazelenir), `src/lib/admin.ts` (askı süresi, "kalıcı" = 100 yıl, tarih biçimi), `components/admin/confirm-sheet.tsx` + `admin-query.tsx`. Test: `__tests__/admin.test.tsx` (14).
- Simülatörde yerel Zeynep geçici olarak admin yapılıp örnek şikâyet, kort önerisi ve itirazlı maçla denendi: mesaj kaldırma (kopya "işlem yapıldı"da kalıyor), askıya alma ve kaldırma, maçı iptal, kort ayrıntısı. Sonra `db reset` ile yerel veri seed'e döndü (Zeynep yine oyuncu; simülatör oturumu düşmüş olabilir, yeniden giriş: Tuzak 36).
- **Not:** ekranlar şimdilik yalnızca yereldeki migration'la çalışır; bulut uygulaması adım 9'da.

**Faz 6A adım 6 (askıdaki kullanıcı):**
- `entryState` artık `suspended` döner (profilde `suspended_until` gelecekteyse). Askıdaki üye yalnızca `app/(suspended)/suspended.tsx` ve `app/feedback.tsx`'i görür: neden (`my_suspension()`), bitiş ya da "süresiz", "Bize yaz", "Çıkış yap".
- Ekran bir grup içinde (`(suspended)`): grup olmadan yönlendirici ilk açık ekranı alfabetik seçip `feedback`'te açılıyordu.
- Süre dolunca `useSuspensionExpiry` (kök yerleşim) çizimi tazeleyip profili yeniden okur, uygulama kendiliğinden açılır. Yalnızca yeniden okumak yetmiyor: bitiş değeri değişmediği için çizim olmuyor.
- Uygulama açıkken askıya alınan kişi: her yazma hatasında (`MutationCache.onError`) profil yeniden okunur, askı görülünce ekran değişir. Hata türleri ekranlarda sarmalandığı için `hint` yerine her hatada bakılıyor.
- **Geri bildirim** bu adımda yapıldı ("Bize yaz" için gerekti): `app/feedback.tsx`, Ayarlar > "Geri bildirim gönder", `src/api/support.ts` (`sendFeedback`, sürüm ve platformla; günlük sınır `FeedbackError('rateLimited')`), `src/hooks/use-support.ts`. Test: `__tests__/suspension.test.tsx`.
- Simülatörde yerel Zeynep geçici olarak askıya alındı: askı ekranı, "Bize yaz" ile geri bildirim (satır `ios`, `0.1.0` ile yazıldı), süre dolunca uygulamanın açılması, uygulama açıkken askıya alınıp teklif göndermeye çalışınca askı ekranına geçmesi (teklif oluşmadı) denendi; sonra askı ve geri bildirim silindi.

**Faz 6A adım 7 (davet, zorunlu güncelleme):**
- **Davet kartı** Profil sekmesinde (`components/profile/invite-card.tsx`): `my_invite()` kodu ve katılan sayısı, "Paylaş" sistem paylaşımını açar. Mağaza adresi `app_config`'te varsa mesaja eklenir, yoksa yalnızca kod gider.
- **Davet kodu** onboarding'in son adımında, isteğe bağlı. Biçim istemcide denetlenir (`src/lib/invite.ts`). `redeem_invite_code` profil şartı koyduğu için kod `useCreateProfile` içinde profil oluştuktan sonra işlenir. Kod hatalıysa profil önbelleğe yazılmaz: kişi onboarding'de kalır, kodu düzeltir ya da siler. İkinci denemede profil sunucudan geri okunur; `alreadyUsed` başarı sayılır. Bu mutation'da `meta.keepProfileOnError` var, çünkü `MutationCache.onError` profili yeniden okusaydı onboarding kapanır, hata görünmezdi.
- **Zorunlu güncelleme:** `useUpdateRequired` (`app_config.min_supported_version` ile `expoConfig.version`, `src/lib/version.ts`). Eski sürümde kök yerleşim `state = 'update'` yapar ve yalnızca `app/(update)/update-required.tsx` açık kalır; giriş yapmamış kişi için de geçerli. Ayar okunamazsa ya da sürüm okunamazsa kimse kilitlenmez. Ayar 1 saat bayat sayılır.
- Testler: `__tests__/invite-update.test.tsx` ve `use-profile.test.tsx` içindeki davet kodu senaryoları.
- Simülatörde şunlar denendi: kart ve paylaşım; en düşük sürüm yerelde `9.0.0` yapılınca güncelleme ekranı, geri alınınca normal açılış. Geçici bir kullanıcıyla onboarding de denendi: olmayan kod uyarı verip ekranda tutuyor, Zeynep'in koduyla `invited_by` yazıldı. Ardından kullanıcı silindi, `app_config` geri alındı.
- **Bilinen:** `__tests__/use-profile.test.tsx` tek başına çalıştırılınca jest kapanmıyor (önceden de böyleydi); `npm test` içinde sorun çıkarmıyor.

**Faz 6A adım 9 (kapanış):**
- `supabase/tests/e2e/moderation-flow.mjs` (`test:e2e`'ye eklendi): istemci kendini admin yapamaz, admin olmayan admin RPC'si çağıramaz; itiraz → admin `void` → maç iptal, Elo değişmez; şikâyet edilen mesajı admin kaldırır, `admin_reports('actioned')`'da kopyası kalır; askıdaki kişi mesaj/teklif yazamaz (`42501`, ipucu `suspended`), profili gizli, `my_suspension` nedeni verir, geri bildirim yazabilir; askı kalkınca yazabilir. Admin rolünü test yalnızca yerelde servis anahtarıyla verir.
- Simülatörde açık ve karanlık modda Keşfet, Hocalar, Maçlar, Profil bakıldı; sorun yok.
- **Uygulama adı Tenisle** (2026-12-05, ROADMAP karar günlüğü): `app-identity.json`; metinlerde `{{appName}}`. Ana ekrandaki ad bir sonraki native build'de değişir.
- **Dağınık klasörler:** `app/dev 2` ve `supabase/functions/delete-account 2` boş, git dışı (iCloud/Finder kalıntısı, Tuzak 31). `functions deploy` adsız çalıştırılırsa sorun çıkarabilir: fonksiyonları **adıyla** deploy et. Emir onaylarsa silinebilir.

**Faz 6A adım 8 (cilalama):**
- **Çevrimdışı şeridi (karar 10):** `@react-native-community/netinfo` eklendi (native → yeni build `b0fcc32b`). `src/lib/network.ts` NetInfo'yu TanStack Query `onlineManager`'a bağlar (`AppProviders`); bağlantı yokken sorgular bekler, gelince devam eder. `isInternetReachable` ilk anda `null` gelir: yalnızca açıkça `false` ise çevrimdışı sayılır. `components/system/offline-banner.tsx` güvenli alanın hemen altında koyu hap (dokunuşu engellemez), `useOnline()` `onlineManager`'dan okur. Jest'te paketin resmî taklidi (`jest.setup.ts`).
- **Yükleme hatası:** ortak `components/system/load-error.tsx` (`common.loadError`, "Tekrar dene"). Bağlantı hatasında "bulunamadı/boş" diyen ekranlar düzeltildi: Engellenenler, sohbet, skor girişi, skor kartı, teklif formu (hedef oyuncu), kort seçici. Taramada diğer ekranların yükleniyor/boş/hata durumları zaten vardı; admin listeleri `AdminQuery` ile, davet kartı bilerek gizlenir.
- **Kontrast:** açık modda `textMuted` `#5F6963` (5.34:1), `danger` `#C53030` (5.13:1); ROADMAP renk tablosu güncellendi. Karanlık mod değişmedi.

**Faz 5'te yapılanlar (adım 1–2):**
- `supabase/migrations/20261205090000_coach_profiles.sql`: `coach_profiles` (yalnızca `role = 'coach'` açar; kolon yetkisiyle doğrulama/puan/öne çıkarma/abonelik alanları istemciye kapalı; ilçeler hocanın şehrinden, tetikleyici sıralar ve tekrarı atar), `coach-gallery` bucket'ı (herkese açık; doğrulama belgesi bucket'ı yok), `request_coach_verification()`, `review_coach_verification(coach, approve, note)` (admin ya da oturumsuz SQL konsolu; admin ekranı Faz 6'da), `coach_profile_views` + `record_coach_view()`.
- `…090100_coach_social.sql`: `conversations.coach_id` (teklif sohbetiyle birlikte dolu olamaz), `start_coach_conversation(coach, trial)` (öğrenci–hoca arası tek sohbet; deneme dersi 24 saatte bir `trial_requested` sistem mesajı), `my_conversations()` artık `coach_id` da döndürür (dönüş tipi değişti, fonksiyon yeniden oluşturuldu), `reviews` + `can_review_coach()` (hoca o sohbette en az bir mesaj yazmış olmalı) + puan tetikleyicisi, şikâyette `coach` ve `review` hedefleri, `my_coach_stats()`.
- `delete-account` artık `avatars` ve `coach-gallery` klasörlerini siler (yerelde e2e ile doğrulandı).
- Seed: Emre Doğan (doğrulanmış, 2 yorum, 4,5), Gizem Arslan (öne çıkan, `ornek-gizem@test.local`), Kaan Öztürk (`ornek-kaan@test.local`); Zeynep ve Deniz'in Emre Hoca ile sohbetleri.
- Tipler yerelden üretildi (`npm run db:types -- --local`).

**Adım 3'te yapılanlar:** `app/coach/edit.tsx` (tek sayfa form: galeri, başlık, açıklama, fiyat aralığı, ilçeler, sertifikalar, listede görün), `src/api/coaches.ts` + `src/hooks/use-coaches.ts` (kayıt; galeri 1280 px JPEG, 1 MB'ı aşarsa daha çok sıkıştırılır; kayıt düşerse yeni yüklenenler, kayıt sonrası çıkarılanlar silinir), `src/lib/validation/coach.ts`, `src/lib/coach-form.ts`, `src/components/coaches/` (çoklu ilçe seçici, galeri, sertifika alanları, profil sekmesindeki "Hoca profilin" kartı), `ui/PhotoGrid`, `Chip`'e `trailing`. Simülatörde açma, düzenleme, fotoğraf ekleme/kapak/silme denendi (yerel Zeynep geçici olarak hoca yapıldı, sonra geri alındı). Profil satırında `upsert` kullanma: `user_id`'ye güncelleme yetkisi yok.

**Adım 4'te yapılanlar:** `app/coach/verify.tsx` (durum kartı: isteğe bağlı / inceleniyor / doğrulandı / onaylanmadı + not; "Nasıl doğruluyoruz?" açıklaması ve profili düzenle bağlantısı; talep düğmesi yalnızca `none`/`rejected` iken), `requestCoachVerification()` (`src/api/coaches.ts`), profil kartında doğrulama durumu ve bağlantısı. **Karar:** sertifika zorunlu değil, doğrulama isteğe bağlı, **belge ve kimlik hiç toplanmaz** (KVKK); admin profildeki sertifika/kulüp bilgisine bakar, gerekirse kulübü arar. İlk sürümdeki belge yükleme (`coach-docs`) bulut öncesi kaldırıldı; migration yerinde düzenlendi (bulutta yoktu). Ekran ve kart açılışta hoca profilini sunucudan tazeler (`useCoachProfile(id, { fresh: true })`). Yerelde reddetme denemesi: `select public.review_coach_verification('<id>', false, 'not')`.

**Adım 5'te yapılanlar:** `app/(tabs)/coaches.tsx` (öne çıkanlar yatay şerit, altında "Tüm hocalar"; filtre varken şerit gizlenir, hepsi tek listede), `listCoaches(city)` (`src/api/coaches.ts`; hoca adı/fotoğrafı/şehri `profiles` gömülerek, `.eq('profile.city', city)`), `useCoaches`, `src/lib/coach-filters.ts` (filtre: ilçe, en fazla fiyat 750/1000/1500/2000, en az puan 4/4,5, yalnızca doğrulanmış; sıra: öne çıkan → doğrulanmış → yorum sayısıyla ağırlıklı puan (3 adet 3,5 puanlık sanal yorum) → yeni; `listed_until` geçmişse gizlenir), `components/coaches/coach-filter-sheet.tsx`, `coach-list-card.tsx` (kapak: galerinin ilki, yoksa profil fotoğrafı). Hoca kendi ilanını da listede görür; kayıt sonrası liste tazelenir. Kartlar hoca detayını açar.

**Adım 6'da yapılanlar:** `app/coach/[id].tsx` (kenardan kenara galeri, yoksa profil fotoğrafı ya da kort çizimi; rozetler, fiyat, ilçeler, açıklama, sertifikalar, puan özeti + dağılım, ilk 3 yorum ve "Tümünü göster"; altta ödeme notu, "Mesaj gönder" ve "Deneme dersi iste"; hoca kendi ilanında "Hoca profilini düzenle" görür), `getCoach`, `recordCoachView`, `startCoachConversation` (`CoachChatError`: self / notFound / blocked), `src/api/reviews.ts` `listReviews`, `ui/StarRating` (salt gösterim; ,75'ten itibaren yukarı yuvarlar), `coach-gallery`, `rating-summary`, `review-row` (başkasının yorumunda şikâyet; hoca kendi ilanındaki yorumu da şikâyet edebilir). Şikâyet ekranı ve `UserActions` artık `coach` ve `review` hedeflerini de alıyor. Sohbette `trial_requested` metni ve hoca sohbetinde "Hoca profili" düğmesi; oyuncu profilinde rolü hoca olana "Hoca profilini gör". Detay sorgusu `verification_note` gibi hocaya özel alanları istemez. Simülatörde Kaan ile Emre Hoca'ya deneme dersi istendi, sonra o sohbet ve görüntülenme yerelden silindi.

**Adım 7'de yapılanlar:** `app/coach/review.tsx?coach=<id>` (yaz / düzenle / sil; kişi başı tek). `ui/StarInput` (1–5, her yıldız ayrı düğme), `src/lib/validation/review.ts` (puan zorunlu, metin isteğe bağlı ≤ 500, boşsa `null`), `src/api/reviews.ts` `canReviewCoach` / `saveReview` / `deleteReview` (`ReviewError`: RLS reddi `notAllowed`). Kural karşılanmıyorsa ekran "Önce hocayla yazış" der ve "Mesaj gönder" ile sohbeti açar; yazılmış yorum kural sonradan değişse de düzenlenip silinebilir. Kayıt/silme sonrası yorumlar, hoca puanı ve liste tazelenir. Detayda "Yorumlar" başlığının yanında "Yorum yaz" ya da "Yorumunu düzenle". Simülatörde Kaan'a yerelde geçici sohbet açılıp yaz → listede gör (4,0) → sil (4,5'e döndü) denendi, deneme verisi silindi.

**Adım 8'de yapılanlar:** Profil sekmesindeki "Hoca profilin" kartına "Son 30 gün" satırı (görüntülenme ve yeni sohbet, `my_coach_stats()` → `getMyCoachStats` / `useCoachStats`, her açılışta tazelenir) ve "İlanını gör" (kendi detayına gider). Puan bu satıra konmadı (30 günlük değil, yanıltırdı). Simülatörde Kaan için yerelde geçici görüntülenme/sohbet eklenip 2 / 1 görüldü, sonra silindi.

**Adım 9 (kapanış):** `supabase/tests/e2e/coach-flow.mjs` (hoca profil açar, oyuncu açamaz; başkasının galeri klasörüne yazılamaz; belgesiz doğrulama, hoca kendini onaylayamaz, admin onaylar; öğrenci listede rozetle bulur; görüntülenme günde bir ve hoca kendini saymaz; deneme dersi tek sohbet; hoca yanıtlamadan yorum yok, sonra tek yorum ve puan; hoca paneli 1/1; hesap silinince ilan ve galeri gider) `test:e2e`'ye eklendi. Simülatörde açık ve karanlık modda Hocalar, hoca detayı, yorum ve panel bakıldı.

**Kalan:** yok.
**Not:** Hoca sohbetinde `match_request_id` boş, `coach_id` dolu; sohbet ekranı ikisini de gösterir (adım 6).

**Yerel durum:** Docker'da yerel Supabase **yeni klasörden** açık (`npm run db:start`), seed'li. Simülatörde build `b0fcc32b` kurulu (netinfo; 2026-12-05), yerelde Zeynep oturumu açık (bildirim izni henüz sorulmadı, "Şimdi değil" denildi: 14 gün kart çıkmaz; sıfırlamak için uygulamayı silip yeniden kur). Metro açık değil; `preview_start metro-local` ile yeni klasörden başlat. Eski `~/Desktop/Tennis` kopyası Emir silene kadar durabilir: **orada çalışma** (Tuzak 31).

## 3. Açık maddeler (Faz 1–3'ten taşındı, hiçbiri şimdi bloklamıyor)

| Madde | Gereken | Son tarih |
|---|---|---|
| Apple ile giriş | Apple Developer Program hesabı (Emir'de yok, yıllık ücretli). Sonra `expo-apple-authentication`, `delete-account` içinde Apple token iptali. App Store kural 4.8: Google girişi varsa Apple de şart | Faz 6, TestFlight öncesi |
| Bulutta e-posta kodu | Özel SMTP servisi; bulut projesi 3 Haz 2026 sonrası açıldığı için varsayılan göndericiyle şablon değişmiyor (kod yerine bağlantı gider), yalnızca ekip adreslerine ve saatte 2 e-posta. SMTP bağlanınca `supabase/templates/otp.html` şablonu girilmeli, kod uzunluğu **6**, süre kısaltılmalı | Faz 6, test grubu öncesi |
| Ekran metinleri | Emir onaylamadı. Hepsi `src/i18n/tr.json`'da; ROADMAP 5.1 tenisçi ağzı kuralına bak | Faz 6 öncesi |
| Gizlilik / şartlar metni | Emir (avukat kontrolü önerilir). Placeholder sayfalar var | Faz 6 |
| Google düğmesi logosu | Şu an yalnızca yazı. Mağaza öncesi Google'ın marka kuralına göre gözden geçir | Faz 6 |
| Android ve gerçek iPhone | Android APK (`90ac1830…`) Faz 0'dan kalma: **yeni native paketleri içermiyor**, test için yeni build lazım. Emir'in Android cihazı yok | Faz 6, Google Play kapalı test öncesi |
| Gerçek kort verisi | Emir bir tablo (ad, ilçe, konum, zeminler, açık/kapalı, kort sayısı, telefon, site) doldurur; migration'a çevrilir, fotoğraflar `court-photos`'a `<kort id>/<uuid>.jpg` olarak yüklenir. Bulutta şu an **0 kort** | Test grubu öncesi |
| Kort önerisi onayı | Admin ekranı Faz 6'da. O zamana kadar bekleyen öneriler (`is_verified = false`) SQL ile incelenir; onay `update … set is_verified = true`, ret `delete` | Faz 6 |
| Android harita anahtarı | Google Cloud'da Maps SDK for Android anahtarı (paket adıyla kısıtlı), EAS'a `GOOGLE_MAPS_ANDROID_API_KEY` ortam değişkeni olarak; sonra yeni Android build | Faz 6, Android testi öncesi |
| Hesap silinince mesajlar | Silinen kullanıcının mesajları karşı tarafta göndereni boş kalıyor; sohbet ve `message-images` fotoğrafları duruyor. KVKK açısından silinsin mi, "silinmiş kullanıcı" olarak mı kalsın, Emir karar verecek (`delete-account` fonksiyonu güncellenir) | Faz 6 |
| Push bildirimleri, admin şikâyet ekranı | Yeni teklif/kabul/mesaj, skor onayı ve maç hatırlatma bildirimleri ile şikâyet incelemesi Faz 6'da; şimdilik şikâyetler SQL ile (`reports`, durum `open`) | Faz 6 |
| İtirazlı maçlar | Admin ekranı Faz 6'da. O zamana kadar `matches.status = 'disputed'` SQL ile incelenir (`dispute_reason`). İtiraz kabul edilirse Elo `elo_history` satırlarıyla geri alınır (henüz fonksiyon yok) | Faz 6 |
| Instagram Stories doğrudan paylaşım, çiftler Elo'su | Şimdilik sistem paylaşımı; çiftler/antrenman Elo'ya girmez (Faz 4 karar 2, 8) | Sonra |
| Skor girişi çipleri | 0–7 çipleri ~42pt genişliğinde (44pt önerisinin biraz altı); gerçek cihazda denenmeli | Gerçek iPhone testi |
| `dev-player.mjs` maç komutları | Planda vardı, yapılmadı: karşı tarafı simülatörde oynatmak için şimdilik SQL (Tuzak 29) | İhtiyaç olunca |
| Sentry DSN, uygulama ikonu, kontrast | `.env`'de DSN boş (Sentry kapalı); ikon şablon; açık modda `textMuted`, `danger` kontrastı 4.5:1'in biraz altında | Faz 6 |

## 4. Altyapı ve hesaplar (gizli değer yok)

- **GitHub:** `gh` girişli, kullanıcı `EmirGecgin`.
- **Expo/EAS:** kullanıcı `thegecgin`, proje `@thegecgin/tennis` (id `app.config.ts` içinde). Bundle ID `com.emirgecgin.tennis`, scheme `tennisapp`.
- **Supabase (bulut):** proje `tennis`, ref `viwuflgjwkjtoiggmdpk`, Frankfurt, ücretsiz plan. `kararsizim` projesi alakasız, dokunma. Bulutta şu an 1 gerçek kullanıcı (Emir'in Google hesabı), 1 profil, 130 ilçe, 0 kort, 0 teklif/sohbet/maç; `court-photos` (herkese açık) ve `message-images` (gizli) bucket'ları var; `expire-match-requests` (dakika 7) ve `process-matches` (dakika 17) zamanlanmış görevleri saatte bir çalışıyor. Güvenlik danışmanı iki tür uyarı veriyor, ikisi de bilinçli: 16 `security definer` fonksiyon giriş yapan kullanıcıya açık (`is_admin`, `is_blocked_with`, `is_conversation_member`, `conversation_has_block`, `my_blocked_users`, `respond_to_match_request`, Faz 4'te `submit_match_result`, `respond_to_match_result`, `report_no_show`, `cancel_match`, `player_match_stats`, `player_recent_matches` vb.; hepsi yalnızca çağıranın kendi ilişkisini söyler ya da bilerek açık bir işlemdir; iç fonksiyonlar (`confirm_match_result`, `adjust_trust`, `process_matches`…) istemciye kapalı; Faz 4 kapanışında gözden geçirildi) ve sızmış parola koruması kapalı (uygulamada parola yok). Supabase CLI girişli.
- **Google OAuth:** Emir Google Cloud'da Web istemcisi açtı; bulut panelinde Google sağlayıcısı açık, `tennisapp://auth/callback` izinli adreslerde. Yerel anahtarlar `supabase/.env` içinde (git'e girmez; yoksa `npm run db:start` hata verir).
- **EAS build'leri (iOS simülatör):** güncel `b0fcc32b-2553-47d9-8c78-0b1908597f1c` (Faz 6A adım 8: netinfo); öncesi `bd74a477…` (Faz 6A: expo-notifications, expo-device), `7438bc7e…` (Faz 4: react-native-view-shot, expo-sharing, lottie-react-native; `78dd8e3c…` Faz 2, `ffde75f2…`). Yeni native paket eklenince yeni build şart: `npx eas-cli build --profile development --platform ios`, sonra `npx eas-cli build:run --platform ios --id <id>`. Yerel build yok (Xcode 16.4, SDK 58 için 26.4+ gerekir).
- **Simülatör:** iPhone 16 Pro, UDID `3831642C-1F6B-4C39-B1E8-5F31512DDF0C`, iOS 18.6, dokunma alanı 402×874 nokta. Uygulama dosyası simülatörde kurulu.
- **Docker Desktop** kurulu (yerel Supabase için açık olmalı).

## 5. Günlük komutlar

| Ne | Komut |
|---|---|
| Tüm kontroller | `npm run check` |
| Yerel Supabase'i başlat | `npm run db:start` (Docker açıkken; studio/logflare/vector/imgproxy kapalı) |
| Uygulamayı **yerel** Supabase'e bağlı başlat | `npm run start:local` (yerel adresi geçici `.env.development.local`'a yazar, Metro kapanınca siler) |
| Uygulamayı **bulut**'a bağlı başlat | `npm start` (`.env`'i kullanır) |
| Veritabanı testleri (pgTAP) | `npm run test:db` |
| Hesap akışı uçtan uca | `npm run test:e2e` |
| Tip üretimi | `npm run db:types` (bulut) / `npm run db:types -- --local` |
| Buluta migration | `npx supabase db push --remote --dry-run`, sonra `--yes` (CLI "agent" modunda onay ister) |
| Fonksiyon deploy | `npx supabase functions deploy delete-account --remote=viwuflgjwkjtoiggmdpk --yes` |
| Yazı tipi ligatür yaması | `npm run fonts` |
| Simülatörde karşı tarafı oynat (yerel) | `node scripts/dev-player.mjs ornek-zeynep@test.local "Elif Test" send\|accept\|message <metin>\|read` |

Önizleme sunucuları yerel `launch.json` dosyasında (`metro-local` → `start:local`, `metro-dev-client` → `npm start`, ikisi de 8081). Uygulamayı Metro'ya bağlamak: `xcrun simctl openurl booted "tennisapp://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"`.

## 6. Tuzaklar (bunları yaşadık)

1. **Hangi Supabase'e bağlı olduğuna emin ol.** `.env` bulut adresini taşır. Expo (SDK 58) geliştirme modunda `.env*` dosyalarını pakete ayrı modül olarak gömer ve ortam değişkenlerinin **üstüne** yazar (`expo/virtual/env`); `EXPO_NO_DOTENV` bunu kapatmaz. `start:local` bu yüzden yerel adresi en son okunan `.env.development.local`'a yazar (git dışı, işaret satırlı) ve Metro kapanınca siler; Metro zorla öldürülürse dosya kalabilir, o zaman elle sil. Şüphede paketi indirip adresi ara: `curl "http://localhost:8081/node_modules/expo-router/entry.bundle?platform=ios&dev=true&minify=false" | grep -n '127.0.0.1:54321\|supabase.co'`. Ayarlar > Geliştirici "Sunucu bağlantısı" iki ortamda da "Bağlandı" der; ayırt etmez.
2. **Kodla giriş yalnızca yerelde çalışır.** Kodlar <http://127.0.0.1:54324> (Mailpit) kutusunda; API: `/api/v1/search?query=to:<eposta>` ve `/api/v1/message/<id>`. Yerelde ilk e-posta, şablon geç yüklendiği için bağlantı içerebilir; tekrar iste. Google girişi iki ortamda da çalışır (şifreyi Emir girer).
3. **`supabase config push` kullanma:** yerel auth ayarları (örn. saatte 100 e-posta, şablonlar) buluta yazılır. Bulut auth ayarı panelden yapılır.
4. **Kolon bazlı yetki:** `profiles` için `elo`, `trust_score`, `is_supporter`, `invite_code`, `invited_by`, `expo_push_token`, `last_active_at` istemciden yazılamaz; `admin` rolü tetikleyiciyle engelli. Yeni tabloda aynı disiplin: RLS + her policy'nin yanına yorum + pgTAP testi.
5. **Faz 1'de herkes yalnızca kendi profilini okur.** Başkalarını görme Faz 3'te (Keşfet) sınırlı bir görünümle açılacak; `expo_push_token`/`invite_code` gibi alanlar o zaman ayrı tabloya taşınabilir (veri modeli değişikliği → önce sor).
6. **Yazı tipi:** Plus Jakarta Sans'ın "fi" ligatürü Türkçede "fı" gibi görünüyordu; `assets/fonts` altındaki yamalı kopyalar kullanılır (`src/theme/fonts.ts`), `__tests__/fonts.test.ts` bunu korur. Paketten doğrudan font yükleme.
7. **Sınıf adları Reanimated görünümüne uygulanmaz** (NativeWind). `PressableScale` yerleşimi dış `View`'a verir (`containerClassName`).
8. **Jest:** `render`/`fireEvent` async (`await`). Yeni native/ESM paket eklenince `jest.config.js` `transformIgnorePatterns` ve gerekirse `jest.setup.ts` mock'u güncellenir.
9. **Moti kaldırıldı** (Reanimated 4 tip uyumsuzluğu); girişler `react-native-reanimated` layout animasyonlarıyla.
10. **`design 2/`** adlı boş klasör Finder'dan kalmış, git'e girmiyor; Emir'e sorup silinebilir. `design/references/` boş (Emir referans ekran görüntüsü koyacak; Faz 2'den önce kontrol et).
11. **Simülatör testi:** `Çıkış yap` ve sekmeler dokunma koordinatlarıyla denenir; ekran geçişi bitmeden dokunma boşa gider, ekran görüntüsüyle doğrula. Simülatördeki yüzen dişli, dev client menüsü ("Tools"); uygulamaya ait değil. Kodları Mailpit'ten okuyup `text` ile yaz. Sistem izin penceresinde ya da Google şifre ekranında kullanıcı adına işlem yapma.
12. **Fotoğraf:** yüklenmeden önce telefonda 512 px kare JPEG'e çevrilir (konum bilgisi gider); bucket 1 MB, yalnızca JPEG, yol `<kullanıcı id>/<uuid>.jpg`.
13. **Şehir/ilçe listesi veritabanında** (`districts`); uygulama oradan okur, kodda liste yok. Yeni şehir = yeni migration. Ankara/İzmir/Antalya ilçe listelerini Emir resmi listeyle karşılaştıracak.
14. **Yerel edge runtime bayatlayabilir.** Uzun süre açık kalınca `delete-account` 503 döndü ("failed to determine entrypoint"); `docker restart supabase_edge_runtime_viwuflgjwkjtoiggmdpk` düzeltti.
15. **Apple Maps `isGesture` vermez** (yalnızca Google). "Kort öner"deki konum seçici, kullanıcının haritaya dokunup dokunmadığını `onTouchStart` ile izler.
16. **Harita işaretleri** `tracksViewChanges={false}` ile çizilir; görünüm değişince (seçim) `key` değiştirilerek yeniden çizdirilir. Kart haritanın altını örterken `mapPadding` verilir ki Apple'ın "Legal" yazısı görünür kalsın.
17. **Simülatörde konum:** sahte konum `xcrun simctl location booted set 40.99,29.03` (izinle ilgisi yok). Varsayılan konum Kaliforniya; 100 km kuralı yüzünden İstanbul kortlarında uzaklık görünmez. "Yol tarifi" Apple Haritalar'ı açar ve ilk seferde Haritalar'ın kendi izin penceresi çıkar; buna da dokunma, Emir'e kapattır.
18. **e2e testi** yerel `SECRET_KEY`'i (`supabase status`) yalnızca kendi bıraktığı kort önerisini silmek için kullanır; bulutta çalışmaz (adres kontrolü var).
19. **Örnek veri** (8 kort, 10 oyuncu, 1 açık ilan) `seed.sql` içinde, yalnızca `db reset`'te yüklenir. Yerel veriyi silmeden yüklemek için: `docker exec -i supabase_db_viwuflgjwkjtoiggmdpk psql -U postgres < supabase/seed.sql`. ÖRNEK oyuncular `ornek-<ad>@test.local` ile kodla giriş yapabilir. Faz 3 kapanışında `db reset` yapıldı: simülatördeki eski "Elif Test" hesabı silindi, yeniden giriş ve onboarding gerekir.
20. **Realtime kanal adı her abonelikte benzersiz olmalı** (`src/api/realtime.ts`). Aynı adla kapanırken yeniden açılan kanal olayları kaçırıyordu. Olaylar gecikmeli gelebilir: abonelikten hemen önce yazılan satırın olayı sonradan düşebilir; uygulama her olayda sorguyu tazelediği için sorun değil, testlerde olay içeriğe göre seçilir.
21. **Ekranı kaldırabilecek işlemlerde `mutateAsync` kullan.** TanStack Query'de `mutate(..., { onSuccess })` geri çağrısı bileşen ekrandan kalkınca çalışmaz; engelden sonra profil "bulunamadı"ya dönüp menüyü kaldırdığı için geri dönüş çalışmıyordu.
22. **RLS'li tablolarda engelli kişi görünmez:** engellenen kişinin adı gerekiyorsa (Ayarlar > Engellenenler) özel fonksiyon gerekir (`my_blocked_users`). Şikâyet hedef kontrolü de bu yüzden `report_target_exists` ile RLS dışından yapılır.
23. **Zaman:** Teklif saatleri İstanbul saatiyle seçilir, UTC saklanır (Türkiye'de yaz saati yok, +3 sabit; `src/lib/time-slots.ts`). Seed'de saat yazarken `date_trunc('day', now(), 'Europe/Istanbul')` kullan.
24. **Dal değiştirince Metro önbelleği bozulabilir.** `git checkout` dosyaları bir anlığına silip geri koyarsa çalışan Metro "`@/hooks/...` could not be found" (Syntax Error) gösterir; kod sağlamdır. Çözüm: Metro'yu yeniden başlat (`preview_stop` + `preview_start metro-local`), sonra uygulamayı yeniden bağla (Bölüm 5'teki `openurl`).
25. **`db reset` sonrası eski oturum:** Simülatördeki oturum anahtarı süresi dolana kadar geçerli görünür; uygulama "profil yok" sanıp onboarding'i açar, ama hesap silindiği için profil kaydedilemez. Önce "Çıkış yap", sonra yeniden giriş (ör. `ornek-zeynep@test.local`; kod Mailpit'te).

26. **Skor kartı piksel boyutu:** `react-native-view-shot` `width/height`'ı nokta olarak alıp ekran oranıyla çarpar (3x'te 3240×5760 çıktı). `src/lib/share-card.ts` boyutu `PixelRatio.get()`'e böler; çıkan dosya simülatörde `…/tmp/ReactNative/*.png`, `sips -g pixelWidth` ile kontrol edilir.
27. **`db reset`'ten hemen sonra `test:e2e`:** Realtime servisi yeniden başlarken ilk koşuda Faz 3 akışı "Realtime olayı gelmedi" diye düşebilir; birkaç saniye bekleyip tekrar çalıştır (ikinci koşuda geçti).
28. **Simülatörde paylaşım sayfası:** Dev client'ın yüzen dişlisi paylaşım sayfasının kapatma (X) düğmesinin üstüne denk gelir; sayfayı aşağı kaydırarak kapat. Paylaşım sayfasında hiçbir hedefi seçme.
29. **Maç saatini beklemeden deneme (yalnızca yerel):** `docker exec -i supabase_db_viwuflgjwkjtoiggmdpk psql -U postgres -c "update public.matches set scheduled_at = now() - interval '2 hours' where id = '<id>'"`; ya da geçmiş saatli bir maç ekle (oturumdaki örnek: Zeynep–Deniz `…0399`). Uygulama saati geçen `scheduled` maçı sonuç bekler sayar, zamanlanmış görevi beklemez. Derin bağlantı: `xcrun simctl openurl booted "tennisapp://match/<id>"`.
30. **Kutlama bir kez gösterilir:** Bayrak cihazda (`AsyncStorage`, `celebrated:<maç id>`). Tekrar görmek için uygulamayı silip yeniden kur ya da başka bir kazanılmış maç aç.

31. **Projeyi iCloud klasörüne koyma.** Proje eskiden Masaüstü'ndeydi; Masaüstü iCloud Drive ile eşitlendiği ve "Mac depolama alanını optimize et" açık olduğu için macOS ~47.000 dosyayı (çoğu `node_modules`, ayrıca `eas.json`, `.git` dosyaları) buluta taşıyıp yerine boş yer tutucu bıraktı; `tsc` ve testler dakikalarca takıldı. Belirti: işlem CPU kullanmadan bekler; kontrol: `find . -flags +dataless | wc -l` (0 olmalı). Proje 2026-12-03'te `~/Developer/Tennis` altına taşındı (iCloud dışı), `node_modules` `npm ci` ile yeniden kuruldu. Masaüstü'ndeki eski kopya (`~/Desktop/Tennis`) yerinde duruyor: terminalden Çöp Sepeti'ne taşıma iCloud yüzünden takıldı; Emir Finder'dan sürükleyip silecek. Eski kopyada çalışma; tek geçerli klasör `~/Developer/Tennis`.
32. **`coach_profiles` → `profiles` gömme belirsiz:** `coach_profile_views` tablosu da iki tabloyu bağladığı için PostgREST `profiles(...)` gömmesini reddeder (PGRST201). Her zaman `profiles!coach_profiles_user_id_fkey(...)` yaz.
33. **Yeni native paket eklenince eski build açılmaz:** `expo-notifications` JS'te içe aktarıldığı için `7438bc7e` build'i yeni kodla Metro'ya bağlanınca "native module not found" verir. Yeni development build kurulana kadar simülatörde deneme yapılamaz.
34. **Yığın yeniden başlayınca ilk `test:e2e` Realtime'da takılabilir:** `supabase stop/start` ya da yeni migration sonrası ilk koşuda `matchmaking-flow` "Realtime olayı gelmedi" diyebilir; ikinci koşu geçer. Kalıcı hata değil.
35. **Yeni Edge Function yerelde görünmüyorsa** (`Function not found`): `npx supabase stop` + `npm run db:start` (edge runtime yeni klasörü ancak yeniden başlayınca okur; `supabase/functions/.env` de o zaman yüklenir).
36. **Yerelde giriş e-postası sınırı:** Kodu Mailpit'ten bekleyemiyorsan `auth.admin.generateLink({ type: 'magiclink', email })` ile `email_otp` üret, `tennisapp://verify?email=<eposta>` aç, kodu yaz. Yalnızca yerel yönetici anahtarıyla.
37. **`npm run db:types` buluttan okur:** `.env`'de `SUPABASE_PROJECT_ID` varken buluttaki şemayı alır; buluta henüz uygulanmamış migration'ların tipleri gelmez, `tsc` bozulur. Yerel migration sonrası `npm run db:types -- --local` kullan.

## 7. Kod haritası (kısa)

```
app/                 (auth) giriş+kod, (onboarding), (tabs) keşfet/hocalar/kortlar/profil,
                     court/[id], court/suggest, player/[id], request/new, request/[id],
                     chat/[id], report, blocked, (tabs)/matches, match/[id] (detay, score,
                     share), profile/edit, settings,
                     legal/*, auth/callback, dev/catalog
src/api/             Supabase çağrıları (auth, profile, account, districts, health, courts, matches,
                     players, requests, chat, safety, realtime)
src/hooks/           use-session, use-profile, use-auth, use-districts, ...
src/components/ui/   tasarım sistemi + imza bileşenleri (ScoreDisplay, ScorePicker, ScoreStepper,
                     EloChart …);  profile/, onboarding/, system/, courts/, players/,
                     requests/ (saat ve kort seçici), chat/, safety/, matches/ (maç kartı,
                     profil özeti, skor kartı, kutlama)
src/lib/             validation (zod: profile, court), locations, geo (uzaklık, bölge),
                     court-filters (filtre, sıralama, 100 km kuralı), directions, availability,
                     matchmaking (Keşfet sırası), time-slots (İstanbul saati), request-groups,
                     score (skor kuralları, sunucuyla aynı; Elo önizlemesi), match-groups,
                     share-card (görsel çekme + paylaşım), ...
supabase/            migrations/, functions/delete-account, templates/otp.html,
                     tests/database (pgTAP), tests/e2e (hesap, eşleşme, maç sonucu), config.jsonc
assets/animations/   Lottie (win-burst.json: kutlama; Prettier dışında)
docs/                ROADMAP.md (tek doğru kaynak), plans/faz-N.md, DEVIR.md (bu dosya)
```

Yönlendirme mantığı `app/_layout.tsx` + `src/lib/entry-state.ts`: oturum yok → (auth); oturum var, profil yok → (onboarding); ikisi de var → (tabs). Profil satırı onboarding bitince oluşur.

## 8. Bu dosyayı güncel tutma

Faz bitince ya da oturum uzayıp kapanmadan önce: "Şu anki durum", "Açık maddeler", "Altyapı", "Tuzaklar" bölümlerini gözden geçir, son güncelleme tarihini yaz, ROADMAP "Durum" tablosu ve Karar Günlüğü ile çelişmediğinden emin ol. Değişiklik yapınca commit'le (ve Emir isterse pushla).
