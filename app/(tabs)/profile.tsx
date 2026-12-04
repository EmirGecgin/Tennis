import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CoachPanelCard } from '@/components/coaches/coach-panel-card';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { MatchRecord } from '@/components/matches/match-record';
import { InviteCard } from '@/components/profile/invite-card';
import { ProfileSummary } from '@/components/profile/profile-summary';
import { Button, Icon, PressableScale } from '@/components/ui';
import { useProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const { data: profile } = useProfile(user?.id);

  // Bu sekme yalnızca profil varken açılabilir; çıkış anında kısa süre boş kalabilir.
  if (!profile) return null;

  return (
    <Screen
      inTabs
      scroll
      header={
        <ScreenHeader
          action={
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={t('profile.settings')}
              onPress={() => router.push('/settings')}
              className="h-11 w-11 items-center justify-center"
            >
              <Icon as={Settings} size={24} />
            </PressableScale>
          }
        />
      }
    >
      <ProfileSummary profile={profile} afterBadges={<MatchRecord userId={profile.id} own />} />
      <View>
        <Button
          variant="outline"
          label={t('profile.edit')}
          onPress={() => router.push('/profile/edit')}
        />
      </View>
      {profile.role === 'coach' ? <CoachPanelCard userId={profile.id} /> : null}
      <InviteCard userId={profile.id} />
    </Screen>
  );
}
