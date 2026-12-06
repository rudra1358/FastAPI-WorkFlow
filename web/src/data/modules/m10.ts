import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm10',
  number: 10,
  title: 'Authentication and Authorization',
  shortTitle: 'Auth',
  tagline: 'Know who is calling (authentication) and what they may do (authorization) — with hashed passwords, OAuth2 and JWT.',
  description: `Almost every real API has private data: your orders, your messages, the admin dashboard. This module teaches how to protect it properly.

You start with the two core questions — **who are you?** (*authentication*) and **what are you allowed to do?** (*authorization*) — and with the most important rule of all: **never store passwords**, only slow, salted hashes (Argon2 via \`pwdlib\`, as in the current FastAPI docs).

Then you build the standard FastAPI flow step by step: the OAuth2 password flow with \`OAuth2PasswordBearer\`, **JWT** access tokens (created and verified with PyJWT), expiration, refresh tokens, a registration endpoint, a login endpoint, a \`get_current_user\` dependency, protected routes, roles, scopes and admin-only routes, plus API keys for machine clients. Everything is assembled into one complete, tested app (register → login → /users/me → admin route).

Finally you learn the security practices that keep it safe in production, and how auth interacts with CORS and CSRF in the browser. This builds directly on dependencies (Module 8) and databases (Module 9).`,
  icon: 'KeyRound',
  color: 'rose',
  difficulty: 'intermediate',
  dependsOn: ['m08', 'm09'],
  outcomes: [
    'Explain authentication vs authorization and return 401 vs 403 correctly',
    'Hash and verify passwords with Argon2 (pwdlib) and explain why plain or fast hashes are unsafe',
    'Explain OAuth2 roles and the password flow, and use OAuth2PasswordBearer / OAuth2PasswordRequestForm',
    'Create, decode and verify JWTs with PyJWT, including expiration and claim checks',
    'Build registration, login and a get_current_user dependency to protect routes',
    'Implement refresh tokens with rotation',
    'Add role-based access control, OAuth2 scopes and admin-only routers',
    'Protect machine-to-machine endpoints with API keys',
    'Apply security best practices, and know when CORS and CSRF matter',
  ],
  groups: [
    { id: 'm10-foundations', title: 'Identity & passwords', description: 'Authentication vs authorization, identity, why plain passwords are dangerous, hashing with Argon2/bcrypt.' },
    { id: 'm10-tokens', title: 'OAuth2 & JWT', description: 'OAuth2 and the password flow, JWT structure, access tokens, expiration, verification and refresh tokens.' },
    { id: 'm10-building', title: 'Building the auth flow', description: 'Registration, login, the current-user dependency, protected routes and a complete tested example.' },
    { id: 'm10-authorization', title: 'Authorization', description: 'Roles (RBAC), permissions and scopes, admin authentication and API keys.' },
    { id: 'm10-security', title: 'Security in practice', description: 'Best practices, CORS for authenticated frontends and CSRF when cookies are used.' },
  ],
  visual: {
    type: 'custom',
    title: 'The JWT authentication flow',
    caption: 'User → Login → Credentials validation → Password verification → JWT creation → Token returned → Protected request → Token verification → Authorized response.',
    component: 'jwt-auth',
  },
};

export default mod;
