import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm08',
  number: 8,
  title: 'Dependency Injection',
  shortTitle: 'Dependencies',
  tagline: 'Let FastAPI build and hand you what each endpoint needs: DB sessions, the current user, settings, services.',
  description: `Almost every endpoint needs *something* before it can do its work: a database session, the logged-in user, the settings, a pagination object, a service. **Dependency injection** (DI) means your function simply *declares* what it needs, and FastAPI creates it and passes it in.

FastAPI’s DI system is built around one small function: \`Depends()\`. In this module you will create dependencies, share them with \`Annotated\` aliases such as \`SessionDep\`, chain them into **trees of sub-dependencies**, understand **per-request caching**, write **class-based** and **yield** dependencies (with the exact order of execution and the exception rules of modern FastAPI), and apply dependencies to a **route, a router or the whole app**.

Finally you will see the biggest practical benefit: in tests you can swap any dependency for a fake with \`app.dependency_overrides\` — no real database, no real authentication, no network. Every example was run with FastAPI 0.165.`,
  icon: 'Puzzle',
  color: 'pink',
  difficulty: 'intermediate',
  dependsOn: ['m05', 'm07'],
  outcomes: [
    'Explain dependency injection and why it makes code reusable and testable',
    'Create function, async, class-based and parameterised (callable instance) dependencies',
    'Share dependencies with Annotated aliases like SessionDep and CurrentUser',
    'Build dependency trees and predict execution order and caching (use_cache)',
    'Write yield dependencies for resources (DB sessions) and handle exceptions correctly',
    'Apply dependencies per route, per router and globally',
    'Replace dependencies in tests with app.dependency_overrides',
  ],
  groups: [
    { id: 'm08-basics', title: 'DI fundamentals', description: 'What DI is, why it matters, Depends(), creating and sharing dependencies.' },
    { id: 'm08-advanced', title: 'Trees, caching, classes & yield', description: 'Sub-dependencies, hierarchies, caching, class-based dependencies and dependencies with yield.' },
    { id: 'm08-real', title: 'Real-world dependencies', description: 'Database sessions, authentication, router-level and global dependencies.' },
    { id: 'm08-testing', title: 'Overrides & testing', description: 'Swapping dependencies with dependency_overrides and testing them.' },
  ],
  visual: {
    type: 'custom',
    title: 'How FastAPI resolves a dependency tree',
    caption: 'Click through: FastAPI walks the tree from the leaves up, caches shared results, then calls your endpoint — and runs yield clean-ups in reverse.',
    component: 'dependency-injection',
  },
};

export default mod;
