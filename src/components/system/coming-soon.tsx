import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/system/screen';
import { EmptyState } from '@/components/ui';

/** Henüz yapılmamış sekmeler için "yakında" ekranı. */
export function ComingSoon({ section }: { section: 'discover' | 'coaches' | 'courts' }) {
  const { t } = useTranslation();

  return (
    <Screen inTabs scroll>
      <EmptyState
        title={t(`soon.${section}.title`)}
        description={t(`soon.${section}.description`)}
      />
    </Screen>
  );
}
