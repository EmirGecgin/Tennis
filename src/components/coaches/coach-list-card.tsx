import { getGalleryUrl } from '@/api/coaches';
import { CoachCard } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { isFeatured } from '@/lib/coach-filters';
import type { CoachListing } from '@/types/domain';

/** Listedeki ilan: kapak galerinin ilk fotoğrafı, yoksa hocanın profil fotoğrafı. */
export function CoachListCard({ coach, onPress }: { coach: CoachListing; onPress?: () => void }) {
  const avatarUrl = useAvatarUrl(coach.profile.avatar_url);
  const cover = coach.gallery[0] ? getGalleryUrl(coach.gallery[0]) : avatarUrl;

  return (
    <CoachCard
      name={coach.profile.full_name}
      headline={coach.headline}
      districts={coach.districts}
      priceMin={coach.price_min}
      priceMax={coach.price_max}
      ratingAvg={coach.rating_avg}
      ratingCount={coach.rating_count}
      photoUrl={cover}
      verified={coach.verification_status === 'verified'}
      featured={isFeatured(coach)}
      onPress={onPress}
    />
  );
}
