import { Fragment, type ReactNode } from 'react';
import { Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CodeBlock } from '../code/CodeBlock';
import type { CodeLanguage } from '../../types/content';

/**
 * Mini-markdown renderer for content strings.
 * Supports: paragraphs, - / * bullets, 1. numbered lists, | tables |, > callouts, ### headings,
 * ``` fenced code ```, **bold**, *italic*, `code`, [links](url).
 */
export function Prose({ text, className = '' }: { text?: string; className?: string }) {
  if (!text) return null;
  return <div className={`prose-body text-[15px] leading-relaxed text-fg-soft ${className}`}>{renderBlocks(text)}</div>;
}

type Block =
  | { kind: 'p'; lines: string[] }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'table'; rows: string[][] }
  | { kind: 'quote'; lines: string[] }
  | { kind: 'h'; level: number; text: string };

function parse(text: string): Block[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i++;
      continue;
    }
    const fence = trimmed.match(/^```(\w+)?/);
    if (fence) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) buf.push(lines[i++]);
      i++; // closing fence
      blocks.push({ kind: 'code', lang: fence[1] ?? 'text', code: dedent(buf).join('\n') });
      continue;
    }
    const h = trimmed.match(/^(#{2,4})\s+(.*)$/);
    if (h) {
      blocks.push({ kind: 'h', level: h[1].length, text: h[2] });
      i++;
      continue;
    }
    if (trimmed.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = lines[i]
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      blocks.push({ kind: 'table', rows });
      continue;
    }
    if (trimmed.startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) buf.push(lines[i++].trim().replace(/^>\s?/, ''));
      blocks.push({ kind: 'quote', lines: buf });
      continue;
    }
    const isUl = (l: string) => /^\s*[-*•]\s+/.test(l);
    const isOl = (l: string) => /^\s*\d+[.)]\s+/.test(l);
    if (isUl(line) || isOl(line)) {
      const ordered = isOl(line);
      const items: string[] = [];
      while (i < lines.length && lines[i].trim()) {
        const l = lines[i];
        if ((ordered && isOl(l)) || (!ordered && isUl(l))) {
          items.push(l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''));
        } else if (isUl(l) || isOl(l)) {
          // nested / mixed list marker: keep as its own item, indented with a dash
          items.push(l.trim());
        } else {
          items[items.length - 1] += ' ' + l.trim();
        }
        i++;
      }
      blocks.push({ kind: ordered ? 'ol' : 'ul', items });
      continue;
    }
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('|') &&
      !isUl(lines[i]) &&
      !isOl(lines[i])
    ) {
      buf.push(lines[i].trim());
      i++;
    }
    blocks.push({ kind: 'p', lines: buf });
  }
  return blocks;
}

function dedent(lines: string[]): string[] {
  const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^\s*/)![0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min));
}

const LANGS: CodeLanguage[] = ['python', 'bash', 'powershell', 'json', 'http', 'text', 'dockerfile', 'yaml', 'toml', 'ini', 'sql', 'javascript', 'typescript', 'html', 'nginx'];
function asLang(l: string): CodeLanguage {
  const map: Record<string, CodeLanguage> = { py: 'python', sh: 'bash', shell: 'bash', console: 'bash', ps1: 'powershell', js: 'javascript', ts: 'typescript', yml: 'yaml', docker: 'dockerfile', env: 'ini', tsx: 'typescript', jsx: 'javascript' };
  const v = (map[l] ?? l) as CodeLanguage;
  return LANGS.includes(v) ? v : 'text';
}

function renderBlocks(text: string): ReactNode {
  return parse(text).map((b, idx) => {
    switch (b.kind) {
      case 'p':
        return (
          <p key={idx}>
            {b.lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && ' '}
                {inline(l)}
              </Fragment>
            ))}
          </p>
        );
      case 'ul':
        return (
          <ul key={idx}>
            {b.items.map((it, j) => (
              <li key={j}>{inline(it)}</li>
            ))}
          </ul>
        );
      case 'ol':
        return (
          <ol key={idx}>
            {b.items.map((it, j) => (
              <li key={j}>{inline(it)}</li>
            ))}
          </ol>
        );
      case 'code':
        return (
          <div key={idx} className="my-3">
            <CodeBlock code={b.code} language={asLang(b.lang)} compact />
          </div>
        );
      case 'table':
        return (
          <div key={idx} className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  {b.rows[0]?.map((c, j) => (
                    <th key={j}>{inline(c)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.slice(1).map((r, j) => (
                  <tr key={j}>
                    {r.map((c, k) => (
                      <td key={k}>{inline(c)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case 'quote':
        return (
          <div key={idx} className="my-3 flex gap-2.5 rounded-lg border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-[14px]">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" />
            <div>{b.lines.map((l, j) => <div key={j}>{inline(l)}</div>)}</div>
          </div>
        );
      case 'h':
        return (
          <h4 key={idx} className="mt-4 mb-1.5 text-[15px] font-semibold text-fg">
            {inline(b.text)}
          </h4>
        );
    }
  });
}

/** Inline formatting: `code`, **bold**, *italic*, [link](url). Code spans are protected first. */
export function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))|(\*[^*\s][^*]*\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const tok = m[0];
    if (m[1]) out.push(<code key={k++} className="inline">{tok.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={k++}>{inline(tok.slice(2, -2))}</strong>);
    else if (m[3]) {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/)!;
      const external = /^https?:/.test(lm[2]);
      // Internal links: "/topics/cors", "#/topic/cors" or "topic:cors" all navigate inside the app.
      const internal = lm[2].match(/^(?:#?\/topics?\/|topic:)([\w-]+)$/);
      if (internal) out.push(<Link key={k++} to={`/topics/${internal[1]}`}>{lm[1]}</Link>);
      else if (lm[2].startsWith('/')) out.push(<Link key={k++} to={lm[2]}>{lm[1]}</Link>);
      else
        out.push(
          <a key={k++} href={lm[2]} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
            {lm[1]}
          </a>,
        );
    } else if (m[4]) out.push(<em key={k++}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}
