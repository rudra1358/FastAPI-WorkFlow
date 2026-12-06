import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
      <Compass className="size-10 text-accent" />
      <h1 className="mt-4 text-[22px] font-semibold text-fg">404 — this page doesn’t exist</h1>
      <p className="mt-2 text-[14px] text-muted">
        Fittingly, that’s exactly what an API returns when no route matches the path. Try the search (Ctrl K) or go back to the overview.
      </p>
      <Link to="/" className="mt-5 rounded-lg bg-accent px-4 py-2 text-[13.5px] font-medium text-white">
        Back to overview
      </Link>
    </div>
  );
}
