import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  Code2,
  Compass,
  Eye,
  GraduationCap,
  HelpCircle,
  History,
  Lightbulb,
  Link2,
  Lock,
  MapPin,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Target,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Prose } from '../common/Prose';
import { DifficultyBadge, TimeBadge, TopicChip, STATUS_LABEL } from '../common/Badges';
import { ExampleCard } from '../code/ExampleCard';
import { CodeBlock } from '../code/CodeBlock';
import { VisualRenderer } from '../visuals/VisualRenderer';
import { ChallengeCard, Quiz } from './Practice';
import { Icon } from '../../lib/icons';
import { accent } from '../../lib/colors';
import { dependentsOf, moduleById } from '../../data/registry';
import { markVisited, missingPrereqs, setTopicStatus, statusOf, useProgress } from '../../lib/progress';
import type { Topic } from '../../types/content';

export type TopicTab = 'overview' | 'explanation' | 'visual' | 'code' | 'practice' | 'related';

const KIND_LABEL: Record<Topic['kind'], string> = { concept: 'Concept', tool: 'Tool', pattern: 'Pattern', practice: 'Hands-on', decision: 'Decision' };

interface Props {
  topic: Topic;
  onOpenTopic: (id: string) => void;
  /** Compact = inside the workflow side panel. */
  compact?: boolean;
  initialTab?: TopicTab;
}

