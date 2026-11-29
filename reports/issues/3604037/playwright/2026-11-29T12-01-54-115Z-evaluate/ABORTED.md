# Aborted run

This run stopped before writing `results.json`: the outer login navigation timed out (`page.goto: Timeout 60000ms exceeded`)
and the error was not caught at that point in the evaluator. It kept 18 screenshots.

It was re-run after the evaluator gained a retrying login helper and a 60 s navigation timeout. The replacement runs are
`2026-11-29T12-34-19-642Z-evaluate` (light, dark, forced, forced-dark) and `2026-11-29T11-54-53-802Z-evaluate` (tabstates).
Treat this folder as history only.
