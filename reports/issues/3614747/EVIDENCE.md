# Drupal #3614747 • Error summary semantics
**DRAFT.** Isolated template comparison. See [reproduction steps](REPRODUCE.md).

30 December 2026 • [Issue](https://classic.drupal.org/project/drupal/issues/3614747) • [MR !17931](https://git.drupalcode.org/project/drupal/-/merge_requests/17931)

**The class removal preserved list structure, link order and focus in every fixture.** With no item-list stylesheet, Chromium exposed bullets both before and after. When Drupal’s item-list CSS was deliberately loaded, only Before exposed a comma between links. Guidepup virtual missed that distinction.

| Errors | Stylesheet | Chromium Before | Chromium After | Guidepup phrases per side |
|---|---|---|---|---|
| 1 | Absent | 1 marker | 1 marker | 10 |
| 2 | Absent | 2 markers | 2 markers | 15 |
| 3 | Absent | 3 markers | 3 markers | 20 |
| 2 | Present | 1 comma | 2 markers | 15 |

Counts cover the whole fixture. Both sides produced identical Guidepup sequences within each pair. Enter moved focus to the linked input in all 16 attempts. The Lab removes stylesheets before passing snapshots to jsdom. These results cannot predict whether VoiceOver says “bullet” or pauses on generated punctuation.

## Scope and reproducibility

The run used the [Lab capturePage helper](https://github.com/mgifford/drupal-core-lab/blob/main/tools/playwright/lib/tree-capture.mjs) on isolated PHP Twig renders. Before used Drupal base `1dec2b8cc1968e12eb4e66fc41d1859036ad4d66`. After applied only the template change from MR head `95ac2f7c73236811c8e1c2766e41ba1ca5e64213`. The summary template Git blobs matched the diff on both sides. The list template came from core/modules/system/templates. The stylesheet control used core/misc/components/item-list.module.css from the base.

The harness supplied static English links, labels and input targets, substituted English pluralization for Drupal translation and used a minimal attribute helper. No Drupal bootstrap, theme, form submission, JavaScript behaviours, DDEV, Safari or native screen reader ran. CSS presence was controlled, not measured on a site. This is evidence about the templates, not a full login or file-upload test.

Linux, PHP 8.4.29, Twig 3.27.0, Node 24.24.0, Chromium 158.0.8127.0, Guidepup virtual 0.37.1 and jsdom 31.3.0. AI-assisted test and report.

## Two-error comparison

### before-2

~~~text
RootWebArea "Error summary" focusable focused url=about:blank
  text "2 errors have been found:"
  list
    listitem level=1
      ListMarker "•"
      link "Username" focusable url=about:blank#edit-name
    listitem level=1
      ListMarker "•"
      link "Password" focusable url=about:blank#edit-pass
~~~

### after-2

~~~text
RootWebArea "Error summary" focusable focused url=about:blank
  text "2 errors have been found:"
  list
    listitem level=1
      ListMarker "•"
      link "Username" focusable url=about:blank#edit-name
    listitem level=1
      ListMarker "•"
      link "Password" focusable url=about:blank#edit-pass
~~~

### before-2-css

~~~text
RootWebArea "Error summary" focusable focused url=about:blank
  text "2 errors have been found:"
  list
    listitem level=1
      link "Username" focusable url=about:blank#edit-name
      text ","
    listitem level=1
      link "Password" focusable url=about:blank#edit-pass
~~~

### after-2-css

~~~text
RootWebArea "Error summary" focusable focused url=about:blank
  text "2 errors have been found:"
  list
    listitem level=1
      ListMarker "•"
      link "Username" focusable url=about:blank#edit-name
    listitem level=1
      ListMarker "•"
      link "Password" focusable url=about:blank#edit-pass
~~~

### Guidepup transcript shared by all four two-error captures

~~~text
document
2 errors have been found:
list
listitem, level 1, position 1, set size 2
link, Username
end of listitem, level 1, position 1, set size 2
listitem, level 1, position 2, set size 2
link, Password
end of listitem, level 1, position 2, set size 2
end of list
Username
textbox, Username
Password
textbox, Password
end of document
~~~
