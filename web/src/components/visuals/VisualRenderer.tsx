import type { VisualSpec } from '../../types/content';
import { SPEC_VISUALS } from '../../data/visuals/specs';
import { SequenceVisual } from './SequenceVisual';
import { PipelineVisual } from './PipelineVisual';
import { PydanticValidationVisual } from './custom/PydanticValidation';
import { RouteMatchingVisual } from './custom/RouteMatching';
import { DependencyInjectionVisual } from './custom/DependencyInjection';
import { MiddlewareOnionVisual } from './custom/MiddlewareOnion';
import { SyncVsAsyncVisual } from './custom/SyncVsAsync';
import { MLOpsLifecycleVisual, MLThreeLayersVisual } from './custom/MLVisuals';

/** Renders any VisualSpec: sequence, pipeline, or a named custom visual. */
export function VisualRenderer({ spec }: { spec: VisualSpec }) {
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
