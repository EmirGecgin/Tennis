// Fontlardaki standart ligatürleri (`liga`) kapatıp assets/fonts içine yazar: `node scripts/patch-fonts.mjs`
// Neden: "fi" birleşimi i'nin noktasını yutuyor ve Türkçede "ı" gibi okunuyor ("Profil" → "Profıl").
// React Native'de ligatür kapatılamadığı için özellik font dosyasında boşaltılır.
// Fontlar SIL Open Font License ile dağıtılır; lisans dosyaları kopyaların yanında durur.
import { Buffer } from 'node:buffer';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const OUTPUT = 'assets/fonts';
const FONTS = {
  'barlow-condensed': [
    '600SemiBold/BarlowCondensed_600SemiBold',
    '700Bold/BarlowCondensed_700Bold',
    '800ExtraBold/BarlowCondensed_800ExtraBold',
  ],
  'plus-jakarta-sans': [
    '400Regular/PlusJakartaSans_400Regular',
    '500Medium/PlusJakartaSans_500Medium',
    '600SemiBold/PlusJakartaSans_600SemiBold',
  ],
};

/** OpenType tablo sağlaması: 4 baytlık büyük uçlu toplam. */
function checksum(buffer) {
  let sum = 0;
  for (let offset = 0; offset < buffer.length; offset += 4) {
    const word = Buffer.alloc(4);
    buffer.copy(word, 0, offset, Math.min(offset + 4, buffer.length));
    sum = (sum + word.readUInt32BE(0)) >>> 0;
  }
  return sum;
}

function disableLigatures(font) {
  const tables = new Map();
  for (let index = 0; index < font.readUInt16BE(4); index += 1) {
    const record = 12 + index * 16;
    tables.set(font.toString('latin1', record, record + 4), {
      record,
      offset: font.readUInt32BE(record + 8),
      length: font.readUInt32BE(record + 12),
    });
  }
  const gsub = tables.get('GSUB');
  const head = tables.get('head');
  if (!gsub || !head) throw new Error('GSUB ya da head tablosu yok.');

  const featureList = gsub.offset + font.readUInt16BE(gsub.offset + 6);
  const features = Array.from({ length: font.readUInt16BE(featureList) }, (_, index) => {
    const record = featureList + 2 + index * 6;
    return {
      tag: font.toString('latin1', record, record + 4),
      table: featureList + font.readUInt16BE(record + 4),
    };
  });
  const ligatures = new Set(features.filter((f) => f.tag === 'liga').map((f) => f.table));
  if (ligatures.size === 0) throw new Error('liga özelliği bulunamadı.');
  if (features.some((f) => f.tag !== 'liga' && ligatures.has(f.table))) {
    throw new Error('liga tablosu başka bir özellikle ortak; elle incelenmeli.');
  }
  // Özellik tablosu: featureParams (2 bayt), lookupIndexCount (2 bayt).
  for (const table of ligatures) font.writeUInt16BE(0, table + 2);

  font.writeUInt32BE(
    checksum(font.subarray(gsub.offset, gsub.offset + gsub.length)),
    gsub.record + 4,
  );
  const adjustment = head.offset + 8;
  font.writeUInt32BE(0, adjustment);
  font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, adjustment);
  return font;
}

mkdirSync(OUTPUT, { recursive: true });
for (const [family, files] of Object.entries(FONTS)) {
  const root = `node_modules/@expo-google-fonts/${family}`;
  for (const file of files) {
    const name = file.split('/')[1];
    writeFileSync(`${OUTPUT}/${name}.ttf`, disableLigatures(readFileSync(`${root}/${file}.ttf`)));
    console.log(`${OUTPUT}/${name}.ttf`);
  }
  copyFileSync(`${root}/LICENSE_FONT`, `${OUTPUT}/OFL-${family}.txt`);
}
