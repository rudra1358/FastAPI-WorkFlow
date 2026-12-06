import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, Play, XCircle } from 'lucide-react';
import { CodeBlock } from '../../code/CodeBlock';
import { VisualFrame } from '../Player';
import { runPython } from '../../../lib/pyodide';

const MODEL = `from pydantic import BaseModel, Field

class User(BaseModel):
    name: str = Field(min_length=2, max_length=50)
    age: int = Field(ge=0, le=130)
    is_student: bool = False
    tags: list[str] = []`;

const PRESETS: { label: string; json: string }[] = [
  { label: 'Valid', json: '{\n  "name": "Asha",\n  "age": 21,\n  "tags": ["ml", "python"]\n}' },
  { label: 'Type coercion', json: '{\n  "name": "Asha",\n  "age": "21",\n  "is_student": "yes"\n}' },
  { label: 'Missing fields', json: '{\n  "tags": []\n}' },
  { label: 'Wrong types', json: '{\n  "name": 5,\n  "age": "21.5",\n  "is_student": "maybe",\n  "tags": "x"\n}' },
  { label: 'Out of range', json: '{\n  "name": "A",\n  "age": -1\n}' },
];

interface Err {
  type: string;
  loc: (string | number)[];
  msg: string;
  input: unknown;
}

/**
 * A faithful simulation of Pydantic v2 "lax mode" for this one model — the messages match
 * Pydantic 2.x exactly (captured from the real library). The "Verify with real Pydantic" button
 * runs the actual library in the browser via Pyodide.
 */
function validate(raw: string): { ok: true; value: Record<string, unknown>; notes: string[] } | { ok: false; errors: Err[]; jsonError?: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return { ok: false, errors: [], jsonError: String((e as Error).message) };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, errors: [{ type: 'model_attributes_type', loc: ['body'], msg: 'Input should be a valid dictionary or object to extract fields from', input: data }] };
  }
  const d = data as Record<string, unknown>;
  const errors: Err[] = [];
  const notes: string[] = [];
  const out: Record<string, unknown> = {};

  // name: str, 2..50
  if (!('name' in d)) errors.push({ type: 'missing', loc: ['body', 'name'], msg: 'Field required', input: d });
  else if (typeof d.name !== 'string') errors.push({ type: 'string_type', loc: ['body', 'name'], msg: 'Input should be a valid string', input: d.name });
  else if (d.name.length < 2) errors.push({ type: 'string_too_short', loc: ['body', 'name'], msg: 'String should have at least 2 characters', input: d.name });
  else if (d.name.length > 50) errors.push({ type: 'string_too_long', loc: ['body', 'name'], msg: 'String should have at most 50 characters', input: d.name });
  else out.name = d.name;

  // age: int 0..130 (lax: numeric strings, whole floats and bools accepted)
  if (!('age' in d)) errors.push({ type: 'missing', loc: ['body', 'age'], msg: 'Field required', input: d });
  else {
    let v: number | null = null;
    const a = d.age;
    if (typeof a === 'boolean') {
      v = a ? 1 : 0;
      notes.push(`age: boolean ${a} → ${v} (lax mode accepts bools as ints)`);
    } else if (typeof a === 'number') {
      if (Number.isInteger(a)) v = a;
      else errors.push({ type: 'int_from_float', loc: ['body', 'age'], msg: 'Input should be a valid integer, got a number with a fractional part', input: a });
    } else if (typeof a === 'string') {
      if (/^\s*[-+]?\d+\s*$/.test(a)) {
        v = parseInt(a, 10);
        notes.push(`age: string "${a}" → int ${v}`);
      } else errors.push({ type: 'int_parsing', loc: ['body', 'age'], msg: 'Input should be a valid integer, unable to parse string as an integer', input: a });
    } else errors.push({ type: 'int_type', loc: ['body', 'age'], msg: 'Input should be a valid integer', input: a });
    if (v !== null) {
      if (v < 0) errors.push({ type: 'greater_than_equal', loc: ['body', 'age'], msg: 'Input should be greater than or equal to 0', input: a });
      else if (v > 130) errors.push({ type: 'less_than_equal', loc: ['body', 'age'], msg: 'Input should be less than or equal to 130', input: a });
      else out.age = v;
    }
  }

  // is_student: bool = False
  if (!('is_student' in d)) {
    out.is_student = false;
    notes.push('is_student: missing → default False');
  } else {
    const b = d.is_student;
    const truthy = ['true', 'yes', 'on', 'y', 't', '1'];
    const falsy = ['false', 'no', 'off', 'n', 'f', '0'];
    if (typeof b === 'boolean') out.is_student = b;
    else if (b === 0 || b === 1) {
      out.is_student = b === 1;
      notes.push(`is_student: ${b} → ${b === 1 ? 'True' : 'False'}`);
    } else if (typeof b === 'string' && (truthy.includes(b.toLowerCase()) || falsy.includes(b.toLowerCase()))) {
      out.is_student = truthy.includes(b.toLowerCase());
      notes.push(`is_student: "${b}" → ${out.is_student ? 'True' : 'False'}`);
    } else if (typeof b === 'string' || typeof b === 'number') errors.push({ type: 'bool_parsing', loc: ['body', 'is_student'], msg: 'Input should be a valid boolean, unable to interpret input', input: b });
    else errors.push({ type: 'bool_type', loc: ['body', 'is_student'], msg: 'Input should be a valid boolean', input: b });
  }

  // tags: list[str] = []
  if (!('tags' in d)) {
    out.tags = [];
    notes.push('tags: missing → default []');
  } else if (!Array.isArray(d.tags)) errors.push({ type: 'list_type', loc: ['body', 'tags'], msg: 'Input should be a valid list', input: d.tags });
  else {
    const tags = d.tags as unknown[];
    tags.forEach((t, i) => {
      if (typeof t !== 'string') errors.push({ type: 'string_type', loc: ['body', 'tags', i], msg: 'Input should be a valid string', input: t });
    });
    out.tags = tags;
  }

  const extra = Object.keys(d).filter((k) => !['name', 'age', 'is_student', 'tags'].includes(k));
  if (extra.length) notes.push(`ignored unknown field(s): ${extra.join(', ')} (default extra='ignore')`);

  return errors.length ? { ok: false, errors } : { ok: true, value: out, notes };
}

