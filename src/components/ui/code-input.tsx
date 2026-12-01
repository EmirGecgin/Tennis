import * as React from 'react';
import { TextInput, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type CodeInputProps = {
  value: string;
  onChange: (value: string) => void;
  length: number;
  accessibilityLabel: string;
  error?: string;
  /** Doğrulanırken soluk görünür; klavye odağı kaybolmasın diye alan kapatılmaz. */
  busy?: boolean;
  autoFocus?: boolean;
};

/** Tabela hanelerine benzeyen kod girişi; tek bir görünmez metin alanı yazmayı karşılar. */
function CodeInput({
  value,
  onChange,
  length,
  accessibilityLabel,
  error,
  busy = false,
  autoFocus = false,
}: CodeInputProps) {
  const [focused, setFocused] = React.useState(false);
  const active = Math.min(value.length, length - 1);

  return (
    <View className="gap-2">
      {/* `collapsable={false}`: solukluk eklenince yerel görünüm yeniden kurulmasın, odak kaybolmasın. */}
      <View collapsable={false} className={cn('h-16 flex-row gap-2', busy && 'opacity-50')}>
        {Array.from({ length }, (_, index) => (
          <View
            key={index}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            className={cn(
              'flex-1 items-center justify-center rounded-button border-2 bg-surface',
              focused && index === active ? 'border-primary' : 'border-line',
              error && 'border-danger',
            )}
          >
            <Text variant="stat" className="text-[34px] leading-[38px]">
              {value[index] ?? ''}
            </Text>
          </View>
        ))}
        <TextInput
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={error}
          value={value}
          onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, length))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus={autoFocus}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          caretHidden
          selectionColor="transparent"
          className="absolute bottom-0 left-0 right-0 top-0 text-transparent"
        />
      </View>
      {error ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export { CodeInput };
