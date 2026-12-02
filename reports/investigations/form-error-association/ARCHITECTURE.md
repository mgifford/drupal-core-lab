# Form error identity: from validation to the rendered DOM

**Status: DRAFT — not reviewed by a person.** Verified against Drupal core `0387fb948f7`
(2026-11-25) unless a row says otherwise. This document describes the mechanism the four
issues share; it does not propose one.

## 1. Why identity is not one thing

Four different questions are asked of a form error, and they are answered at four different
points in the lifecycle:

1. **Which element owns the error?** — a question about the value tree (`#parents`).
2. **Which rendered element should the user be sent to?** — a question about the DOM.
3. **Which rendered error content describes the error?** — a question about the theme.
4. **Which IDREF should a screen reader follow?** — a question about ARIA, and it may point
   at (2) or (3), or neither.

Core has a mechanism for (1). It has no single mechanism for (2), (3) or (4). That is the
origin of all four issues.

## 2. The identifiers, and what each one actually is

| Concept | Set where | Meaning | Consumed by |
|---|---|---|---|
| `#parents` | `FormBuilder::doBuildForm()` | The **logical value path**. For `$form['a']['b']` with `#tree`, `['a','b']`. This is what submitted values are keyed by. | `FormState::setError()`, `FormElementHelper::getElementByName()`, `#parents`-based limits |
| `#array_parents` | `FormBuilder::doBuildForm()` | The **render-array position**. Includes structural keys that are not value keys (for example a field widget's `widget` and delta). | `setElementErrorsFromFormState()`, `NestedArray::getValue()` |
| `setErrorByName($name)` | caller | Stores the error under an arbitrary string key. **Performs no lookup.** | `displayErrorMessages()` |
| `setError($element)` | caller | Stores under `implode('][', $element['#parents'])` — i.e. a `#parents` key. | same |
| `#id` | `FormBuilder` (or author) | The Form API identifier. **Not necessarily rendered.** | pristine summary link fragment |
| `#attributes['id']` | author, or `CompositeFormElementTrait` (`#id . '--wrapper'`) | Merged over the template's `id` by `ThemeManager::render()`, so it **wins in the HTML**. | final DOM id |
| Final DOM ID | theme template + `FormPreprocess` | `FormPreprocess` seeds `attributes.id` from `#id`; `ThemeManager` then merges `#attributes`. A theme may print neither. | the browser, the summary link, ARIA IDREFs |
| Error-summary link | `inline_form_errors\FormErrorHandler` | A `<a href="#fragment">` inside the messages region. | the user |
| Error message ID | theme (`form-element.html.twig` and overrides) | The id on the error container. `default_admin` renders **no** id on it. | `aria-errormessage` / `aria-describedby` |
| `#group` | author | Assigns an element to a group element. Core links the two **by reference** through `#groups`. | vertical tabs, details, fieldsets |

Two facts to keep separate:

- `#parents` and `#array_parents` **diverge for real Field API widgets**. A text field's item
  container has `#array_parents` `['field_x','widget',0]` while its value child has `#parents`
  `['field_x',0,'value']`.
- `#id` and `#attributes['id']` **diverge whenever an author or a composite element sets the
  latter**. `CompositeFormElementTrait` does it for every radio/checkbox group, producing
  `edit-colour--wrapper`.

## 3. The path, step by step

1. **Build.** `FormBuilder::doBuildForm()` assigns `#parents`, `#array_parents`, `#name`, and
   `#id`. Composite elements set `#attributes['id'] = #id . '--wrapper'`.
2. **Validate.** Errors are recorded as strings keyed by name:
   - `FormState::setErrorByName($name, $message)` → `$errors[$name] = $message`. It stores the
     string and nothing else.
   - `FormState::setError()` → delegates to `setErrorByName(implode('][', $element['#parents']))`.
   - Entity constraint violations → `ContentEntityForm::flagViolations()` calls
     `setErrorByName(str_replace('.', '][', $violation->getPropertyPath()))`, then
     `EntityFormDisplay::flagWidgetsErrorsFromViolations()` asks each widget for its
     `errorElement()`. **This is where the text widgets returned the wrong element.**
3. **Resolve the owning element.** `inline_form_errors\FormErrorHandler::displayErrorMessages()`
   calls `FormElementHelper::getElementByName($name, $form)`. That helper compares
   `implode('][', $element['#parents']) === $name` **exactly**. It never looks at
   `#array_parents`. A name that is a prefix of the real path (`field_x` when the element is
   `field_x][0][value`) therefore does not match a leaf; it matches whichever element's
   `#parents` equals the name.
4. **Choose a fragment.** Three different rules exist in the proposals under review:
   - pristine: `$form_element['#id']`
   - !16520: `$form_element['#attributes']['id'] ?? $form_element['#id']`
   - !16017: for an element with `#field_name`, the parent wrapper's `#id`; otherwise `#id`
5. **Render.** `FormPreprocess::preprocessFormElement()` sets
   `$variables['attributes']['id'] = $element['#id']`. `ThemeManager::render()` then merges
   `$element['#attributes']` over `$variables['attributes']` (see the merge at
   `ThemeManager.php` lines 248-253). So `#attributes['id']`, when present, replaces `#id` in
   the HTML. The theme decides whether to print the id at all.
6. **Associate (only when Inline Form Errors is off, or the element opted out).**
   `FormErrorHandler::setElementErrorsFromFormState()` attaches `#errors` and
   `#children_errors` to elements, walking `Element::children()` and following `#group`.
   The theme prints the error text; whether that text has an id, and whether the control
   references it, is entirely a theme decision today.

## 4. Where each issue's defect occurs

| Issue | Stage | Mechanism | Observable |
|---|---|---|---|
| #3635418 | 3 (ownership) | `TextareaWidget::errorElement()` / `TextfieldWidget::errorElement()` return the item container, not `$element['value']`. The container's `#id` is never printed. | fragment `#edit-field-x-1` matches 0 elements; the textarea is `#edit-field-x-1-value` |
| #3557245 | 4 (fragment choice) | `#id` is used even when `#attributes['id']` overrides it, and an element whose id is only an attribute gets no link at all. | fragment `#lab-fapi-id` while the DOM has `lab-rendered-id`; image widget fragment `#edit-field-image-0` while the input is `...-0-upload` |
| #3589057 | 3 → 4 | The error lands on an element (field widget container, or a container given only `#attributes['id']`) whose `#id` is not printed. The logical path matched correctly; the **navigation target** is wrong. | fragments `#edit-field-x`, `#edit-wrapper`, `#edit-wrapper-nested` all match 0 elements |
| #3083103 | 6 (association) | No core mechanism emits an ID with the rendered error content, so no reliable IDREF exists; both recorded proposals depend on a template variable that `default_admin` omits. | 16/16 error containers with `id: null` in `default_admin`; every `aria-errormessage` dangles |

## 5. Lifecycle diagram

```mermaid
flowchart TD
    accTitle: Form error identity from validation to the rendered DOM
    accDescr {
      A Drupal form is built with a logical value path, a render-array path and a Form API id.
      Validation records each error under a name string. Inline Form Errors resolves that name
      against the logical path, then chooses a fragment from either the Form API id, an
      attribute id, or a wrapper. If the chosen id is not printed by the theme the link dangles.
      Separately, the theme prints the error text, and only then can a screen reader reference
      it. The four issues under investigation fail at different boxes in this flow.
    }
    A[Build: #parents, #array_parents, #id, #attributes] --> B[Validate]
    B --> C{How was the error recorded?}
    C -->|setErrorByName name| D[errors key is a name string]
    C -->|setError / constraint path| E[errors key is #parents joined by ][]
    D --> F[getElementByName matches #parents exactly]
    E --> F
    F --> G{Element found?}
    G -->|no| H[Plain messenger error, no link]
    G -->|yes| I{Which id rule?}
    I -->|pristine #id| J[#id]
    I -->|MR 16520| K[#attributes id, else #id]
    I -->|MR 16017| L[parent wrapper #id for field widgets]
    J --> M{Is that id printed by the theme?}
    K --> M
    L --> M
    M -->|no| N[Dangling fragment: 3635418, 3557245, 3589057]
    M -->|yes| O[Link navigates]
    O --> P{Does it reach a focusable control?}
    P -->|no| Q[Scrolls to a non-actionable container]
    P -->|yes| R[Focus reaches the control]
    B --> S[setElementErrorsFromFormState: #errors and #children_errors]
    S --> T[Theme prints the error text]
    T --> U{Does the error content carry an id?}
    U -->|no| V[No association possible: 3083103]
    U -->|yes| W[aria-describedby / aria-errormessage can resolve]
```

### Text equivalent of the diagram

1. The form is built with a logical path, a render path, a Form API id and attributes.
2. Validation records the error under a name.
3. Inline Form Errors resolves the name against the **logical** path (`#parents`).
4. If no element matches, the message stays a plain message and no link is produced.
5. If an element matches, one of three id rules chooses a fragment.
6. If the theme does not print that id, the fragment dangles — this is the shared symptom of
   #3635418, #3557245 and #3589057, reached by three different routes.
7. If it is printed, the link navigates; it may still land on a container rather than a control.
8. In parallel, `setElementErrorsFromFormState()` gives each element its errors, the theme
   prints them, and only then can an ARIA reference exist — the #3083103 problem.

## 6. What follows from the model

- A fix that changes **which element owns the error** (#3635418) is independent of a fix that
  changes **which id is chosen** (!16520) and of a fix that changes **how the error content is
  identified** (#3083103).
- Two of the three summary-link issues are not independent: #3557245 and #3589057 both fail at
  step 4/5 ("is the chosen id printed?"). They differ in *why* the correct id is unknown.
  A single resolver could serve both, but only if it can answer "which rendered element should
  receive focus", which is more than "which id is in `#attributes`".
- #3083103's requirement cannot be met by any fragment choice: an `id` on the control is not an
  `id` on the error text. It needs a separate identity for the error content.

## 7. Limits of this document

- Read from source and confirmed by the Lab runs recorded in `../evidence/`; the theme
  behaviour (`default_admin` rendering no error-container id) is taken from the existing
  #3083103 evidence, not re-measured in this investigation.
- `#parents`/`#array_parents` divergence is stated from source; the Lab fixture's `#tree`
  containers do not reproduce a Field API widget's `widget` segment.
- Not covered: AJAX rebuild identity, BigPipe, and themes other than `default_admin`.