export function PydanticValidationVisual({ title, caption }: { title: string; caption?: string }) {
  const [raw, setRaw] = useState(PRESETS[0].json);
  const result = useMemo(() => validate(raw), [raw]);
  const [real, setReal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const verify = async () => {
    setBusy(true);
    setReal(null);
    const code = `${MODEL}\n\nimport json\nfrom pydantic import ValidationError\ntry:\n    user = User.model_validate_json(${JSON.stringify(raw)})\n    print("VALID ->", user.model_dump())\nexcept ValidationError as e:\n    for err in e.errors():\n        print(err["type"], err["loc"], "-", err["msg"])`;
    try {
      const r = await runPython(code, ['pydantic'], (m) => setReal(m));
      setReal(r.error ? r.error : r.stdout);
    } catch (e) {
      setReal(String(e));
    }
    setBusy(false);
  };

  return (
    <VisualFrame title={title} caption={caption ?? 'Edit the JSON body and watch Pydantic accept, convert or reject it — exactly what FastAPI does before your function runs.'}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <CodeBlock code={MODEL} language="python" filename="schema.py" compact />
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button key={p.label} onClick={() => setRaw(p.json)} className={`rounded-full border px-2.5 py-1 text-[12px] ${raw === p.json ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:text-fg'}`}>
                {p.label}
              </button>
            ))}
          </div>
          <div>
            <div className="mb-1 text-[11px] font-medium tracking-wide text-faint uppercase">Request body (editable)</div>
            <textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              spellCheck={false}
              rows={8}
              className="w-full resize-y rounded-xl border border-line bg-code p-3 font-mono text-[12.5px] text-fg outline-none focus:border-accent"
            />
          </div>
        </div>
        <div className="space-y-3">
          <motion.div key={result.ok ? 'ok' : 'err'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`rounded-xl border p-3.5 ${result.ok ? 'border-emerald-500/40 bg-emerald-500/8' : 'border-rose-500/40 bg-rose-500/8'}`}>
            <div className={`mb-2 flex items-center gap-2 text-[14px] font-semibold ${result.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {result.ok ? <CheckCircle2 className="size-4.5" /> : <XCircle className="size-4.5" />}
              {result.ok ? 'Valid → your function is called' : 'Invalid → 422 Unprocessable Content (function never runs)'}
            </div>
            {result.ok ? (
              <>
                <div className="mb-1 text-[12px] text-muted">The function receives a typed object:</div>
                <pre className="overflow-x-auto rounded-lg bg-code p-2.5 font-mono text-[12px] text-fg-soft">{`User(${Object.entries(result.value).map(([k, v]) => `${k}=${JSON.stringify(v).replace(/^true$/, 'True').replace(/^false$/, 'False')}`).join(', ')})`}</pre>
                {result.notes.length > 0 && (
                  <ul className="mt-2 space-y-1 text-[12.5px] text-muted">
                    {result.notes.map((n) => (
                      <li key={n}>• {n}</li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <pre className="max-h-72 overflow-auto rounded-lg bg-code p-2.5 font-mono text-[11.5px] leading-relaxed text-fg-soft">
                {result.jsonError
                  ? JSON.stringify({ detail: [{ type: 'json_invalid', loc: ['body', 0], msg: 'JSON decode error', input: {}, ctx: { error: result.jsonError } }] }, null, 2)
                  : JSON.stringify({ detail: result.errors }, null, 2)}
              </pre>
            )}
          </motion.div>
          <div className="text-[12.5px] text-muted">
            Notice: Pydantic reports <b>every</b> problem at once, each with a <code className="font-mono">loc</code> (where), <code className="font-mono">type</code> (machine-readable) and <code className="font-mono">msg</code> (human-readable). This panel simulates Pydantic in JavaScript for instant feedback.
          </div>
          <button onClick={verify} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel-2 px-3 py-1.5 text-[13px] text-fg hover:bg-panel-3">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Verify with the real Pydantic (runs in your browser)
          </button>
          {real !== null && <pre className="max-h-60 overflow-auto rounded-xl border border-emerald-500/30 bg-code p-3 font-mono text-[12px] whitespace-pre-wrap text-fg-soft">{real || '(no output)'}</pre>}
        </div>
      </div>
    </VisualFrame>
  );
}
