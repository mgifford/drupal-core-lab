# tools/playwright: scripted, replayable walkthroughs

Complements the live viewer (`tools/compare`): a person drives the viewer; these scripts replay the
same steps with **trusted input** (Playwright clicks and key presses), run axe-core at the key
moments, record what assistive technology would be given, and write the result to
`reports/issues/<nid>/`. Local development only.

## Install (once)
    cd tools/playwright
    npm ci
    npx playwright install chromium        # large download (the browser)

`npm ci` installs exactly `package-lock.json`. `node_modules` is never committed. In a secondary git worktree, reuse the primary
checkout's tree instead (`node scripts/deps.mjs link`, from the lab root). `node scripts/deps.mjs check --for=browser` says whether
everything a browser run needs resolves here, Chromium included.

## Run (both DDEV sites must be running; see ../compare/README.md)
    node tools/playwright/walkthrough.mjs 3619127-pinned     # steps 6 to 10, mouse and keyboard-only, axe at each stage
    node tools/playwright/screenreader.mjs <slug> --path=/node/add/page --selector=.js-form-item-title-0-value   # steps with the Guidepup virtual screen reader, both sides
    node tools/playwright/tree-diff.mjs 3619154              # any issue: accessibility tree, ARIA and speech of each page, Before vs After

Login uses the one-time link from `ddev drupal login`, not a typed password.

| Script | Output | What it shows |
|---|---|---|
| `walkthrough.mjs` | `reports/issues/<nid>/playwright/<time>/SUMMARY.md`, `results.json`, screenshots | Old version fails the fix checks, new passes; regression checks unchanged; axe counts; the field's accessibility tree. Exit code 2 if anything is not as expected. |
| `frameload.mjs` | prints load times | How long both viewer frames take to load over N reloads in a real browser. Run it when frames sometimes do not load (see `../../docs/FRAME-LOADING-2026-10-01.md`). |
| `screenreader.mjs` | `reports/issues/<nid>/screenreader/<time>-<env>/STEPS.md`, `steps-before.log`, `steps-after.log`, `steps.diff`, `SUMMARY.md`, `results.json` | Steps of page loads and clicks (`--path`, then each `--click`), each followed on both sides by focus, announcements and what `@guidepup/virtual-screen-reader` reads for `--selector`. Options take `=`. |
| `screenreader-3619127.mjs` | `reports/issues/3619127/screenreader/<time>/` | The older version for the URL alias field only, kept so that issue can be reproduced. |
| `tree-diff.mjs` | `reports/issues/<nid>/tree-diff/<slug>/SUMMARY.md` and a `.diff` per page and view | For any variant: Chromium's accessibility tree, ARIA after JavaScript (ID references looked up) and Guidepup's speech through the whole page, Before vs After, each page as it loads. `lib/tree-capture.mjs` reads them, `lib/tree-format.mjs` writes them. See `../../docs/ACCESSIBILITY-TREE-DIFF.md`. |

`flow.mjs` holds the shared steps. The selectors are specific to #3619127; copy and adapt for another issue.

## Writing an evaluator for a new issue (`evaluate-<nid>.mjs`)
Build it on `lib/lab-run.mjs`; `evaluate-3618230.mjs` is the example. The library gives every run, without the issue script asking:
- **context** per side: PHP, Drupal, profile, default and admin theme, enabled modules, languages (`lib/site-context.php`, piped
  into the container, read-only), and the theme that rendered every page loaded;
- **AJAX**: every Drupal AJAX response, its commands summarised in the results, raw in `ajax-before.json` / `ajax-after.json`;
- **speech**: every `Drupal.announce()` call and every text change inside a live region (`role` alert/status/log, `aria-live`);
- **changes after input**: after each real click, key press or typing, the text that appeared or changed and how a screen reader
  user learns of it; **silent** ones (nothing announces them) are listed Before vs After (`lib/recorder.mjs`, `../../docs/SILENT-CHANGES.md`);
- `axeScan()` with the violations kept (so `scripts/findings.mjs from-run` can harvest them), JavaScript errors, and
  `writeRun()`, which refuses a `results.json` without verdict, context, AJAX or speech (`lib/run-schema.mjs`).
