import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { surfaceColorClass } from '@/components/ui';
import type { RankedCourt } from '@/lib/court-filters';
import type { MapRegion } from '@/lib/geo';
import { cn } from '@/lib/utils';

type CourtMapProps = {
  courts: readonly RankedCourt[];
  /** Değişince harita bu bölgeye kayar. */
  region: MapRegion;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  showsUserLocation: boolean;
  /** Haritanın altını örten kartın yüksekliği: Apple Maps yazısı görünür kalsın. */
  bottomInset?: number;
};

const ANIMATION_MS = 350;

/** Zeminin rengini taşıyan nokta (`primarySurface`). Seçilince büyür. */
function CourtPin({ court, selected }: { court: RankedCourt; selected: boolean }) {
  return (
    <View
      className={cn(
        'items-center justify-center rounded-full border-2 border-surface',
        selected ? 'h-9 w-9' : 'h-7 w-7',
        surfaceColorClass[court.primarySurface],
      )}
    >
      {/* Bekleyen öneri içi boş görünür. */}
      {!court.is_verified ? <View className="h-3 w-3 rounded-full bg-surface" /> : null}
    </View>
  );
}

export function CourtMap({
  courts,
  region,
  selectedId,
  onSelect,
  showsUserLocation,
  bottomInset = 0,
}: CourtMapProps) {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const mapRef = React.useRef<MapView>(null);
  const [initialRegion] = React.useState(region);

  const { latitude, longitude, latitudeDelta, longitudeDelta } = region;
  React.useEffect(() => {
    mapRef.current?.animateToRegion(
      { latitude, longitude, latitudeDelta, longitudeDelta },
      ANIMATION_MS,
    );
  }, [latitude, longitude, latitudeDelta, longitudeDelta]);

  return (
    <MapView
      ref={mapRef}
      style={{ flex: 1 }}
      initialRegion={initialRegion}
      showsUserLocation={showsUserLocation}
      mapPadding={{ top: 0, right: 0, bottom: bottomInset, left: 0 }}
      showsMyLocationButton={false}
      showsPointsOfInterests={false}
      pitchEnabled={false}
      toolbarEnabled={false}
      userInterfaceStyle={colorScheme === 'dark' ? 'dark' : 'light'}
      accessibilityLabel={t('courts.mapA11y')}
      onPress={() => onSelect(null)}
    >
      {courts.map((court) => {
        const selected = court.id === selectedId;
        return (
          <Marker
            // Seçim değişince işaret yeniden çizilsin; aksi halde görüntüsü önbellekte kalır.
            key={`${court.id}-${selected ? 'on' : 'off'}`}
            identifier={court.id}
            coordinate={{ latitude: court.lat, longitude: court.lng }}
            tracksViewChanges={false}
            zIndex={selected ? 2 : 1}
            accessibilityLabel={t('courts.pinA11y', { name: court.name, district: court.district })}
            onPress={(event) => {
              event.stopPropagation();
              onSelect(court.id);
            }}
          >
            <CourtPin court={court} selected={selected} />
          </Marker>
        );
      })}
    </MapView>
  );
}
