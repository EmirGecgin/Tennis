import { useController, useWatch, type Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type { StepKey } from '@/components/onboarding/steps';
import { DistrictPicker } from '@/components/profile/district-picker';
import { LevelPicker } from '@/components/profile/level-picker';
import { PhotoField } from '@/components/profile/photo-field';
import { PlaysPicker } from '@/components/profile/plays-picker';
import { RolePicker } from '@/components/profile/role-picker';
import { AvailabilityGrid, Input, Text } from '@/components/ui';
import type { PickedImage } from '@/lib/image';
import { profileErrorKey, type ProfileFormValues } from '@/lib/validation/profile';

type StepContentProps = {
  step: StepKey;
  control: Control<ProfileFormValues>;
  photo: PickedImage | null;
  onPhotoChange: (photo: PickedImage | null) => void;
  onSubmitStep: () => void;
};

/** Onboarding adımının alanı. Değerler formda tutulur; adımlar arasında kaybolmaz. */
export function StepContent({
  step,
  control,
  photo,
  onPhotoChange,
  onSubmitStep,
}: StepContentProps) {
  const { t } = useTranslation();
  const fullName = useController({ control, name: 'fullName' });
  const city = useController({ control, name: 'city' });
  const district = useController({ control, name: 'district' });
  const level = useController({ control, name: 'selfLevel' });
  const singles = useController({ control, name: 'playsSingles' });
  const doubles = useController({ control, name: 'playsDoubles' });
  const availability = useController({ control, name: 'availability' });
  const role = useController({ control, name: 'role' });
  const name = useWatch({ control, name: 'fullName' });

  const errorText = (message: string | undefined) => {
    const key = profileErrorKey(message);
    return key ? t(`profileForm.errors.${key}`) : undefined;
  };

  const fieldError = (message: string | undefined) =>
    message ? (
      <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
        {errorText(message)}
      </Text>
    ) : null;

  switch (step) {
    case 'name':
      return (
        <Input
          label={t('profileForm.fullName')}
          placeholder={t('profileForm.namePlaceholder')}
          hint={t('onboarding.name.hint')}
          value={fullName.field.value}
          onChangeText={fullName.field.onChange}
          error={errorText(fullName.fieldState.error?.message)}
          autoFocus
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          onSubmitEditing={onSubmitStep}
        />
      );
    case 'photo':
      return (
        <PhotoField
          name={name}
          uri={photo?.uri ?? null}
          onPick={onPhotoChange}
          onRemove={() => onPhotoChange(null)}
        />
      );
    case 'district':
      return (
        <>
          {fieldError(district.fieldState.error?.message)}
          <DistrictPicker
            city={city.field.value}
            district={district.field.value}
            onCityChange={(next) => {
              city.field.onChange(next);
              // Önceki şehrin ilçesi geçersizleşir.
              district.field.onChange('');
            }}
            onDistrictChange={district.field.onChange}
          />
        </>
      );
    case 'level':
      return (
        <>
          <LevelPicker value={level.field.value} onChange={level.field.onChange} />
          {fieldError(level.fieldState.error?.message)}
        </>
      );
    case 'plays':
      return (
        <>
          <Text className="text-text-muted">{t('onboarding.plays.hint')}</Text>
          <PlaysPicker
            singles={singles.field.value}
            doubles={doubles.field.value}
            onChange={(next) => {
              singles.field.onChange(next.singles);
              doubles.field.onChange(next.doubles);
            }}
            error={errorText(singles.fieldState.error?.message)}
          />
        </>
      );
    case 'availability':
      return (
        <AvailabilityGrid value={availability.field.value} onChange={availability.field.onChange} />
      );
    case 'role':
      return (
        <>
          <RolePicker value={role.field.value} onChange={role.field.onChange} />
          {fieldError(role.fieldState.error?.message)}
        </>
      );
  }
}
