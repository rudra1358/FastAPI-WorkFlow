import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, Lightbulb, SquareTerminal, Trophy, XCircle } from 'lucide-react';
import { Prose, inline } from '../common/Prose';
import { CodeBlock } from '../code/CodeBlock';
import { openInPlayground } from '../code/ExampleCard';
import { recordQuiz, useProgress } from '../../lib/progress';
import type { Challenge, QuizQuestion } from '../../types/content';

export function Quiz({ topicId, questions }: { topicId: string; questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const progress = useProgress();
  const best = progress.quiz[topicId];
  const score = answers.filter((a, i) => a === questions[i].answer).length;

  if (!questions.length) return null;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h3 className="text-[15px] font-semibold text-fg">Practice questions</h3>
        {best !== undefined && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[11.5px] text-amber-600 dark:text-amber-400">
            <Trophy className="size-3" /> best {Math.round(best * 100)}%
          </span>
        )}
      </div>
      {questions.map((q, qi) => (
        <div key={qi} className="rounded-xl border border-line bg-panel-2 p-3.5">
          <div className="mb-2.5 text-[14px] font-medium text-fg">
            {qi + 1}. {inline(q.question)}
          </div>
          <div className="space-y-1.5">
            {q.options.map((o, oi) => {
              const picked = answers[qi] === oi;
              const correct = oi === q.answer;
              let cls = 'border-line hover:border-line-strong';
              if (checked && correct) cls = 'border-emerald-500 bg-emerald-500/10';
              else if (checked && picked && !correct) cls = 'border-rose-500 bg-rose-500/10';
              else if (picked) cls = 'border-accent bg-accent-soft';
              return (
                <button
                  key={oi}
                  disabled={checked}
                  onClick={() => setAnswers(answers.map((a, i) => (i === qi ? oi : a)))}
                  className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-[14px] text-fg-soft transition ${cls}`}
                >
                  <span className={`mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full border text-[10px] ${picked ? 'border-accent bg-accent text-white' : 'border-line-strong'}`}>{String.fromCharCode(65 + oi)}</span>
                  <span className="flex-1">{inline(o)}</span>
                  {checked && correct && <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />}
                  {checked && picked && !correct && <XCircle className="size-4 shrink-0 text-rose-500" />}
                </button>
              );
            })}
          </div>
          {checked && (
            <div className="mt-2.5 rounded-lg bg-panel px-3 py-2 text-[13.5px]">
              <Prose text={q.explanation} className="text-[13.5px]" />
            </div>
          )}
        </div>
      ))}
      <div className="flex items-center gap-3">
        {!checked ? (
          <button
            disabled={answers.some((a) => a === null)}
            onClick={() => {
              setChecked(true);
              recordQuiz(topicId, score / questions.length);
            }}
            className="rounded-lg bg-accent px-4 py-2 text-[13.5px] font-medium text-white disabled:opacity-40"
          >
            Check answers
          </button>
        ) : (
          <>
            <span className="text-[14px] font-semibold text-fg">
              Score: {score} / {questions.length}
            </span>
            <button
              onClick={() => {
                setChecked(false);
                setAnswers(questions.map(() => null));
              }}
              className="rounded-lg border border-line px-3 py-1.5 text-[13px] text-muted hover:text-fg"
            >
              Try again
            </button>
          </>
        )}
        {!checked && answers.some((a) => a === null) && <span className="text-[12.5px] text-faint">Answer every question to check.</span>}
      </div>
    </div>
  );
}

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const nav = useNavigate();
  return (
    <div className="rounded-xl border border-violet-500/35 bg-violet-500/6 p-4">
      <div className="mb-1 text-[11.5px] font-semibold tracking-wide text-violet-600 uppercase dark:text-violet-400">Mini coding challenge</div>
      <h3 className="mb-2 text-[16px] font-semibold text-fg">{challenge.title}</h3>
      <Prose text={challenge.description} className="text-[14px]" />
      {challenge.starterCode && (
        <div className="mt-3">
          <CodeBlock
            code={challenge.starterCode}
            language="python"
            filename="starter.py"
            headerRight={
              <button onClick={() => openInPlayground(nav, challenge.starterCode!, challenge.title)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] text-muted hover:bg-panel-3 hover:text-fg">
                <SquareTerminal className="size-3.5" /> Solve in playground
              </button>
            }
          />
        </div>
      )}
      <div className="mt-3 space-y-2">
        {challenge.hints.slice(0, hints).map((h, i) => (
          <div key={i} className="flex gap-2 rounded-lg bg-panel px-3 py-2 text-[13.5px]">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-amber-500" />
            <Prose text={h} className="text-[13.5px]" />
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {hints < challenge.hints.length && (
          <button onClick={() => setHints(hints + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1.5 text-[13px] text-fg-soft hover:text-fg">
            <Lightbulb className="size-4" /> Show hint {hints + 1} of {challenge.hints.length}
          </button>
        )}
        <button onClick={() => setShowSolution(!showSolution)} className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3 py-1.5 text-[13px] text-fg-soft hover:text-fg">
          <Eye className="size-4" /> {showSolution ? 'Hide solution' : 'Reveal solution'}
        </button>
      </div>
      {showSolution && (
        <div className="mt-3 space-y-2">
          <CodeBlock code={challenge.solution} language="python" filename="solution.py" />
          {challenge.solutionExplanation && <Prose text={challenge.solutionExplanation} className="text-[14px]" />}
        </div>
      )}
    </div>
  );
}
