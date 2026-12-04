# Faz 6 planı: bildirimler, moderasyon, MVP yayına hazırlık

> Durum: **onaylandı, devam ediyor** (2026-12-03; 10 kararın hepsi öneri olarak kabul edildi)
> Branch: `phase-6-mvp`

## İkiye bölme (karar 1)

ROADMAP'teki Faz 6'nın yarısı kod, yarısı Emir'in hesaplarına bağlı (Apple Developer, Google Play Console, SMTP). Kod tarafı beklemeden ilerlesin diye:

- **6A — Uygulama içi (geliştirici yapar):** bildirimler, bildirim merkezi ve tercihleri, admin ekranları, askıya alma, geri bildirim, davet kodu, zorunlu güncelleme, cilalama.
- **6B — Yayın (Emir'in hesaplarıyla birlikte):** SMTP, Apple girişi, ikon/splash, mağaza dokümanları, EAS `preview` build, TestFlight, Google Play kapalı test, gerçek cihaz testi.

6A bitince `main`'e birleşir; 6B aynı fazda ayrı branch'te (`phase-6b-release`) devam eder. Faz 6, ROADMAP'teki kabul kriteri (15–20 kişi iki platformda kullanıyor) sağlanınca kapanır.

## 6A sırası

Her adım ayrı commit(ler) olur.

1. ✅ **Veritabanı: bildirimler.** `push_tokens`, `notifications`, `notification_prefs`; bildirim üreten tetikleyiciler; maç hatırlatma zamanlanmış görevi; RLS, pgTAP.
2. ✅ **Push gönderimi** (kod; simülatörde deneme yeni build'le). `send-push` Edge Function (Expo Push Service), `expo-notifications` + `expo-device`, izin isteme anı, token kaydı, bildirime dokununca doğru ekrana gitme. **Yeni native paket → yeni EAS development build** (karar 2).
3. ✅ **Bildirim merkezi ve tercihler.** Keşfet başlığında zil + okunmamış sayısı, liste ekranı, Ayarlar > Bildirimler (kategori başına aç/kapa).
4. ✅ **Veritabanı: moderasyon.** Askıya alma, admin işlemleri için fonksiyonlar, itirazlı maçta Elo geri alma, `feedback`, `app_config`, davet kodu; RLS, pgTAP.
5. ✅ **Admin ekranları.** Ayarlar'da yalnızca `role = admin` görür: şikâyetler, hoca doğrulama, kort önerileri, itirazlı maçlar, kullanıcılar (askıya al / kaldır).
6. ✅ **Askıya alınan kullanıcı deneyimi.** Giriş yapınca "Hesabın askıya alındı" ekranı (neden ve bitiş tarihi), başka hiçbir yere geçemez.
7. ✅ **Geri bildirim, davet, zorunlu güncelleme.** Ayarlar > Geri bildirim gönder; Profil > Arkadaşını davet et (paylaşım); açılışta sürüm kontrolü ve "Güncelleme gerekli" ekranı.
8. ✅ **Cilalama.** Bütün ekranlarda iskelet / boş / hata durumlarının taranması, çevrimdışı uyarı şeridi (karar 10), açık moddaki kontrast açığı (`textMuted`, `danger`).
9. 🔄 **Kapanış (6A).** (bulut uygulandı; push sırrı ve main birleştirme bekliyor) `check`, `test:db`, `test:e2e` (bildirim ve moderasyon akışları), simülatörde açık/karanlık, buluta migration + fonksiyonlar, DEVIR ve "Durum".

## Veritabanı

### `..._notifications.sql`

- `push_tokens` (`user_id`, `token`, `platform`, `updated_at`; `token` tekil). Kullanıcı yalnızca kendi token'ını yazar/siler; okuma yok (gönderimi `service_role` yapar). Çıkışta token silinir.
- `notifications` (`id`, `user_id`, `kind`, `payload` jsonb (ekrana gitmek için id'ler + metin parametreleri), `read_at`, `created_at`). Kullanıcı yalnızca kendininkini okur ve `read_at` işaretler; istemci yazamaz. 60 günden eski olanlar zamanlanmış görevle silinir.
- `kind` listesi (karar 3):
  - Teklif: `request_received` (sana teklif geldi), `request_accepted` (teklifin kabul edildi), açık ilanın alındı.
  - Mesaj: `message` (yeni mesaj).
  - Maç: `result_pending` (rakip skor girdi, onay bekliyor), `match_reminder` (maçtan 2 saat önce), `result_disputed`.
  - Hoca: `coach_conversation` (yeni öğrenci sohbeti / deneme dersi isteği), `coach_verification` (doğrulama sonucu).
- Bildirimler veritabanı tetikleyicileriyle oluşur (teklif, mesaj, maç, hoca tablolarına `after insert/update`). Böylece kural tek yerde, istemci sahte bildirim üretemez.
- Gönderim: `notifications` satırı eklenince `pg_net` ile `send-push` çağrılır (Supabase'in "database webhook" yöntemi). Tercihi kapalı kategori push olarak gitmez ama merkezde görünür.
- Mesaj bildirimi seyreltme (karar 4): aynı sohbetten 3 dakikada en fazla bir push; merkezde sohbet başına tek satır (en son mesaj) tutulur.
- `notification_prefs`: `profile_private` tablosuna `notify_requests`, `notify_messages`, `notify_matches`, `notify_coach` (hepsi varsayılan açık). **Veri modeli değişikliği.**
- Maç hatırlatma: `pg_cron` ile 10 dakikada bir, 2 saat içinde başlayacak ve henüz hatırlatılmamış `scheduled` maçlar (`matches.reminded_at` kolonu eklenir).

### `..._moderation.sql`

- Askıya alma (karar 5): `profiles.suspended_until` (boş = aktif) + `profile_private.suspension_reason`. Askıdaki kullanıcı RLS'te hiçbir şey yazamaz (teklif, mesaj, yorum, ilan); profili ve hoca ilanı başkalarına görünmez. Yazma yetkisi `is_active_user()` yardımcı fonksiyonuyla mevcut policy'lere eklenir. **Veri modeli değişikliği.**
- Admin fonksiyonları (hepsi `is_admin()` ister, `security definer`):
  - `admin_reports(status)`: şikâyet + hedefin özeti (mesaj metni, yorum, profil adı; şikâyet eden kimliği admin'e görünür).
  - `admin_resolve_report(id, action, note)`: `dismissed` / `actioned`; `actioned` ile birlikte hedefe göre içeriği kaldırma (mesaj ya da yorum silinir, hoca ilanı listeden çıkar).
  - `admin_suspend_user(user, until, reason)` ve `admin_unsuspend_user(user)`.
  - `admin_pending_courts()`, `admin_review_court(id, approve)`.
  - `admin_disputed_matches()`, `admin_resolve_dispute(match, outcome)`: sonucu onayla ya da maçı iptal et. İptalde Elo, `elo_history` satırlarından geri alınır (karar 6).
  - Hoca doğrulama için mevcut `review_coach_verification` kullanılır; bekleyenler `admin_pending_coaches()`.
- `feedback` (`id`, `user_id`, `body` ≤ 1000, `app_version`, `platform`, `created_at`). Kullanıcı yazar, admin okur.
- `app_config` (`key`, `value` jsonb): herkes okur, kimse istemciden yazmaz. İlk anahtarlar `min_supported_version`, `store_url_ios`, `store_url_android`. (ROADMAP 7'deki `monetization_enabled` de buraya gelir.)
- Davet kodu (karar 7): `profiles.invite_code` (6 karakter, tekil, profil oluşurken üretilir) ve `profile_private.invited_by`. Onboarding'de isteğe bağlı "Davet kodun var mı?" alanı. Ödül yok, yalnızca kimin kimi getirdiği sayılır.

## Ekranlar

- **Bildirim merkezi (`app/notifications.tsx`):** gün başlıklı liste (Bugün, Dün, tarih), okunmamışlar vurgulu, dokununca ilgili ekran ve okundu. "Hepsini okundu yap". Boş durum.
- **Ayarlar > Bildirimler (`app/settings/notifications.tsx`):** dört anahtar; sistem izni kapalıysa üstte "Telefonun ayarlarından aç" satırı.
- **İzin isteme anı:** ilk açılışta değil; ilk teklif gönderilince ya da ilk mesaj yazılınca, önce kendi açıklama kartımız ("Rakibin cevap verince haber verelim mi?"), sonra sistem penceresi.
- **Admin (`app/admin/*`):** Ayarlar'ın altında "Yönetim" bölümü, yalnızca admin. Sekmeler yerine bir liste: Şikâyetler (sayı), Hoca doğrulama (sayı), Kort önerileri (sayı), İtirazlı maçlar (sayı), Kullanıcı ara, Geri bildirimler. Her biri liste → detay → işlem (onay sayfasıyla).
- **Askıda (`app/suspended.tsx`):** neden, bitiş tarihi, "Çıkış yap" ve "Bize yaz".
- **Güncelleme gerekli (`app/update-required.tsx`):** mağaza düğmesi; kapatılamaz.
- **Davet:** Profil sekmesinde kart: kod + "Paylaş" (sistem paylaşımı, mağaza linki ve kod).

## Native paketler ve build (karar 2)

- Yeni: `expo-notifications`, `expo-device`, `@react-native-community/netinfo` (çevrimdışı şeridi için). Hepsi tek seferde eklenir, **tek yeni EAS development build** alınır.
- **iOS'ta gerçek push, Apple Developer hesabı olmadan denenemez** (APNs anahtarı gerekir). O zamana kadar iOS simülatörde bildirim `xcrun simctl push` ile taklit edilir, gönderim tarafı e2e testinde Expo'ya gitmeden doğrulanır (`send-push` sahte istemciyle). Android'de FCM için Firebase projesi gerekir (6B).

## 6B (özet, ayrıntısı 6A bitince)

- SMTP (öneri: Resend, ücretsiz katman) → `otp.html` şablonu, 6 haneli kod.
- Apple Developer hesabı → Apple girişi, APNs anahtarı, TestFlight.
- Google Play Console + Firebase (FCM) → Android push, kapalı test (yeni bireysel hesaplarda 12 test kullanıcısı, 14 gün kuralı: erkenden başlamalı).
- İkon, splash, mağaza ekran görüntüleri listesi, gizlilik "nutrition label" / Veri güvenliği formu dokümanı.
- Açık maddeler: hesap silinince mesajlar (karar 8), Google düğmesi logosu, Android harita anahtarı, Sentry DSN, gerçek kort verisi, metin onayı.

## Kararlar (öneriler, Emir onaylayacak)

1. **Faz 6'yı 6A / 6B diye bölmek.** Öneri: evet; kod hesap beklemeden ilerler.
2. **Push: Expo Push Service + `expo-notifications`.** Ücretsiz, iki platformda tek API. Öneri: evet; yeni EAS build gerekir.
3. **Bildirim türleri** yukarıdaki liste. Öneri: teklif reddi bildirim göndermesin (kırıcı, merkezde de yok); süresi dolan teklif de göndermesin.
4. **Mesaj seyreltme:** sohbet başına 3 dakikada bir push. Öneri: evet.
5. **Askıya alma:** süreli (`suspended_until`; "kalıcı" = uzak bir tarih), askıdaki kişi giriş yapabilir ama yalnızca askı ekranını görür. Öneri: evet.
6. **İtirazlı maçta admin:** "sonuç geçerli" ya da "maç iptal" (Elo geri alınır). Skoru admin düzeltmez. Öneri: evet.
7. **Davet kodu:** ödülsüz, yalnızca sayım; onboarding'de isteğe bağlı alan. Öneri: evet (ödül Faz 12'de düşünülür).
8. **Hesap silinince mesajlar** (açık madde): mesaj metinleri karşı tarafta "Silinmiş kullanıcı" adıyla kalsın, silinen kişinin gönderdiği fotoğraflar silinsin. Öneri: bu; 6B'de `delete-account` güncellenir.
9. **Geri bildirim:** yalnızca Ayarlar'da; "sallayınca" yok (yanlışlıkla açılıyor). Öneri: evet.
10. **Çevrimdışı uyarısı:** üstte ince şerit; netinfo paketi. Öneri: evet.

## Test

- pgTAP: her yeni tablo ve fonksiyon için RLS (başkasının bildirimini okuyamaz, istemci bildirim yazamaz, admin olmayan admin fonksiyonu çağıramaz, askıdaki kullanıcı yazamaz, Elo geri alma doğru).
- e2e: teklif → bildirim satırları; mesaj seyreltme; şikâyet → admin kaldırır; askıya alma → yazma reddedilir; itiraz → iptal → Elo eski haline döner.
- Jest: bildirim merkezi, tercihler, admin listeleri, askı ve güncelleme ekranları.
