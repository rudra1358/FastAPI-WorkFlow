import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { Icon } from '../../../lib/icons';
import { Prose } from '../../common/Prose';
import { VisualFrame } from '../Player';

interface Stage {
  id: string;
  label: string;
  icon: string;
  detail: string;
}

const LANES: { id: string; letter: string; title: string; who: string; color: string; where: string; stages: Stage[] }[] = [
  {
    id: 'build',
    letter: 'A',
    title: 'Building an ML model',
    who: 'Data scientist / ML engineer · Jupyter, pandas, scikit-learn',
    color: '#f59e0b',
    where: 'Runs offline, on your laptop or a training server — usually not inside FastAPI.',
    stages: [
      { id: 'data', label: 'Data', icon: 'Database', detail: 'Collect historical examples with known answers (labels). Quality and relevance of data matter more than the algorithm.' },
      { id: 'eda', label: 'EDA', icon: 'ChartColumn', detail: '**Exploratory Data Analysis**: distributions, missing values, outliers, class balance, leakage risks.' },
      { id: 'prep', label: 'Preprocessing', icon: 'Eraser', detail: 'Impute missing values, encode categories, scale numbers. Put these steps in a scikit-learn `Pipeline` so they can be saved and reused at serving time.' },
      { id: 'fe', label: 'Feature engineering', icon: 'Wand2', detail: 'Create informative inputs (ratios, dates → day-of-week…). Every feature you create must also be computable from the API input later.' },
      { id: 'train', label: 'Training', icon: 'Dumbbell', detail: 'Fit candidate models, tune hyperparameters with cross-validation.' },
      { id: 'eval', label: 'Evaluation', icon: 'Gauge', detail: 'Pick metrics that match the business problem (recall for fraud, MAE for prices) on a held-out test set. Output: one chosen **model artifact** + metadata.' },
    ],
  },
  {
    id: 'serve',
    letter: 'B',
    title: 'Serving an ML model',
    who: 'ML / backend engineer · FastAPI, Pydantic, joblib',
    color: '#10b981',
    where: 'This is FastAPI’s job: the application layer that exposes the model to other software.',
    stages: [
      { id: 'artifact', label: 'Model artifact', icon: 'Package', detail: 'The saved pipeline (`model.joblib`) + `metadata.json` (version, feature names, metrics, library versions). The bridge between A and B.' },
      { id: 'fastapi', label: 'FastAPI', icon: 'Zap', detail: 'Loads the artifact **once** at startup (lifespan), exposes endpoints like `POST /predict`, adds auth, docs and error handling.' },
      { id: 'validation', label: 'Validation', icon: 'ShieldCheck', detail: 'A Pydantic schema rejects bad input (wrong types, impossible ranges, unknown categories) with a 422 **before** it reaches the model.' },
      { id: 'inference', label: 'Inference', icon: 'Cpu', detail: 'Build a DataFrame with the **same columns in the same order** as training, call `pipeline.predict` / `predict_proba`.' },
      { id: 'response', label: 'Prediction response', icon: 'Send', detail: 'Return JSON with the prediction, label, probability and `model_version` so clients and logs know which model answered.' },
    ],
  },
  {
    id: 'operate',
    letter: 'C',
    title: 'Operating an ML system',
    who: 'MLOps / platform engineer · Docker, CI/CD, monitoring, MLflow',
    color: '#8b5cf6',
    where: 'Keeps the served model healthy over time. FastAPI emits the logs/metrics; other tools watch them.',
    stages: [
      { id: 'deploy', label: 'Deployment', icon: 'Rocket', detail: 'Package the API + artifact in a Docker image, deploy via CI/CD, run several replicas behind a load balancer.' },
      { id: 'monitor', label: 'Monitoring', icon: 'Activity', detail: 'Track latency, error rates, traffic and prediction distributions (Prometheus + Grafana, cloud monitoring).' },
      { id: 'logging', label: 'Logging', icon: 'ScrollText', detail: 'Store inputs, outputs, model version and (later) ground truth for each prediction — the raw material for analysis.' },
      { id: 'drift', label: 'Drift detection', icon: 'TrendingUp', detail: '**Data drift**: inputs change (new customer types). **Concept drift**: the relationship changes (fraudsters adapt). Both silently reduce accuracy.' },
      { id: 'update', label: 'Model updates', icon: 'RefreshCw', detail: 'Retrain on fresh data (back to A), register a new version, release it gradually (canary / A-B test) and keep rollback ready.' },
    ],
  },
];

