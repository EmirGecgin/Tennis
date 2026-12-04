import * as React from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Input, Sheet, Text, type SheetRef } from '@/components/ui';
import { ADMIN_NOTE_MAX } from '@/lib/admin';

type NoteOptions = {
  label: string;
  /** Doluysa en az bu kadar karakter istenir. */
  minLength?: number;
  requiredMessage?: string;
  maxLength?: number;
};

type ConfirmSheetProps = {
  ref?: React.Ref<SheetRef>;
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  note?: NoteOptions;
  loading?: boolean;
  error?: string | null;
  /** Ek alanlar (ör. askı süresi seçimi). */
  children?: React.ReactNode;
  onConfirm: (note: string) => void;
};

/** Admin işlemlerinin onay sayfası: ne olacağını söyler, gerekirse not ister. */
export function ConfirmSheet({
  ref,
  title,
  body,
  confirmLabel,
  danger,
  note,
  loading,
  error,
  children,
  onConfirm,
}: ConfirmSheetProps) {
  const { t } = useTranslation();
  const [value, setValue] = React.useState('');
  const [touched, setTouched] = React.useState(false);
  const sheet = React.useRef<SheetRef>(null);
  React.useImperativeHandle(ref, () => sheet.current as SheetRef);

  const tooShort = Boolean(note?.minLength && value.trim().length < note.minLength);
  const confirm = () => {
    setTouched(true);
    if (tooShort) return;
    onConfirm(value.trim());
  };

  return (
    <Sheet
      ref={sheet}
      title={title}
      onDismiss={() => {
        setValue('');
        setTouched(false);
      }}
    >
      <Text>{body}</Text>
      {children}
      {note ? (
        <Input
          label={note.label}
          value={value}
          onChangeText={setValue}
          maxLength={note.maxLength ?? ADMIN_NOTE_MAX}
          multiline
          className="h-24 py-3"
          textAlignVertical="top"
          error={touched && tooShort ? note.requiredMessage : undefined}
        />
      ) : null}
      {error ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {error}
        </Text>
      ) : null}
      <Button
        variant={danger ? 'danger' : 'primary'}
        size="lg"
        label={confirmLabel}
        loading={loading}
        onPress={confirm}
      />
      <Button
        variant="ghost"
        label={t('common.cancel')}
        disabled={loading}
        onPress={() => sheet.current?.dismiss()}
      />
    </Sheet>
  );
}
