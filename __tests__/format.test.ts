import { formatAmount, formatPriceRange, formatRating, initials } from '@/lib/format';

describe('initials', () => {
  it('ilk ve son adın baş harflerini alır', () => {
    expect(initials('Ayşe Nur Kaya')).toBe('AK');
  });

  it('Türkçe büyük harf kuralını uygular', () => {
    expect(initials('irem ışık')).toBe('İI');
  });

  it('tek kelime ve boş girdide çalışır', () => {
    expect(initials('  Mert ')).toBe('M');
    expect(initials('')).toBe('');
  });
});

describe('fiyat ve puan biçimi', () => {
  it('binlik ayırıcı olarak nokta kullanır', () => {
    expect(formatAmount(1500)).toBe('1.500');
    expect(formatAmount(1250000)).toBe('1.250.000');
  });

  it('tek fiyat ve aralık', () => {
    expect(formatPriceRange(900)).toBe('₺900');
    expect(formatPriceRange(900, 900)).toBe('₺900');
    expect(formatPriceRange(1500, 2200)).toBe('₺1.500–2.200');
  });

  it('puanda ondalık virgül', () => {
    expect(formatRating(4.8)).toBe('4,8');
    expect(formatRating(5)).toBe('5,0');
  });
});
