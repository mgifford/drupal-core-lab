# Manual test logs for #3642299

Put a person's test results here, one folder or file per session. The viewer's **Download log** button writes a JSON file
with the environment the person actually tested in (browser, colour scheme, forced colours, viewport, theme, patches); save it
here with a dated name, for example `2026-12-02-keyboard-chromium.json`.

Then run:

```bash
node scripts/coverage.mjs 3642299
```

The coverage ledger reads this folder and turns a manual row from "NOT TESTED" into a recorded result. Without a file here, the
manual rows stay gaps, which is the honest state.

## What to record

- Which guides were followed: [`../MANUAL-KEYBOARD.md`](../MANUAL-KEYBOARD.md),
  [`../MANUAL-AT.md`](../MANUAL-AT.md).
- Which frame (Before or After) each observation came from, and the theme it rendered in.
- What the person pressed or heard, what they expected and what happened.
- Whether it blocked the task ("I could not choose an option and submit"), separately from cosmetic notes.

## What must not go here

No one-time login links, no passwords, no tokens, and no personal data copied out of the test site. The logs are committed to
this repository.
