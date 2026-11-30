# Manual assistive technology guide: #3642299

**DRAFT.** For a person using a real screen reader. The lab records the computed accessibility tree and a synthetic screen
reader's interpretation; neither is a substitute for this guide. `AGENTS.md` rule 7 says so, and it is repeated here so nobody
mistakes the automated snapshots for a pass.

Write findings to `reports/issues/3642299/manual/` and run `node scripts/coverage.mjs 3642299` afterwards.

## What to test, by route

All routes are under `/admin/config/development/lab-radios-3642299`. Log in to the site you test, and record which side
(Before or After) and which theme it rendered in.

| Route | What to listen for |
|---|---|
| `/static` | Group name announced once with the required state; each option announced with its own name; the required state not repeated on every option. |
| `/static`, visually hidden title group | The group still has a name, even though nothing is shown. |
| `/values` | Option names match what you see; unusual values do not produce odd speech; the `_none` and other-empty groups are understandable. |
| `/states` | After a trigger changes a group, is the new required state discoverable at the group, and is nothing announced that contradicts what is on screen? |
| `/isolation` | Move between groups inside one container: do you hear which group you are in, and does ticking the container trigger change what you hear at the unrelated groups? |
| `/validation`, `/errors` | Submit empty: summary announced, links described usefully, error associated with the group when you reach it, and the required state explained. |
| `/custom-validity` | Whether the fixture's message is announced as belonging to the option, and whether it is still there after a required-state change. |
| `/ajax` | After a rebuild, is anything announced at all? Do you know the wrapper changed? Is the new option reachable and named? |
| `/semantics` | Per-option description: does it attach to that option, or get read for all of them? Long description: is it reachable and skippable? |
| `/keyboard` | The three-point check: group name, selected state, and position within the group (does it say "2 of 3"?). |
| `/multiple-forms` | Two forms with the same names: while in the first, do you hear the second form's context, or only its own? |

## VoiceOver (macOS, Safari)

1. Turn VoiceOver on (Cmd+F5), open the route, and use VO+Right to read through the page.
2. Enter a radio group with VO+Shift+Down, then use VO+Left/Right inside it. Record what is announced at the group and at each
   option, and whether the required state is announced once or repeatedly.
3. Use Control+Option+Space to select an option, then check the interaction announcements (selected, not selected).
4. Submit an empty required form and follow the error summary with VO+Space. Record where focus lands and what is announced.

## NVDA (Windows, Firefox or Chromium)

1. Use browse mode to read the group's legend, then focus the group with Tab or F.
2. Use arrow keys inside the group and record the announcement for each option (name, role, state, position).
3. Use NVDA+F7 or the elements list to check the group's name is exposed once.
4. Submit empty and follow the error summary; record the announcement and the focus destination.

## JAWS (Windows), TalkBack (Android), or another AT

Same four checks: group name once, option name and state, position, and the error path. Note the AT and version, the browser,
and any setting that changed the result (verbosity, forms mode, reading tables).

## What to record

For each route: AT and version, browser and version, OS, the exact announcement text you heard (or a close paraphrase marked as
such), what you expected, and whether it blocked the task. Distinguish:

- **DOM inspection** — what the markup says.
- **Accessibility tree inspection** — what the browser exposes (the lab records this automatically).
- **Simulated screen reader** — the lab's synthetic voice; useful but not a person.
- **Actual screen reader** — this guide. This is the one that counts.

## Known gaps to state in any report

No real VoiceOver, NVDA, JAWS or TalkBack pass is included in the automated evidence. If this guide has not been completed,
every document that links it must keep saying so, and no claim about "screen reader support" may be made from the lab's
snapshots alone. Simulated speech may differ from a real screen reader in wording, order and interruptions; record what you
hear, not what the synthetic output said.