export function TopicContent({ topic, onOpenTopic, compact, initialTab = 'overview' }: Props) {
  const [rawTab, setTab] = useState<TopicTab>(initialTab);
  const p = useProgress();
  const status = statusOf(p, topic.id);
  const missing = missingPrereqs(p, topic);
  const mod = moduleById.get(topic.moduleId);
  const group = mod?.groups.find((g) => g.id === topic.groupId);

  useEffect(() => {
    setTab(initialTab);
    markVisited('topic', topic.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic.id]);

  const tabs: { id: TopicTab; label: string; icon: React.ReactNode; show: boolean }[] = [
    { id: 'overview', label: 'Overview', icon: <Compass className="size-4" />, show: true },
    { id: 'explanation', label: 'Explanation', icon: <BookOpen className="size-4" />, show: true },
    { id: 'visual', label: 'Visual', icon: <Eye className="size-4" />, show: !!topic.visual },
    { id: 'code', label: `Code${topic.examples.length ? ` (${topic.examples.length})` : ''}`, icon: <Code2 className="size-4" />, show: topic.examples.length > 0 || !!topic.syntax },
    { id: 'practice', label: 'Practice', icon: <GraduationCap className="size-4" />, show: topic.quiz.length > 0 || !!topic.challenge },
    { id: 'related', label: 'Related', icon: <Link2 className="size-4" />, show: true },
  ];
  // A ?tab= link to a tab this topic doesn't have (e.g. no visual) falls back to Overview.
  const tab: TopicTab = tabs.some((t) => t.id === rawTab && t.show) ? rawTab : 'overview';

  return (
    <div>
      {/* header */}
      <div className={compact ? 'px-5 pt-4' : ''}>
        {mod && (
          <nav className="mb-2 flex flex-wrap items-center gap-1 text-[12.5px] text-muted" aria-label="Breadcrumb">
            <Link to="/modules" className="hover:text-fg">Modules</Link>
            <ChevronRight className="size-3.5" />
            <Link to={`/modules/${mod.id}`} className="inline-flex items-center gap-1 hover:text-fg">
              <Icon name={mod.icon} className="size-3.5" style={{ color: accent(mod.color) }} />
              {String(mod.number).padStart(2, '0')} · {mod.shortTitle}
            </Link>
            {group && (
              <>
                <ChevronRight className="size-3.5" />
                <span>{group.title}</span>
              </>
            )}
          </nav>
        )}
        <h1 className={`${compact ? 'text-[22px]' : 'text-[28px] sm:text-[32px]'} leading-tight font-semibold tracking-tight text-fg`}>{topic.title}</h1>
        <p className="mt-1.5 text-[15px] text-fg-soft">{topic.summary}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <DifficultyBadge d={topic.difficulty} />
          <span className="rounded-md bg-panel-3 px-1.5 py-0.5 text-[11.5px] font-medium text-muted">{KIND_LABEL[topic.kind]}</span>
          <TimeBadge minutes={topic.estimatedMinutes} />
        </div>
        <StatusControls topicId={topic.id} status={status} />
        {missing.length > 0 && status !== 'completed' && (
          <div className="mt-3 flex gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/8 px-3.5 py-2.5 text-[13px] text-fg-soft">
            <Lock className="mt-0.5 size-4 shrink-0 text-amber-500" />
            <div>
              <b className="text-fg">Recommended first:</b> {missing.length} prerequisite{missing.length > 1 ? 's' : ''} not completed yet. You can still read on.
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {missing.slice(0, 6).map((m) => (
                  <TopicChip key={m.id} id={m.id} onOpen={onOpenTopic} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* tabs */}
      <div className={`sticky top-0 z-10 mt-4 border-b border-line bg-panel/95 backdrop-blur ${compact ? 'px-3' : ''}`}>
        <div className="flex gap-0.5 overflow-x-auto" role="tablist">
          {tabs
            .filter((t) => t.show)
            .map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2.5 text-[13px] font-medium transition ${tab === t.id ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'}`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
        </div>
      </div>

      <div className={`space-y-6 py-5 ${compact ? 'px-5' : ''}`}>
        {tab === 'overview' && <Overview topic={topic} onOpenTopic={onOpenTopic} />}
        {tab === 'explanation' && <Explanation topic={topic} />}
        {tab === 'visual' && topic.visual && <VisualRenderer spec={topic.visual} />}
        {tab === 'code' && (
          <div className="space-y-8">
            {topic.syntax && (
              <div>
                <SectionTitle icon={<Code2 className="size-4" />} title="Syntax" />
                <CodeBlock code={topic.syntax} language="python" filename="syntax" compact />
              </div>
            )}
            {topic.examples.map((ex) => (
              <ExampleCard key={ex.id} ex={ex} />
            ))}
          </div>
        )}
        {tab === 'practice' && (
          <div className="space-y-6">
            <Quiz topicId={topic.id} questions={topic.quiz} />
            {topic.challenge && <ChallengeCard challenge={topic.challenge} />}
          </div>
        )}
        {tab === 'related' && <Related topic={topic} onOpenTopic={onOpenTopic} />}

        {/* next-step hints */}
        <TabFooter tab={tab} setTab={setTab} topic={topic} />
      </div>
    </div>
  );
}

function StatusControls({ topicId, status }: { topicId: string; status: ReturnType<typeof statusOf> }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button
        onClick={() => setTopicStatus(topicId, status === 'completed' ? 'in-progress' : 'completed')}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-medium transition ${status === 'completed' ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' : 'border-line bg-panel-2 text-fg hover:border-emerald-500/60'}`}
      >
        <CheckCircle2 className="size-4" />
        {status === 'completed' ? 'Completed' : 'Mark as completed'}
      </button>
      {status !== 'in-progress' && (
        <button onClick={() => setTopicStatus(topicId, 'in-progress')} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[13px] text-muted hover:text-fg">
          <PlayCircle className="size-4" /> Mark in progress
        </button>
      )}
      {status !== 'not-started' && (
        <button onClick={() => setTopicStatus(topicId, 'not-started')} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12.5px] text-faint hover:text-fg" title="Reset this topic">
          <RotateCcw className="size-3.5" /> Reset
        </button>
      )}
      <span className="text-[12px] text-faint">Status: {STATUS_LABEL[status]}</span>
    </div>
  );
}

function SectionTitle({ icon, title, color }: { icon: React.ReactNode; title: string; color?: string }) {
  return (
    <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold tracking-wide uppercase" style={{ color: color ?? 'var(--muted)' }}>
      {icon}
      {title}
    </h3>
  );
}

function Card({ icon, title, text, tone }: { icon: React.ReactNode; title: string; text?: string; tone: string }) {
  if (!text) return null;
  return (
    <div className="rounded-xl border border-line bg-panel-2 p-4">
      <div className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold" style={{ color: tone }}>
        {icon}
        {title}
      </div>
      <Prose text={text} className="text-[14.5px]" />
    </div>
  );
}

function Overview({ topic, onOpenTopic }: { topic: Topic; onOpenTopic: (id: string) => void }) {
  return (
    <>
      {topic.learningObjectives.length > 0 && (
        <div>
          <SectionTitle icon={<Target className="size-4" />} title="You will learn to" />
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {topic.learningObjectives.map((o) => (
              <li key={o} className="flex gap-2 text-[14px] text-fg-soft">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                {o}
              </li>
            ))}
          </ul>
        </div>
      )}
      {topic.analogy && (
        <div className="flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/7 p-4">
          <Lightbulb className="mt-0.5 size-5 shrink-0 text-amber-500" />
          <div>
            <div className="mb-1 text-[13px] font-semibold text-amber-600 dark:text-amber-400">In everyday terms</div>
            <Prose text={topic.analogy} className="text-[14.5px]" />
          </div>
        </div>
      )}
      <div className="grid gap-3">
        <Card icon={<HelpCircle className="size-4" />} title="What is it?" text={topic.what} tone="#6366f1" />
        <Card icon={<Sparkles className="size-4" />} title="Why do we need it?" text={topic.why} tone="#ec4899" />
        <Card icon={<Wrench className="size-4" />} title="How does it work?" text={topic.how} tone="#0ea5e9" />
        <Card icon={<CheckCircle2 className="size-4" />} title="When should you use it?" text={topic.when} tone="#10b981" />
        <Card icon={<XCircle className="size-4" />} title="When not to use it" text={topic.whenNot} tone="#f43f5e" />
        <Card icon={<MapPin className="size-4" />} title="Where is it used in real projects?" text={topic.where} tone="#f59e0b" />
      </div>
      {topic.prerequisites.length > 0 && (
        <div>
          <SectionTitle icon={<Link2 className="size-4" />} title="Prerequisites" />
          <div className="flex flex-wrap gap-1.5">
            {topic.prerequisites.map((id) => (
              <TopicChip key={id} id={id} onOpen={onOpenTopic} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function Explanation({ topic }: { topic: Topic }) {
  return (
    <>
      {(topic.explanation ?? []).map((s) => (
        <section key={s.heading}>
          <h3 className="mb-2 text-[17px] font-semibold text-fg">{s.heading}</h3>
          <Prose text={s.body} />
        </section>
      ))}
      {topic.legacyNote && (
        <div className="flex gap-3 rounded-xl border border-line bg-panel-2 p-4">
          <History className="mt-0.5 size-5 shrink-0 text-muted" />
          <div>
            <div className="mb-1 text-[13px] font-semibold text-fg">Older approach vs. modern approach</div>
            <Prose text={topic.legacyNote} className="text-[14px]" />
          </div>
        </div>
      )}
      {topic.commonMistakes.length > 0 && (
        <div>
          <SectionTitle icon={<AlertTriangle className="size-4" />} title="Common mistakes" color="#f43f5e" />
          <div className="space-y-2.5">
            {topic.commonMistakes.map((m) => (
              <div key={m.mistake} className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3.5">
                <div className="flex gap-2 text-[14px] font-medium text-fg">
                  <XCircle className="mt-0.5 size-4 shrink-0 text-rose-500" />
                  <Prose text={m.mistake} className="text-[14px] font-medium" />
                </div>
                <div className="mt-1.5 pl-6 text-[13.5px] text-muted">
                  <Prose text={`**Why it's a problem:** ${m.why}`} className="text-[13.5px]" />
                </div>
                <div className="mt-1 flex gap-2 pl-6 text-[13.5px]">
                  <Prose text={`**Fix:** ${m.fix}`} className="text-[13.5px]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {topic.bestPractices.length > 0 && (
        <div>
          <SectionTitle icon={<CheckCircle2 className="size-4" />} title="Best practices" color="#10b981" />
          <ul className="space-y-1.5">
            {topic.bestPractices.map((b) => (
              <li key={b} className="flex gap-2 text-[14px] text-fg-soft">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                <Prose text={b} className="text-[14px]" />
              </li>
            ))}
          </ul>
        </div>
      )}
      <Card icon={<Building2 className="size-4" />} title="Real-world use case" text={topic.realWorld} tone="#8b5cf6" />
    </>
  );
}

function Related({ topic, onOpenTopic }: { topic: Topic; onOpenTopic: (id: string) => void }) {
  const deps = dependentsOf(topic.id);
  const block = (title: string, ids: string[], empty: string) => (
    <div>
      <SectionTitle icon={<Link2 className="size-4" />} title={title} />
      {ids.length ? (
        <div className="flex flex-wrap gap-1.5">
          {ids.map((id) => (
            <TopicChip key={id} id={id} onOpen={onOpenTopic} />
          ))}
        </div>
      ) : (
        <p className="text-[13.5px] text-faint">{empty}</p>
      )}
    </div>
  );
  return (
    <>
      {block('Learn before this', topic.prerequisites, 'No prerequisites — a great place to start.')}
      {block('Related concepts', topic.related, 'No related topics listed.')}
      {block('Topics that build on this', deps.map((d) => d.id), 'Nothing depends on this topic directly.')}
    </>
  );
}

function TabFooter({ tab, setTab, topic }: { tab: TopicTab; setTab: (t: TopicTab) => void; topic: Topic }) {
  const order: TopicTab[] = ['overview', 'explanation', 'visual', 'code', 'practice', 'related'];
  const available = order.filter((t) => (t === 'visual' ? !!topic.visual : t === 'code' ? topic.examples.length > 0 || !!topic.syntax : t === 'practice' ? topic.quiz.length > 0 || !!topic.challenge : true));
  const next = available[available.indexOf(tab) + 1];
  if (!next) return null;
  const labels: Record<TopicTab, string> = { overview: 'Overview', explanation: 'Read the detailed explanation', visual: 'See it visually', code: 'Study the code', practice: 'Test yourself', related: 'Explore related topics' };
  return (
    <button
      onClick={() => {
        setTab(next);
        document.querySelector('[data-scroll-root]')?.scrollTo({ top: 0 });
      }}
      className="flex w-full items-center justify-between rounded-xl border border-dashed border-line-strong px-4 py-3 text-[14px] text-muted transition hover:border-accent hover:text-accent"
    >
      Next: {labels[next]}
      <ChevronRight className="size-4" />
    </button>
  );
}
