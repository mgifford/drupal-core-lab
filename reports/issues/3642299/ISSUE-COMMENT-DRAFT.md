Built a reusable Before/After environment for radio groups in dynamic forms. Two baseline runs are recorded on unmodified core (c706424d7e, Drupal 12.0-dev, PHP 8.5.7, Chromium 159, Default Admin, light, 1280x900).

One test-only fixture is applied to both sides: thirteen scenario pages and a registry of 71 scenarios, 58 automated today. No candidate patch exists yet, so this records what core does.

Baseline: 0 differences between the sides, 14 existing defects on standard settings, 15 with native HTML5 validation on.

Decisive result: with native validation enabled, emptying the required text fields on the site information form blocks the submit (0 POSTs). A required radio group on the same site still submits (1 POST), because no radio input carries the required attribute. That is #2951317, measured.

Also recorded: a required state on a container marks the fieldset and reaches none of the eight radio inputs inside. A required group hidden by #states blocks submission and cannot be seen, which belongs near #3083103.

Not verified: a screen reader, a person-led keyboard pass, other browsers and themes.

https://github.com/mgifford/drupal-core-lab/tree/main/reports/issues/3642299

Generated with the help of an LLM.
