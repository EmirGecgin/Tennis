# Faz 2 planı: kort haritası

> Durum: **onaylandı, devam ediyor** (2026-12-02)
> Branch: `phase-2-courts` (plan onaylanınca açılır)

## Sıra

Her adım ayrı commit(ler) olur.

1. **Paketler ve development build.** `react-native-maps` ve `expo-location` (`npx expo install`). İkisi de native paket olduğu için tek seferde eklenir ve EAS build bir kez alınır. Jest mock'ları da bu adımda eklenir.
2. **Veritabanı.** `courts` migration'ı, admin kontrol fonksiyonu, RLS, pgTAP testleri, tip üretimi.
3. **Örnek veri.** `supabase/seed.sql` içinde "ÖRNEK" diye işaretli İstanbul kortları. Yalnızca yerelde yüklenir, buluta gitmez.
4. **Kortlar sekmesi.** Harita ve liste arasında geçiş, filtreler, konum izni.
5. **Kort detay.** Fotoğraflar, adres, "Ara", "Yol tarifi", web sitesi.
6. **"Kort öner" formu.**
7. **Kapanış.** `npm run check`, `test:db`, `test:e2e`, açık/karanlık ekran görüntüleri, buluta migration, DEVIR ve "Durum" güncellemesi.

## Veritabanı

### `..._courts.sql`

- Enum: `court_surface` (`hard`, `clay`, `grass`, `carpet`). `src/types/domain.ts` içindeki elle yazılmış `CourtSurface` tipi bu enum'dan üretilen tipe bağlanır.
- `courts` tablosu, ROADMAP'teki kolonlar ve şu değişikliklerle (karar 1 ve 2):
  - `city` + `district` → `districts (city, name)` tablosuna yabancı anahtar. Profildeki gibi; şehir ve ilçe sadece listeden seçilir.
  - `surfaces court_surface[]` (en az bir tane). Tek `surface` yerine liste, çünkü kulüplerin çoğunda hem toprak hem sert kort var.
  - `has_indoor`, `has_outdoor` (en az biri true). Tek `is_indoor` yerine iki alan, çünkü kışın balonla kapanan kortlar ve açık kortlar aynı kulüpte olabiliyor.
  - `court_count` (isteğe bağlı), `updated_at`.
