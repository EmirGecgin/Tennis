# Oturum devir notu

> Yeni bir sohbete (oturuma) başlarken: önce bu dosyayı, sonra [ROADMAP.md](ROADMAP.md) oku.
> ROADMAP "ne yapacağız ve hangi kurallarla" sorusunun cevabı; bu dosya "şu an neredeyiz ve neye dikkat etmeli" sorusunun cevabı.
> **Bu dosya her fazın sonunda ve her uzun oturumun sonunda güncellenir** (ROADMAP Bölüm 9, kural 11).

**Son güncelleme:** 2026-12-02, Faz 2 kapanışı sonrası.

## 1. Kullanıcı ve çalışma biçimi

- Proje sahibi **Emir**. Samimi Türkçe yazar ("abi", "kanka"); cevaplar Türkçe, aynı rahat tonda olmalı. Zamir belirtmedi, nötr kal.
- Kısa ve net cevap sever; teknik terimi ilk geçtiği yerde açıkla (yerel Supabase, Docker, OAuth istemcisi gibi şeyleri soru olarak sordu).
- Karar gerektiren her şeyde **öneri + gerekçe** ver, tek bir soruyla bitir. Ürün kararını (metin, fiyat, kural, veri modeli) kendin uydurma.
- İzinler: **push ve `main`'e birleştirme için her seferinde sor** (onay: "Evet, pushla" / "Evet, kapat"). Faz branch'inde küçük commit'ler plan onayıyla serbest. Buluta migration/fonksiyon uygulamak, o fazın planında ve onayında açıkça yazıyorsa serbest; yoksa sor.
- Gizli değerler (Google secret, service_role, token) **sohbete yazılmaz**; kullanıcı kendi dosyasına/panele yazar, sen yalnızca biçimini kontrol edip değeri yazdırmadan doğrularsın.

## 2. Şu anki durum

| | |
|---|---|
| Aktif faz | **Faz 2 tamamlandı**; sıradaki **Faz 3 — Rakip/partner bulma ve mesajlaşma** (henüz başlanmadı, onay yok) |
| Git | Faz 2 işi `phase-2-courts` branch'inde; **`main`'e birleştirme ve push Emir'in onayını bekliyor**. `main` = `origin/main` (Faz 1 merge `195c16b`). Eski faz branch'leri GitHub'da duruyor |
| Repo | <https://github.com/EmirGecgin/Tennis> (private), kök klasör `/Users/emirgecgin/Desktop/Tennis/Tennis` |
| Testler | `npm run check` → 127 test, tip, lint, format geçiyor; `npm run test:db` 80 (profiles 34, districts 8, courts 38); `npm run test:e2e` 8 adım; `expo-doctor` 20/20 |

Faz 3'e başlamadan önce: ROADMAP Bölüm 9, kural 2 gereği **kısa plan yaz** (`docs/plans/faz-3.md`), belirsiz noktaları sor, onay al, sonra `phase-3-matchmaking` branch'i aç.
Faz 3 için muhtemel sorular: başkalarının profilini görme için sınırlı görünüm (Tuzak 5: `expo_push_token`/`invite_code` ayrı tabloya taşınabilir → veri modeli değişikliği, önce sor); teklif/maç tabloları ve RLS; Realtime sohbet; engelleme ve şikâyet (App Store 1.2); maç teklifinde kort seçimi `courts` tablosunu kullanır.

## 3. Açık maddeler (Faz 1 ve 2'den taşındı, hiçbiri şimdi bloklamıyor)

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
| Sentry DSN, uygulama ikonu, kontrast | `.env`'de DSN boş (Sentry kapalı); ikon şablon; açık modda `textMuted`, `danger` kontrastı 4.5:1'in biraz altında | Faz 6 |

## 4. Altyapı ve hesaplar (gizli değer yok)

