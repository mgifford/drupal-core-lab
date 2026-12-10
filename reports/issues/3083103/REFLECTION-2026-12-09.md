# Reflection: #3083103, 2026-12-01 to 2026-12-09

**DRAFT, AI-assisted.** Written after the work, for the next person (or the next model) picking up this issue.

## What worked

- **The recursion report was precise and testable.** Comment #85 named the condition (`#group`), and a bounded
  reproduction with a 64 MB limit and a 10-second timeout turned it into a specific cause: the method walked every
  array value, including the `#groups` reference cycle. The fix (`Element::children()`) was one line to state and
  easy to test.
- **Carrying the ID with the rendered content solved the theme problem.** It made the association work in
  `default_admin`, which drops the error container ID in its templates, and did not need a template variable or a
  template change. That was the key design difference from the earlier proposals.
- **The test matrix earned its keep.** The managed-file test was added late, after the candidate looked finished. It
  immediately found a real bug: the generated upload button received a dangling `aria-describedby`, while the file
  input had no association. The fix was small, but only because the test existed.
- **The static demo was a good separate deliverable.** It is plain HTML/CSS, needs no Drupal, passed Nu with zero
  messages, and made the four patterns (no association, `aria-describedby`, `aria-errormessage`, group) visible
  without reading the MR. It is now live.
- **The viewer’s Before/After checks, once updated, told the story in one screen.** Four fix checks failed Before and
  passed After; three regression guards passed both.

## What went wrong, and why

1. **The largest failure was process, not code: environment and viewer edits lived only in a shared working tree.**
   The `3083103-poc` variant registration and the `form_test` recipe line were edited directly in the shared checkout.
   When the checkout later moved to another branch (`simplicity-review`), those edits were gone. The environments
   remained built, but the registered comparison could no longer start reproducibly. Lesson: a reproducible state is a
   committed patch/file on a dedicated branch or worktree, never a manual site setting or a working-tree JSON edit.
   Commit evidence at every milestone; do not wait for "the end".

2. **A cache clear cannot install a module.** The fixture route is owned by the hidden `form_test` module. The recipe
   enabled only `inline_form_errors`, so `/form-test/error-association` was 404 on both sides. The first instinct —
   clear the cache — was wrong, and wasted a cycle. Check whether the route provider is enabled
   (`moduleExists('form_test')`) before debugging caches. The fix (recipe installs `form_test`) is documented in the
   handover, but it too was a working-tree edit and was lost.

3. **Stale scenario metadata made the checks meaningless.** The viewer description still described the 2026-11-27 PoC,
   and the only fix check expected `aria-errormessage`; the candidate uses `aria-describedby`. Both sides "failed" for
   the wrong reason. The description, steps, expected/actual and checks are part of the deliverable and must be updated
   with the patch stack in the same change. A check that expects the rejected mechanism is worse than no check.

4. **The steps did not state the needed state.** The viewer checks run on the current page; the form only shows errors
   after submission. `steps: []` left a person with a page that has no errors and a check that cannot pass. The fix was
   explicit: submit the empty form, wait for reload, then Run checks. Instructions for a stateful comparison must
   include the state, not just the URL.

5. **The "done" claim was premature.** The first pass said managed file, AJAX and BigPipe were untested and left them
   as open. When they were finally tested, one found a real defect and one found no dangling references. Completing
   the matrix before declaring coverage would have avoided a later correction. The report now distinguishes
   "covered" from "not run" explicitly.

6. **The report’s test copies diverged from the authoritative patch.** The `tests-proposal` parent test in `main` is
   still the old 7-test `aria-errormessage` version; the 10-test candidate exists in the test patch. Copying the shared
   checkout’s stale file over `main` would have made the report look newer while removing content. One authoritative
   artifact (the patch) and a pointer to it is better than two copies that disagree.

7. **Public and local were conflated.** The public Pages demo is static; it has no `/form-test` route. The 404 was in
   the local DDEV comparison. The handover and the final answer needed to say which URL is which; a person reasonably
   expected the public demo to behave like the Drupal site.

8. **Verification claims outran what was run.** Chromium was tested in dark, forced colours and 320 px; Firefox and
   WebKit were not, because the installed Playwright package expected browser revisions that were missing and the
   matching install did not complete. No real NVDA/VoiceOver pass was done. Saying "not verified" is part of the
   result, not a footnote.

9. **Tooling friction cost time.** DDEV’s global project list could not be written under the sandbox without
   `HOME=/private/tmp/ddevhome`; the first build failed on `~/.ddev/project_list.yaml`. Browser revisions did not match
   the package. Builds took long and a test run once took much longer than its command timeout. These are environment
   facts, not findings; budget for them and use the lab’s wrappers (`lab-env`, `try-tests`, `doctor`) instead of
   hand-rolled `ddev` calls.

10. **The deduplication change is a product decision disguised as an implementation detail.** One message per control
    is needed for one target per control, but it changes the messenger’s value-based dedup. It was documented, but it
    should have been raised as a question earlier, alongside scope, not buried in a method comment.

## What I would do differently

1. Start in a dedicated worktree/branch for the issue. Never edit `tools/compare/variants.json`, a recipe, or an
   environment and leave it uncommitted.
2. After every candidate change, refresh the variant, the recipe and the patch stack in the same commit; regenerate
   the interdiff and update the handover’s hashes.
3. Add the full test matrix before calling the implementation done: managed file, AJAX, BigPipe, multiple instances,
   suppressed, tables, themes. A late test is cheaper than a wrong claim.
4. When a route 404s, check module/route registration before clearing caches.
5. Make the viewer’s steps stateful and explicit; test the checks with the same interaction a person will do.
6. Keep one authoritative test artifact (the patch) and point the report at it; do not maintain a second stale copy.
7. Separate the public static demo and the local Drupal comparison in every message, with the exact URLs and what each
   can show.
8. Write the "not verified" list at the same time as the "verified" list; do not reconstruct it at the end.
9. Raise scope, dedup and `#3557245` coordination before polishing the patch, because they can change the patch’s
   shape.
10. Run `check-docs`, `ready-to-push` and `selftest` before wrap-up, and back up untracked evidence if the shared
    checkout is not yours.

## What the next person should not redo

- Do not re-investigate the August 6 recursion; the cause and fix are in
  [RECURSION-EXPERIMENT.md](RECURSION-EXPERIMENT.md).
- Do not re-derive the ID source: `#id`, not `#attributes['id']`; see
  [ID-SOURCE-3557245.md](ID-SOURCE-3557245.md).
- Do not add `aria-errormessage` alongside `aria-describedby` without a screen-reader reason; the candidate’s position
  is in the consolidated report.
- Do not open a fourth MR. The next step is a maintainer decision on scope, then !15692.
