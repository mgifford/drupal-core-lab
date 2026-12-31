# #3614747 Inline Form Errors summary

**DRAFT** · [Drupal issue](https://classic.drupal.org/project/drupal/issues/3614747) · [MR !17931](https://git.drupalcode.org/project/drupal/-/merge_requests/17931)

Download [compare.html](compare.html) and open the saved file in a browser. It contains the isolated fixtures and recorded results. No server is needed.

Choose **2 errors with comma-list CSS**. The original summary uses a comma between links. The patch keeps a bulleted list. Without that stylesheet, the recorded Chromium trees matched for one, two and three errors.

Guidepup virtual reported identical list positions and link names within each pair, including the CSS case. It cannot settle how VoiceOver pronounces the markers. The next step is a live Drupal test in Safari.

- [Evidence and transcripts](EVIDENCE.md)
- [Reproduce the comparison](REPRODUCE.md)

Generated with the help of an LLM.
