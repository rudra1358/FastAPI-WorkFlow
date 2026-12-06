/**
 * In-browser Python via Pyodide (CPython compiled to WebAssembly), loaded lazily from the jsDelivr CDN.
 *
 * Two capabilities:
 *  1. runPython(code)      – run a script, capture stdout/stderr.
 *  2. loadApp(code) + sendRequest(...) – execute FastAPI code, then call the ASGI `app`
 *     in-process through httpx.ASGITransport (no server, no network, no threads).
 *
 * Pyodide has no threads, so FastAPI's threadpool (used for plain `def` endpoints and
 * dependencies) is patched to call the function directly. Behaviour is otherwise unchanged.
 */

const PYODIDE_VERSION = '314.0.8';
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

interface PyProxy {
  destroy(): void;
  get(key: string): unknown;
  toJs(): unknown;
}
interface Pyodide {
  runPythonAsync(code: string, opts?: { globals?: PyProxy }): Promise<unknown>;
  loadPackagesFromImports(code: string, opts?: { messageCallback?: (m: string) => void }): Promise<void>;
  loadPackage(names: string[], opts?: { messageCallback?: (m: string) => void }): Promise<void>;
  setStdout(opts: { batched: (s: string) => void }): void;
  setStderr(opts: { batched: (s: string) => void }): void;
  globals: PyProxy;
  toPy(v: unknown): PyProxy;
}

declare global {
  interface Window {
    loadPyodide?: (opts: { indexURL: string }) => Promise<Pyodide>;
  }
}

let pyodidePromise: Promise<Pyodide> | null = null;
export type LoadState = 'idle' | 'loading' | 'ready' | 'error';
let loadState: LoadState = 'idle';
export const getLoadState = () => loadState;

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Could not download the Python runtime (${src}). You may be offline, or this page may be shown inside a viewer that blocks it — open the site directly in your browser to run code.`));
    document.head.appendChild(s);
  });
}

const PRELUDE = `
import anyio.to_thread as _fwn_to_thread

async def _fwn_run_sync(func, *args, abandon_on_cancel=False, cancellable=None, limiter=None):
    # Pyodide has no threads: run "threadpool" work inline.
    return func(*args)

_fwn_to_thread.run_sync = _fwn_run_sync
`;

let preludeDone = false;

export function loadPython(onMessage?: (m: string) => void): Promise<Pyodide> {
  if (!pyodidePromise) {
    loadState = 'loading';
    pyodidePromise = (async () => {
      onMessage?.('Downloading the Python runtime (≈10 MB, cached after the first time)…');
      if (!window.loadPyodide) await injectScript(`${INDEX_URL}pyodide.js`);
      const py = await window.loadPyodide!({ indexURL: INDEX_URL });
      loadState = 'ready';
      return py;
    })().catch((e) => {
      loadState = 'error';
      pyodidePromise = null;
      throw e;
    });
  }
  return pyodidePromise;
}

async function ensurePackages(py: Pyodide, code: string, extra: string[] = [], onMessage?: (m: string) => void) {
  const msg = (m: string) => onMessage?.(m);
  if (extra.length) await py.loadPackage(extra, { messageCallback: msg });
  await py.loadPackagesFromImports(code, { messageCallback: msg });
  if (!preludeDone && /fastapi|starlette|anyio/.test(code)) {
    await py.loadPackage(['anyio'], { messageCallback: msg });
    await py.runPythonAsync(PRELUDE);
    preludeDone = true;
  }
}

export interface RunResult {
  stdout: string;
  stderr: string;
  error?: string;
  ms: number;
}

let running: Promise<unknown> = Promise.resolve();

/** Serialise runs so stdout capture of two snippets never interleaves. */
function queue<T>(fn: () => Promise<T>): Promise<T> {
  const next = running.then(fn, fn);
  running = next.catch(() => undefined);
  return next;
}

export function runPython(code: string, packages: string[] = [], onMessage?: (m: string) => void): Promise<RunResult> {
  return queue(async () => {
    const py = await loadPython(onMessage);
    let stdout = '';
    let stderr = '';
    await ensurePackages(py, code, packages, onMessage);
    py.setStdout({ batched: (s) => (stdout += s + '\n') });
    py.setStderr({ batched: (s) => (stderr += s + '\n') });
    const globals = (py.globals.get('dict') as () => PyProxy)();
    const t0 = performance.now();
    try {
      await py.runPythonAsync(code, { globals });
      return { stdout, stderr, ms: performance.now() - t0 };
    } catch (e) {
      return { stdout, stderr, error: cleanTraceback(String((e as Error).message ?? e)), ms: performance.now() - t0 };
    } finally {
      globals.destroy();
    }
  });
}

function cleanTraceback(tb: string): string {
  // Drop Pyodide-internal frames, keep the learner's part of the traceback.
  const lines = tb.split('\n');
  const start = lines.findIndex((l) => l.includes('File "<exec>"'));
  if (start > 0) return ['Traceback (most recent call last):', ...lines.slice(start)].join('\n');
  return tb;
}

/* ------------------------- FastAPI app console ------------------------- */

let appGlobals: PyProxy | null = null;

export interface AppLoadResult {
  ok: boolean;
  stdout: string;
  error?: string;
  routes: { method: string; path: string; name: string }[];
}

const REQUEST_HELPER = `
import json as _fwn_json
import httpx as _fwn_httpx

