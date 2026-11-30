import { Slot } from '@rn-primitives/slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { Text as RNText, type TextStyle } from 'react-native';

import { cn } from '@/lib/utils';

/**
 * Tipografi hiyerarşisi (ROADMAP 5.7). Display/sayılar Barlow Condensed,
 * gövde Plus Jakarta Sans. Her şey varsayılan olarak sola yaslıdır.
 */
const textVariants = cva('text-text', {
  variants: {
    variant: {
      body: 'font-body text-[15px] leading-[22px]',
      bodyMedium: 'font-body-medium text-[15px] leading-[22px]',
      bodyStrong: 'font-body-semibold text-[15px] leading-[22px]',
      caption: 'font-body text-[13px] leading-[18px] text-text-muted',
      label: 'font-body-semibold text-[12px] leading-[16px] text-text-muted',
      hero: 'font-display-heavy text-[52px] leading-[52px] tracking-[-1px]',
      title: 'font-display text-[34px] leading-[36px] tracking-[-0.5px]',
      heading: 'font-display text-[24px] leading-[28px] tracking-[-0.2px]',
      subheading: 'font-body-semibold text-[17px] leading-[22px]',
      stat: 'font-display-heavy text-[40px] leading-[42px]',
      numeric: 'font-display-semibold text-[20px] leading-[24px]',
    },
  },
  defaultVariants: { variant: 'body' },
});

type TextVariant = NonNullable<VariantProps<typeof textVariants>['variant']>;

/** Tabela hissi: sayısal stillerde rakamlar eşit genişlikte. */
const TABULAR_VARIANTS: readonly TextVariant[] = ['stat', 'numeric'];
const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

const HEADING_VARIANTS: readonly TextVariant[] = ['hero', 'title', 'heading'];

/** Button, Badge gibi kapsayıcıların içindeki metin rengini belirlemesi için. */
const TextClassContext = React.createContext<string | undefined>(undefined);

type TextProps = React.ComponentProps<typeof RNText> &
  VariantProps<typeof textVariants> & { asChild?: boolean };

function Text({ className, asChild = false, variant, style, ...props }: TextProps) {
  const contextClass = React.useContext(TextClassContext);
  const Component = asChild ? Slot : RNText;
  const resolved = variant ?? 'body';

  return (
    <Component
      className={cn(textVariants({ variant: resolved }), contextClass, className)}
      style={TABULAR_VARIANTS.includes(resolved) ? [tabular, style] : style}
      accessibilityRole={HEADING_VARIANTS.includes(resolved) ? 'header' : undefined}
      {...props}
    />
  );
}

export { Text, TextClassContext, textVariants };
export type { TextProps };
