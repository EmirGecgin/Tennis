import { parseAvailability } from '@/lib/availability';
import { ISTANBUL_DISTRICTS } from '@/lib/districts';
import type { ProfileFormValues } from '@/lib/validation/profile';
import type { ProfileRow } from '@/types/domain';

/** Kayıtlı profili düzenleme formunun başlangıç değerlerine çevirir. */
export function toFormValues(profile: ProfileRow): ProfileFormValues {
  return {
    fullName: profile.full_name,
    bio: profile.bio ?? '',
    // Veritabanı yalnızca bu listedeki ilçeleri kabul eder.
    district: ISTANBUL_DISTRICTS.find(
      (name) => name === profile.district,
    ) as ProfileFormValues['district'],
    selfLevel: profile.self_level,
    playsSingles: profile.plays_singles,
    playsDoubles: profile.plays_doubles,
    availability: parseAvailability(profile.availability),
    // Admin rolü formdan değiştirilemez; değer yalnızca formu geçerli tutar.
    role: profile.role === 'coach' ? 'coach' : 'player',
  };
}
