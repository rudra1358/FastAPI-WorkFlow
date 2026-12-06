import { lazy, Suspense, useEffect } from 'react';
import { createBrowserRouter, createHashRouter, RouterProvider, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import OverviewPage from './pages/OverviewPage';
import { NotFound } from './pages/NotFound';

// Every page except the overview is code-split, so the first visit only downloads what it shows
// (React Flow, the visuals, syntax highlighting and CodeMirror load with the pages that use them).
const WorkflowPage = lazy(() => import('./pages/WorkflowPage'));
const PlaygroundPage = lazy(() => import('./pages/PlaygroundPage'));
const ModulesPage = lazy(() => import('./pages/ModulePages').then((m) => ({ default: m.ModulesPage })));
const ModulePage = lazy(() => import('./pages/ModulePages').then((m) => ({ default: m.ModulePage })));
const TopicPage = lazy(() => import('./pages/ModulePages').then((m) => ({ default: m.TopicPage })));
const ProjectsPage = lazy(() => import('./pages/ProjectPages').then((m) => ({ default: m.ProjectsPage })));
const ProjectPage = lazy(() => import('./pages/ProjectPages').then((m) => ({ default: m.ProjectPage })));
const ProgressPage = lazy(() => import('./pages/ProgressPage'));
const ResourcesPage = lazy(() => import('./pages/ResourcesPage'));
const MLArchitecturePage = lazy(() => import('./pages/MLArchitecturePage'));

const page = (el: React.ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>;

function Loading() {
  return (
    <div className="grid h-full min-h-60 place-items-center text-muted">
      <Loader2 className="size-6 animate-spin" />
    </div>
  );
}

/** Scroll the main content back to the top on navigation. */
function ScrollTop({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  useEffect(() => {
    document.querySelector('[data-scroll-root]')?.scrollTo({ top: 0 });
  }, [pathname]);
  return <>{children}</>;
}

// Normal hosting uses clean URLs (/topics/depends) with a rewrite to index.html (public/_redirects).
// `npm run build:static` sets VITE_ROUTER=hash for hosts that cannot rewrite (#/topics/depends).
const createRouter = import.meta.env.VITE_ROUTER === 'hash' ? createHashRouter : createBrowserRouter;

const router = createRouter([
  {
    element: (
      <ScrollTop>
        <AppShell />
      </ScrollTop>
    ),
    children: [
      { path: '/', element: <OverviewPage /> },
      { path: '/workflow', element: page(<WorkflowPage />) },
      { path: '/modules', element: page(<ModulesPage />) },
      { path: '/modules/:moduleId', element: page(<ModulePage />) },
      { path: '/topics/:topicId', element: page(<TopicPage />) },
      { path: '/projects', element: page(<ProjectsPage />) },
      { path: '/projects/:projectId', element: page(<ProjectPage />) },
      { path: '/playground', element: page(<PlaygroundPage />) },
      { path: '/progress', element: page(<ProgressPage />) },
      { path: '/resources', element: page(<ResourcesPage />) },
      { path: '/ml-architecture', element: page(<MLArchitecturePage />) },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
