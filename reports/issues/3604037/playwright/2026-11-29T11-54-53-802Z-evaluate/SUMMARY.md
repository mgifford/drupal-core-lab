# #3604037 evaluation (3604037-review-fixes)

Run 2026-11-29T11:54:53.805Z. Before `baseline-3604037-review-fixes`, After `issue-3604037-review-fixes` (the registered After configuration). Browser chromium 159.0.8154.6, viewport 1000x900. Automated measurements are a DRAFT: they do not replace a person's look in each mode.

## Run identity

| | Value |
|---|---|
| Core | {"url":"https://git.drupalcode.org/project/drupal.git","commit":"1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833"} |
| Before patches | reports/issues/3604037/branches/3604037-mr17947-18339ce7.patch |
| After patches | reports/issues/3604037/branches/3604037-mr17947-18339ce7.patch<br>reports/issues/3604037/branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch |
| Commits | before `1196ce0d2e 2026-11-25`, after `1196ce0d2e 2026-11-25` |
| Patch hashes | {"before":[{"path":"reports/issues/3604037/branches/3604037-mr17947-18339ce7.patch","sha256":"f02b49bcec5b81637c49addd1274e79bd2001670e3958719f884b7bc15366a7e"}],"after":[{"path":"reports/issues/3604037/branches/3604037-mr17947-18339ce7.patch","sha256":"f02b49bcec5b81637c49addd1274e79bd2001670e3958719f884b7bc15366a7e"},{"path":"reports/issues/3604037/branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch","sha256":"232a78d7b7be91d7185d9bc0822cd123bdff111ee4acbf8824105bca72b232b1"}]} |
| Identity | {"pin":"1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833","recipe":{"name":"repro_3604037","current":"1e9a4f9800303ea550f1e549103f49d066b26f684dedd08f3a92e65099d5c02d","before":"1e9a4f9800303ea550f1e549103f49d066b26f684dedd08f3a92e65099d5c02d","after":"1e9a4f9800303ea550f1e549103f49d066b26f684dedd08f3a92e65099d5c02d"},"base":{"before":"1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833","after":"1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833"},"problems":[]} |

## Mode: tabstates (active x contains errors)

### light

**before — no tab contains an error**

- `First group element` (selected: false, error: false); border rgba(0, 0, 0, 0); background rgba(0, 0, 0, 0); name "First group element"; indicator null; fields element
- `Second group element` (selected: true, error: false); border rgb(212, 212, 216); background lch(44.287 91.6142 288.155 / 0.15); name "Second group element(active tab)"; indicator null; fields element_2

**before — both tabs contain an error**

- `First group element` (selected: true, error: true); border rgb(212, 212, 216); background lch(44.287 91.6142 288.155 / 0.15); name "First group element(contains error)(active tab)"; indicator "(contains error)"; fields element
- `Second group element` (selected: false, error: true); border rgba(0, 0, 0, 0); background rgba(0, 0, 0, 0); name "Second group element(contains error)"; indicator "(contains error)"; fields element_2

Interaction states on the active tab that contains an error (before):

- **rest**: border rgb(212, 212, 216), background rgb(255, 255, 255), outline none
- **hover**: border rgb(212, 212, 216), background lch(44.287 91.6142 288.155 / 0.15), outline none
- **focus**: border rgb(212, 212, 216), background lch(44.287 91.6142 288.155 / 0.15), outline solid 4px rgb(0, 125, 250)
- **pointerDown**: border rgb(212, 212, 216), background lch(44.287 91.6142 288.155 / 0.15), outline solid 4px rgb(0, 125, 250)

**after — no tab contains an error**

- `First group element` (selected: false, error: false); border rgba(0, 0, 0, 0); background rgba(0, 0, 0, 0); name "First group element"; indicator null; fields element
- `Second group element` (selected: true, error: false); border rgb(142, 146, 156); background lch(44.287 91.6142 288.155 / 0.15); name "Second group element(active tab)"; indicator null; fields element_2

**after — both tabs contain an error**

- `First group element` (selected: true, error: true); border rgb(142, 146, 156); background lch(44.287 91.6142 288.155 / 0.15); name "First group element (contains error)(active tab)"; indicator " (contains error)"; fields element
- `Second group element` (selected: false, error: true); border rgba(0, 0, 0, 0); background rgba(0, 0, 0, 0); name "Second group element (contains error)"; indicator " (contains error)"; fields element_2

Interaction states on the active tab that contains an error (after):

- **rest**: border rgb(142, 146, 156), background rgb(255, 255, 255), outline none
- **hover**: border rgb(142, 146, 156), background lch(44.287 91.6142 288.155 / 0.15), outline none
- **focus**: border rgb(142, 146, 156), background lch(44.287 91.6142 288.155 / 0.15), outline solid 4px rgb(0, 125, 250)
- **pointerDown**: border rgb(142, 146, 156), background lch(44.287 91.6142 288.155 / 0.15), outline solid 4px rgb(0, 125, 250)

Images: `compare-tabstates-light-no-errors.png`, `compare-tabstates-light-errors.png`; per-side `tabstates-light-*.png`; interaction `tabstates-interaction-*.png`

### dark

**before — no tab contains an error**

