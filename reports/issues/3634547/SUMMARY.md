# CKEditor 5 tooltip contrast in Default Admin

[Drupal #3634547](https://classic.drupal.org/project/drupal/issues/3634547) · [Full patch](branches/3634547-ckeditor-tooltip-border.patch) · [Reproduce](REPRODUCE.md) · [Evidence](EVIDENCE.md)

Dark tooltips can blend into the editor. The candidate gives CKEditor’s tooltip a one-pixel solid border using Drupal’s existing admin text colour. The fill and text stay unchanged. This is a visual accessibility improvement. The tests do not establish a WCAG 1.4.11 failure.

| Before in dark mode | After in dark mode |
| --- | --- |
| ![The Bold tooltip blends into the editor.](screenshots/before-dark.png) | ![A thin light outline separates the Bold tooltip from the editor.](screenshots/after-dark.png) |

Local draft, 22 December 2026. No upstream submission. See [revision details](BRANCHES.md).
