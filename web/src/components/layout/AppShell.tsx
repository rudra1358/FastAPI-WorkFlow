import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, BookOpen, Boxes, FolderKanban, LayoutDashboard, Library, Menu, Moon, Search, SquareTerminal, Sun, Workflow, X, Zap } from 'lucide-react';
import { useTheme } from '../../lib/theme';
import { SearchPalette } from './SearchPalette';

export const NAV = [
  { to: '/', label: 'Overview', short: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/workflow', label: 'Complete Workflow', short: 'Workflow', icon: Workflow },
  { to: '/modules', label: 'Learning Modules', short: 'Modules', icon: BookOpen },
  { to: '/projects', label: 'Projects', short: 'Projects', icon: FolderKanban },
  { to: '/playground', label: 'Code Playground', short: 'Playground', icon: SquareTerminal },
  { to: '/progress', label: 'Progress Tracker', short: 'Progress', icon: BarChart3 },
  { to: '/resources', label: 'Resources', short: 'Resources', icon: Library },
];

export function AppShell() {
  const [theme, setTheme] = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const loc = useLocation();
  const fullBleed = loc.pathname.startsWith('/workflow');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if (e.key === '/' && !(e.target as HTMLElement).closest('input, textarea, [contenteditable], .cm-editor')) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => setMenuOpen(false), [loc.pathname]);

  return (
    <div className="flex h-full flex-col">
      <header className="z-40 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-panel/90 px-3 backdrop-blur sm:px-4">
        <button className="grid size-9 place-items-center rounded-lg text-muted hover:bg-panel-2 lg:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Open menu">
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <NavLink to="/" className="mr-2 flex shrink-0 items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg text-white shadow-card" style={{ background: 'linear-gradient(135deg, #059669, #0ea5e9)' }}>
            <Zap className="size-4.5" />
          </span>
          <span className="hidden leading-tight whitespace-nowrap sm:block">
            <span className="block text-[14px] font-semibold text-fg">FastAPI Navigator</span>
            <span className="block text-[10.5px] text-muted">zero → production → ML serving</span>
          </span>
        </NavLink>
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => `inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] transition ${isActive ? 'bg-panel-3 text-fg' : 'text-muted hover:text-fg'}`}
            >
              <n.icon className="size-4" />
              <span className="hidden 2xl:inline">{n.label}</span>
              <span className="2xl:hidden">{n.short}</span>
            </NavLink>
          ))}
        </nav>
        <div className="flex-1" />
        <button onClick={() => setSearchOpen(true)} className="flex h-9 items-center gap-2 rounded-lg border border-line bg-panel-2 px-2.5 text-[13px] text-faint hover:text-fg sm:w-60 lg:w-44 2xl:w-60" aria-label="Search">
          <Search className="size-4" />
          <span className="hidden flex-1 truncate text-left whitespace-nowrap sm:inline">Search topics, code…</span>
          <kbd className="hidden rounded border whitespace-nowrap border-line px-1.5 font-mono text-[10.5px] sm:inline lg:hidden 2xl:inline">Ctrl K</kbd>
        </button>
        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-panel-2 hover:text-fg" aria-label="Toggle theme" title="Toggle light/dark theme">
          {theme === 'dark' ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
        </button>
      </header>

      {menuOpen && (
        <nav className="z-30 border-b border-line bg-panel p-2 lg:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[14px] ${isActive ? 'bg-panel-3 text-fg' : 'text-fg-soft'}`}>
              <n.icon className="size-4.5" />
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}

      <main className={`min-h-0 flex-1 ${fullBleed ? 'overflow-hidden' : 'overflow-y-auto'}`} data-scroll-root={fullBleed ? undefined : true}>
        <Outlet />
        {!fullBleed && <Footer />}
      </main>
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-16 border-t border-line px-6 py-6 text-[12.5px] text-muted">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-1.5"><Boxes className="size-4" /> FastAPI Workflow Navigator</span>
        <span>Examples verified against FastAPI 0.165 · Pydantic 2.14 · SQLAlchemy 2.1 · Python 3.13</span>
        <span className="flex-1" />
        <span>Progress is stored only in your browser.</span>
      </div>
    </footer>
  );
}
