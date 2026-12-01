# Manual keyboard guide: #3642299

**DRAFT.** For a person, at a real keyboard. The lab's evaluator presses keys through Playwright's own input path, which is
better than script-generated DOM events but is still not a person's pass: it does not catch a focus ring that a person cannot
see, a group that a person cannot tell apart, or a Tab order that only feels wrong.

Record what you did and what you saw in `reports/issues/3642299/manual/` using the viewer's downloaded log when possible, then
run `node scripts/coverage.mjs 3642299` so the manual row stops showing as a gap.

## Before you start

- Start the pair: `node scripts/lab-env.mjs start 3642299-pinned` and open the viewer.
- **Log in both** frames, and turn Mirror **off** for every step below. Only one document can hold real focus at a time, so a
  mirrored key press is not evidence about focus.
- Work in one frame at a time. Say which frame you are in when you write it down.
- Note the theme the page actually rendered in (the viewer shows it; Default Admin is the default).

## The routes

All under `/admin/config/development/lab-radios-3642299`:

| Route | What it is for |
|---|---|
| `/` | The index; check that every link is reachable by Tab and Enter. |
| `/static` | Tabbing in and out of ordinary groups. |
| `/values` | Groups with unusual option values; keyboard behaviour should not change. |
| `/states` | Triggers that make groups required; operate them from the keyboard only. |
| `/isolation` | The primary page: independent and nested groups sharing a container. |
| `/validation` | Submit from the keyboard and recover from the error. |
| `/custom-validity` | The same, with a message the fixture sets. |
| `/ajax` | Triggers that rebuild a wrapper; check where focus lands afterwards. |
| `/semantics` | Groups with hidden titles and long descriptions; names matter more than keys. |
| `/errors` | Error summary and inline errors after a keyboard submit. |
| `/keyboard` | Purpose-built: disabled options, a group that can be hidden while focused. |
| `/presentation` | Long labels and narrow widths; watch the focus ring and wrapping. |
| `/multiple-forms` | Two forms with the same input names on one page. |

## Steps

Do each in both frames and record the two results separately.

1. **Tab into the first group on `/static`.** How many Tab presses to reach the required group? Once inside, do the arrow keys
   move between options, and does Tab leave the group in one press rather than one press per option?
2. **Tab through the whole form.** Is the focus indicator visible on every option you land on, in light and in dark? Is any
   option skipped that you expected to reach?
3. **`/keyboard`, group with a disabled middle option.** Focus the first option and press ArrowDown twice. Does the selection
   reach the third option, or does it get stuck or jump out of the group?
4. **`/keyboard`, hide the focused group.** Focus an option in the group that can be hidden, then Tab to the checkbox and press
   Space. Where is focus now? Press Tab once: where does it go? Record the actual element.
5. **`/states`, toggle every trigger with the keyboard only.** After each toggle, Tab to the affected group and use arrows. Does
   the group still behave like a radio group (one stop, arrows select)?
6. **`/isolation`, tick Require container, then Tab through the whole page.** How many groups does the state have to reach for
   you to get through the form, and does the required information make sense at each group you now must complete?
7. **`/ajax`, tick Add a third option with the Space key.** Where does focus land after the wrapper is replaced? Can you reach the
   new option with Tab and select it with the arrows?
8. **`/validation`, submit with Enter and nothing selected.** Where does focus go? Can you reach the first invalid group with the
   keyboard and fix it? Submit again.
9. **`/presentation` at a narrow window (about 320 CSS px).** Is the focus ring still visible and not clipped? Do long labels
   wrap without hiding the control?
10. **Force a screen reader off if you use one** (this section is keyboard only). Note anything that was surprising.

## What to write down

For each step: route, frame (Before or After), browser and version, theme, OS, what you pressed, what you expected, what
happened, and whether it is a barrier for the task ("I could not choose an option and submit"). A screenshot of the focus ring is
useful; a screenshot of a page in a state you did not reach is not.

## What this guide does not cover

- Screen reader output: see [`MANUAL-AT.md`](MANUAL-AT.md).
- Forced colours, dark mode and zoom: the viewer's conditions toolbar covers them, and the automated matrix records what was
  actually run (`COVERAGE.md`).
- Anything about a candidate patch: there is no candidate yet, so every step compares core with core.
