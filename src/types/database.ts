/**
 * Bu dosya `npm run db:types` ile veritabanından üretilir; elle düzenleme.
 * Faz 0'da tablo yok, o yüzden şema boş.
 */
export type Database = {
  public: {
    Tables: Record<never, never>;
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
