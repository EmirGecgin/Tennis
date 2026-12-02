import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { LocateFixed } from 'lucide-react-native';
import * as React from 'react';
import { Controller, useForm, useFormState, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PendingLimitError } from '@/api/courts';
import { LocationPicker } from '@/components/courts/location-picker';
import { DistrictModal } from '@/components/profile/district-modal';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import {
  Button,
  Chip,
  EmptyState,
  Input,
  ListItem,
  surfaceColorClass,
  Text,
} from '@/components/ui';
import { useLocation } from '@/hooks/use-location';
import { useProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';
import { useSuggestCourt } from '@/hooks/use-suggest-court';
import { COURT_SURFACES, NEARBY_LIMIT_KM, toggle } from '@/lib/court-filters';
import { CITY_CENTERS, cityRegion, distanceKm, nearbyRegion, type Coordinates } from '@/lib/geo';
import { haptics } from '@/lib/haptics';
import { DEFAULT_CITY } from '@/lib/locations';
import { cn } from '@/lib/utils';
import {
  COURT_NOTE_MAX,
  courtErrorKey,
  courtSuggestionSchema,
  type CourtSuggestionValues,
} from '@/lib/validation/court';

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-2">
      <Text variant="label">{label}</Text>
      {children}
      {error ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export default function SuggestCourtScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const { data: profile } = useProfile(user?.id);
  const location = useLocation();
  const suggest = useSuggestCourt();
  const [districtOpen, setDistrictOpen] = React.useState(false);
  const [focus, setFocus] = React.useState<Coordinates | null>(null);

  const startCity = profile?.city ?? DEFAULT_CITY;
  const { control, handleSubmit, setValue } = useForm<CourtSuggestionValues>({
    resolver: zodResolver(courtSuggestionSchema),
    defaultValues: {
      name: '',
      city: startCity,
      district: '',
      location: null,
      surfaces: [],
      hasIndoor: false,
      hasOutdoor: false,
      phone: '',
      website: '',
      note: '',
    },
  });
  const [city, district, chosen, surfaces, hasIndoor, hasOutdoor] = useWatch({
    control,
    name: ['city', 'district', 'location', 'surfaces', 'hasIndoor', 'hasOutdoor'],
  });
  const { errors } = useFormState({ control });

  // Açılışta konum izni sorulmaz. Daha önce verildiyse ve kullanıcı şehirdeyse harita oradan
  // başlar (konum gelince harita bir kez yeniden kurulur); yoksa şehir merkezinden.
  const startCenter = CITY_CENTERS[startCity];
  const startNearby =
    location.coords && startCenter && distanceKm(location.coords, startCenter) <= NEARBY_LIMIT_KM
      ? location.coords
      : null;

  const errorText = (message: string | undefined) => {
    const key = courtErrorKey(message);
    return key ? t(`courtSuggest.errors.${key}`) : undefined;
  };

  const pickMyLocation = async () => {
    const coords = await location.request();
    if (!coords) return;
    setValue('location', coords, { shouldValidate: true });
    setFocus(coords);
  };

  const submit = handleSubmit((values) => {
    suggest.mutate(courtSuggestionSchema.parse(values), {
      onSuccess: () => haptics.success(),
    });
  });

  const header = <ScreenHeader title={t('courtSuggest.title')} onBack={() => router.back()} />;

  if (suggest.isSuccess) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('courtSuggest.done.title')}
          description={t('courtSuggest.done.description')}
          action={{ label: t('courtSuggest.done.action'), onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const submitError = suggest.error
    ? suggest.error instanceof PendingLimitError
      ? t('courtSuggest.pendingLimit')
      : t('courtSuggest.submitError')
    : errorText(Object.values(errors)[0]?.message);

  return (
    <Screen
      scroll
      header={header}
      footer={
        <>
          {submitError ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {submitError}
            </Text>
          ) : null}
          <Button
            variant="accent"
            size="lg"
            label={t('courtSuggest.submit')}
            loading={suggest.isPending}
            onPress={() => void submit()}
          />
        </>
      }
    >
      <Text className="text-text-muted">{t('courtSuggest.intro')}</Text>

      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <Input
            label={t('courtSuggest.name')}
            placeholder={t('courtSuggest.namePlaceholder')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errorText(fieldState.error?.message)}
            autoCapitalize="words"
            returnKeyType="next"
          />
        )}
      />

      <Field label={t('courtSuggest.district')} error={errorText(errors.district?.message)}>
        <View className="rounded-button border border-line bg-surface px-4">
          <ListItem
            title={district ? `${district}, ${city}` : t('courtSuggest.districtPick')}
            divider={false}
            onPress={() => setDistrictOpen(true)}
          />
        </View>
      </Field>

      <Field label={t('courtSuggest.location')}>
        <LocationPicker
          key={startNearby ? 'nearby' : 'city'}
          initialRegion={startNearby ? nearbyRegion(startNearby) : cityRegion(startCity)}
          value={chosen ?? null}
          focus={focus}
          onChange={(value) => setValue('location', value, { shouldValidate: true })}
          error={errorText(errors.location?.message)}
        />
        <View className="items-start">
          <Button
            variant="outline"
            size="sm"
            icon={LocateFixed}
            label={t('courtSuggest.useMyLocation')}
            loading={location.locating}
            onPress={pickMyLocation}
          />
        </View>
      </Field>

      <Field label={t('courtSuggest.surfaces')} error={errorText(errors.surfaces?.message)}>
        <View className="flex-row flex-wrap gap-2">
          {COURT_SURFACES.map((surface) => (
            <Chip
              key={surface}
              label={t(`surface.${surface}`)}
              selected={surfaces.includes(surface)}
              leading={<View className={cn('h-3 w-3 rounded-full', surfaceColorClass[surface])} />}
              onPress={() =>
                setValue('surfaces', toggle(surfaces, surface), { shouldValidate: true })
              }
            />
          ))}
        </View>
      </Field>

      <Field label={t('courtSuggest.setting')} error={errorText(errors.hasOutdoor?.message)}>
        <View className="flex-row flex-wrap gap-2">
          <Chip
            label={t('courts.outdoor')}
            selected={hasOutdoor}
            onPress={() => setValue('hasOutdoor', !hasOutdoor, { shouldValidate: true })}
          />
          <Chip
            label={t('courts.indoor')}
            selected={hasIndoor}
            onPress={() => setValue('hasIndoor', !hasIndoor, { shouldValidate: true })}
          />
        </View>
      </Field>

      <Controller
        control={control}
        name="phone"
        render={({ field, fieldState }) => (
          <Input
            label={t('courtSuggest.phone')}
            placeholder="0212 555 00 00"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errorText(fieldState.error?.message)}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
          />
        )}
      />

      <Controller
        control={control}
        name="website"
        render={({ field, fieldState }) => (
          <Input
            label={t('courtSuggest.website')}
            placeholder="ornekkulup.com"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errorText(fieldState.error?.message)}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
          />
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field, fieldState }) => (
          <Input
            label={t('courtSuggest.note')}
            placeholder={t('courtSuggest.notePlaceholder')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errorText(fieldState.error?.message)}
            multiline
            maxLength={COURT_NOTE_MAX}
            className="h-28 py-3"
            textAlignVertical="top"
          />
        )}
      />

      <DistrictModal
        visible={districtOpen}
        city={city}
        district={district}
        onClose={() => setDistrictOpen(false)}
        onSelect={(nextCity, nextDistrict) => {
          if (nextCity !== city && !chosen) setFocus(CITY_CENTERS[nextCity] ?? null);
          setValue('city', nextCity);
          setValue('district', nextDistrict, { shouldValidate: true });
          setDistrictOpen(false);
        }}
      />
    </Screen>
  );
}
