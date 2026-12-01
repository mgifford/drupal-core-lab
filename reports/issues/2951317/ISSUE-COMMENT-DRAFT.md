<!-- DRAFT for a human to review and post. Do not post automatically.
     Follows Drupal core's AGENTS.md rules for drupal.org prose (in any core checkout: AGENTS.md, "Operator Rules for LLM Tools"):
     rewrite it in your own words before posting; at most 180 words; sentences of at most 25 words; plain facts, no
     interpretation, recommendations or hedging; no headers; no restating the issue or earlier comments; no tool or model names;
     end with the disclosure line exactly as below. Check it with: node scripts/check-draft.mjs 2951317
     Every sentence must match a recorded result in EVIDENCE.md and regression-findings.json. Delete this comment block when you post. -->

Re-tested !15536 head c76e9244 against merge base 29b0a0b22, with one fixture on both sides. It adds two independent radio
groups, conditional wrappers, _none groups, markers, custom validity, disabled options and AJAX.

The fix works for a radios element with its own static or dynamic required state. Required moves to the inputs,
role=radiogroup is exposed, one legend marker remains, and dynamic states affect only their own group. A _none selection
survives toggling and AJAX replacement.

The broad radio selector only misbehaves when required is applied to a fieldset, container or details. There the optional
sibling becomes required, and the required child loses its attributes at page load and on deactivation. The states
documentation says required cannot be used with field containers, and no core form does it. Those cases are follow-up evidence for #3642299.

One supported case changes: a custom validity message set by another script is replaced by "Select an option." and then
cleared. A candidate guard and test exist; no code was pushed.

Firefox, WebKit, forced colors and a real screen reader were not tested.

Generated with the help of an LLM.
