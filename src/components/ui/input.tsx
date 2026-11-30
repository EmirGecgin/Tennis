import * as React from 'react';
import { TextInput, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { useThemeColors } from '@/theme';

type InputProps = React.ComponentProps<typeof TextInput> & {
  label: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
};

function Input({
  label,
  error,
  hint,
  containerClassName,
  className,
  editable,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const colors = useThemeColors();
  const [focused, setFocused] = React.useState(false);

  return (
    <View className={cn('gap-2', containerClassName)}>
      <Text variant="label">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        editable={editable}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        className={cn(
          // Satır yüksekliği verilmez: iOS'ta tek satırlık girişte metni kaydırır.
          'h-[52px] rounded-button border border-line bg-surface px-4 font-body text-[16px] text-text',
          focused && 'border-primary',
          error && 'border-danger',
          editable === false && 'opacity-50',
          className,
        )}
        {...props}
      />
      {error ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption">{hint}</Text>
      ) : null}
    </View>
  );
}

export { Input };
export type { InputProps };
