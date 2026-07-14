# Agent guidance

This repo builds a lightweight Pi extension that masks provider-bound model context with Rampart.

Keep changes small and test-first:

- Write failing Vitest tests before production TypeScript changes.
- Keep the README human-readable and lightweight.
- Preserve the default behavior: provider-masked, local-session-readable.
- Do not add strict at-rest session redaction unless explicitly requested.
- Treat Rampart as harm reduction, not a perfect privacy guarantee.
- Run `npm run check` before claiming completion.

Useful commands:

```bash
npm test
npm run typecheck
npm run check
```
