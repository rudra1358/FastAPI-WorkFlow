import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Minus, Send, X } from 'lucide-react';
import { VisualFrame } from '../Player';

interface RouteDef {
  method: string;
  path: string;
  fn: string;
  types: Record<string, 'int' | 'str' | 'path'>;
}

const ROUTES: RouteDef[] = [
  { method: 'GET', path: '/users/me', fn: 'read_current_user()', types: {} },
  { method: 'GET', path: '/users/{user_id}', fn: 'read_user(user_id: int)', types: { user_id: 'int' } },
  { method: 'POST', path: '/users', fn: 'create_user(user: UserIn)', types: {} },
  { method: 'GET', path: '/items/{item_id}', fn: 'read_item(item_id: int)', types: { item_id: 'int' } },
  { method: 'DELETE', path: '/items/{item_id}', fn: 'delete_item(item_id: int)', types: { item_id: 'int' } },
  { method: 'GET', path: '/files/{file_path:path}', fn: 'read_file(file_path: str)', types: { file_path: 'path' } },
];

const PRESETS = [
  ['GET', '/users/me'],
  ['GET', '/users/42'],
  ['GET', '/users/abc'],
  ['PUT', '/items/7'],
  ['GET', '/files/docs/report.pdf'],
  ['GET', '/orders'],
] as const;

function toRegex(path: string) {
  const names: string[] = [];
  const re = path.replace(/\{(\w+)(?::(\w+))?\}/g, (_, name, conv) => {
    names.push(name);
    return conv === 'path' ? '(.*)' : '([^/]+)';
  });
  return { re: new RegExp(`^${re}$`), names };
}

type Check = { state: 'full' | 'partial' | 'none'; params?: Record<string, string> };

function evaluate(method: string, url: string): Check[] {
  const path = url.split('?')[0];
  return ROUTES.map((r) => {
    const { re, names } = toRegex(r.path);
    const m = path.match(re);
    if (!m) return { state: 'none' };
    const params = Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])]));
    return { state: r.method === method ? 'full' : 'partial', params };
  });
}

/**
 * Interactive simulation of Starlette's router: routes are checked IN ORDER; the first full match
 * (path + method) wins. A path match with the wrong method is remembered → 405 if nothing else matches.
 * Path params are then converted by Pydantic (int conversion failure → 422).
 */
