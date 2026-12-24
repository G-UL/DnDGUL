# Contributing

Start with the [development guide](docs/DEVELOPMENT.md). Docker Compose is
the recommended environment. Native development uses the same npm scripts.

## Before opening a pull request

1. Use a feature branch and keep each commit focused on one change.
2. Link behavior changes to the [requirements](docs/REQUIREMENTS.md).
   Add a failing regression test for a bug before fixing it.
3. Run `npm run check` and then `node tools/check-pack.mjs` from the root.
   In Docker, prefix each command with `docker compose exec dev`.
4. Run `docker compose run --build --rm e2e` or the native browser suite
   for changes affecting browser behavior, examples or browser tooling.
5. Document public API changes and report the checks run and any skipped checks.

## Project conventions

- Keep core independent of frameworks and browser globals. Put shared
  browser behavior in DOM and framework bindings in the relevant adapter.
- Use `<` or `<=` for ordering comparisons. For example, write `0 < count`.
- Follow the surrounding formatting. Review changes after running Prettier.
- Keep generated files, credentials and browser reports out of commits.
  Commit the root lockfile with dependency changes.
- Preserve original MIT notices and update [NOTICE.md](NOTICE.md) when
  adapting upstream code. Review third-party demo asset licenses before reuse.
- Avoid posting vulnerability details in public issues. Contact the maintainer
  privately once a reporting channel is available.
