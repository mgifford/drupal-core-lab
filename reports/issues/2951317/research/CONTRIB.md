# Contributed-module usage that can share the `state:required` event

DRAFT, read-only source review, 2026-11-27. Two modules named by the MR author in issue comment #116 as
downstream test targets were read from their GitLab repositories. **No contributed module was installed or run**,
so everything here is source-level and unverified in a browser.

## Conditional Fields (project `conditional_fields`, branch `4.x`)

Repository: <https://git.drupalcode.org/project/conditional_fields>

`js/conditional_fields.js` registers its own handlers on the same `state:required` and `state:visible` events
that `core/misc/states.js` uses:

- `state:required` (lines ~133-171) adds/removes `form-required` on **all** legends and legend spans in the
  target, adds it to non-radio labels, and on enable sets `required` only on `input`s whose name contains
  `[0]` (`fieldsSupportingRequired.filter('[name *= "[0]"]')`); on disable it calls
  `fieldsSupportingRequired.removeAttr('required')` on **every** `input, textarea` in the target.
- `state:visible` (lines ~93-131) walks every `input, select, textarea` in the target, saves its current
  `required` attribute, and when the target becomes invisible triggers `state:required` with `value: false` **on
  each individual control** (not on the group wrapper); when it becomes visible again it restores the saved
  attribute by triggering `state:required` with `value: true` on each control.

Why this matters for MR !15536:

1. A radios group that Conditional Fields makes required is a target whose `e.target` contains radios, so the
   MR's radio branch runs. The two handlers then do overlapping work. On enable, Conditional Fields' `[name *= "[0]"]`
   filter does **not** match radios (all radios in a group share one name), so the MR is the only code that puts
   `required` on the inputs. On disable, both remove it.
2. Conditional Fields' `state:visible` path fires `state:required` on **individual radio inputs**. Those targets
   contain no descendant radio, so the MR's new branch does not run; the pre-existing generic branch runs. This
   is not itself a new regression, but it means the group legend marker added by the MR's radio branch is not
   removed by that path. Whether a stale legend asterisk can survive a hide/show cycle is **not established**;
   it depends on the configured effects and the order in which the two modules' handlers run. It is a concrete
   follow-up test, not a finding.
3. Handler order depends on library order, which this review did not run.

The module also treats `_none` as empty server-side (`ConditionalFieldsFormHelper.php:1079-1100`), consistent
with the Options-widget convention.

## Require on Publish (project `require_on_publish`, branch `2.0.x`)

Repository: <https://git.drupalcode.org/project/require_on_publish>

The module uses `#required_on_publish` and its own marker class `form-required-on-publish`
(`require_on_publish.module:113-175`, `:243-265`) and enforces the requirement with a validation constraint
(`RequireOnPublishValidator`), not with `#states['required']`. No `state:required` handler was found. It is not
directly affected by the MR's selector, but a field that is both `required_on_publish` and conditionally required
through `#states` would carry two different marker classes.

## Limits

- Only these two modules were read, and only the files named above.
- No contributed module was downloaded into `envs/`, installed, or exercised. This is not a reproduction.
- A contributed-module failure would still be weaker evidence than a Core form failure; no affected Core form was
  found (see [CORE-USAGE.md](CORE-USAGE.md)).
