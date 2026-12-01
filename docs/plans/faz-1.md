# Faz 1 planı: giriş, onboarding, profil

> Durum: **tamamlandı** (2026-12-01); açık maddeler için ROADMAP'e bak.
> Branch: `phase-1-auth-profile`

## Sıra

Her adım ayrı commit(ler) olur.

1. **Paketler ve development build.** `expo-image-picker`, `expo-image-manipulator`, `expo-web-browser`, `react-hook-form`, `@hookform/resolvers`; Apple hesabı hazırsa `expo-apple-authentication`. Native paketler tek seferde eklenir, EAS build bir kez alınır.
2. **Veritabanı.** Migration'lar, RLS testleri, tip üretimi.
3. **Giriş.** E-posta kodu, oturum yönetimi, ekran yönlendirme. Hesaplar hazırsa Google ve Apple.
4. **Onboarding.** Adım adım, animasyonlu.
5. **Sekmeler ve profil.** Boş sekmeler, profil görüntüleme ve düzenleme.
6. **Hesap silme ve yasal sayfalar.**
7. **Kapanış.** `npm run check`, RLS testleri, açık/karanlık ekran görüntüleri, "Durum" güncellemesi.

## Veritabanı

### `..._profiles.sql`

- Enum'lar: `self_level`, `user_role`.
- `profiles` tablosu, yol haritasındaki kolonların tamamıyla.
- Profil satırı **onboarding bitince** oluşur. Satır yoksa onboarding tamamlanmamıştır; ek kolon gerekmez.
- RLS: kullanıcı yalnızca **kendi** satırını okur, ekler ve günceller. `anon` erişemez. Silme sadece hesap silme üzerinden olur. Başkalarının profilini okuma Faz 3'te, sınırlı bir görünümle açılır.
- İstemcinin yazamadığı kolonlar: `elo`, `trust_score`, `is_supporter`, `invite_code`, `invited_by`, `expo_push_token`, `last_active_at`.
- Trigger'lar: `elo` seviyeye göre atanır; `admin` rolü istemciden verilemez; `updated_at`.
- Kontroller: ad ve bio uzunluğu, en az bir oyun tipi, `availability` biçimi.

### `..._avatars_storage.sql`

- `avatars` bucket'ı: herkese açık okuma, tahmin edilemeyen dosya adı, en fazla 1 MB, yalnızca JPEG.
- Kullanıcı yalnızca kendi klasörüne (`<kullanıcı id>/`) yazar ve siler.
- Fotoğraf yüklenmeden önce telefonda 512 px'e küçültülür.

### Edge Function: `delete-account`

Oturumu doğrular, avatar dosyalarını ve kullanıcıyı siler (profil satırı birlikte silinir). `service_role` yalnızca burada kullanılır. Apple girişi eklenirse Apple token iptali de burada yapılır.

## Dosyalar

