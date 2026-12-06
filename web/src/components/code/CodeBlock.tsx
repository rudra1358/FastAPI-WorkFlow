import { useEffect, useState } from 'react';
import { Highlight, themes } from 'prism-react-renderer';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { loadExtraLanguages, PRISM_LANG } from '../../lib/prism';
import { useTheme } from '../../lib/theme';
import type { CodeLanguage } from '../../types/content';

export function useCopy(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);
  return [
    copied,
    (text: string) => {
      navigator.clipboard?.writeText(text).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      });
    },
  ];
}

let extraReady = false;
function usePrismReady() {
  const [ready, setReady] = useState(extraReady);
  useEffect(() => {
    if (!extraReady)
      loadExtraLanguages().then(() => {
        extraReady = true;
        setReady(true);
      });
  }, []);
  return ready;
}

/** Parse "3", "3-5", "1,4-6" into a set of 1-based line numbers. */
export function parseLines(spec?: string): Set<number> {
  const set = new Set<number>();
  if (!spec) return set;
  for (const part of spec.split(',')) {
    const [a, b] = part.split(/[-–]/).map((x) => parseInt(x.trim(), 10));
    if (!Number.isFinite(a)) continue;
    for (let i = a; i <= (Number.isFinite(b) ? b : a); i++) set.add(i);
  }
  return set;
}

interface Props {
  code: string;
  language: CodeLanguage;
  filename?: string;
  compact?: boolean;
  highlight?: Set<number>;
  onLineClick?: (line: number) => void;
  maxHeight?: number;
  showHeader?: boolean;
  headerRight?: React.ReactNode;
}

export function CodeBlock({ code, language, filename, compact, highlight, onLineClick, maxHeight, showHeader = true, headerRight }: Props) {
  usePrismReady();
  const [theme] = useTheme();
  const [copied, copy] = useCopy();
  const prismTheme = theme === 'dark' ? themes.vsDark : themes.github;
  const lang = PRISM_LANG[language] ?? 'text';
  const hasHighlight = !!highlight && highlight.size > 0;
  const showNumbers = !compact && code.split('\n').length > 1;

  return (
    <div className="group/code overflow-hidden rounded-xl border border-line bg-code">
      {showHeader && (
        <div className="flex items-center gap-2 border-b border-line bg-panel-2 px-3 py-1.5">
          <FileCode2 className="size-3.5 text-faint" />
          <span className="truncate font-mono text-[12px] text-muted">{filename ?? language}</span>
          <div className="ml-auto flex items-center gap-1">
            {headerRight}
            <button
              onClick={() => copy(code)}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] text-muted hover:bg-panel-3 hover:text-fg"
              title="Copy code"
            >
              {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      )}
      <Highlight code={code.replace(/\n$/, '')} language={lang} theme={prismTheme}>
        {({ tokens, getLineProps, getTokenProps }) => (
          <pre
            className="overflow-auto py-3 font-mono text-[12.5px] leading-[1.65]"
            style={{ background: 'transparent', maxHeight }}
          >
            {tokens.map((line, i) => {
              const n = i + 1;
              const on = highlight?.has(n);
              const lp = getLineProps({ line });
              return (
                <div
                  key={i}
                  {...lp}
                  onClick={onLineClick ? () => onLineClick(n) : undefined}
                  className={`flex px-3 ${onLineClick ? 'cursor-pointer' : ''} ${on ? 'bg-accent/15' : ''} ${hasHighlight && !on ? 'opacity-45' : ''} transition-opacity`}
                  style={{ ...lp.style, boxShadow: on ? 'inset 2px 0 0 var(--accent)' : undefined }}
                >
                  {showNumbers && <span className="mr-4 inline-block w-6 shrink-0 select-none text-right text-faint">{n}</span>}
                  <span className="whitespace-pre">
                    {line.map((token, key) => (
                      <span key={key} {...getTokenProps({ token })} />
                    ))}
                    {line.length === 1 && line[0].empty ? '\n' : ''}
                  </span>
                </div>
              );
            })}
          </pre>
        )}
      </Highlight>
    </div>
  );
}
