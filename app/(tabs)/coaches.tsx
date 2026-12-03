import { router } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, useWindowDimensions, View } from 'react-native';

import {
  CoachFilterSheet,
  type CoachFilterSheetHandle,
} from '@/components/coaches/coach-filter-sheet';
import { CoachListCard } from '@/components/coaches/coach-list-card';
import { Screen } from '@/components/system/screen';
import { EmptyState, FilterButton, Skeleton, Text } from '@/components/ui';
import { useCoaches } from '@/hooks/use-coaches';
import { useProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';
import {
  coachDistricts,
  countCoachFilters,
  EMPTY_COACH_FILTERS,
  isActiveListing,
  isFeatured,
  rankCoaches,
  type CoachFilters,
} from '@/lib/coach-filters';

export default function CoachesScreen() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const user = useUser();
  const { data: me } = useProfile(user?.id);
  const coachesQuery = useCoaches(me?.city);
  const [filters, setFilters] = React.useState<CoachFilters>(EMPTY_COACH_FILTERS);
  const sheetRef = React.useRef<CoachFilterSheetHandle>(null);

  const coaches = React.useMemo(() => coachesQuery.data ?? [], [coachesQuery.data]);
  const active = React.useMemo(() => coaches.filter((coach) => isActiveListing(coach)), [coaches]);
  const ranked = React.useMemo(() => rankCoaches(coaches, filters), [coaches, filters]);
  const districts = React.useMemo(() => coachDistricts(active), [active]);
  const activeFilters = countCoachFilters(filters);
  const openCoach = (id: string) => router.push({ pathname: '/coach/[id]', params: { id } });

  // Filtre yokken öne çıkanlar üstte yatay şeritte, liste geri kalanını gösterir.
  const featured = activeFilters === 0 ? ranked.filter((coach) => isFeatured(coach)) : [];
  const list = featured.length > 0 ? ranked.filter((coach) => !isFeatured(coach)) : ranked;

  const header = (
    <View className="flex-row items-end justify-between gap-4">
      <View className="flex-1">
        <Text variant="title">{t('coaches.title')}</Text>
        {me && coachesQuery.isSuccess ? (
          <Text variant="caption">
            {t('coaches.summary', { city: me.city, count: ranked.length })}
          </Text>
        ) : null}
      </View>
      <FilterButton
        count={activeFilters}
        label={t('coaches.filters')}
        activeLabel={t('coaches.filtersA11y', { count: activeFilters })}
        onPress={() => sheetRef.current?.present()}
      />
    </View>
  );

  const body = (() => {
    if (!me || coachesQuery.isPending) {
      return (
        <View className="gap-4" testID="coaches-loading">
          <Skeleton className="h-72 rounded-card-lg" />
          <Skeleton className="h-72 rounded-card-lg" />
        </View>
      );
    }
    if (coachesQuery.isError) {
      return (
        <EmptyState
          title={t('coaches.error.title')}
          description={t('coaches.error.description')}
          action={{ label: t('common.retry'), onPress: () => void coachesQuery.refetch() }}
        />
      );
    }
    if (active.length === 0) {
      return (
        <EmptyState
          title={t('coaches.empty.city.title')}
          description={t('coaches.empty.city.description', { city: me.city })}
        />
      );
    }
    if (ranked.length === 0) {
      return (
        <EmptyState
          title={t('coaches.empty.filtered.title')}
          description={t('coaches.empty.filtered.description')}
          action={{
            label: t('coaches.empty.filtered.action'),
            onPress: () => setFilters(EMPTY_COACH_FILTERS),
          }}
        />
      );
    }

    return (
      <FlatList
        className="-mx-5"
        contentContainerClassName="gap-4 px-5 pb-6"
        data={list}
        keyExtractor={(item) => item.user_id}
        ListHeaderComponent={
          featured.length > 0 ? (
            <View className="gap-3 pb-2">
              <Text variant="heading">{t('coaches.featured')}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="-mx-5"
                contentContainerClassName="gap-3 px-5"
              >
                {featured.map((coach) => (
                  <View key={coach.user_id} style={{ width: Math.min(width * 0.82, 360) }}>
                    <CoachListCard coach={coach} onPress={() => openCoach(coach.user_id)} />
                  </View>
                ))}
              </ScrollView>
              {list.length > 0 ? (
                <Text variant="heading" className="pt-4">
                  {t('coaches.all')}
                </Text>
              ) : null}
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <CoachListCard coach={item} onPress={() => openCoach(item.user_id)} />
        )}
      />
    );
  })();

  return (
    <Screen inTabs className="gap-4" style={{ paddingTop: 16, paddingBottom: 0 }}>
      {header}
      {body}
      <CoachFilterSheet
        ref={sheetRef}
        filters={filters}
        districts={districts}
        countFor={(draft) => rankCoaches(coaches, draft).length}
        onApply={setFilters}
      />
    </Screen>
  );
}
