# Faz 5 planı: hoca profilleri ve ilanları

> Durum: **onaylandı, devam ediyor** (2026-12-03)
> Branch: `phase-5-coaches`

## Sıra

Her adım ayrı commit(ler) olur.

1. ✅ **Veritabanı.** `coach_profiles`, belge ve galeri bucket'ları, doğrulama talebi ve admin onayı, hoca sohbeti, `reviews`, profil görüntülenmesi; RLS, pgTAP, tip üretimi.
2. ✅ **Örnek veri.** Yerel `seed.sql`'e 3 ÖRNEK hoca (biri doğrulanmış, biri öne çıkan), birkaç yorum.
3. ✅ **Hoca olma akışı.** Profil > "Hoca profilini oluştur/düzenle" formu: başlık, açıklama, fiyat, ilçeler, sertifikalar, galeri.
4. ✅ **Doğrulama talebi.** Belge fotoğrafı yükleme (gizli), talep gönderme, durum gösterimi.
5. **Hocalar sekmesi.** Liste, filtreler (ilçe, fiyat, puan, doğrulanmış), öne çıkanlar üstte.
6. **Hoca detayı.** Profil, galeri, yorumlar, "Mesaj gönder", "Deneme dersi iste", ödeme notu, şikâyet.
7. **Yorum ve puan.** Yazma, düzenleme, silme; kural kontrolü sunucuda.
8. **Hoca paneli.** Son 30 günde profil görüntülenmesi ve yeni sohbet sayısı.
9. **Kapanış.** `npm run check`, `test:db`, `test:e2e`, simülatörde açık/karanlık ekran görüntüleri, buluta migration, DEVIR ve "Durum" güncellemesi.

**Yeni native paket yok** (karar 9): belgeler ve galeri mevcut `expo-image-picker` ile fotoğraf olarak yüklenir. **Yeni EAS build gerekmiyor.**

## Veritabanı

### `..._coach_profiles.sql`

- `coach_profiles` (ROADMAP 6): `user_id` (pk, → `profiles`), `headline`, `description`, `price_min`, `price_max`, `districts` (text[]), `certifications` (jsonb), `gallery` (text[]), `verification_status` (enum: `none` / `pending` / `verified` / `rejected`), `verification_note` (ret nedeni), `verification_requested_at`, `verified_at`, `is_listed`, `listed_until`, `is_featured_until`, `is_founding_coach`, `rating_avg`, `rating_count`, `created_at`, `updated_at`.
  - `verification_docs` kolonu yerine belgeler gizli bucket'ta `<kullanıcı id>/…` klasöründe durur (yol listesi tabloda tutulmaz; karar 3).
  - Kurallar: başlık 10–80, açıklama 40–1500 karakter; fiyat TL, saatlik ders, 100–20.000, `price_min ≤ price_max`; ilçeler 1–10 tane ve hocanın şehrindeki `districts` listesinden; sertifika en fazla 10 (`{ "name", "issuer", "year" }`); galeri en fazla 6 fotoğraf.
  - Satırı yalnızca `role = 'coach'` olan kullanıcı kendisi için oluşturur ve düzenler. `verification_status`, `rating_*`, `is_featured_until`, `listed_until`, `is_founding_coach` istemciden yazılamaz (kolon yetkisi).
  - Okuma: giriş yapmış herkes `is_listed` hocaları görür (engel hariç); hoca kendi satırını her zaman görür.
- `monetization_enabled` kapalıyken (ROADMAP 7) ilan ücretsiz ve süresiz: `is_listed` hoca profili tamamlayınca `true`, `listed_until` boş.
- Bucket'lar:
  - `coach-gallery`: herkese açık, JPEG, 1 MB, yol `<kullanıcı id>/<uuid>.jpg`, yalnızca sahibi yazar.
  - `coach-docs`: gizli, JPEG, 2 MB, yol `<kullanıcı id>/<uuid>.jpg`; sahibi ve admin okur, yalnızca sahibi yazar.
- `request_coach_verification()`: en az bir belge yüklüyse durumu `pending` yapar. `review_coach_verification(coach, approve, note)`: yalnızca admin; `verified` ya da `rejected` + not. Admin ekranı Faz 6'da; o zamana kadar bu fonksiyon SQL'den çağrılır (karar 3).

### `..._coach_messaging.sql`

- `conversations` tablosuna `coach_id` kolonu (karar 5): hocayla açılan sohbet bunu taşır, teklif sohbetinde boştur. **Veri modeli değişikliği.**
- `start_coach_conversation(coach, trial boolean)`: aynı öğrenci–hoca çifti için var olan sohbeti döndürür, yoksa açar; engel varsa reddeder. "Deneme dersi iste"de ilk mesaj olarak bir sistem mesajı (`trial_requested`) eklenir.
- Hoca kendi kendine mesaj başlatamaz; hoca listelenmiyorsa sohbet başlatılamaz.

