// Metro'yu yerel Supabase'e bağlı başlatır (.env dosyasını değiştirmeden): `npm run start:local`.
// Yalnızca bu bilgisayardaki simülatör içindir; gerçek cihaz 127.0.0.1'e erişemez.
//
// Neden ayrı dosya: Expo geliştirme modunda `.env*` dosyalarını pakete ayrı modül olarak gömer ve
// ortam değişkenlerinin ÜSTÜNE yazar (`expo/virtual/env`; `EXPO_NO_DOTENV` bunu kapatmıyor).
// Birleştirme sırasında en son okunan dosya `.env.development.local` olduğu için yerel değerler
// oraya yazılır ve Metro kapanınca silinir. Dosya git dışıdır (`.gitignore`: `.env.*`).
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OVERRIDE = fileURLToPath(new URL('../.env.development.local', import.meta.url));
const MARKER = '# start:local tarafından yazıldı; Metro kapanınca silinir.';

let status;
try {
  status = JSON.parse(
    execFileSync('npx', ['supabase', 'status', '-o', 'json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }),
  );
} catch {
  console.error('Yerel Supabase çalışmıyor. Docker Desktop açıkken `npm run db:start` çalıştır.');
  process.exit(1);
}

if (existsSync(OVERRIDE) && !readFileSync(OVERRIDE, 'utf8').startsWith(MARKER)) {
  console.error(
    '.env.development.local elle yazılmış görünüyor; üzerine yazmıyorum. Kaldırıp tekrar dene.',
  );
  process.exit(1);
}
writeFileSync(
  OVERRIDE,
  `${MARKER}\nEXPO_PUBLIC_SUPABASE_URL=${status.API_URL}\nEXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${status.PUBLISHABLE_KEY}\n`,
);
const cleanup = () => rmSync(OVERRIDE, { force: true });
process.on('exit', cleanup);

console.log(`Yerel Supabase: ${status.API_URL}\nTest e-postaları: ${status.MAILPIT_URL}`);

const child = spawn('npx', ['expo', 'start', '--dev-client', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: {
    ...process.env,
    EXPO_PUBLIC_SUPABASE_URL: status.API_URL,
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
  },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code ?? 0));