- **GitHub:** `gh` girişli, kullanıcı `EmirGecgin`.
- **Expo/EAS:** kullanıcı `thegecgin`, proje `@thegecgin/tennis` (id `app.config.ts` içinde). Bundle ID `com.emirgecgin.tennis`, scheme `tennisapp`.
- **Supabase (bulut):** proje `tennis`, ref `viwuflgjwkjtoiggmdpk`, Frankfurt, ücretsiz plan. `kararsizim` projesi alakasız, dokunma. Bulutta şu an 1 gerçek kullanıcı (Emir'in Google hesabı), 1 profil, 130 ilçe, 0 kort; `court-photos` bucket'ı açık. Güvenlik danışmanı iki uyarı veriyor, ikisi de bilinçli: `is_admin()` giriş yapan kullanıcıya açık (policy'ler için gerekli, yalnızca çağıranın kendi rolünü söyler) ve sızmış parola koruması kapalı (uygulamada parola yok). Supabase CLI girişli.
- **Google OAuth:** Emir Google Cloud'da Web istemcisi açtı; bulut panelinde Google sağlayıcısı açık, `tennisapp://auth/callback` izinli adreslerde. Yerel anahtarlar `supabase/.env` içinde (git'e girmez; yoksa `npm run db:start` hata verir).
- **EAS build'leri (iOS simülatör):** güncel `78dd8e3c-557a-4a33-b528-3098425a7071` (Faz 2: react-native-maps ve expo-location dahil; öncesi `ffde75f2…`). Yeni native paket eklenince yeni build şart: `npx eas-cli build --profile development --platform ios`, sonra `npx eas-cli build:run --platform ios --id <id>`. Yerel build yok (Xcode 16.4, SDK 58 için 26.4+ gerekir).
- **Simülatör:** iPhone 16 Pro, UDID `3831642C-1F6B-4C39-B1E8-5F31512DDF0C`, iOS 18.6, dokunma alanı 402×874 nokta. Uygulama dosyası simülatörde kurulu.
- **Docker Desktop** kurulu (yerel Supabase için açık olmalı).

## 5. Günlük komutlar

| Ne | Komut |
|---|---|
| Tüm kontroller | `npm run check` |
| Yerel Supabase'i başlat | `npm run db:start` (Docker açıkken; studio/logflare/vector/imgproxy kapalı) |
| Uygulamayı **yerel** Supabase'e bağlı başlat | `npm run start:local` (`.env`'i okumaz, `EXPO_NO_DOTENV`) |
| Uygulamayı **bulut**'a bağlı başlat | `npm start` (`.env`'i kullanır) |
| Veritabanı testleri (pgTAP) | `npm run test:db` |
| Hesap akışı uçtan uca | `npm run test:e2e` |
| Tip üretimi | `npm run db:types` (bulut) / `npm run db:types -- --local` |
| Buluta migration | `npx supabase db push --remote --dry-run`, sonra `--yes` (CLI "agent" modunda onay ister) |
| Fonksiyon deploy | `npx supabase functions deploy delete-account --remote=viwuflgjwkjtoiggmdpk --yes` |
| Yazı tipi ligatür yaması | `npm run fonts` |

Önizleme sunucuları yerel `launch.json` dosyasında (`metro-local` → `start:local`, `metro-dev-client` → `npm start`, ikisi de 8081). Uygulamayı Metro'ya bağlamak: `xcrun simctl openurl booted "tennisapp://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"`.

## 6. Tuzaklar (bunları yaşadık)

1. **Hangi Supabase'e bağlı olduğuna emin ol.** `.env` bulut adresini taşır; Expo, ortamdaki değişkenin önüne `.env`'i geçirebiliyordu ve uygulama yerel yerine buluta bağlanıyordu. `start:local` bu yüzden `EXPO_NO_DOTENV=1` kullanır. Şüphede paketi indirip adresi ara: `curl "http://localhost:8081/node_modules/expo-router/entry.bundle?platform=ios&dev=true&lazy=true"`.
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
19. **Örnek kortlar** `seed.sql` içinde, yalnızca `db reset`'te yüklenir. Yerel veriyi silmeden yüklemek için: `docker exec -i supabase_db_viwuflgjwkjtoiggmdpk psql -U postgres < supabase/seed.sql`.

## 7. Kod haritası (kısa)

```
app/                 (auth) giriş+kod, (onboarding), (tabs) keşfet/hocalar/kortlar/profil,
                     court/[id] (detay), court/suggest (öneri), profile/edit, settings,
                     legal/*, auth/callback, dev/catalog
src/api/             Supabase çağrıları (auth, profile, account, districts, health, courts)
src/hooks/           use-session, use-profile, use-auth, use-districts, ...
src/components/ui/   tasarım sistemi + imza bileşenleri;  profile/, onboarding/, system/,
                     courts/ (harita, satır, öne çıkan kart, filtre sayfası, galeri, konum seçici)
src/lib/             validation (zod: profile, court), locations, geo (uzaklık, bölge),
                     court-filters (filtre, sıralama, 100 km kuralı), directions, availability, ...
supabase/            migrations/, functions/delete-account, templates/otp.html,
                     tests/database (pgTAP), tests/e2e/account-flow.mjs, config.jsonc
docs/                ROADMAP.md (tek doğru kaynak), plans/faz-N.md, DEVIR.md (bu dosya)
```

Yönlendirme mantığı `app/_layout.tsx` + `src/lib/entry-state.ts`: oturum yok → (auth); oturum var, profil yok → (onboarding); ikisi de var → (tabs). Profil satırı onboarding bitince oluşur.

## 8. Bu dosyayı güncel tutma

Faz bitince ya da oturum uzayıp kapanmadan önce: "Şu anki durum", "Açık maddeler", "Altyapı", "Tuzaklar" bölümlerini gözden geçir, son güncelleme tarihini yaz, ROADMAP "Durum" tablosu ve Karar Günlüğü ile çelişmediğinden emin ol. Değişiklik yapınca commit'le (ve Emir isterse pushla).
