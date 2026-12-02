import * as WebBrowser from 'expo-web-browser';
import { router, useLocalSearchParams } from 'expo-router';
import { Globe, MapPin, Navigation, Phone } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, View } from 'react-native';

import { CourtGallery } from '@/components/courts/court-gallery';
import { settingLabel } from '@/components/courts/court-row';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import {
  Badge,
  Button,
  EmptyState,
  Icon,
  ListItem,
  Skeleton,
  SurfaceTag,
  Text,
} from '@/components/ui';
import { useCourt } from '@/hooks/use-court';
import { directionsUrl, displayHost, formatPhone, phoneUrl } from '@/lib/directions';

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="flex-1 gap-2">
      <Text variant="label">{label}</Text>
      {children}
    </View>
  );
}

export default function CourtDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: court, isPending, isError, refetch } = useCourt(id);
  const [openFailed, setOpenFailed] = React.useState(false);

  const open = (url: string) => {
    setOpenFailed(false);
    Linking.openURL(url).catch(() => setOpenFailed(true));
  };

  const header = <ScreenHeader onBack={() => router.back()} />;

  if (isPending) {
    return (
      <Screen header={header}>
        <View className="gap-4" testID="court-loading">
          <Skeleton className="h-60 rounded-card-lg" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-16" />
        </View>
      </Screen>
    );
  }

  if (isError || !court) {
    return (
      <Screen header={header}>
        {isError ? (
          <EmptyState
            title={t('courts.error.title')}
            description={t('courts.error.description')}
            action={{ label: t('common.retry'), onPress: () => void refetch() }}
          />
        ) : (
          <EmptyState
            title={t('courtDetail.notFound.title')}
            description={t('courtDetail.notFound.description')}
            action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
          />
        )}
      </Screen>
    );
  }

  const surface = court.surfaces[0] ?? 'hard';

  return (
    <Screen
      scroll
      header={header}
      footer={
        <>
          {openFailed ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {t('courtDetail.openError')}
            </Text>
          ) : null}
          <Button
            variant="accent"
            size="lg"
            icon={Navigation}
            label={t('courtDetail.directions')}
            onPress={() => open(directionsUrl(court, Platform.OS))}
          />
        </>
      }
    >
      <View className="-mx-5 -mt-4">
        <CourtGallery court={court} surface={surface} />
      </View>

      <View className="gap-2">
        {!court.is_verified ? <Badge tone="warning" label={t('courts.pending')} /> : null}
        <Text variant="title">{court.name}</Text>
        <Text className="text-text-muted">{`${court.district}, ${court.city}`}</Text>
        {!court.is_verified ? <Text variant="caption">{t('courtDetail.pendingNote')}</Text> : null}
      </View>

      <View className="flex-row gap-4 border-y border-line py-4">
        <Fact label={t('courtDetail.surfaces')}>
          <View className="gap-2">
            {court.surfaces.map((item) => (
              <SurfaceTag key={item} surface={item} />
            ))}
          </View>
        </Fact>
        <Fact label={t('courtDetail.setting')}>
          <Text variant="bodyStrong">{settingLabel(court, t)}</Text>
        </Fact>
        {court.court_count ? (
          <Fact label={t('courtDetail.courtCount')}>
            <Text variant="stat">{court.court_count}</Text>
          </Fact>
        ) : null}
      </View>

      {court.address || court.phone || court.website ? (
        <View>
          <Text variant="label">{t('courtDetail.contact')}</Text>
          {court.address ? (
            <ListItem
              title={court.address}
              leading={<Icon as={MapPin} size={20} className="text-text-muted" />}
              divider={Boolean(court.phone || court.website)}
            />
          ) : null}
          {court.phone ? (
            <ListItem
              title={formatPhone(court.phone)}
              subtitle={t('courtDetail.call')}
              leading={<Icon as={Phone} size={20} className="text-text-muted" />}
              onPress={() => open(phoneUrl(court.phone as string))}
              divider={Boolean(court.website)}
            />
          ) : null}
          {court.website ? (
            <ListItem
              title={displayHost(court.website)}
              subtitle={t('courtDetail.website')}
              leading={<Icon as={Globe} size={20} className="text-text-muted" />}
              onPress={() => {
                setOpenFailed(false);
                WebBrowser.openBrowserAsync(court.website as string).catch(() =>
                  setOpenFailed(true),
                );
              }}
              divider={false}
            />
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}
