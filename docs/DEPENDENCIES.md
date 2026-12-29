# Dependency maintenance

On October 3, 2026, the server audit reported 17 findings (13 high, two moderate,
two low) and the client audit reported 17 (12 high, three moderate, two low).
Refreshing the committed lockfiles and making the changes below reduced both
full dependency audits to zero findings.

## Changes that need context

- Node.js 22.12 or later is declared in `server/package.json` and 22.13 or later
  is declared in `client/package.json` (matching `eslint@10.15.0`'s
  `^20.19.0 || ^22.13.0 || >=24` engine requirement and the Node 22 CI jobs).
- `npm run dev` in the server uses `tsx watch src/server.ts`. Removing nodemon
  removes its chokidar/braces dependency chain. The [braces advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)
  lists no patched version. `tsx watch` restarts the process when imported
  modules change; restart manually after editing environment variables or the
  Prisma schema.
- Prisma CLI and client remain on version 6, with a minimum of 6.19.3. The
  application uses Prisma 6's built-in PostgreSQL engine and versioned
  migrations (`prisma migrate deploy`).
- A scoped npm override selects `deepmerge-ts` 8.0.2 and `effect` 3.22.5 only under `@prisma/config`.
  Prisma's config package still pins vulnerable `deepmerge-ts` 7.1.5 (tracked in [upstream issue 30052](https://github.com/prisma/orm/issues/30052)) and `effect` `<=3.22.0` (ReDoS advisory [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw)). The overrides do not select a new Prisma major version. Remove them when the selected Prisma 6 release uses patched dependencies, then repeat generation and the PostgreSQL workflow checks.
- Unused `@prisma/adapter-pg`, `pg` and native `bcrypt` dependencies were removed.
  The server uses Prisma 6's built-in PostgreSQL engine and `bcryptjs`; there are
  no imports of those removed packages in the application, seeds or tests.
- Other dependencies were refreshed within the existing manifest version
  ranges. Both lockfiles are committed so `npm ci` reproduces the selection.
- `eslint` (`^10.15.0`) and `@eslint/js` (`^10.0.1`) are upgraded to ESLint 10,
  removing the upstream ESLint 9 end-of-support warning, and
  `eslint-plugin-react-hooks` is unpinned from `7.0.1` to `^7.1.1`. All Hooks
  and ESLint 10 diagnostics across the client components are resolved with the
  existing lint rules enabled and zero npm audit findings.

## Recorded local checks

The refresh was checked on Windows with Node.js 26.8.1. CI uses Node.js 22.

| Check | Result |
|---|---|
| Clean installs and Prisma client generation | Passed |
| Server and client npm audits, including development dependencies | Zero findings |
| Existing API tests | 75 passed |
| Disposable PostgreSQL HTTP workflow | All 34 steps passed |
| Prisma config loading with the scoped override | Passed |
| Server watch startup, source-change restart and health responses | Passed |
| Client lint and production build | Passed |
| Manual browser check | Login, synthetic submission, detail timeline, admin closure and users table passed |

Bundle splitting was subsequently implemented in `client/vite.config.js`
(`manualChunks` for `react-vendor` and `leaflet-vendor`), and
`npm --prefix client run build` now completes with zero chunk-size warnings.

## Reproduce validation

From the repository root, with Node.js 22.13+ and Docker running:

```sh
npm --prefix server ci
npm --prefix client ci
npm --prefix server audit --audit-level=low
npm --prefix client audit --omit=dev --audit-level=low
npm --prefix server run typecheck
npm --prefix server run build
npm --prefix server test
npm --prefix server run demo:verify
npm --prefix client run lint
npm --prefix client test
npm --prefix client run build
```

The server dependency gate includes development dependencies, while the client
CI gate audits production dependencies (`--omit=dev`); both fail on advisories
of any severity (`--audit-level=low`). You can also run
`npm --prefix client audit --audit-level=low` locally to check client
development dependencies. The workflow verifier creates and removes a fresh
PostgreSQL container, so it does not require a developer database or provider
credentials. It exercises versioned migrations (`prisma migrate deploy`),
seeding, password authentication, report permissions, the five report lifecycle
states and activity history through the real API.

These checks cover the installed dependency tree and the synthetic workflow.
They do not prove the hosted deployment, live provider integrations or the
absence of vulnerabilities beyond the npm advisory database.

## Client `picomatch` ReDoS advisory chain (GHSA-fc5q-39xc-vjpf)

CI `client-build` previously failed at `npm audit --audit-level=low` due to
`picomatch` advisory `GHSA-fc5q-39xc-vjpf` (CVE-2026-112366, ReDoS in
`analyzeRepeatedExtglob` in `lib/parse.js`, affecting `picomatch <= 4.0.7`).

### Dependency path in `client/`

Inspected via `client/package.json` and `client/package-lock.json`:

- `client` (`devDependencies`): `"vite": "^7.3.7"`
- `node_modules/vite` (`7.3.7`, `dev: true`): depends directly on
  `"picomatch": "^4.0.3"`, `"tinyglobby": "^0.2.15"`, and `"fdir": "^6.5.0"`
- `node_modules/tinyglobby` (`0.2.17`, `dev: true`): depends on
  `"fdir": "^6.5.0"` and `"picomatch": "^4.0.4"`
- `node_modules/fdir` (`6.5.0`, `dev: true`): declares optional
  `peerDependencies` `"picomatch": "^3 || ^4"`
- `node_modules/picomatch` (`4.0.7`, `dev: true`): single resolved version in
  `client/package-lock.json`

All packages in this chain are marked `dev: true` (build-time tooling only, not
bundled into the browser runtime).

### Current status (2026-11-24)

- `picomatch` `latest` on npm is `4.0.7` (no patched `> 4.0.7` release
  published upstream).
- `npm --prefix client audit --audit-level=low`,
  `npm --prefix client audit --package-lock-only --audit-level=low`, and
  `npm --prefix client audit --omit=dev --audit-level=low` all report
  `found 0 vulnerabilities` against the npm audit registry.
- `.github/workflows/application-checks.yml` (`client-build` job) runs
  `npm audit --omit=dev --audit-level=low`, which excludes `dev: true`
  dependencies such as `vite`, `tinyglobby`, `fdir`, and `picomatch`.

### Remediation options and trade-offs

1. **Minimal `overrides` + lockfile refresh once a patched `picomatch` ships (recommended if the advisory reappears)**:
   - Add `"picomatch": "^4.0.8"` (or the first patched version) under
     `overrides` in `client/package.json` and refresh `client/package-lock.json`.
   - Keeps `vite` on `7.3.x` with minimal blast radius and no bundler
     migration risk. Remove the override once `vite` and `tinyglobby` pull the
     patched version naturally.
2. **Upgrading `vite` (`7.3.7` to `8.3.8`)**:
   - Not recommended solely for `picomatch`. `vite@8.3.8` still depends on
     `"picomatch": "^4.0.7"` and `"tinyglobby": "^0.2.17"`, so a major upgrade
     does not eliminate `picomatch` and introduces Vite 8 breaking changes
     (Rolldown bundler and `lightningcss` migration).
3. **No speculative override while `picomatch` `latest` is `4.0.7` and `npm audit` is clean**:
   - Since `client/package-lock.json` already resolves `picomatch@4.0.7` and
     `npm --prefix client audit --audit-level=low` reports 0 vulnerabilities,
     the next Phase 1 task should verify `npm --prefix client ci`,
     `npm --prefix client audit --audit-level=low`,
     `npm --prefix client run build`, and `npm --prefix client test` cleanly
     without forcing an unnecessary `vite` major upgrade.
