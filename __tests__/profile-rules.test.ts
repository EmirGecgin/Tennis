/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import tr from '@/i18n/tr.json';
import { countSlots, hasSlot, parseAvailability, toggleSlot } from '@/lib/availability';
import { foldTurkish, ISTANBUL_DISTRICTS, searchDistricts } from '@/lib/districts';
import { squareCrop } from '@/lib/image';
import { toFormValues } from '@/lib/profile-form';
import {
  PROFILE_ERROR_KEYS,
  profileFormSchema,
  type ProfileFormValues,
} from '@/lib/validation/profile';
import type { ProfileRow } from '@/types/domain';

const valid: ProfileFormValues = {
  fullName: 'Elif Şahin',
  bio: '',
  district: 'Kadıköy',
  selfLevel: 'intermediate',
  playsSingles: true,
  playsDoubles: false,
  availability: { tue: ['evening'] },
  role: 'player',
};

const errorsFor = (input: unknown) => {
  const result = profileFormSchema.safeParse(input);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]));
};

describe('profil formu kuralları', () => {
  it('geçerli veriyi kabul eder ve boşlukları kırpar', () => {
    expect(profileFormSchema.parse({ ...valid, fullName: '  Elif Şahin  ' }).fullName).toBe(
      'Elif Şahin',
    );
  });

  it.each([
    [{ fullName: ' a ' }, 'fullName', 'nameShort'],
    [{ fullName: 'a'.repeat(61) }, 'fullName', 'nameLong'],
    [{ bio: 'a'.repeat(281) }, 'bio', 'bioLong'],
    [{ district: 'Çankaya' }, 'district', 'districtRequired'],
    [{ selfLevel: undefined }, 'selfLevel', 'levelRequired'],
    [{ playsSingles: false }, 'playsSingles', 'playRequired'],
    [{ role: 'admin' }, 'role', 'roleRequired'],
  ])('%j reddedilir', (change, field, message) => {
    expect(errorsFor({ ...valid, ...change })[field]).toBe(message);
  });

  it('diğer alanlar boşken de oyun tipi denetlenir (onboarding ara adımı)', () => {
    const errors = errorsFor({ fullName: 'Elif', playsSingles: false, playsDoubles: false });
    expect(errors.playsSingles).toBe('playRequired');
  });

  it('her hata anahtarının Türkçe metni var', () => {
    for (const key of PROFILE_ERROR_KEYS) {
      expect(tr.profileForm.errors[key]).toBeTruthy();
    }
  });

  it('kayıtlı profili forma çevirir; admin rolü seçilebilir role düşer', () => {
    const row = {
      full_name: 'Kerem Öztürk',
      bio: null,
      district: 'Beşiktaş',
      self_level: 'advanced',
      plays_singles: false,
      plays_doubles: true,
      availability: { sat: ['morning'] },
      role: 'admin',
    } as unknown as ProfileRow;
    expect(profileFormSchema.safeParse(toFormValues(row)).success).toBe(true);
    expect(toFormValues(row)).toMatchObject({ bio: '', role: 'player', district: 'Beşiktaş' });
  });
});

describe('ilçeler', () => {
  it('veritabanı kısıtındaki listeyle birebir aynı', () => {
    const sql = readFileSync(
      join(__dirname, '../supabase/migrations/20261201090000_profiles.sql'),
      'utf8',
    );
    const list = sql.match(/district in \(([\s\S]*?)\)\s*\n\s*\)/)?.[1] ?? '';
    const inDatabase = [...list.matchAll(/'([^']+)'/g)].map((match) => match[1]);
    expect(inDatabase).toEqual([...ISTANBUL_DISTRICTS]);
    expect(inDatabase).toHaveLength(39);
  });

  it('aksan ve büyük/küçük harften bağımsız arar', () => {
    expect(foldTurkish('IŞIK İĞNE')).toBe('isik igne');
    expect(searchDistricts('kadikoy')).toEqual(['Kadıköy']);
    expect(searchDistricts('ŞİŞLİ')).toEqual(['Şişli']);
    expect(searchDistricts('')).toHaveLength(39);
    expect(searchDistricts('ankara')).toEqual([]);
  });

  it('baştan eşleşenleri öne alır', () => {
    expect(searchDistricts('kar')[0]).toBe('Kartal');
  });
});

describe('müsaitlik', () => {
  it('dilim ekler, sırayı korur ve boş günü siler', () => {
    const evening = toggleSlot({}, 'mon', 'evening');
    const both = toggleSlot(evening, 'mon', 'morning');
    expect(both).toEqual({ mon: ['morning', 'evening'] });
    expect(hasSlot(both, 'mon', 'morning')).toBe(true);
    expect(countSlots(both)).toBe(2);
    expect(toggleSlot(evening, 'mon', 'evening')).toEqual({});
  });

  it('beklenmeyen veritabanı değerini boş sayar', () => {
    expect(parseAvailability({ mon: ['night'] })).toEqual({});
    expect(parseAvailability(null)).toEqual({});
    expect(parseAvailability({ sun: ['afternoon'] })).toEqual({ sun: ['afternoon'] });
  });
});

describe('fotoğraf kırpma', () => {
  it('ortadan kare alır', () => {
    expect(squareCrop(4000, 3000)).toEqual({ originX: 500, originY: 0, width: 3000, height: 3000 });
    expect(squareCrop(1000, 1500)).toEqual({ originX: 0, originY: 250, width: 1000, height: 1000 });
  });

  it('kare ya da ölçüsü bilinmeyen görseli kırpmaz', () => {
    expect(squareCrop(800, 800)).toBeUndefined();
    expect(squareCrop(0, 0)).toBeUndefined();
  });
});