export function RouteMatchingVisual({ title, caption }: { title: string; caption?: string }) {
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('/users/42');
  const [checks, setChecks] = useState<Check[]>([]);
  const [shown, setShown] = useState(-1);

  const send = (m = method, u = url) => {
    setChecks(evaluate(m, u));
    setShown(-1);
  };

  useEffect(() => {
    if (!checks.length) return;
    const winner = checks.findIndex((c) => c.state === 'full');
    const last = winner >= 0 ? winner : checks.length - 1;
    if (shown >= last) return;
    const id = setTimeout(() => setShown((s) => s + 1), shown < 0 ? 100 : 450);
    return () => clearTimeout(id);
  }, [checks, shown]);

  const winner = checks.findIndex((c) => c.state === 'full');
  const done = checks.length > 0 && shown >= (winner >= 0 ? winner : checks.length - 1);
  let outcome: { code: number; text: string; body: string } | null = null;
  if (done) {
    if (winner >= 0) {
      const r = ROUTES[winner];
      const params = checks[winner].params ?? {};
      const bad = Object.entries(params).find(([k, v]) => r.types[k] === 'int' && !/^[-+]?\d+$/.test(v));
      if (bad) {
        outcome = {
          code: 422,
          text: `Route matched, but "${bad[1]}" can't be converted to int — validation fails before ${r.fn.split('(')[0]}() runs.`,
          body: JSON.stringify({ detail: [{ type: 'int_parsing', loc: ['path', bad[0]], msg: 'Input should be a valid integer, unable to parse string as an integer', input: bad[1] }] }, null, 1),
        };
      } else {
        const args = Object.entries(params).map(([k, v]) => `${k}=${r.types[k] === 'int' ? Number(v) : JSON.stringify(v)}`).join(', ');
        outcome = { code: 200, text: `FastAPI calls ${r.fn.split('(')[0]}(${args})`, body: '' };
      }
    } else if (checks.some((c) => c.state === 'partial')) {
      outcome = { code: 405, text: 'The path exists, but not for this HTTP method.', body: '{"detail": "Method Not Allowed"}' };
    } else {
      outcome = { code: 404, text: 'No route matches this path.', body: '{"detail": "Not Found"}' };
    }
  }

  return (
    <VisualFrame title={title} caption={caption ?? 'Send a request and watch the router test each route in the order it was defined.'}>
      <div className="mb-3 flex flex-wrap gap-2">
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="rounded-lg border border-line bg-panel-2 px-2 py-1.5 font-mono text-[13px] text-fg">
          {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          className="min-w-0 flex-1 rounded-lg border border-line bg-panel-2 px-3 py-1.5 font-mono text-[13px] text-fg outline-none focus:border-accent"
        />
        <button onClick={() => send()} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-[13px] font-medium text-white">
          <Send className="size-4" /> Send
        </button>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {PRESETS.map(([m, u]) => (
          <button
            key={m + u}
            onClick={() => {
              setMethod(m);
              setUrl(u);
              send(m, u);
            }}
            className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[11.5px] text-muted hover:border-accent hover:text-accent"
          >
            {m} {u}
          </button>
        ))}
      </div>
      <div className="space-y-1.5">
        {ROUTES.map((r, i) => {
          const c = i <= shown ? checks[i] : undefined;
          const isWinner = done && i === winner;
          return (
            <motion.div
              key={i}
              animate={{ x: i === shown && !done ? 4 : 0 }}
              className={`flex items-center gap-3 rounded-lg border px-3 py-2 font-mono text-[12.5px] ${isWinner ? 'border-emerald-500 bg-emerald-500/10' : c?.state === 'partial' ? 'border-amber-500/50 bg-amber-500/8' : 'border-line bg-panel-2'} ${c?.state === 'none' ? 'opacity-55' : ''}`}
            >
              <span className="w-5 text-faint">{i + 1}</span>
              <span className="w-14 font-semibold text-accent">{r.method}</span>
              <span className="flex-1 text-fg">{r.path}</span>
              <span className="hidden text-muted md:inline">{r.fn}</span>
              <span className="w-28 text-right text-[11.5px]">
                {!c ? (
                  <Minus className="ml-auto size-4 text-faint" />
                ) : c.state === 'full' ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><Check className="size-4" />match</span>
                ) : c.state === 'partial' ? (
                  <span className="text-amber-600 dark:text-amber-400">path ok, method ✗</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-faint"><X className="size-4" />no match</span>
                )}
              </span>
            </motion.div>
          );
        })}
      </div>
      {outcome && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`mt-4 rounded-xl border p-3.5 ${outcome.code === 200 ? 'border-emerald-500/40 bg-emerald-500/8' : 'border-rose-500/40 bg-rose-500/8'}`}>
          <div className="font-mono text-[13px] font-semibold text-fg">{outcome.code} {({ 200: 'OK', 404: 'Not Found', 405: 'Method Not Allowed', 422: 'Unprocessable Content' } as Record<number, string>)[outcome.code]}</div>
          <div className="mt-1 text-[14px] text-fg-soft">{outcome.text}</div>
          {outcome.body && <pre className="mt-2 overflow-x-auto rounded-lg bg-code p-2.5 font-mono text-[11.5px] text-fg-soft">{outcome.body}</pre>}
        </motion.div>
      )}
      <p className="mt-3 text-[12.5px] text-muted">
        Try <code className="font-mono">GET /users/me</code>: it works only because <code className="font-mono">/users/me</code> is declared <b>before</b> <code className="font-mono">/users/{'{user_id}'}</code>. Swap them and “me” would fail int conversion.
      </p>
    </VisualFrame>
  );
}
