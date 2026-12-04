/** Davet kodu: 6 karakter, karışan harf ve rakamlar (0/O, 1/I/L) yok. */
export const INVITE_CODE_PATTERN = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$/;

export function normalizeInviteCode(code: string) {
  return code.trim().toUpperCase();
}

/** Boş kod geçerlidir (alan isteğe bağlı). */
export function isValidInviteCode(code: string) {
  const normalized = normalizeInviteCode(code);
  return normalized === '' || INVITE_CODE_PATTERN.test(normalized);
}
