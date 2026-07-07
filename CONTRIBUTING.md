# Contributing to ole2-reader

Thanks for taking the time to contribute! This is a small, focused library, and
that focus is a feature — so please read this before opening a large PR.

## Project scope

`ole2-reader` reads the **OLE2 / Compound File Binary container** — listing its
storages and streams and returning a stream's raw bytes — with **zero runtime
dependencies**. In scope:

- Correct, robust container parsing (header, FAT/mini-FAT, directory, streams).
- Better error messages, edge-case handling, and real-world compatibility.
- Docs, tests, and tooling.

Out of scope (for now):

- Writing / modifying compound files.
- Decoding the _format inside_ a stream — that belongs in a format-specific
  reader built on top (e.g. [`xls-reader`](https://github.com/zanlucathiago/xls-reader)
  for `.xls`).

If you want something out of scope, open an issue first so we can discuss it
before you write code.

## Development setup

We use [pnpm](https://pnpm.io) (see `packageManager` in `package.json`) and
Node `>=18` (CI runs on 22).

```bash
git clone https://github.com/zanlucathiago/ole2-reader.git
cd ole2-reader
pnpm install
```

Common tasks:

```bash
pnpm test          # run the test suite once
pnpm test:watch    # watch mode
pnpm coverage      # test suite with a coverage report
pnpm typecheck     # tsc --noEmit
pnpm lint          # eslint
pnpm format        # prettier --write .
pnpm build         # bundle to dist/ with tsdown
```

Before pushing, make sure `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
all pass — that's exactly what CI runs.

## Coding conventions

- **TypeScript, explicit types.** No `any`. Public functions get a docstring
  with intent and a short example.
- **Small units.** Functions stay short and do one thing; files stay focused on
  one responsibility. Mirror the existing `src/cfb` layout.
- **Comments explain _why_,** not what — especially the OLE2/CFB quirks, which
  are easy to get wrong. When a line exists because of a spec detail, cite
  `[MS-CFB]`.
- **Errors name the offending value** and the expected shape, and are thrown as
  `Ole2Error` so callers can branch on them.
- Formatting is handled by Prettier; don't hand-format.

## Tests

- Every new function gets a test; every bug fix gets a regression test.
- Tests must be fast, independent, and self-validating (they run with
  `pnpm test`).
- Prefer unit tests against a focused helper. For end-to-end coverage, add a
  small synthetic fixture and document how it was generated (see
  `test/fixtures/README.md`) — please **do not** commit real, proprietary
  documents.

## Changesets (for maintainers and contributors)

We version and publish with [Changesets](https://github.com/changesets/changesets).
If your change affects the published package (a fix, feature, or breaking
change), add a changeset in the same PR:

```bash
pnpm changeset
```

Pick the bump type (patch/minor/major) and write a one-line, user-facing summary.
Commit the generated file under `.changeset/`. Docs-only or CI-only changes
don't need one.

## Submitting a pull request

1. Fork and create a branch off `main`.
2. Make your change with tests and (if user-facing) a changeset.
3. Ensure the full check suite passes locally.
4. Open the PR using the template; link any related issue.

By contributing you agree that your contributions are licensed under the
project's [MIT License](./LICENSE).
