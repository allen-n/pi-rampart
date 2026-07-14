# pi-rampart-guard

A lightweight [pi](https://pi.dev) extension that uses [Rampart](https://github.com/nationaldesignstudio/rampart) to mask text before it is sent to the selected model provider.

The goal is practical harm reduction: the model sees stable placeholders like `[GIVEN_NAME_1]` and `[SSN_1]`, while local Pi usage stays readable and useful.

## What it does

- Masks provider-bound text in Pi's model context.
- Reveals known placeholders in finalized assistant replies.
- Reveals placeholders in local tool-call arguments before tools run.
- Masks tool results again before they are sent back to the model.

By default, local Pi session history remains normal/readable. This extension is **not** strict at-rest redaction for Pi session files.

## Install / try locally

From this repo:

```bash
npm install
pi -e ./src/index.ts
```

As a Pi package later:

```bash
pi install git:github.com/<you>/pi-rampart-guard
```

## Configuration

Environment variables:

| Variable | Default | Meaning |
| --- | --- | --- |
| `PI_RAMPART_ENABLED` | `true` | Set to `false` to start disabled. |
| `PI_RAMPART_HEURISTICS_ONLY` | `false` | Skip Rampart's NER model and use deterministic detectors only. |
| `PI_RAMPART_MODEL` | Rampart default | Hugging Face model id or local ONNX model directory. |
| `PI_RAMPART_MIN_SCORE` | Rampart default | Minimum model confidence. |
| `PI_RAMPART_KEEP_LABELS` | Rampart default | Comma-separated labels to preserve, e.g. `CITY,STATE,ZIP_CODE`. |

Commands inside Pi:

- `/rampart-status` — show current status.
- `/rampart-toggle` — enable or disable masking.
- `/rampart-reset` — reset the current placeholder table.
- `/rampart-clean-cache` — remove this extension's Rampart/Hugging Face model cache.

## Model cache and uninstall

Pi does not currently document package uninstall hooks for extensions, so this package cannot automatically clean downloaded model files when you run `pi remove` / `pi uninstall`.

To keep cleanup predictable, the extension configures Transformers.js to use an extension-owned cache directory:

```txt
~/.pi/agent/rampart-cache/
```

Before or after uninstalling the package, clean it with either:

```txt
/rampart-clean-cache
```

inside Pi, or manually from your shell:

```bash
rm -rf ~/.pi/agent/rampart-cache
```

## Limitations

Rampart is harm reduction, not a perfect privacy boundary. Its own documentation calls out important gaps, including non-Latin scripts, adversarial attempts to smuggle PII, indirect identifiers, and non-text inputs. Images are left unchanged by this extension.

If you need strict local at-rest privacy, do not rely on the default behavior here; design a stricter session-storage workflow first.
