import { zodResolver } from '@hookform/resolvers/zod';
import * as React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { BackHandler } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';

import { StepContent } from '@/components/onboarding/step-content';
import { firstInvalidStep, STEPS } from '@/components/onboarding/steps';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, StepProgress, Text } from '@/components/ui';
import { useSignOut } from '@/hooks/use-auth';
import { useCreateProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';
import { countSlots } from '@/lib/availability';
import { haptics } from '@/lib/haptics';
import type { PickedImage } from '@/lib/image';
import { DEFAULT_CITY } from '@/lib/locations';
import { profileFormSchema, type ProfileFormValues } from '@/lib/validation/profile';

const emptyProfile: Partial<ProfileFormValues> = {
  fullName: '',
  bio: '',
  city: DEFAULT_CITY,
  district: '',
  playsSingles: false,
  playsDoubles: false,
  availability: {},
};

const ALL_FIELDS = STEPS.flatMap((item) => [...item.fields]);

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const signOut = useSignOut();
  const createProfile = useCreateProfile(user?.id ?? '');
  const [index, setIndex] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const [photo, setPhoto] = React.useState<PickedImage | null>(null);
  const { control, trigger, handleSubmit, subscribe, getFieldState } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: emptyProfile,
  });
  const availability = useWatch({ control, name: 'availability' });

  const step = STEPS[index] ?? STEPS[0];
  const isLast = index === STEPS.length - 1;
  const skippable =
    (step.key === 'photo' && !photo) ||
    (step.key === 'availability' && countSlots(availability ?? {}) === 0);
  const saving = createProfile.isPending || createProfile.isSuccess;

  const goTo = React.useCallback(
    (next: number) => {
      setDirection(next > index ? 1 : -1);
      setIndex(next);
    },
    [index],
  );

  // Hata gösterilen alan düzeltilince mesaj hemen kalkar.
  React.useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: () => {
          const invalid = ALL_FIELDS.filter((field) => getFieldState(field).error);
          if (invalid.length > 0) void trigger(invalid);
        },
      }),
    [subscribe, getFieldState, trigger],
  );

  // Android geri tuşu bir önceki adıma döner.
  React.useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (index === 0) return false;
      if (!saving) goTo(index - 1);
      return true;
    });
    return () => subscription.remove();
  }, [goTo, index, saving]);

  const submit = handleSubmit(
    (values) => {
      createProfile.mutate(
        { values: profileFormSchema.parse(values), photo },
        { onSuccess: () => haptics.success() },
      );
    },
    (errors) => goTo(firstInvalidStep(Object.keys(errors))),
  );

  const next = async () => {
    if (saving) return;
    if (!(await trigger([...step.fields]))) return;
    if (isLast) await submit();
    else goTo(index + 1);
  };

  let primaryLabel = t('onboarding.next');
  if (isLast) primaryLabel = t('onboarding.finish');
  else if (skippable) primaryLabel = t('onboarding.skip');

  return (
    <Screen
      key={step.key}
      scroll
      header={
        <ScreenHeader
          onBack={index > 0 && !saving ? () => goTo(index - 1) : undefined}
          action={
            <Button
              variant="ghost"
              size="sm"
              label={t('onboarding.signOut')}
              disabled={saving}
              onPress={() => signOut.mutate()}
            />
          }
        >
          <StepProgress
            current={index + 1}
            total={STEPS.length}
            accessibilityLabel={t('onboarding.progressA11y', {
              current: index + 1,
              total: STEPS.length,
            })}
          />
        </ScreenHeader>
      }
      footer={
        <>
          {createProfile.error ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {t('onboarding.saveError')}
            </Text>
          ) : null}
          <Button
            variant={isLast ? 'accent' : skippable ? 'secondary' : 'primary'}
            size="lg"
            label={primaryLabel}
            loading={saving}
            onPress={next}
          />
        </>
      }
    >
      {/* Yeni adım, ilerleme yönünden kayarak gelir. */}
      <Animated.View
        entering={(direction > 0 ? FadeInRight : FadeInLeft).duration(220)}
        style={{ gap: 24 }}
      >
        <Text variant="title">{t(`onboarding.${step.key}.title`)}</Text>
        <StepContent
          step={step.key}
          control={control}
          photo={photo}
          onPhotoChange={setPhoto}
          onSubmitStep={next}
        />
      </Animated.View>
    </Screen>
  );
}
