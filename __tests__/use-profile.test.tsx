import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import * as api from '@/api/profile';
import { useCreateProfile, useUpdateProfile } from '@/hooks/use-profile';
import type { ProfileInput } from '@/lib/validation/profile';
import type { ProfileRow } from '@/types/domain';

jest.mock('@/api/profile', () => ({
  createProfile: jest.fn(),
  getProfile: jest.fn(),
  removeAvatar: jest.fn(async () => {}),
  updateProfile: jest.fn(),
  uploadAvatar: jest.fn(async () => 'kullanici/yeni.jpg'),
}));

const mocked = jest.mocked(api);
const values = {} as ProfileInput;
const photo = { uri: 'file:///foto.jpg', width: 10, height: 10 };
const row = (avatar: string | null) => ({ id: 'kullanici', avatar_url: avatar }) as ProfileRow;

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false, gcTime: Infinity } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

async function save(hook: typeof useCreateProfile | typeof useUpdateProfile) {
  const { result } = await renderHook(() => hook('kullanici'), { wrapper });
  let saved: ProfileRow | undefined;
  await act(async () => {
    saved = await result.current.mutateAsync({ values, photo }).catch(() => undefined);
  });
  return saved;
}

beforeEach(() => jest.clearAllMocks());

describe('profil oluşturma hatası', () => {
  beforeEach(() => mocked.createProfile.mockRejectedValue(new Error('ağ')));

  it('kayıt aslında yapılmışsa başarı sayar ve fotoğrafı silmez', async () => {
    mocked.getProfile.mockResolvedValue(row('kullanici/yeni.jpg'));
    expect(await save(useCreateProfile)).toEqual(row('kullanici/yeni.jpg'));
    expect(mocked.removeAvatar).not.toHaveBeenCalled();
  });

  it('kayıt yoksa yüklenen fotoğrafı temizler', async () => {
    mocked.getProfile.mockResolvedValue(null);
    expect(await save(useCreateProfile)).toBeUndefined();
    expect(mocked.removeAvatar).toHaveBeenCalledWith('kullanici/yeni.jpg');
  });

  it('durum öğrenilemezse fotoğrafa dokunmaz', async () => {
    mocked.getProfile.mockRejectedValue(new Error('ağ'));
    expect(await save(useCreateProfile)).toBeUndefined();
    expect(mocked.removeAvatar).not.toHaveBeenCalled();
  });
});

describe('profil güncelleme', () => {
  it('başarılıysa eski fotoğrafı siler', async () => {
    mocked.getProfile.mockResolvedValue(row('kullanici/eski.jpg'));
    mocked.updateProfile.mockResolvedValue(row('kullanici/yeni.jpg'));
    await save(useUpdateProfile);
    expect(mocked.removeAvatar).toHaveBeenCalledWith('kullanici/eski.jpg');
  });

  it('yanıt kaybolduysa kullanılan yeni fotoğrafı silmez', async () => {
    mocked.getProfile
      .mockResolvedValueOnce(row('kullanici/eski.jpg'))
      .mockResolvedValueOnce(row('kullanici/yeni.jpg'));
    mocked.updateProfile.mockRejectedValue(new Error('ağ'));
    await save(useUpdateProfile);
    expect(mocked.removeAvatar).not.toHaveBeenCalled();
  });
});
