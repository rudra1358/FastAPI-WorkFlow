import { useEffect, useMemo, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { AlertTriangle, Check, Copy, Info, Loader2, Play, RotateCcw, Send, Server, TerminalSquare } from 'lucide-react';
import { PLAYGROUND_EXAMPLES, type PlaygroundExample, type PlaygroundRequest } from '../data/playground';
import { isFastApiApp } from '../components/code/ExampleCard';
import { useCopy } from '../components/code/CodeBlock';
import { loadApp, runPython, sendRequest, type AppResponse } from '../lib/pyodide';
import { useTheme } from '../lib/theme';
import { session } from '../lib/storage';

interface Incoming {
  code: string;
  title?: string;
}

export default function PlaygroundPage() {
  const [theme] = useTheme();
  const [exampleId, setExampleId] = useState(PLAYGROUND_EXAMPLES[0].id);
  const [original, setOriginal] = useState<{ title: string; code: string; requests?: PlaygroundRequest[] }>(() => ({
    title: PLAYGROUND_EXAMPLES[0].title,
    code: PLAYGROUND_EXAMPLES[0].code,
    requests: PLAYGROUND_EXAMPLES[0].requests,
  }));
  const [code, setCode] = useState(original.code);
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [routes, setRoutes] = useState<{ method: string; path: string; name: string }[] | null>(null);
  const [loadedCode, setLoadedCode] = useState<string | null>(null);
  const [copied, copy] = useCopy();

  // request console state
  const [method, setMethod] = useState('GET');
  const [path, setPath] = useState('/');
  const [headers, setHeaders] = useState('');
  const [body, setBody] = useState('');
  const [resp, setResp] = useState<AppResponse | null>(null);
  const [reqError, setReqError] = useState<string | null>(null);

  const isApp = useMemo(() => isFastApiApp(code), [code]);

  // code sent from a lesson ("Try API" / "Edit")
  useEffect(() => {
    const raw = session.get('fwn.playground.incoming');
    if (!raw) return;
    session.remove('fwn.playground.incoming');
    const inc = JSON.parse(raw) as Incoming;
    setExampleId('');
    setOriginal({ title: inc.title ?? 'Code from a lesson', code: inc.code });
    setCode(inc.code);
  }, []);

  const pickExample = (ex: PlaygroundExample) => {
    setExampleId(ex.id);
    setOriginal({ title: ex.title, code: ex.code, requests: ex.requests });
    setCode(ex.code);
    setOutput('');
    setRoutes(null);
    setResp(null);
    setLoadedCode(null);
    if (ex.requests?.[0]) applyRequest(ex.requests[0]);
  };

  const applyRequest = (r: PlaygroundRequest) => {
    setMethod(r.method);
    setPath(r.path);
    setBody(r.body ?? '');
    setHeaders(r.headers ? JSON.stringify(r.headers, null, 1) : '');
  };

  const run = async () => {
    setBusy(true);
    setOutput('');
    setResp(null);
    setReqError(null);
    try {
      if (isApp) {
        const res = await loadApp(code, (m) => setStatus(m));
        setStatus(null);
        if (res.ok) {
          setRoutes(res.routes);
          setLoadedCode(code);
          setOutput((res.stdout ? res.stdout : '') + `✔ App loaded and started (lifespan ran). ${res.routes.length} routes registered. Send a request on the right →`);
          if (res.routes.length && !original.requests) {
            const r0 = res.routes.find((r) => !r.path.startsWith('/docs') && !r.path.startsWith('/openapi') && !r.path.startsWith('/redoc')) ?? res.routes[0];
            setMethod(r0.method);
            setPath(r0.path);
          }
        } else {
          setRoutes(null);
          setLoadedCode(null);
          setOutput((res.stdout ?? '') + (res.error ?? 'Failed to load the app.'));
        }
      } else {
        const r = await runPython(code, [], (m) => setStatus(m));
        setStatus(null);
        setOutput((r.stdout || '') + (r.stderr || '') + (r.error ? r.error : '') || '(no output)');
      }
    } catch (e) {
      setStatus(null);
      setOutput(`Could not start Python: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    setReqError(null);
    setResp(null);
    let h: Record<string, string> = {};
    if (headers.trim()) {
      try {
        h = JSON.parse(headers);
      } catch {
        setReqError('Headers must be a JSON object, e.g. {"Authorization": "Bearer abc"}');
        return;
      }
    }
    if (body.trim() && !Object.keys(h).some((k) => k.toLowerCase() === 'content-type')) h['content-type'] = 'application/json';
    setBusy(true);
    try {
      setResp(await sendRequest(method, path, h, body));
    } catch (e) {
      setReqError(String((e as Error).message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const stale = isApp && loadedCode !== null && loadedCode !== code;
  const pretty = (s: string) => {
    try {
      return JSON.stringify(JSON.parse(s), null, 2);
    } catch {
      return s;
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-fg">Code playground</h1>
          <p className="mt-1 max-w-3xl text-[14px] text-muted">
            Real Python running in your browser (Pyodide/WebAssembly). Write a script and run it — or write a FastAPI app, start it, and send real HTTP requests to it. No installation needed.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {PLAYGROUND_EXAMPLES.map((ex) => (
          <button key={ex.id} onClick={() => pickExample(ex)} className={`rounded-lg border px-3 py-1.5 text-[12.5px] ${ex.id === exampleId ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:text-fg'}`} title={ex.description}>
            {ex.title}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        {/* editor */}
        <div className="min-w-0">
          <div className="overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
              <span className="truncate text-[13px] font-medium text-fg">{original.title}</span>
              <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${isApp ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' : 'bg-sky-500/12 text-sky-600 dark:text-sky-400'}`}>{isApp ? 'FastAPI app' : 'Python script'}</span>
              <div className="flex-1" />
              <button onClick={() => copy(code)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-panel-2 hover:text-fg">
                {copied ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />} Copy
              </button>
              <button onClick={() => setCode(original.code)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-panel-2 hover:text-fg" title="Reset to the original code">
                <RotateCcw className="size-3.5" /> Reset
              </button>
              <button onClick={run} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-[12.5px] font-medium text-white disabled:opacity-60">
                {busy ? <Loader2 className="size-3.5 animate-spin" /> : isApp ? <Server className="size-3.5" /> : <Play className="size-3.5" />}
                {isApp ? (loadedCode ? 'Restart app' : 'Start app') : 'Run'}
              </button>
            </div>
            <CodeMirror value={code} onChange={setCode} extensions={[python()]} theme={theme === 'dark' ? 'dark' : 'light'} height="520px" basicSetup={{ foldGutter: false, highlightActiveLine: true }} />
          </div>
          <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="flex items-center gap-2 border-b border-line px-3 py-2 text-[12.5px] font-medium text-muted">
              <TerminalSquare className="size-4" /> Console
            </div>
            <pre className="max-h-64 min-h-24 overflow-auto p-3 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap text-fg-soft">
              {status ? <span className="text-accent">{status}</span> : output || <span className="text-faint">{isApp ? 'Press “Start app” to load your FastAPI application.' : 'Press “Run” to execute the script.'}</span>}
            </pre>
          </div>
        </div>

        {/* request console */}
        <div className="min-w-0">
          {isApp ? (
            <div className="overflow-hidden rounded-2xl border border-line bg-panel">
              <div className="flex items-center gap-2 border-b border-line px-3 py-2.5 text-[13px] font-medium text-fg">
                <Send className="size-4 text-accent" /> Request console
                {routes && <span className="ml-auto text-[11.5px] text-emerald-600 dark:text-emerald-400">● app running</span>}
              </div>
              <div className="space-y-3 p-3">
                {stale && (
                  <div className="flex gap-2 rounded-lg border border-amber-500/35 bg-amber-500/8 px-3 py-2 text-[12.5px] text-fg-soft">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" /> You edited the code. Press <b>Restart app</b> to apply the changes (like the auto-reload of <code className="font-mono">fastapi dev</code>).
                  </div>
                )}
                {!routes && (
                  <div className="flex gap-2 rounded-lg bg-panel-2 px-3 py-2 text-[12.5px] text-muted">
                    <Info className="mt-0.5 size-4 shrink-0" /> Start the app first. Requests are delivered straight to your ASGI app with httpx — exactly how FastAPI’s own test tools work.
                  </div>
                )}
                {original.requests && (
                  <div>
                    <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Try these</div>
                    <div className="flex flex-wrap gap-1.5">
                      {original.requests.map((r, i) => (
                        <button key={i} onClick={() => applyRequest(r)} className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[11.5px] text-muted hover:border-accent hover:text-accent" title={r.note}>
                          {r.method} {r.path}
                          {r.note && <span className="ml-1 font-sans text-faint">· {r.note}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {routes && routes.length > 0 && (
                  <div>
                    <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Routes in your app</div>
                    <div className="flex flex-wrap gap-1.5">
                      {routes.map((r) => (
                        <button key={r.method + r.path} onClick={() => { setMethod(r.method); setPath(r.path); }} className="rounded-md bg-panel-2 px-2 py-0.5 font-mono text-[11.5px] text-fg-soft hover:text-accent">
                          {r.method} {r.path}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex gap-2">
                  <select value={method} onChange={(e) => setMethod(e.target.value)} className="rounded-lg border border-line bg-panel-2 px-2 py-1.5 font-mono text-[13px] text-fg">
                    {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                  <input value={path} onChange={(e) => setPath(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && routes && send()} className="min-w-0 flex-1 rounded-lg border border-line bg-panel-2 px-3 py-1.5 font-mono text-[13px] text-fg outline-none focus:border-accent" placeholder="/items/1?q=abc" />
                  <button onClick={send} disabled={!routes || busy} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-[13px] font-medium text-white disabled:opacity-40">
                    <Send className="size-4" /> Send
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium tracking-wide text-faint uppercase">Headers (JSON)</span>
                    <textarea value={headers} onChange={(e) => setHeaders(e.target.value)} rows={4} spellCheck={false} placeholder='{"Authorization": "Bearer ..."}' className="w-full rounded-lg border border-line bg-code p-2 font-mono text-[12px] text-fg outline-none focus:border-accent" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium tracking-wide text-faint uppercase">Body (JSON)</span>
                    <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} spellCheck={false} placeholder='{"name": "Pen"}' className="w-full rounded-lg border border-line bg-code p-2 font-mono text-[12px] text-fg outline-none focus:border-accent" />
                  </label>
                </div>
                {reqError && <div className="rounded-lg bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-600 dark:text-rose-400">{reqError}</div>}
                {resp && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-md px-2 py-0.5 font-mono text-[12.5px] font-semibold text-white ${resp.status < 300 ? 'bg-emerald-600' : resp.status < 500 ? 'bg-amber-600' : 'bg-rose-600'}`}>
                        {resp.status} {resp.reason}
                      </span>
                      <span className="text-[12px] text-muted">{resp.ms.toFixed(0)} ms</span>
                    </div>
                    <pre className="max-h-80 overflow-auto rounded-lg border border-line bg-code p-3 font-mono text-[12px] text-fg-soft">{resp.body ? pretty(resp.body) : '(empty body)'}</pre>
                    <details>
                      <summary className="cursor-pointer text-[12px] text-muted">Response headers</summary>
                      <pre className="mt-1 overflow-auto rounded-lg bg-code p-2.5 font-mono text-[11.5px] text-fg-soft">{Object.entries(resp.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}</pre>
                    </details>
                    {resp.stdout && (
                      <div>
                        <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Server log (print output)</div>
                        <pre className="overflow-auto rounded-lg bg-code p-2.5 font-mono text-[11.5px] text-fg-soft">{resp.stdout}</pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-panel p-5 text-[14px] text-fg-soft">
              <h2 className="mb-2 text-[15px] font-semibold text-fg">How the playground works</h2>
              <ul className="space-y-2">
                <li>• <b>Scripts</b> run top to bottom; anything you <code className="font-mono">print()</code> appears in the console.</li>
                <li>• If your code creates <code className="font-mono">app = FastAPI()</code>, the playground switches to <b>app mode</b>: it starts the app (running its <code className="font-mono">lifespan</code>) and gives you a request console.</li>
                <li>• Packages such as <code className="font-mono">pydantic</code>, <code className="font-mono">fastapi</code>, <code className="font-mono">numpy</code>, <code className="font-mono">pandas</code> and <code className="font-mono">scikit-learn</code> are downloaded automatically the first time you import them.</li>
                <li>• Limits: no real network server, no threads, no databases other than SQLite in memory. An infinite loop will freeze the tab — reload to recover.</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
