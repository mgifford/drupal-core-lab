# Investigation: form error association and navigation (local coordination artifact)

**This is not a Drupal.org issue and has no issue number.** It coordinates four existing issues:

| Issue | Report | Status (2026-12-01) |
|---|---|---|
| #3635418 broken summary links for text/text_long widgets | [../../issues/3635418/SUMMARY.md](../../issues/3635418/SUMMARY.md) | Needs work, MR !17698 |
| #3557245 use the rendered element id | [../../issues/3557245/SUMMARY.md](../../issues/3557245/SUMMARY.md) | Needs work, MR !16520 |
| #3589057 setErrorByName wrong path | [../../issues/3589057/SUMMARY.md](../../issues/3589057/SUMMARY.md) | Postponed, MR !16017 |
| #3083103 programmatic error association | [../../issues/3083103/SUMMARY.md](../../issues/3083103/SUMMARY.md) | existing lab evidence + new recursion finding |

## Documents

| File | What it is |
|---|---|
| [RELATIONSHIPS.md](RELATIONSHIPS.md) | The four issues, their real root causes and dependencies |
| [ARCHITECTURE.md](ARCHITECTURE.md) | The lifecycle from validation to the DOM, with a diagram |
| [SCENARIOS.json](SCENARIOS.json) | Machine-readable scenario catalogue (ERR-001 … ERR-016) with results |
| [COMPATIBILITY.md](COMPATIBILITY.md) | The generated matrix: what each proposal passes, fails and breaks |
| [DECISIONS.md](DECISIONS.md) | Architectural decisions, alternatives, open questions |
| [CONTRIBUTION-PLAN.md](CONTRIBUTION-PLAN.md) | Recommended upstream sequence and what must not happen |
| [EVIDENCE.json](EVIDENCE.json) | Exact revisions, MR state, review threads, run outcomes |
| `fixture/fixture-v2.patch` | Test-support fixture extension (not code under test) |
| `tests/` | The shared regression contract, in core layout |
| `patches/` | The labelled lab port of !16017 |
| `evidence/` | Raw PHPUnit output for every run |
| `demos/` | Static HTML illustrations (not published to GitHub Pages in this session) |

## Headline results

| | |
|---|---|
| Baseline | core `0387fb948f7`, Drupal 12.0-dev, PHP 8.5.7, PHPUnit 12.5.44, `default_admin` |
| Pristine | 6 of 10 summary-link scenarios fail |
| !17698 | fixes the two text widgets; nothing else |
| !16520 | fixes attribute-id and container targets; **not** the image widget; adds empty-fragment links |
| !16017 (lab port) | fixes nothing measured and **regresses** the file widget |
| August 6 (#3083103) | **does not terminate** on a form with `#group` |
| Lab PoC (#3083103) | terminates (17 s), 6/7 association assertions; duplicate derived id across instances |
| !17698 + !16520 | 9 of 10 pass; only the image widget remains |
| Browser focus (Chromium) | !16520 moves focus to the input only for the attribute-id shape; container targets resolve but leave focus on `<body>` |
| Browser, real widgets | required image field: fragment matches **0** elements, focus stays on the link, **unchanged by !16520**; required file field: resolves to a `<div>`, focus → `body` |
| Theme comparison | identical fragments, matches and focus under `stark` — the summary-link defects are not theme-specific |
| #3083103 upstream | newest MR is **!7080** (`32d4ece`, 2026-11-26), not the !15692 the earlier Lab run evaluated; **!7080 is a fatal error on current main** with IFE enabled |

## What is not verified

See the list in [EVIDENCE.json](EVIDENCE.json). In short: no real screen reader, no axe, no media
widget, no AJAX, no themes other than `default_admin`, and the Field API widget shapes were not
reproduced in a browser.
