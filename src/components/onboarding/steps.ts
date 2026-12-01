import type { ProfileFormValues } from '@/lib/validation/profile';

export const STEPS = [
  { key: 'name', fields: ['fullName'] },
  { key: 'photo', fields: [] },
  { key: 'district', fields: ['city', 'district'] },
  { key: 'level', fields: ['selfLevel'] },
  { key: 'plays', fields: ['playsSingles', 'playsDoubles'] },
  { key: 'availability', fields: [] },
  { key: 'role', fields: ['role'] },
] as const satisfies readonly { key: string; fields: readonly (keyof ProfileFormValues)[] }[];

export type StepKey = (typeof STEPS)[number]['key'];

/** Hatalı ilk alanın bulunduğu adım; gönderimde kullanıcı oraya döndürülür. */
export function firstInvalidStep(fields: readonly string[]): number {
  const index = STEPS.findIndex((step) => step.fields.some((field) => fields.includes(field)));
  return index === -1 ? 0 : index;
}
