// Metro'yu yerel Supabase'e bağlı başlatır (.env dosyasına dokunmadan): `npm run start:local`.
// Yalnızca bu bilgisayardaki simülatör içindir; gerçek cihaz 127.0.0.1'e erişemez.
import { execFileSync, spawn } from 'node:child_process';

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

console.log(`Yerel Supabase: ${status.API_URL}\nTest e-postaları: ${status.MAILPIT_URL}`);

const child = spawn('npx', ['expo', 'start', '--dev-client', ...process.argv.slice(2)], {
  stdio: 'inherit',
  // Ortamda tanımlı değişkenler .env dosyasındakilerden önceliklidir.
  env: {
    ...process.env,
    EXPO_PUBLIC_SUPABASE_URL: status.API_URL,
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
  },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code ?? 0));
