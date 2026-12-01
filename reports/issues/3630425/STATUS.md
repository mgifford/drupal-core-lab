# Status: 2026-11-28

Drupal issue: **Reviewed & tested by the community** (status 14), unassigned, last changed 2026-11-27, 14 comments.

- MR **!17622** is open, targets `main`, and is not a draft. Head `090a74cd28aa448aa506413b02abf5c7935e21a2`, last updated
  2026-10-29. Head pipeline [#1023204](https://git.drupalcode.org/issue/drupal-3630425/-/pipelines/1023204) is `success` /
  "passed with warnings": every required job passed; the two PHP 8.6 Unit jobs failed but are `allow_failure`, and the
  test-only job is manual, so it did not run. Merge status `can_be_merged`, no conflicts.
- The live `.diff` is byte-identical to the lab's captured patch
  [17622-090a74cd28aa.patch](branches/17622-090a74cd28aa.patch) (SHA-256 `b459af60…`, 2,023 bytes), so the revision the lab
  evaluated on 2026-11-26 is still the MR head.
- Issue comments: #12 hid the earlier `!17421` branch; #13 (mgifford) records a code review and a Tugboat replication;
  #14 (dries) is "+1".
- MR **!17421** (11.4.x) remains open but its branch is hidden. It is provenance only: the 2026-11-26 results belong to
  !17622 and must not be attributed to it.

## Not verified

- **Review discussions.** The GitLab notes/discussions API answered HTTP 401 on 2026-11-28, so the outstanding thread count
  and whether each note is addressed are unknown. This is the gap in "outstanding review discussions are addressed".
- **Real VoiceOver.** Still not completed; the two Safari automation attempts are recorded in SUMMARY.md.
- **A fresh run on current core `main`.** The evidence is the 2026-11-26 comparison at pinned `dbfce851242d`; nothing was rebuilt
  today.

Machine-readable snapshot: [status.json](status.json) and [STATUS-2026-11-28.md](STATUS-2026-11-28.md).
