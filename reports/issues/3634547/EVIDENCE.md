# Evidence for #3634547

On 22 December 2026, Chrome 159 on macOS displayed the Basic block form in an isolated Drupal Standard installation using SQLite. Screenshots show the Bold tooltip before and after the patch. Ratios compare adjacent pixels at the middle of its right edge with the editor behind it.

| Mode | Before | After |
| --- | --- | --- |
| Dark | [1.54:1, no border](screenshots/before-dark.png) | [7.43:1, light border](screenshots/after-dark.png) |
| Light | [Original tooltip](screenshots/before-light.png) | [15.54:1, dark border](screenshots/after-light.png) |
| Emulated forced colours | [Original tooltip](screenshots/before-forced.png) | [21:1, white border](screenshots/after-forced.png) |

The dark editor surface was #3b3b3f. Its neighbouring pixel changed from the #121c2b fill to the #d2d3d3 border. Tooltip text remained white. Tooltip-scoped axe checks found no violations on the patched side in these three modes. Axe does not establish whether the edge is sufficiently perceptible.

The Lab pinned patch check, Stylelint and generated CSS check passed. A second run through the isolated Lab viewer loaded the form on two separate SQLite sites. The dark-mode Bold tooltip had a 0px border on Before and 1px on After. Both viewer probes returned the expected results.

DDEV, the latest-main variant, Firefox, Safari, actual high-contrast settings, manual keyboard, screen reader, zoom and low-vision user testing remain unverified.
