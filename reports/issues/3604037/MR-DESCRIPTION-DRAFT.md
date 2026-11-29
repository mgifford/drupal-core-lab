> **DRAFT — do not publish as-is.** The operator should rewrite the title and description in their own words and update the
> MR metadata by hand. Nothing was changed on drupal.org or GitLab by the Lab.

# MR !17947: title and description draft

## Title

Indicate validation errors in details, accordions and vertical tabs

The current title, "Use input border color for active vertical tab", comes from Kent Richards's first commit. It describes
one part of the change. The input border colour is still part of the change and is restored in this revision; the title
should describe the whole contribution.

## Description

### The problem

A field error inside a closed details section, an accordion item or an inactive vertical tab is invisible until the user
opens that group. On a long form, the user has to open every group to find the error.

### What this change does

- Marks a details element that contains a descendant element with an error: an error border, an error icon, an
  error-coloured label, and the `error` class.
- Opens the element, so the error is reachable.
- Adds a visually hidden "(contains error)" indicator to the summary, and therefore to the vertical tab name.
- Adds `data-child-error-count`, the number of descendant elements flagged with an error. This is not the number of invalid
  fields; one invalid composite element can flag several descendants. An invalid date yields `3`.
- Uses logical properties for the error border, so it follows the writing direction.
- Supports forced-colours mode with system colours.
- Uses the input border colour for the active vertical tab, so an active tab that contains an error stays distinguishable
  from an inactive tab that contains an error.

### Review corrections in this revision

The November 27 review of `18339ce7de` found that the revision reverted the approved active tab border colour, added a
"Details" fallback title in core, and lost the space between the tab title and the indicator. This revision:

- restores the approved border colour from `76350c2fb34`, which intentionally also affects active tabs without errors;
- removes the "Details" fallback title, so an existing title, including `"0"`, is preserved;
- moves the separating space into the indicator span in every core details template, and renders the indicator in the Umami
  and Starterkit templates;
- removes a `::after` rule that never generated a box, and a duplicated `.details.error` border rule;
- calculates `child_error_count` once, in `FormPreprocess`, from `#children_errors`;
- makes `childErrorIndicator` optional in both vertical tab JSDoc blocks;
- updates the Umami stylesheet baseline to the measured value.

### Theme compatibility

A theme that overrides `details.html.twig` must render the indicator itself. The space must sit inside the span, because
`vertical-tabs.js` moves the span into the tab after copying the first child node as the title. `visually-hidden` comes from
core's global `base` library. See the change record.

### Tests

- Unit: `DetailsTest`, covering an absent title, an empty title, `"0"`, an ordinary title, a translatable title, counts, and
  no error attributes when there are no errors.
- Kernel: `DetailsIndicatorTemplateTest`, covering Stark, Default Admin and Starterkit markup, the indicator space, and the
  absence of a fallback title.
- Functional JavaScript: tab names after JavaScript, and independent error groups, in Core and in Default Admin.
- `NodeEditFormTest` and `ElementsVerticalTabsTest` are unchanged.

### Not claimed

- The count is not a count of independent validation errors.
- Accessibility verification by a person, real screen readers, and real Windows High Contrast are outstanding.
