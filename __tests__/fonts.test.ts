/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const directory = join(__dirname, '../assets/fonts');
const fonts = readdirSync(directory).filter((name) => name.endsWith('.ttf'));

/** `liga` özelliğinin bağlandığı toplam kural sayısı. */
function ligatureLookups(file: string): number {
  const data = readFileSync(join(directory, file));
  let gsub = 0;
  for (let index = 0; index < data.readUInt16BE(4); index += 1) {
    const record = 12 + index * 16;
    if (data.toString('latin1', record, record + 4) === 'GSUB') {
      gsub = data.readUInt32BE(record + 8);
    }
  }
  const list = gsub + data.readUInt16BE(gsub + 6);
  let total = 0;
  for (let index = 0; index < data.readUInt16BE(list); index += 1) {
    const record = list + 2 + index * 6;
    if (data.toString('latin1', record, record + 4) !== 'liga') continue;
    total += data.readUInt16BE(list + data.readUInt16BE(record + 4) + 2);
  }
  return total;
}

describe('yazı tipleri', () => {
  it('altı ağırlık da hazır', () => {
    expect(fonts).toHaveLength(6);
  });

  // "fi" birleşimi Türkçede "fı" gibi okunur; `npm run fonts` bunu kapatır.
  it.each(fonts)('%s içinde ligatür kapalı', (file) => {
    expect(ligatureLookups(file)).toBe(0);
  });
});
