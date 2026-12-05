# Raw design scans untracked, 2026-12-05

Closes P0 item 4 of [the 2026-12-01 handover](../../docs/HANDOVER-2026-12-01.md): "decide the raw evidence fate".
Nothing was deleted. The twelve files below stopped being tracked; every byte stays in `main`'s history and can be restored
with one command.

## Decision

| Option | Effect, measured on `main` at `7885d7c` | Chosen |
|---|---|---|
| Keep tracking them | 482.4 MB (460 MiB) in every checkout and every worktree, against the lab's own rule ([reports/README.md](../README.md), rule 3) and `.gitignore`, which already excluded them | no |
| Compress in place (`.json.gz`) | about 5x smaller in the tree, but adds new blobs that do not delta against the old ones: history grows, and the old blobs stay | no |
| Rewrite history to drop them | the twelve blobs cost only **12.2 MB packed** (JSON deltas well), so a force-push to `main` would save about 12 MB | no |
| **Untrack them; history is the backup** | each checkout is 460 MiB smaller once it merges this change; history unchanged; restore by commit and path | **yes** |

Why history is a sufficient backup: `main` changes only through pull requests and is never rewritten, and every commit from
`fd8d33f`/`a133d6c` (2026-11-27) to `7885d7cb64605b3c1370c5fb4ea9f52e949ca6b0` holds all twelve files. The SHA-256 column lets
anyone check a restored copy without trusting git. An optional extra pin, a tag such as `raw-evidence-2026-11` on `7885d7c`,
would protect them even from a future rewrite; it is not created, because pushing a tag needs the owner's approval.

## What stays tracked

Each run folder keeps what explains its result: `SUMMARY*.md`, `report*.html` and `results.json`, plus the compressed
`observations-3631337-pinned-2026-10-17T15-08-14-508Z.json.gz` (6.6 MB), which is the form the design collector now writes. The ten
small `SUMMARY.md` and `report.html` files under `reports/legacy/design-scans/` stay tracked; `.gitignore` now ignores only
`observations*.json` there instead of the whole folder, so no tracked file is also ignored (`reports-audit`: 22 such files
before, 0 after). No test, tool, script, workflow or `cloud/` page reads any of the twelve (searched 2026-12-05).

## The twelve files

| Path | Bytes | Blob | SHA-256 |
|---|---:|---|---|
| `reports/issues/3630425/playwright/2026-10-17T12-08-33-014Z-chromium-light-1280x900/design/observations.json` | 32144405 | `93ab0a6d27d556663fb068f4e65a4d89963694c6` | `6d23c35ea82e51d5405dcd8a613869673981831b2d6f03024e80110829a0c80f` |
| `reports/issues/3630425/playwright/2026-10-17T12-46-42-718Z-chromium-light-1280x900/design/observations.json` | 82627156 | `d2b30a59d84998c893d2906334564f104aea5577` | `6da4e17652610df485a2c85cc38b0cbe530e9414bfb9a567b96bf56a4b5c5935` |
| `reports/issues/3631337/playwright/2026-10-17T12-36-41-447Z-chromium-light-1280x900/design/observations.json` | 33889087 | `a2d9d07a04ce8124eff76d82f8bf747921e5581f` | `3a30cd6e0109adb10c3ee7e94acf6455e44836fd7cf079d4eec91c29b7107adc` |
| `reports/issues/3631337/playwright/2026-10-17T13-04-49-519Z-chromium-light-1280x900/design/observations.json` | 33891927 | `066149ce42dd548a1cceb33a99a501c58b014c08` | `ca3de61fc09e827eb7a28473ae612657214866b2ba9b582f5e842fe61d1e761b` |
| `reports/issues/3631337/playwright/2026-10-17T13-50-44-693Z-chromium-light-1280x900/design/Archive.zip` | 2403869 | `3c684cf6751695986fc24092fd7ef2e8e0ea2c1f` | `c043a2d80b2728ce8e05195c7f9949552b2063182db143fd5851708655e410a8` |
| `reports/issues/3631337/playwright/2026-10-17T13-50-44-693Z-chromium-light-1280x900/design/observations-3631337-pinned-2026-10-17T13-50-45-938Z.json` | 33887515 | `99da672fb57a295d00c06bb43d66fe4ebbc55c1b` | `e402c92c6e3ec2c8628788a7b396f1f0ab0665fac0706d3be859e6be628472a2` |
| `reports/issues/3631337/playwright/2026-10-17T14-07-50-092Z-chromium-light-1280x900/design/Archive.zip` | 8329437 | `04918907377e98df2e7f15c7f1dddbb60ef317cd` | `4481ac1602f0ba0ca41be4d0df9dedd639e2399ac42be1ddc02624efa374c627` |
| `reports/legacy/design-scans/forced-dark-more/design/observations.json` | 22151128 | `39a4b1c9df32cce028b6d69f6a9757d63f5dde73` | `6dd197eb4ef887222efd1586a4a6b353aba358628faf03ea22ea201c839cf499` |
| `reports/legacy/design-scans/more/design/observations.json` | 33888850 | `5f509bebc4097ad914d885bd0956d9b8d4c50084` | `3a52ff291fb26fb3c65b88488a96e7f62fe8d27ecaadea87d3a6b5a01c5efdee` |
| `reports/legacy/design-scans/reduced-motion/design/observations-3631337-pinned-2026-10-17T13-55-59-448Z.json` | 34102002 | `c1634c1135ddccd69cab39c7c3d1085fb7df1424` | `09c7d54f4fe7b63a521b04b25a45fe9fadfa0ee419dc30466e2cd790558b88b9` |
| `reports/legacy/design-scans/repeat-1/design/observations.json` | 82570383 | `ce6d938eec6c1e48cb481bea6fbded64a481e162` | `54fa625ca39901e4c163789e669382e33a9e2070f255e37c301a341b4014c01a` |
| `reports/legacy/design-scans/repeat-2/design/observations.json` | 82501695 | `87ca1aa980b0997349bd0e364d5b68dac88ba397` | `a28e6a37f74d1041698deabee7845929d0d9b74f4bf88ba087e3ca5f426343f7` |

