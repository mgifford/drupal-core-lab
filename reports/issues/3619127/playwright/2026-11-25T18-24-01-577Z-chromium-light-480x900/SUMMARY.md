# #3619127 execution evidence: reproduced-and-fixed

Run 2026-11-25T18:24:06.165Z. Core: Before `d29add7e 2026-09-30`, After `d29add7e 2026-09-30`. Patches on After: `3619127-forms-sidebar-with-ife.patch`, `patch-0-vanilla-js-no-jquery.patch`, `patch-1-no-persist-and-waits.patch`. Environment: **chromium 159.0.8154.6**, colour scheme **light**, viewport 480x900, darwin arm64. Tracing: **disabled**.

The scenario opens the article form, enters an invalid URL alias, saves, then uses the error link with a real mouse click and, separately, with the keyboard. Automated evidence is a DRAFT; it does not replace a keyboard and screen-reader pass by a person.

| Mode | Type | Check | Before | After | Verdict |
|---|---|---|---|---|---|
| mouse | fix | Sidebar opens after using the error link | false | true | ✓ |
| mouse | fix | URL alias field receives focus | false | true | ✓ |
| mouse | fix | URL alias field is in the viewport | false | true | ✓ |
| mouse | regression | Saved sidebar preference unchanged (still "false") | false | false | ✓ |
| mouse | regression | axe violating elements after using the link | 0 | 0 | ✓ |
| mouse | regression | axe violating elements before using the link | 0 | 0 | ✓ |
| keyboard | fix | Sidebar opens after using the error link | false | true | ✓ |
| keyboard | fix | URL alias field receives focus | false | true | ✓ |
| keyboard | fix | URL alias field is in the viewport | false | true | ✓ |
| keyboard | regression | Saved sidebar preference unchanged (still "false") | false | false | ✓ |
| keyboard | regression | axe violating elements after using the link | 0 | 0 | ✓ |
| keyboard | regression | axe violating elements before using the link | 0 | 0 | ✓ |

## Trace correlation in this run

| Side | Same-origin requests | Matched | Server-generated | No server trace | Not instrumented | Failed |
|---|---:|---:|---:|---:|---:|---:|
| before | 0 | 0 | 0 | 0 | 0 | 0 |
| after | 0 | 0 | 0 | 0 | 0 | 0 |

A matched request means the Drupal server continued the browser's W3C trace. It does not mean the patch caused what was observed. Run with `--observe` to collect Drupal execution traces.

## Context

| | Before | After |
|---|---|---|
| Core commit | `d29add7e 2026-09-30` | `d29add7e 2026-09-30` |
| Drupal, PHP | 12.0-dev, 8.5.7 | 12.0-dev, 8.5.7 |
| Profile; default / admin theme (config) | standard; default_admin / default_admin | standard; default_admin / default_admin |
| Theme that rendered each page | /user/1/edit → default_admin<br>/node/add/article → default_admin | /user/1/edit → default_admin<br>/node/add/article → default_admin |
| Languages (default) | none (en) | none (en) |
| Modules only on this side | none | none |
| Enabled modules | 41 | 41 |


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

Before: 0 in a live region, 0 Drupal.announce() after the same action, 2 focus moved to it, 30 shown by the control pressed (expanded), 4 inside the control itself, 0 the name of a control that appeared or changed, 0 silent.
After: 0 in a live region, 0 Drupal.announce() after the same action, 2 focus moved to it, 30 shown by the control pressed (expanded), 4 inside the control itself, 0 the name of a control that appeared or changed, 0 silent.