export function MLThreeLayersVisual({ title, caption }: { title: string; caption?: string }) {
  const [sel, setSel] = useState<{ lane: string; stage: string }>({ lane: 'serve', stage: 'fastapi' });
  const lane = LANES.find((l) => l.id === sel.lane)!;
  const stage = lane.stages.find((s) => s.id === sel.stage)!;

  return (
    <VisualFrame title={title} caption={caption ?? 'Three connected but separate responsibilities. Click any stage.'}>
      <div className="space-y-3">
        {LANES.map((l, li) => (
          <div key={l.id}>
            <div className="rounded-xl border p-3" style={{ borderColor: `color-mix(in oklab, ${l.color} 45%, transparent)`, background: `color-mix(in oklab, ${l.color} 5%, transparent)` }}>
              <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
                <span className="grid size-6 place-items-center rounded-md text-[12px] font-bold text-white" style={{ background: l.color }}>{l.letter}</span>
                <span className="text-[14px] font-semibold text-fg">{l.title}</span>
                <span className="text-[12px] text-muted">{l.who}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {l.stages.map((s, i) => {
                  const on = sel.lane === l.id && sel.stage === s.id;
                  return (
                    <div key={s.id} className="flex items-center gap-1.5">
                      <button
                        onClick={() => setSel({ lane: l.id, stage: s.id })}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12.5px] font-medium transition ${on ? 'text-white' : 'bg-panel text-fg hover:brightness-95'} ${l.id === 'serve' && s.id === 'fastapi' && !on ? 'ring-2 ring-emerald-500/40' : ''}`}
                        style={{ borderColor: on ? l.color : 'var(--line)', background: on ? l.color : undefined }}
                      >
                        <Icon name={s.icon} className="size-3.5" />
                        {s.label}
                      </button>
                      {i < l.stages.length - 1 && <ArrowRight className="size-3.5 text-faint" />}
                    </div>
                  );
                })}
              </div>
            </div>
            {li < LANES.length - 1 && (
              <div className="flex items-center gap-2 py-1 pl-4 text-[11.5px] text-faint">
                <span className="h-4 w-px bg-line-strong" />
                {li === 0 ? 'hands over a saved model artifact' : 'the running API is deployed and watched'}
              </div>
            )}
          </div>
        ))}
        <div className="flex items-center gap-2 pl-4 text-[11.5px] text-faint">
          <RefreshCw className="size-3.5" /> drift detected → retrain in A → new artifact → B serves version 2
        </div>
        <motion.div key={sel.lane + sel.stage} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-line bg-panel-2 p-3.5">
          <div className="mb-1 text-[13px] font-semibold" style={{ color: lane.color }}>
            {lane.letter}. {lane.title} → {stage.label}
          </div>
          <Prose text={stage.detail} className="text-[14px]" />
          <p className="mt-2 text-[12.5px] text-muted">{lane.where}</p>
        </motion.div>
      </div>
    </VisualFrame>
  );
}

const CYCLE: (Stage & { fastapi?: boolean })[] = [
  { id: 'data', label: 'Data collection', icon: 'Database', detail: 'Gather and version training data. Validate its schema and quality (e.g. with Pydantic, pandera or Great Expectations).' },
  { id: 'train', label: 'Training pipeline', icon: 'Dumbbell', detail: 'An automated, repeatable script/pipeline trains candidate models. Experiment tracking (MLflow) records parameters, metrics and artifacts for every run.' },
  { id: 'eval', label: 'Evaluation', icon: 'Gauge', detail: 'Compare against the current production model on the same test data. Only promote if it is better on the metrics that matter.' },
  { id: 'registry', label: 'Model registry', icon: 'Archive', detail: 'Store the approved artifact with a version and stage/alias (e.g. `fraud-model v7 → production`). A single source of truth for “which model is live?”.' },
  { id: 'deploy', label: 'Deploy (CI/CD)', icon: 'Rocket', detail: 'Build a Docker image of the FastAPI service that loads the registered version; roll out with canary or blue/green.' },
  { id: 'serve', label: 'Serve with FastAPI', icon: 'Zap', fastapi: true, detail: '**This is where FastAPI lives.** It validates requests, runs inference with the loaded model, returns predictions and emits logs + metrics for each call.' },
  { id: 'monitor', label: 'Monitor', icon: 'Activity', detail: 'Dashboards and alerts for latency, errors, prediction distributions and — once labels arrive — real accuracy.' },
  { id: 'drift', label: 'Detect drift', icon: 'TrendingUp', detail: 'Statistical tests (PSI, KS test) compare live inputs with training data. Significant drift triggers investigation or retraining.' },
];

export function MLOpsLifecycleVisual({ title, caption }: { title: string; caption?: string }) {
  const [i, setI] = useState(5);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => setI((x) => (x + 1) % CYCLE.length), 2600);
    return () => clearInterval(id);
  }, [auto]);
  const R = 39;
  const cur = CYCLE[i];
  return (
    <VisualFrame title={title} caption={caption ?? 'The ML lifecycle is a loop, not a line. FastAPI is one stage of it.'}>
      <div className="grid items-center gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="relative mx-auto aspect-square w-full max-w-[400px]">
          <svg viewBox="0 0 100 100" className="absolute inset-0">
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--line-strong)" strokeWidth="0.6" className="flow-dash" />
          </svg>
          <div className="absolute inset-[30%] grid place-items-center rounded-full border border-line bg-panel-2 text-center">
            <div>
              <RefreshCw className="mx-auto size-5 text-accent" />
              <div className="mt-1 text-[12px] font-semibold text-fg">ML lifecycle</div>
              <div className="text-[10.5px] text-muted">continuous loop</div>
            </div>
          </div>
          {CYCLE.map((s, k) => {
            const a = (k / CYCLE.length) * Math.PI * 2 - Math.PI / 2;
            const x = 50 + R * Math.cos(a);
            const y = 50 + R * Math.sin(a);
            const on = k === i;
            return (
              <motion.button
                key={s.id}
                onClick={() => {
                  setAuto(false);
                  setI(k);
                }}
                animate={{ scale: on ? 1.12 : 1 }}
                className={`absolute flex w-[92px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 rounded-xl border px-1.5 py-1.5 text-center text-[10.5px] leading-tight font-medium shadow-card ${on ? 'border-accent bg-accent text-white' : s.fastapi ? 'border-emerald-500 bg-emerald-500/15 text-fg' : 'border-line bg-panel text-fg'}`}
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <Icon name={s.icon} className="size-4" />
                {s.label}
              </motion.button>
            );
          })}
        </div>
        <motion.div key={cur.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="rounded-xl border border-line bg-panel-2 p-4">
          <div className="mb-1 flex items-center gap-2 text-[14px] font-semibold text-fg">
            <Icon name={cur.icon} className="size-4.5 text-accent" /> {cur.label}
            {cur.fastapi && <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">FastAPI</span>}
          </div>
          <Prose text={cur.detail} className="text-[14px]" />
          <button className="mt-3 text-[12px] text-accent underline" onClick={() => setAuto(!auto)}>
            {auto ? 'Pause the loop' : 'Resume auto-play'}
          </button>
        </motion.div>
      </div>
    </VisualFrame>
  );
}
