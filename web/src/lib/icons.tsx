import * as Lucide from 'lucide-react';
import type { LucideProps } from 'lucide-react';

type IconCmp = React.ComponentType<LucideProps>;
const registry = Lucide as unknown as Record<string, IconCmp>;

/** Aliases for names that are not in lucide (e.g. brand icons were removed in lucide v1). */
const ALIASES: Record<string, string> = { Github: 'GitBranch', GitHub: 'GitBranch' };

/**
 * Render any lucide icon by its PascalCase name (content files store icon names as strings).
 * Uses the namespace import so legacy alias names (Code2, AlertTriangle…) resolve too.
 */
export function Icon({ name, ...props }: { name?: string } & LucideProps) {
  const key = name ? (ALIASES[name] ?? name) : 'Circle';
  const Cmp = (registry[key] as IconCmp | undefined) ?? (registry[`${key}Icon`] as IconCmp | undefined) ?? registry.Circle;
  return <Cmp {...props} />;
}
