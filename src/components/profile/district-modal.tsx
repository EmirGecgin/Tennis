import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, View } from 'react-native';

import { DistrictPicker } from '@/components/profile/district-picker';
import { ScreenHeader } from '@/components/system/screen-header';

type DistrictModalProps = {
  visible: boolean;
  city: string;
  district: string;
  /** Yalnızca ilçe seçilince çağrılır; şehir tek başına değiştirilemez. */
  onSelect: (city: string, district: string) => void;
  onClose: () => void;
};

export function DistrictModal({ visible, onClose, ...props }: DistrictModalProps) {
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
          {/* Her açılışta kayıtlı şehirden başlar. */}
          {visible ? <ModalPicker onClose={onClose} {...props} /> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

function ModalPicker({ city, district, onSelect, onClose }: Omit<DistrictModalProps, 'visible'>) {
  const [browsing, setBrowsing] = React.useState(city);

  return (
    <DistrictPicker
      city={browsing}
      district={browsing === city ? district : ''}
      onCityChange={setBrowsing}
      onDistrictChange={(name) => {
        onSelect(browsing, name);
        onClose();
      }}
    />
  );
}
