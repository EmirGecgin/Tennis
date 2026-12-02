import { MapPin } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import MapView from 'react-native-maps';

import { Icon, Text } from '@/components/ui';
import { nearbyRegion, type Coordinates, type MapRegion } from '@/lib/geo';
import { cn } from '@/lib/utils';

type LocationPickerProps = {
  /** Haritanın açıldığı yer (konum, şehir merkezi). */
  initialRegion: MapRegion;
  value: Coordinates | null;
  onChange: (value: Coordinates) => void;
  /** Değişince harita oraya kayar (ör. "Konumumu kullan"). */
  focus?: Coordinates | null;
  error?: string;
};

/**
 * Ortada sabit bir iğne; kullanıcı haritayı kaydırır, iğnenin altındaki nokta seçilir.
 * Yalnızca kullanıcının kaydırması konum sayılır, açılış bölgesi sayılmaz; "Konumumu kullan"
 * değeri ekran doğrudan verir.
 */
export function LocationPicker({
  initialRegion,
  value,
  onChange,
  focus,
  error,
}: LocationPickerProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const mapRef = React.useRef<MapView>(null);
  const [startRegion] = React.useState(initialRegion);
  // Apple Maps kaydırmanın kullanıcıdan mı geldiğini söylemiyor (`isGesture` yalnızca Google'da):
  // haritaya dokunulduysa sonraki bölge değişimleri seçim sayılır.
  const touched = React.useRef(false);

  React.useEffect(() => {
    if (!focus) return;
    mapRef.current?.animateToRegion(nearbyRegion(focus), 300);
  }, [focus]);

  return (
    <View className="gap-2">
      <View
        className={cn(
          'h-56 overflow-hidden rounded-card border',
          error ? 'border-danger' : 'border-line',
        )}
      >
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={startRegion}
          showsPointsOfInterests={false}
          pitchEnabled={false}
          rotateEnabled={false}
          toolbarEnabled={false}
          userInterfaceStyle={colorScheme === 'dark' ? 'dark' : 'light'}
          accessibilityLabel={t('courtSuggest.location')}
          onTouchStart={() => {
            touched.current = true;
          }}
          onRegionChangeComplete={(region) => {
            if (touched.current) {
              onChange({ latitude: region.latitude, longitude: region.longitude });
            }
          }}
        />
        {/* İğnenin ucu haritanın tam ortasına denk gelir. */}
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
          style={{ paddingBottom: 32 }}
        >
          <Icon as={MapPin} size={32} className="text-primary" />
        </View>
      </View>
      {error ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {error}
        </Text>
      ) : (
        <Text variant="caption">
          {value ? t('courtSuggest.locationSet') : t('courtSuggest.locationHint')}
        </Text>
      )}
    </View>
  );
}
