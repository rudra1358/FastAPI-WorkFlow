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
src/data/topics/m05/basics.ts  ──┐
src/data/modules/m05.ts        ──┼─► src/data/registry.ts  (import.meta.glob, sorting, lookup maps)
src/data/projects/*.ts         ──┘          │
                                            ├─► lib/search.ts      (index for Ctrl+K and map search)
                                            ├─► lib/progress.ts    (status, recommendations)
                                            └─► pages/*            (render)
```

1. **Content is plain TypeScript data.** A topic is an object that matches the `Topic` interface in `src/types/content.ts`, and it holds no UI code.
2. **`registry.ts` discovers everything.** It globs `modules/m*.ts`, `topics/m*/*.ts` and `projects/*.ts` (files starting with `_` are ignored). It sorts topics by module, then group order, then file order, and exports lookup maps such as `topicById`, `moduleById` and `topicsOfGroup`.
3. **Pages read from the registry.** For example, `TopicPage` gets `topicById.get(id)` and renders `<TopicContent>`.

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
