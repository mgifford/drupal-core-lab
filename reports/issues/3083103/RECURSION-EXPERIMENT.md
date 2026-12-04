# Recursion in the August 6 `setElementInlineErrors()` (2026-12-01)

**DRAFT.** Reproduced in a disposable core copy, not on a built site. No DDEV was needed. The bounded run used a
10-second `timeout` and `memory_limit=64M`.

## What was run

- Core: `d29add7e` (a disposable copy of `envs/baseline-main`).
- Patch: `branches/3083103-aria-error-association-main.patch` (the August 6 proposal ported to `main`).
- Script: builds the reference cycle exactly as `RenderElementBase::processGroup()` does, then calls the protected
  method through reflection. It is a unit-level reproduction, not a form submission.

```php
$groups = [];
$form['group'] = [
  '#type' => 'details',
  '#id' => 'edit-group',
  '#parents' => ['group'],
  '#array_parents' => ['group'],
];
$element = &$form['group'];
$groups[implode('][', $element['#parents'])]['#group_exists'] = TRUE;
$element['#groups'] = &$groups;
$groups['my_group'][] = &$element;
$form['group']['field'] = [
  '#type' => 'textfield',
  '#id' => 'edit-group-field',
  '#parents' => ['group', 'field'],
  '#array_parents' => ['group', 'field'],
  '#errors' => 'Required.',
  '#validated' => TRUE,
];
```

The cycle is `form['group']` → `#groups` → `groups['my_group']` → reference back to `form['group']` → `#groups` → …

## Unfixed August 6 method

```sh
timeout 10 php -d memory_limit=64M -d max_execution_time=5 repro_recursion.php
```

Result:

```
PHP Fatal error:  Allowed memory size of 67108864 bytes exhausted (tried to allocate 4096 bytes)
  in .../inline_form_errors/src/FormErrorHandler.php on line 77
```

The stack contained about 111,000 nested `setElementInlineErrors()` calls; exit code 255. The method iterated every
array value, so `#groups` and the back-reference were followed even though they are not element children.

## Fixed method

```php
foreach (Element::children($elements, TRUE) as $key) {
  if (is_array($elements[$key])) {
    $this->setElementInlineErrors($elements[$key]);
  }
}
```

Same command: returns; the child receives `aria-describedby="edit-group-field--error-message"`; the grouping element
receives no association. The unit test in the candidate builds the same cycle and asserts the call returns in under a
second.

## The proof of concept

The Lab PoC does not add `setElementInlineErrors()`. It extends core's existing `setElementErrorsFromFormState()`,
which already walks `Element::children()`. The PoC therefore avoids the reported recursion by construction. It does have
other defects (render array passed to Messenger, `aria-errormessage` on group roles, a changed `#error_no_message`
contract); the 2026-12-01 candidate corrects those without adding a traversal.

## The dead table method

The August 6 patch also adds `setTableElementInlineErrors()`, which is never called. If it were called, it would need
the same `Element::children()` guard. The candidate does not add it; table and tableselect associations are left to
#2848307.

## Limits

This establishes the recursion and the fix at the method level. It is not a form submission, a browser run, or a real
screen-reader pass. The full functional evidence is in
[CONSOLIDATED-2026-12-01.md](CONSOLIDATED-2026-12-01.md).
