import { router } from 'expo-router';
import { Bell } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import {
  DiscoverFilterSheet,
  type DiscoverFilterSheetHandle,
} from '@/components/players/discover-filter-sheet';
import { PlayerRow } from '@/components/players/player-row';
import { TonightStrip } from '@/components/players/tonight-strip';
import { Screen } from '@/components/system/screen';
import { EmptyState, FilterButton, IconButton, Skeleton, Text } from '@/components/ui';
import { useUnreadNotificationCount } from '@/hooks/use-notifications';
import { usePlayers } from '@/hooks/use-players';
import { useProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';
import {
  countDiscoverFilters,
  EMPTY_DISCOVER_FILTERS,
  freeTonight,
  playerDistricts,
  rankPlayers,
  sharesPlayType,
  type DiscoverFilters,
} from '@/lib/matchmaking';

export default function DiscoverScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const { data: me } = useProfile(user?.id);
  const playersQuery = usePlayers(me?.city, user?.id);
  const [filters, setFilters] = React.useState<DiscoverFilters>(EMPTY_DISCOVER_FILTERS);
  const sheetRef = React.useRef<DiscoverFilterSheetHandle>(null);
  const unread = useUnreadNotificationCount(Boolean(user)).data ?? 0;

  const players = React.useMemo(() => playersQuery.data ?? [], [playersQuery.data]);
  // Oyun türü ortak olanlar: filtre sayıları ve ilçe listesi bunlardan hesaplanır.
  const eligible = React.useMemo(
    () => (me ? players.filter((player) => sharesPlayType(me, player)) : []),
    [me, players],
  );
  const ranked = React.useMemo(
    () => (me ? rankPlayers(me, players, filters) : []),
    [me, players, filters],
  );
  const tonight = React.useMemo(
    () => (me ? freeTonight(rankPlayers(me, players, EMPTY_DISCOVER_FILTERS)) : []),
    [me, players],
  );
  const districts = React.useMemo(() => playerDistricts(eligible), [eligible]);

  const openPlayer = (id: string) => router.push({ pathname: '/player/[id]', params: { id } });
  const activeFilters = countDiscoverFilters(filters);

  const header = (
    <View className="flex-row items-end justify-between gap-4">
      <View className="flex-1">
        <Text variant="title">{t('discover.title')}</Text>
        {me && playersQuery.isSuccess ? (
          <Text variant="caption">
            {t('discover.summary', { city: me.city, count: ranked.length })}
          </Text>
        ) : null}
      </View>
      <View className="flex-row gap-2">
        <IconButton
          icon={Bell}
          count={unread}
          label={t('notifications.bellA11y')}
          activeLabel={t('notifications.bellUnreadA11y', { count: unread })}
          onPress={() => router.push('/notifications')}
        />
        <FilterButton
          count={activeFilters}
          label={t('discover.filters')}
          activeLabel={t('discover.filtersA11y', { count: activeFilters })}
          onPress={() => sheetRef.current?.present()}
        />
      </View>
    </View>
  );

  const body = (() => {
    if (!me || playersQuery.isPending) {
      return (
        <View className="gap-3" testID="discover-loading">
          <Skeleton className="h-24" />
          <Skeleton className="h-56 rounded-card-lg" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </View>
      );
    }
    if (playersQuery.isError) {
      return (
        <EmptyState
          title={t('discover.error.title')}
          description={t('discover.error.description')}
          action={{ label: t('common.retry'), onPress: () => void playersQuery.refetch() }}
        />
      );
    }
    if (eligible.length === 0) {
      return (
        <EmptyState
          title={t('discover.empty.city.title')}
          description={t('discover.empty.city.description', { city: me.city })}
        />
      );
    }
    if (ranked.length === 0) {
      return (
        <EmptyState
          title={t('discover.empty.filtered.title')}
          description={t('discover.empty.filtered.description')}
          action={{
            label: t('discover.empty.filtered.action'),
            onPress: () => setFilters(EMPTY_DISCOVER_FILTERS),
          }}
        />
      );
    }

    const [first, ...rest] = ranked;
    return (
      <FlatList
        className="-mx-5"
        contentContainerClassName="px-5 pb-6"
        data={rest}
        keyExtractor={(item) => item.player.id}
        ListHeaderComponent={
          <View className="gap-6 pb-2">
            {activeFilters === 0 ? <TonightStrip players={tonight} onOpen={openPlayer} /> : null}
            {first ? (
              <View className="gap-3">
                <Text variant="heading">{t('discover.bestMatch')}</Text>
                <PlayerRow
                  ranked={first}
                  onPress={() => openPlayer(first.player.id)}
                  featured={{
                    actionLabel: t('discover.sendRequest'),
                    onAction: () =>
                      router.push({ pathname: '/request/new', params: { to: first.player.id } }),
                  }}
                />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <PlayerRow ranked={item} onPress={() => openPlayer(item.player.id)} />
        )}
      />
    );
  })();

  return (
    <Screen inTabs className="gap-4" style={{ paddingTop: 16, paddingBottom: 0 }}>
      {header}
      {body}
      <DiscoverFilterSheet
        ref={sheetRef}
        filters={filters}
        districts={districts}
        countFor={(draft) => (me ? rankPlayers(me, players, draft).length : 0)}
        onApply={setFilters}
      />
    </Screen>
  );
}
