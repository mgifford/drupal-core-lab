<!-- DRAFT for Mike to edit and post. Not posted. Evidence: A11Y-REVIEW.md. MR !15975 at 0292d615, tested 2027-01-02. Fetch the issue again before posting. -->

I tested !15975 (0292d615) with a keyboard, axe, dark mode and forced colours. Moving links from the keyboard works well, and each step is announced. I did not use a real screen reader.

These need fixing before the accessibility tag comes off:

- Rows outside the viewport have their cells hidden, so browse mode and find in page miss them.
- The move handle is hidden from assistive technology. Touch screen reader and voice control users have no control for moving a link.
- With the Navigation sidebar expanded, pressing Escape on a search result loses focus.
- Cancel reloads the page, loses focus and does not announce anything.
- In dark mode, search breadcrumbs have a contrast of 3.48:1. They need 4.5:1.

Smaller points: every checkbox is named "Enabled", the expand button does not expose its state, and "Item moved." does not name the item.

Generated with the help of an LLM.
