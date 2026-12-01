import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { PressableScale, type PressableScaleProps } from '@/components/ui/pressable-scale';
import { Text, TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { useThemeColors, type ThemeColors } from '@/theme';

const buttonVariants = cva('flex-row items-center justify-center gap-2 rounded-button', {
  variants: {
    variant: {
      primary: 'bg-primary',
      /** Tenis topu sarısı: ekran başına en fazla 1–2 kez, en önemli eylemde. */
      accent: 'bg-accent',
      secondary: 'bg-surface-muted',
      outline: 'border border-line bg-transparent',
      ghost: 'bg-transparent active:bg-surface-muted',
      danger: 'bg-danger',
      /** Geri dönüşü olmayan eyleme götüren ikincil bağlantı. */
      ghostDanger: 'bg-transparent active:bg-surface-muted',
    },
    size: {
      sm: 'h-11 px-4',
      md: 'h-12 px-5',
      lg: 'h-14 px-6',
    },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>['variant']>;

const foreground: Record<ButtonVariant, { className: string; color: keyof ThemeColors }> = {
  primary: { className: 'text-on-primary', color: 'onPrimary' },
  accent: { className: 'text-on-accent', color: 'onAccent' },
  secondary: { className: 'text-text', color: 'text' },
  outline: { className: 'text-text', color: 'text' },
  ghost: { className: 'text-text', color: 'text' },
  danger: { className: 'text-on-danger', color: 'onDanger' },
  ghostDanger: { className: 'text-danger', color: 'danger' },
};

type ButtonProps = Omit<PressableScaleProps, 'children'> &
  VariantProps<typeof buttonVariants> & {
    label: string;
    icon?: LucideIcon;
    loading?: boolean;
    className?: string;
  };

function Button({
  label,
  icon,
  loading = false,
  disabled,
  variant,
  size,
  className,
  accessibilityLabel,
  ...props
}: ButtonProps) {
  const colors = useThemeColors();
  const tone = foreground[variant ?? 'primary'];
  const isDisabled = Boolean(disabled) || loading;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={cn(buttonVariants({ variant, size }), disabled && 'opacity-40', className)}
      {...props}
    >
      <TextClassContext.Provider value={tone.className}>
        {loading ? (
          <ActivityIndicator color={colors[tone.color]} />
        ) : (
          <>
            {icon ? <Icon as={icon} size={18} /> : null}
            <Text variant="bodyStrong" numberOfLines={1}>
              {label}
            </Text>
          </>
        )}
      </TextClassContext.Provider>
    </PressableScale>
  );
}

export { Button, buttonVariants };
export type { ButtonProps };
