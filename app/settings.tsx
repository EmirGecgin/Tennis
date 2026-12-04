import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import * as React from 'react';

import { ConnectionStatus } from '@/components/system/connection-status';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, ListItem, Sheet, Text, type SheetRef } from '@/components/ui';
import { useDeleteAccount, useSignOut } from '@/hooks/use-auth';
import { useProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const profile = useProfile(user?.id);
  const signOut = useSignOut();
  const deleteAccount = useDeleteAccount();
  const deleteSheet = React.useRef<SheetRef>(null);

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('settings.title')} onBack={() => router.back()} />}
    >
      <View>
        <Text variant="label">{t('settings.account')}</Text>
        <ListItem title={user?.email ?? ''} divider={false} />
      </View>

      <View>
        <Text variant="label">{t('settings.notifications')}</Text>
        <ListItem
          title={t('settings.notifications')}
          onPress={() => router.push('/notification-settings')}
          divider={false}
        />
      </View>

      <View>
        <Text variant="label">{t('settings.privacy')}</Text>
        <ListItem
          title={t('settings.blocked')}
          onPress={() => router.push('/blocked')}
          divider={false}
        />
      </View>

      <View>
        <Text variant="label">{t('feedback.title')}</Text>
        <ListItem
          title={t('settings.feedback')}
          onPress={() => router.push('/feedback')}
          divider={false}
        />
      </View>

      {profile.data?.role === 'admin' ? (
        <View>
          <Text variant="label">{t('settings.admin')}</Text>
          <ListItem
            title={t('settings.adminPanel')}
            onPress={() => router.push('/admin')}
            divider={false}
          />
        </View>
      ) : null}

      <View>
        <Text variant="label">{t('settings.legal')}</Text>
        <ListItem title={t('legal.privacy')} onPress={() => router.push('/legal/privacy')} />
        <ListItem
          title={t('legal.terms')}
          onPress={() => router.push('/legal/terms')}
          divider={false}
        />
      </View>

      <View className="gap-2">
        {signOut.error ? (
          <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
            {t('settings.signOutError')}
          </Text>
        ) : null}
        <Button
          variant="outline"
          label={t('settings.signOut')}
          loading={signOut.isPending}
          onPress={() => signOut.mutate()}
        />
        <Button
          variant="ghostDanger"
          label={t('settings.delete')}
          onPress={() => {
            deleteAccount.reset();
            deleteSheet.current?.present();
          }}
        />
      </View>

      {__DEV__ ? (
        <View className="gap-3">
          <Text variant="label">{t('settings.developer')}</Text>
          <ConnectionStatus />
          <Button
            variant="secondary"
            label={t('home.openCatalog')}
            onPress={() => router.push('/dev/catalog')}
          />
        </View>
      ) : null}

      <Sheet ref={deleteSheet} title={t('settings.deleteTitle')}>
        <Text>{t('settings.deleteBody')}</Text>
        {deleteAccount.error ? (
          <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
            {t('settings.deleteError')}
          </Text>
        ) : null}
        <Button
          variant="danger"
          size="lg"
          label={t('settings.deleteConfirm')}
          loading={deleteAccount.isPending}
          onPress={() => deleteAccount.mutate()}
        />
        <Button
          variant="ghost"
          label={t('common.cancel')}
          disabled={deleteAccount.isPending}
          onPress={() => deleteSheet.current?.dismiss()}
        />
      </Sheet>
    </Screen>
  );
}
