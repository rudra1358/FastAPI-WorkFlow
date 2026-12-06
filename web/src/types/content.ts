/**
 * Content schema for the FastAPI Workflow Navigator.
 *
 * All educational content lives in `src/data/**` as plain typed objects.
 * UI components only *render* these objects — no topic has its own component.
 *
 * Text fields support a tiny Markdown subset (rendered by `<Prose>`):
 *   - paragraphs separated by a blank line
 *   - `- item` bullet lists and `1. item` numbered lists
 *   - **bold**, *italic*, `inline code`, [link text](https://url)
 *   - fenced code blocks with ```python ... ```
 *   - `> note` callout lines
 */

export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'industry';

export type TopicKind =
  | 'concept' // an idea you need to understand
  | 'tool' // a library / program / service
  | 'pattern' // a way of structuring code
  | 'practice' // a hands-on how-to
  | 'decision'; // a "which one should I choose?" topic

export type CodeLanguage =
  | 'python'
  | 'bash'
  | 'powershell'
  | 'json'
  | 'http'
  | 'text'
  | 'dockerfile'
  | 'yaml'
  | 'toml'
  | 'ini'
  | 'sql'
  | 'javascript'
  | 'typescript'
  | 'html'
  | 'nginx';

export interface LineExplanation {
  /** Line or line range in the code, 1-based, e.g. "1" or "3-5". */
  lines: string;
  /** What those lines do and why. */
  text: string;
}

export interface CodeExample {
  id: string;
  title: string;
  language: CodeLanguage;
  /** Suggested file name, e.g. "main.py". */
  filename?: string;
  code: string;
  /** One-paragraph description shown above the code. */
  description?: string;
  /** Line-by-line explanation ("Explain code" button). */
  lineByLine?: LineExplanation[];
  /** Ordered description of what happens when the code runs ("Step through"). */
  executionSteps?: string[];
  /** How to run it, e.g. "fastapi dev main.py" */
  run?: string;
  /** Example HTTP request a client would send. */
  request?: string;
  /** The real response / console output. Must be genuine output, never invented. */
  output?: string;
  /** Extra note about the output (e.g. "timestamps will differ"). */
  outputNote?: string;
  /**
   * true  → the snippet runs in the in-browser Python runtime (Pyodide).
   * Only set it for code that uses the standard library and/or pydantic,
   * prints its results, and needs no network/server/threads.
   */
  runnable?: boolean;
  /** Extra Pyodide packages to load for a runnable snippet, e.g. ["pydantic"]. */
  packages?: string[];
}

export interface Section {
  heading: string;
  /** Mini-markdown body. */
  body: string;
}

export interface Mistake {
  mistake: string;
  why: string;
  fix: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  /** Index into options. */
  answer: number;
  explanation: string;
}

export interface Challenge {
  title: string;
  description: string;
  starterCode?: string;
  hints: string[];
  solution: string;
  solutionExplanation?: string;
}

/* ------------------------------------------------------------------ */
/* Visual learning specs — rendered by generic animation engines.      */
/* ------------------------------------------------------------------ */

export interface SequenceActor {
  id: string;
  label: string;
  /** lucide icon name, e.g. "User", "Globe", "Server", "Database", "Shield", "Cpu", "Box" */
  icon?: string;
  /** one of the theme accent names */
  color?: AccentColor;
}

export interface SequenceStep {
  from: string;
  to: string;
  /** Short arrow label, e.g. "GET /items/5". */
  label: string;
  /** Explanation shown in the step panel. */
  detail: string;
  /** Optional payload shown in a small code box (JSON, headers…). */
  payload?: string;
  /** Marks a failure / rejection path (drawn red). */
  error?: boolean;
}

/** A message-passing animation between actors (sequence diagram). */
export interface SequenceVisual {
  type: 'sequence';
  title: string;
  caption?: string;
  actors: SequenceActor[];
  steps: SequenceStep[];
}

export interface PipelineStage {
  id: string;
  label: string;
  icon?: string;
  color?: AccentColor;
  detail: string;
  /** Optional data shown flowing out of this stage. */
  output?: string;
}

/** A left-to-right / top-to-bottom process animation. */
export interface PipelineVisual {
  type: 'pipeline';
  title: string;
  caption?: string;
  stages: PipelineStage[];
}

/** One of the hand-built interactive visualizations. */
export interface CustomVisual {
  type: 'custom';
  title: string;
  caption?: string;
  component: CustomVisualId;
}

export type CustomVisualId =
  | 'request-response'
  | 'fastapi-architecture'
  | 'route-matching'
  | 'pydantic-validation'
  | 'dependency-injection'
  | 'middleware-onion'
  | 'sync-vs-async'
  | 'jwt-auth'
  | 'error-flow'
  | 'background-tasks'
  | 'websocket'
  | 'docker-deploy'
  | 'lifespan-model-loading'
  | 'ml-three-layers'
  | 'mlops-lifecycle'
  | 'crud-database'
  | 'app-startup';

export type VisualSpec = SequenceVisual | PipelineVisual | CustomVisual;

