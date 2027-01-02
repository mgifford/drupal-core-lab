# Where to focus

Built from the local `status.json` snapshots, `BRANCHES.md` and `ARCHIVED.md` by `node scripts/focus-issues.mjs`. No model was called and nothing here posts to drupal.org. The status and MR data can be stale; open the issue before acting.

**Priority:** Reopened archive → Needs review → RTBC → Needs work → Active/postponed → close-out. 0 reopened, 6 need review, 5 are RTBC, 21 need work.

| Tier | Count |
|---|---|
| P0 · Reopened archive | 0 |
| P0 · Review now | 6 |
| P1 · Final verification | 5 |
| P2 · Unblock / refresh | 21 |
| P3 · Watch | 11 |
| P4 · Postponed | 3 |
| P5 · Close out | 11 |
| P6 · Not checked | 6 |
| P7 · Archived | 0 |

## P0 · Review now — Needs review (6)

Needs review: the most useful place to help a reviewer. If the MR moved since the lab tested it, re-test first; do not review stale evidence.

| Issue | Title | Priority | MR | Lab tested | Why now | Next action |
|---|---|---|---|---|---|---|
| [#3593502](3593502/SUMMARY.md) | Introduce a new Menu UI to resolve memory issues and improve user experience | Major | [!15975](https://git.drupalcode.org/project/drupal/-/merge_requests/15975) opened at `0292d615` | `6d566c31` | MR head changed: re-test first | `node scripts/test-mr.mjs 3593502` — MR !15975 is at 0292d615; the lab tested 6d566c31; then review |
| [#2847425](2847425/SUMMARY.md) | #states not affecting visibility/requirement of managed_file | Major | [!7305](https://git.drupalcode.org/project/drupal/-/merge_requests/7305) opened at `5a3d1e45` | `7362966e` | MR head changed: re-test first | `node scripts/test-mr.mjs 2847425` — MR !7305 is at 5a3d1e45; the lab tested 7362966e; then review |
| [#3534229](3534229/SUMMARY.md) | CKEditor config buttons not working in forced-colors mode | Normal | [!18007](https://git.drupalcode.org/project/drupal/-/merge_requests/18007) opened at `033484e2` | `50833b75` | MR head changed: re-test first | `node scripts/test-mr.mjs 3534229` — MR !18007 is at 033484e2; the lab tested 50833b75; then review |
| [#3415961](3415961/SUMMARY.md) | [drupalMedia] Using the Insert Media button causes the window to scroll to… | Normal | [!12348](https://git.drupalcode.org/project/drupal/-/merge_requests/12348) opened at `6d9d61b2` | `2dfd37b4` | MR head changed: re-test first | `node scripts/test-mr.mjs 3415961` — MR !12348 is at 6d9d61b2; the lab tested 2dfd37b4; then review |
| [#2574721](2574721/SUMMARY.md) | Provide access to action links in the modules page on small screens | Major | [!17049](https://git.drupalcode.org/project/drupal/-/merge_requests/17049) opened at `ce041539` | not recorded | No tested revision recorded | Record the tested revision in `BRANCHES.md`, then review |
| [#3273054](3273054/SUMMARY.md) | Checkboxes of text formats in the filter section on the permissions page… | Normal | none found | not recorded | No tested revision recorded | Record the tested revision in `BRANCHES.md`, then review |

## P1 · Final verification — RTBC (5)

RTBC: one final run on current core main.

| Issue | Title | Priority | MR | Lab tested | Next action |
|---|---|---|---|---|---|
| [#3606655](3606655/SUMMARY.md) | Allow user-configurable UI settings - starting with dark mode | Normal | [!16432](https://git.drupalcode.org/project/drupal/-/merge_requests/16432) opened at `a0baf64b` | `08a4cb4c` | `node scripts/test-mr.mjs 3606655` on current core main — MR !16432 is at a0baf64b; the lab tested 08a4cb4c; if green, confirm with maintainers |
| [#3619154](3619154/) | Accessibility fixes for Admin theme's node add/edit sidebar toggle control | Normal | [!16911](https://git.drupalcode.org/project/drupal/-/merge_requests/16911) opened at `bb83b79c` | `175e6f17` | `node scripts/test-mr.mjs 3619154` on current core main — MR !16911 is at bb83b79c; the lab tested 175e6f17; if green, confirm with maintainers |
| [#3545814](3545814/SUMMARY.md) | Exposed filters with exposed operators are missing accessible names | Normal | [!13201](https://git.drupalcode.org/project/drupal/-/merge_requests/13201) opened at `12d23aff` | `d7e538c3` | `node scripts/test-mr.mjs 3545814` on current core main — MR !13201 is at 12d23aff; the lab tested d7e538c3; if green, confirm with maintainers |
| [#3619127](3619127/SUMMARY.md) | Forms sidebar doesn't open with error links from Inline Form Errors module | Major | [!16895](https://git.drupalcode.org/project/drupal/-/merge_requests/16895) opened at `cdff6661` | `cdff6661` | `node scripts/test-mr.mjs 3619127` on current core main; if green, confirm with maintainers |
| [#3619387](3619387/SUMMARY.md) | Indicate on forms sidebar toggle button that sidebar has child element… | Major | [!17013](https://git.drupalcode.org/project/drupal/-/merge_requests/17013) opened at `0f86eaf0` | not recorded | `node scripts/test-mr.mjs 3619387` on current core main; if green, confirm with maintainers |

## P2 · Unblock / refresh — Needs work (21)

Needs work: review the queue and decide whether a patch or test can move it. Queue review means reading the recent comments, tags and MR before deciding; it is not a request to bump the issue.

| Issue | Title | Priority | MR | Lab tested | Flag | Queue tags | Next action |
|---|---|---|---|---|---|---|---|
| [#3155130](3155130/SUMMARY.md) | "Edit summary" toggle on text fields has many accessibility issues | Normal | none found | not recorded | No MR found: find a patch | Accessibility | `node scripts/issue-intake.mjs fetch 3155130`; find or refresh a patch/MR |
| [#2951317](2951317/SUMMARY.md) | Radios: announce the required state on each radio input | Normal | [!15536](https://git.drupalcode.org/project/drupal/-/merge_requests/15536) opened at `dbb6db6c` | `ab7ab046` | MR head changed: refresh and re-test | Accessibility, Needs accessibility review, wcag131, Needs Review Queue Initiative | `node scripts/test-mr.mjs 2951317` — MR !15536 is at dbb6db6c; the lab tested ab7ab046; then review the queue |
| [#3636987](3636987/SUMMARY.md) | The position of the caret on select elements is shifted in forced color mode | Normal | [!18015](https://git.drupalcode.org/project/drupal/-/merge_requests/18015) opened at `d76ad166` | `7210257` | MR head changed: refresh and re-test | Accessibility | `node scripts/test-mr.mjs 3636987` — MR !18015 is at d76ad166; the lab tested 7210257; then review the queue |
| [#3603162](3603162/SUMMARY.md) | Consolidate and cleanup media - icons, SVGs and others | Normal | [!17967](https://git.drupalcode.org/project/drupal/-/merge_requests/17967) opened at `c87c9ae5` | `d4728a2a` | MR head changed: refresh and re-test | — | `node scripts/test-mr.mjs 3603162` — MR !17967 is at c87c9ae5; the lab tested d4728a2a; then review the queue |
| [#2279111](2279111/SUMMARY.md) | Form API 'item' elements should not use the 'for' attribute | Normal | [!16464](https://git.drupalcode.org/project/drupal/-/merge_requests/16464) opened at `3e82f801` | `4d2928e2` | MR head changed: refresh and re-test | Accessibility | `node scripts/test-mr.mjs 2279111` — MR !16464 is at 3e82f801; the lab tested 4d2928e2; then review the queue |
| [#3618230](3618230/SUMMARY.md) | Adopt the ajax MessageCommand for file uploads | Normal | [!16777](https://git.drupalcode.org/project/drupal/-/merge_requests/16777) opened at `0de0bbb1` | `2d600f40` | MR head changed: refresh and re-test | Accessibility | `node scripts/test-mr.mjs 3618230` — MR !16777 is at 0de0bbb1; the lab tested 2d600f40; then review the queue |
| [#3207233](3207233/SUMMARY.md) | Improve the visual indication of the active workspace in the Workspaces… | Major | [!17464](https://git.drupalcode.org/project/drupal/-/merge_requests/17464) opened, draft at `278ea9ee` | not recorded | No tested revision: record it | Needs accessibility review, wcag242, wcag141 | Record the tested revision; review recent comments/tags and the patch |
| [#3604037](3604037/SUMMARY.md) | Indicate that grouping elements have child element errors for UX and a11y | Major | [!17078](https://git.drupalcode.org/project/drupal/-/merge_requests/17078) opened at `c3c52b00` | not recorded | No tested revision: record it | Accessibility, wcag331 | Record the tested revision; review recent comments/tags and the patch |
| [#3637163](3637163/SUMMARY.md) | The custom accent color field is in lack of a form validation check | Normal | [!17965](https://git.drupalcode.org/project/drupal/-/merge_requests/17965) opened at `e0b34483` | not recorded | No tested revision: record it | Accessibility, wcag143, wcag1411 | Record the tested revision; review recent comments/tags and the patch |
| [#2848307](2848307/SUMMARY.md) | Inline errors not working on form table elements | Normal | [!17981](https://git.drupalcode.org/project/drupal/-/merge_requests/17981) opened at `6b32368a` | not recorded | No tested revision: record it | Accessibility, wcag331 | Record the tested revision; review recent comments/tags and the patch |
| [#3637246](3637246/) | The styling of ckeditor buttons in the toolbar configuration field set has… | Normal | [!17909](https://git.drupalcode.org/project/drupal/-/merge_requests/17909) opened at `5917a35e` | not recorded | No tested revision: record it | Accessibility, wcag1411 | Record the tested revision; review recent comments/tags and the patch |
| [#3370946](3370946/SUMMARY.md) | Page title should contextualize the local navigation | Normal | [!4479](https://git.drupalcode.org/project/drupal/-/merge_requests/4479) opened at `1ff37e70` | not recorded | No tested revision: record it | wcag242, wcag246, Accessibility | Record the tested revision; review recent comments/tags and the patch |
| [#3566687](3566687/SUMMARY.md) | Add scope attributes to table render element header cells for WCAG 1.3.1… | Normal | [!14474](https://git.drupalcode.org/project/drupal/-/merge_requests/14474) opened at `3f333cb1` | `3f333cb1` | Queue review | Accessibility, WCAG, Needs accessibility review | `node scripts/issue-intake.mjs fetch 3566687`; review recent comments/tags and decide whether to update |
| [#2942404](2942404/SUMMARY.md) | System messages should be accessible | Normal | [!6112](https://git.drupalcode.org/project/drupal/-/merge_requests/6112) opened at `7dc95633` | `7dc95633` | Queue review | Accessibility, wcag131 | `node scripts/issue-intake.mjs fetch 2942404`; review recent comments/tags and decide whether to update |
| [#3466040](3466040/SUMMARY.md) | Modal dialog does not adjust to increased inner height (pushes buttons out… | Normal | [!9088](https://git.drupalcode.org/project/drupal/-/merge_requests/9088) opened at `aed1df5e` | `aed1df5e` | Queue review | Accessibility | `node scripts/issue-intake.mjs fetch 3466040`; review recent comments/tags and decide whether to update |
| [#3419891](3419891/SUMMARY.md) | Increase size of alternative text field in Image dialog | Normal | [!16984](https://git.drupalcode.org/project/drupal/-/merge_requests/16984) opened at `1931822c` | `1931822c` | Queue review | Accessibility | `node scripts/issue-intake.mjs fetch 3419891`; review recent comments/tags and decide whether to update |
| [#3083103](3083103/SUMMARY.md) | Programmatically associate error messages with inputs | Normal | [!15692](https://git.drupalcode.org/project/drupal/-/merge_requests/15692) opened at `ed60e948` | `ed60e948` | Queue review | Accessibility, wcag331 | `node scripts/issue-intake.mjs fetch 3083103`; review recent comments/tags and decide whether to update |
| [#3426468](3426468/SUMMARY.md) | Make the active menu item visually stand out more | Normal | [!8446](https://git.drupalcode.org/project/drupal/-/merge_requests/8446) opened at `da537706` | `da537706` | Queue review | Accessibility, wcag141, WCAG 143, wcag1411 | `node scripts/issue-intake.mjs fetch 3426468`; review recent comments/tags and decide whether to update |
| [#3557245](3557245/SUMMARY.md) | Use $element['#attributes]['id'] instead of $element['#id'] to create a… | Normal | [!16520](https://git.drupalcode.org/project/drupal/-/merge_requests/16520) opened at `4627ee34` | `4627ee34` | Queue review | Accessibility, wcag211, wcag241, wcag247 | `node scripts/issue-intake.mjs fetch 3557245`; review recent comments/tags and decide whether to update |
| [#3635418](3635418/SUMMARY.md) | Inline form error summary link is broken on textarea/textfield widgets | Normal | [!17698](https://git.drupalcode.org/project/drupal/-/merge_requests/17698) opened at `6da2b96f` | `6da2b96f` | Queue review | Accessibility | `node scripts/issue-intake.mjs fetch 3635418`; review recent comments/tags and decide whether to update |
| [#3618405](3618405/) | Purpose of views exposed filters form is unclear when zoomed in | Normal | [!17043](https://git.drupalcode.org/project/drupal/-/merge_requests/17043) opened at `c95dbac4` | `c95dbac4` | Queue review | Accessibility | `node scripts/issue-intake.mjs fetch 3618405`; review recent comments/tags and decide whether to update |

## P3 · Watch — Active (11)

Active: no reviewable change yet.

| Issue | Title | Priority | MR | Why watch |
|---|---|---|---|---|
| [#3619933](3619933/) | Improve the Drupal Admin Theme Colors | Major | [!16922](https://git.drupalcode.org/project/drupal/-/merge_requests/16922) opened at `6fcc133d` | Monitor |
| [#867830](867830/SUMMARY.md) | "Unpublished" style of rendered entities is not accessible (and looks bad) | Major | none found | Monitor |
| [#3046089](3046089/SUMMARY.md) | Accessibility of Main toolbar items and internal editing | Major | none found | Monitor |
| [#3637296](3637296/SUMMARY.md) | [PP-1] Add a contrast check to the form validation of the custom accent… | Normal | [!18443](https://git.drupalcode.org/project/drupal/-/merge_requests/18443) opened at `406de8b8` | Monitor |
| [#3636990](3636990/) | The settings for the default admin theme in forced color mode are either… | Normal | none found | Monitor |
| [#3631337](3631337/SUMMARY.md) | Decide how to semantically label HTML elements for errors/warnings in… | Normal | none found | Monitor |
| [#3631321](3631321/SUMMARY.md) | Improve the visual representation of none active vertical tabs in forced… | Normal | none found | Monitor |
| [#3642299](3642299/SUMMARY.md) | Improve the robustness and accessibility of radio groups in dynamic forms | Normal | none found | Monitor |
| [#3243173](3243173/SUMMARY.md) | Form focus / screen reader issues related to server side form validation | Normal | none found | Monitor |
| [#3587680](3587680/SUMMARY.md) | empty-heading: Ensure headings have discernible text | Normal | none found | Monitor |
| [#3614293](3614293/SUMMARY.md) | Automated Form Validation Accessibility Testing | Normal | none found | Monitor |

## P4 · Postponed / to be ported (3)

Postponed or to be ported; leave it alone unless it moves.

| Issue | Title | Status | MR |
|---|---|---|---|
| [#2158943](2158943/) | PP-1 Add a native dialog element using HTMX to deprecate the jQuery UI… | Postponed | [!16540](https://git.drupalcode.org/project/drupal/-/merge_requests/16540) opened at `3db679ea` |
| [#3593539](3593539/SUMMARY.md) | [PP-1] Replace compact mode link with a switch to improve accessibility | Postponed | none found |
| [#3589057](3589057/SUMMARY.md) | setErrorByName uses wrong path to link | Postponed (maintainer needs more info) | [!16017](https://git.drupalcode.org/project/drupal/-/merge_requests/16017) opened at `8c583cd9` |

## P5 · Close out — fixed / closed upstream (11)

Fixed or closed upstream: confirm, then archive. Confirm the fix is in core main before archiving; archiving keeps the folder, evidence and pinned comparison.

| Issue | Title | drupal.org status | Action |
|---|---|---|---|
| [#3630425](3630425/SUMMARY.md) | Multi-value field widget table renders an empty <th> for the actions… | Fixed | Fixed: confirm, then `node scripts/issue-archive.mjs 3630425` |
| [#3636143](3636143/SUMMARY.md) | [regression] The toggle button border in the navigation sidebar has a too… | Closed (fixed) | Closed (fixed): confirm, then `node scripts/issue-archive.mjs 3636143` |
| [#3637339](3637339/SUMMARY.md) | Skip to main content link is not using the selected focus color in light… | Fixed | Fixed: confirm, then `node scripts/issue-archive.mjs 3637339` |
| [#3587661](3587661/SUMMARY.md) | Missing labels in "Limited files with a single pre-existing value… | Closed (fixed) | Closed (fixed): confirm, then `node scripts/issue-archive.mjs 3587661` |
| [#3615469](3615469/SUMMARY.md) | Change link text on Maintenance mode form to 'user login page' | Closed (fixed) | Closed (fixed): confirm, then `node scripts/issue-archive.mjs 3615469` |
| [#3627936](3627936/) | Active workspace has a broken styling in dark mode | Closed (fixed) | Closed (fixed): confirm, then `node scripts/issue-archive.mjs 3627936` |
| [#3093378](3093378/SUMMARY.md) | Use ARIA disclosure pattern for submenu buttons in vertical toolbar… | Closed (fixed) | Closed (fixed): confirm, then `node scripts/issue-archive.mjs 3093378` |
| [#3617875](3617875/SUMMARY.md) | Better Dark Mode Support for Disabled Elements | Closed (fixed) | Closed (fixed): confirm, then `node scripts/issue-archive.mjs 3617875` |
| [#3087389](3087389/SUMMARY.md) | When selecting media to add through the media library modal, the # of #… | Closed (duplicate) | Closed (duplicate): confirm, then `node scripts/issue-archive.mjs 3087389` |
| [#3640810](3640810/) | If "Set default value" gets enabled on the field settings page, the dialog… | Closed (duplicate) | Closed (duplicate): confirm, then `node scripts/issue-archive.mjs 3640810` |
| [#3273806](3273806/SUMMARY.md) | WCAG color constrast fails on toolbar direction icon | Closed (duplicate) | Closed (duplicate): confirm, then `node scripts/issue-archive.mjs 3273806` |

## P6 · Not checked (6)

No status.json yet.

| Issue | Next action |
|---|---|
| [#3590502](3590502/SUMMARY.md) | Run `node scripts/issue-status.mjs 3590502 --write` |
| [#3594809](3594809/SUMMARY.md) | Run `node scripts/issue-status.mjs 3594809 --write` |
| [#3611425](3611425/SUMMARY.md) | Run `node scripts/issue-status.mjs 3611425 --write` |
| [#3614747](3614747/SUMMARY.md) | Run `node scripts/issue-status.mjs 3614747 --write` |
| [#3634547](3634547/SUMMARY.md) | Run `node scripts/issue-status.mjs 3634547 --write` |
| [#3643847](3643847/SUMMARY.md) | Run `node scripts/issue-status.mjs 3643847 --write` |

## How this is ranked

- **Needs review** first: it is the highest-leverage place to help a reviewer. A changed MR head is re-tested before review.
- **RTBC** next: one final run on current core main; then confirm and close.
- **Needs work** next: read the recent comments, tags and MR, then decide whether a patch refresh or re-test can unblock it.
- **Active** and postponed issues are watched, not bumped.
- **Fixed/closed** issues are close-out candidates: confirm on core main, then archive with `scripts/issue-archive.mjs`.
- A status snapshot is not a review: open the issue, its comments and its MR threads before acting. Nothing here posts to drupal.org.
