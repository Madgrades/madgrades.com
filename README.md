# madgrades.com

UW–Madison grade distributions by course, instructor and subject, back to
Fall 1996.

- `v2/` is the site at madgrades.com: Astro rendered on Node, reading
  [api-v2](https://github.com/Madgrades/api.madgrades.com). Start with
  [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and
  [docs/TESTING.md](docs/TESTING.md).
- `v1/` is the classic site (React), kept at classic.madgrades.com; see
  [v1/README.md](v1/README.md).

## Run v2 locally

```sh
cd v2
npm ci
cp .env.example .env   # then fill API_URL and SITE_KEY (docs/TESTING.md)
npm run dev            # http://localhost:4321
```

Checks: `npm run typecheck && npm run lint && npm test && npm run build && npm run budgets`.

Rules for contributors and coding agents are in [CLAUDE.md](CLAUDE.md) and
[CONTRIBUTING.md](CONTRIBUTING.md).
