import type { Module } from '../../types/content';

const mod: Module = {
  id: 'm16',
  number: 16,
  title: 'Deployment and Production',
  shortTitle: 'Deployment',
  tagline: 'Take the API from your laptop to a real server: containers, servers, HTTPS, cloud, CI/CD and keeping it healthy.',
  description:
    'Until now your API has lived at `http://127.0.0.1:8000` on your own computer. **Deployment** means putting it on a machine that is always on, reachable by everyone on the internet through a real domain like `https://api.myapp.com`, and keeping it running safely when you are asleep.\n\nThis module walks the whole road: how production differs from development, how to keep configuration and secrets out of your code, how to package the app with **Docker**, which server command to run, why a **reverse proxy** and **HTTPS** sit in front of it, how to deploy on Render, Railway, AWS, Google Cloud and Azure, how **GitHub Actions** tests and builds every change automatically, and how logging, monitoring, health checks, backups and security keep it alive afterwards.\n\nEvery Dockerfile, Compose file and Nginx config here was actually built and run (Docker 29, Python 3.13, FastAPI 0.165). Cloud commands that need an account are marked as illustrative. Cloud free tiers and prices change often, so always **check current pricing** on the provider’s site.\n\nYou should be comfortable with project structure (m07) and testing (m15). Module 17 then zooms out to architecture: how systems with many services and servers are designed.',
  icon: 'Rocket',
  color: 'orange',
  difficulty: 'advanced',
  dependsOn: ['m15', 'm07'],
  outcomes: [
    'Explain how a production environment differs from development and configure an app purely through environment variables',
    'Keep secrets out of Git and know where real secrets live (platform settings, cloud secret managers)',
    'Write a cache-friendly, non-root Dockerfile and a Docker Compose stack with PostgreSQL and Redis',
    'Choose a production server command (fastapi run, uvicorn --workers, gunicorn + uvicorn-worker) and a sensible worker count',
    'Put Nginx or Caddy in front of the app with correct proxy headers, HTTPS certificates and a domain name',
    'Deploy to a PaaS (Render, Railway) or a cloud (AWS, Google Cloud Run, Azure) and automate tests and builds with GitHub Actions',
    'Run the app safely: structured logs, metrics, liveness/readiness checks, backups, security hardening and scaling',
  ],
  groups: [
    {
      id: 'm16-basics',
      title: 'Production basics',
      description: 'What changes in production, environment variables, configuration and secrets.',
    },
    {
      id: 'm16-containers',
      title: 'Docker & containers',
      description: 'Images, containers and registries; writing a Dockerfile; running a full stack with Docker Compose.',
    },
    {
      id: 'm16-serving',
      title: 'Servers, proxies & HTTPS',
      description: 'Production server commands, worker counts, reverse proxies, Nginx, TLS certificates and DNS.',
    },
    {
      id: 'm16-cloud',
      title: 'Cloud deployment',
      description: 'How to pick a platform, then concrete paths for Render, Railway, AWS, Google Cloud Run and Azure.',
    },
    {
      id: 'm16-cicd-ops',
      title: 'CI/CD & observability',
      description: 'Automatic test-and-build pipelines, structured logs, metrics and health checks.',
    },
    {
      id: 'm16-hardening',
      title: 'Performance, security & scale',
      description: 'Make it fast, back up the data, lock it down and grow when traffic grows.',
    },
  ],
  visual: {
    type: 'custom',
    title: 'From your laptop to production',
    caption: 'Local Development → GitHub → Testing → Docker Build → Cloud Deployment → Domain → HTTPS → Monitoring',
    component: 'docker-deploy',
  },
};

export default mod;
