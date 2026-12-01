# Issue demonstrations on GitHub Pages

A small, self-contained HTML demonstration can make an accessibility change understandable without installing Drupal,
DDEV or any other infrastructure. This page is the convention for publishing one per issue.

Public URL pattern:

```
https://mgifford.github.io/drupal-core-lab/issues/<nid>/
```

The generated index of every published demonstration is `https://mgifford.github.io/drupal-core-lab/issues/`.

## Source layout

Put the demonstration in the issue's report directory, under `demo/`:

```
reports/issues/<nid>/
  SUMMARY.md          the report entry point; link the demonstration here
  EVIDENCE.md         the evidence; never copied to the site
  demo/
    index.html        required: the overview / comparison page
    before.html
    after.html
    ...
    demo.css
    demo.js
```

`reports/issues/<nid>/demo/` is the **publication boundary**. `scripts/build-cloud.mjs` copies that folder and nothing
else. The rest of the report, including raw evidence, screenshots, logs, intake, and any local paths, is never
published. A folder without `index.html` is ignored.

## Build behaviour

`node scripts/build-cloud.mjs`:

1. copies `reports/issues/<nid>/demo/**` to `cloud/issues/<nid>/**`;
2. generates `cloud/issues/index.html`, listing every issue with a demo and linking it;
3. removes files under `cloud/issues/` that no longer exist in any source demo, so a deleted page does not linger;
4. with `--check`, fails when any generated file is missing or different. CI runs this on every pull request.

Commit the generated `cloud/` output with the demo, exactly as for `cloud/variants.json` and `cloud/index.html`.

The published Lab home page links to `issues/`; that link is a `data-static-only` element in
`tools/compare/index.html`, so it appears on GitHub Pages and is hidden in the local viewer.

## Requirements for a demo

- Plain HTML, CSS and minimal vanilla JavaScript. No framework, no external script, no font or image dependency.
- Every page works from the filesystem and from GitHub Pages: relative links only (`before.html`, `demo.css`, `../`).
- Responsive: no fixed widths, readable at 320 px and at 200% text size.
- Keyboard operable controls, visible focus, native elements before ARIA.
- Dark mode (`prefers-color-scheme: dark`) and forced colours (`forced-colors: active`).
- Never convey state or type by colour alone: pair colour with a visible label, text or pattern.
- No AI-generated speech and no simulated screen reader. A demonstration is not evidence of screen-reader behaviour;
  link to the real evidence instead.
- No announcement on page load that a person did not cause. If a page adds live regions, they must stay empty until a
  visitor acts.
- Keep the report's Markdown unchanged except for the link and a one-line description.

## Adding a demonstration

1. Create `reports/issues/<nid>/demo/index.html` and any pages it links to.
2. Link the public URL and the source folder from `reports/issues/<nid>/SUMMARY.md`.
3. Build and check:

   ```sh
   node scripts/build-cloud.mjs
   node scripts/build-cloud.mjs --check
   ```

4. Validate the HTML and test the structure with Playwright:

   ```sh
   # W3C Nu validator, one page at a time. A valid page returns messages: 0.
   curl -s -H "Content-Type: text/html; charset=utf-8" \
     --data-binary @reports/issues/<nid>/demo/index.html \
     "https://validator.w3.org/nu/?out=json"

   node tools/playwright/demo-check.mjs <nid>
   ```

   `tidy` is installed on this machine but reports `aria-current` as proprietary, so it is not the verdict; use Nu.
   `demo-check.mjs` checks the landmark names and counts, the message roles, that no live region is nested, and the
   JavaScript lifecycle (no empty landmark, one landmark while messages exist, removal with the last message, focus
   unchanged). It reads the demo with a real browser and no network.

5. Commit the demo, the generated `cloud/issues/` files, the `SUMMARY.md` change and the `docs/` change together.

## Safety and privacy

The site is public. A demo must contain only authored demonstration content: sample messages, no real user data, no
screenshots of private sites, no tokens, no analytics and no third-party requests. Do not copy raw evidence into
`demo/`; link to the report on GitHub instead.

## What a demo is not

A demo explains a change. It is not a test result, not a conformance claim, and not a substitute for a person's
screen-reader or keyboard pass. Say so on the page and link to the issue's evidence.

## Reference example

- `reports/issues/2942404/demo/` — the system messages landmark for
  [issue #2942404](https://www.drupal.org/project/drupal/issues/2942404) and
  [MR !17968](https://git.drupalcode.org/project/drupal/-/merge_requests/17968), published at
  <https://mgifford.github.io/drupal-core-lab/issues/2942404/>.
