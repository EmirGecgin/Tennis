import { Tabs } from 'expo-router/js-tabs';
import {
  Compass,
  GraduationCap,
  Handshake,
  MapPin,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { ColorValue } from 'react-native';

import { useRequests } from '@/hooks/use-requests';
import { useUser } from '@/hooks/use-session';
import { groupRequests } from '@/lib/request-groups';
import { ICON_STROKE_WIDTH, useThemeColors } from '@/theme';

const tabIcon = (Icon: LucideIcon) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Icon color={String(color)} size={size} strokeWidth={ICON_STROKE_WIDTH} />;
  };

export default function TabsLayout() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const user = useUser();
  const requests = useRequests(Boolean(user));
  // Rozet: yanıt bekleyen gelen teklifler.
  const incoming = groupRequests(requests.data ?? [], user?.id ?? '').incoming.length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarLabelStyle: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t('tabs.discover'), tabBarIcon: tabIcon(Compass) }}
      />
      <Tabs.Screen
        name="coaches"
        options={{ title: t('tabs.coaches'), tabBarIcon: tabIcon(GraduationCap) }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: t('tabs.matches'),
          tabBarIcon: tabIcon(Handshake),
          tabBarBadge: incoming > 0 ? incoming : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.onAccent },
        }}
      />
      <Tabs.Screen
        name="courts"
        options={{ title: t('tabs.courts'), tabBarIcon: tabIcon(MapPin) }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: t('tabs.profile'), tabBarIcon: tabIcon(UserRound) }}
      />
    </Tabs>
  );
}
