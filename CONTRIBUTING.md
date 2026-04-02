# Contributing to HandTracking Dynamic Frame

Thank you for contributing.

## Quick Start

1. Fork this repository.
2. Clone your fork.
3. Create a branch from main:
   - feature work: `feat/short-description`
   - fixes: `fix/short-description`
4. Install dependencies:

```bash
npm install
```

5. Run locally:

```bash
npm run dev
```

## Development Guidelines

- Keep changes focused and small.
- Follow existing TypeScript and React patterns.
- Keep webcam and hand-tracking behavior stable.
- Avoid unrelated formatting-only changes.

## Before Opening a PR

Run these commands and ensure they pass:

```bash
npm run lint
npm run build
```

## Pull Request Checklist

- [ ] Branch is up to date with `main`
- [ ] App runs locally
- [ ] No TypeScript build errors
- [ ] README updated if behavior changed
- [ ] Screenshots or gif added for visual changes

## Commit Message Style

Use clear, short messages, for example:

- `feat: add clap cooldown visual debug`
- `fix: stabilize video texture initialization`
- `docs: update setup steps`

## Reporting Bugs

Include:

- OS and browser
- Steps to reproduce
- Expected behavior
- Actual behavior
- Console errors

## Feature Requests

Open an issue with:

- Problem statement
- Proposed solution
- Any tradeoffs

## Code of Conduct

Be respectful and constructive in reviews and discussions.
