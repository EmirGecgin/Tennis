import { router } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminQuery } from '@/components/admin/admin-query';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Avatar, Badge, Input, ListItem, Text } from '@/components/ui';
import type { AdminUser } from '@/api/admin';
import { useAdminUsers } from '@/hooks/use-admin';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { isSuspended } from '@/lib/admin';

const SEARCH_DELAY_MS = 300;

function UserRow({ user, query, last }: { user: AdminUser; query: string; last: boolean }) {
  const { t } = useTranslation();
  const avatarUrl = useAvatarUrl(user.avatar_url);
  return (
    <ListItem
      title={user.full_name}
      subtitle={[t(`role.${user.role}`), user.district].join(' · ')}
      leading={<Avatar name={user.full_name} uri={avatarUrl} size="sm" />}
      divider={!last}
      trailing={
        isSuspended(user.suspended_until) ? (
          <Badge tone="danger" label={t('admin.users.suspended')} />
        ) : user.open_reports > 0 ? (
          <Badge
            tone="warning"
            label={String(user.open_reports)}
            accessibilityLabel={t('admin.users.openReports', { count: user.open_reports })}
          />
        ) : null
      }
      onPress={() =>
        router.push({ pathname: '/admin/user/[id]', params: { id: user.user_id, q: query } })
      }
    />
  );
}

/** Kullanıcı ara: ada göre, en fazla 50 sonuç. */
export default function AdminUsersScreen() {
  const { t } = useTranslation();
  const [text, setText] = React.useState('');
  const [query, setQuery] = React.useState('');
  React.useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);
  const users = useAdminUsers(query);

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('admin.sections.users')} onBack={() => router.back()} />}
    >
      <Input
        label={t('admin.users.searchLabel')}
        placeholder={t('admin.users.searchPlaceholder')}
        value={text}
        onChangeText={setText}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      {query.length < 2 ? (
        <Text variant="caption">{t('admin.users.hint')}</Text>
      ) : (
        <AdminQuery query={users} empty={t('admin.users.empty', { returnObjects: true })}>
          {(rows) => (
            <View>
              {rows.map((user, index) => (
                <UserRow
                  key={user.user_id}
                  user={user}
                  query={query}
                  last={index === rows.length - 1}
                />
              ))}
            </View>
          )}
        </AdminQuery>
      )}
    </Screen>
  );
}
