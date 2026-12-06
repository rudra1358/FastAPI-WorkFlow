import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm07',
  number: 7,
  title: 'Project Structure and APIRouter',
  shortTitle: 'Structure',
  tagline: 'Grow from one main.py to a clean, multi-file application that a team can work on.',
  description: `A single \`main.py\` is perfect for learning — and painful once you have 40 endpoints, a database, authentication and three developers. This module shows how real FastAPI projects are organised.

You will split routes into **APIRouter** modules, mount them with **prefixes**, **tags** and **router-level dependencies**, and separate responsibilities into folders: **routers** (HTTP), **schemas** (Pydantic), **models** (database tables), **services** (business rules), **repositories / db** (data access) and **core** (configuration, security).

Finally you will manage configuration properly with **pydantic-settings** and \`.env\` files, understand the **application entry point**, and build the app with an **application factory** (\`create_app()\`) so that tests and production can create differently configured apps. Every file shown in this module was built as a real package and tested with TestClient.`,
  icon: 'FolderTree',
  color: 'cyan',
  difficulty: 'intermediate',
  dependsOn: ['m05'],
  outcomes: [
    'Explain why larger applications need a folder structure and when to switch from a single file',
    'Create APIRouter modules and include them with prefixes, tags and dependencies',
    'Lay out a production-style project: routers, schemas, models, services, repositories, db, core',
    'Keep business logic out of route functions',
    'Load configuration from environment variables and .env files with pydantic-settings',
    'Build the app with a create_app() factory and run it with fastapi dev / uvicorn',
  ],
  groups: [
    { id: 'm07-why', title: 'Why structure matters', description: 'The problems of a growing single file, and when to split.' },
    { id: 'm07-routers', title: 'APIRouter', description: 'Creating routers, including them, prefixes, tags and router dependencies.' },
    { id: 'm07-layout', title: 'Folders & layers', description: 'A complete production layout and the job of every folder.' },
    { id: 'm07-config', title: 'Configuration & startup', description: 'Settings, .env files, the entry point and the application factory.' },
  ],
  visual: {
    type: 'pipeline',
    title: 'A request travelling through a structured FastAPI app',
    caption: 'POST /api/v1/items/ in the example "shop" project — each stage is a different folder.',
    stages: [
      { id: 'main', label: 'app/main.py', icon: 'Rocket', color: 'sky', detail: 'The entry point. create_app() built the FastAPI instance and included the items router under the /api/v1 prefix. Uvicorn hands the request to this app.', output: 'POST /api/v1/items/' },
      { id: 'router', label: 'routers/items.py', icon: 'Route', color: 'emerald', detail: 'APIRouter(prefix="/items") matches the path. Router-level and route-level dependencies run (API key check, DB session, service). The body is validated against the ItemCreate schema.', output: 'ItemCreate(name="  blue pen ", price=10.0, stock=5)' },
      { id: 'service', label: 'services/item_service.py', icon: 'Briefcase', color: 'violet', detail: 'Business rules: normalise the name to "Blue Pen" and refuse duplicates. Knows nothing about HTTP.', output: 'Item(name="Blue Pen", …)' },
      { id: 'repo', label: 'repositories/ + db/', icon: 'Database', color: 'orange', detail: 'The repository runs SQL through the SQLAlchemy Session provided by db/session.py (get_db). models/item.py defines the table.', output: 'INSERT INTO items … → id=1' },
      { id: 'schema', label: 'schemas/item.py', icon: 'ShieldCheck', color: 'pink', detail: 'The ORM object is validated against ItemRead (from_attributes=True), keeping only public fields.', output: '{"id":1,"name":"Blue Pen","price":10.0,"stock":5}' },
      { id: 'response', label: 'Response', icon: 'Send', color: 'teal', detail: 'FastAPI serializes ItemRead to JSON and returns 201 Created.', output: '201 Created' },
    ],
  },
};

export default mod;
