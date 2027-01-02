# Accessibility review: #3593502, new Menu UI

**DRAFT.** 2027-01-02. MR !15975 at `0292d6159c619de41545314ed10dd27f5e6b1d2e`.

Tested in Chromium with real keyboard and mouse input, on a Standard install
with the Default Admin theme and 46 menu links. The checks ran twice with the
same results. The evidence is in [`a11y-2027-01-02/`](a11y-2027-01-02/). No real screen
reader was used, so statements about speech come from the page's markup and its
live regions. Success criteria are the reviewer's reading, for a person to confirm.

## Works well

- Arrow keys, Home, End, expand, collapse, pick up, move, nest, drop and Escape all work from the keyboard.
- Picking up a row announces where it will land and which keys to use. Each step is announced.
- The focused row has a 4px outline in light, dark and forced colours, and a picked-up row stays distinct.
- The sticky Save bar does not cover the focused row, at 320 by 640 or 320 by 256.
- Clicking the handle, then a row, is an alternative to dragging.
- Save keeps focus on the button and announces "Changes saved."
- The keyboard help dialog opens with focus inside and returns it on close.

## Fix first

1. **Rows away from the screen are emptied.** Cells in rows well outside the
   viewport get `visibility: hidden` (9 of 36 rows at 1280 by 900). A screen
   reader's browse mode, lists of links and find in page all miss them. axe
   reports it as critical (`aria-required-children`). SC 1.3.1, 4.1.2.
   `content-visibility: auto` may save the same rendering work while keeping the
   content available; that is untested here.
2. **Moving has no control that assistive technology can reach.** The handle is
   an `aria-hidden` span, and a row moves only from Space or Shift with an arrow
   key. That leaves out touch screen readers, and voice control has nothing
   to name. The classic form has a named handle and weight fields. A "Move"
   item in each row's operations menu would cover it. SC 4.1.2.
3. **Escape from a search result loses focus.** With the Navigation sidebar
   expanded, focus goes to the page body. Navigation answers Escape by clicking
   its own button, and the search panel treats that as an outside click. The
   panel itself listens for Escape only in the field. It should listen on the
   results too, stop the key there, and return focus to the field. SC 2.4.3.
4. **Cancel loses focus and says nothing.** It reloads the page, so focus starts
   again at the top, with no message that changes were discarded. It also
   discards without asking. SC 2.4.3, 4.1.3.
5. **Low contrast in dark mode.** The result count and breadcrumbs in the search
   results are 3.48:1 (#9e9fa0 on #47474c). SC 1.4.3 needs 4.5:1.

## Should fix

6. **Every checkbox is called "Enabled".** The classic form says "Enable About us menu link". SC 2.4.6.
7. **The expand button has no state.** `aria-expanded` is on the row only. The button says "Toggle children of Services" whether open or closed. SC 4.1.2.
8. **Position is wrong while carrying.** After two steps down, the row still says 6 of 36 when it is 8th.
9. **"Item moved." does not say which item or where.** Shift with an arrow key does name the item.
10. **The whole result list is a live region.** Each search can read out up to 25 results with an "Edit" link each. Announce only the count.
11. **The count stops at 25.** Searching "Filler" says "25 results" when 30 links match.
12. **Save has no visible confirmation.** The unsaved notice disappears, but nothing says the save worked.

## Noted

- At 320 pixels the page scrolls sideways (413 wide). The classic form does too (372), and data tables are exempt from SC 1.4.10, but the operations column is off screen.
- axe flagged the unsaved notice in forced colours. That is a false alarm: the screenshot shows readable system colours.

## Not tested

Real screen readers, touch, voice control, Windows contrast themes, Firefox,
Safari, right-to-left, and large menus on this revision.

## Repeat it

On a fresh Standard install with the merge request applied (PHP 8.5), from the
Drupal root, run `seed.php`, then from the lab:

```shell
LAB_ADMIN_PASS=<password> node tools/playwright/a11y-3593502.mjs --base=<url> --out=<folder> --axe=<path to axe.min.js>
```
