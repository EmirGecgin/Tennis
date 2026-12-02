import { router, useIsFocused } from 'expo-router';
import { Plus } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, SectionList, View } from 'react-native';

import type { Match } from '@/api/matches';
import type { MatchRequest } from '@/api/requests';
import { ConversationRow } from '@/components/chat/conversation-row';
import { MatchCard } from '@/components/matches/match-card';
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
import { useConversations, useConversationsRealtime } from '@/hooks/use-chat';
import { useMatches, useMatchesRealtime } from '@/hooks/use-matches';
import { useRequests, useRequestsRealtime } from '@/hooks/use-requests';
import { useUser } from '@/hooks/use-session';
import { groupMatches } from '@/lib/match-groups';
import { groupRequests } from '@/lib/request-groups';

type Segment = 'matches' | 'requests' | 'chats';

export default function MatchesScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const focused = useIsFocused();
  const [segment, setSegment] = React.useState<Segment>('matches');
  const requests = useRequests();
  const conversations = useConversations();
  const matches = useMatches();
  useRequestsRealtime(focused);
  useConversationsRealtime(focused);
  useMatchesRealtime(focused);

  const matchGroups = React.useMemo(
    () => groupMatches(matches.data ?? [], user?.id ?? ''),
    [matches.data, user?.id],
  );
  const matchSections = (
    [
      { key: 'action', data: matchGroups.action },
      { key: 'upcoming', data: matchGroups.upcoming },
      { key: 'waiting', data: matchGroups.waiting },
      { key: 'past', data: matchGroups.past },
    ] as const
  )
    .filter((section) => section.data.length > 0)
    .map((section) => ({ ...section, data: [...section.data] as Match[] }));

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

  const unreadChats = (conversations.data ?? []).reduce((sum, c) => sum + c.unread_count, 0);
  const incomingRequests = groups.incoming.length;
  const actionMatches = matchGroups.action.length;
  const withCount = (label: string, count: number) => (count > 0 ? `${label} (${count})` : label);
  const openMatch = (id: string) => router.push({ pathname: '/match/[id]', params: { id } });
  const openRequest = (id: string) => router.push({ pathname: '/request/[id]', params: { id } });

  const body = (() => {
    if (segment === 'matches') {
      if (matches.isPending) {
        return (
          <View className="gap-3" testID="match-list-loading">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </View>
        );
      }
      if (matches.isError) {
        return (
          <EmptyState
            title={t('matches.matchesError.title')}
            description={t('matches.matchesError.description')}
            action={{ label: t('common.retry'), onPress: () => void matches.refetch() }}
          />
        );
      }
      if (matchSections.length === 0) {
        return (
          <EmptyState
            title={t('matches.matchesEmpty.title')}
            description={t('matches.matchesEmpty.description')}
          />
        );
      }
      return (
        <SectionList
          className="-mx-5"
          contentContainerClassName="px-5 pb-6"
          sections={matchSections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text variant="heading" className="pb-1 pt-5">
              {t(`matches.matchSection.${section.key}`)}
            </Text>
          )}
          renderItem={({ item }) => (
            <MatchCard match={item} me={user?.id ?? ''} onPress={() => openMatch(item.id)} />
          )}
          refreshing={matches.isRefetching}
          onRefresh={() => void matches.refetch()}
        />
      );
    }
    if (segment === 'chats') {
      if (conversations.isPending) {
        return (
          <View className="gap-3" testID="chats-loading">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </View>
        );
      }
      if (conversations.isError) {
        return (
          <EmptyState
            title={t('matches.error.title')}
            description={t('matches.error.description')}
            action={{ label: t('common.retry'), onPress: () => void conversations.refetch() }}
          />
        );
      }
      if (!conversations.data?.length) {
        return (
          <EmptyState
            title={t('matches.chatsEmpty.title')}
            description={t('matches.chatsEmpty.description')}
          />
        );
      }
      return (
        <FlatList
          className="-mx-5"
          contentContainerClassName="px-5 pb-6"
          data={conversations.data}
          keyExtractor={(item) => item.conversation_id}
          renderItem={({ item }) => (
            <ConversationRow
              conversation={item}
              onPress={() =>
                router.push({ pathname: '/chat/[id]', params: { id: item.conversation_id } })
              }
            />
          )}
          refreshing={conversations.isRefetching}
          onRefresh={() => void conversations.refetch()}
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
          { value: 'matches', label: withCount(t('matches.segment.matches'), actionMatches) },
          {
            value: 'requests',
            label: withCount(t('matches.segment.requests'), incomingRequests),
          },
          { value: 'chats', label: withCount(t('matches.segment.chats'), unreadChats) },
        ]}
        value={segment}
        onChange={setSegment}
      />
      {body}
    </Screen>
  );
}
