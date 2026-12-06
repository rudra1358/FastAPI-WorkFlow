import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm15',
  number: 15,
  title: 'Testing FastAPI Applications',
  shortTitle: 'Testing',
  tagline: 'Prove your API works — automatically, every time you change it.',
  description:
    'A test is a small program that calls your code and checks the result. Once you have tests, you can change code without fear: if something breaks, a test fails within seconds instead of a user finding the bug in production.\n\nThis module builds a small **Todo API** (SQLAlchemy, JWT login, an external weather call) and a real `tests/` folder for it. You will learn pytest, `TestClient`, async tests with HTTPX, fixtures and `conftest.py`, a separate in-memory test database, dependency overrides, mocking external services, coverage reports and test settings.\n\nEvery pytest run shown here is **real output** from the example project (27 tests, 97% coverage). It builds on project structure (m07) and dependency injection (m08), and prepares you for CI pipelines in m16.',
  icon: 'FlaskConical',
  color: 'emerald',
  difficulty: 'advanced',
  dependsOn: ['m07', 'm08'],
  outcomes: [
    'Explain unit vs integration tests and why automated testing matters',
    'Write and run pytest tests with fixtures, parametrize, markers, -v and -k',
    'Test GET/POST endpoints, validation errors and authentication with TestClient',
    'Write async tests with httpx.AsyncClient + ASGITransport and the anyio marker',
    'Isolate tests with an in-memory test database, dependency overrides and mocks (monkeypatch, unittest.mock, respx)',
    'Measure coverage with pytest-cov and configure a separate test environment',
  ],
  groups: [
    { id: 'm15-foundations', title: 'Testing foundations', description: 'Why test, unit vs integration tests, pytest and fixtures.' },
    { id: 'm15-api', title: 'Testing the API', description: 'TestClient, HTTPX AsyncClient, GET and POST endpoints, authentication.' },
    { id: 'm15-isolation', title: 'Isolation: overrides, databases, mocks', description: 'Dependency overrides, a test database, mocking external services, async tests.' },
    { id: 'm15-quality', title: 'Coverage & environments', description: 'Measure what your tests exercise and run them with test-only settings.' },
  ],
  visual: {
    type: 'pipeline',
    title: 'What happens when a test runs',
    caption: 'pytest → fixtures → TestClient → your app with overridden dependencies → assertions.',
    stages: [
      { id: 'pytest', label: 'pytest', icon: 'FlaskConical', color: 'emerald', detail: 'pytest finds files named test_*.py and functions named test_*, and runs each one.', output: 'test_create_todo' },
      { id: 'fixtures', label: 'Fixtures', icon: 'Puzzle', color: 'pink', detail: 'conftest.py fixtures build a fresh in-memory database, a logged-in auth header, and a TestClient.', output: 'client, auth_headers' },
      { id: 'client', label: 'TestClient', icon: 'Send', color: 'sky', detail: 'TestClient sends a real HTTP-style request to the app in memory — no server, no network.', output: 'POST /todos' },
      { id: 'app', label: 'App (overridden deps)', icon: 'Server', color: 'violet', detail: 'app.dependency_overrides swaps get_db for the test database and external calls for fakes. The real routes, validation and auth code run.', output: '201 {"id": 1, ...}' },
      { id: 'assert', label: 'Assertions', icon: 'CheckCircle', color: 'amber', detail: 'assert checks status code, JSON body and database state. Any failed assert marks the test FAILED with a clear diff.', output: 'PASSED' },
      { id: 'teardown', label: 'Teardown', icon: 'Trash2', color: 'slate', detail: 'Fixtures clean up after yield: overrides cleared, tables dropped. The next test starts from zero.' },
    ],
  },
};

export default mod;