- Kontroller: ad ve adres uzunluğu, koordinatın Türkiye sınırları içinde olması, web sitesinin `https://` ile başlaması, telefonun biçimi.
- `public.is_admin()` fonksiyonu (security definer): oturumdaki kullanıcının rolü `admin` mi? Bunu ayrı bir fonksiyon olarak yazmamın sebebi şu: profillerde herkes yalnızca kendi satırını okuyabiliyor, policy'ler başkasının rolüne bakamıyor.
- RLS (her policy'nin yanına yorum yazılır):
  - Doğrulanmış kortları (`is_verified = true`) giriş yapmış herkes okur. `anon` okuyamaz (karar 6).
  - Kullanıcı kendi önerdiği doğrulanmamış kortu görür, başkalarınınkini göremez.
  - Kullanıcı yalnızca `is_verified = false` ve `submitted_by = kendisi` olacak şekilde ekleyebilir (öneri).
  - Güncelleme ve silme yetkisi yalnızca admin'de.
- Sunucu kuralı: bir kullanıcının aynı anda en fazla 5 bekleyen önerisi olabilir (trigger). Önerilerde `photos` boş kalır.
- Admin onay ekranı Faz 6'da gelecek. O zamana kadar öneriler tabloda bekler. Gerçek kort verisi de migration ile girilir (karar 7).

### `..._court_photos_storage.sql`

- `court-photos` bucket'ı: herkes okuyabilir, yalnızca admin yazar. Fotoğraf en fazla 2 MB ve yalnızca JPEG olur, yol `<kort id>/<uuid>.jpg`.
- Bu fazda fotoğraf ekleme ekranı yok. Gerçek fotoğraflar veriyle birlikte yüklenir. Örnek veride fotoğraf olmaz; detay ekranı fotoğrafsız durumu `CourtLines` deseniyle gösterir.

## Ekranlar

**Referans:** `design/references/` boş, bu yüzden ROADMAP 5.4'e göre ilerliyorum. Filtre sheet'i ve detaydaki fotoğraf galerisi için Airbnb'ye, kort ve zemin gösterimi için Playtomic'e bakılacak (Playtomic'ten farklı görünmeli).

### Kortlar sekmesi (`app/(tabs)/courts.tsx`)

- Üstte büyük ve sola yaslı bir başlık var, yanında harita/liste geçişi (`SegmentedControl`). Varsayılan görünüm harita (karar 4).
- **Harita:** iOS'ta Apple Maps kullanılır. Her pin zeminin rengini taşır; birden fazla zemin varsa ilkinin rengi kullanılır. Pine dokununca altta küçük bir kort kartı açılır, karta dokununca detay açılır.
- **Liste:** Önce öne çıkan büyük bir kart, altında kompakt satırlar (ROADMAP 5.3 asimetri ilkesi). Her satırda ad, ilçe, `SurfaceTag`, açık/kapalı bilgisi ve konum izni varsa uzaklık yer alır.
- **Filtreler** (`@gorhom/bottom-sheet`): zemin (çoklu seçim), açık/kapalı, şehir ve ilçe. Seçili filtre sayısı düğmenin üstünde görünür.
- **Konum:** İzin, haritada ilk kez "Bana yakın" denince istenir; açılışta istenmez. İzin yalnızca uygulama açıkken geçerlidir. Konum sunucuya gönderilmez, uzaklık telefonda hesaplanır. İzin verilmezse harita profildeki şehrin merkezinde açılır ve liste ilçeye göre sıralanır.
- **Durumlar:** yükleniyor (skeleton), boş (filtreye uyan kort yok → "Filtreleri temizle"), hata (tekrar dene), şehirde hiç kort yok (→ "Kort öner").

### Kort detay (`app/court/[id].tsx`)

- Fotoğraf varsa ekranı kenardan kenara kaplayan kaydırmalı bir galeri, yoksa `CourtLines` deseni.
- Ad, ilçe, zeminler, açık/kapalı, kort sayısı, adres.
- Eylemler: "Yol tarifi" ana eylem (`accent`). iOS'ta Apple Maps, Android'de Google Maps açılır. "Ara" (`tel:`) ve "Web sitesi" yalnızca bilgi varsa görünür.
- Doğrulanmamış kendi önerinse üstte "İnceleniyor" rozeti görünür.

### Kort öner (`app/court/suggest.tsx`)

- Alanlar: ad (zorunlu), şehir ve ilçe (zorunlu), konum (zorunlu; haritada iğneyi sürükleyerek seçilir, izin varsa mevcut konumdan başlar), zeminler, açık/kapalı, telefon ve web sitesi (isteğe bağlı), not.
- Gönderdikten sonra "Teşekkürler, inceleyip ekleyeceğiz" ekranı çıkar. Öneri, kullanıcının listesinde "İnceleniyor" olarak görünür.
- Doğrulama: zod (`src/lib/validation/court.ts`), aynı kurallar sunucuda da var.

## Dosyalar

| Alan | Dosyalar |
|---|---|
| Ekranlar | `app/(tabs)/courts.tsx`, `app/court/[id].tsx`, `app/court/suggest.tsx` |
| Bileşenler | `src/components/courts/` (harita, pin, liste satırı, filtre sheet'i, galeri); gerekirse `src/components/ui/` içine `MapPin`, `FilterButton` |
| Veri | `src/api/courts.ts`; `src/hooks/use-courts.ts`, `use-court.ts`, `use-suggest-court.ts`, `use-location.ts` |
| Kurallar | `src/lib/validation/court.ts`, `src/lib/geo.ts` (uzaklık, şehir merkezleri), `src/lib/court-filters.ts`, `src/lib/directions.ts` (yol tarifi adresi) |
| Sunucu | `supabase/migrations/`, `supabase/seed.sql`, `supabase/tests/database/courts_rls.test.sql` |
| Yapılandırma | `app.config.ts` (konum izni metni; Android Google Maps anahtarı için yer), `jest.config.js`, `jest.setup.ts` |
| Tipler ve metin | `src/types/database.ts` (üretilir), `src/types/domain.ts`, `src/i18n/tr.json` |

## Test

- pgTAP:
  - Doğrulanmamış kortu başkası göremez.
  - Kullanıcı `is_verified = true` gönderemez, başkası adına öneri yapamaz.
  - Kullanıcı kortu güncelleyemez ve silemez.
  - Admin güncelleyebilir.
  - Beşinci bekleyen öneriden sonrası reddedilir.
  - Geçersiz koordinat ve ilçe reddedilir.
  - `anon` hiçbir şey okuyamaz.
  - Bucket'a yalnızca admin yazar.
- Jest: filtre mantığı, uzaklık hesabı, yol tarifi adresi, form doğrulama, liste/harita geçişi, boş ve hata durumları.
- `test:e2e`: e2e akışına bir adım eklenir: öneri gönder, sonra kendi listende gör.
- Simülatör: harita ve liste açık/karanlık modda; konum izni verildiğinde ve reddedildiğinde. İzin penceresine sen dokunursun, ben dokunmam.

## Karar bekleyenler (öneriler)

| # | Konu | Öneri |
|---|---|---|
| 1 | Zemin | Tek `surface` yerine `surfaces` listesi (kulüplerde karışık zemin yaygın). **Veri modeli değişikliği.** |
| 2 | Açık/kapalı | `is_indoor` yerine `has_indoor` + `has_outdoor`. Ayrıca `city` kolonu ve `districts` bağlantısı, `court_count`. **Veri modeli değişikliği.** |
| 3 | Harita sağlayıcı | iOS'ta Apple Maps (anahtar gerekmez). Android'de Google Maps anahtarı gerekir; Android testine kadar (en geç Faz 6) ertelenir. |
| 4 | Açılış görünümü | Harita. Liste bir dokunuş uzakta. |
| 5 | Konum izni | İlk kez "Bana yakın" denince istenir, yalnızca uygulama açıkken kullanılır, sunucuya gitmez. İzin metni taslağı: "Yakınındaki kortları göstermek için konumunu kullanıyoruz. Konumun kaydedilmez." |
| 6 | Kimler görür | Yalnızca giriş yapmış kullanıcılar (uygulama zaten girişsiz açılmıyor). |
| 7 | Gerçek veri girişi | Sen bir tablo (CSV/Sheets) doldurursun, ben bunu migration'a çeviririm. Admin ekranı Faz 6'da gelir. |
| 8 | Örnek veri | Yalnızca yerelde, 6–8 kort. Adlar "ÖRNEK Kort 1" gibi olur, konumlar ilçe merkezine yakın. Telefon, web sitesi ve fotoğraf yok. Bulutta kort listesi boş kalır, gerçek veri gelene kadar "Kort öner" boş durumu görünür. |
| 9 | Öneri sınırı | Kullanıcı başına aynı anda en fazla 5 bekleyen öneri. Öneriye fotoğraf eklenmez. |

## Bu fazda yok

- Admin onay ekranı (Faz 6)
- Kort yorumları ve puanları
- Kort rezervasyonu ve fiyatı
- Maç teklifinde kort seçme (Faz 3)
- Sponsorlu ya da öne çıkan kulüp (Faz 12)
- Pin kümeleme: kort sayısı az, gerekirse sonra eklenir

## Riskler

- `react-native-maps` ile Expo SDK 58 / React Native 0.88 (yeni mimari) uyumu kurulumda kontrol edilecek. Sorun çıkarsa Expo'nun kendi paketi `expo-maps` (iOS'ta Apple Maps, Android'de Google Maps) yedek seçenek; geçmeden önce sorarım.
- Yeni EAS build gerekiyor; build kuyruğu yüzünden yaklaşık 15–30 dakika beklenebilir.
- Android'de harita anahtar olmadan boş görünür; Android testinden önce Google Cloud'da Maps SDK anahtarı açılmalı.
