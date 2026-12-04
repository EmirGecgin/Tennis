import { router } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminQuery } from '@/components/admin/admin-query';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Badge, ListItem, SegmentedControl } from '@/components/ui';
import type { AdminReport, ReportStatus } from '@/api/admin';
import { useAdminReports } from '@/hooks/use-admin';
import { notificationTime } from '@/lib/notification-text';

const STATUSES = ['open', 'actioned', 'dismissed'] as const satisfies readonly ReportStatus[];
type ListStatus = (typeof STATUSES)[number];

function ReportRow({
  report,
  status,
  last,
}: {
  report: AdminReport;
  status: ListStatus;
  last: boolean;
}) {
  const { t } = useTranslation();
  const preview = report.target_text?.trim() || report.target_user_name || t('admin.unknownUser');
  return (
    <ListItem
      title={`${t(`admin.reports.target.${report.target_type}`)} · ${t(`report.reasons.${report.reason}`)}`}
      subtitle={`${preview} · ${notificationTime(report.created_at, t)}`}
      divider={!last}
      trailing={
        status === 'open' && report.target_open_reports > 1 ? (
          <Badge
            tone="warning"
            label={String(report.target_open_reports)}
            accessibilityLabel={t('admin.reports.sameTarget', {
              count: report.target_open_reports,
            })}
          />
        ) : null
      }
      onPress={() =>
        router.push({
          pathname: '/admin/report/[id]',
          params: { id: report.report_id, status },
        })
      }
    />
  );
}

/** Şikâyetler: açıklar en eskiden başlar; kapananlar en son kapanandan. */
export default function AdminReportsScreen() {
  const { t } = useTranslation();
  const [status, setStatus] = React.useState<ListStatus>('open');
  const reports = useAdminReports(status);

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('admin.sections.reports')} onBack={() => router.back()} />}
    >
      <SegmentedControl
        segments={STATUSES.map((value) => ({ value, label: t(`admin.reports.status.${value}`) }))}
        value={status}
        onChange={setStatus}
      />
      <AdminQuery
        query={reports}
        empty={
          status === 'open'
            ? t('admin.reports.empty', { returnObjects: true })
            : t('admin.reports.emptyClosed', { returnObjects: true })
        }
      >
        {(rows) => (
          <View>
            {rows.map((report, index) => (
              <ReportRow
                key={report.report_id}
                report={report}
                status={status}
                last={index === rows.length - 1}
              />
            ))}
          </View>
        )}
      </AdminQuery>
    </Screen>
  );
}