| Alan | Dosyalar |
|---|---|
| Yönlendirme | `app/_layout.tsx` (oturum yok → giriş, profil yok → onboarding, ikisi de var → sekmeler) |
| Giriş | `app/(auth)/sign-in.tsx`, `app/(auth)/verify.tsx` |
| Onboarding | `app/(onboarding)/index.tsx`, `src/components/onboarding/` |
| Sekmeler | `app/(tabs)/_layout.tsx`, `index.tsx`, `coaches.tsx`, `courts.tsx`, `profile.tsx` (`app/index.tsx` kalkar) |
| Profil ve ayarlar | `app/profile/edit.tsx`, `app/settings.tsx`, `app/legal/privacy.tsx`, `app/legal/terms.tsx`, `src/components/profile/` |
| Veri | `src/api/auth.ts`, `profile.ts`, `account.ts`; `src/hooks/use-session.ts`, `use-profile.ts` |
| Kurallar | `src/lib/validation/` (zod), `src/lib/districts.ts` |
| Yeni UI bileşenleri | kod girişi, adım göstergesi, müsaitlik tablosu (`src/components/ui/`) |
| Sunucu | `supabase/migrations/`, `supabase/functions/delete-account/`, `supabase/tests/` |
| Tipler ve metin | `src/types/database.ts` (üretilir), `src/types/domain.ts` (üretilen enum'lardan), `src/i18n/tr.json` |

## Test

- Geliştirme **yerel Supabase** üzerinde yapılır (Docker Desktop açık olmalı). Giriş kodları yerel test posta kutusuna düşer.
- RLS testleri (`supabase test db`): A kullanıcısı B'nin profilini okuyamaz ve değiştiremez; korumalı kolonlar yazılamaz; başkasının avatar klasörüne yükleme yapılamaz.
- Jest: form doğrulama, yönlendirme, onboarding adımları.
- Migration'lar ve fonksiyon, yerel testler geçtikten sonra bulut projesine uygulanır.

## E-posta kısıtı (bulut)

`tennis` projesi 3 Haziran 2026'dan sonra açılan ücretsiz bir proje. Supabase'in varsayılan e-posta göndericisiyle:

- yalnızca proje ekibindeki adreslere posta gider,
- saatte 2 e-posta sınırı vardır,
- şablon değiştirilemez, yani e-postaya 6 haneli kod eklenemez.

Gerçek kullanıcılar için kendi SMTP servisi gerekir (en geç Faz 6'daki test grubundan önce).
Kaynaklar: [şablon değişikliği](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier), [SMTP rehberi](https://supabase.com/docs/guides/auth/auth-smtp).

## Karar bekleyenler (öneriler)

| # | Konu | Öneri |
|---|---|---|
| 1 | Giriş yöntemleri | Önce e-posta. Google, OAuth istemcisi açılınca. Apple, Developer hesabı alınınca. |
| 2 | E-posta yöntemi | 6 haneli kod; bulutta SMTP sonradan bağlanır. |
| 3 | Şehir ve ilçe | ~~Yalnızca İstanbul~~ Sonradan genişledi: İstanbul, Ankara, İzmir, Antalya, Bursa (130 ilçe, `districts` tablosu). |
| 4 | Müsaitlik | 7 gün × Sabah (07–12), Öğle (12–17), Akşam (17–23). |
| 5 | Zorunlu alanlar | Ad, ilçe, seviye, tekler/çiftler (en az biri), rol. Fotoğraf ve müsaitlik atlanabilir. |
| 6 | Seviye sonradan değişirse | İlk maça kadar Elo seviyeye göre güncellenir, sonrasında değişmez. |
| 7 | Sekmeler | Keşfet, Hocalar, Kortlar, Profil. Pazar sekmesi Faz 8'de eklenir. |
| 8 | Hesap silme | Onay ekranından sonra hemen ve kalıcı. |
| 9 | Ekran metinleri | Taslakları yazılır, faz sonunda toplu onaya sunulur. |

### Seviye açıklaması taslakları

- **Yeni başlayan:** Raketi yeni tanıyorum, ralli kurmaya çalışıyorum.
- **Orta:** Ralli tutuyorum, servis atıp maç yapabiliyorum.
- **İleri:** Yön ve spin kontrolüm var, düzenli maç oynuyorum.
- **Profesyonel:** Lisanslı oynadım ya da turnuva seviyesindeyim.

## Bu fazda yok

Başka oyuncuları listeleme (Faz 3), hoca ilan formu (Faz 5), bildirimler (Faz 6). Rol olarak "hoca" seçmek bu fazda yalnızca profildeki rolü belirler.

## Riskler

- Moti iOS'ta henüz denenmedi; sorun çıkarsa onboarding animasyonları doğrudan Reanimated ile yapılır.
- Apple girişi olmadan Google girişiyle App Store'a çıkılamaz (kural 4.8); Apple yayından önce eklenmeli.
