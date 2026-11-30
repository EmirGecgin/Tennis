import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import * as React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { useThemeColors } from '@/theme';

type SheetRef = BottomSheetModal;

type SheetProps = {
  ref?: React.Ref<SheetRef>;
  title: string;
  children: React.ReactNode;
  onDismiss?: () => void;
};

function renderBackdrop(props: BottomSheetBackdropProps) {
  return <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.5} />;
}

/** İçeriğine göre boyutlanan alt sayfa. `ref.current?.present()` ile açılır. */
function Sheet({ ref, title, children, onDismiss }: SheetProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  return (
    <BottomSheetModal
      ref={ref}
      onDismiss={onDismiss}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.surface, borderRadius: 24 }}
      handleIndicatorStyle={{ backgroundColor: colors.line, width: 40 }}
    >
      <BottomSheetView>
        <View className="gap-4 px-6 pt-2" style={{ paddingBottom: insets.bottom + 24 }}>
          <Text variant="heading">{title}</Text>
          {children}
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}

export { Sheet };
export type { SheetProps, SheetRef };
