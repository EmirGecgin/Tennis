import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react-native';
import { View, type ViewProps } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text, TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** Rozetler çiplerden bilerek farklı: küçük köşe yuvarlaklığı, dokunulmaz. */
const badgeVariants = cva('flex-row items-center gap-1 self-start rounded-md px-2 py-1', {
  variants: {
    tone: {
      neutral: 'bg-surface-muted',
      primary: 'bg-primary',
      accent: 'bg-accent',
      court: 'bg-court',
      success: 'bg-success/15',
      warning: 'bg-clay/20',
      danger: 'bg-danger/15',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

// Yumuşak zeminlerde kontrast için metin ana metin rengindedir; ton zeminden okunur.
const textTone: Record<BadgeTone, string> = {
  neutral: 'text-text',
  primary: 'text-on-primary',
  accent: 'text-on-accent',
  court: 'text-on-court',
  success: 'text-text',
  warning: 'text-text',
  danger: 'text-text',
};

type BadgeProps = ViewProps &
  VariantProps<typeof badgeVariants> & { label: string; icon?: LucideIcon };

function Badge({ label, icon, tone, className, ...props }: BadgeProps) {
  return (
    <TextClassContext.Provider value={textTone[tone ?? 'neutral']}>
      <View className={cn(badgeVariants({ tone }), className)} {...props}>
        {icon ? <Icon as={icon} size={13} /> : null}
        <Text variant="label">{label}</Text>
      </View>
    </TextClassContext.Provider>
  );
}

export { Badge };
export type { BadgeProps, BadgeTone };
