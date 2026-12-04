import { firstInvalidStep, STEPS } from '@/components/onboarding/steps';
import tr from '@/i18n/tr.json';
import { authErrorKey } from '@/lib/auth-errors';
import { parseAuthCallback } from '@/lib/oauth';
import { entryState } from '@/lib/entry-state';
import { codeSchema, emailSchema } from '@/lib/validation/auth';

describe('giriş durumu', () => {
  const base = {
    sessionReady: true,
    signedIn: true,
    profile: undefined,
    profileFailed: false,
    now: new Date('2026-12-04T12:00:00Z'),
  };

  it.each([
    [{ sessionReady: false }, 'loading'],
    [{ signedIn: false }, 'signedOut'],
    [{}, 'loading'],
    [{ profile: null }, 'onboarding'],
    [{ profile: {} }, 'member'],
    [{ profileFailed: true }, 'error'],
    // Eldeki profil, arka plandaki yenileme hatasından etkilenmez.
    [{ profile: {}, profileFailed: true }, 'member'],
    // Askı yalnızca bitiş gelecekteyse geçerli.
    [{ profile: { suspended_until: '2026-12-05T00:00:00Z' } }, 'suspended'],
    [{ profile: { suspended_until: '2026-12-03T00:00:00Z' } }, 'member'],
    [{ profile: { suspended_until: null } }, 'member'],
  ])('%j → %s', (change, expected) => {
    expect(entryState({ ...base, ...change })).toBe(expected);
  });
});

describe('giriş girdileri', () => {
  it('e-postayı kırpıp küçültür', () => {
    expect(emailSchema.parse('  Elif@Test.COM ')).toBe('elif@test.com');
    expect(emailSchema.safeParse('elif@').success).toBe(false);
  });

  it('yalnızca 6 haneli kodu kabul eder', () => {
    expect(codeSchema.safeParse('012345').success).toBe(true);
    expect(codeSchema.safeParse('12345').success).toBe(false);
    expect(codeSchema.safeParse('12345a').success).toBe(false);
  });
});

describe('giriş hataları', () => {
  it.each([
    [{ code: 'otp_expired', status: 403 }, 'invalidCode'],
    [{ code: 'over_email_send_rate_limit', status: 429 }, 'rateLimited'],
    [{ status: 429 }, 'rateLimited'],
    [{ code: 'email_address_not_authorized' }, 'emailNotAllowed'],
    [{ name: 'AuthRetryableFetchError', status: 0 }, 'network'],
    [new Error('beklenmeyen'), 'generic'],
    [null, 'generic'],
  ] as const)('%j → %s', (error, key) => {
    expect(authErrorKey(error)).toBe(key);
    expect(tr.auth.errors[key]).toBeTruthy();
  });
});

describe('onboarding adımları', () => {
  it('her adımın başlığı var', () => {
    for (const step of STEPS) expect(tr.onboarding[step.key].title).toBeTruthy();
  });

  it('gönderimde hatalı ilk adıma döner', () => {
    expect(firstInvalidStep(['role', 'district'])).toBe(2);
    expect(firstInvalidStep(['city'])).toBe(2);
    expect(firstInvalidStep(['playsSingles'])).toBe(4);
    expect(firstInvalidStep([])).toBe(0);
  });
});

describe('Google dönüş adresi', () => {
  const base = 'tennisapp://auth/callback';

  it('sorgudaki kodu okur', () => {
    expect(parseAuthCallback(`${base}?code=abc123`)).toEqual({ kind: 'code', code: 'abc123' });
  });

  it('parçadaki hatayı okur ve açıklamayı öne alır', () => {
    expect(
      parseAuthCallback(`${base}#error=access_denied&error_description=Kullanici+reddetti`),
    ).toEqual({ kind: 'error', message: 'Kullanici reddetti' });
  });

  it('sorgudaki hata koddan önce gelir', () => {
    expect(parseAuthCallback(`${base}?error=server_error&code=x`)).toEqual({
      kind: 'error',
      message: 'server_error',
    });
  });

  it('kod ya da hata yoksa "none" döner', () => {
    expect(parseAuthCallback(base)).toEqual({ kind: 'none' });
    expect(parseAuthCallback(`${base}?foo=bar#baz=1`)).toEqual({ kind: 'none' });
  });
});
