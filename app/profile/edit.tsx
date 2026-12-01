import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import * as React from 'react';
import { Controller, useForm, useFormState, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { DistrictModal } from '@/components/profile/district-modal';
import { LevelPicker } from '@/components/profile/level-picker';
import { PhotoField } from '@/components/profile/photo-field';
import { PlaysPicker } from '@/components/profile/plays-picker';
import { RolePicker } from '@/components/profile/role-picker';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { AvailabilityGrid, Button, Input, ListItem, Text } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { useProfile, useUpdateProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';
import { haptics } from '@/lib/haptics';
import type { PickedImage } from '@/lib/image';
import { toFormValues } from '@/lib/profile-form';
import {
  BIO_MAX,
  profileErrorKey,
  profileFormSchema,
  type ProfileFormValues,
} from '@/lib/validation/profile';
import type { ProfileRow } from '@/types/domain';

export default function EditProfileScreen() {
  const user = useUser();
  const { data: profile } = useProfile(user?.id);
  if (!profile) return null;
  return <EditProfileForm profile={profile} />;
}

function EditProfileForm({ profile }: { profile: ProfileRow }) {
  const { t } = useTranslation();
  const update = useUpdateProfile(profile.id);
  const currentAvatar = useAvatarUrl(profile.avatar_url);
  // `undefined`: fotoğrafa dokunulmadı; `null`: kaldırılacak.
  const [photo, setPhoto] = React.useState<PickedImage | null | undefined>(undefined);
  const [districtOpen, setDistrictOpen] = React.useState(false);
  const { control, handleSubmit, setValue } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: toFormValues(profile),
  });
  const [fullName, bio, city, district, singles, doubles] = useWatch({
    control,
    name: ['fullName', 'bio', 'city', 'district', 'playsSingles', 'playsDoubles'],
  });

  const { errors } = useFormState({ control });

  const errorText = (message: string | undefined) => {
    const key = profileErrorKey(message);
    return key ? t(`profileForm.errors.${key}`) : undefined;
  };

  // Hatalı alan ekranın dışında kalabilir; ilk hata kaydet düğmesinin üstünde de görünür.
  const footerError = update.error
    ? t('profile.saveError')
    : errorText(Object.values(errors)[0]?.message);

  const save = handleSubmit((values) => {
    update.mutate(
      { values: profileFormSchema.parse(values), photo },
      {
        onSuccess: () => {
          haptics.success();
          router.back();
        },
      },
    );
  });

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('profile.edit')} onBack={() => router.back()} />}
      footer={
        <>
          {footerError ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {footerError}
            </Text>
          ) : null}
          <Button
            variant="accent"
            size="lg"
            label={t('profile.save')}
            loading={update.isPending}
            onPress={() => save()}
          />
        </>
      }
    >
      <PhotoField
        name={fullName}
        uri={photo === undefined ? currentAvatar : (photo?.uri ?? null)}
        onPick={setPhoto}
        onRemove={() => setPhoto(null)}
      />

      <Controller
        control={control}
        name="fullName"
        render={({ field, fieldState }) => (
          <Input
            label={t('profileForm.fullName')}
            value={field.value}
            onChangeText={field.onChange}
            error={errorText(fieldState.error?.message)}
            autoCapitalize="words"
            textContentType="name"
          />
        )}
      />

      <Controller
        control={control}
        name="bio"
        render={({ field, fieldState }) => (
          <Input
            label={t('profileForm.bio')}
            placeholder={t('profileForm.bioPlaceholder')}
            value={field.value}
            onChangeText={field.onChange}
            error={errorText(fieldState.error?.message)}
            hint={t('profileForm.bioCount', { count: bio.length, max: BIO_MAX })}
            multiline
            textAlignVertical="top"
            className="h-28 py-3"
          />
        )}
      />

      <View>
        <Text variant="label">{t('profileForm.location')}</Text>
        <ListItem
          title={t('profile.location', { district, city })}
          onPress={() => setDistrictOpen(true)}
        />
      </View>
      <DistrictModal
        visible={districtOpen}
        city={city}
        district={district}
        onSelect={(nextCity, nextDistrict) => {
          setValue('city', nextCity, { shouldDirty: true });
          setValue('district', nextDistrict, { shouldDirty: true });
        }}
        onClose={() => setDistrictOpen(false)}
      />

      <View className="gap-3">
        <Text variant="heading">{t('profileForm.level')}</Text>
        <Controller
          control={control}
          name="selfLevel"
          render={({ field }) => <LevelPicker value={field.value} onChange={field.onChange} />}
        />
      </View>

      <View className="gap-3">
        <Text variant="heading">{t('profileForm.plays')}</Text>
        <Controller
          control={control}
          name="playsSingles"
          render={({ fieldState }) => (
            <PlaysPicker
              singles={singles}
              doubles={doubles}
              onChange={(next) => {
                setValue('playsSingles', next.singles, { shouldDirty: true });
                setValue('playsDoubles', next.doubles, { shouldDirty: true });
              }}
              error={errorText(fieldState.error?.message)}
            />
          )}
        />
      </View>

      <View className="gap-3">
        <Text variant="heading">{t('profileForm.availability')}</Text>
        <Controller
          control={control}
          name="availability"
          render={({ field }) => <AvailabilityGrid value={field.value} onChange={field.onChange} />}
        />
      </View>

      {profile.role === 'admin' ? null : (
        <View className="gap-3">
          <Text variant="heading">{t('profileForm.role')}</Text>
          <Controller
            control={control}
            name="role"
            render={({ field }) => <RolePicker value={field.value} onChange={field.onChange} />}
          />
        </View>
      )}
    </Screen>
  );
}
