import { Plus, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Controller, useFieldArray, type Control } from 'react-hook-form';

import { Button, Card, Input, Text } from '@/components/ui';
import { CERTIFICATIONS_MAX, type CoachFormValues } from '@/lib/validation/coach';

type CertificationFieldsProps = {
  control: Control<CoachFormValues>;
  errorText: (message: string | undefined) => string | undefined;
};

/** Sertifika listesi: ad zorunlu, veren kurum ve yıl isteğe bağlı; en fazla 10. */
export function CertificationFields({ control, errorText }: CertificationFieldsProps) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({ control, name: 'certifications' });

  return (
    <View className="gap-3">
      {fields.length === 0 ? (
        <Text variant="caption">{t('coachForm.certsEmpty')}</Text>
      ) : (
        fields.map((field, index) => (
          <Card key={field.id} className="gap-3">
            <Controller
              control={control}
              name={`certifications.${index}.name`}
              render={({ field: input, fieldState }) => (
                <Input
                  label={t('coachForm.certName')}
                  placeholder={t('coachForm.certNamePlaceholder')}
                  value={input.value}
                  onChangeText={input.onChange}
                  error={errorText(fieldState.error?.message)}
                />
              )}
            />
            <View className="flex-row gap-3">
              <Controller
                control={control}
                name={`certifications.${index}.issuer`}
                render={({ field: input, fieldState }) => (
                  <Input
                    label={t('coachForm.certIssuer')}
                    placeholder={t('coachForm.certIssuerPlaceholder')}
                    value={input.value}
                    onChangeText={input.onChange}
                    error={errorText(fieldState.error?.message)}
                    containerClassName="flex-1"
                  />
                )}
              />
              <Controller
                control={control}
                name={`certifications.${index}.year`}
                render={({ field: input, fieldState }) => (
                  <Input
                    label={t('coachForm.certYear')}
                    placeholder="2019"
                    value={input.value}
                    onChangeText={input.onChange}
                    error={errorText(fieldState.error?.message)}
                    keyboardType="number-pad"
                    maxLength={4}
                    containerClassName="w-28"
                  />
                )}
              />
            </View>
            <View className="items-start">
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                label={t('coachForm.certRemove')}
                onPress={() => remove(index)}
              />
            </View>
          </Card>
        ))
      )}
      {fields.length < CERTIFICATIONS_MAX ? (
        <View className="items-start">
          <Button
            variant="secondary"
            icon={Plus}
            label={t('coachForm.certAdd')}
            onPress={() => append({ name: '', issuer: '', year: '' })}
          />
        </View>
      ) : null}
    </View>
  );
}
