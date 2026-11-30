import { View } from 'react-native';

import { Button, type ButtonProps } from '@/components/ui/button';
import { CourtLines } from '@/components/ui/court-lines';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type EmptyStateProps = {
  title: string;
  description?: string;
  action?: Pick<ButtonProps, 'label' | 'onPress' | 'icon' | 'variant'>;
  className?: string;
};

/** Boş, "yakında" ve hata durumları: üstte kort çizimi, altında sola yaslı metin. */
function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <View className={cn('gap-5', className)}>
      <View className="h-36">
        <CourtLines fit="meet" opacity={0.28} />
      </View>
      <View className="gap-2">
        <Text variant="title">{title}</Text>
        {description ? <Text className="text-text-muted">{description}</Text> : null}
      </View>
      {action ? <Button containerClassName="self-start" {...action} /> : null}
    </View>
  );
}

export { EmptyState };
export type { EmptyStateProps };
