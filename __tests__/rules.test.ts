import { leadingSide } from '@/lib/score';
import { trustTier } from '@/lib/trust';
import { cn } from '@/lib/utils';

describe('trustTier', () => {
  it.each([
    [100, 'reliable'],
    [90, 'reliable'],
    [89, 'standard'],
    [60, 'standard'],
    [59, 'warning'],
  ] as const)('%i puan → %s', (score, tier) => {
    expect(trustTier(score)).toBe(tier);
  });
});

describe('leadingSide', () => {
  it('set sayısına bakar, toplam oyuna değil', () => {
    expect(
      leadingSide([
        { a: 0, b: 6 },
        { a: 7, b: 6 },
        { a: 7, b: 5 },
      ]),
    ).toBe('a');
  });

  it('eşitlikte veya set yokken taraf döndürmez', () => {
    expect(
      leadingSide([
        { a: 6, b: 4 },
        { a: 4, b: 6 },
      ]),
    ).toBeNull();
    expect(leadingSide([])).toBeNull();
  });
});

describe('cn', () => {
  it('özel font ailesi ile metin rengini birbirine karıştırmaz', () => {
    expect(cn('font-body text-text', 'font-display text-on-court')).toBe(
      'font-display text-on-court',
    );
  });

  it('yazı boyutu rengi ezmez', () => {
    expect(cn('text-text', 'text-[16px]')).toBe('text-text text-[16px]');
  });
});
