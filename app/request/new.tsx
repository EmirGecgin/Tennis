import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { Controller, useForm, useFormState, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RequestError } from '@/api/requests';
import { useAskForPush } from '@/components/push/push-prompt';
import { CourtPicker, type PickedCourt } from '@/components/requests/court-picker';
import { TimePicker } from '@/components/requests/time-picker';
import { LoadError } from '@/components/system/load-error';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import {
  Button,
  Chip,
  EmptyState,
  Input,
  ListItem,
  SegmentedControl,
  Skeleton,
  Text,
} from '@/components/ui';
import { usePlayer } from '@/hooks/use-players';
import { useProfile } from '@/hooks/use-profile';
import { useCreateRequest } from '@/hooks/use-requests';
import { useUser } from '@/hooks/use-session';
import { toggle } from '@/lib/court-filters';
import { haptics } from '@/lib/haptics';
import { SELF_LEVELS } from '@/lib/validation/profile';
import {
  REQUEST_MESSAGE_MAX,
  REQUEST_TYPES,
  requestErrorKey,
  requestSchema,
  type RequestValues,
} from '@/lib/validation/request';
import type { ProfileRow } from '@/types/domain';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label">{label}</Text>
      {children}
    </View>
  );
}

export default function NewRequestScreen() {
  const { to } = useLocalSearchParams<{ to?: string }>();
  const user = useUser();
  const { data: me } = useProfile(user?.id);
  const target = usePlayer(to);
  const { t } = useTranslation();
  const header = <ScreenHeader onBack={() => router.back()} />;

  if (!me || (to && target.isPending)) {
    return (
      <Screen header={header}>
        <View className="gap-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-40" />
        </View>
      </Screen>
    );
  }
  if (to && target.isError) {
    return (
      <Screen header={header}>
        <LoadError onRetry={() => void target.refetch()} />
      </Screen>
    );
  }

  if (to && !target.data) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('player.notFound.title')}
          description={t('player.notFound.description')}
          action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
        />
      </Screen>
    );
  }
  return <RequestForm me={me} target={target.data ?? null} />;
}

function RequestForm({ me, target }: { me: ProfileRow; target: ProfileRow | null }) {
  const { t } = useTranslation();
  const create = useCreateRequest();
  const askForPush = useAskForPush();
  const [court, setCourt] = React.useState<PickedCourt | null>(null);
  const [courtOpen, setCourtOpen] = React.useState(false);
  const isOpen = target === null;

  const { control, handleSubmit, setValue } = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      toUser: target?.id ?? null,
      type: isOpen ? 'doubles_fourth' : 'singles',
      times: [],
      courtId: null,
      message: '',
      levels: [],
      city: me.city,
      district: null,
    },
  });
  const [type, times, levels, district] = useWatch({
    control,
    name: ['type', 'times', 'levels', 'district'],
  });
  const { errors } = useFormState({ control });

  const errorText = (message: string | undefined) => {
    const key = requestErrorKey(message);
    return key ? t(`request.errors.${key}`) : undefined;
  };

  const submit = handleSubmit((values) => {
    create.mutate(requestSchema.parse({ ...values, courtId: court?.id ?? null }), {
      onSuccess: () => {
        haptics.success();
        askForPush('request');
      },
    });
  });

  const header = (
    <ScreenHeader
      title={isOpen ? t('request.new.titleOpen') : t('request.new.title')}
      onBack={() => router.back()}
    />
  );

  if (create.isSuccess) {
    return (
      <Screen header={header}>
        <EmptyState
          title={isOpen ? t('request.sent.openTitle') : t('request.sent.title')}
          description={
            isOpen
              ? t('request.sent.openDescription')
              : t('request.sent.description', { name: target?.full_name })
          }
          action={{
            label: t('request.sent.action'),
            onPress: () => router.replace('/(tabs)/matches'),
          }}
        />
      </Screen>
    );
  }

  const failure =
    create.error instanceof RequestError
      ? t(`request.failure.${create.error.reason}`)
      : create.error
        ? t('request.failure.unknown')
        : null;

  return (
    <Screen
      scroll
      header={header}
      footer={
        <>
          {failure ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {failure}
            </Text>
          ) : null}
          <Button
            variant="accent"
            size="lg"
            label={isOpen ? t('request.new.submitOpen') : t('request.new.submit')}
            loading={create.isPending}
            onPress={() => void submit()}
          />
        </>
      }
    >
      {target ? (
        <Text variant="subheading">{t('request.new.to', { name: target.full_name })}</Text>
      ) : null}

      <Field label={t('request.new.type')}>
        <SegmentedControl
          segments={REQUEST_TYPES.map((value) => ({ value, label: t(`request.type.${value}`) }))}
          value={type}
          onChange={(value) => setValue('type', value)}
        />
      </Field>

      <Field label={t('request.new.times')}>
        <TimePicker
          value={times}
          onChange={(value) => setValue('times', value, { shouldValidate: true })}
          availability={target?.availability}
          error={errorText(errors.times?.message ?? errors.times?.root?.message)}
        />
      </Field>

      {isOpen ? (
        <Field label={t('request.new.levels')}>
          <View className="flex-row flex-wrap gap-2">
            {SELF_LEVELS.map((level) => (
              <Chip
                key={level}
                label={t(`level.${level}`)}
                selected={levels.includes(level)}
                onPress={() => setValue('levels', toggle(levels, level))}
              />
            ))}
          </View>
          <Text variant="caption">{t('request.new.levelsHint')}</Text>
          <View className="items-start">
            <Chip
              label={t('request.new.onlyDistrict', { district: me.district })}
              selected={district === me.district}
              onPress={() => setValue('district', district ? null : me.district)}
            />
          </View>
        </Field>
      ) : null}

      <Field label={t('request.new.court')}>
        <View className="rounded-button border border-line bg-surface px-4">
          <ListItem
            title={court?.name ?? t('request.new.courtNone')}
            subtitle={court?.district}
            divider={false}
            onPress={() => setCourtOpen(true)}
          />
        </View>
      </Field>

      <Controller
        control={control}
        name="message"
        render={({ field, fieldState }) => (
          <Input
            label={t('request.new.message')}
            placeholder={t('request.new.messagePlaceholder')}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errorText(fieldState.error?.message)}
            multiline
            maxLength={REQUEST_MESSAGE_MAX}
            className="h-24 py-3"
            textAlignVertical="top"
          />
        )}
      />

      <CourtPicker
        visible={courtOpen}
        city={me.city}
        value={court}
        onSelect={setCourt}
        onClose={() => setCourtOpen(false)}
      />
    </Screen>
  );
}
