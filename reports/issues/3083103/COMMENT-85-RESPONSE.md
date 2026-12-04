Thanks, that reproduces. `setElementInlineErrors()` iterated every array value, so `#groups` was followed; because
`processGroup()` stores a reference back to the grouped element, the references cycle. I reproduced it in a disposable
core at `d29add7e`: with `memory_limit=64M` and a 10-second timeout the process exhausts memory after about 111,000
nested calls. Replacing the loop with `Element::children()` stops it; the child still gets its association and the
grouping element does not.

That method is only in the #84 patch, not in !15692, so the MR is not affected by the recursion. The Lab proof of
concept also avoids it: it extends core's existing `setElementErrorsFromFormState()`, which already walks
`Element::children()` and does not follow `#groups`.

`setTableElementInlineErrors()` is never called. If it were, it would need the same guard; I agree it should not be
called as written. A corrected candidate is in the Lab, with a unit test that builds the same cycle and a functional
matrix with Inline Form Errors enabled and disabled. Nothing has been posted or pushed.