export type AccentColor =
  | 'indigo'
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'teal'
  | 'orange'
  | 'pink'
  | 'lime'
  | 'cyan'
  | 'slate';

/* ------------------------------------------------------------------ */

export interface Topic {
  /** Globally unique kebab-case id, e.g. "http-methods". */
  id: string;
  /** Owning module id, e.g. "m05". */
  moduleId: string;
  /** Group id inside the module (see Module.groups). */
  groupId: string;
  title: string;
  /** One sentence shown on cards and in search. */
  summary: string;
  kind: TopicKind;
  difficulty: Difficulty;
  /** Rough learning time in minutes. */
  estimatedMinutes: number;
  /** Topic ids that should be learned first (any module). */
  prerequisites: string[];
  /** Topic ids worth reading next / alongside (any module). */
  related: string[];
  /** Search keywords / synonyms. */
  keywords?: string[];
  learningObjectives: string[];

  /** WHAT — what is this? (beginner friendly, define every term) */
  what: string;
  /** WHY — why do we need it, what problem does it solve? */
  why: string;
  /** HOW — how does it work (internally, step by step)? */
  how: string;
  /** WHEN — when to use it. */
  when: string;
  /** WHEN NOT — when not to use it / limitations. */
  whenNot?: string;
  /** WHERE — where it shows up in real projects. */
  where: string;
  /** Everyday analogy for complete beginners. */
  analogy?: string;

  /** Deeper explanation sections. */
  explanation?: Section[];
  visual?: VisualSpec;
  /** Minimal syntax template. */
  syntax?: string;
  examples: CodeExample[];
  commonMistakes: Mistake[];
  bestPractices: string[];
  /** Concrete real-world use case paragraph. */
  realWorld: string;
  quiz: QuizQuestion[];
  challenge?: Challenge;
  /** Optional "older approach vs modern approach" note. */
  legacyNote?: string;
}

export interface ModuleGroup {
  id: string;
  title: string;
  description: string;
}

export interface Module {
  /** "m01" … "m18" */
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  tagline: string;
  /** Mini-markdown intro. */
  description: string;
  /** lucide icon name */
  icon: string;
  color: AccentColor;
  difficulty: Difficulty;
  /** Module ids that this module builds on (draws dependency edges). */
  dependsOn: string[];
  outcomes: string[];
  groups: ModuleGroup[];
  /** Headline visualization for the module page. */
  visual?: VisualSpec;
}

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

export interface ProjectFile {
  path: string;
  language: CodeLanguage;
  /** Real file contents (projects import them from /examples via ?raw). */
  code: string;
  explanation: string;
}

export interface ProjectStep {
  id: string;
  title: string;
  /** Mini-markdown body. */
  body: string;
  /** Code shown in this step (optional). */
  code?: { language: CodeLanguage; filename?: string; code: string }[];
  /** Real output / expected result. */
  output?: string;
}

export interface Endpoint {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'WS';
  path: string;
  description: string;
  auth?: boolean;
  request?: string;
  response?: string;
}

export interface Project {
  id: string;
  title: string;
  track: 'backend' | 'ml';
  level: Difficulty;
  /** e.g. "Beginner", "Intermediate to Advanced" */
  levelLabel: string;
  icon: string;
  color: AccentColor;
  summary: string;
  objective: string;
  features: string[];
  techStack: string[];
  prerequisites: string[]; // topic ids
  architecture: VisualSpec;
  folderStructure: string;
  steps: ProjectStep[];
  files: ProjectFile[];
  endpoints: Endpoint[];
  testing: string;
  commonErrors: Mistake[];
  deployment: string;
  /** Path inside the repository where the runnable source lives. */
  sourcePath?: string;
  /** Honest note on what is fully implemented vs. described. */
  scopeNote?: string;
}

/* ------------------------------------------------------------------ */
/* Lightweight index (generated by scripts/gen-index.mjs).             */
/* Loaded up front; full Topic / Project objects are loaded on demand. */
/* ------------------------------------------------------------------ */

export type TopicMeta = Pick<
  Topic,
  'id' | 'moduleId' | 'groupId' | 'title' | 'summary' | 'kind' | 'difficulty' | 'estimatedMinutes' | 'prerequisites' | 'related' | 'keywords'
> & {
  /** Source file key used to lazy-load the full topic. */
  file: string;
  hasVisual: boolean;
  exampleCount: number;
};

/** Per-topic search data, in a separate lazily loaded file (search-index.json). */
export interface SearchEntry {
  /** Deduplicated, normalised words from the topic's prose. */
  words: string;
  examples: { title: string; words: string }[];
}

export type ProjectMeta = Pick<
  Project,
  'id' | 'title' | 'track' | 'level' | 'levelLabel' | 'icon' | 'color' | 'summary' | 'objective' | 'features' | 'techStack' | 'prerequisites' | 'sourcePath'
> & {
  file: string;
  stepIds: string[];
  endpointCount: number;
  fileCount: number;
};

export interface ContentIndex {
  topics: TopicMeta[];
  projects: ProjectMeta[];
}

export type SearchIndex = Record<string, SearchEntry>;
