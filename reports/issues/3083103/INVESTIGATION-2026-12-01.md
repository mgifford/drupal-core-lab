# #3083103 — coordination note, 2026-12-01

**DRAFT, lab-only. This file is new; no existing file in this directory was changed by the
2026-12-01 coordination session.** It records what that session verified and what it did not.

Shared investigation: [../../investigations/form-error-association/SUMMARY.md](../../investigations/form-error-association/SUMMARY.md)

## 1. The November 26 report of infinite recursion is confirmed, with a precise cause

The report (comment #85 read in the issue snapshot): the August 6 patch causes infinite recursion
when an invalid form contains grouped elements using `#group`.

Reproduced with bounded execution on core `0387fb948f7` (the port already in
`branches/3083103-aria-error-association-main.patch`), using the shared fixture's
`/form-test/error-link/group/leaf` form (vertical tabs, a details group, a `#group`-assigned
required field):

| Run | Result |
|---|---|
| Pristine core, same form | PASS in 6.6 s |
| August 6 patch, **grouped** form | **no completion** at 180 s; still no completion at 240 s with `memory_limit=96M` |
| August 6 patch, **ungrouped** form (managed_file) | PASS in 27.4 s |
| Lab proof of concept, grouped form | PASS in 17.5 s |

Evidence: `../../investigations/form-error-association/evidence/recursion-aug6-*.txt`,
`poc-grouped-pass.txt`.

**Cause (source):** the added `setElementInlineErrors()` iterates every array key:

```php
foreach ($elements as &$element) {
  if (!is_array($element)) { continue; }
  $this->setElementInlineErrors($element);
```

Core's `RenderElementBase` stores `$element['#groups'] = &$groups`, and the group elements inside
`$groups` each carry the same `#groups` reference again. A traversal that follows `#`-prefixed
keys therefore re-enters the same group forever. `Element::children()` skips `#`-prefixed keys and
does not have this problem.

**The recursion is server-side.** Bounding the PHPUnit CLI process's memory did not stop it,
because the traversal runs in the web request, not the test process.

## 2. The proof of concept avoids the recursion, but is not ready

Re-checked with the **committed 7-test version** of
`tests-proposal/.../ErrorAssociationTest.php` (`git show HEAD:…`), because the working-tree copy
in this checkout had been changed by another session to a 9-test, `aria-describedby`-oriented
contract during this session.

Result: **6 of 7 pass**, 54 assertions, `default_admin`.

The one failure:

```
testTwoInstances — Reference "lab-custom-id--error-message" resolves to exactly one element.
Failed asserting that actual size 2 matches expected size 1.
```

The PoC derives the error id from `#id`. Two instances of a form that hard-codes `#id` therefore
produce the same derived id twice. The historical test already carves out the duplicated author
`#id`, but not the id derived from it. **Unique-id generation is not solved by the PoC.**

This differs from `ACCEPTANCE-TEST-poc.md`, which recorded 7/7 with 68 assertions. The difference
is the test revision and fixture state, not a change to the PoC patch; treat 6/7 as the
2026-12-01 observation and the earlier record as historical.

## 3. What was not done

- The PoC patch was not modified and is not submitted.
- No `aria-errormessage` vs `aria-describedby` decision was made; see
  `../../investigations/form-error-association/DECISIONS.md` (D3).
- No real screen-reader pass, no browser, no axe.
- This session did not re-fetch the issue or its status; it used the 2026-11-26 snapshot.

## 4. Concurrent edit warning

During this session another session created
`branches/3083103-candidate-describedby.patch`, `branches/3083103-candidate-tests.patch` and
changed `tests-proposal/.../ErrorAssociationTest.php` from 7 to 9 tests. Those files were not
touched here. Do not overwrite them; read the newest coordination note in
`reports/infrastructure/` before committing.

## 5. Upstream state changed while this was being written (re-fetched 2026-12-01 13:26 UTC)

The issue now has **85 comments** (new: id 16854813) and the **newest open MR is !7080**, not
!15692:

| MR | Branch | Head | Updated | Note |
|---|---|---|---|---|
| [!7080](https://git.drupalcode.org/project/drupal/-/merge_requests/7080) | `3083103-programmatically-associate-error-11` | `32d4ece44541` | **2026-11-26T21:18:58Z** | newest; a **core-level** approach (injects the renderer into `Core\Form\FormErrorHandler`, renders each error as HTML with an id, changes two templates) |
| [!15692](https://git.drupalcode.org/project/drupal/-/merge_requests/15692) | `3083103-improve-error-accessibility` | `ed60e948ec19` | 2026-05-07 | what the Lab evaluated on 2026-11-26 |
| [!1063](https://git.drupalcode.org/project/drupal/-/merge_requests/1063) | `3083103-programmatically-associate-error` | — | old | historical |

So the Lab's recorded comparison is of a **superseded head**. That does not invalidate it — it is
still the evidence for that revision — but the current proposal has not been evaluated.

### Comment #85 independently confirms the recursion diagnosis

martijn snapper, 2026-11-26 (comment id 16854813), reports the same defect and cause this session
measured from source and behaviour:

> "FormErrorHandler::setElementInlineErrors() … recurses into every array value of the form,
> including properties such as #groups. RenderElementBase::processGroup() stores a reference to
> the form state groups on each grouped element (`$element['#groups'] = &$groups;`), and those
> groups hold references back to the grouped elements."

and proposes exactly the fix reached here: recurse only into `Element::children()`, with a unit
test (`testGroupReferencesDoNotRecurse()`) that hangs without it. The comment also asks whether
`setTableElementInlineErrors()` is still needed, because it is never called — which matches the
existing Lab source review calling it dead code.

**Consequence:** do not re-report the recursion upstream, and do not ship a second fix for it.
Build on #85's change and its unit test.

### !7080 cannot be evaluated on current main as it stands

Applying `!7080` to core `0387fb948f7` (excluding only its `FormTest.php` hunk, which conflicts)
and enabling `inline_form_errors` produces a fatal error:

```
Fatal error: Type of Drupal\inline_form_errors\FormErrorHandler::$renderer must be omitted
to match the parent definition in class Drupal\Core\Form\FormErrorHandler
```

Cause: !7080 adds an untyped `protected $renderer` to the core class, while the module subclass
now declares a **promoted, typed** `RendererInterface $renderer`. That is a portability defect of
the MR relative to current core (its merge base is `496796e0a3e9`), not a defect on its own base.
The same class of defect was already recorded for !15692 against current `main`.

Because the page 500s before validation, **the grouped-form recursion question cannot be answered
for !7080 from this head**. It should be re-checked after a reroll. Structurally it is promising:
it has no `setElementInlineErrors()` traversal at all, so it cannot have the `#groups` cycle; it
is much closer to the "carry the id with the error content" direction the Lab recommendation and
the proof of concept favour.
