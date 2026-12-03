import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { MapPin, X } from 'lucide-react-native';
import * as React from 'react';
import { Controller, useForm, useFormState, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CoachProfileError } from '@/api/coaches';
import { CertificationFields } from '@/components/coaches/certification-fields';
import { DistrictMultiModal } from '@/components/coaches/district-multi-modal';
import { GalleryField } from '@/components/coaches/gallery-field';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import {
  Button,
  Chip,
  EmptyState,
  Icon,
  Input,
  ListItem,
  OptionCard,
  Skeleton,
  Text,
} from '@/components/ui';
import { useCoachProfile, useSaveCoachProfile, type GalleryItem } from '@/hooks/use-coaches';
import { useDistricts } from '@/hooks/use-districts';
import { useProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';
import { toCoachFormValues } from '@/lib/coach-form';
import { haptics } from '@/lib/haptics';
import {
  coachErrorKey,
  coachFormSchema,
  DESCRIPTION_MAX,
  HEADLINE_MAX,
  PRICE_MAX,
  PRICE_MIN,
  toCoachInput,
  type CoachFormValues,
} from '@/lib/validation/coach';
import { formatAmount } from '@/lib/format';
import type { CoachProfileRow, ProfileRow } from '@/types/domain';

export default function EditCoachScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const { data: profile } = useProfile(user?.id);
  const coach = useCoachProfile(user?.id);
  const districts = useDistricts();

  const header = <ScreenHeader title={t('coachForm.title')} onBack={() => router.back()} />;

  if (!profile) return null;

  // Hoca profilini yalnızca rolü hoca olan açar (karar 1); oyuncu önce rolünü değiştirir.
  if (profile.role !== 'coach') {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('coachForm.notCoachTitle')}
          description={t('coachForm.notCoachDescription')}
          action={{
            label: t('profile.edit'),
            onPress: () => router.replace('/profile/edit'),
          }}
        />
      </Screen>
    );
  }

  if (coach.isError || districts.isError) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('coachForm.loadErrorTitle')}
          description={t('profile.loadErrorDescription')}
          action={{
            label: t('common.retry'),
            onPress: () => {
              void coach.refetch();
              void districts.refetch();
            },
          }}
        />
      </Screen>
    );
  }

  if (coach.data === undefined || !districts.data) {
    return (
      <Screen header={header}>
        <View accessible accessibilityLabel={t('common.loading')} className="gap-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-[52px] w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-[52px] w-full" />
        </View>
      </Screen>
    );
  }

  return (
    <EditCoachForm
      header={header}
      profile={profile}
      coach={coach.data}
      defaults={toCoachFormValues(coach.data, profile.city, districts.data)}
    />
  );
}

