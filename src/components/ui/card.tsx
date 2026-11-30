import { cva, type VariantProps } from 'class-variance-authority';
import { View, type ViewProps } from 'react-native';

import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** Gölge yok: ayrım katman farkı ve 1px çizgiyle yapılır (ROADMAP 5.3). */
const cardVariants = cva('overflow-hidden', {
  variants: {
    variant: {
      /** Küçük kart. */
      surface: 'rounded-card border border-line bg-surface',
      /** Listede öne çıkan büyük kart. */
      feature: 'rounded-card-lg border border-line bg-surface',
      /** Kort yeşili panel. */
      court: 'rounded-card-lg bg-court',
    },
    padded: { true: 'p-4', false: '' },
  },
  defaultVariants: { variant: 'surface', padded: true },
});

type CardProps = ViewProps & VariantProps<typeof cardVariants>;

function Card({ className, variant, padded, ...props }: CardProps) {
  return (
    <TextClassContext.Provider value={variant === 'court' ? 'text-on-court' : undefined}>
      <View className={cn(cardVariants({ variant, padded }), className)} {...props} />
    </TextClassContext.Provider>
  );
}

export { Card };
export type { CardProps };