async def _fwn_request(method, path, headers_json, body):
    transport = _fwn_httpx.ASGITransport(app=app)
    async with _fwn_httpx.AsyncClient(transport=transport, base_url="http://127.0.0.1:8000") as client:
        headers = _fwn_json.loads(headers_json) if headers_json else {}
        r = await client.request(method, path, headers=headers, content=body.encode() if body else None)
        return _fwn_json.dumps({"status": r.status_code, "reason": r.reason_phrase, "headers": dict(r.headers), "body": r.text})

_fwn_lifespan_cm = None

async def _fwn_startup():
    # Run the app's lifespan startup (code before yield), like a real server would.
    global _fwn_lifespan_cm
    _fwn_lifespan_cm = app.router.lifespan_context(app)
    await _fwn_lifespan_cm.__aenter__()

async def _fwn_shutdown():
    global _fwn_lifespan_cm
    if _fwn_lifespan_cm is not None:
        cm, _fwn_lifespan_cm = _fwn_lifespan_cm, None
        await cm.__aexit__(None, None, None)

def _fwn_routes():
    out = []
    for r in app.routes:
        methods = sorted(getattr(r, "methods", None) or [])
        for m in methods:
            if m == "HEAD":
                continue
            out.append({"method": m, "path": r.path, "name": getattr(r, "name", "")})
    return _fwn_json.dumps(out)
`;

export function loadApp(code: string, onMessage?: (m: string) => void): Promise<AppLoadResult> {
  return queue(async () => {
    const py = await loadPython(onMessage);
    await ensurePackages(py, code + '\nimport fastapi\nimport httpx', [], onMessage);
    let stdout = '';
    py.setStdout({ batched: (s) => (stdout += s + '\n') });
    py.setStderr({ batched: (s) => (stdout += s + '\n') });
    if (appGlobals) {
      try {
        await py.runPythonAsync('await _fwn_shutdown()', { globals: appGlobals });
      } catch {
        /* previous app had no lifespan helper */
      }
      appGlobals.destroy();
    }
    appGlobals = (py.globals.get('dict') as () => PyProxy)();
    try {
      await py.runPythonAsync(code, { globals: appGlobals });
      if (!appGlobals.get('app')) {
        return { ok: false, stdout, error: 'No variable named `app` was found. Create one with `app = FastAPI()`.', routes: [] };
      }
      await py.runPythonAsync(REQUEST_HELPER, { globals: appGlobals });
      await py.runPythonAsync('await _fwn_startup()', { globals: appGlobals });
      const routesJson = (await py.runPythonAsync('_fwn_routes()', { globals: appGlobals })) as string;
      return { ok: true, stdout, routes: JSON.parse(routesJson) };
    } catch (e) {
      return { ok: false, stdout, error: cleanTraceback(String((e as Error).message ?? e)), routes: [] };
    }
  });
}

export interface AppResponse {
  status: number;
  reason: string;
  headers: Record<string, string>;
  body: string;
  ms: number;
  stdout: string;
}

export function sendRequest(method: string, path: string, headers: Record<string, string>, body: string): Promise<AppResponse> {
  return queue(async () => {
    const py = await loadPython();
    if (!appGlobals) throw new Error('Load the app first.');
    let stdout = '';
    py.setStdout({ batched: (s) => (stdout += s + '\n') });
    py.setStderr({ batched: (s) => (stdout += s + '\n') });
    const call = `await _fwn_request(${JSON.stringify(method)}, ${JSON.stringify(path)}, ${JSON.stringify(JSON.stringify(headers))}, ${JSON.stringify(body)})`;
    const t0 = performance.now();
    const res = (await py.runPythonAsync(call, { globals: appGlobals })) as string;
    return { ...JSON.parse(res), ms: performance.now() - t0, stdout };
  });
}
