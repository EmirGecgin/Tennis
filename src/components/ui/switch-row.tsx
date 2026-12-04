import { Switch, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { useThemeColors } from '@/theme';

type SwitchRowProps = {
  title: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  divider?: boolean;
};

/** Başlık, açıklama ve sağda aç/kapa anahtarı. Satırın tamamı tek erişilebilir öğedir. */
function SwitchRow({
  title,
  description,
  value,
  onValueChange,
  disabled = false,
  divider = true,
}: SwitchRowProps) {
  const colors = useThemeColors();
  return (
    <View
      accessible
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={description}
      accessibilityState={{ checked: value, disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => {
        if (!disabled) onValueChange(!value);
      }}
      className={cn('min-h-14 flex-row items-center gap-3 py-3', divider && 'border-b border-line')}
    >
      <View className="flex-1 gap-0.5">
        <Text variant="bodyStrong">{title}</Text>
        {description ? <Text variant="caption">{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.line, true: colors.primary }}
        thumbColor={colors.surface}
        ios_backgroundColor={colors.line}
        importantForAccessibility="no-hide-descendants"
      />
    </View>
  );
}

export { SwitchRow };
