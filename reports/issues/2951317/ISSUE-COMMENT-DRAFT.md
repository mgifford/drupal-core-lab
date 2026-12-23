<!-- DRAFT for a human to review and post. Do not post automatically.
     Follows Drupal core's AGENTS.md rules for drupal.org prose (in any core checkout: AGENTS.md, "Operator Rules for LLM Tools"):
     rewrite it in your own words before posting; at most 180 words; sentences of at most 25 words; plain facts, no
     interpretation, recommendations or hedging; no headers; no restating the issue or earlier comments; no tool or model names;
     end with the disclosure line exactly as below. Check it with: node scripts/check-draft.mjs 2951317
     Every sentence must match a recorded result in EVIDENCE.md and regression-findings.json. Delete this comment block when you post. -->

A follow-up on !15536 head 20d69434 changes core/misc/states.js, the JavascriptStatesForm fixture and JavascriptStatesTest.
The required handler now acts only on an element with role=radiogroup.
A required state on a fieldset, container or details no longer changes radios inside it.
The legend marker removal for other targets is back to label.js-form-required.

testRequiredStateLeavesOtherRadiosAlone checks that independent radio groups, and groups inside a container with its own required state, keep their required attributes, selections and markers.
It fails with the states.js from c76e9244 and passes now.
JavascriptStatesTest, ElementTest and FormTest pass.
With native validation on, an empty submit sends no request and focus moves to the required radio.

Pipeline 1118576 failed on the Umami ScriptBytes limit: 3046473 against an upper bound of 3043415.
This change adds JavaScript. The expected value will be updated from the next run.

Not tested: Firefox, WebKit, forced colors, screen readers.

Generated with the help of an LLM.
