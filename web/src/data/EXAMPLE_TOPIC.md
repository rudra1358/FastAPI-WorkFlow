# Content authoring guide (read before writing any content file)

## File layout

```
src/data/modules/m05.ts            -> `const mod: Module = {...}; export default mod;`
src/data/topics/m05/<group>.ts     -> `export const topics: Topic[] = [...]`
src/data/projects/<id>.ts          -> `const project: Project = {...}; export default project;`
examples/...                       -> real, runnable Python source that projects import with `?raw`
```

The registry (`src/data/registry.ts`) discovers all files automatically with `import.meta.glob` —
never edit the registry. Types live in `src/types/content.ts` — read it fully, never change it.

Imports in content files:

```ts
import type { Module, Topic } from '../../../types/content'; // from topics/mXX/*.ts
import type { Module } from '../../types/content';             // from modules/*.ts
```

## Rules

1. **Audience: a complete beginner.** Define every technical word the first time it is used
   ("an *endpoint* — a specific URL your API answers at — ..."). Short sentences. Simple English.
2. Every topic fills WHAT / WHY / HOW / WHEN / WHERE (and usually WHEN NOT + an analogy).
3. Every bullet the curriculum lists must be covered — either as its own topic or as a clearly
   headed `explanation` section inside a related topic. Very small bullets may be merged.
4. **Code must be real and verified.** Use the Python env at `/home/user/pyenv/bin/python`
   (FastAPI 0.165, Pydantic 2.14, SQLAlchemy 2.1, Starlette 1.10, httpx 0.29, PyJWT, pwdlib[argon2],
   scikit-learn 1.9, pandas 3). Before embedding a snippet, save it to your scratch dir and RUN it.
   For API examples, verify them with `fastapi.testclient.TestClient` and paste the *real* JSON output.
   Never invent output. Use modern style: `Annotated[...]`, `lifespan` (not `@app.on_event`),
   Pydantic v2 (`model_dump`, `field_validator`, `model_config = ConfigDict(...)`),
   SQLAlchemy 2.0 style (`DeclarativeBase`, `Mapped`, `mapped_column`, `select()`),
   PyJWT + pwdlib (current FastAPI docs) rather than python-jose + passlib (mention them as legacy).
5. `runnable: true` ONLY for snippets that need nothing but the standard library and/or pydantic,
   print their result, and use no threads/network/servers/files outside /tmp. (They execute in
   Pyodide in the browser.) Add `packages: ['pydantic']` when pydantic is used.
6. Strings: use single/double-quoted strings for prose (inline `code` backticks are fine there).
   Use template literals (backticks) for multi-line code/prose. Inside template literals escape
   any backtick as \` and any `${` as `\${` (matters for JS/TS frontend snippets and markdown).
7. Topic ids are globally unique kebab-case. Prefix nothing; just be specific
   (e.g. `pydantic-field-validators`, not `validators`). Cross-module prerequisites/related ids are
   allowed only for ids that exist — the master topic-id list is in `src/data/TOPIC_IDS.md`
   (append your ids there as you create them, one per line under your module heading).
8. Quiz: 3–4 questions per topic, plausible distractors, explanation for the answer.
9. `lineByLine` for every non-trivial python example. `executionSteps` for API examples
   (what happens from request arrival to response).
10. Use `visual` where it truly explains a process. Prefer `sequence` (actors exchanging messages)
    or `pipeline` (stages). Use a `custom` visual only from the list in `CustomVisualId`.
11. Run `npx tsc -p tsconfig.app.json --noEmit` from `web/` before finishing; fix every error in your files.

## Exemplar (this is the expected depth for a core topic; simple topics can be shorter)

See `src/data/topics/_exemplar.ts` (a complete `path-parameters` topic).

## Module file example

```ts
import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm05',
  number: 5,
  title: 'Routing and API Endpoints',
  shortTitle: 'Routing',
  tagline: 'Map URLs and HTTP methods to Python functions.',
  description: 'Mini-markdown intro (2–4 short paragraphs): what the module covers, why it matters, how it connects to previous/next modules.',
  icon: 'Route',            // any lucide-react icon name
  color: 'emerald',         // AccentColor
  difficulty: 'beginner',
  dependsOn: ['m03', 'm04'],
  outcomes: ['Build GET/POST/PUT/PATCH/DELETE endpoints', '...'],
  groups: [
    { id: 'm05-basics', title: 'Routes & methods', description: '...' },
    { id: 'm05-params', title: 'Parameters', description: '...' },
  ],
  visual: { type: 'custom', title: 'How FastAPI matches a route', component: 'route-matching' },
};
export default mod;
```

Groups: 3–6 per module, each with 3–8 topics. Group ids are `<moduleId>-<slug>`.

## Already-assigned module ids, numbers, icons, colors and dependsOn (use these exactly)

| id | title | shortTitle | icon | color | dependsOn |
|----|-------|-----------|------|-------|-----------|
| m01 | Understanding Backend Development | Backend Basics | Network | sky | [] |
| m02 | Python Prerequisites for FastAPI | Python Prereqs | Code2 | amber | [] |
| m03 | Introduction to FastAPI | FastAPI Intro | Zap | emerald | [m01, m02] |
| m04 | Environment Setup and First Application | Setup & First App | Terminal | teal | [m03] |
| m05 | Routing and API Endpoints | Routing | Route | indigo | [m04] |
| m06 | Pydantic and Data Validation | Pydantic | ShieldCheck | violet | [m02, m05] |
| m07 | Project Structure and APIRouter | Structure | FolderTree | cyan | [m05] |
| m08 | Dependency Injection | Dependencies | Puzzle | pink | [m05, m07] |
| m09 | Database Integration | Databases | Database | orange | [m06, m08] |
| m10 | Authentication and Authorization | Auth | KeyRound | rose | [m08, m09] |
| m11 | Middleware and CORS | Middleware | Layers | lime | [m05] |
| m12 | Error Handling and Exceptions | Errors | AlertTriangle | rose | [m05, m06] |
| m13 | Asynchronous Programming | Async | Timer | sky | [m02, m05] |
| m14 | Advanced FastAPI Features | Advanced | Sparkles | violet | [m08, m13] |
| m15 | Testing FastAPI Applications | Testing | FlaskConical | emerald | [m07, m08] |
| m16 | Deployment and Production | Deployment | Rocket | orange | [m15, m07] |
| m17 | Industry-Level Architecture | Architecture | Building2 | indigo | [m16, m09] |
| m18 | FastAPI for Machine Learning and AI Engineering | ML & AI | BrainCircuit | teal | [m06, m09, m13] |

Difficulty per module: m01–m05 beginner, m06–m08 beginner/intermediate (pick), m09–m13 intermediate,
m14–m16 advanced, m17 industry, m18 intermediate.
