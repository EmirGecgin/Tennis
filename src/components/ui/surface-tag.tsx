import { useTranslation } from 'react-i18next';
import { View, type ViewProps } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { CourtSurface } from '@/types/domain';

const swatch: Record<CourtSurface, string> = {
  hard: 'bg-court-hard',
  clay: 'bg-court-clay',
  grass: 'bg-court-grass',
  carpet: 'bg-court-carpet',
};

type SurfaceTagProps = ViewProps & { surface: CourtSurface };

/** Kort zemini: renk örneği + ad. Renk tek başına anlam taşımaz. */
function SurfaceTag({ surface, className, ...props }: SurfaceTagProps) {
  const { t } = useTranslation();

  return (
    <View className={cn('flex-row items-center gap-2 self-start', className)} {...props}>
      <View className={cn('h-3 w-5 rounded-[3px]', swatch[surface])} />
      <Text variant="label" className="text-text">
        {t(`surface.${surface}`)}
      </Text>
    </View>
  );
}

export { SurfaceTag, swatch as surfaceColorClass };
