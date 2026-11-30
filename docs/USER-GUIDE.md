# User guide: testing a Drupal core issue with the side-by-side viewer

This guide is for someone who wants to **see a Drupal core issue work (or not)** and confirm a patch does what it claims, without
being an expert in the lab. It uses issue [#3619127](https://www.drupal.org/project/drupal/issues/3619127) as the example. Local
development only: everything runs on your own computer, and nothing is posted anywhere.

![A short looped demonstration of the side-by-side viewer. Two Drupal sites sit next to each other: core on the left, core plus the change on the right. A form is submitted once and both sides show the same errors. After closing a group of fields, the right-hand side marks it with a red bar and an error icon while the left does not. The colour mode is switched to dark and the width to mobile with one click each.](images/viewer-demo.gif)

*The whole idea in about 15 seconds.*

![Two Drupal sites side by side. On the left, upstream Drupal: an error summary says two errors were found and the sidebar is still closed after clicking the "URL alias" link. On the right, the same page with the change: the sidebar has opened and shows the URL alias field with its error.](images/viewer-frames.png)

*The point of the tool. Left: upstream Drupal after clicking the error link: nothing happened. Right: with the change, the sidebar opened to the invalid field.*

## 1. What you need
Docker, [DDEV](https://ddev.com/) 1.24 or newer, git and Node.js 22+ (24 LTS is the tested baseline, 22.19+ for the optional Lighthouse panel). About 10 GB of disk and 8 GB
of memory. The first setup takes 10 to 20 minutes because it downloads Drupal core and installs it twice.

## 2. Build once, then start with one command

**No local Docker?** Use a browser-only Coder workspace: [tools/compare/cloud/README.md](../tools/compare/cloud/README.md).
    node tools/compare/setup.mjs 3604037-latest      # first time only: builds Before (core) and After (core + the change); safe to re-run
    node scripts/lab-env.mjs start 3604037-latest    # every time: starts both sites AND the viewer
    node scripts/lab-env.mjs stop 3604037-latest     # when you are done (nothing is lost)

The viewer opens at https://drupal-compare.ddev.site (or http://localhost:8100). While the sites are still starting it shows a **"The sites are
still loading"** message and reloads the frames by itself when both answer. Steps the recipe already did start ticked. Long URLs in the
frame headings are shortened to one line; hover or focus a frame to see the whole address. To run only the viewer:
`node tools/compare/serve.mjs <slug> [--ddev]` (`--ddev` after `cd tools/compare/site && ddev start` once). Both sites log in as
`admin` / `admin`. If a command stops with `ddev-router failed to become ready`, run it again: it resumes.

Optional extras (live accessibility checks, Lighthouse, dark-mode simulation) are **off until you turn them on**. Your choices are remembered
in this browser only (`localStorage`); nothing is stored on a server or in an account. The GitHub Pages copy is a read-only guide and runs no checks.

## 3. A tour of the page

![The top of the viewer: the title, an optional numbered checklist of steps to reproduce with small tags showing which steps the recipe does, which are mirrored to both frames and which you do yourself, then the controls.](images/viewer-overview.png)

**Steps to reproduce (optional checklist).** The numbered steps for this issue. Tick each as you go if it helps you keep track (ticks
are saved in your browser and in the downloaded log; nothing depends on them). Each step is tagged: *set up by the recipe* (already
done for you), *mirrored to both frames* (do it once, the viewer repeats it on the other side), or *do in each frame* (you do it, in each
frame, because that is the thing being tested). "Look for" lines say what you should see. **Expected** and **Actual** say what the issue
claims.

**Layout.** The top bar always shows page navigation (Comparison, Page, Go, Log in both, Clear cache, Reload, Tools and browser buttons). Under it the conditions toolbar always shows **Device width** (Mobile, Tablet, Desktop), **Colour mode** (Light, Dark, Follow OS) and **Compare as** (Side by side, Onion skin, Difference); the **Conditions**, **Input** and **Audits** popovers hold the rest. A popover button shows how many of its settings are changed from the default, and a strip above the frames lists every changed setting with **Reset all**. The frames fill the window; under them the dock has one tab each for **Steps**, **Checks**, **Manual**, **Accessibility**, **Lighthouse**, **Resources** and **Environment**, each with a badge showing how that result stands. When an experiment has collected optional execution evidence, an extra **Execution** tab shows the Drupal request spans, correlation status and before/after measurements; it is hidden for ordinary runs (see `docs/observability/README.md`). The viewer remembers your last tab and dock size.

**Controls.** *Log in both* (as administrator; it then clears both sites' caches and loads the page again, so neither side keeps Drupal's "You have used a one-time login link" message); *Go (both)* opens the same page on both sides; *Clear cache* (both sites) and *Reset browser state
(both)* fix most "it should have worked" surprises (the second clears the saved sidebar preference); *Reload → Before / After / Both* for a stuck
frame; *Open outside this tool* opens the real Before or After site in its own window. *Colour mode*, *Simulate a dark-mode OS* and *Device
width* change how both sides look so you can check dark mode and narrow screens. *Sync scrolling* and *Sync navigation* keep the frames
in step.

**Switch browsers.** The top-right logo buttons open this comparison in another installed browser: Edge, Chrome, Firefox, and Safari on a Mac. The current browser is omitted. Both page paths, scroll positions, test conditions, comparison mode and dock layout travel with it. Each browser has its own login session; sign in there if needed. Cookies, typed form contents, observations and audit results are not copied. Forced colours must be enabled separately in the destination browser or operating system. The buttons work when the lab server runs on your desktop computer; a cloud lab cannot launch applications on your laptop. Use **Tools → Copy comparison link** and paste it into another browser instead.

**Switch comparisons.** The Comparison menu groups the built pairs by
issue number, with latest, pinned and other variants under each issue. A pair
whose environments do not exist is not listed (the line under the controls counts them). Build it with `node tools/compare/setup.mjs <slug>`, then start it
with `node scripts/lab-env.mjs start <slug>`.

Use **Find a comparison** to filter by issue number, title, status, priority or
tag. **Issue status** limits the list to RTBC, needs review, needs work, active,
postponed/other, closed, status unknown or no-issue (lab-only) comparisons.
**Order** puts RTBC and needs review first (the default), restores issue-number
order, or sorts by the date drupal.org says the issue last changed. The count
line says how many built comparisons match and how many are not built. Status
comes from `reports/issues/<nid>/status.json`, refreshed by the weekly issue
check; an issue the lab has not checked shows **Status unknown**.

Some reviews compare more than pristine core against one finished patch. For
example, a review may need Core to MR, MR to MR plus interdiff, and Core to MR
plus interdiff. Those variants can declare the same `comparisonGroup`; the
viewer then adds a visible **Compare patch stacks** row. Missing pairings remain
visible there as **build required**. Selecting one reports its exact setup
command instead of silently hiding it. Once the shared environments are built
and running, these buttons switch the two frames without rebuilding either
site.

**User preference media queries**, including forced colours (Windows contrast themes): start with `node scripts/lab-env.mjs start <slug> --browser` to use the viewer inside a lab browser that has a built-in switch for both frames, or press **Open preference emulation window** from a normal tab. Open **Conditions > User preferences** for forced-colours, contrast, motion, and transparency buttons, with actual values from each frame (see `docs/FORCED-COLORS.md`).

**Mirror clicks, typing and drags.** Your real clicks, typing, checkboxes, selects and drags (for example reordering rows in a Drupal table) in one frame are repeated in the other, so you do the
setup once. **Mirror hover and focus** (off by default) draws a marker on the matching element in the other frame; it cannot make the real hover or focus style appear there, because browsers do not let a page set those. Rich text in CKEditor is mirrored as content only (not selection or toolbar state; see `tools/compare/README.md`). It does **not** mirror the keyboard (Tab, Enter) or focus, and the repeated click is a script click, which does not behave like
a real one. So turn it off (Run checks does this for you) and do the final step yourself in each frame.

## 4. Do the test
1. Press **Log in both* (as administrator)*, then **Go (both)**.
2. Follow the steps. With Mirror on, do the setup steps once in either frame.
3. Turn Mirror **off**. Click the "URL alias" link in the error summary with a **real mouse click in each frame**, and again using only the
   keyboard (Tab to the link, press Enter). The status next to *Run checks* shows which frame has had a real click.
4. Press **Run checks**.

![The Checks panel. A green banner says all 5 checks behave as expected: the old version fails where the fix applies, the new one passes, and nothing else changed. A table lists each check with Before and After results marked with a tick or a cross, and a plain-language verdict.](images/viewer-checks.png)

**Reading Run checks.** The rule: a **fix** check should *fail on Before and pass on After*; a **regression** check should *pass on both*;
a **precondition** must pass on both, or nothing else means anything (for example, you have not yet reached the error state, or you used
a script click). Results use a tick or cross **and words**, not colour alone. The banner turns red and tells you which rule was not met.

## 5. See the differences

![A single frame in Difference view: most of the page is black where the two sides are identical, and the sidebar that opened on the After side, with the URL alias field and the error area, is lit up in colour.](images/viewer-difference.png)

**View: Difference** overlays the two sites so identical pixels are black and anything that changed lights up (the opened sidebar above).
**Amplify** reveals faint differences. **Onion skin** fades one over the other. Both fill the available comparison height.
Mobile and Tablet keep their selected frame widths in every view. Desktop fills each pane: half the comparison area side by side,
and the full area in an overlay. Switching views can therefore change the Desktop responsive layout; both frames always use the
same width. Focus rings appear as differences too, because only one frame can hold keyboard focus.

## 6. Confirm it yourself
Because the frames stay in step, you can simply look and answer.

![The manual confirmation panel: questions such as "The sidebar of advanced fields opened by itself", each with Yes or No for Before and for After, the expected answers, and a result column showing as expected.](images/viewer-manual.png)

The **Manual confirmation** panel asks yes/no questions for each side, compares them with what is expected, and keeps your answers and notes
in the downloaded log. It does not depend on the automated checks.

## 7. Watch for accessibility regressions as you click around
**Accessibility, live (axe-core)** (switch it on under **Audits**; results are in the **Accessibility** tab) re-checks both frames after every page load and interaction and tells you when After has **more or
fewer** violations than Before, with the exact elements. A tab-title prefix (⚠) warns you if you are in another tab. Optionally,
**Lighthouse** audits the page as it loads (accessibility and best practices; performance is opt-in). Failed audits include expandable diagnostic evidence. Because performance audits can vary between runs, repeat a surprising result before treating it as a regression. Lighthouse needs
`npm install --prefix tools/compare/.deps lighthouse` and Node 22.19+, and sees fresh page loads only, not states you reach by clicking.

![The live accessibility panel showing a red alert: After has 2 more accessibility violations than Before, with the rules image-alt and label and the exact elements. This image is a demonstration: two defects were deliberately added to the After frame.](images/viewer-axe-alert.png)

*A demonstration: two defects were added to the After frame on purpose to show the alert. On the real page both sides had 0 violations
in light mode. Dark mode found a real, pre-existing contrast problem; see `reports/issues/3619127/FINDINGS-2026-10-01.md`.*

![The Lighthouse panel: both sites score 100 for accessibility and 100 for best practices on the page, with the same failing audits (none).](images/viewer-lighthouse.png)

## 8. Compare resource use

Run the resource benchmark in a separate terminal while the environments are
running:

    node scripts/measure-resources.mjs 3593502-interdiff

By default this measures only the selected comparison's two unique environments,
one request at a time. For a grouped review, opt in to all unique patch stacks
(up to three in the #3593502 setup):

    node scripts/measure-resources.mjs 3593502-interdiff --group

Results are written as JSON and Markdown under
`reports/issues/<issue>/resources/`. Refresh the viewer's **Resources** tab to
see the newest matching result. Use `--runs=10` for a longer sample,
`--page=/path` for another route, or `--cold` to clear Drupal caches before each
measured request. The benchmark authenticates first, warms each environment,
and rotates the order while making requests sequentially so one Drupal version
does not compete with another during the operation being measured.

The report separates Drupal/PHP request peaks, sampled web and database
container use, and response time. Container sampling can miss very short peaks.
DDEV Mutagen is shared host-side file-sync infrastructure, so its mode is
recorded as context rather than attributed to one Drupal version.

## 9. Record where you tested (and what you have not)
It is easy to test only in one browser in light mode. The viewer notes the browser and colour mode as you test, and **Where did you test?**
reminds you what is still missing for this issue.

![The "Where did you test?" panel with a reminder listing the colour modes and other browsers not yet recorded for this issue, and fields for browser, operating system, viewport, assistive technology, colour modes and input used.](images/viewer-environment.png)

Click **Download log** (in the **Accessibility** tab) and save it in `reports/issues/<nid>/manual/`. Then:

    node scripts/coverage.mjs 3619127      # writes reports/issues/3619127/COVERAGE.md

`COVERAGE.md` shows each browser, colour mode and viewport as tested, or **NOT TESTED**, plus manual checks you have not done. Scripted
runs fill the automated rows: `node tools/playwright/walkthrough.mjs 3619127-pinned --browser=webkit --scheme=dark`.
Browsers: Chromium, Firefox and WebKit (Safari's engine). Colour modes: light, dark, forced colours.

## 10. If something looks wrong
| What you see | What to do |
|---|---|
| A frame stays blank | An alert appears after 12 seconds and checks both sites. Use **Reload → Before / After / Both**. See `docs/FRAME-LOADING-2026-10-01.md`. |
| "Setup not reached" | You are not in the error state, or a frame has had no real click. Redo the steps; turn Mirror off; click in each frame yourself. |
| Both sides fail the fix checks | Check you used a real click (not a script), and that the page reloaded after Save. Press **Reset browser state**, redo the steps. |
| Before passes (does not fail) | The problem may already be fixed upstream on this core; see the issue's `REPRODUCE.md`. |
| Odd styling or old behaviour | **Clear cache* (both sites)*, then reload. |
| A site is not answering | `ddev list`, then `ddev restart` in that environment (`envs/<name>`). |

## 10. Come back later, or try newer Drupal
Everything needed is in the issue's `REPRODUCE.md` (`reports/issues/3619127/REPRODUCE.md`): the pinned core for exact reproduction, a
check of whether the patches still apply to current core, and how to read the result. Starting your own issue: `docs/NEW-ISSUE.md`.

## What this does not tell you
Automated checks find a subset of accessibility problems; the viewer compares behaviour in a browser and is not a replacement for testing
with a keyboard and a screen reader. A synthetic virtual screen reader is the lab's standard; a real one is not part of the routine.
