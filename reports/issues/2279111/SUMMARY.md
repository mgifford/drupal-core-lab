# #2279111: Form API 'item' elements should not use the 'for' attribute

**DRAFT — simplicity pilot intake only.** This issue was added to the Lab to pilot the simplicity-review methodology
(`docs/SIMPLICITY.md`). It is **not** a full Before/After evaluation: no Drupal environment was built, no browser or
screen-reader pass was run, and the merge-request review threads could not be read (HTTP 401).

Issue: https://www.drupal.org/project/drupal/issues/2279111
Intake: [intake/BRIEF.md](intake/BRIEF.md) · Patches: [BRANCHES.md](BRANCHES.md) · Simplicity: [SIMPLICITY.md](SIMPLICITY.md)
· Independent review: [simplicity/review-agent.json](simplicity/review-agent.json)

## What was done

- The read-only intake snapshot was fetched on 2026-12-01 (45 comments, 11 related issues, two open merge requests).
- The two MR diffs (!16464 and !16441) were saved under `branches/` and profiled against core `0387fb948f7`.
- An independent review compared the newer !16464 with the earlier !16441. Both are `simpler-viable`; the newer
  proposal is smaller in production lines and changed test files.

## Not verified

- No PHPUnit, FunctionalJavascript, Nightwatch, PHPCS, PHPStan, browser, keyboard or screen-reader run.
- The MR review threads were unreadable; the issue is *Needs work* and says "see my comments on the MR".
- Whether `aria-describedby` on the role-less wrapper helps a real screen reader.
- The three theme overrides other than the system template are untested in the recorded patches.

Nothing was posted, pushed or modified upstream.
