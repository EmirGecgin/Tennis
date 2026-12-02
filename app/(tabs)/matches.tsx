import { router, useIsFocused } from 'expo-router';
import { Plus } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';

import type { MatchRequest } from '@/api/requests';
import { RequestCard } from '@/components/requests/request-card';
import { Screen } from '@/components/system/screen';
import {
  EmptyState,
  Icon,
  PressableScale,
  SegmentedControl,
  Skeleton,
  Text,
} from '@/components/ui';
import { useRequests, useRequestsRealtime } from '@/hooks/use-requests';
import { useUser } from '@/hooks/use-session';
import { groupRequests } from '@/lib/request-groups';

type Segment = 'requests' | 'chats';

export default function MatchesScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const focused = useIsFocused();
  const [segment, setSegment] = React.useState<Segment>('requests');
  const requests = useRequests();
  useRequestsRealtime(focused);

  const groups = React.useMemo(
    () => groupRequests(requests.data ?? [], user?.id ?? ''),
    [requests.data, user?.id],
  );
  const sections = (
    [
      { key: 'incoming', data: groups.incoming },
      { key: 'open', data: groups.open },
      { key: 'outgoing', data: groups.outgoing },
      { key: 'past', data: groups.past },
    ] as const
  )
    .filter((section) => section.data.length > 0)
    .map((section) => ({ ...section, data: [...section.data] as MatchRequest[] }));

  const openRequest = (id: string) => router.push({ pathname: '/request/[id]', params: { id } });

  const body = (() => {
    if (segment === 'chats') {
      return (
        <EmptyState
          title={t('matches.chatsEmpty.title')}
          description={t('matches.chatsEmpty.description')}
        />
      );
    }
    if (requests.isPending) {
      return (
        <View className="gap-3" testID="matches-loading">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </View>
      );
    }
    if (requests.isError) {
      return (
        <EmptyState
          title={t('matches.error.title')}
          description={t('matches.error.description')}
          action={{ label: t('common.retry'), onPress: () => void requests.refetch() }}
        />
      );
    }
    if (sections.length === 0) {
      return (
        <EmptyState
          title={t('matches.empty.title')}
          description={t('matches.empty.description')}
          action={{
            label: t('matches.newOpen'),
            icon: Plus,
            onPress: () => router.push('/request/new'),
          }}
        />
      );
    }
    return (
      <SectionList
        className="-mx-5"
        contentContainerClassName="px-5 pb-6"
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <Text variant="heading" className="pb-1 pt-5">
            {t(`matches.section.${section.key}`)}
          </Text>
        )}
        renderItem={({ item }) => (
          <RequestCard request={item} me={user?.id ?? ''} onPress={() => openRequest(item.id)} />
        )}
        refreshing={requests.isRefetching}
        onRefresh={() => void requests.refetch()}
      />
    );
  })();

  return (
    <Screen inTabs className="gap-4" style={{ paddingTop: 16, paddingBottom: 0 }}>
      <View className="flex-row items-end justify-between gap-4">
        <Text variant="title" className="flex-1">
          {t('matches.title')}
        </Text>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('matches.newOpen')}
          onPress={() => router.push('/request/new')}
          className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface"
        >
          <Icon as={Plus} size={20} />
        </PressableScale>
      </View>
      <SegmentedControl
        segments={[
          { value: 'requests', label: t('matches.segment.requests') },
          { value: 'chats', label: t('matches.segment.chats') },
        ]}
        value={segment}
        onChange={setSegment}
      />
      {body}
    </Screen>
  );
}
