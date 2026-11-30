import { ShieldAlert, ShieldCheck, Shield, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View, type ViewProps } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { trustTier, type TrustTier } from '@/lib/trust';
import { cn } from '@/lib/utils';

const tierStyle: Record<TrustTier, { icon: LucideIcon; container: string; iconColor: string }> = {
  reliable: { icon: ShieldCheck, container: 'bg-success/15', iconColor: 'text-success' },
  standard: { icon: Shield, container: 'bg-surface-muted', iconColor: 'text-text-muted' },
  warning: { icon: ShieldAlert, container: 'bg-clay/20', iconColor: 'text-clay' },
};

type TrustBadgeProps = ViewProps & {
  score: number;
  /** Dar satırlarda yalnızca ikon ve puan; etiket ekran okuyucuda kalır. */
  compact?: boolean;
};

function TrustBadge({ score, compact = false, className, ...props }: TrustBadgeProps) {
  const { t } = useTranslation();
  const tier = trustTier(score);
  const style = tierStyle[tier];
  const label = t(`trust.${tier}`);

  return (
    <View
      accessible
      accessibilityLabel={t('trust.a11y', { score, label })}
      className={cn(
        'flex-row items-center gap-1.5 self-start rounded-md px-2 py-1',
        style.container,
        className,
      )}
      {...props}
    >
      <Icon as={style.icon} size={14} className={style.iconColor} />
      {compact ? null : (
        <Text variant="label" className="text-text">
          {label}
        </Text>
      )}
      <Text variant="numeric" className="text-[16px] leading-[18px]">
        {score}
      </Text>
    </View>
  );
}

export { TrustBadge };
