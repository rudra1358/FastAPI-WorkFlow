import type { LucideProps } from 'lucide-react';
import { ICONS } from '../data/generated/icons';

/**
 * Render a lucide icon by its PascalCase name (content files store icon names as strings).
 * Only icons that appear in the content are bundled: scripts/icons-writer.mjs scans the
 * source for `icon: '…'` and writes the map in src/data/generated/icons.ts.
 */
export function Icon({ name, ...props }: { name?: string } & LucideProps) {
  const Cmp = (name && ICONS[name]) || ICONS.Circle;
  return <Cmp {...props} />;
}
