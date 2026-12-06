# Website architecture

This explains how the site is put together, so you can read and extend the code.

## Stack and why each piece is there

| Library | Role |
|---|---|
| **React 19 + TypeScript** | UI components; types keep the large content files consistent |
| **Vite** | Dev server and bundler. `import.meta.glob` auto-loads content files |
| **Tailwind CSS v4** | Styling. Theme colours are CSS variables in `src/index.css`, switched by the `.dark` class |
| **@xyflow/react (React Flow)** | The zoomable workflow map |
| **framer-motion** | Animations in the step-by-step visuals |
| **prism-react-renderer** | Syntax highlighting in read-only code blocks |
| **CodeMirror** (`@uiw/react-codemirror`) | The editable playground editor |
| **Pyodide** (CDN, loaded on demand) | Real CPython in WebAssembly for runnable examples |
| **lucide-react** | Icons, referenced by name in content files |

## Data flow: from a content file to the screen

```
src/data/topics/m05/basics.ts ─┐                    ┌─► generated/content-index.json  (titles, prerequisites… ~70 KB gzip, loaded up front)
src/data/projects/*.ts        ─┼─► buildIndex.ts ───┼─► generated/search-index.json   (word sets for search, loaded when search is first used)
src/data/modules/mXX.ts       ─┘   (gen-index.mjs)  └─► generated/icons.ts            (only the lucide icons the content uses)

registry.ts ── topics / projects (metadata) ──► map, lists, progress, search
            └─ useTopic(id) / useProject(id) ──► downloads that one content file when it is opened
```

1. **Content is plain TypeScript data.** A topic is an object that matches the `Topic` interface in `src/types/content.ts`, and it holds no UI code.
2. **A generator builds a small index.** `scripts/gen-index.mjs` loads every content file and writes three files into `src/data/generated/`. Those files are git-ignored and regenerated automatically: before `npm run dev`, before `npm run build`, and while the dev server runs, whenever a content file changes.
3. **The app loads only the index up front.** The full lessons are about 4 MB of text. Loading them on the first visit would cost about 1.9 MB gzipped; loading only the index costs about 220 KB. Each topic file is a separate chunk, which `useTopic(id)` downloads when the lesson is opened.
4. **Every page except the overview is code-split** (`App.tsx`). React Flow, the animations, the syntax highlighter and CodeMirror load only with the pages that use them.

## The workflow map (`pages/WorkflowPage.tsx`, `components/workflow/`)

- **`layout.ts` → `buildLayout()`** turns modules, groups and topics into React Flow nodes and edges with fixed coordinates:
  - modules run down a vertical spine;
  - groups sit in a row under their module;
  - topics hang in a column under their group.

  Only expanded modules and groups produce child nodes, which keeps the map fast.
- **`nodes.tsx`** contains the four node components (start, module, group and topic). They read shared state such as progress, the selected node and highlights from `WorkflowContext`, so the nodes themselves stay lightweight.
- **Selection lives in the URL** (`?topic=http-methods` or `?module=m05`). Links, the back button and refresh all work.
- **Highlighting:** selecting a topic collects its prerequisites and dependents (`dependentsOf`), and everything else is dimmed.

## Progress (`lib/progress.ts`)

- A tiny store built on `useSyncExternalStore` and saved to `localStorage` under the key `fwn.progress.v1`.
- Any component can call `useProgress()` to read the state, and functions such as `setTopicStatus()` to change it.
- A topic is **locked** only as a *recommendation*: it is locked when its prerequisites are not completed. Navigation is never blocked.

## Running Python in the browser (`lib/pyodide.ts`)

- `loadPython()` injects the Pyodide script the first time code runs. It is about 10 MB and the browser caches it.
- `runPython(code)` runs a script and captures `print` output.
- `loadApp(code)` executes FastAPI code and finds `app`. It then runs the lifespan startup, exactly like Uvicorn would.
- `sendRequest()` calls the app through `httpx.ASGITransport`. The request never touches the network; it goes straight into the ASGI app, which is the same mechanism FastAPI's `TestClient` uses.
- WebAssembly has no threads, so `anyio.to_thread.run_sync` (which FastAPI uses for plain `def` endpoints) is patched to run the function inline.

## Visuals (`components/visuals/`)

- **`sequence`** visuals have actors with lifelines and messages that move between them; **`pipeline`** visuals are a chain of stages. Both are pure data, so new ones need no code. Reusable specs live in `src/data/visuals/specs.ts`.
- **Custom** visuals (route matching, Pydantic validation, dependency injection, the middleware onion, sync vs async, ML layers) are React components that simulate real behaviour.
- All visuals share `usePlayer()`, which provides play, pause, step and reset.

## Quality checks

```bash
npm run qa     # every prerequisite id exists, no empty groups, no cycles, icons exist, quiz answers in range…
npm run build  # strict TypeScript + production bundle
```
