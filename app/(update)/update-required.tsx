import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, View } from 'react-native';

import { Screen } from '@/components/system/screen';
import { Button, EmptyState, Text } from '@/components/ui';
import { APP_VERSION, useAppConfig } from '@/hooks/use-app-config';

/**
 * Yüklü sürüm `min_supported_version`'dan eskiyse yalnızca bu ekran açılır; kapatılamaz.
 * Mağaza adresi panelden gelir, henüz yoksa kişi mağazaya kendisi gider.
 */
export default function UpdateRequiredScreen() {
  const { t } = useTranslation();
  const config = useAppConfig();
  const [openFailed, setOpenFailed] = React.useState(false);
  const storeUrl =
    Platform.OS === 'android' ? config.data?.storeUrlAndroid : config.data?.storeUrlIos;

  return (
    <Screen
      footer={
        storeUrl ? (
          <>
            {openFailed ? (
              <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
                {t('update.openError')}
              </Text>
            ) : null}
            <Button
              size="lg"
              variant="accent"
              label={t('update.action')}
              onPress={() => {
                setOpenFailed(false);
                Linking.openURL(storeUrl).catch(() => setOpenFailed(true));
              }}
            />
          </>
        ) : null
      }
    >
      <View className="flex-1 justify-center">
        <EmptyState
          title={t('update.title')}
          description={storeUrl ? t('update.body') : t('update.bodyNoLink')}
        />
        {APP_VERSION ? (
          <Text variant="caption" className="mt-3">
            {t('update.version', { version: APP_VERSION })}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}
