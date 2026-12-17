## Git Workflow

- Never commit directly to `main`. Before making any change, create a branch: `git checkout -b <type>/<short-description>` (e.g. `feat/review-queue`, `fix/date-parsing`).
- Commit your work on that branch, push it, and open a pull request into `main` instead of pushing straight to `main`.
- If you find yourself on `main` with pending changes, create and switch to a branch first, then commit there.
- One branch/PR per task keeps history reviewable and lets the team see what's shipped vs. still in progress.

## Before You Finish

- Run `npm run verify` and make it pass. It checks comments, question data, the build, links, secrets and the simulacro in a real browser.
- Look at the screenshots it saves in `evidencia/` when the change is visible, and say in the PR what you checked. If something could not be verified, say so.
- Read `INVARIANTS.md`. Never weaken a test, raise a limit or silence a check to get a change through: find the cause or ask.
- Before opening a PR, run `/code-review` in a fresh session or subagent and have it check the diff against `INVARIANTS.md`.
- Update `FEATURES.md` when you add or change a feature.

## Code

- No comments in code. Use a clearer name, a smaller function or a test. When you edit a file with old comments, remove them and run `npm run check:comments -- --actualizar`.
- Everything the browser receives is public. Never put a key in the code, in any form.
- When you are corrected, prevent the mistake in this order: change the design, add a check, and only then add a line here.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
