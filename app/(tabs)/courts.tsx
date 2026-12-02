import { router } from 'expo-router';
import { LocateFixed, Plus, X } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { CourtFeatureCard } from '@/components/courts/court-feature-card';
import {
  CourtFilterSheet,
  type CourtFilterSheetHandle,
} from '@/components/courts/court-filter-sheet';
import { CourtMap } from '@/components/courts/court-map';
import { CourtRow } from '@/components/courts/court-row';
import { Screen } from '@/components/system/screen';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  FilterButton,
  Icon,
  PressableScale,
  SegmentedControl,
  Skeleton,
  Text,
} from '@/components/ui';
import { useCourts } from '@/hooks/use-courts';
import { useDistricts } from '@/hooks/use-districts';
import { useLocation } from '@/hooks/use-location';
import { useProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';
import {
  countActiveFilters,
  courtDistricts,
  EMPTY_FILTERS,
  rankCourts,
  relevantOrigin,
  type CourtFilters,
} from '@/lib/court-filters';
import { cityRegion, nearbyRegion, regionForPoints } from '@/lib/geo';
import { listCities } from '@/lib/locations';

type CourtsView = 'map' | 'list';

/** Haritanın altındaki kort kartının yaklaşık yüksekliği (kenar boşluğuyla). */
const PREVIEW_HEIGHT = 96;

export default function CourtsScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const { data: profile } = useProfile(user?.id);
  const { data: allDistricts } = useDistricts();
  const location = useLocation();

  const [chosenCity, setChosenCity] = React.useState<string | null>(null);
  const city = chosenCity ?? profile?.city;
  const courtsQuery = useCourts(city);

  const [view, setView] = React.useState<CourtsView>('map');
  const [filters, setFilters] = React.useState<CourtFilters>(EMPTY_FILTERS);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [focusOnMe, setFocusOnMe] = React.useState(false);
  const [askedForLocation, setAskedForLocation] = React.useState(false);
  const sheetRef = React.useRef<CourtFilterSheetHandle>(null);

  const courts = React.useMemo(() => courtsQuery.data ?? [], [courtsQuery.data]);
  const origin = React.useMemo(
    () => relevantOrigin(courts, location.coords),
    [courts, location.coords],
  );
  const ranked = React.useMemo(
    () => rankCourts(courts, filters, origin),
    [courts, filters, origin],
  );
  const outsideCity = Boolean(location.coords) && !origin && courts.length > 0;
  const cities = React.useMemo(() => listCities(allDistricts ?? []), [allDistricts]);
  const districtOptions = React.useMemo(() => courtDistricts(courts), [courts]);

  const region = React.useMemo(() => {
    if (focusOnMe && origin) return nearbyRegion(origin);
    return (
      regionForPoints(ranked.map((court) => ({ latitude: court.lat, longitude: court.lng }))) ??
      cityRegion(city ?? '')
    );
  }, [focusOnMe, origin, ranked, city]);

  const selected = ranked.find((court) => court.id === selectedId) ?? null;

  const suggestCourt = () => router.push('/court/suggest');

  const openCourt = (id: string) => router.push({ pathname: '/court/[id]', params: { id } });

  const nearMe = async () => {
    setAskedForLocation(true);
    const coords = await location.request();
    if (coords && relevantOrigin(courts, coords)) setFocusOnMe(true);
  };

  const applyFilters = (nextCity: string, next: CourtFilters) => {
    if (nextCity !== city) setChosenCity(nextCity);
    setFilters(next);
    setSelectedId(null);
    setFocusOnMe(false);
  };

  const clearFilters = () => applyFilters(city ?? '', EMPTY_FILTERS);

  // Konum uyarısı yalnızca kullanıcı "Bana yakın" dedikten sonra görünür.
  const locationNotice = (() => {
    if (!askedForLocation) return null;
    if (location.permission === 'denied' || location.permission === 'blocked') {
      return { text: t('courts.location.denied'), settings: location.permission === 'blocked' };
    }
    if (location.problem)
      return { text: t(`courts.location.${location.problem}`), settings: false };
    if (outsideCity) return { text: t('courts.location.outsideCity', { city }), settings: false };
    return null;
  })();

  const nearMeChip = (
    <Chip
      label={t('courts.nearMe')}
      selected={focusOnMe && Boolean(origin)}
      disabled={location.locating}
      leading={
        <Icon
          as={LocateFixed}
          size={18}
          className={focusOnMe && origin ? 'text-on-primary' : 'text-text'}
        />
      }
      onPress={nearMe}
    />
  );

  const body = (() => {
    if (!city || courtsQuery.isPending) {
      return (
        <View className="flex-1 gap-3" testID="courts-loading">
          <Skeleton className="h-56 rounded-card-lg" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </View>
      );
    }
    if (courtsQuery.isError) {
      return (
        <EmptyState
          title={t('courts.error.title')}
          description={t('courts.error.description')}
          action={{ label: t('common.retry'), onPress: () => void courtsQuery.refetch() }}
        />
      );
    }
    if (courts.length === 0) {
      return (
        <EmptyState
          title={t('courts.empty.city.title')}
          description={t('courts.empty.city.description', { city })}
          action={{ label: t('courts.suggest'), icon: Plus, onPress: suggestCourt }}
        />
      );
    }
    if (ranked.length === 0) {
      return (
        <EmptyState
          title={t('courts.empty.filtered.title')}
          description={t('courts.empty.filtered.description')}
          action={{ label: t('courts.empty.filtered.action'), onPress: clearFilters }}
        />
      );
    }

    if (view === 'map') {
      return (
        <View className="-mx-5 flex-1">
          <CourtMap
            courts={ranked}
            region={region}
            selectedId={selectedId}
            onSelect={setSelectedId}
            showsUserLocation={location.permission === 'granted'}
            bottomInset={selected ? PREVIEW_HEIGHT : 0}
          />
          <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 gap-3 p-4">
            <View pointerEvents="box-none" className="items-end">
              {nearMeChip}
            </View>
            {selected ? (
              <Card padded={false} className="flex-row items-center pl-4">
                <View className="flex-1">
                  <CourtRow
                    court={selected}
                    divider={false}
                    onPress={() => openCourt(selected.id)}
                  />
                </View>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={t('courts.closePreview')}
                  onPress={() => setSelectedId(null)}
                  className="h-11 w-11 items-center justify-center"
                >
                  <Icon as={X} size={20} className="text-text-muted" />
                </PressableScale>
              </Card>
            ) : null}
          </View>
        </View>
      );
    }

    const [first, ...rest] = ranked;
    return (
      <FlatList
        className="-mx-5"
        contentContainerClassName="px-5 pb-6"
        data={rest}
        keyExtractor={(court) => court.id}
        ListHeaderComponent={
          <View className="gap-4 pb-2">
            <View className="items-start">{nearMeChip}</View>
            {first ? <CourtFeatureCard court={first} onPress={() => openCourt(first.id)} /> : null}
          </View>
        }
        ListFooterComponent={
          <View className="items-start gap-3 pt-8">
            <Text variant="caption">{t('courts.suggestPrompt')}</Text>
            <Button
              variant="outline"
              size="sm"
              icon={Plus}
              label={t('courts.suggest')}
              onPress={suggestCourt}
            />
          </View>
        }
        renderItem={({ item, index }) => (
          <CourtRow
            court={item}
            divider={index < rest.length - 1}
            onPress={() => openCourt(item.id)}
          />
        )}
      />
    );
  })();

  return (
    <Screen inTabs className="gap-4" style={{ paddingTop: 16, paddingBottom: 0 }}>
      <View className="flex-row items-end justify-between gap-4">
        <View className="flex-1">
          <Text variant="title">{t('courts.title')}</Text>
          {city ? (
            <Text variant="caption">
              {courtsQuery.isSuccess
                ? `${city} · ${t('courts.courtCount', { count: ranked.length })}`
                : city}
            </Text>
          ) : null}
        </View>
        <View className="flex-row gap-2">
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('courts.suggest')}
            onPress={suggestCourt}
            className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface"
          >
            <Icon as={Plus} size={20} />
          </PressableScale>
          <FilterButton
            count={countActiveFilters(filters)}
            label={t('courts.filters')}
            activeLabel={t('courts.filtersA11y', { count: countActiveFilters(filters) })}
            onPress={() => sheetRef.current?.present()}
          />
        </View>
      </View>

      <SegmentedControl
        segments={[
          { value: 'map', label: t('courts.view.map') },
          { value: 'list', label: t('courts.view.list') },
        ]}
        value={view}
        onChange={setView}
      />

      {locationNotice ? (
        <View className="flex-row items-center gap-3">
          <Text variant="caption" className="flex-1">
            {locationNotice.text}
          </Text>
          {locationNotice.settings ? (
            <Button
              size="sm"
              variant="outline"
              label={t('courts.location.openSettings')}
              onPress={location.openSettings}
            />
          ) : null}
        </View>
      ) : null}

      {body}

      {city ? (
        <CourtFilterSheet
          ref={sheetRef}
          city={city}
          cities={cities}
          districts={districtOptions}
          courts={courts}
          filters={filters}
          onApply={applyFilters}
        />
      ) : null}
    </Screen>
  );
}
