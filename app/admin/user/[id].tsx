import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminGone, Field } from '@/components/admin/admin-query';
import { ConfirmSheet } from '@/components/admin/confirm-sheet';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Avatar, Badge, Button, Card, Chip, Text, type SheetRef } from '@/components/ui';
import { useAdminUsers, useSuspendUser, useUnsuspendUser } from '@/hooks/use-admin';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import {
  formatDateTime,
  isPermanentSuspension,
  isSuspended,
  SUSPENSION_CHOICES,
  SUSPENSION_REASON_MIN,
  suspensionEnd,
  type SuspensionChoice,
} from '@/lib/admin';

/**
 * Kullanıcı ayrıntısı: askıya al ya da askıyı kaldır (karar 5). Veri arama sonucundan gelir
 * (`q`); doğrudan açılırsa arama yeniden yapılır.
 */
export default function AdminUserScreen() {
  const { t } = useTranslation();
  const { id, q } = useLocalSearchParams<{ id: string; q?: string }>();
  const users = useAdminUsers(q ?? '');
  const user = users.data?.find((row) => row.user_id === id);
  const avatarUrl = useAvatarUrl(user?.avatar_url ?? null);
  const suspend = useSuspendUser();
  const unsuspend = useUnsuspendUser();
  const suspendSheet = React.useRef<SheetRef>(null);
  const unsuspendSheet = React.useRef<SheetRef>(null);
  const [duration, setDuration] = React.useState<SuspensionChoice>('7d');

  const header = <ScreenHeader title={t('admin.sections.users')} onBack={() => router.back()} />;

  if (!user) {
    return (
      <Screen header={header}>
        <AdminGone loading={users.isPending} onRetry={() => void users.refetch()} />
      </Screen>
    );
  }

  const suspended = isSuspended(user.suspended_until);
  const until = user.suspended_until;

  return (
    <Screen scroll header={header}>
      <View className="flex-row items-center gap-3">
        <Avatar name={user.full_name} uri={avatarUrl} size="md" />
        <View className="flex-1 gap-0.5">
          <Text variant="subheading">{user.full_name}</Text>
          <Text variant="caption">{[t(`role.${user.role}`), user.district].join(' · ')}</Text>
        </View>
        {suspended ? <Badge tone="danger" label={t('admin.users.suspended')} /> : null}
      </View>

      <Card className="gap-3">
        <Text>{t('admin.users.stats', { elo: user.elo, trust: user.trust_score })}</Text>
        {user.open_reports > 0 ? (
          <Text>{t('admin.users.openReports', { count: user.open_reports })}</Text>
        ) : null}
        <Text variant="caption">
          {t('admin.users.joined', { when: formatDateTime(user.created_at, t) })}
        </Text>
      </Card>

      {suspended && until ? (
        <Card className="gap-3">
          <Text variant="bodyStrong">
            {isPermanentSuspension(until)
              ? t('admin.users.suspendedPermanent')
              : t('admin.users.suspendedUntil', { when: formatDateTime(until, t) })}
          </Text>
          {user.suspension_reason ? (
            <Field label={t('admin.users.reason')}>
              <Text selectable>{user.suspension_reason}</Text>
            </Field>
          ) : null}
        </Card>
      ) : null}

      <View className="gap-2">
        {user.role === 'admin' ? (
          <Text variant="caption">{t('admin.users.adminNote')}</Text>
        ) : suspended ? (
          <Button
            size="lg"
            label={t('admin.users.unsuspend')}
            onPress={() => {
              unsuspend.reset();
              unsuspendSheet.current?.present();
            }}
          />
        ) : (
          <Button
            variant="danger"
            size="lg"
            label={t('admin.users.suspend')}
            onPress={() => {
              suspend.reset();
              suspendSheet.current?.present();
            }}
          />
        )}
      </View>

      <ConfirmSheet
        ref={suspendSheet}
        title={t('admin.users.suspend')}
        body={t('admin.users.suspendBody')}
        confirmLabel={t('admin.users.suspend')}
        danger
        note={{
          label: t('admin.users.reasonLabel'),
          minLength: SUSPENSION_REASON_MIN,
          requiredMessage: t('admin.users.reasonRequired'),
          maxLength: 500,
        }}
        loading={suspend.isPending}
        error={suspend.isError ? t('admin.actionError') : null}
        onConfirm={(reason) =>
          suspend.mutate(
            { userId: user.user_id, until: suspensionEnd(duration), reason },
            { onSuccess: () => suspendSheet.current?.dismiss() },
          )
        }
      >
        <View className="gap-2">
          <Text variant="label">{t('admin.users.duration')}</Text>
          <View className="flex-row flex-wrap gap-2">
            {SUSPENSION_CHOICES.map((choice) => (
              <Chip
                key={choice}
                label={t(`admin.users.durations.${choice}`)}
                selected={duration === choice}
                onPress={() => setDuration(choice)}
                accessibilityState={{ selected: duration === choice }}
              />
            ))}
          </View>
        </View>
      </ConfirmSheet>
      <ConfirmSheet
        ref={unsuspendSheet}
        title={t('admin.users.unsuspend')}
        body={t('admin.users.unsuspendBody')}
        confirmLabel={t('admin.users.unsuspend')}
        loading={unsuspend.isPending}
        error={unsuspend.isError ? t('admin.actionError') : null}
        onConfirm={() =>
          unsuspend.mutate(user.user_id, { onSuccess: () => unsuspendSheet.current?.dismiss() })
        }
      />
    </Screen>
  );
}
