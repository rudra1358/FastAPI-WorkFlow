import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, ExternalLink, Network, Search } from 'lucide-react';
import { topics } from '../data/registry';

const OFFICIAL = [
  { name: 'FastAPI documentation', url: 'https://fastapi.tiangolo.com/', note: 'The official tutorial and advanced user guide. Excellent, example-driven.' },
  { name: 'Pydantic documentation', url: 'https://docs.pydantic.dev/', note: 'Models, validators, serialization, settings.' },
  { name: 'Starlette documentation', url: 'https://www.starlette.io/', note: 'The toolkit under FastAPI: requests, responses, middleware, WebSockets.' },
  { name: 'Uvicorn documentation', url: 'https://www.uvicorn.org/', note: 'The ASGI server: options, workers, deployment.' },
  { name: 'Python documentation', url: 'https://docs.python.org/3/', note: 'Language reference and the standard library (asyncio, typing, json…).' },
  { name: 'SQLAlchemy 2.0 documentation', url: 'https://docs.sqlalchemy.org/', note: 'ORM, sessions, the unified tutorial.' },
  { name: 'Alembic documentation', url: 'https://alembic.sqlalchemy.org/', note: 'Database migrations for SQLAlchemy.' },
  { name: 'PostgreSQL documentation', url: 'https://www.postgresql.org/docs/', note: 'SQL, indexes, transactions, backups.' },
  { name: 'scikit-learn: model persistence', url: 'https://scikit-learn.org/stable/model_persistence.html', note: 'How (and how not) to save and load models safely.' },
  { name: 'MDN: HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP', note: 'The best plain-English reference for HTTP, headers, status codes and CORS.' },
  { name: 'pytest documentation', url: 'https://docs.pytest.org/', note: 'Fixtures, parametrisation, plugins.' },
  { name: 'Docker documentation', url: 'https://docs.docker.com/', note: 'Images, Dockerfiles, Compose.' },
];

export default function ResourcesPage() {
  const [q, setQ] = useState('');
  const glossary = useMemo(
    () =>
      [...topics]
        .filter((t) => t.kind === 'concept' || t.kind === 'tool')
        .sort((a, b) => a.title.localeCompare(b.title))
        .filter((t) => !q || (t.title + ' ' + t.summary).toLowerCase().includes(q.toLowerCase())),
    [q],
  );
  const letters = [...new Set(glossary.map((t) => t.title[0].toUpperCase()))];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-[30px] font-semibold tracking-tight text-fg">Resources</h1>
      <p className="mt-1 text-[14.5px] text-muted">Official documentation worth bookmarking, extra tools on this site, and a glossary of every concept in the course.</p>

      <h2 className="mt-8 mb-3 flex items-center gap-2 text-[19px] font-semibold text-fg">
        <BookMarked className="size-5 text-accent" /> Official documentation
      </h2>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {OFFICIAL.map((r) => (
          <a key={r.url} href={r.url} target="_blank" rel="noreferrer" className="group rounded-xl border border-line bg-panel p-4 hover:border-accent">
            <div className="flex items-center gap-1.5 text-[14px] font-semibold text-fg group-hover:text-accent">
              {r.name} <ExternalLink className="size-3.5 text-faint" />
            </div>
            <p className="mt-1 text-[13px] text-muted">{r.note}</p>
          </a>
        ))}
      </div>

      <h2 className="mt-10 mb-3 flex items-center gap-2 text-[19px] font-semibold text-fg">
        <Network className="size-5 text-accent" /> Interactive tools on this site
      </h2>
      <div className="grid gap-2 sm:grid-cols-3">
        <Link to="/ml-architecture" className="rounded-xl border border-line bg-panel p-4 hover:border-accent">
          <div className="text-[14px] font-semibold text-fg">ML deployment architecture explorer</div>
          <p className="mt-1 text-[13px] text-muted">See which components classical ML, deep learning, CV, NLP, LLM and RAG APIs use.</p>
        </Link>
        <Link to="/playground" className="rounded-xl border border-line bg-panel p-4 hover:border-accent">
          <div className="text-[14px] font-semibold text-fg">Code playground</div>
          <p className="mt-1 text-[13px] text-muted">Run Python and FastAPI apps directly in the browser.</p>
        </Link>
        <Link to="/workflow" className="rounded-xl border border-line bg-panel p-4 hover:border-accent">
          <div className="text-[14px] font-semibold text-fg">Complete workflow map</div>
          <p className="mt-1 text-[13px] text-muted">Every topic and how they depend on each other.</p>
        </Link>
      </div>

      <h2 className="mt-10 mb-3 text-[19px] font-semibold text-fg">Glossary ({glossary.length} terms)</h2>
      <div className="mb-4 flex h-10 max-w-md items-center gap-2 rounded-lg border border-line bg-panel px-3">
        <Search className="size-4 text-faint" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter terms…" className="flex-1 bg-transparent text-[14px] text-fg outline-none placeholder:text-faint" />
      </div>
      <div className="space-y-6">
        {letters.map((l) => (
          <div key={l}>
            <div className="mb-2 text-[13px] font-semibold text-accent">{l}</div>
            <dl className="grid gap-2 sm:grid-cols-2">
              {glossary
                .filter((t) => t.title[0].toUpperCase() === l)
                .map((t) => (
                  <Link key={t.id} to={`/topics/${t.id}`} className="rounded-xl border border-line bg-panel px-3.5 py-2.5 hover:border-accent">
                    <dt className="text-[14px] font-medium text-fg">{t.title}</dt>
                    <dd className="text-[13px] text-muted">{t.summary}</dd>
                  </Link>
                ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}
