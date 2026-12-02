import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  AvailabilityGrid,
  Avatar,
  Badge,
  CourtLines,
  LevelBadge,
  Text,
  TrustBadge,
} from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { countSlots, parseAvailability } from '@/lib/availability';
import { useThemeColors } from '@/theme';
import type { ProfileRow } from '@/types/domain';

type ProfileSummaryProps = {
  profile: ProfileRow;
  /** Rol ve oyun türü rozetlerinin yanına eklenir (ör. "Bugün aktif"). */
  extraBadge?: ReactNode;
  /** Müsaitlik tablosundan hemen önce gösterilir (ör. ortak boş zaman). */
  beforeAvailability?: ReactNode;
  /** Seviye ve rozetlerin hemen altında (ör. maç özeti). */
  afterBadges?: ReactNode;
};

/** Profilin okunur görünümü: kort başlığı, seviye, güven puanı ve müsaitlik. */
export function ProfileSummary({
  profile,
  extraBadge,
  beforeAvailability,
  afterBadges,
}: ProfileSummaryProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const avatarUrl = useAvatarUrl(profile.avatar_url);
  const availability = parseAvailability(profile.availability);

  return (
    <>
      <View className="overflow-hidden rounded-card-lg bg-court p-5">
        {/* Çizim fotoğrafın yanında kalır; ad ve ilçenin arkasından çizgi geçmez. */}
        <CourtLines
          fit="meet"
          color={colors.onCourt}
          opacity={0.22}
          className="bottom-24 left-28 right-4 top-4"
        />
        <View className="gap-4">
          <Avatar name={profile.full_name} uri={avatarUrl} size="lg" />
          <View>
            <Text variant="title" className="text-on-court">
              {profile.full_name}
            </Text>
            <Text variant="subheading" className="text-on-court">
              {t('profile.location', { district: profile.district, city: profile.city })}
            </Text>
          </View>
        </View>
      </View>

      <View className="gap-3">
        <View className="flex-row flex-wrap items-center gap-3">
          <LevelBadge level={profile.self_level} elo={profile.elo} />
          <TrustBadge score={profile.trust_score} />
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Badge label={t(`role.${profile.role}`)} />
          {profile.plays_singles ? <Badge label={t('plays.singles')} /> : null}
          {profile.plays_doubles ? <Badge label={t('plays.doubles')} /> : null}
          {extraBadge}
        </View>
      </View>

      {afterBadges}

      {profile.bio ? (
        <View className="gap-2">
          <Text variant="heading">{t('profileForm.bio')}</Text>
          <Text>{profile.bio}</Text>
        </View>
      ) : null}

      {beforeAvailability}

      <View className="gap-3">
        <Text variant="heading">{t('profileForm.availability')}</Text>
        {countSlots(availability) > 0 ? (
          <AvailabilityGrid value={availability} />
        ) : (
          <Text className="text-text-muted">{t('availability.empty')}</Text>
        )}
      </View>
    </>
  );
}
