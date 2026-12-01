import { Tabs } from 'expo-router/js-tabs';
import { Compass, GraduationCap, MapPin, UserRound, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { ColorValue } from 'react-native';

import { ICON_STROKE_WIDTH, useThemeColors } from '@/theme';

const tabIcon = (Icon: LucideIcon) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Icon color={String(color)} size={size} strokeWidth={ICON_STROKE_WIDTH} />;
  };

export default function TabsLayout() {
  const { t } = useTranslation();
  const colors = useThemeColors();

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
