import { router, useLocalSearchParams } from 'expo-router';
import { GraduationCap } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { commonSlotsText } from '@/components/players/player-text';
import { MatchRecord } from '@/components/matches/match-record';
import { ProfileSummary } from '@/components/profile/profile-summary';
import { Screen } from '@/components/system/screen';
import { UserActions } from '@/components/safety/user-actions';
import { ScreenHeader } from '@/components/system/screen-header';
import { Badge, Button, EmptyState, Skeleton, Text } from '@/components/ui';
import { usePlayer } from '@/hooks/use-players';
import { useProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';
import { activityLabel, commonSlots } from '@/lib/matchmaking';

export default function PlayerScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const { data: me } = useProfile(user?.id);
  const { data: player, isPending, isError, refetch } = usePlayer(id);

  const header = (
    <ScreenHeader
      onBack={() => router.back()}
      action={
        player ? (
          <UserActions userId={player.id} name={player.full_name} onBlocked={() => router.back()} />
        ) : undefined
      }
    />
  );

  if (isPending) {
    return (
      <Screen header={header}>
        <View className="gap-4" testID="player-loading">
          <Skeleton className="h-48 rounded-card-lg" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-32" />
        </View>
      </Screen>
    );
  }

  if (isError || !player) {
    return (
      <Screen header={header}>
        {isError ? (
          <EmptyState
            title={t('discover.error.title')}
            description={t('discover.error.description')}
            action={{ label: t('common.retry'), onPress: () => void refetch() }}
          />
        ) : (
          <EmptyState
            title={t('player.notFound.title')}
            description={t('player.notFound.description')}
            action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
          />
        )}
      </Screen>
    );
  }

  const common = me ? commonSlots(me.availability, player.availability) : [];
  const commonText = commonSlotsText(common, t);
  const activity = activityLabel(player.last_active_at);

  return (
    <Screen
      scroll
      header={header}
      footer={
        <Button
          variant="accent"
          size="lg"
          label={t('discover.sendRequest')}
          onPress={() => router.push({ pathname: '/request/new', params: { to: player.id } })}
        />
      }
    >
      <ProfileSummary
        profile={player}
        afterBadges={<MatchRecord userId={player.id} />}
        extraBadge={
          activity ? <Badge tone="success" label={t(`discover.activity.${activity}`)} /> : null
        }
        beforeAvailability={
          <>
            {player.role === 'coach' ? (
              <Button
                variant="outline"
                icon={GraduationCap}
                label={t('player.viewCoach')}
                className="self-start"
                onPress={() => router.push({ pathname: '/coach/[id]', params: { id: player.id } })}
              />
            ) : null}
            <View className="gap-2">
              <Text variant="heading">{t('player.commonTitle')}</Text>
              <Text className={commonText ? undefined : 'text-text-muted'}>
                {commonText ?? t('discover.noCommon')}
              </Text>
            </View>
          </>
        }
      />
    </Screen>
  );
}
