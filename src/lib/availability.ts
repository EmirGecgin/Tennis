import { z } from 'zod';

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
/** Sabah 07–12, öğle 12–17, akşam 17–23. */
export const SLOTS = ['morning', 'afternoon', 'evening'] as const;

export type Day = (typeof DAYS)[number];
export type Slot = (typeof SLOTS)[number];

/** Veritabanındaki `profiles.availability` biçimi. Boş günler yazılmaz. */
export type Availability = Partial<Record<Day, Slot[]>>;

export const availabilitySchema = z.partialRecord(z.enum(DAYS), z.array(z.enum(SLOTS)));

/** Veritabanından gelen JSON'u güvenle okur; beklenmeyen biçim boş sayılır. */
export function parseAvailability(value: unknown): Availability {
  const result = availabilitySchema.safeParse(value);
  return result.success ? result.data : {};
}

export function hasSlot(value: Availability, day: Day, slot: Slot): boolean {
  return value[day]?.includes(slot) ?? false;
}

/** Saat dilimini ekler ya da çıkarır; dilimler her zaman aynı sırada tutulur. */
export function toggleSlot(value: Availability, day: Day, slot: Slot): Availability {
  const selected = hasSlot(value, day, slot);
  const slots = SLOTS.filter((item) => (item === slot ? !selected : hasSlot(value, day, item)));
  const next: Availability = { ...value };
  if (slots.length > 0) next[day] = slots;
  else delete next[day];
  return next;
}

export function countSlots(value: Availability): number {
  return DAYS.reduce((total, day) => total + (value[day]?.length ?? 0), 0);
}
