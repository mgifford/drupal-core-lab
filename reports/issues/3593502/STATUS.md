# #3593502 status

**DRAFT.** Checked 2027-01-02. Re-check the issue page before citing it.

| Item | Current |
|---|---|
| Issue | [#3593502](https://www.drupal.org/project/drupal/issues/3593502), Needs review, 43 comments, last changed 2026-12-24 |
| Tags | Needs accessibility review, Needs usability review |
| Merge request | [!15975](https://git.drupalcode.org/project/drupal/-/merge_requests/15975), open, revision `0292d6159c619de41545314ed10dd27f5e6b1d2e` |
| Modules | `menu_ui_treegrid` (was `menu_tree_ui`), `treegrid`, `treegrid_reorder` |
| Lab patch | `branches/patch-1-mr-15975-0292d615.patch` |
| Lab variants | `3593502-current`, `3593502-latest` |
| Accessibility | [`A11Y-REVIEW.md`](A11Y-REVIEW.md): reviewed 2027-01-02, problems open |

The review threads on the merge request could not be read: GitLab asks for a
login. Dave Reid mentions one in comment #39.

## What changed since the October review

The October review was of `6d566c31`. Each item was checked in the code of
`0292d615`.

| October finding | Now |
|---|---|
| Early clicks sent an empty CSRF token | Fixed: the token is rendered into the page |
| No tests for dismissing search results | Fixed: `MenuUiTreegridSearchTest` covers Escape in the field and an outside click |
| No forced-colours styles for moving | Fixed, and seen working in emulated forced colours |
| Wide levels loaded without a bound | Changed: 200 rows per request. Not measured again |
| Search missed static links | Changed: comment #41 says every link is found. Not tested |
| A failed Save could be partial | Changed: comment #41 describes a stored plan that the next Save finishes. Not tested |

The lab interdiff is therefore superseded. It stays in the repository as the
record of what was proposed.

## History

- [`SUMMARY-2026-10-16.md`](SUMMARY-2026-10-16.md), [`STATUS-2026-10-16.md`](STATUS-2026-10-16.md), [`INTERDIFF.md`](INTERDIFF.md), [`FOLLOW-UP-PATCH.md`](FOLLOW-UP-PATCH.md): the October review.
- [`EVIDENCE.md`](EVIDENCE.md): memory measurements of the unchanged form.
- `STATUS-<date>.md`: automatic snapshots.
