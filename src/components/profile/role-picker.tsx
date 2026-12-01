import { GraduationCap, User } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon, OptionCard } from '@/components/ui';
import type { ProfileFormValues } from '@/lib/validation/profile';

type Role = ProfileFormValues['role'];

type RolePickerProps = { value: Role | undefined; onChange: (role: Role) => void };

export function RolePicker({ value, onChange }: RolePickerProps) {
  const { t } = useTranslation();

  return (
    <View accessibilityRole="radiogroup" className="gap-3">
      <OptionCard
        title={t('role.playerChoice')}
        description={t('role.playerDescription')}
        selected={value === 'player'}
        leading={<Icon as={User} size={24} />}
        onPress={() => onChange('player')}
      />
      <OptionCard
        title={t('role.coachChoice')}
        description={t('role.coachDescription')}
        selected={value === 'coach'}
        leading={<Icon as={GraduationCap} size={24} />}
        onPress={() => onChange('coach')}
      />
    </View>
  );
}
