import { lazy, Suspense, useEffect } from 'react';
import { createBrowserRouter, RouterProvider, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import OverviewPage from './pages/OverviewPage';
import { ModulePage, ModulesPage, TopicPage } from './pages/ModulePages';
import { ProjectPage, ProjectsPage } from './pages/ProjectPages';
import ProgressPage from './pages/ProgressPage';
import ResourcesPage from './pages/ResourcesPage';
import MLArchitecturePage from './pages/MLArchitecturePage';
import { NotFound } from './pages/NotFound';

// Heavier pages are code-split: React Flow canvas and the CodeMirror editor.
const WorkflowPage = lazy(() => import('./pages/WorkflowPage'));
const PlaygroundPage = lazy(() => import('./pages/PlaygroundPage'));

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

const router = createBrowserRouter([
  {
    element: (
      <ScrollTop>
        <AppShell />
      </ScrollTop>
    ),
    children: [
      { path: '/', element: <OverviewPage /> },
      { path: '/workflow', element: <Suspense fallback={<Loading />}><WorkflowPage /></Suspense> },
      { path: '/modules', element: <ModulesPage /> },
      { path: '/modules/:moduleId', element: <ModulePage /> },
      { path: '/topics/:topicId', element: <TopicPage /> },
      { path: '/projects', element: <ProjectsPage /> },
      { path: '/projects/:projectId', element: <ProjectPage /> },
      { path: '/playground', element: <Suspense fallback={<Loading />}><PlaygroundPage /></Suspense> },
      { path: '/progress', element: <ProgressPage /> },
      { path: '/resources', element: <ResourcesPage /> },
      { path: '/ml-architecture', element: <MLArchitecturePage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
