import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { EmptyState, Skeleton, Text } from '@/components/ui';

type Empty = { title: string; description?: string };

type AdminQueryProps<T> = {
  query: UseQueryResult<T[]>;
  empty: Empty;
  children: (rows: T[]) => React.ReactNode;
};

/** Admin listelerinin ortak yükleniyor / hata / boş durumları. */
export function AdminQuery<T>({ query, empty, children }: AdminQueryProps<T>) {
  const { t } = useTranslation();
  if (query.isPending) {
    return (
      <View className="gap-3" testID="admin-loading">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </View>
    );
  }
  if (query.isError) {
    return (
      <EmptyState
        title={t('admin.error.title')}
        description={t('admin.error.description')}
        action={{ label: t('common.retry'), onPress: () => void query.refetch() }}
      />
    );
  }
  if (query.data.length === 0) {
    return <EmptyState title={empty.title} description={empty.description} />;
  }
  return <>{children(query.data)}</>;
}

/** Detay ekranı: kayıt listede yoksa (kapatılmış ya da yüklenemedi). */
export function AdminGone({ loading, onRetry }: { loading: boolean; onRetry: () => void }) {
  const { t } = useTranslation();
  if (loading) {
    return (
      <View className="gap-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-16" />
      </View>
    );
  }
  return (
    <EmptyState
      title={t('admin.gone.title')}
      description={t('admin.gone.description')}
      action={{ label: t('common.retry'), onPress: onRetry }}
    />
  );
}

/** Kısa etiket + değer satırı (detay kartlarında). */
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-1">
      <Text variant="label">{label}</Text>
      {children}
    </View>
  );
}
