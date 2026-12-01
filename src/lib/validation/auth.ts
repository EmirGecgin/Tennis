import { z } from 'zod';

export const CODE_LENGTH = 6;

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const codeSchema = z.string().regex(new RegExp(`^\\d{${CODE_LENGTH}}$`));
