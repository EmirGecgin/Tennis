// Veritabanı tiplerini üretir: src/types/database.ts
//   npm run db:types            → SUPABASE_PROJECT_ID varsa buluttaki proje, yoksa yerel
//   npm run db:types -- --local → her zaman yerel (supabase start gerekir)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

import * as prettier from 'prettier';

const OUTPUT = 'src/types/database.ts';
const HEADER = '// Bu dosya `npm run db:types` ile üretildi; elle düzenleme.\n';

function projectRef() {
  if (process.env.SUPABASE_PROJECT_ID) return process.env.SUPABASE_PROJECT_ID;
  if (!existsSync('.env')) return undefined;
  const match = readFileSync('.env', 'utf8').match(/^SUPABASE_PROJECT_ID=(.+)$/m);
  return match?.[1].trim() || undefined;
}

const ref = process.argv.includes('--local') ? undefined : projectRef();
const args = ['supabase', 'gen', 'types', '--lang', 'typescript', '--schema', 'public'];
if (ref) args.push(`--remote=${ref}`);

// Komut başarısız olursa execFileSync hata fırlatır ve mevcut dosyaya dokunulmaz.
const types = execFileSync('npx', args, {
  encoding: 'utf8',
  stdio: ['inherit', 'pipe', 'inherit'],
  maxBuffer: 20 * 1024 * 1024,
});

if (!types.includes('export type Database')) {
  throw new Error('Beklenmeyen çıktı: Database tipi bulunamadı, dosya güncellenmedi.');
}

// Okunabilir diff için proje biçimiyle yazılır (dosya `format:check` dışında).
const options = await prettier.resolveConfig(OUTPUT);
const formatted = await prettier.format(HEADER + types, { ...options, filepath: OUTPUT });
writeFileSync(OUTPUT, formatted);
console.log(`${OUTPUT} güncellendi (${ref ? `proje ${ref}` : 'yerel veritabanı'}).`);
