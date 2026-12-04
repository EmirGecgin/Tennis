import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminGone, Field } from '@/components/admin/admin-query';
import { ConfirmSheet } from '@/components/admin/confirm-sheet';
import { MessageImage } from '@/components/chat/message-bubble';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Badge, Button, Card, StarRating, Text, type SheetRef } from '@/components/ui';
import type { AdminReport, ReportStatus } from '@/api/admin';
import { useAdminReports, useResolveReport, useSetCoachHidden } from '@/hooks/use-admin';
import { formatDateTime } from '@/lib/admin';

const STATUSES = ['open', 'actioned', 'dismissed'] as const satisfies readonly ReportStatus[];
/** İçeriği kaldırılabilen hedefler; kullanıcı şikâyetinde "kaldır" yalnızca kapatır. */
const REMOVABLE = ['message', 'review', 'coach', 'user'] as const;
type Removable = (typeof REMOVABLE)[number];

function isRemovable(target: string): target is Removable {
  return (REMOVABLE as readonly string[]).includes(target);
}

function TargetCard({ report }: { report: AdminReport }) {
  const { t } = useTranslation();
  const owner = report.target_user_name ?? t('admin.unknownUser');
  return (
    <Card className="gap-3">
      <View className="flex-row flex-wrap items-center gap-2">
        <Badge label={t(`admin.reports.target.${report.target_type}`)} />
        {report.target_removed ? (
          <Badge tone="danger" label={t('admin.reports.status.actioned')} />
        ) : null}
      </View>
      <Field label={t('admin.reports.owner')}>
        <Text variant="bodyStrong">{owner}</Text>
      </Field>
      <Field label={t('admin.reports.content')}>
        {report.target_rating ? (
          <StarRating
            value={report.target_rating}
            accessibilityLabel={t('admin.reports.rating', { count: report.target_rating })}
          />
        ) : null}
        <Text selectable>{report.target_text?.trim() || t('admin.reports.noText')}</Text>
      </Field>
      {report.target_image ? <MessageImage path={report.target_image} /> : null}
      {report.target_removed ? <Text variant="caption">{t('admin.reports.removed')}</Text> : null}
    </Card>
  );
}

/** Şikâyet ayrıntısı: içerik, neden ve işlem (onay sayfasıyla). */
export default function AdminReportScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id: string; status?: string }>();
  const status = STATUSES.find((value) => value === params.status) ?? 'open';
  const reports = useAdminReports(status);
  const report = reports.data?.find((row) => row.report_id === params.id);
  const resolve = useResolveReport();
  const restore = useSetCoachHidden();
  const removeSheet = React.useRef<SheetRef>(null);
  const dismissSheet = React.useRef<SheetRef>(null);
  const failed = resolve.isError ? t('admin.actionError') : null;

  const submit = (action: 'dismiss' | 'remove', note: string) => {
    if (!report) return;
    resolve.mutate(
      { reportId: report.report_id, action, note },
      {
        onSuccess: () => {
          removeSheet.current?.dismiss();
          dismissSheet.current?.dismiss();
          router.back();
        },
      },
    );
  };

  const header = <ScreenHeader title={t('admin.sections.reports')} onBack={() => router.back()} />;

  if (!report) {
    return (
      <Screen header={header}>
        <AdminGone loading={reports.isPending} onRetry={() => void reports.refetch()} />
      </Screen>
    );
  }

  const target = isRemovable(report.target_type) ? report.target_type : null;
  const ownerId = report.target_user_id;

  return (
    <Screen scroll header={header}>
      <TargetCard report={report} />

      <Card className="gap-3">
        <Field label={t('admin.reports.reason')}>
          <Text variant="bodyStrong">{t(`report.reasons.${report.reason}`)}</Text>
        </Field>
        {report.details ? (
          <Field label={t('admin.reports.details')}>
            <Text selectable>{report.details}</Text>
          </Field>
        ) : null}
        <Text variant="caption">
          {t('admin.reports.reportedBy', { name: report.reporter_name ?? t('admin.unknownUser') })}
          {' · '}
          {formatDateTime(report.created_at, t)}
        </Text>
        {status === 'open' && report.target_open_reports > 1 ? (
          <Text variant="caption">
            {t('admin.reports.sameTarget', { count: report.target_open_reports })}
          </Text>
        ) : null}
        {report.resolution_note ? (
          <Field label={t('admin.reports.note')}>
            <Text>{report.resolution_note}</Text>
          </Field>
        ) : null}
        {report.resolved_at ? (
          <Text variant="caption">
            {t(`admin.reports.status.${status}`)} · {formatDateTime(report.resolved_at, t)}
          </Text>
        ) : null}
      </Card>

      <View className="gap-2">
        {status === 'open' && target ? (
          <Button
            variant={target === 'user' ? 'primary' : 'danger'}
            size="lg"
            label={t(`admin.reports.remove.${target}`)}
            onPress={() => {
              resolve.reset();
              removeSheet.current?.present();
            }}
          />
        ) : null}
        {status === 'open' ? (
          <Button
            variant="outline"
            label={t('admin.reports.dismiss')}
            onPress={() => {
              resolve.reset();
              dismissSheet.current?.present();
            }}
          />
        ) : null}
        {status === 'actioned' && report.target_type === 'coach' ? (
          <Button
            variant="outline"
            label={t('admin.reports.restoreCoach')}
            loading={restore.isPending}
            onPress={() => restore.mutate({ coachId: report.target_id, hidden: false })}
          />
        ) : null}
        {restore.isError ? (
          <Text variant="caption" className="text-danger" accessibilityLiveRegion="polite">
            {t('admin.actionError')}
          </Text>
        ) : null}
        {ownerId && report.target_user_name ? (
          <Button
            variant="ghost"
            label={t('admin.reports.manageUser')}
            onPress={() =>
              router.push({
                pathname: '/admin/user/[id]',
                params: { id: ownerId, q: report.target_user_name ?? '' },
              })
            }
          />
        ) : null}
      </View>

      {target ? (
        <ConfirmSheet
          ref={removeSheet}
          title={t(`admin.reports.remove.${target}`)}
          body={t(`admin.reports.removeBody.${target}`)}
          confirmLabel={t(`admin.reports.remove.${target}`)}
          danger={target !== 'user'}
          note={{ label: t('admin.reports.noteLabel') }}
          loading={resolve.isPending}
          error={failed}
          onConfirm={(note) => submit('remove', note)}
        />
      ) : null}
      <ConfirmSheet
        ref={dismissSheet}
        title={t('admin.reports.dismiss')}
        body={t('admin.reports.dismissBody')}
        confirmLabel={t('admin.reports.dismiss')}
        note={{ label: t('admin.reports.noteLabel') }}
        loading={resolve.isPending}
        error={failed}
        onConfirm={(note) => submit('dismiss', note)}
      />
    </Screen>
  );
}
