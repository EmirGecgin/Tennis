import type { LucideIcon, LucideProps } from 'lucide-react-native';
import { cssInterop } from 'nativewind';
import * as React from 'react';

import { TextClassContext } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { ICON_STROKE_WIDTH } from '@/theme';

type IconProps = LucideProps & { as: LucideIcon; className?: string };

function IconImpl({ as: IconComponent, ...props }: IconProps) {
  return <IconComponent {...props} />;
}

// `className` içindeki renk, ikonun `color` prop'una aktarılır.
cssInterop(IconImpl, {
  className: { target: 'style', nativeStyleToProp: { color: true, opacity: true } },
});

/** Tek ikon seti (lucide), tek çizgi kalınlığı. Boyut `size` ile verilir. */
function Icon({ className, size = 20, ...props }: IconProps) {
  const contextClass = React.useContext(TextClassContext);
  return (
    <IconImpl
      className={cn('text-text', contextClass, className)}
      size={size}
      strokeWidth={ICON_STROKE_WIDTH}
      {...props}
    />
  );
}

export { Icon };
