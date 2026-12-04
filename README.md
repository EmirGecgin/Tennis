# Tenisle (tenis uygulaması)

Hocanı ve rakibini bulduğun yer. Tek doğru kaynak: [docs/ROADMAP.md](docs/ROADMAP.md).

Expo SDK 58, React Native, TypeScript, Expo Router, NativeWind, Supabase.

## Gerekenler

- Node 22.13 veya üstü
- [Expo](https://expo.dev) hesabı (EAS build için)
- Yerel iOS build için Xcode 26.4+ (yoksa EAS kullan)
- Yerel Supabase için Docker

## Kurulum

```bash
npm install
```

```bash
cp .env.example .env
```

`.env` içine Supabase adresini ve publishable anahtarı yaz.

## Çalıştırma

Uygulama **development build** ile çalışır (Expo Go hedeflenmiyor).

Proje EAS'te `@thegecgin/tennis` olarak bağlı. İlk kez giriş yap:

```bash
npx eas-cli@latest login
```

Development build al (iOS simülatörü ve Android APK):

```bash
npx eas-cli@latest build --profile development --platform all
```

Build'i cihaza veya simülatöre kurduktan sonra geliştirme sunucusunu başlat:

```bash
npm start
```

Gerçek iPhone için `development-device` profili kullanılır (Apple Developer hesabı gerekir).

Development build, JavaScript'i bilgisayarındaki sunucudan alır ve `.env` dosyasını kullanır.
`preview` ve `production` build'leri ise `.env`'i görmez: `EXPO_PUBLIC_*` değişkenleri expo.dev
üzerinde projenin ortam değişkenlerinde tutulur (Supabase adresi ve publishable anahtar ekli).

Hızlı arayüz önizlemesi için web de açılabilir (hedef platform değildir):

```bash
npm run web
```

## Yerel Supabase ile geliştirme

Giriş kodları bulutta henüz gönderilemiyor (aşağıdaki nota bak), bu yüzden geliştirme yerelde yapılır.
Docker Desktop açıkken:

```bash
npm run db:start
```

```bash
npm run start:local
```

`start:local`, `.env` dosyasını okumadan uygulamayı yerel Supabase'e bağlar (yalnızca bu
bilgisayardaki simülatör için). E-postalar gerçekten gönderilmez; kodlar
<http://127.0.0.1:54324> adresindeki test posta kutusuna düşer.

İlk açılışta e-posta şablonu birkaç saniye geç yüklenebilir; kod yerine bağlantı gelirse tekrar iste.

**Bulut notu:** Supabase'in varsayılan e-posta göndericisi yalnızca ekip adreslerine, saatte 2
e-posta yollar ve kod şablonu kullandırmaz. Kodla giriş bulutta, özel SMTP bağlanıp
`supabase/templates/otp.html` şablonu girildikten ve kod uzunluğu 6 yapıldıktan sonra çalışır.

## UI kataloğu

Geliştirme modunda Profil → Ayarlar → "UI kataloğunu aç" (`/dev/catalog`).
Açık/karanlık mod oradan değiştirilir.

## Kontroller

```bash
npm run check
```

Sırasıyla tip kontrolü, lint, format kontrolü ve testleri çalıştırır.

Yerel Supabase açıkken veritabanı kuralları (RLS) ve hesap akışı ayrıca denetlenir:

```bash
npm run test:db
```

```bash
npm run test:e2e
```

## Supabase

- Şema yalnızca `supabase/migrations/` içindeki SQL dosyalarıyla değişir.
- Yeni migration: `npx supabase migration new <ad>`
- Yerel veritabanı: `npm run db:start`, `npx supabase db reset` (yerel veriyi siler)
- Buluta uygulama: `npx supabase db push`, `npx supabase functions deploy delete-account`
  (`supabase config push` kullanma: yerel auth ayarları buluta yazılır)
- Tip üretimi: `npm run db:types` (`.env` içinde `SUPABASE_PROJECT_ID` varsa buluttan, `-- --local`
  ile yerelden; bulut için önce `npx supabase login`)

## Yazı tipleri

`assets/fonts/` içindeki dosyalar `npm run fonts` ile üretilir: "fi" birleşimi Türkçede "fı" gibi
göründüğü için ligatür kapalıdır.

## Klasörler

| Yol                  | İçerik                                                   |
| -------------------- | -------------------------------------------------------- |
| `app/`               | Expo Router ekranları                                    |
| `src/api/`           | Supabase çağrıları (ekranlar doğrudan çağırmaz)          |
| `src/hooks/`         | TanStack Query hook'ları                                 |
| `src/components/ui/` | Tasarım sistemi ve imza bileşenleri                      |
| `src/theme/`         | Renk ve yazı tipi token'ları (hex yalnızca `palette.js`) |
| `src/i18n/tr.json`   | Tüm arayüz metinleri                                     |
| `supabase/`          | Migration, Edge Function, testler, seed                  |
| `design/references/` | Referans ekran görüntüleri                               |

Uygulama adı (Tenisle) yalnızca `src/config/app-identity.json` içinde tanımlıdır; kodda başka yere elle yazılmaz.
