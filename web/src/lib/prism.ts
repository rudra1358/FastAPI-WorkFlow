/**
 * prism-react-renderer ships a small set of grammars. We register a few more
 * (bash, powershell, docker, toml, ini, http, nginx) from prismjs on its Prism instance.
 */
import { Prism } from 'prism-react-renderer';

(globalThis as unknown as { Prism: typeof Prism }).Prism = Prism;

let loaded: Promise<void> | null = null;
export function loadExtraLanguages(): Promise<void> {
  if (!loaded) {
    loaded = Promise.all([
      import('prismjs/components/prism-bash'),
      import('prismjs/components/prism-powershell'),
      import('prismjs/components/prism-docker'),
      import('prismjs/components/prism-toml'),
      import('prismjs/components/prism-ini'),
      import('prismjs/components/prism-http'),
      import('prismjs/components/prism-nginx'),
    ]).then(() => undefined);
  }
  return loaded;
}

export const PRISM_LANG: Record<string, string> = {
  python: 'python',
  bash: 'bash',
  powershell: 'powershell',
  json: 'json',
  http: 'http',
  text: 'text',
  dockerfile: 'docker',
  yaml: 'yaml',
  toml: 'toml',
  ini: 'ini',
  sql: 'sql',
  javascript: 'javascript',
  typescript: 'typescript',
  html: 'markup',
  nginx: 'nginx',
};
