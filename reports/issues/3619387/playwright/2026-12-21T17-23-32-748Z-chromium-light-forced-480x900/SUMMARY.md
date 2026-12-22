# Sidebar error indicator: 3619387-latest

DRAFT: 2026-12-21T17:23:36.589Z; chromium 159.0.8154.6, 480x900, darwin arm64.

Both sides submitted the same invalid URL alias using Playwright input. Core Before: `5387fbc6a9 2026-12-21`; After: `5387fbc6a9 2026-12-21` plus the recorded MR patch.

| Check | Before | After | Result |
|---|---|---|---|
| Error absent before submit | false | false | as expected |
| Sidebar closed before submit | closed | closed | as expected |
| Error badge after invalid alias | false | true | as expected |
| Toggle text identifies sidebar error | Show sidebar panel | Show sidebar panel (sidebar contains error) | as expected |
| Fresh form has no error badge | false | false | as expected |

## Toggle accessibility snapshots after submission

Before:

```yaml
- button "Show sidebar panel"
```

After:

```yaml
- button "Show sidebar panel (sidebar contains error)"
```

axe violation counts: Before 1, After 1. Rule details are in results.json. Screenshots: before-error.png and after-error.png.

## Context

| | Before | After |
|---|---|---|
| Core commit | `5387fbc6a9 2026-12-21` | `5387fbc6a9 2026-12-21` |
| Drupal, PHP | 12.0-dev, 8.5.13 | 12.0-dev, 8.5.13 |
| Profile; default / admin theme (config) | standard; default_admin / default_admin | standard; default_admin / default_admin |
| Theme that rendered each page | /user/1/edit → default_admin<br>/node/add/article → default_admin | /user/1/edit → default_admin<br>/node/add/article → default_admin |
| Languages (default) | none (en) | none (en) |
| Modules only on this side | none | none |
| Enabled modules | 39 | 39 |

CSS build of the After patch stack (core's build:css, separate from accessibility results): **PASS**.

## AJAX responses

Every Drupal AJAX response, in order; raw commands in `ajax-before.json` and `ajax-after.json`.

**Before** (0 responses)


**After** (0 responses)


## What could be announced

`Drupal.announce()` calls, and text changes inside live regions (role alert/status/log or aria-live). A recorded change is not proof that a screen reader spoke it; see the screen-reader run for that.

| Side | Source | Politeness | Text |
|---|---|---|---|
| before | none | | |
| after | none | | |

## Changes after input, and how a screen reader learns of them

After each click, key press or typing, the text that appeared or changed on the page. **Silent**: not in a live region, no `Drupal.announce()` after the same action, focus did not move to it, and the control pressed did not disclose it. A silent change is a candidate for WCAG 2.2 SC 4.1.3 Status Messages, for a person to judge: not every change is a status message. See docs/SILENT-CHANGES.md.

No silent change on either side.

Inside the control itself (its own text changed; a screen reader may not say it again): before click a.meta-sidebar__trigger.trigger "Show sidebar pan… → "Hide sidebar panel"; before click a.meta-sidebar__trigger.trigger "Hide sidebar pan… → "Show sidebar panel"; after click a.meta-sidebar__trigger.trigger "Show sidebar pan… → "Hide sidebar panel"; after click a.meta-sidebar__trigger.trigger "Hide sidebar pan… → "Show sidebar panel".

Before: 0 in a live region, 0 Drupal.announce() after the same action, 1 focus moved to it, 15 shown by the control pressed (expanded), 2 inside the control itself, 0 the name of a control that appeared or changed, 0 silent.
After: 0 in a live region, 0 Drupal.announce() after the same action, 1 focus moved to it, 15 shown by the control pressed (expanded), 2 inside the control itself, 0 the name of a control that appeared or changed, 0 silent.


Automated evidence does not replace a human keyboard or screen-reader review.