The issue script supplies only its steps and its checks. `--out=<dir>` sends a trial run elsewhere (used by `scripts/selftest.mjs --live`).

`--observe` (with `evaluate-3619127.mjs`, or any evaluator that passes `run.observe` into `openSide`) adds a W3C
`traceparent` to same-origin document/XHR/fetch requests and writes `observability-<side>.json` next to `results.json`;
`--playwright-trace` also records a browser trace zip. Both are off by default. Collect the server side with
`node tools/observability/cli.mjs collect <slug> --run <run folder>`; see `../../docs/observability/README.md`.
`viewer-layout.mjs`, `viewer-handoff.mjs` and `viewer-find.mjs` are standalone viewer regressions (layout, toolbar/handoff, and
comparison search/status/order with an axe scan of the filter region); they need no DDEV. `viewer-execution.mjs [--live]` checks
the resulting viewer/static section with axe in light, dark, forced-colours, reduced-motion and 320 px contexts. `resource-dashboard.mjs` does the same for the resource usage page in `cloud/`, including the native filters
and the focusable table regions.

## Playwright MCP
`@playwright/mcp` is installed here, and `../../.mcp.json` registers it for this project only
(it does not touch your global Claude settings). Start Claude Code from the lab root and approve the
`playwright` server when asked. It lets an agent drive a browser step by step and describe what it
sees, which is useful for documenting a new walkthrough before turning it into a script like the ones above.

See `../../docs/TESTING-TOOLS.md` for how this fits with axe-core, the viewer and Accessibility Insights.

## Steps to Reproduce, logged on both sides
Write each step as `await rec.step('<n>', '<what is done>', async (page) => { ... }, { read: '<css>' })`, numbered as in the issue's
REPRODUCE.md and the same on both sides. After each step the lab records where focus is, what was announced during the step, and what the
Guidepup virtual screen reader reads for `read` (default: the dialog, form or landmark around the focus). `writeRun()` then adds `STEPS.md`
(an overview, then each step's differences), `steps-before.log`, `steps-after.log` (dates and times masked) and `steps.diff`;
`stepsOverview(results)` is the table for the summary. The reader reads a copy of the page, so it does not move focus or close what is
open. A step that fails is logged, then the script stops.

## Limits
- The virtual screen reader documents semantics (name, role, state, description) on a DOM snapshot with no
  layout engine. It is **not** VoiceOver or NVDA. It is evidence, not enough on its own: a person's manual review is
  always better (owner, 2026-10-19, replacing the 2026-10-01 decision that it was enough). Real VoiceOver via Guidepup
  would need system permissions that only the user can grant.
- Set the global `Element` to jsdom's (`globalThis.Element = dom.window.Element`) before `virtual.start()`. html-aria,
  which gives Guidepup its roles, checks `instanceof Element` against the global; without it every `<input>` is announced
  as "textbox". `label-3587661.mjs` and `lib/virtual-sr.mjs` do this; the older scripts do not yet (`AI-LEARNING.md`, 2026-10-19).
- Automated checks find a subset of problems and are a DRAFT until a person has tested with a keyboard
  and a screen reader.

## evaluate-3604037.mjs
`node tools/playwright/evaluate-3604037.mjs 3604037-latest [--modes=light,dark,forced,...]` measures and photographs the #3604037 error indicators (details,
sidebar accordion, vertical tabs, narrow tabs) in light, dark, forced-colour palettes, right-to-left and with JavaScript off, at rest, hover and keyboard focus,
with WCAG contrast ratios, and can try CSS proposals on After without changing any environment. Output: `reports/issues/3604037/playwright/<run>-evaluate/`.
`make-demo-gif.mjs [--out=docs/images/viewer-demo.gif] [--keep=dir]` drives the viewer with real input and writes a short low-resolution looping GIF (about 250 KB) for the README, the guide and the Pages page (needs the viewer and sites running; uses the dev dependencies `gifenc` and `pngjs`). Also `mirror-drag.mjs` and `mirror-ckeditor.mjs` (viewer mirroring tests).
`forced-window.mjs`: tests the viewer's forced-colours window (start the viewer with `LAB_EMULATION_HEADLESS=1`).
