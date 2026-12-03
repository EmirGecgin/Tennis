import { router } from 'expo-router';
import { BadgeCheck, ShieldCheck } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Badge, Button, Card, Icon, ListItem, Skeleton, Text } from '@/components/ui';
import { useCoachProfile, useCoachStats } from '@/hooks/use-coaches';
import { formatPriceRange } from '@/lib/format';

/** Profil sekmesinde, rolü hoca olan kullanıcı için hoca profili özeti. */
export function CoachPanelCard({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const coach = useCoachProfile(userId, { fresh: true });
  const stats = useCoachStats(userId, Boolean(coach.data));

  if (coach.data === undefined) {
    // Hata durumunda kart gizlenir; profil sekmesinin geri kalanı çalışmaya devam eder.
    return coach.isError ? null : <Skeleton className="h-36 w-full" />;
  }

  const open = () => router.push('/coach/edit');

  if (coach.data === null) {
    return (
      <Card variant="feature" className="gap-3 p-5">
        <Text variant="heading">{t('coachPanel.title')}</Text>
        <Text>{t('coachPanel.createDescription')}</Text>
        <View className="items-start">
          <Button label={t('coachPanel.create')} onPress={open} />
        </View>
      </Card>
    );
  }

  const data = coach.data;
  return (
    <Card variant="feature" className="gap-3 p-5">
      <View className="flex-row items-start gap-3">
        <Text variant="heading" className="flex-1">
          {t('coachPanel.title')}
        </Text>
        <Text variant="numeric">{formatPriceRange(data.price_min, data.price_max)}</Text>
      </View>
      <Text numberOfLines={2}>{data.headline}</Text>
      <View className="flex-row flex-wrap gap-2">
        <Badge
          tone={data.is_listed ? 'success' : 'neutral'}
          label={data.is_listed ? t('coachPanel.listed') : t('coachPanel.hidden')}
        />
        {data.verification_status === 'verified' ? (
          <Badge tone="court" icon={BadgeCheck} label={t('coach.verified')} />
        ) : data.verification_status === 'pending' ? (
          <Badge tone="neutral" label={t('coachPanel.pending')} />
        ) : data.verification_status === 'rejected' ? (
          <Badge tone="warning" label={t('coachPanel.rejected')} />
        ) : null}
      </View>
      <View accessible className="gap-2 border-y border-line py-3">
        <Text variant="label">{t('coachPanel.last30')}</Text>
        <View className="flex-row gap-4">
          <Stat
            value={stats.data ? String(stats.data.views30d) : '–'}
            label={t('coachPanel.views')}
          />
          <Stat
            value={stats.data ? String(stats.data.conversations30d) : '–'}
            label={t('coachPanel.conversations')}
          />
        </View>
      </View>
      <View className="flex-row flex-wrap gap-2">
        <Button variant="outline" label={t('coachPanel.edit')} onPress={open} />
        <Button
          variant="ghost"
          label={t('coachPanel.preview')}
          onPress={() => router.push({ pathname: '/coach/[id]', params: { id: userId } })}
        />
      </View>
      {data.verification_status === 'verified' ? null : (
        <ListItem
          leading={<Icon as={ShieldCheck} size={20} className="text-text-muted" />}
          title={
            data.verification_status === 'none'
              ? t('coachPanel.verify')
              : t('coachPanel.verifyStatus')
          }
          subtitle={data.verification_status === 'none' ? t('coachPanel.verifyHint') : undefined}
          divider={false}
          onPress={() => router.push('/coach/verify')}
        />
      )}
    </Card>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 gap-0.5">
      <Text variant="numeric">{value}</Text>
      <Text variant="caption" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
