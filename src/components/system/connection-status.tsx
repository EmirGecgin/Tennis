import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Badge, Button, ListItem, Text, type BadgeTone } from '@/components/ui';
import { useSupabaseHealth, type ConnectionState } from '@/hooks/use-supabase-health';

const tone: Record<ConnectionState, BadgeTone> = {
  missing: 'warning',
  checking: 'neutral',
  ok: 'success',
  error: 'danger',
};

/** Faz 0 doğrulaması: Supabase projesine erişilebiliyor mu? */
export function ConnectionStatus() {
  const { t } = useTranslation();
  const { state, retry } = useSupabaseHealth();

  return (
    <View>
      <ListItem
        title={t('connection.title')}
        trailing={<Badge tone={tone[state]} label={t(`connection.${state}`)} />}
        divider={false}
      />
      {state === 'missing' ? <Text variant="caption">{t('connection.missingHint')}</Text> : null}
      {state === 'error' ? (
        <Button
          variant="outline"
          size="sm"
          containerClassName="self-start"
          label={t('connection.retry')}
          onPress={() => void retry()}
        />
      ) : null}
    </View>
  );
}