### `..._reviews.sql`

- `reviews` (ROADMAP 6): `coach_id`, `author_id`, `rating` (1–5), `comment` (en fazla 500), `created_at`, `updated_at`; `(coach_id, author_id)` tekil.
- Kural (karar 6): yorum yalnızca hocayla sohbeti olan **ve hocanın o sohbette en az bir mesajı bulunan** kullanıcıya açık (hoca yanıt vermiş olmalı; sahte yorumu zorlaştırır). Hoca kendine yorum yazamaz; engel varsa yazılamaz.
- Yazan düzenler ve siler. `rating_avg`, `rating_count` tetikleyiciyle güncellenir.
- Herkes okur (engel hariç). Şikâyet türü `review` zaten var.

### `..._coach_views.sql`

- `coach_profile_views` (`coach_id`, `viewer_id`, `day`) tekil (karar 8): aynı kişi aynı gün bir kez sayılır, hoca kendini saymaz. Kimse okumaz; `record_coach_view(coach)` yazar.
- `my_coach_stats()`: hoca için son 30 günde görüntülenme ve yeni sohbet sayısı.

## Ekranlar

**Referans:** `design/references/` boşsa ROADMAP 5.4: Airbnb (ilan kartı, galeri, filtre sayfası), Playtomic'ten farklı görünmeli.

- **Hocalar sekmesi (`app/(tabs)/coaches.tsx`):** başta öne çıkanlar şeridi (yatay, büyük `CoachCard`), sonra liste. Filtre sayfası: ilçe, fiyat aralığı, en az puan, yalnızca doğrulanmış. Sıra: öne çıkan → doğrulanmış → puan (yorum sayısıyla ağırlıklı) → yeni. Boş durum: "Bu şehirde henüz hoca yok".
- **Hoca detayı (`app/coach/[id].tsx`):** kenardan kenara galeri, ad, doğrulanmış rozeti, fiyat (tabela rakamı), ilçeler, açıklama, sertifikalar, yorumlar (puan dağılımı + son yorumlar). Ana eylem "Deneme dersi iste" (`accent`), ikincil "Mesaj gönder". Altta sabit not: "Ders ücretleri hoca ile aranızda, uygulama dışında ödenir." Menüde şikâyet ve engelle.
- **Hoca profili formu (`app/coach/edit.tsx`):** adım adım değil, tek sayfa bölümlü form (react-hook-form + zod); galeri ızgarası (ekle/sil/sırala).
- **Doğrulama (`app/coach/verify.tsx`):** belge fotoğrafı ekle (en fazla 5), talep gönder; durum kartı (bekliyor / doğrulandı / reddedildi + not).
- **Yorum yaz (`app/coach/review.tsx`):** 5 yıldız + metin; kuralı karşılamıyorsa neden yazamadığını söyler.
- **Profil sekmesi:** rol hoca ise "Hoca profilin" kartı: tamamlanma, doğrulama durumu, panel sayıları, düzenle.
- **Oyuncu profili:** kişi hocaysa "Hoca profilini gör" bağlantısı.

## Dosyalar

| Alan | Dosyalar |
|---|---|
| Ekranlar | `app/(tabs)/coaches.tsx`, `app/coach/[id].tsx`, `app/coach/edit.tsx`, `app/coach/verify.tsx`, `app/coach/review.tsx`, `app/(tabs)/profile.tsx` |
| Bileşenler | `src/components/coaches/` (filtre sayfası, galeri, yorum satırı, puan dağılımı, panel kartı); `src/components/ui/` içine `StarRating`, `PhotoGrid` |
| Veri | `src/api/coaches.ts`, `src/api/reviews.ts`; `src/hooks/use-coaches.ts`, `use-reviews.ts` |
| Kurallar | `src/lib/validation/coach.ts`, `src/lib/coach-filters.ts` (filtre ve sıra) |
| Sunucu | `supabase/migrations/`, `supabase/seed.sql`, `supabase/tests/database/coaches.test.sql`, `supabase/tests/e2e/coach-flow.mjs` |

## Test

