import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminGone, Field } from '@/components/admin/admin-query';
import { ConfirmSheet } from '@/components/admin/confirm-sheet';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Badge, Button, Card, ScoreDisplay, Text, type SheetRef } from '@/components/ui';
import { useDisputedMatches, useResolveDispute } from '@/hooks/use-admin';
import { formatDateTime } from '@/lib/admin';
import { parseScore } from '@/lib/score';

/** İtirazlı maç: admin skoru düzeltmez; sonucu geçerli sayar ya da maçı iptal eder (karar 6). */
export default function AdminDisputeScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const disputes = useDisputedMatches();
  const match = disputes.data?.find((row) => row.match_id === id);
  const resolve = useResolveDispute();
  const confirmSheet = React.useRef<SheetRef>(null);
  const voidSheet = React.useRef<SheetRef>(null);

  const submit = (outcome: 'confirm' | 'void') => {
    if (!match) return;
    resolve.mutate(
      { matchId: match.match_id, outcome },
      {
        onSuccess: () => {
          confirmSheet.current?.dismiss();
          voidSheet.current?.dismiss();
          router.back();
        },
      },
    );
  };

  const header = <ScreenHeader title={t('admin.sections.disputes')} onBack={() => router.back()} />;

  if (!match) {
    return (
      <Screen header={header}>
        <AdminGone loading={disputes.isPending} onRetry={() => void disputes.refetch()} />
      </Screen>
    );
  }

  const nameA = match.player_a_name ?? t('admin.unknownUser');
  const nameB = match.player_b_name ?? t('admin.unknownUser');
  const nameOf = (userId: string | null) =>
    userId === match.player_a ? nameA : userId === match.player_b ? nameB : t('admin.unknownUser');
  const sets = parseScore(match.score);
  const winner =
    match.winner === match.player_a ? 'a' : match.winner === match.player_b ? 'b' : undefined;
  const failed = resolve.isError ? t('admin.actionError') : null;

  return (
    <Screen scroll header={header}>
      {match.no_show_user ? (
        <Card className="gap-2">
          <Text variant="subheading">
            {nameA} – {nameB}
          </Text>
          <Text>
            {t('admin.disputes.noShow', {
              name: nameOf(match.submitted_by),
              other: nameOf(match.no_show_user),
            })}
          </Text>
        </Card>
      ) : sets.length > 0 ? (
        <ScoreDisplay
          playerA={nameA}
          playerB={nameB}
          sets={sets}
          winner={winner}
          caption={[match.court_name, formatDateTime(match.scheduled_at, t)]
            .filter(Boolean)
            .join(' · ')}
        />
      ) : (
        <Card className="gap-2">
          <Text variant="subheading">
            {nameA} – {nameB}
          </Text>
          <Text variant="caption">{t('admin.disputes.noScore')}</Text>
        </Card>
      )}

      <Card className="gap-3">
        {match.unfinished ? (
          <View className="flex-row">
            <Badge tone="warning" label={t('admin.disputes.unfinished')} />
          </View>
        ) : null}
        <Field label={t('admin.disputes.reason')}>
          <Text selectable>{match.dispute_reason ?? ''}</Text>
        </Field>
        <Text variant="caption">
          {t('admin.disputes.submittedBy', { name: nameOf(match.submitted_by) })}
          {match.submitted_at ? ` · ${formatDateTime(match.submitted_at, t)}` : ''}
        </Text>
      </Card>

      <View className="gap-2">
        <Button
          size="lg"
          label={t('admin.disputes.confirm')}
          onPress={() => {
            resolve.reset();
            confirmSheet.current?.present();
          }}
        />
        <Button
          variant="ghostDanger"
          label={t('admin.disputes.void')}
          onPress={() => {
            resolve.reset();
            voidSheet.current?.present();
          }}
        />
      </View>

      <ConfirmSheet
        ref={confirmSheet}
        title={t('admin.disputes.confirm')}
        body={t('admin.disputes.confirmBody')}
        confirmLabel={t('admin.disputes.confirm')}
        loading={resolve.isPending}
        error={failed}
        onConfirm={() => submit('confirm')}
      />
      <ConfirmSheet
        ref={voidSheet}
        title={t('admin.disputes.void')}
        body={t('admin.disputes.voidBody')}
        confirmLabel={t('admin.disputes.void')}
        danger
        loading={resolve.isPending}
        error={failed}
        onConfirm={() => submit('void')}
      />
    </Screen>
  );
}
