# 🎾 Tenis Uygulaması — Geliştirme Yol Haritası

> **Not:** Bu dosya projenin tek doğru kaynağıdır. Her oturumun başında önce [DEVIR.md](DEVIR.md)'yi (şu anki durum, tuzaklar, komutlar), sonra bu dosyayı oku, "Durum" bölümünden hangi fazda olduğumuzu bul ve sadece o fazın işlerini yap. Kurallar için "Çalışma Kuralları" bölümüne bak.

**Uygulama adı:** Tenisle *(2026-12-05'te Emir karar verdi; önceki adlar "Kort" ve "Kortta". İsim kod içinde tek bir sabitte: `APP_NAME`, kaynağı `src/config/app-identity.json`. Mağaza adının uygunluğu App Store Connect ve Google Play'de ad ayrılırken kontrol edilecek)*

---

## 1. Ürün Özeti

**Konumlandırma:** "Hocanı ve rakibini bulduğun yer." Bu bir sosyal ağ değil; **eşleşme + ilan platformu**.

**Hedef kitle:** Türkiye'de tenis oynayan amatörler, yeni başlayanlar ve tenis hocaları. Uygulama İstanbul, Ankara, İzmir, Antalya ve Bursa'yı destekler; tanıtım İstanbul'dan başlar.

**Temel değer önerileri:**
1. Seviyene uygun rakip/partner bul (tekli + çiftler)
2. Güvenilir tenis hocası bul (doğrulanmış profiller, yorumlar)
3. Kortları haritada gör
4. İkinci el tenis malzemesi al/sat
5. Hocalardan güvenilir tenis ipuçları

