# Evidence: issue <nid> (<title>)

Status: DRAFT until the manual rows are completed and a human has reviewed.
Date: <YYYY-MM-DD>   Author/agent: <name>

## Environments (record exact commits)
| Env | Directory | Commit | Notes |
|-----|-----------|--------|-------|
| Baseline | envs/baseline-main | <sha> | upstream/main |
| Patched  | envs/issue-<nid>-<variant> | <sha> | MR !<n> / patch <file> |

## Automated results
| Run | Command | Result |
|-----|---------|--------|

## Steps to Reproduce, Before and After (virtual screen reader)
Synthetic (Guidepup), not VoiceOver or NVDA. One row per run; link its `STEPS.md` (and `steps.diff`).

| Run | Steps | Steps that differ | Step log |
|-----|-------|-------------------|----------|


## Manual results (keyboard, screen reader, forced colours)
AT/browser/OS versions: <fill in>

| Check | Baseline | Patched |
|-------|----------|---------|

## Findings
Use `.agents/skills/ai_best_practices/skills/bug-reporting` for the field block.

## Not verified
<state exactly what was not run and why>
