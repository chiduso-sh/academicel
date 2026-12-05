# 0002 · Declare the packages master already imports

**PR:** [#2](https://github.com/chiduso-sh/academicel/pull/2), fix for the failing Vercel build · **Date:** 2026-12-05

## The problem

Every Vercel deploy from `master` fails, including the preview for the docs PR (#1). The first commit's code imports eleven packages that its `package.json` never lists: `framer-motion`, `lucide-react`, `zustand`, `clsx`, `tailwind-merge`, `class-variance-authority`, and five `@radix-ui/*` primitives. On your machine they were installed by hand and only your uncommitted `package.json` mentions them, so `npm run dev` worked locally while a clean install (which is what Vercel does) could not resolve them.

## What changes for you

- `master` builds from a clean checkout, so Vercel previews go green again.
- Once this merges, PR #1 (docs) passes after `master` is merged into it.
- Nothing in the app changes: the code is untouched, only `package.json` and `package-lock.json`.

## Decisions and why

- **Separate PR, not part of the docs PR.** A docs PR should only change docs; mixing in a dependency fix would hide it from review.
- **Only declare what the code imports today.** The list came from scanning every `import` under `src/`. That includes `@radix-ui/react-tabs` and `@radix-ui/react-tooltip`, which only dead files (`components/ui/tabs.tsx`, `tooltip.tsx`) use; TypeScript checks those files during `next build`, so they must resolve. Deleting the dead files is Phase 0 work.
- **No upgrades here.** `next` stays on 16.2.6. The Next 16.5 upgrade, the critical advisory fix and dependency pruning belong to Phase 0 PR 0.1, which has its own article and review. Each package stays on the major version your uncommitted `package.json` used; npm installed the newest release of that major and wrote it as the range.
- **Your uncommitted `package.json` and `.gitignore` edits are left alone.** This branch was cut from `master` in a separate worktree, so nothing in your working folder moved.

## How it works

`package.json` is the list of what a project needs, and `package-lock.json` pins the exact versions. A clean install (`npm ci`, like Vercel runs) installs exactly the lockfile and nothing else. In React terms, it's like importing a component that exists in your local `node_modules` because you once ran `npm install` by hand, but never adding it to `package.json`: your dev server is happy, CI isn't.

## Tests

- `npm ci` and `next build` in a clean checkout of `master` failed with "Module not found" for each of these packages (reproduced locally).
- With this change, `next build` in a clean checkout compiles, passes TypeScript and prerenders every route.
- There are no unit tests in the repo yet (the Vitest baseline arrives in Phase 0).

## Not in this PR

- The Next 16.5 upgrade and the `npm audit` findings (critical advisory in `next@16.2.6`).
- Removing unused packages and dead UI files.
- Lint fixes.