function EditCoachForm({
  header,
  profile,
  coach,
  defaults,
}: {
  header: React.ReactNode;
  profile: ProfileRow;
  coach: CoachProfileRow | null;
  defaults: CoachFormValues;
}) {
  const { t } = useTranslation();
  const save = useSaveCoachProfile(profile.id);
  const [districtOpen, setDistrictOpen] = React.useState(false);
  const [gallery, setGallery] = React.useState<GalleryItem[]>(() =>
    (coach?.gallery ?? []).map((path) => ({ kind: 'stored', key: path, path })),
  );
  const { control, handleSubmit, setValue } = useForm<CoachFormValues>({
    resolver: zodResolver(coachFormSchema),
    defaultValues: defaults,
  });
  const [headline, description, districts] = useWatch({
    control,
    name: ['headline', 'description', 'districts'],
  });
  const { errors } = useFormState({ control });

  const errorText = (message: string | undefined) => {
    const key = coachErrorKey(message);
    return key ? t(`coachForm.errors.${key}`) : undefined;
  };

  const firstError = () => {
    const first = Object.values(errors)[0];
    if (!first) return undefined;
    if (Array.isArray(first)) {
      // Sertifika listesi: ilk hatalı satırın ilk hatası.
      const row = first.find(Boolean) as Record<string, { message?: string }> | undefined;
      return errorText(row ? Object.values(row)[0]?.message : undefined);
    }
    return errorText(first.message);
  };

  const saveError =
    save.error instanceof CoachProfileError && save.error.reason !== 'unknown'
      ? t(`coachForm.saveErrors.${save.error.reason}`)
      : save.error
        ? t('coachForm.saveErrors.unknown')
        : undefined;
  const footerError = saveError ?? firstError();

  const submit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ values: toCoachInput(values), gallery });
      haptics.success();
      router.back();
    } catch {
      // Hata altta gösterilir (save.error).
    }
  });

  const removeDistrict = (name: string) =>
    setValue(
      'districts',
      districts.filter((item) => item !== name),
      { shouldDirty: true, shouldValidate: true },
    );

  return (
    <Screen
      scroll
      header={header}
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
            label={coach ? t('profile.save') : t('coachForm.publish')}
            loading={save.isPending}
            onPress={() => submit()}
          />
        </>
      }
    >
      <View className="gap-3">
        <Text variant="heading">{t('coachForm.gallery')}</Text>
        <GalleryField value={gallery} onChange={setGallery} />
      </View>

      <View className="gap-4">
        <Text variant="heading">{t('coachForm.listing')}</Text>
        <Controller
          control={control}
          name="headline"
          render={({ field, fieldState }) => (
            <Input
              label={t('coachForm.headline')}
              placeholder={t('coachForm.headlinePlaceholder')}
              value={field.value}
              onChangeText={field.onChange}
              error={errorText(fieldState.error?.message)}
              hint={t('profileForm.bioCount', { count: headline.length, max: HEADLINE_MAX })}
              maxLength={HEADLINE_MAX + 20}
            />
          )}
        />
        <Controller
          control={control}
          name="description"
          render={({ field, fieldState }) => (
            <Input
              label={t('coachForm.description')}
              placeholder={t('coachForm.descriptionPlaceholder')}
              value={field.value}
              onChangeText={field.onChange}
              error={errorText(fieldState.error?.message)}
              hint={t('profileForm.bioCount', { count: description.length, max: DESCRIPTION_MAX })}
              multiline
              textAlignVertical="top"
              className="h-40 py-3"
            />
          )}
        />
      </View>

      <View className="gap-3">
        <Text variant="heading">{t('coachForm.price')}</Text>
        <View className="flex-row gap-3">
          <Controller
            control={control}
            name="priceMin"
            render={({ field, fieldState }) => (
              <Input
                label={t('coachForm.priceMin')}
                placeholder={formatAmount(800)}
                value={field.value}
                onChangeText={field.onChange}
                error={errorText(fieldState.error?.message)}
                keyboardType="number-pad"
                maxLength={6}
                containerClassName="flex-1"
              />
            )}
          />
          <Controller
            control={control}
            name="priceMax"
            render={({ field, fieldState }) => (
              <Input
                label={t('coachForm.priceMax')}
                placeholder={formatAmount(1200)}
                value={field.value}
                onChangeText={field.onChange}
                error={errorText(fieldState.error?.message)}
                keyboardType="number-pad"
                maxLength={6}
                containerClassName="flex-1"
              />
            )}
          />
        </View>
        <Text variant="caption">
          {t('coachForm.priceHint', { min: formatAmount(PRICE_MIN), max: formatAmount(PRICE_MAX) })}
        </Text>
      </View>

      <View className="gap-3">
        <Text variant="heading">{t('coachForm.districts')}</Text>
        <Controller
          control={control}
          name="districts"
          render={({ fieldState }) => (
            <View className="gap-3">
              <ListItem
                leading={<Icon as={MapPin} size={20} className="text-text-muted" />}
                title={
                  districts.length
                    ? t('coachForm.districtsSelected', { count: districts.length })
                    : t('coachForm.districtsChoose')
                }
                subtitle={profile.city}
                onPress={() => setDistrictOpen(true)}
              />
              {districts.length ? (
                <View className="flex-row flex-wrap gap-2">
                  {districts.map((name) => (
                    <Chip
                      key={name}
                      label={name}
                      selected
                      trailing={<Icon as={X} size={16} className="text-on-primary" />}
                      accessibilityHint={t('coachForm.districtRemoveHint')}
                      onPress={() => removeDistrict(name)}
                    />
                  ))}
                </View>
              ) : null}
              {fieldState.error ? (
                <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
                  {errorText(fieldState.error.message)}
                </Text>
              ) : null}
            </View>
          )}
        />
        <DistrictMultiModal
          visible={districtOpen}
          city={profile.city}
          value={districts}
          onChange={(next) =>
            setValue('districts', next, { shouldDirty: true, shouldValidate: true })
          }
          onClose={() => setDistrictOpen(false)}
        />
      </View>

      <View className="gap-3">
        <Text variant="heading">{t('coachForm.certs')}</Text>
        <CertificationFields control={control} errorText={errorText} />
      </View>

      <Controller
        control={control}
        name="isListed"
        render={({ field }) => (
          <OptionCard
            selection="checkbox"
            title={t('coachForm.listed')}
            description={t('coachForm.listedDescription')}
            selected={field.value}
            onPress={() => field.onChange(!field.value)}
          />
        )}
      />
    </Screen>
  );
}