- **pgTAP:** oyuncu rolündeki kullanıcı hoca profili açamaz; korumalı alanlar istemciden yazılamaz; fiyat/ilçe/metin kuralları; listelenmeyen hoca başkasına görünmez; engel; belgeyi yalnızca sahibi ve admin okur; doğrulamayı yalnızca admin onaylar; sohbet tekrar açılınca aynısı döner; hocası yanıt vermemiş sohbetle yorum yazılamaz, yanıt verince yazılır; tek yorum; puan ortalaması tetikleyiciyle doğru; görüntülenme günde bir sayılır.
- **Jest:** form doğrulama, filtre ve sıralama, ekran durumları (boş, hata, yükleniyor), yorum kuralı mesajları.
- **e2e:** hoca profil oluşturur, belge yükleyip doğrulama ister, admin (yerel servis anahtarıyla) onaylar → rozet görünür; öğrenci filtreleyip bulur, mesaj atar, hoca yanıtlar, öğrenci yorum yapar, puan güncellenir.

## Karar bekleyenler (öneriler)

| # | Konu | Öneri |
|---|---|---|
| 1 | Kim hoca profili açar | Profilinde rolü "hoca" olan herkes. Rolü oyuncu olan önce profilden rolünü değiştirir. Hoca profili olmayan "hoca" rolündeki kullanıcı Hocalar listesinde görünmez. |
| 2 | Fiyat | TL, **saatlik ders** (60 dk) için aralık; tek fiyat isteyen min = max girer. 100–20.000 TL. Kartta "₺800–1.200 / ders". |
| 3 | Doğrulama | **İsteğe bağlı; sertifika şart değil** (Emir, 2026-12-03): sertifikası olmayan hoca da profil açar, listelenir ve ders verir. Doğrulama için antrenörlük belgesi, federasyon lisansı ya da kulüp/okul yazısı kabul edilir; **kimlik istenmez** (KVKK: özel nitelikli veri riski). Belge **fotoğraf** olarak (PDF yok, yeni paket/build gerekmesin), gizli bucket'ta. Admin ekranı Faz 6'da; o zamana kadar onay/ret SQL'den `review_coach_verification` ile. Reddedilirse kısa not gösterilir, hoca yeniden talep edebilir. |
| 4 | Listelenme | Profil tamamlanınca (başlık, açıklama, fiyat, en az 1 ilçe) hemen listelenir; doğrulama beklemez, rozet doğrulanınca gelir. Hoca listeden kendini gizleyebilir (`is_listed`). |
| 5 | Hoca sohbeti | Mevcut sohbet altyapısı, `conversations.coach_id` ile. **Veri modeli değişikliği.** Öğrenci–hoca arasında tek sohbet. |
| 6 | Yorum kuralı | ROADMAP "hocayla mesajlaşmış kullanıcı" diyor. Öneri: sohbette **hocanın da en az bir mesajı** olmalı (yalnızca öğrencinin "merhaba" demesi yetmez). Tek yorum, düzenlenebilir, silinebilir. Hocanın yoruma cevap yazması bu fazda yok. |
| 7 | "Deneme dersi iste" | Rezervasyon sistemi değil: sohbeti açar ve başına "Deneme dersi istedi" sistem mesajı koyar; ayrıntı mesajlaşmayla. |
| 8 | Profil görüntülenmesi | Kişi başına günde bir sayılır, hoca kendini saymaz, kimin baktığı gösterilmez (yalnızca sayı). Yeni tablo `coach_profile_views`. **Veri modeli değişikliği.** |
| 9 | Yeni paket | Yok. Galeri ve belge `expo-image-picker` ile; galeri fotoğrafları 1280 px'e, belgeler 2000 px'e küçültülür, konum bilgisi silinir. |
| 10 | Kimler görür | Giriş yapmış herkes; liste kullanıcının şehrine göre (ilçe filtresiyle daraltılır). Hocalar Keşfet'te oyuncu olarak da görünmeye devam eder. |
| 11 | Örnek veri | Yerelde 3 ÖRNEK hoca (Emre Doğan mevcut + 2 yeni), fotoğrafsız, birkaç yorum. Bulutta yok. |

## Bu fazda yok

- Hoca aboneliği, öne çıkarma satın alma, kurucu hoca indirimi (Faz 7; alanlar şimdiden var)
- Admin doğrulama ve şikâyet ekranı (Faz 6; o zamana kadar SQL)
- Ders rezervasyonu, takvim, ödeme (uygulama dışı)
- Yoruma hoca cevabı, push bildirimi (Faz 6)

## Riskler

- **Belge gizliliği:** kimlik/sertifika fotoğrafları kişisel veri. Bucket gizli, imzalı adres kısa ömürlü (60 sn), hesap silinince `delete-account` belgeleri ve galeriyi de siler (fonksiyon güncellenir ve yeniden deploy edilir).
- **Sahte yorum:** karar 6 tam engellemez; şikâyet ve Faz 6 admin incelemesiyle desteklenir.
- **Liste boyutu:** şehir başına hoca sayısı küçük olacağı için filtre ve sıra telefonda yapılır (Keşfet'teki gibi, sınır 300).
