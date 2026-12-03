import { router } from 'expo-router';
import { Ban, Flag, MoreHorizontal } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  Button,
  Icon,
  ListItem,
  PressableScale,
  Sheet,
  Text,
  type SheetRef,
} from '@/components/ui';
import { useBlockUser } from '@/hooks/use-safety';
import { haptics } from '@/lib/haptics';

type UserActionsProps = {
  userId: string;
  name: string;
  /** Engellendikten sonra (ör. profilden ya da sohbetten çık). */
  onBlocked?: () => void;
  /** Şikâyetin hedefi: kişi (varsayılan) ya da hoca ilanı. */
  reportType?: 'user' | 'coach';
};

/**
 * Başlıktaki "…" düğmesi: Şikâyet et ve Engelle (App Store kuralı 1.2). Engel bir onay
 * sayfasından geçer; şikâyet ayrı ekranda açılır.
 */
export function UserActions({ userId, name, onBlocked, reportType = 'user' }: UserActionsProps) {
  const { t } = useTranslation();
  const menu = React.useRef<SheetRef>(null);
  const confirm = React.useRef<SheetRef>(null);
  const block = useBlockUser();

  return (
    <>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('safety.more')}
        onPress={() => menu.current?.present()}
        className="h-11 w-11 items-center justify-center"
      >
        <Icon as={MoreHorizontal} size={24} />
      </PressableScale>

      <Sheet ref={menu} title={name}>
        <View>
          <ListItem
            title={t('safety.report')}
            leading={<Icon as={Flag} size={20} />}
            onPress={() => {
              menu.current?.dismiss();
              router.push({ pathname: '/report', params: { type: reportType, id: userId, name } });
            }}
          />
          <ListItem
            title={t('safety.block')}
            leading={<Icon as={Ban} size={20} className="text-danger" />}
            divider={false}
            hideChevron
            onPress={() => {
              menu.current?.dismiss();
              block.reset();
              confirm.current?.present();
            }}
          />
        </View>
      </Sheet>

      <Sheet ref={confirm} title={t('safety.blockConfirm.title', { name })}>
        <Text className="text-text-muted">{t('safety.blockConfirm.description')}</Text>
        {block.isError ? (
          <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
            {t('safety.blockError')}
          </Text>
        ) : null}
        <View className="gap-2">
          <Button
            variant="danger"
            label={t('safety.blockConfirm.confirm')}
            loading={block.isPending}
            onPress={async () => {
              // mutateAsync: bileşen bu arada ekrandan kalksa da geri dönüş çalışır.
              const done = await block.mutateAsync(userId).then(
                () => true,
                () => false,
              );
              if (!done) return;
              haptics.success();
              confirm.current?.dismiss();
              onBlocked?.();
            }}
          />
          <Button
            variant="ghost"
            label={t('common.cancel')}
            onPress={() => confirm.current?.dismiss()}
          />
        </View>
      </Sheet>
    </>
  );
}
