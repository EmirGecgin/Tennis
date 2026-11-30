import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-family': [
        { font: ['display', 'display-semibold', 'display-heavy'] },
        { font: ['body', 'body-medium', 'body-semibold'] },
      ],
      rounded: [{ rounded: ['card-lg', 'card', 'button'] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
