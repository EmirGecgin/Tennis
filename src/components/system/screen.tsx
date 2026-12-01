import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisible } from '@/hooks/use-keyboard-visible';
import { cn } from '@/lib/utils';

type ScreenProps = ViewProps & {
  scroll?: boolean;
  /** Kaydırılmayan üst alan (geri düğmesi, adım göstergesi). */
  header?: ReactNode;
  /** Altta sabit kalan alan (ana eylem); klavye açılınca üstünde kalır. */
  footer?: ReactNode;
  /** Sekme ekranlarında alt güvenli alanı sekme çubuğu karşılar. */
  inTabs?: boolean;
};

/** Ekran iskeleti: tema arka planı, güvenli alanlar, klavye ve standart yatay boşluk. */
export function Screen({
  scroll = false,
  header,
  footer,
  inTabs = false,
  className,
  children,
  ...props
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const bottomInset = inTabs || keyboardVisible ? 0 : insets.bottom;
  const padding = { paddingTop: 16, paddingBottom: footer ? 16 : bottomInset + 24 };
  const content = (
    <View className={cn('gap-6 px-5', !scroll && 'flex-1', className)} style={padding} {...props}>
      {children}
    </View>
  );

  // Üst güvenli alan kaydırılan içeriğin dışında kalır: içerik saatin altına girmez.
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {header}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        {scroll ? (
          <ScrollView className="flex-1" keyboardShouldPersistTaps="handled">
            {content}
          </ScrollView>
        ) : (
          content
        )}
        {footer ? (
          <View className="gap-2 px-5 pt-3" style={{ paddingBottom: bottomInset + 12 }}>
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
