import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm09',
  number: 9,
  title: 'Database Integration',
  shortTitle: 'Databases',
  tagline: 'Store data permanently with SQL databases, SQLAlchemy 2.0 and Alembic — and wire it all into FastAPI.',
  description: `Until now your APIs kept data in Python dictionaries — restart the server and everything is gone. Real applications store data in a **database**: a program built to save, search and protect data safely, even when thousands of users write at the same time.

This module starts from zero: what a database is, SQL vs NoSQL, tables, rows, columns, primary keys and foreign keys. Then you meet the databases you will see at work (**SQLite**, **PostgreSQL**, **MySQL**) and **SQLAlchemy 2.0**, the Python toolkit that lets you talk to all of them with Python classes instead of raw SQL (an **ORM**).

You will build a complete, tested CRUD API on SQLite, manage sessions with a \`get_db\` dependency, evolve your schema with **Alembic** migrations, model one-to-one / one-to-many / many-to-many relationships, use transactions and connection pooling, go fully **async** with \`AsyncSession\`, and see how **SQLModel** combines SQLAlchemy and Pydantic. Everything here is the foundation for authentication (Module 10) and for storing predictions in ML APIs (Module 18).`,
  icon: 'Database',
  color: 'orange',
  difficulty: 'intermediate',
  dependsOn: ['m06', 'm08'],
  outcomes: [
    'Explain what a database is and choose between SQL and NoSQL for a project',
    'Design tables with columns, primary keys and foreign keys',
    'Pick SQLite, PostgreSQL or MySQL and write the right SQLAlchemy connection URL',
    'Define SQLAlchemy 2.0 models with DeclarativeBase, Mapped and mapped_column',
    'Manage sessions correctly: sessionmaker, commit, rollback, refresh and a get_db dependency with yield',
    'Build and test a complete CRUD API with FastAPI + SQLAlchemy + SQLite',
    'Create and apply Alembic migrations with autogenerate',
    'Model one-to-one, one-to-many and many-to-many relationships and avoid N+1 queries',
    'Use transactions, connection pooling and async sessions (aiosqlite / asyncpg)',
    'Explain when SQLModel is a good fit compared with SQLAlchemy + Pydantic',
  ],
  groups: [
    { id: 'm09-fundamentals', title: 'Database fundamentals', description: 'What a database is, SQL vs NoSQL, relational databases, tables/rows/columns, primary and foreign keys.' },
    { id: 'm09-systems', title: 'Database systems', description: 'SQLite, PostgreSQL and MySQL: what each is good at and how to connect to it.' },
    { id: 'm09-sqlalchemy', title: 'SQLAlchemy & the ORM', description: 'SQLAlchemy 2.0, ORM models, engines, sessions and session management.' },
    { id: 'm09-crud', title: 'CRUD in FastAPI', description: 'CRUD queries, the get_db dependency, a full tested CRUD API and Alembic migrations.' },
    { id: 'm09-relationships', title: 'Relationships', description: 'relationship() and back_populates, one-to-one, one-to-many, many-to-many and the N+1 problem.' },
    { id: 'm09-advanced', title: 'Transactions, pooling & async', description: 'Transactions, connection pooling, async database access and SQLModel.' },
  ],
  visual: {
    type: 'custom',
    title: 'From HTTP request to database row and back',
    caption: 'Client → FastAPI route → get_db dependency → Session → ORM → Database → result → JSON response.',
    component: 'crud-database',
  },
};

export default mod;
