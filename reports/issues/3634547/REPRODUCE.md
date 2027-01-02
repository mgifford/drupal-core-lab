# Reproduce the tooltip comparison

Use the Standard install and Default Admin theme on both sites. No additional recipe is required. The pinned pair uses the [recorded revision](BRANCHES.md). The optional `3634547-latest` tracks main and needs a fresh patch check.

To build with DDEV when no other session is using the shared viewer, run from the Lab root.

```sh
slug=3634547-pinned
node scripts/doctor.mjs "$slug"
node tools/compare/setup.mjs "$slug" --check-patches
node tools/compare/setup.mjs "$slug"
node scripts/lab-env.mjs start "$slug" --browser
```

1. Wait for both frames to load. Choose **Log in both**, then **Dark** under Colour mode.
2. Open `/block/add/basic` on both sides. Use the Basic HTML editor in Body.
3. Hover over **Bold** and pause on each side in turn. Look at the boundary where the tooltip overlaps the editor. After should have a light outline. The toolbar checks inspect the CSS token even when the tooltip is hidden.
4. Repeat in Light and forced colours. Check focus, Escape, magnification and whether the label remains legible without obscuring adjacent controls. No need to submit the form.

If you started the shared pair above, finish with `node scripts/lab-env.mjs stop "$slug"`. For the isolated SQLite viewer, skip all DDEV commands.
