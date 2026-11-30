import { parseEnv } from '@/lib/env';

const empty = { supabaseUrl: undefined, supabasePublishableKey: undefined, sentryDsn: undefined };

describe('parseEnv', () => {
  it('boş değerleri ayarlanmamış sayar', () => {
    expect(parseEnv({ ...empty, supabaseUrl: '  ' }).supabaseUrl).toBeUndefined();
  });

  it('hatalı adresi reddeder', () => {
    expect(() => parseEnv({ ...empty, supabaseUrl: 'supabase' })).toThrow();
  });
});
