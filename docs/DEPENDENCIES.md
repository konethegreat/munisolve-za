# Dependency maintenance

On October 3, 2026, the server audit reported 17 findings (13 high, two moderate,
two low) and the client audit reported 17 (12 high, three moderate, two low).
Refreshing the committed lockfiles and making the changes below reduced both
full dependency audits to zero findings.

## Changes that need context

- Node.js 22.12 or later is declared in both manifests, matching the documented
  runtime and the Node 22 CI jobs.
- `npm run dev` in the server uses `tsx watch src/server.ts`. Removing nodemon
  removes its chokidar/braces dependency chain. The [braces advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)
  lists no patched version. `tsx watch` restarts the process when imported
  modules change; restart manually after editing environment variables or the
  Prisma schema.
- Prisma CLI and client remain on version 6, with a minimum of 6.19.3. The
  application continues to use its existing Prisma client and `prisma db push`.
- A scoped npm override selects `deepmerge-ts` 8.0.2 only under `@prisma/config`.
  Prisma's config package still pins vulnerable 7.1.5; the [upstream issue](https://github.com/prisma/orm/issues/30052)
  tracks replacing that dependency. The override does not select a new Prisma
  major version. Remove it when the selected Prisma 6 release uses a patched
  dependency, then repeat generation and the PostgreSQL workflow checks.
- Unused `@prisma/adapter-pg`, `pg` and native `bcrypt` dependencies were removed.
  The server uses Prisma 6's built-in PostgreSQL engine and `bcryptjs`; there are
  no imports of those removed packages in the application, seeds or tests.
- Other dependencies were refreshed within the existing manifest version
  ranges. Both lockfiles are committed so `npm ci` reproduces the selection.
- The React Hooks lint plugin stays at the existing 7.0.1 release, now pinned.
  Its 7.1.1 update adds diagnostics on existing effect patterns in six components;
  that component refactor is separate from this dependency security change.
  The existing lint rules remain enabled, and the refreshed dependency tree for
  7.0.1 has no npm audit findings. ESLint 9 remains in use and emits an upstream
  end-of-support warning; an ESLint 10 migration is a subsequent tooling task.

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

The client build still warns about its main bundle exceeding 500 kB. The Hooks
lint refactor, ESLint support migration and bundle splitting are recorded as
follow-up work rather than silently relaxing the existing checks.

## Reproduce validation

From the repository root, with Node.js 22.12+ and Docker running:

```sh
npm --prefix server ci
npm --prefix client ci
npm --prefix server audit --audit-level=low
npm --prefix client audit --audit-level=low
npm --prefix server test
npm --prefix server run demo:verify
npm --prefix client run lint
npm --prefix client run build
```

The dependency gates include development dependencies and fail on advisories of
any severity. The workflow verifier creates and removes a fresh PostgreSQL
container, so it does not require a developer database or provider credentials.
It exercises schema push, seeding, password authentication, report permissions,
the five report lifecycle states and activity history through the real API.

These checks cover the installed dependency tree and the synthetic workflow.
They do not prove the hosted deployment, live provider integrations or the
absence of vulnerabilities beyond the npm advisory database.

## Client `picomatch` ReDoS advisory chain (`fdir` -> `tinyglobby` -> `vite`)

In GitHub Actions run `44141150052` (2026-11-17), the `client-build` job failed at
`npm audit --audit-level=low` with 4 high-severity findings for
[GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)
(`picomatch vulnerable to ReDoS through single-branch repeated extglobs`).

### Dependency path in `client/`

`client/package.json` declares `vite` (`^7.3.7`) in `devDependencies`. In
`client/package-lock.json`, the transitive chain resolves to a single hoisted
`picomatch` instance:

- `vite@7.3.7` (`dev`) depends on `fdir` (`^6.5.0`), `tinyglobby` (`^0.2.15`),
  and `picomatch` (`^4.0.3`).
- `tinyglobby@0.2.17` (`dev`) depends on `fdir` (`^6.5.0`) and `picomatch`
  (`^4.0.4`).
- `fdir@6.5.0` (`dev`) declares `peerDependencies` on `picomatch` (`^3 || ^4`).
- `picomatch@4.0.7` (`dev`) is the hoisted version in `client/package-lock.json`.

During the 2026-11-17 CI run, the advisory matched `picomatch *` with no patched
version published yet, so `npm audit fix --force` proposed a breaking downgrade
to `vite@6.2.7`. As of 2026-11-24, `picomatch@4.0.7`, `tinyglobby@0.2.17`, and
`fdir@6.5.0` are all at their latest npm releases, and
`npm --prefix client audit --audit-level=low` (as well as `--package-lock-only`
and `--omit=dev`) reports 0 vulnerabilities against the current lockfile.

### Remediation options and compatibility risks

1. **Keep `vite@7.3.7` and verify the existing lockfile (recommended)**:
   Because `client/package-lock.json` already pins `picomatch@4.0.7` and
   `npm audit --audit-level=low` now returns 0 findings, the next task can
   verify `npm --prefix client ci`, `npm --prefix client audit --audit-level=low`,
   `npm --prefix client run build`, and `npm --prefix client test` without
   changing major bundler versions. Compatibility risk is minimal.
2. **Apply a `picomatch` entry in `client/package.json` `overrides`**:
   If a future advisory requires a newer `4.x` patch (for example `>=4.0.8`),
   add `"picomatch": "^4.0.7"` (or the patched `4.x` floor) to the existing
   `overrides` block in `client/package.json` (alongside `minimatch` and
   `zod`) and refresh `client/package-lock.json`. Compatibility risk is low as
   long as the override stays within `4.x` (matching `vite`, `tinyglobby`, and
   `fdir` ranges). Remove the override once upstream ranges adopt the patched
   floor.
3. **Upgrade `vite` to `8.x` (currently `8.3.8`)**:
   `vite@8.3.8` depends directly on `picomatch@^4.0.7` and `tinyglobby@^0.2.17`,
   but switches the bundler from Rollup/esbuild to `rolldown` (`~1.2.18`) and
   `lightningcss` (`^1.33.0`). Compatibility risk is high (requires validating
   `@vitejs/plugin-react`, `vite.config.js`, and CSS/build behavior) and is
   unnecessary for resolving `picomatch`.
4. **Downgrade `vite` to `6.2.7` (`npm audit fix --force`, not recommended)**:
   A breaking major downgrade that conflicts with `@vitejs/plugin-react@^5.1.1`
   and reintroduces older Vite 6 issues.
