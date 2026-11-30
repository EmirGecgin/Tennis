/**
 * Yalnızca geliştirme modundaki UI kataloğu için ÖRNEK veriler.
 * Kişiler hayalidir; gerçek uygulamada kullanılmaz.
 */
import type { CourtSurface, SetScore } from '@/types/domain';

export const featuredPlayer = {
  name: 'Elif Şahin',
  district: 'Kadıköy',
  level: 'intermediate',
  elo: 1264,
  trustScore: 96,
  availability: 'Salı ve perşembe akşamı',
} as const;

export const compactPlayers = [
  {
    name: 'Kerem Öztürk',
    district: 'Beşiktaş',
    level: 'advanced',
    elo: 1438,
    trustScore: 82,
    availability: 'Hafta sonu',
  },
  {
    name: 'İrem Yıldız',
    district: 'Ataşehir',
    level: 'beginner',
    elo: 1012,
    trustScore: 55,
    availability: 'Bu akşam',
  },
] as const;

export const matchScore: { playerA: string; playerB: string; sets: SetScore[] } = {
  playerA: 'Elif Şahin',
  playerB: 'Selin Aydın',
  sets: [
    { a: 6, b: 4 },
    { a: 6, b: 7, tiebreak: { a: 5, b: 7 } },
    { a: 6, b: 2 },
  ],
};

export const matchCaption = 'Örnek Kort, Maçka · 28 Kasım';

export const coach = {
  name: 'Burak Demir',
  headline: 'Yetişkinlere sıfırdan tenis ve servis çalışması',
  districts: ['Sarıyer', 'Şişli'],
  priceMin: 1500,
  priceMax: 2200,
  ratingAvg: 4.8,
  ratingCount: 27,
};

export const surfaces: readonly CourtSurface[] = ['hard', 'clay', 'grass', 'carpet'];
