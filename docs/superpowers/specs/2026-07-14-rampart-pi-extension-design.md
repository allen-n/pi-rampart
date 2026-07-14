# Rampart Pi Extension Design

## Goal

Build a lightweight Pi package that masks text sent to model providers using Rampart, while preserving normal Pi usability locally. The model sees stable placeholders such as `[GIVEN_NAME_1]`; the user and local tools continue to work with readable values whenever possible.

## Recommended behavior

Use **provider-masked, local-session-raw** behavior for v1:

- Mask provider-bound text immediately before each LLM call through Pi's `context` event.
- Reveal known placeholders in finalized assistant messages with `message_end`.
- Reveal placeholders in local tool-call arguments before tool execution so tools operate on local reality.
- Mask tool results again before they enter model context.
- Keep local Pi session history mostly normal/readable; this is not an at-rest redaction product.

## Architecture

The extension owns one Rampart `ChatGuard` per active Pi session. A small guard manager lazily creates the guard with default Node-friendly options (`device: "cpu"`) and rebuilds it on reset or session replacement. Pure message transformation helpers recursively walk Pi message/content/tool payload objects and apply either `protect()` or `reveal()` to string fields.

Pi hooks:

- `session_start`: initialize state and status.
- `context`: mask text-bearing context messages before provider calls.
- `message_end`: reveal placeholders in finalized assistant text.
- `tool_call`: reveal placeholders in tool arguments before local tool execution.
- commands: `/rampart-status`, `/rampart-toggle`, `/rampart-reset`.

## Scope

In scope:

- Text masking for user/assistant/tool/custom/bash messages.
- Recursive string-field masking/revealing in tool-call arguments.
- Lightweight README and AGENTS.md.
- Unit tests for transforms and guard manager behavior.
- A smoke test using Rampart heuristics for obvious PII.

Out of scope for v1:

- Strict local session at-rest masking.
- Image/audio masking.
- Provider-specific payload rewriting.
- Custom UI beyond simple status and notifications.
- Perfect privacy guarantees beyond Rampart's documented limitations.

## Configuration

Use environment variables first, keeping v1 simple:

- `PI_RAMPART_ENABLED=false` disables masking at startup.
- `PI_RAMPART_HEURISTICS_ONLY=true` skips model loading.
- `PI_RAMPART_MODEL=/path/or/model-id` overrides Rampart model.
- `PI_RAMPART_MIN_SCORE=0.4` adjusts model span threshold.
- `PI_RAMPART_KEEP_LABELS=CITY,STATE,ZIP_CODE` overrides keep labels.

Project config can be added later if needed.

## Error handling

Fail closed for provider masking when Rampart is enabled: if masking fails in `context`, replace text with an error marker rather than forwarding raw text. For local reveal in `message_end` or `tool_call`, fail open because revealing is usability-only and raw local values are already local.

Notify the user once if image content is present because Rampart only handles text.

## Testing

- Test recursive masking/revealing with fake async guards.
- Test unsupported image warning metadata is preserved.
- Test guard manager lazy initialization, toggle, reset, and option parsing.
- Add a Rampart heuristics smoke test that masks an SSN/email without downloading the NER model.

## Packaging

Package as a Pi package with:

- `package.json` containing `keywords: ["pi-package"]` and `pi.extensions: ["./src/index.ts"]`.
- Runtime dependencies: `@nationaldesignstudio/rampart`, `@huggingface/transformers`.
- Pi core packages as peer dependencies with `*` ranges.
