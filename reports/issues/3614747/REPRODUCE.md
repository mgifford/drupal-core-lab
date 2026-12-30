# Reproduce the Inline Form Errors comparison

## Offline fixtures

1. Download [compare.html](compare.html) and open it locally with JavaScript enabled.
2. Use Side by side. Select one, two and three errors. Tab to each error link in both panes and press Enter. Check that the matching sample field receives focus.
3. Select **2 errors with comma-list CSS**. Check the markers, then inspect the saved Chromium trees and virtual transcripts. Try Onion skin and Difference to isolate the layout change.

The page embeds fixed HTML and recorded data. Its controls do not run a new accessibility audit. Only the links and sample fields are interactive inside the panes.

## Live verification still needed

On two matching Standard installations with Inline Form Errors enabled, use the [recorded core and MR revisions](EVIDENCE.md). Apply only MR !17931 on After. Use the same theme and cache settings on both sides.

1. Visit /user/login while signed out. Submit both fields empty, bypassing native required-field validation if necessary to trigger Drupal validation.
2. Inspect the error list, its classes and computed styles. Record whether item-list.module.css loaded. Repeat with that library attached to both pages.
3. With VoiceOver in Safari, move through each summary one item at a time. Record the exact speech, navigation stops, punctuation setting, OS and browser versions.
4. Activate each link and record focus. Compare with the offline fixtures before drawing conclusions about the live site.
