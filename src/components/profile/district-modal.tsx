import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, View } from 'react-native';

import { DistrictPicker } from '@/components/profile/district-picker';
import { ScreenHeader } from '@/components/system/screen-header';
import type { District } from '@/lib/districts';

type DistrictModalProps = {
  visible: boolean;
  value: District | undefined;
  onChange: (district: District) => void;
  onClose: () => void;
};

export function DistrictModal({ visible, value, onChange, onClose }: DistrictModalProps) {
  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-background pt-4">
        <ScreenHeader title={t('profileForm.districtPick')} onBack={onClose} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16 }}
        >
          <DistrictPicker
            value={value}
            onChange={(district) => {
              onChange(district);
              onClose();
            }}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}
