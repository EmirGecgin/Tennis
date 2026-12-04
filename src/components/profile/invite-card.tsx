import { Share2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Platform, Share, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { useAppConfig } from '@/hooks/use-app-config';
import { useMyInvite } from '@/hooks/use-invite';

/** Profil sekmesinde "Arkadaşını davet et": kod, sistem paylaşımı ve katılan sayısı (karar 7). */
export function InviteCard({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const invite = useMyInvite(userId);
  const config = useAppConfig();

  // Kod yoksa ya da okunamazsa kart gizlenir; profilin geri kalanı çalışır.
  if (!invite.data) return null;
  const { code, invitedCount } = invite.data;

  const storeUrl =
    Platform.OS === 'android' ? config.data?.storeUrlAndroid : config.data?.storeUrlIos;

  const share = () => {
    const message = storeUrl
      ? t('invite.messageWithLink', { code, url: storeUrl })
      : t('invite.message', { code });
    void Share.share({ message }).catch(() => {});
  };

  return (
    <Card className="gap-3">
      <Text variant="subheading">{t('invite.title')}</Text>
      <Text>{t('invite.description')}</Text>
      <View
        accessible
        accessibilityLabel={t('invite.codeA11y', { code: code.split('').join(' ') })}
        className="items-start gap-1"
      >
        <Text variant="label">{t('invite.codeLabel')}</Text>
        <Text variant="numeric" selectable>
          {code}
        </Text>
      </View>
      <Text variant="caption">
        {invitedCount > 0 ? t('invite.count', { count: invitedCount }) : t('invite.none')}
      </Text>
      <View className="items-start">
        <Button variant="outline" icon={Share2} label={t('invite.share')} onPress={share} />
      </View>
    </Card>
  );
}
