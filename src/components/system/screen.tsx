import { ScrollView, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';

type ScreenProps = ViewProps & { scroll?: boolean };

/** Ekran iskeleti: tema arka planı, güvenli alanlar ve standart yatay boşluk. */
export function Screen({ scroll = false, className, children, ...props }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 };
  const content = (
    <View className={cn('gap-6 px-5', !scroll && 'flex-1', className)} style={padding} {...props}>
      {children}
    </View>
  );

  if (!scroll) return <View className="flex-1 bg-background">{content}</View>;

  return (
    <ScrollView className="flex-1 bg-background" keyboardShouldPersistTaps="handled">
      {content}
    </ScrollView>
  );
}