Total: 482,387,454 bytes (460.0 MiB). Measured in a shallow clone at `7885d7c` with `git cat-file --batch-check='%(objectsize:disk)'`:
12.2 MB packed.

## Restore

From the lab root, for one file (the commit must be present: in a shallow clone, `git fetch origin 7885d7cb64605b3c1370c5fb4ea9f52e949ca6b0` first):

```bash
git restore --source=7885d7cb64605b3c1370c5fb4ea9f52e949ca6b0 --worktree -- reports/legacy/design-scans/more/design/observations.json
```

All twelve at once. The two patterns match exactly these twelve paths in that commit and nothing else, so a local edit to a
neighbouring `SUMMARY.md` or `report.html` is left alone (both checked on 2026-12-05):

```bash
git restore --source=7885d7cb64605b3c1370c5fb4ea9f52e949ca6b0 --worktree -- ':(glob)reports/**/design/observations*.json' ':(glob)reports/**/design/Archive.zip'
```

A restored file is ignored, so it never shows as a change. Check it with `shasum -a 256 <path>` against the table. Tested on
2026-12-05: `Archive.zip` (2.4 MB) moved away, restored with the command above, SHA-256 identical.

## What other checkouts see

When a checkout merges or pulls this change, git removes these twelve files from its working tree (they were tracked and
unmodified), which frees 460 MiB per checkout and per worktree. That is the intended effect. To keep a local copy, restore it
afterwards with the command above. In the shared checkout, run `node scripts/reconcile-checkout.mjs` before merging; a local
edit to one of these files would be reported as a decision, not overwritten.

## Not decided here

`reports-audit` still lists five tracked files above 5 MB. They are structured results, not raw scans, so this decision does
not cover them; the owner decides each one:

- `reports/info-yml/results.json` (6.3 MB)
- three `reports/issues/2951317/playwright/2026-11-29T*/results.json` (9.8 to 11.8 MB): the #2951317 runs
- the compressed `.json.gz` above (6.6 MB), kept by design

The largest issue folder overall is #3637339 (351.6 MiB, 1,080 images, 568 JSON files over 256 KiB; `evidence-budget --all`).
That is a budget question for its issue, not raw-scan output, and is left as it is.

AI-assisted: prepared with Claude Code. Every number above was measured in this checkout on 2026-12-05; nothing was deleted.
