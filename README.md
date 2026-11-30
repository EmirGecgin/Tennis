# Tenis uygulaması (çalışma adı: Kort)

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

## UI kataloğu

Geliştirme modunda açılış ekranındaki "UI kataloğunu aç" butonu (`/dev/catalog`).
Açık/karanlık mod oradan değiştirilir.

## Kontroller

```bash
npm run check
```

Sırasıyla tip kontrolü, lint, format kontrolü ve testleri çalıştırır.

## Supabase

- Şema yalnızca `supabase/migrations/` içindeki SQL dosyalarıyla değişir.
- Yeni migration: `npx supabase migration new <ad>`
- Yerel veritabanı: `npx supabase start`, `npx supabase db reset`
- Tip üretimi: `npm run db:types` (bulut için önce `npx supabase login` ve
  `.env` içinde `SUPABASE_PROJECT_ID`)

## Klasörler

| Yol                  | İçerik                                                   |
| -------------------- | -------------------------------------------------------- |
| `app/`               | Expo Router ekranları                                    |
| `src/api/`           | Supabase çağrıları (ekranlar doğrudan çağırmaz)          |
| `src/hooks/`         | TanStack Query hook'ları                                 |
| `src/components/ui/` | Tasarım sistemi ve imza bileşenleri                      |
| `src/theme/`         | Renk ve yazı tipi token'ları (hex yalnızca `palette.js`) |
| `src/i18n/tr.json`   | Tüm arayüz metinleri                                     |
| `supabase/`          | Migration, Edge Function, seed                           |
| `design/references/` | Referans ekran görüntüleri                               |

Uygulama adı geçicidir ve yalnızca `src/config/app-identity.json` içinde tanımlıdır.
