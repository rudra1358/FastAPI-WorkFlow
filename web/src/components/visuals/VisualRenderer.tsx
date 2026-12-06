import type { VisualSpec } from '../../types/content';
import { SPEC_VISUALS } from '../../data/visuals/specs';
import { SequenceVisual } from './SequenceVisual';
import { PipelineVisual } from './PipelineVisual';
import { lazy, Suspense } from 'react';

// Interactive custom visuals are loaded only when a page shows one.
const PydanticValidationVisual = lazy(() => import('./custom/PydanticValidation').then((m) => ({ default: m.PydanticValidationVisual })));
const RouteMatchingVisual = lazy(() => import('./custom/RouteMatching').then((m) => ({ default: m.RouteMatchingVisual })));
const DependencyInjectionVisual = lazy(() => import('./custom/DependencyInjection').then((m) => ({ default: m.DependencyInjectionVisual })));
const MiddlewareOnionVisual = lazy(() => import('./custom/MiddlewareOnion').then((m) => ({ default: m.MiddlewareOnionVisual })));
const SyncVsAsyncVisual = lazy(() => import('./custom/SyncVsAsync').then((m) => ({ default: m.SyncVsAsyncVisual })));
const MLThreeLayersVisual = lazy(() => import('./custom/MLVisuals').then((m) => ({ default: m.MLThreeLayersVisual })));
const MLOpsLifecycleVisual = lazy(() => import('./custom/MLVisuals').then((m) => ({ default: m.MLOpsLifecycleVisual })));

function VisualFallback() {
  return <div className="h-[380px] animate-pulse rounded-2xl border border-line bg-panel" role="status" aria-label="Loading animation" />;
}

/** Renders any VisualSpec: sequence, pipeline, or a named custom visual. */
export function VisualRenderer({ spec }: { spec: VisualSpec }) {
  return (
    <Suspense fallback={<VisualFallback />}>
      <Visual spec={spec} />
    </Suspense>
  );
}

function Visual({ spec }: { spec: VisualSpec }) {
  if (spec.type === 'sequence') return <SequenceVisual spec={spec} />;
  if (spec.type === 'pipeline') return <PipelineVisual spec={spec} />;

  const { title, caption } = spec;
  switch (spec.component) {
    case 'pydantic-validation':
      return <PydanticValidationVisual title={title} caption={caption} />;
    case 'route-matching':
      return <RouteMatchingVisual title={title} caption={caption} />;
    case 'dependency-injection':
      return <DependencyInjectionVisual title={title} caption={caption} />;
    case 'middleware-onion':
      return <MiddlewareOnionVisual title={title} caption={caption} />;
    case 'sync-vs-async':
      return <SyncVsAsyncVisual title={title} caption={caption} />;
    case 'ml-three-layers':
      return <MLThreeLayersVisual title={title} caption={caption} />;
    case 'mlops-lifecycle':
      return <MLOpsLifecycleVisual title={title} caption={caption} />;
    default: {
      const data = SPEC_VISUALS[spec.component];
      if (!data) return null;
      const merged = { ...data, title: title || data.title, caption: caption ?? data.caption };
      return merged.type === 'sequence' ? <SequenceVisual spec={merged} /> : <PipelineVisual spec={merged} />;
    }
  }
}
