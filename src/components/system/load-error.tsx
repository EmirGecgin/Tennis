import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/ui';

type LoadErrorProps = { onRetry: () => void; title?: string; className?: string };

/**
 * Veri okunamadı (çoğu zaman bağlantı). "Bulunamadı" ya da "boş" demek yerine
 * gösterilir: kişi içeriğin gerçekten olmadığını sanmasın, tekrar deneyebilsin.
 */
export function LoadError({ onRetry, title, className }: LoadErrorProps) {
  const { t } = useTranslation();
  return (
    <EmptyState
      className={className}
      title={title ?? t('common.loadError.title')}
      description={t('common.loadError.description')}
      action={{ label: t('common.retry'), onPress: onRetry }}
    />
  );
}