**Bilinçli olarak YAPMIYORUZ:**
- ❌ Instagram tarzı fotoğraf akışı / hikâye (yerine: Instagram'a paylaşılabilir skor kartı)
- ❌ Komisyon almak veya kullanıcılar arası ödemeye aracılık etmek (para uygulamadan geçmez)
- ❌ Herkesin yazabildiği blog (sadece admin + doğrulanmış hocalar)
- ❌ MVP'de canlı skor (ücretli API gerektirir)

---

## 2. Gelir Modeli

| Gelir | Faz | Not |
|---|---|---|
| Hoca aylık ilan aboneliği | 7 | Ana gelir kaynağı |
| Hoca öne çıkarma / doğrulanmış rozet | 7 | Ek ücretli seçenekler |
| İkinci el: fazladan ilan + öne çıkarma | 8 | Ayda 2 ilan ücretsiz |
| "Bize top ısmarla" destek paketleri | 9 | Destekçi rozeti |
| Kulüp sponsorlukları | 12 | Uygulama dışında anlaşma |

**Kurallar:**
- Tüm dijital satışlar **uygulama içi satın alma (IAP)** ile yapılır (Apple/Google kuralı). **RevenueCat** kullanılır.
- İlk 3–6 ay her şey ücretsiz olacak → ücretli özellikler bir **feature flag** (`app_config.monetization_enabled`) ile açılıp kapatılabilmeli.
- Hoca ↔ öğrenci ve alıcı ↔ satıcı ödemeleri **uygulama dışında** yapılır. Uygulama bunu açıkça belirtir.
- "Bağış" kelimesi kullanılmaz; "Destek ol" / "Top ısmarla" denir.

---

## 3. Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| Mobil | **Expo (en güncel SDK) + React Native + TypeScript (strict)** |
| Navigasyon | **Expo Router** (dosya tabanlı) |
| Stil | **NativeWind** (Tailwind) + tasarım token'ları |
| Bileşen temeli | **React Native Reusables** (shadcn/ui'ın RN karşılığı; bileşen kodu projeye kopyalanır, tamamen bizim stilimize göre değiştirilir) |
| İkonlar | **lucide-react-native** (tek ikon seti, karışık set kullanma) |
| Giriş animasyonları | **react-native-reanimated** (layout animasyonları) |
| Animasyon | **react-native-reanimated**, **react-native-gesture-handler**, Lottie |
| UI parçaları | **@gorhom/bottom-sheet**, **expo-image**, **expo-blur**, **expo-haptics** |
| Veri | **TanStack Query** (önbellek, optimistic update) |
| Form | **react-hook-form + zod** |
| Global state | **Zustand** (sadece gerektiğinde, az) |
| Backend | **Supabase**: Auth, PostgreSQL, Storage, Realtime, Edge Functions, pg_cron |
| Harita | **react-native-maps** |
| Bildirim | **expo-notifications** + Edge Function ile gönderim |
| Satın alma | **RevenueCat** (`react-native-purchases`) — Faz 7 |
| Build / yayın | **EAS Build, EAS Submit, EAS Update** |
| Hata takibi | **Sentry** (`@sentry/react-native`) |
| Test | **Jest + React Native Testing Library**; kritik SQL fonksiyonları için pgTAP veya SQL testleri |
| i18n | **i18next** — varsayılan dil Türkçe, tüm metinler çeviri dosyasında (ileride İngilizce) |

**Önemli:** Proje **development build** ile çalışır (Expo Go değil), çünkü RevenueCat, harita ve bazı native modüller Expo Go'da çalışmaz.

---

## 4. Mimari İlkeler

1. **İş mantığı sunucuda.** Elo hesabı, güven puanı, ilan süresi, ücretsiz ilan kotası, öne çıkarma süresi, yetki kontrolleri → Postgres fonksiyonları, RLS ve Edge Function'larda. Uygulama sadece gösterir ve istek atar. (İleride native'e geçilirse backend aynen kalsın diye.)
2. **RLS her tabloda açık.** Hiçbir tablo RLS'siz kalmaz. Her policy'nin yanına ne yaptığını anlatan yorum yazılır.
3. **Temiz API katmanı.** Supabase çağrıları ekranlara dağılmaz; `src/api/<alan>.ts` dosyalarında toplanır ve TanStack Query hook'larıyla (`src/hooks/`) kullanılır.
4. **Tipler veritabanından üretilir.** `supabase gen types typescript` → `src/types/database.ts`. Elle tip yazılmaz.
5. **Migration'lar repoda.** Şema değişikliği sadece `supabase/migrations/` içindeki SQL dosyalarıyla yapılır. Dashboard'dan elle değişiklik yapılmaz.
6. **Gizli anahtarlar repoya girmez.** `.env` + `.env.example`; `service_role` anahtarı asla istemcide kullanılmaz.
7. **Moderasyon baştan düşünülür.** Kullanıcı içeriği olan her şeyin (profil, ilan, mesaj, yorum) şikâyet edilebilir olması gerekir (App Store kuralı 1.2).

### Klasör yapısı (öneri)
```
app/                    # Expo Router ekranları
  (auth)/               # giriş, kayıt, onboarding
  (tabs)/               # ana sekmeler
    index.tsx           # Keşfet (rakip/partner)
    coaches.tsx         # Hocalar
    courts.tsx          # Kortlar (harita)
    market.tsx          # İkinci el (Faz 8)
    profile.tsx         # Profil
  match/[id].tsx
  coach/[id].tsx
  chat/[id].tsx
  ...
src/
  api/                  # Supabase çağrıları (alan bazında)
  hooks/                # TanStack Query hook'ları
  components/ui/        # tasarım sistemi bileşenleri (Button, Card, Badge, Avatar, Sheet...)
  components/<alan>/    # alana özel bileşenler
  theme/                # renk, yazı tipi, boşluk token'ları
  lib/                  # supabase client, sentry, i18n, utils
  i18n/tr.json
  types/database.ts     # üretilmiş tipler
supabase/
  migrations/
  functions/            # Edge Functions
  seed.sql
```

---

## 5. Tasarım Sistemi

**Hedef his:** Modern, sade, sportif ve **kendine özgü**. Uygulama "yapay zekâya yaptırılmış hazır şablon" gibi değil, tasarımcının elinden çıkmış bir spor markası gibi durmalı. Karanlık mod destekli.

### 5.1 Kimlik: tenisin görsel dili
Tasarım kararları genel "modern uygulama" kalıplarından değil, **tenisin kendisinden** gelir:
- **Kort çizgileri:** İnce beyaz/açık çizgiler bölücü, kart kenarı ve arka plan deseni olarak kullanılır (ör. profil başlığında soluk bir kort çizimi, boş durumlarda kort çizgileri). Bu uygulamanın imzasıdır.
- **Skor tabelası tipografisi:** Skorlar, Elo, istatistikler, fiyatlar ve sayaçlar dar ve kalın bir display fontla, tabular rakamlarla yazılır; stadyum skorbordu gibi görünür.
- **Tenis topu sarısı az ve etkili:** `accent` sadece en önemli eylemde ve vurgularda kullanılır (ekran başına 1–2 yer). Her yere serpiştirilmez.
- **Zemin dokuları:** Kort türleri renkle kodlanır: sert kort mavi-yeşil, toprak `clay`, çim yeşil, halı gri. Kort kartlarında ve filtrelerde bu renkler kullanılır.
- **Gerçek fotoğraf:** Kort ve hoca fotoğrafları büyük ve kenardan kenara kullanılır. Stok illüstrasyon ve emoji yerine fotoğraf ve özel çizimler tercih edilir.
- **Tenis dili:** Metinler samimi ve tenisçi ağzıyla yazılır: "Kortta görüşürüz", "Set senin!", "Rakip arıyorsun, top sende", "Bu akşam kim oynuyor?". Kurumsal ya da robotik dil yok.

### 5.2 "Yapay zekâ yapmış gibi durmasın" kuralları — YASAKLAR
Aşağıdakiler hazır şablon hissi verir, **kullanılmaz**:
- ❌ Mor/mavi/pembe gradyanlar, neon parıltılar, her yerde buzlu cam (glassmorphism)
- ❌ Her şeyin ortalandığı ekranlar; aynı boyutta kartların sıkıcı ızgarası
- ❌ Başlıklarda ve butonlarda emoji (👋 🚀 ✨ gibi); "Tekrar hoş geldin 👋" türü klişeler
- ❌ Her karta ağır gölge; her şeyin aynı köşe yuvarlaklığında olması
- ❌ Sistem varsayılanı ya da her uygulamada görülen tek font (Inter/Roboto) ile yetinmek
- ❌ Lorem ipsum, "John Doe", anlamsız örnek veriler; ekranlar Türkçe ve gerçekçi verilerle tasarlanır
- ❌ Gereksiz açıklama paragrafları; her başlığın altına alt başlık koymak
- ❌ Karışık ikon setleri, farklı kalınlıkta ikonlar

### 5.3 Bunun yerine — İLKELER
- ✅ **Güçlü tipografi hiyerarşisi:** Büyük, sıkı satır aralıklı, sola yaslı başlıklar. Ekranı tipografi taşır, süs değil.
- ✅ **Asimetri ve ritim:** Listelerde öne çıkan bir büyük kart + altında kompakt satırlar; yatay kaydırılan "şeritler" (ör. "Bu akşam boş olanlar"). Her bölüm aynı görünmez.
- ✅ **Az renk, net vurgu:** Ekranın çoğu nötr; renk sadece anlam taşıdığında (seviye, kort türü, güven puanı, ana eylem).
- ✅ **İnce detaylar:** 1px ince çizgiler, ince gölge yerine katman farkı (surface/background), tutarlı boşluk ritmi.
- ✅ **Anlamlı hareket:** Animasyonlar bilgi verir: teklif kabul edilince kartın yerine oturması, skor girerken rakamların tabela gibi dönmesi, aşağı çekip yenilerken zıplayan top. Gösteriş için animasyon yok.
- ✅ **Dokunsal his:** Önemli eylemlerde haptic; buton basışında hafif ölçek.

### 5.4 Referans uygulamalar (örnek alınır)
Kopyalanmaz, **neyi iyi yaptıklarına** bakılır:
| Uygulama | Örnek alınacak şey |
|---|---|
| **Strava** | Aktivite/maç kartları, istatistik sunumu, paylaşılabilir özet kartı |
| **Playtomic** | Raket sporu eşleşme akışı, kort ve seviye gösterimi (en yakın rakip; ondan **farklı** görünmeliyiz) |
| **Nike Run Club / Nike Training** | Cesur tipografi, büyük fotoğraf, sportif enerji |
| **Airbnb** | İlan kartları, fotoğraf galerisi, filtre bottom sheet'leri (hoca ve ikinci el ilanları için) |
| **Revolut** | Sayıların ve grafiklerin sade sunumu (Elo grafiği, hoca paneli) |
| **Apple Fitness / Sports** | Skor ve canlı bilgi kartları, karanlık mod |

**Referans klasörü:** `design/references/` — Emir buraya Mobbin, Dribbble veya gerçek uygulamalardan ekran görüntüleri koyar. Geliştirici her ekrana başlamadan önce bu klasöre bakar ve ilgili referansları kullanır. Klasör boşsa yukarıdaki tabloya göre ilerler.

### 5.5 Ekran geliştirme süreci (her ekran için)
1. **Önce plan:** Ekranın amacı, ana eylemi, bilgi hiyerarşisi ve hangi referanstan neyin alınacağı 3–5 maddede yazılır.
2. **Gerçekçi veriyle kur:** Türkçe isimler, gerçek İstanbul semtleri, gerçekçi fiyat ve skorlar.
3. **Ekran görüntüsüyle kendini kontrol et:** iOS simülatöründe ekran görüntüsü al (`xcrun simctl io booted screenshot`), açık ve karanlık modda incele.
4. **Kontrol listesi:** Bölüm 5.2'deki yasaklardan biri var mı? Ana eylem 1 saniyede anlaşılıyor mu? Ekran Strava/Playtomic'in kopyası gibi mi, yoksa bizim kimliğimizi mi taşıyor? Boş, yükleniyor ve hata durumları tasarlandı mı?
5. Sorun varsa düzelt, sonra Emir'e ekran görüntüsüyle göster.

### 5.6 Renkler

**Token olarak tanımla, kodda hex yazma:**
| Token | Açık mod | Kullanım |
|---|---|---|
| `primary` | `#0F3D2E` (kort yeşili) | Ana butonlar, başlıklar |
| `accent` | `#D7F33A` (tenis topu sarısı) | Vurgu, rozetler, öne çıkan ilanlar |
| `clay` | `#D9653B` (toprak kort) | İkincil vurgu, uyarılar |
| `background` | `#F7F8F5` | Arka plan |
| `surface` | `#FFFFFF` | Kartlar |
| `text` / `textMuted` | `#111814` / `#5F6963` | Metin |
| `success` / `danger` | `#1F9D55` / `#C53030` | Durumlar (Faz 6: `textMuted` ve `danger` açık modda 4.5:1 için koyulaştırıldı) |

Karanlık mod karşılıklarını geliştirici türetir (arka plan ~`#0B120F`, kart ~`#141D19`).

Kort türü renkleri: `courtHard` `#2E6F8E`, `courtClay` = `clay`, `courtGrass` `#3F7D3A`, `courtCarpet` `#6B6F73`.

### 5.7 Tipografi ve diğer token'lar
**Tipografi (iki font):**
- **Display / sayılar:** `Barlow Condensed` (600–800): büyük başlıklar, skorlar, Elo, fiyatlar, sayaçlar. Rakamlarda `fontVariant: ['tabular-nums']`.
- **Gövde:** `Plus Jakarta Sans` (400–600): metinler, butonlar, formlar.
- Kaynak `@expo-google-fonts`; uygulama `assets/fonts` içindeki ligatürü kapalı kopyaları yükler (`npm run fonts`), çünkü "fi" birleşimi Türkçede "fı" gibi okunur. Büyük başlıklarda sıkı satır aralığı ve hafif negatif harf aralığı.

**Köşe yuvarlaklığı:** büyük kartlar 24, küçük kartlar 16, butonlar 14, çipler tam yuvarlak. Hepsi aynı değil; hiyerarşiye göre.
**Boşluk ölçeği:** 4'ün katları (4, 8, 12, 16, 24, 32).
**Etkileşim:** Buton basışında hafif ölçek animasyonu + haptic; listelerde skeleton yükleme; boş durumlar için illüstrasyonlu "empty state"; başarı anlarında küçük Lottie kutlaması (maç kazanma, ilan yayınlama).
**Erişilebilirlik:** Dokunma alanları en az 44pt, yeterli kontrast, `accessibilityLabel`'lar.

**Faz 0'da** React Native Reusables CLI ile temel bileşenler eklenir ve **hemen bizim kimliğimize göre yeniden stillenir** (varsayılan shadcn görünümünde bırakılmaz). Tüm ekranlar sadece `src/components/ui/` bileşenlerini kullanır: `Button`, `Text`, `Card`, `Avatar`, `Badge`, `Chip`, `Input`, `Sheet`, `EmptyState`, `Skeleton`, `ListItem`, `SegmentedControl`.

Bunlara ek olarak **uygulamaya özel imza bileşenleri** yazılır: `ScoreDisplay` (tabela tarzı skor), `LevelBadge` (seviye + Elo), `TrustBadge` (güven puanı), `CourtLines` (SVG kort çizgisi deseni), `SurfaceTag` (kort türü etiketi), `PlayerCard`, `CoachCard`.

---

## 6. Veri Modeli (taslak)

> Kolon adları İngilizce, `snake_case`. Tüm tablolarda `id uuid pk default gen_random_uuid()`, `created_at`, gerekiyorsa `updated_at`. Geliştirici gerektikçe detaylandırabilir ama yapıyı değiştirmeden önce sorar.

**districts** — `city`, `name` *(Faz 1; desteklenen şehir ve ilçeler, yalnızca migration ile değişir; `profiles.(city, district)` buraya bağlıdır)*

**profiles** — `id (= auth.users.id)`, `full_name`, `avatar_url`, `bio`, `city`, `district`, `self_level` (enum: beginner / intermediate / advanced / pro), `elo` (int, default seviyeye göre), `trust_score` (int, default 100), `plays_singles` (bool), `plays_doubles` (bool), `availability` (jsonb: gün/saat aralıkları), `role` (enum: player / coach / admin), `is_supporter` (bool), `last_active_at` *(Faz 3'ten itibaren giriş yapan herkes okur, engel hariç)*

**profile_private** — `user_id`, `invite_code`, `invited_by`, `expo_push_token` *(Faz 3: `profiles`'tan taşındı; yalnızca sahibi okur, sunucu yazar)*

**coach_profiles** — `user_id`, `headline`, `description`, `price_min`, `price_max`, `districts` (text[]), `certifications` (jsonb), `gallery` (text[]), `verification_status` (enum: none / pending / verified / rejected), `verification_docs` (private storage path), `is_listed` (bool), `listed_until` (timestamptz), `is_featured_until`, `is_founding_coach` (bool), `rating_avg`, `rating_count`, `profile_views`

**courts** — `name`, `address`, `city`, `district` (→ `districts`), `lat`, `lng`, `surfaces` (enum dizisi: hard / clay / grass / carpet), `has_indoor`, `has_outdoor`, `court_count`, `phone`, `website`, `photos`, `is_verified`, `submitted_by` *(Faz 2'de tek `surface` ve `is_indoor` yerine; bkz. Karar Günlüğü)*

**match_requests** — `from_user`, `to_user` (null olabilir → açık ilan), `type` (enum: singles / doubles_fourth / practice), `proposed_times` (`timestamptz[]`, 1–3 saat), `court_id` (opsiyonel), `message`, `status` (enum: pending / accepted / declined / cancelled / expired), `level_min`, `level_max`, `city`, `district`, `accepted_time`, `accepted_by`, `responded_at`

**matches** — `request_id`, `player_a`, `player_b` (+ çiftler için `player_c`, `player_d`), `court_id`, `scheduled_at`, `status` (enum: scheduled / awaiting_result / completed / disputed / no_show / cancelled), `score` (jsonb: `[{ "a": 6, "b": 4 }, ...]`), `winner`, `submitted_by`, `confirmed_by`, `no_show_user`

**elo_history** — `user_id`, `match_id`, `elo_before`, `elo_after`

**reviews** — `coach_id`, `author_id`, `rating` (1–5), `comment` *(bir kullanıcı bir hocaya tek yorum yapabilir)*

**conversations** (`match_request_id` opsiyonel) / **conversation_members** (`conversation_id`, `user_id`, `last_read_at`, `hidden_at`) / **messages** — `conversation_id`, `sender_id`, `body`, `image_path` *(okundu bilgisi mesaj başına değil, üye başına `last_read_at`)*

**listings** (ikinci el, Faz 8) — `seller_id`, `category` (enum: racket / shoes / apparel / balls / bag / machine / accessory / other), `title`, `description`, `price`, `condition` (enum: new / like_new / good / fair), `photos`, `attributes` (jsonb: raket için marka, sap ölçüsü, ağırlık, tel durumu), `district`, `status` (enum: active / sold / expired / removed), `expires_at`, `is_featured_until`

**articles** (Faz 10) — `author_id`, `title`, `slug`, `cover_url`, `body` (markdown), `video_url`, `category`, `level`, `status` (enum: draft / pending_review / published / rejected), `published_at`, `view_count`
**article_questions** — `article_id`, `author_id`, `body`, `answer`, `answered_by`, `answered_at`
**article_saves** / **article_likes**

**tournaments**, **tournament_participants**, **tournament_matches** (Faz 11)

**reports** — `reporter_id`, `target_type` (enum: user / coach / listing / message / review / article / question), `target_id`, `reason`, `details`, `status` (enum: open / reviewed / actioned / dismissed)
**blocks** — `blocker_id`, `blocked_id`
**feedback** — `user_id`, `body`, `app_version`, `platform`
**notifications** — `user_id`, `type`, `payload` (jsonb), `read_at`
**purchases** — `user_id`, `product_id`, `revenuecat_event_id`, `type`, `target_id`, `amount`, `currency`, `created_at` *(sadece RevenueCat webhook yazar)*
**app_config** — tek satır: `monetization_enabled`, `free_listings_per_month` (2), `min_supported_version`, vb.

**Engelleme kuralı:** Engellenen kullanıcılar birbirini keşfette, ilanlarda ve mesajlarda görmez (RLS veya view seviyesinde uygulanır).

---

## 7. Kritik İş Kuralları (sunucuda uygulanır)

**Elo**
- Başlangıç: beginner 1000, intermediate 1200, advanced 1400, pro 1600.
- K faktörü: ilk 10 maçta 40, sonra 24.
- Sadece **iki tarafın da onayladığı** sonuçlar Elo'yu etkiler. Hesap `confirm_match_result()` Postgres fonksiyonunda yapılır ve `elo_history`'ye yazılır.
- Çiftler maçında takım ortalaması kullanılır.

**Maç sonucu akışı**
1. Maç saati geçince maç `awaiting_result` olur.
2. Bir oyuncu skoru girer → karşı tarafa bildirim gider.
3. Karşı taraf onaylarsa `completed`; itiraz ederse `disputed` (admin inceler).
4. 72 saat içinde yanıt gelmezse sonuç otomatik onaylanır (pg_cron).

**Güven puanı**
- Başlangıç 100, üst sınır 100.
- Tamamlanan her maç +2.
- Gelmeme (`no_show`), rakip tarafından bildirilir ve itiraz edilmezse: −15.
- Maça 12 saatten az kala iptal: −5.
- Profilde rozet olarak görünür (90+ "Güvenilir", 60 altı uyarı).

**Kotalar ve süreler**
- İkinci el: ayda `free_listings_per_month` ücretsiz ilan; ilanlar 30 gün sonra `expired` (pg_cron).
- Hoca ilanı: `monetization_enabled = false` iken ücretsiz ve süresiz; açıldığında `listed_until` aboneliğe bağlanır.
- Öne çıkarma süreleri satın alma tipine göre (ör. 7 gün).

---

## 8. Fazlar

> Her fazın sonunda: kabul kriterleri sağlanmış, `tsc --noEmit` + lint + testler geçiyor, migration'lar uygulanmış, "Durum" bölümü güncellenmiş olmalı.

### Faz 0 — Proje kurulumu ve temel
- [x] Expo projesi (TypeScript strict, Expo Router), ESLint + Prettier
- [x] NativeWind, Reanimated, Gesture Handler, bottom-sheet, expo-image, haptics, fontlar
- [x] Tasarım token'ları (`src/theme`) + iki font + karanlık mod
- [x] React Native Reusables kurulumu, temel bileşenler + imza bileşenleri, hepsi Bölüm 5'e göre yeniden stillenmiş
- [x] `design/references/` klasörü (README ile: buraya referans ekran görüntüleri konur)
- [x] Bileşenleri gösteren geçici bir "UI kataloğu" ekranı (sadece dev modda); açık/karanlık ekran görüntüleri alınıp Bölüm 5.5 kontrol listesiyle incelenir *(iOS simülatöründe karanlık mod ve etkileşimler kontrol edildi; Android kontrolü ertelendi)*
- [x] Supabase projesi bağlantısı, Supabase CLI, `supabase/migrations` yapısı, tip üretme script'i *(`npm run db:types` bulut projesiyle `supabase login` sonrası denenecek)*
- [x] TanStack Query, i18next (tr), Sentry, `.env.example`
- [x] EAS yapılandırması: `development`, `preview`, `production` profilleri; iOS + Android development build *(iOS simülatörde çalışıyor; Android APK üretildi, cihazda denenmesi ertelendi)*
- [x] README: projeyi çalıştırma adımları

**Kabul:** Development build iki platformda açılıyor, UI kataloğu açık/karanlık modda düzgün görünüyor, Supabase'e bağlanıyor.

> **Faz 0 kapanış notu (2026-11-30):** iOS'ta kriterler sağlandı. Android'de "açılıyor" kriteri doğrulanmadı; Emir'in onayıyla ertelendi.

### Faz 1 — Giriş, onboarding, profil
- [x] E-posta (magic link/OTP) + Google ile giriş *(e-posta kodu yerelde çalışıyor, bulutta özel SMTP bekliyor; Google bulutta ve yerelde çalışıyor)*
- [ ] **Apple ile giriş** *(Apple Developer hesabı alınınca; App Store'a Google girişiyle çıkmak için şart, kural 4.8)*
- [x] Onboarding (adım adım, animasyonlu): ad, fotoğraf, semt, seviye (açıklamalı seçim), tekli/çiftler, müsait günler/saatler, rol (oyuncu / hoca)
- [x] `profiles` tablosu + RLS + avatar yükleme (Storage, boyut küçültme)
- [x] Profil görüntüleme ve düzenleme
- [x] Hesap silme (App Store zorunluluğu) + gizlilik politikası / kullanım şartları sayfaları (metin placeholder)
- [x] Alt sekme yapısı (henüz boş sekmeler "yakında" empty state'i ile)

Ayrıntılı plan: [docs/plans/faz-1.md](plans/faz-1.md)

**Kabul:** Yeni kullanıcı kayıt olup onboarding'i tamamlıyor, profili kalıcı kaydediliyor; başka kullanıcının profilini düzenleyemiyor (RLS testi).

> **Faz 1 kapanış notu (2026-12-01):** Kabul kriteri iOS simülatöründe sağlandı (yerel Supabase ve bulut; RLS ve hesap akışı testleri geçiyor). Migration'lar ve `delete-account` fonksiyonu buluta uygulandı. Açık maddeler, Emir'in onayıyla Faz 1'den ayrılıp ilgili faza taşındı:
> - **Apple ile giriş:** Apple Developer hesabı (en geç Faz 6, TestFlight öncesi).
> - **Bulutta e-posta kodu:** özel SMTP servisi, şablon ve kod uzunluğu 6 (en geç Faz 6, test grubu öncesi).
> - **Ekran metinlerinin onayı** (`src/i18n/tr.json`), gizlilik politikası ve kullanım şartları metinleri, Google düğmesindeki logo.
> - **Android ve gerçek iPhone'da deneme.**

### Faz 2 — Kort haritası
- [x] `courts` tablosu + RLS (herkes okur, sadece admin yazar; kullanıcı öneri gönderir → `is_verified=false`)
- [x] Harita + liste görünümü arası geçiş, filtreler (açık/kapalı, zemin, semt)
- [x] Kort detay: fotoğraflar, iletişim, "Ara", "Yol tarifi" (Apple/Google Maps'e yönlendirme)
- [x] Konum izni (izin verilmezse semt bazlı çalışır)
- [x] `seed.sql` içinde İstanbul'dan örnek kortlar *(8 "ÖRNEK" kort, yalnızca yerelde; gerçek veri Emir'den gelecek)*
- [x] "Kort öner" formu

Ayrıntılı plan: [docs/plans/faz-2.md](plans/faz-2.md)

**Kabul:** Kortlar haritada ve listede görünüyor, filtreler çalışıyor, öneri formu kayıt oluşturuyor.

> **Faz 2 kapanış notu (2026-12-02):** Kabul kriteri iOS simülatöründe yerel Supabase ile sağlandı (harita, liste, filtreler, detay, yol tarifi, öneri gönderme; açık ve karanlık mod). Migration'lar buluta uygulandı; bulutta kort yok, gerçek veri gelene kadar boş şehir ekranı ("Kort öner") görünür. Açık maddeler:
> - **Gerçek kort verisi** (Emir): tablo halinde gelince migration'a çevrilecek; fotoğraflar `court-photos`'a yüklenecek.
> - **Öneri onayı ve fotoğraf yükleme ekranı** Faz 6'daki admin bölümünde; o zamana kadar öneriler SQL ile incelenir.
> - **Android Google Maps anahtarı** (`GOOGLE_MAPS_ANDROID_API_KEY`, EAS ortam değişkeni): Android testinden önce.
> - **Ekran metinleri** (`courts`, `courtDetail`, `courtSuggest`) Faz 1 metinleriyle birlikte onaya sunulacak.

### Faz 3 — Rakip/partner bulma ve mesajlaşma
- [x] Keşfet ekranı: oyuncu kartları (seviye, Elo, güven rozeti, semt, ortak müsaitlik)
- [x] Filtreler (bottom sheet): seviye aralığı, semt, gün/saat, tekli/çiftler
- [x] Maç teklifi gönderme (önerilen saatler, opsiyonel kort, mesaj); kabul/ret/iptal
- [x] Açık ilan: "Bu akşam çiftlere 4. kişi aranıyor" (herkese açık teklif)
- [x] Teklif kabul edilince sohbet açılır (Supabase Realtime), okundu bilgisi, fotoğraf gönderme
- [x] Engelleme ve şikâyet (profil + mesaj üzerinden)
- [x] Gelen/giden teklifler ekranı

Ayrıntılı plan: [docs/plans/faz-3.md](plans/faz-3.md)

**Kabul:** İki test kullanıcısı birbirini bulup teklif gönderiyor, kabul ediyor, gerçek zamanlı mesajlaşıyor; engellenen kullanıcı keşifte görünmüyor.

> **Faz 3 kapanış notu (2026-12-02):** Kabul kriteri yerel Supabase'de sağlandı: iOS simülatöründe (karşı taraf `scripts/dev-player.mjs` ile) ve iki kullanıcılı uçtan uca testte (`supabase/tests/e2e/matchmaking-flow.mjs`: bul, teklif, kabul, Realtime mesaj ve okundu, yalnızca üyelere açık fotoğraf, engel, şikâyet). Migration'lar sıfırdan (`db reset`) doğrulandı ve buluta uygulandı. Açık maddeler:
> - **Push bildirimleri** (yeni teklif, kabul, mesaj) ve **admin şikâyet ekranı** Faz 6'da; o zamana kadar şikâyetler SQL ile incelenir.
> - **Hesap silinince mesajlar:** Silinen kullanıcının mesajları karşı tarafta göndereni boş olarak kalıyor, sohbet ve fotoğraflar duruyor. KVKK açısından ne yapılacağı (silinsin mi, "silinmiş kullanıcı" mı) Emir'le konuşulacak.
> - **Fotoğraf izni metni** sohbeti de kapsayacak şekilde güncellendi; yeni build'de görünür.
> - **Ekran metinleri** (`discover`, `request`, `matches`, `chat`, `safety`, `report`) diğerleriyle birlikte onaya sunulacak.
> - **Sekme sayısı** 5 oldu; Faz 8'de Pazar gelince yeniden konuşulacak.

### Faz 4 — Maç sonucu, Elo, güven puanı, skor kartı
- [x] Maç akışı (Bölüm 7): skor girme (set set, tiebreak destekli), onay/itiraz, otomatik onay
- [x] `confirm_match_result()` fonksiyonu + Elo + `elo_history` + güven puanı güncellemesi (SQL testleriyle)
- [x] Gelmeme bildirimi ve geç iptal cezası
- [x] Profilde: maç geçmişi, galibiyet/mağlubiyet, Elo grafiği
- [x] **Paylaşılabilir skor kartı:** maç sonrası şık bir görsel (oyuncular, skor, kort, tarih, logo) üret → `react-native-view-shot` + paylaşım sayfası; Instagram Stories'e doğrudan paylaşım (destekleniyorsa), değilse sistem paylaşımı *(sistem paylaşımı; doğrudan Stories sonraya, karar 8)*
- [x] Kazanınca küçük kutlama animasyonu

**Kabul:** Onaylanan maç sonrası iki oyuncunun Elo'su doğru değişiyor (test), itirazlı maç Elo'yu etkilemiyor, skor kartı görsel olarak üretilip paylaşılabiliyor.

Ayrıntılı plan: [docs/plans/faz-4.md](plans/faz-4.md)

> **Faz 4 kapanış notu (2026-12-02):** Kabul kriteri yerel Supabase'de sağlandı: pgTAP (Elo örnekleri, K geçişi, itirazlı maçta Elo değişmez, 72 saat otomatik onay, gelmeme ve geç iptal cezaları), iki kullanıcılı uçtan uca test (`supabase/tests/e2e/match-result-flow.mjs`) ve iOS simülatöründe yeni build ile (skor girişi, onay, profil, 1080×1920 skor kartı paylaşım sayfası, kutlama). Migration'lar buluta uygulandı. Açık maddeler:
> - **Push bildirimleri** (skor onayı bekliyor, maç hatırlatma) ve **itirazlı maçların admin ekranı** Faz 6'da; o zamana kadar itirazlar SQL ile (`matches.status = 'disputed'`). İtiraz sonradan kabul edilirse Elo `elo_history` ile geri alınabilir.
> - **Instagram Stories'e doğrudan paylaşım** (Facebook App ID gerekir) ve **çiftler Elo'su** sonraya.
> - **Ekran metinleri** (`match`, `record`, `scoreCard`, `celebration`) diğerleriyle birlikte onaya sunulacak.
> - **Skor girişi çipleri** ~42pt genişliğinde; gerçek cihazda dar gelirse 0–7 satırı kaydırılabilir yapılır.

### Faz 5 — Hoca profilleri ve ilanları
- [x] Hoca olma akışı: `coach_profiles` formu (başlık, açıklama, fiyat aralığı, semtler, müsaitlik, galeri)
- [x] Doğrulama talebi (belge/kimlik alınmaz; admin profildeki sertifika ve kulüp bilgisine bakar) → admin onayı → "Doğrulanmış" rozeti
- [x] Hocalar sekmesi: liste + filtreler (semt, fiyat, puan, doğrulanmış); öne çıkanlar üstte (alan şimdiden var, satın alma Faz 7'de)
- [x] Hoca detay: profil, galeri, yorumlar, "Mesaj gönder", "Deneme dersi iste"
- [x] Yorum ve puan (sadece hocayla mesajlaşmış kullanıcı yorum yapabilir; tek yorum)
- [x] Hoca paneli: profil görüntülenme ve gelen mesaj sayısı
- [x] Uygulama içinde açık not: "Ders ücretleri hoca ile aranızda, uygulama dışında ödenir."

**Kabul:** Bir kullanıcı hoca profili oluşturup doğrulama isteyebiliyor; admin onaylayınca rozet görünüyor; öğrenci hocayı filtreleyip mesaj atabiliyor ve yorum yapabiliyor.

> **Faz 5 kapanış notu (2026-12-03):** Kabul kriteri yerel Supabase'de sağlandı: pgTAP (`coaches` 53), uçtan uca hoca akışı (`supabase/tests/e2e/coach-flow.mjs`) ve iOS simülatöründe (form, belgesiz doğrulama, liste ve filtre, detay, deneme dersi sohbeti, yorum yaz/sil, panel; açık ve karanlık mod). Doğrulama için belge ve kimlik toplanmıyor (KVKK). Açık maddeler:
> - **Bulut:** migration'lar ve `delete-account` 2026-12-03'te uygulandı.
> - **Admin doğrulama ve şikâyet ekranı** Faz 6'da; o zamana kadar `review_coach_verification` SQL'den.
> - **Ekran metinleri** (`coaches`, `coachDetail`, `review`, `coachPanel`, `coachVerify`) diğerleriyle birlikte onaya sunulacak.
> - Hoca sohbetinde hoca yanıtı için push bildirimi Faz 6'da.

### Faz 6 — Bildirimler, moderasyon, MVP yayına hazırlık
- [ ] Push bildirimleri (Edge Function): yeni teklif, teklif kabul, yeni mesaj, skor onayı bekliyor, maç hatırlatma (2 saat önce)
- [ ] Uygulama içi bildirim merkezi
- [ ] Bildirim tercihleri (ayarlar)
- [ ] **Admin ekranları** (`role = admin` için uygulama içinde gizli bölüm): şikâyetler, hoca doğrulama, kort önerileri, itirazlı maçlar, kullanıcı askıya alma
- [ ] Geri bildirim butonu (ayarlar + sallayınca opsiyonel)
- [ ] Arkadaş davet kodu + paylaşım linki
- [ ] Zorunlu güncelleme kontrolü (`app_config.min_supported_version`)
- [ ] Performans ve cilalama: skeleton'lar, empty state'ler, hata ekranları, offline uyarısı
- [ ] Mağaza hazırlığı: uygulama ikonu, splash, ekran görüntüsü listesi, gizlilik "nutrition label" bilgileri dokümanı
- [ ] EAS ile `preview` build → **TestFlight** + **Google Play kapalı test**

**Kabul:** 15–20 kişilik test grubu iki platformda uygulamayı kullanabiliyor; şikâyet edilen içerik admin ekranında görünüp kaldırılabiliyor.

> 🚀 **MVP burada biter.** Test geri bildirimleri toplanır, düzeltilir, iki mağazada birlikte yayınlanır. Aşağıdaki fazlara Emir onay verince geçilir.

### Faz 7 — Para kazanma (RevenueCat)
- [ ] RevenueCat kurulumu, ürünler: hoca aylık aboneliği, hoca öne çıkarma (7 gün), doğrulanmış rozet (gerekirse)
- [ ] RevenueCat → Supabase **webhook** Edge Function'ı (`purchases` tablosu, `listed_until`, `is_featured_until` güncellemesi). Yetkiler sadece webhook ile verilir, istemciye güvenilmez.
- [ ] `monetization_enabled` flag'i: kapalıyken her şey ücretsiz
- [ ] "Kurucu hoca" indirimi (ilk X hoca, `is_founding_coach`)
- [ ] Paywall ekranları (modern, şeffaf fiyatlandırma), satın alımları geri yükleme
- [ ] Abonelik bitince ilanın otomatik gizlenmesi + hatırlatma bildirimi

**Kabul:** Sandbox ortamında satın alınan abonelik webhook ile hocanın ilanını aktif ediyor; süre dolunca ilan gizleniyor.

### Faz 8 — İkinci el pazar
- [ ] `listings` + Storage (çoklu fotoğraf, sıralama)
- [ ] İlan oluşturma: kategori, durum, fiyat, semt; rakete özel alanlar (marka, sap ölçüsü, ağırlık, tel durumu)
- [ ] Pazar sekmesi: grid görünüm, arama, filtreler, öne çıkanlar
- [ ] İlan detay + "Satıcıya mesaj at" (mevcut mesajlaşmayı kullanır)
- [ ] Aylık ücretsiz ilan kotası (sunucuda kontrol), 30 gün sonra süre dolması, "satıldı" işaretleme
- [ ] IAP: fazladan ilan, öne çıkarma
- [ ] Güvenlik uyarıları ("Ödemeyi ürünü görmeden yapmayın" vb.) + ilan şikâyeti

**Kabul:** Kullanıcı ilan açıp satabiliyor; kota aşılınca ücretli seçenek çıkıyor (flag açıkken).

### Faz 9 — "Bize top ısmarla"
- [ ] Tüketilebilir IAP ürünleri: 🎾 Bir top / 🎾🎾🎾 Bir kutu top / 🧵 Raketimize tel çektir
- [ ] Ayarlarda sevimli bir "Destek ol" ekranı, isteğe bağlı not
- [ ] Destekçi rozeti (`is_supporter`) + teşekkür animasyonu

**Kabul:** Sandbox satın alımı sonrası rozet profilde görünüyor, not `feedback` tablosuna "supporter" etiketiyle düşüyor.

### Faz 10 — İçerik (ipucu kartları)
- [ ] `articles` + editör: markdown + kapak görseli + opsiyonel kısa video
- [ ] Yazarlar: sadece admin ve **doğrulanmış hocalar**; hoca içerikleri `pending_review` → admin onayı (güvenilen hocaya `can_publish_directly` izni)
- [ ] Keşfet/İpuçları ekranı: kategori (forehand, backhand, servis, kondisyon, kurallar, ekipman), seviye filtresi
- [ ] Beğenme, kaydetme, yazının altına soru sorma → yazar cevaplar
- [ ] Her yazıda yazar kartı: "Bu ipucu X Hoca'dan → Profili gör / Ders iste"
- [ ] Lansman öncesi admin için 15–20 içerik girilecek (içerikleri Emir sağlar)

**Kabul:** Hoca yazı gönderip admin onayıyla yayınlıyor; kullanıcı soru soruyor, hoca cevaplıyor; yazıdan hoca profiline geçiliyor.

### Faz 11 — Turnuva ve lig
- [ ] Admin/kulüp turnuva oluşturur: format (eleme, grup + eleme), seviye aralığı, tarih, kayıt sınırı
- [ ] Kayıt, fikstür üretimi, eleme tablosu görünümü (animasyonlu bracket)
- [ ] Skor girildikçe tablo güncellenir (mevcut maç sonucu akışı kullanılır)
- [ ] Haftalık/aylık Elo sıralaması (semt + genel)

**Kabul:** 8 kişilik eleme turnuvası baştan sona uygulamada oynanabiliyor.

### Faz 12 — Büyüme
- [ ] Büyük turnuvalar takvimi + geri sayım (Grand Slam'ler vb.; veri admin tarafından girilir, canlı skor yok)
- [ ] Kulüp sponsorluğu alanları ("Bu haftanın kulübü", kort rehberinde öne çıkan kulüp)
- [ ] Hava durumu uyarısı (açık kortta maç varsa yağmur ihtimali)

### Gelecek fikirler (şimdilik yapılmaz)
- AI ile vuruş analizi (video + poz tahmini, hoca yorumu → ücretli online ders)
- Arkadaşların maç sonuçlarını gösteren hafif akış
- Padel / pickleball
- iOS widget, Live Activities (kilit ekranında skor), Apple Watch ile skor tutma (Expo'ya native modül olarak)
- İngilizce dil desteği

---

## 9. Çalışma Kuralları

1. **Faz faz ilerle.** Sadece "Durum" bölümünde aktif olan fazın işlerini yap. Bir sonraki faza Emir'in onayı olmadan geçme.
2. **Faz başında** kısa bir plan yaz (hangi dosyalar, hangi migration'lar) ve belirsiz noktaları **sor**. Ürün kararı gerektiren şeyleri (metin, fiyat, kural) kendin uydurma.
3. **Faz sonunda:** `tsc --noEmit`, lint ve testleri çalıştır; neyin yapıldığını, nasıl test edileceğini ve açık kalan konuları özetle; "Durum" bölümünü güncelle.
4. **Küçük ve anlamlı commit'ler** at (ör. `feat(matches): skor onay akışı`). Her faz için ayrı branch (`phase-3-matchmaking`), faz bitince main'e merge.
5. **Kapsam dışına çıkma.** Bu dosyada olmayan bir özellik gerekli görünüyorsa öner, ama onay almadan ekleme.
6. **Güvenlik:** Her yeni tabloda RLS + policy testleri. `service_role` sadece Edge Function'larda. Kullanıcı girdisi zod ile doğrulanır. Kişisel verileri (telefon, belge) gereksiz yere açma.
7. **Tasarım tutarlılığı:** Yeni ekranlar sadece `src/components/ui` bileşenlerini ve tema token'larını kullanır. Eksik bileşen gerekirse önce oraya ekle. Her ekran Bölüm 5.5'teki süreçten geçer; Bölüm 5.2'deki yasaklar istisnasızdır.
8. **Tüm metinler** `src/i18n/tr.json` içinde; koda sabit Türkçe metin yazma.
9. **Paket eklerken** Expo SDK uyumluluğunu kontrol et (`npx expo install`).
10. Bir kararı değiştirirsen (şema, kütüphane, akış) bu dosyanın ilgili bölümünü de güncelle ve "Karar Günlüğü"ne ekle.
11. **Devir notunu güncel tut:** Faz bitince ve uzun bir oturum kapanmadan önce [DEVIR.md](DEVIR.md) güncellenir (durum, açık maddeler, tuzaklar, altyapı). Yeni oturum oradan devam eder.

---

## 10. Emir'in Yapması Gerekenler (elle yapılacaklar)

- [ ] Hesaplar: Supabase, Expo (EAS), Apple Developer Program, Google Play Console, RevenueCat (Faz 7), Sentry
- [x] Uygulama adı: **Tenisle** (2026-12-05; önce Kortta, 2026-12-02)
- [ ] Logo kararı
- [ ] `design/references/` klasörüne beğendiğin ekran görüntülerini koymak (Mobbin, Dribbble, Strava, Playtomic, Nike...)
- [ ] Gerçek kort verileri ve lansman öncesi ipucu içerikleri
- [ ] Gerçek cihazlarda test; test grubu (tenis çevresi + birkaç hoca)
- [ ] Gizlilik politikası, kullanım şartları, KVKK aydınlatma metni (avukat kontrolü önerilir)
- [ ] Vergi: uygulama içi gelirler için mobil uygulama geliştirici istisnası (GVK mük. 20/B) başvurusu ve özel banka hesabı; sponsorluk geliri başlarsa şahıs şirketi — **mali müşavirle teyit edilecek**
- [ ] Mağaza metinleri ve ekran görüntüleri
- [ ] Google Play yeni bireysel hesap kapalı test şartını erkenden başlatmak

---

## 11. Durum

| Faz | Durum |
|---|---|
| Faz 0 — Kurulum | ✅ Tamamlandı (Android cihaz kontrolü ertelendi) |
| Faz 1 — Giriş & profil | ✅ Tamamlandı (Apple girişi, bulutta SMTP ve metin onayı açık) |
| Faz 2 — Kort haritası | ✅ Tamamlandı (gerçek kort verisi ve Android harita anahtarı açık) |
| Faz 3 — Eşleşme & mesaj | ✅ Tamamlandı (push bildirimleri ve admin şikâyet ekranı Faz 6'da) |
| Faz 4 — Maç, Elo, skor kartı | ✅ Tamamlandı (push bildirimi ve itiraz admin ekranı Faz 6'da) |
| Faz 5 — Hocalar | ✅ Tamamlandı (admin doğrulama ekranı ve hoca push bildirimi Faz 6'da) |
| Faz 6 — Bildirim, moderasyon, MVP | 🔄 Devam ediyor: 6A bitti ve `main`'de (2026-12-05); sırada 6B, yayın ([plan](plans/faz-6.md)) |
| Faz 7 — Para kazanma | ⬜ |
| Faz 8 — İkinci el | ⬜ |
| Faz 9 — Top ısmarla | ⬜ |
| Faz 10 — İçerik | ⬜ |
| Faz 11 — Turnuva & lig | ⬜ |
| Faz 12 — Büyüme | ⬜ |

## 12. Karar Günlüğü
- **2026-11-30:** React Native + Expo + Supabase seçildi (tek kod, terminalden yönetilebilir; Swift/Kotlin'e geçiş gerekirse backend aynen kalır).
- **2026-11-30:** Komisyon yok; gelir = ilan aboneliği, öne çıkarma, ikinci el ilan ücretleri, destek paketleri, sponsorluk. İlk 3–6 ay ücretsiz.
- **2026-11-30:** Instagram tarzı akış/hikâye yok; yerine paylaşılabilir skor kartı.
- **2026-11-30:** İçeriği sadece admin + doğrulanmış hocalar üretir; kullanıcılar soru sorar.
- **2026-11-30:** iOS ve Android paralel test edilip birlikte yayınlanacak.
- **2026-11-30:** Bileşen temeli React Native Reusables (kod bizde, tamamen özelleştirilebilir). Tasarım hedefi: "yapay zekâ şablonu" gibi değil, tenisin görsel dilinden beslenen kendine özgü bir spor markası (Bölüm 5).
- **2026-11-30:** Native build'ler şimdilik EAS bulutunda alınacak (geliştirme Mac'inde Xcode 16.4 var; Expo SDK 58 yerel build için 26.4+ istiyor).
- **2026-11-30:** NativeWind 4.2 (Tailwind 3) kullanılıyor; 5 henüz aday sürüm. Renklerin tek kaynağı `src/theme/palette.js`; varsayılan Tailwind paleti kapalı.
- **2026-11-30:** Bundle ID / paket adı `com.emirgecgin.tennis`, slug `tennis`; uygulama adından bağımsız.
- **2026-11-30:** iPad desteği kapalı (`supportsTablet: false`). Sonradan açılabilir.
- **2026-11-30:** react-hook-form, Zustand, Lottie, expo-blur ve react-native-maps ilk kullanılacakları fazda eklenecek.
- **2026-11-30:** Supabase projesi `tennis` (Frankfurt, ücretsiz plan) ve EAS projesi `@thegecgin/tennis` açıldı.
- **2026-11-30:** Android'de deneme ertelendi (Android cihaz yok, emülatör şimdilik kurulmuyor). APK build'i başarılı. En geç Faz 6'daki Google Play kapalı testinden önce gerçek cihazda kontrol edilecek.
- **2026-11-30:** Faz 0, Android cihaz kontrolü açık madde olarak kapatıldı ve `main`'e birleştirildi.
- **2026-12-01:** Faz 1 planı onaylandı. Giriş sırası: önce e-postaya 6 haneli kod; Google, OAuth istemcisi açılınca; Apple, Developer hesabı alınınca (App Store'da Google girişi varsa Apple girişi de gerekir, kural 4.8).
- **2026-12-01:** Veritabanı işleri yerel Supabase'de (Docker) geliştirilip test edilir, sonra buluta uygulanır.
- **2026-12-01:** Supabase'in varsayılan e-posta göndericisi yalnızca ekip adreslerine, saatte 2 e-posta yollar ve yeni ücretsiz projelerde şablon değiştirilemez. Test grubundan önce (en geç Faz 6) özel SMTP bağlanacak.
- **2026-12-01:** Semt seçimi yalnızca İstanbul'un 39 ilçesi. Müsaitlik: 7 gün × sabah (07–12) / öğle (12–17) / akşam (17–23).
- **2026-12-01:** Zorunlu profil alanları: ad, ilçe, seviye, tekler/çiftler (en az biri), rol. Fotoğraf ve müsaitlik atlanabilir.
- **2026-12-01:** Profil satırı onboarding bitince oluşur; Faz 1'de herkes yalnızca kendi profilini okur ve yazar. Seviye değişirse Elo ilk maça kadar seviyeye göre güncellenir.
- **2026-12-01:** Sekmeler: Keşfet, Hocalar, Kortlar, Profil. Pazar sekmesi Faz 8'de eklenecek.
- **2026-12-01:** Hesap silme onaydan sonra hemen ve kalıcı (Edge Function).
- **2026-12-01:** Ekran metinleri taslak olarak yazılır, faz sonunda Emir'in onayına sunulur.
- **2026-12-01:** Moti kaldırıldı (Reanimated 4 ile tip uyumsuzluğu); onboarding geçişleri Reanimated layout animasyonlarıyla yapılıyor.
- **2026-12-01:** Yazı tiplerinde standart ligatür kapatıldı: "fi" birleşimi i'nin noktasını yutuyordu ve React Native bunu ayarla kapatamıyor.
- **2026-12-01:** Avatar yolu yalnızca `<kullanıcı id>/<dosya>.jpg`; `profiles.avatar_url` bu yolu tutar. Fotoğraf telefonda 512 px'e küçültülür (konum bilgisi yüklenen dosyada kalmaz).
- **2026-12-01:** Hesap silme `delete-account` Edge Function'ı ile (`@supabase/server`, oturum doğrulaması fonksiyon içinde).
- **2026-12-01:** Şehir kapsamı genişledi: İstanbul, Ankara, İzmir, Antalya, Bursa (130 ilçe). "Yalnızca İstanbul" kararının yerine geçer. Liste `districts` tablosunda tutulur ve uygulama oradan okur; yeni şehir eklemek tek migration. Yeni kullanıcıda şehir varsayılanı İstanbul. Kort ve hoca verisi şehir başına ayrıca girilecek.
- **2026-12-01:** `npm run start:local` artık `.env` dosyasını hiç okumuyor (`EXPO_NO_DOTENV`): Expo dosyadaki bulut değerlerini yeniden yükleyip yerel ayarın önüne geçebiliyordu.
- **2026-12-01:** Google girişi sistem tarayıcısı + PKCE ile (`expo-web-browser`, yerel Google paketi yok): yeni native paket ve yeni build gerekmedi. Dönüş adresi `tennisapp://auth/callback`; Supabase'de izinli adreslere eklenmeli. Düğmede Google logosu yok (lucide dışı ikon kuralı); mağaza öncesi gözden geçirilecek.
- **2026-12-01:** Faz 1, Apple girişi, bulutta SMTP ve metin onayı açık madde olarak kapatıldı ve `main`'e birleştirildi.
- **2026-12-02:** Faz 2 planı onaylandı ([plans/faz-2.md](plans/faz-2.md)). `courts` tablosunda tek `surface` yerine `surfaces` dizisi, `is_indoor` yerine `has_indoor` + `has_outdoor`; `city` + `district` `districts` tablosuna bağlı; `court_count` eklendi. Harita iOS'ta Apple Maps; Android Google Maps anahtarı Android testine (en geç Faz 6) ertelendi. Konum yalnızca uygulama açıkken, ilk "Bana yakın" dokunuşunda istenir ve sunucuya gönderilmez. Kortları yalnızca giriş yapmış kullanıcılar görür. Örnek kortlar yalnızca yerelde (`seed.sql`); gerçek veri Emir'in tablosundan migration ile girilir. Kullanıcı başına en fazla 5 bekleyen kort önerisi.
- **2026-12-02:** Kullanıcı şehrin en yakın kortuna 100 km'den uzaksa konumu sıralamada ve uzaklıkta kullanılmaz ("şehir dışındasın" notu). Pin ve öne çıkan kartın rengi filtrelenen zemine göre seçilir.
- **2026-12-02:** "Kort öner"de konum, ortada sabit iğneli haritayı kaydırarak seçilir; açılış bölgesi konum sayılmaz. Telefon `+90` ve 10 hane, web sitesi yalnızca `https` olarak saklanır.
- **2026-12-02:** Faz 2 tamamlandı; migration'lar (`courts`, `court-photos`) buluta uygulandı.
- **2026-12-02:** Faz 3 planı onaylandı ([plans/faz-3.md](plans/faz-3.md)). `invite_code`, `invited_by`, `expo_push_token` yeni `profile_private` tablosuna taşınır; `profiles` giriş yapan herkese açılır (engel hariç), son aktiflik kaba gösterilir. Okundu bilgisi üye başına `last_read_at`. Teklifler ve sohbetler için yeni **Maçlar** sekmesi (5 sekme; Faz 8'de yeniden konuşulacak). Keşfet: aynı şehir, ortak oyun türü, hocalar dahil; sıra Elo yakınlığı, ortak müsaitlik, son aktiflik. Teklifte 1–3 somut saat (İstanbul saati), kendi çip seçicimiz (yeni build yok). Açık ilanı ilk kabul eden alır. Sınırlar: 10 bekleyen giden teklif, kişiye 1, saatte 120 mesaj. Engel iki yönlü görünmezlik; şikâyet otomatik engellemez.
- **2026-12-02:** Keşfet sırası: Elo farkı 100'lük dilimlerle karşılaştırılır, aynı dilimde ortak müsaitlik ve son aktiflik öne geçer; büyük kartın başlığı bu yüzden "Sana en uygun". Son aktiflik İstanbul gün başına yuvarlanır.
- **2026-12-02:** Mesajlar silinmez ve düzenlenmez (şikâyet kanıtı). Engellenenlerin adı yalnızca engelleyene `my_blocked_users()` ile gösterilir. Kullanıcıya özel bilgi veren yardımcı fonksiyonlar yalnızca çağıranın kendi ilişkisini söyler.
- **2026-12-02:** Faz 3 tamamlandı; migration'lar (`profile_private`, `blocks_reports`, `match_requests`, `conversations`, `conversation_has_block_member_only`) buluta uygulandı.
- **2026-12-02:** Faz 4 planı onaylandı ([plans/faz-4.md](plans/faz-4.md)). Teklif kabul anında `matches` satırı oluşur. Elo'yu yalnızca tekler etkiler; çiftlere 4. kişi ve antrenman kayda geçer, tamamlanınca güven +2. En iyi 3 set, 6–6'da 7'lik tiebreak, 3. set yerine 10'luk maç tiebreak'i seçilebilir; "Yarım kaldı" Elo'ya girmez. Skoru ilk giren girer, karşı taraf onaylar ya da nedenle itiraz eder; 72 saatte otomatik onay. Gelmeme 72 saat içinde itiraz edilmezse −15. Hiç sonuç girilmeyen maç 7 gün sonra cezasız iptal. Instagram Stories'e doğrudan paylaşım yok, sistem paylaşımı var. Yeni paketler: `react-native-view-shot`, `expo-sharing`, `lottie-react-native` (yeni EAS build). `matches`'e `type`, `submitted_at`, `cancelled_by`, `cancelled_at`, `dispute_reason` eklendi. Başkasının profilinde W/L ve son 10 maç görünür, Elo grafiği yalnızca sahibine.
- **2026-12-02:** Çiftlere 4. kişi ve antrenman maçlarında skor isteğe bağlı ("Oynadık" yeter, kazanan tutulmaz). Skoru giren, karşı taraf yanıt vermeden düzeltebilir. Yarım kalan maç tamamlanmış sayılır: Elo'ya girmez, +2 güven verir.
- **2026-12-02:** Skor girişinde set skoru 0–7 hızlı seçim çipleriyle (oyuncu başına tek dokunuş); sayaçlar yalnızca tiebreak ve maç tiebreak'i için.
- **2026-12-02:** Skor kartı telefonun modundan bağımsız açık paletle çizilir (Kort ve Açık tema); paylaşan oyuncu üst satırda. Kutlama her maç için cihazda bir kez gösterilir.
- **2026-12-02:** Faz 4 tamamlandı; migration'lar (`matches`, `match_results`) buluta uygulandı. Yeni iOS geliştirme build'i `7438bc7e` (view-shot, sharing, Lottie).
- **2026-12-05:** Uygulamanın adı **Tenisle** ("Kortta" yerine). Yalnızca görünen ad değişti (`app-identity.json`); Bundle ID, slug ve URL şeması aynı. Metinlerde ad `{{appName}}` ile yazılır (i18n varsayılan değişkeni). Ana ekrandaki ad yeni native build'de güncellenir.
- **2026-12-02:** Uygulamanın adı **Kortta** ("Kort" yerine). Bundle ID `com.emirgecgin.tennis`, slug `tennis` ve URL şeması `tennisapp` değişmedi (addan bilerek bağımsız). Ana ekrandaki ad yeni native build'de güncellenir.
- **2026-12-03:** Faz 5 planı onaylandı ([plans/faz-5.md](plans/faz-5.md)). Hoca profilini rolü "hoca" olan açar; profil tamamlanınca listelenir, doğrulama rozeti admin onayıyla gelir (admin ekranı Faz 6'da, o zamana kadar SQL). Galeri herkese açık `coach-gallery`'de (yeni paket/build yok). Fiyat saatlik ders için TL aralığı (100–20.000). Hoca sohbeti `conversations.coach_id` ile; "Deneme dersi iste" sohbeti açıp sistem mesajı ekler. Yorum yalnızca hocanın da mesaj yazdığı sohbeti olan kullanıcıya, kişi başı tek, düzenlenebilir. Profil görüntülenmesi `coach_profile_views` ile kişi başı günde bir.
- **2026-12-03:** Hoca olmak için sertifika şart değil; sertifikasız hoca da profil açar ve listelenir. Doğrulama rozeti isteğe bağlı. KVKK riskinden uzak durmak için **belge ve kimlik hiç toplanmaz**: hoca talep gönderir, admin profilde yazan sertifika ve kulüp bilgisine bakar, gerekirse kulübü arar.
- **2026-12-03:** Faz 6 planı onaylandı: 6A (uygulama içi) / 6B (yayın) diye bölündü. Push için Expo Push Service + `expo-notifications`; bildirimler veritabanı tetikleyicileriyle üretilir; askıya alma süreli; itirazda admin yalnızca "geçerli" ya da "iptal" der (iptalde Elo geri alınır); davet kodu ödülsüz; hesap silinince mesajlar "Silinmiş kullanıcı" adıyla kalır, fotoğrafları silinir.