- `First group element` (selected: false, error: false); border rgba(0, 0, 0, 0); background rgba(0, 0, 0, 0); name "First group element"; indicator null; fields element
- `Second group element` (selected: true, error: false); border rgb(67, 69, 74); background rgb(27, 27, 29); name "Second group element(active tab)"; indicator null; fields element_2

**before — both tabs contain an error**

- `First group element` (selected: true, error: true); border rgb(67, 69, 74); background rgb(27, 27, 29); name "First group element(contains error)(active tab)"; indicator "(contains error)"; fields element
- `Second group element` (selected: false, error: true); border rgba(0, 0, 0, 0); background rgba(0, 0, 0, 0); name "Second group element(contains error)"; indicator "(contains error)"; fields element_2

**after — no tab contains an error**

- `First group element` (selected: false, error: false); border rgba(0, 0, 0, 0); background rgba(0, 0, 0, 0); name "First group element"; indicator null; fields element
- `Second group element` (selected: true, error: false); border rgb(153, 153, 153); background rgb(27, 27, 29); name "Second group element(active tab)"; indicator null; fields element_2

**after — both tabs contain an error**

- `First group element` (selected: true, error: true); border rgb(153, 153, 153); background rgb(27, 27, 29); name "First group element (contains error)(active tab)"; indicator " (contains error)"; fields element
- `Second group element` (selected: false, error: true); border rgba(0, 0, 0, 0); background rgba(0, 0, 0, 0); name "Second group element (contains error)"; indicator " (contains error)"; fields element_2

Images: `compare-tabstates-dark-no-errors.png`, `compare-tabstates-dark-errors.png`; per-side `tabstates-dark-*.png`; interaction `tabstates-interaction-*.png`

### forced-light

**before — no tab contains an error**

- `First group element` (selected: false, error: false); border rgb(0, 0, 159); background rgba(255, 255, 255, 0); name "First group element"; indicator null; fields element
- `Second group element` (selected: true, error: false); border rgb(0, 0, 159); background rgba(255, 255, 255, 0.15); name "Second group element(active tab)"; indicator null; fields element_2

**before — both tabs contain an error**

- `First group element` (selected: true, error: true); border rgb(0, 0, 159); background rgba(255, 255, 255, 0.15); name "First group element(contains error)(active tab)"; indicator "(contains error)"; fields element
- `Second group element` (selected: false, error: true); border rgb(0, 0, 159); background rgba(255, 255, 255, 0); name "Second group element(contains error)"; indicator "(contains error)"; fields element_2

**after — no tab contains an error**

- `First group element` (selected: false, error: false); border rgb(0, 0, 159); background rgba(255, 255, 255, 0); name "First group element"; indicator null; fields element
- `Second group element` (selected: true, error: false); border rgb(0, 0, 159); background rgba(255, 255, 255, 0.15); name "Second group element(active tab)"; indicator null; fields element_2

**after — both tabs contain an error**

- `First group element` (selected: true, error: true); border rgb(0, 0, 159); background rgba(255, 255, 255, 0.15); name "First group element (contains error)(active tab)"; indicator " (contains error)"; fields element
- `Second group element` (selected: false, error: true); border rgb(0, 0, 159); background rgba(255, 255, 255, 0); name "Second group element (contains error)"; indicator " (contains error)"; fields element_2

Images: `compare-tabstates-forced-light-no-errors.png`, `compare-tabstates-forced-light-errors.png`; per-side `tabstates-forced-light-*.png`; interaction `tabstates-interaction-*.png`

### forced-dark

**before — no tab contains an error**

- `First group element` (selected: false, error: false); border rgb(255, 255, 0); background rgba(0, 0, 0, 0); name "First group element"; indicator null; fields element
- `Second group element` (selected: true, error: false); border rgb(255, 255, 0); background rgb(0, 0, 0); name "Second group element(active tab)"; indicator null; fields element_2

**before — both tabs contain an error**

- `First group element` (selected: true, error: true); border rgb(255, 255, 0); background rgb(0, 0, 0); name "First group element(contains error)(active tab)"; indicator "(contains error)"; fields element
- `Second group element` (selected: false, error: true); border rgb(255, 255, 0); background rgba(0, 0, 0, 0); name "Second group element(contains error)"; indicator "(contains error)"; fields element_2

**after — no tab contains an error**

- `First group element` (selected: false, error: false); border rgb(255, 255, 0); background rgba(0, 0, 0, 0); name "First group element"; indicator null; fields element
- `Second group element` (selected: true, error: false); border rgb(255, 255, 0); background rgb(0, 0, 0); name "Second group element(active tab)"; indicator null; fields element_2

**after — both tabs contain an error**

- `First group element` (selected: true, error: true); border rgb(255, 255, 0); background rgb(0, 0, 0); name "First group element (contains error)(active tab)"; indicator " (contains error)"; fields element
- `Second group element` (selected: false, error: true); border rgb(255, 255, 0); background rgba(0, 0, 0, 0); name "Second group element (contains error)"; indicator " (contains error)"; fields element_2

Images: `compare-tabstates-forced-dark-no-errors.png`, `compare-tabstates-forced-dark-errors.png`; per-side `tabstates-forced-dark-*.png`; interaction `tabstates-interaction-*.png`

