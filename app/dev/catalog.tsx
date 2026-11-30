import { router } from 'expo-router';
import { ArrowLeft, CalendarDays, SlidersHorizontal } from 'lucide-react-native';
import { colorScheme, useColorScheme } from 'nativewind';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/system/screen';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  CoachCard,
  EmptyState,
  Icon,
  Input,
  ListItem,
  PlayerCard,
  ScoreDisplay,
  SegmentedControl,
  Sheet,
  Skeleton,
  SurfaceTag,
  Text,
  type SheetRef,
} from '@/components/ui';
import * as fixtures from '@/dev/catalog-fixtures';
import { leadingSide } from '@/lib/score';
import { useThemeColors, type ThemeColors } from '@/theme';

type ThemeChoice = 'system' | 'light' | 'dark';
type ChipKey = 'singles' | 'doubles' | 'tonight';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-3 border-t border-line pt-4">
      <Text variant="heading">{title}</Text>
      {children}
    </View>
  );
}

function Swatches() {
  const colors = useThemeColors();

  return (
    <View className="flex-row flex-wrap gap-3">
      {(Object.keys(colors) as (keyof ThemeColors)[]).map((name) => (
        <View key={name} className="w-[30%] gap-1">
          <View
            className="h-12 rounded-card border border-line"
            style={{ backgroundColor: colors[name] }}
          />
          <Text variant="label" numberOfLines={1}>
            {name}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function CatalogScreen() {
  const { t } = useTranslation();
  useColorScheme();
  const [theme, setTheme] = React.useState<ThemeChoice>('system');
  const [chips, setChips] = React.useState<readonly ChipKey[]>(['singles']);
  const [name, setName] = React.useState('');
  const sheetRef = React.useRef<SheetRef>(null);
  const winner = leadingSide(fixtures.matchScore.sets) ?? undefined;

  const toggleChip = (key: ChipKey) =>
    setChips((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );

  return (
    <Screen scroll>
      <Button
        variant="ghost"
        size="sm"
        icon={ArrowLeft}
        label={t('catalog.back')}
        containerClassName="self-start"
        className="px-0"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      <Text variant="hero">{t('catalog.title')}</Text>
      <SegmentedControl
        value={theme}
        onChange={(next) => {
          setTheme(next);
          colorScheme.set(next);
        }}
        segments={[
          { value: 'system', label: t('catalog.theme.system') },
          { value: 'light', label: t('catalog.theme.light') },
          { value: 'dark', label: t('catalog.theme.dark') },
        ]}
      />

      <Section title={t('catalog.sections.score')}>
        <ScoreDisplay {...fixtures.matchScore} winner={winner} caption={fixtures.matchCaption} />
      </Section>

      <Section title={t('catalog.sections.player')}>
        <PlayerCard
          variant="featured"
          {...fixtures.featuredPlayer}
          actionLabel={t('catalog.player.challenge')}
          onAction={() => {}}
        />
        <View>
          {fixtures.compactPlayers.map((player) => (
            <PlayerCard key={player.name} {...player} onPress={() => {}} />
          ))}
        </View>
      </Section>

      <Section title={t('catalog.sections.coach')}>
        <CoachCard {...fixtures.coach} verified featured onPress={() => {}} />
      </Section>

      <Section title={t('catalog.sections.colors')}>
        <Swatches />
      </Section>

      <Section title={t('catalog.sections.type')}>
        <Text variant="hero">{t('catalog.type.hero')}</Text>
        <Text variant="title">{t('catalog.type.title')}</Text>
        <Text variant="heading">{t('catalog.type.heading')}</Text>
        <Text variant="subheading">{t('catalog.type.subheading')}</Text>
        <Text>{t('catalog.type.body')}</Text>
        <Text variant="caption">{t('catalog.type.caption')}</Text>
        <Text variant="stat">1264 · 6-4 · ₺1.500</Text>
      </Section>

      <Section title={t('catalog.sections.buttons')}>
        <Button variant="accent" label={t('catalog.buttons.accent')} onPress={() => {}} />
        <Button label={t('catalog.buttons.primary')} onPress={() => {}} />
        <Button variant="secondary" label={t('catalog.buttons.secondary')} onPress={() => {}} />
        <Button
          variant="outline"
          icon={SlidersHorizontal}
          label={t('catalog.buttons.outline')}
          onPress={() => {}}
        />
        <Button variant="ghost" label={t('catalog.buttons.ghost')} onPress={() => {}} />
        <Button variant="danger" label={t('catalog.buttons.danger')} onPress={() => {}} />
        <Button disabled label={t('catalog.buttons.disabled')} />
        <Button loading label={t('catalog.buttons.loading')} />
      </Section>

      <Section title={t('catalog.sections.chips')}>
        <View className="flex-row flex-wrap gap-2">
          {(['singles', 'doubles', 'tonight'] as const).map((key) => (
            <Chip
              key={key}
              label={t(`catalog.chips.${key}`)}
              selected={chips.includes(key)}
              onPress={() => toggleChip(key)}
            />
          ))}
        </View>
        <View className="flex-row flex-wrap gap-2">
          {(['neutral', 'accent', 'success', 'warning', 'danger'] as const).map((tone) => (
            <Badge key={tone} tone={tone} label={t(`catalog.badges.${tone}`)} />
          ))}
        </View>
      </Section>

      <Section title={t('catalog.sections.form')}>
        <Input
          label={t('catalog.form.name')}
          placeholder={t('catalog.form.namePlaceholder')}
          value={name}
          onChangeText={setName}
          autoComplete="name"
        />
        <Input label={t('catalog.form.district')} error={t('catalog.form.districtError')} />
        <Button
          variant="outline"
          label={t('catalog.form.openSheet')}
          onPress={() => sheetRef.current?.present()}
        />
      </Section>

      <Section title={t('catalog.sections.list')}>
        <Card className="py-0">
          <ListItem
            title={t('catalog.list.match')}
            subtitle={t('catalog.list.matchDetail')}
            leading={<Icon as={CalendarDays} />}
            onPress={() => {}}
          />
          <ListItem
            title={t('catalog.list.request')}
            subtitle={t('catalog.list.requestDetail')}
            leading={<Avatar name={fixtures.compactPlayers[0].name} size="sm" />}
            divider={false}
          />
        </Card>
      </Section>

      <Section title={t('catalog.sections.surfaces')}>
        <View className="flex-row flex-wrap gap-4">
          {fixtures.surfaces.map((surface) => (
            <SurfaceTag key={surface} surface={surface} />
          ))}
        </View>
      </Section>

      <Section title={t('catalog.sections.states')}>
        <View className="flex-row items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-full" />
          <View className="gap-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-32" />
          </View>
        </View>
        <EmptyState
          title={t('catalog.empty.title')}
          description={t('catalog.empty.description')}
          action={{ label: t('catalog.empty.action'), onPress: () => {}, variant: 'primary' }}
        />
      </Section>

      <Sheet ref={sheetRef} title={t('catalog.form.sheetTitle')}>
        <View className="flex-row flex-wrap gap-2">
          {(['singles', 'doubles', 'tonight'] as const).map((key) => (
            <Chip
              key={key}
              label={t(`catalog.chips.${key}`)}
              selected={chips.includes(key)}
              onPress={() => toggleChip(key)}
            />
          ))}
        </View>
        <Button label={t('catalog.form.apply')} onPress={() => sheetRef.current?.dismiss()} />
      </Sheet>
    </Screen>
  );
}
