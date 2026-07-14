# Rampart Pi Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Pi package extension that uses Rampart to mask provider-bound model context while preserving readable local Pi usage.

**Architecture:** A Pi extension wires session lifecycle, context masking, assistant reveal, and tool-argument reveal hooks to a per-session Rampart guard manager. Pure transform helpers recursively process Pi-like message objects and tool arguments so behavior is testable without running Pi.

**Tech Stack:** TypeScript ESM, Vitest, Pi extension API, `@nationaldesignstudio/rampart`, `@huggingface/transformers`.

---

## File Structure

- Create `package.json`: package metadata, scripts, Pi package manifest, dependencies.
- Create `tsconfig.json`: TypeScript config for source and tests.
- Create `vitest.config.ts`: Vitest config.
- Create `README.md`: lightweight human-readable usage and limitations.
- Create `AGENTS.md`: lightweight agent guidance.
- Create `src/config.ts`: environment parsing and Rampart options.
- Create `src/guard-manager.ts`: lazy guard creation, toggle/reset/status.
- Create `src/transform.ts`: pure recursive mask/reveal helpers for messages and values.
- Create `src/index.ts`: Pi extension entrypoint and event handlers.
- Create `tests/config.test.ts`: config tests.
- Create `tests/guard-manager.test.ts`: guard manager tests.
- Create `tests/transform.test.ts`: transform tests.
- Create `tests/rampart-smoke.test.ts`: real Rampart heuristics smoke test.

## Task 1: Project metadata and docs

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `README.md`
- Create: `AGENTS.md`

- [ ] **Step 1: Write metadata and docs**

Create package metadata with scripts `test`, `typecheck`, and `check`; a Pi manifest pointing at `./src/index.ts`; dependencies `@nationaldesignstudio/rampart` and `@huggingface/transformers`; peer deps for Pi packages.

- [ ] **Step 2: Run install**

Run: `npm install`
Expected: dependencies install and `package-lock.json` is created.

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts README.md AGENTS.md
git commit -m "chore: scaffold rampart pi package"
```

## Task 2: Config parsing with TDD

**Files:**
- Create: `tests/config.test.ts`
- Create: `src/config.ts`

- [ ] **Step 1: Write failing tests**

Tests cover defaults, booleans, numeric min score, model string, and keep label splitting.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test -- tests/config.test.ts --run`
Expected: FAIL because `src/config.ts` does not exist.

- [ ] **Step 3: Implement config parser**

Implement `readConfig(env = process.env)` returning `{ enabled, guardOptions }`.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test -- tests/config.test.ts --run`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/config.ts tests/config.test.ts
git commit -m "feat: parse rampart extension config"
```

## Task 3: Transform helpers with TDD

**Files:**
- Create: `tests/transform.test.ts`
- Create: `src/transform.ts`

- [ ] **Step 1: Write failing tests**

Tests cover string masking, nested arrays/objects, Pi text content blocks, tool-call arguments, image preservation, and non-string primitive preservation.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test -- tests/transform.test.ts --run`
Expected: FAIL because `src/transform.ts` does not exist.

- [ ] **Step 3: Implement transform helpers**

Implement `maskValue`, `revealValue`, `maskMessages`, `revealAssistantMessage`, and `hasImageContent` using a minimal guard interface.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test -- tests/transform.test.ts --run`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/transform.ts tests/transform.test.ts
git commit -m "feat: transform pi messages through rampart"
```

## Task 4: Guard manager with TDD

**Files:**
- Create: `tests/guard-manager.test.ts`
- Create: `src/guard-manager.ts`

- [ ] **Step 1: Write failing tests**

Tests cover lazy creation, no creation while disabled, toggle on/off, reset forcing a new guard, status fields, and in-flight creation reuse.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test -- tests/guard-manager.test.ts --run`
Expected: FAIL because `src/guard-manager.ts` does not exist.

- [ ] **Step 3: Implement guard manager**

Implement a factory-injected `RampartGuardManager` with `getGuard`, `setEnabled`, `reset`, and `status`.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test -- tests/guard-manager.test.ts --run`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/guard-manager.ts tests/guard-manager.test.ts
git commit -m "feat: manage rampart guards per session"
```

## Task 5: Real Rampart smoke test with TDD

**Files:**
- Create: `tests/rampart-smoke.test.ts`

- [ ] **Step 1: Write failing smoke test**

Test `createGuard({ heuristicsOnly: true })` masks an SSN/email and reveals a placeholdered reply.

- [ ] **Step 2: Run test to verify RED or dependency readiness**

Run: `npm test -- tests/rampart-smoke.test.ts --run`
Expected before implementation: FAIL only if dependencies are not installed; after Task 1 deps should be available and behavior should pass.

- [ ] **Step 3: Adjust only test imports if needed**

Use public `@nationaldesignstudio/rampart` API only.

- [ ] **Step 4: Run test to verify GREEN**

Run: `npm test -- tests/rampart-smoke.test.ts --run`
Expected: PASS without model download because `heuristicsOnly: true`.

- [ ] **Step 5: Commit**

```bash
git add tests/rampart-smoke.test.ts
git commit -m "test: verify rampart heuristics smoke path"
```

## Task 6: Pi extension entrypoint with TDD-oriented checks

**Files:**
- Create: `src/index.ts`
- Modify: tests as needed if a pure registration helper is extracted.

- [ ] **Step 1: Write failing extension registration test if practical**

Use a small fake Pi object to assert the extension registers `session_start`, `context`, `message_end`, `tool_call`, and three commands. If Pi types are too broad, test an exported `registerRampartExtension(pi, deps)` helper.

- [ ] **Step 2: Run test to verify RED**

Run: `npm test -- tests/index.test.ts --run`
Expected: FAIL because entrypoint/helper does not exist.

- [ ] **Step 3: Implement entrypoint**

Wire hooks to config, guard manager, transform helpers, status notifications, and commands.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test -- tests/index.test.ts --run`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/index.ts tests/index.test.ts
git commit -m "feat: register rampart pi extension hooks"
```

## Task 7: Full verification and docs polish

**Files:**
- Modify: `README.md`, `AGENTS.md` if tests reveal setup details.

- [ ] **Step 1: Run full checks**

Run: `npm run check`
Expected: typecheck and tests pass.

- [ ] **Step 2: Run git status**

Run: `git status --short`
Expected: clean or only intentional doc edits.

- [ ] **Step 3: Commit final docs polish if needed**

```bash
git add README.md AGENTS.md
git commit -m "docs: clarify rampart extension usage"
```
