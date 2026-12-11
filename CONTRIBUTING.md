# Contributing to `drupal-core-lab`

Welcome! Thank you for your interest in contributing to **`mgifford/drupal-core-lab`**—a testing and experimentation lab for evaluating Drupal Core issues, patches, fixtures, browser/forced-colors behaviors, and evidence/reports before upstream review or submission. Whether you are testing Drupal Core patches, refining browser/Playwright fixtures or lab scripts, improving documentation and evidence reports, or sharing accessibility insights, your help is genuinely appreciated.

We especially welcome **people with disabilities** as valuable contributors. Digital accessibility and inclusive design are central to evaluating Drupal Core—and this lab is strongest when shaped by people with lived experience of assistive technologies, screen readers, keyboard navigation, high-contrast/forced-colors modes, low vision, and diverse workflows. If anything in our repository, issue tracker, documentation, or contribution process creates a barrier for you, please let us know—we want to make contributing welcoming, clear, and accessible.

Inspired by [The Good Docs Project `CONTRIBUTING.md` template](https://gitlab.com/tgdp/templates/-/blob/main/CONTRIBUTING.md), this guide helps you get set up, contribute effectively, and collaborate with the community.

---

## Table of Contents

- [Ways to Contribute](#ways-to-contribute)
- [Setting Up the Development Environment](#setting-up-the-development-environment)
- [Coding Standards and Style Guidelines](#coding-standards-and-style-guidelines)
- [Testing Requirements](#testing-requirements)
- [Reporting Bugs and Requesting Features](#reporting-bugs-and-requesting-features)
- [Submitting Changes (Pull Request Process)](#submitting-changes-pull-request-process)
- [Code Review Process](#code-review-process)
- [Community Guidelines and Communication Channels](#community-guidelines-and-communication-channels)

---

## Ways to Contribute

You do not need to write code to make a meaningful impact on `drupal-core-lab`:

- **Accessibility & Drupal Core Expertise:** Evaluate issue behavior, forced-colors/contrast/keyboard/screen-reader impact, and practical trade-offs in Drupal Core patches or fixtures.
- **Manual & Assistive-Technology Verification:** Run real-browser or platform checks (such as Windows forced-colors/high-contrast checks or screen-reader passes) where automation alone cannot cover a matrix cell.
- **Documentation & Issue Evidence:** Clarify reproduction steps, evidence summaries, compatibility notes, and plain-language explanations in `reports/` and project docs.
- **Code, Fixtures & Tooling:** Improve lab scripts, standalone fixtures/evaluators, patch branches, or Drupal Core quality checks (such as PHPStan, Stylelint, and CSpell).
- **Bug Reports & Triage:** Reproduce lab or fixture issues, document environment details and gaps honestly, and help keep issue artifacts organized.

---

## Setting Up the Development Environment

`drupal-core-lab` combines Drupal Core evaluation/patching workflows with local tooling such as Node.js/npm scripts, Playwright/browser testing, PHP/Drupal quality checks (such as PHPStan, Stylelint, and CSpell), and Markdown/JSON issue reports under `reports/`. Check the repository root, `package.json`, and existing issue reports for exact commands and paths.

### Prerequisites

- **Git** (recent version)
- **Node.js** and **npm** (an active LTS release, such as via `nvm` or `fnm`, for lab scripts, fixtures, and browser runners)
- **PHP** and **Composer** (if running Drupal Core checks such as PHPStan or PHPUnit/Drupal tests locally)
- **Playwright / target browsers** (such as Chromium or WebKit, if running browser matrix fixtures locally)
- A **GitHub account** (to fork, open issues, and submit pull requests)

### Fork and Clone

1. Fork `mgifford/drupal-core-lab` on GitHub.
2. Clone your fork locally and add `upstream`:

```bash
git clone [https://github.com/](https://github.com/)<your-username>/drupal-core-lab.git
cd drupal-core-lab
git remote add upstream [https://github.com/mgifford/drupal-core-lab.git](https://github.com/mgifford/drupal-core-lab.git)
```

### Install Dependencies and Run Locally

1. Check your environment versions and install Node dependencies (if a `package.json` and lockfile are present):

```bash
node -v
npm -v
npm ci
```

2. Inspect `package.json` and `reports/` to see available scripts, fixtures, and issue report conventions:

```bash
cat package.json
```

3. Run local checks or scripts defined in `package.json` (for example):

```bash
npm test
```

When working locally with Drupal Core checkouts, patches, or browser runners, pin exact commits/versions where required, keep generated artifacts organized, and never commit secrets, tokens, or unauthorized credentials.

---

## Coding Standards and Style Guidelines

Keep changes clear, reproducible, and consistent with the rest of the lab:

- **Follow existing project and Drupal Core conventions:** Match the existing code formatting, naming patterns, and directory structure in `drupal-core-lab`, and follow Drupal coding/linting standards (such as PHPStan, Stylelint, and CSpell) when touching PHP, CSS, or Drupal Core patches/fixtures.
- **Keep evidence and claims accurate:** Clearly separate verified results from unverified gaps, browser/OS limitations, or draft/AI-assisted material, and avoid overstating what automated checks alone prove.
- **Write clear, accessible documentation and fixtures:** Use clear headings, accurate technical terms, and accessible markup/styles in test fixtures and reports.
- **Avoid secrets and sensitive data:** Never commit API keys, tokens, credentials, or private/sensitive data in scripts, patches, fixtures, or screenshots.
- **Keep PRs focused:** Address one issue, fixture, or lab improvement per pull request rather than mixing unrelated changes.

---

## Testing Requirements

Reproducible verification is core to `drupal-core-lab`:

- **Run relevant checks and test suites:** Run configured test, lint, and static-analysis commands (such as `npm test`, CSpell, PHPStan, and Stylelint where applicable) before opening a PR.
- **Include fixtures or tests for new behavior or fixes:** When adding or updating a patch evaluation, fixture, or script, include reproducible steps or test cases covering expected behavior and edge cases.
- **Document coverage and gaps:** Note which browsers, modes (such as normal vs. forced-colors), viewports, or manual checks were run—and explicitly list any untested environments or remaining gaps.
- **Summarize test runs in your PR:** Include the exact commands or checks you ran and their outcomes in your pull request description.

---

## Reporting Bugs and Requesting Features

Before opening a new issue, search existing issues and pull requests to see if the topic is already covered.

### Reporting a Bug

Open a bug issue with:

- **A clear, descriptive title** summarizing the problem (and any relevant Drupal Core issue number if applicable).
- **Steps to reproduce** from a clean state (including commands, pinned commits/patches, configuration, or fixture inputs).
- **Expected behavior** vs. **actual behavior** (including error messages, logs, or stack traces).
- **Environment details** (OS, Node/PHP versions, browser/forced-colors settings or assistive technology, and branch/commit).
- **Accessibility impact** if the bug affects keyboard navigation, screen readers, contrast, forced-colors mode, or readability.

### Requesting a Feature

Open a feature request with:

- **The problem or use case** you want to solve and why it helps evaluate Drupal Core issues, fixtures, or reporting.
- **Proposed behavior or solution**, including how it fits into `drupal-core-lab`.
- **Alternatives considered** and any trade-offs, performance/resource impacts, or compatibility notes.

---

## Submitting Changes (Pull Request Process)

1. **Create a branch** from the latest default branch (`main`):

```bash
git checkout main
git pull upstream main
git checkout -b feat/short-descriptive-name
```

2. **Make small, focused commits** with clear messages (for example, `fix: handle missing toolbar metadata in fixture evaluator`).
3. **Sync with `upstream/main`** and resolve any merge conflicts cleanly.
4. **Push your branch** to your fork:

```bash
git push -u origin feat/short-descriptive-name
```

5. **Open a Pull Request** against `mgifford/drupal-core-lab` (`main`):
   - Explain **what** changed and **why**.
   - Reference any related lab issues or upstream Drupal issue numbers (for example, `Closes #123` or `Related to #123`).
   - Summarize how you tested your changes and note any remaining gaps.
   - Mark the PR as a **Draft** if it is still work in progress or needs early feedback.

---

## Code Review Process

Code review is a collaborative process focused on accuracy, clarity, and shared learning:

- **What reviewers look for:** Correctness, reproducibility, edge cases, adherence to repository and Drupal conventions, test/fixture coverage, honest reporting of evidence and gaps, and accessibility of any fixtures or reports.
- **Iterating on feedback:** Reviewers may ask questions, suggest refinements, or request changes. Respond thoughtfully, push updates to your branch, and let reviewers know when updates are ready.
- **Merging:** Once review comments are addressed and required checks pass, a maintainer will merge the PR.

---

## Community Guidelines and Communication Channels

### Inclusive & Welcoming Conduct

We want everyone—especially newcomers and people with disabilities—to feel respected, safe, and supported when contributing to `drupal-core-lab`:

- Be kind, patient, and constructive in issues, pull requests, and discussions.
- Critique ideas, evidence, and code, never people.
- Respect varied schedules, communication styles, and assistive technologies.
- Follow any `CODE_OF_CONDUCT.md` guidelines in the repository.

### Communication Channels

- **GitHub Issues:** Best for bug reports, feature requests, accessibility barriers, and focused questions about lab scripts, fixtures, or reports.
- **GitHub Pull Requests:** Best for discussing specific code, fixture, report, or workflow changes.
- **GitHub Discussions (if enabled):** Best for broader ideas, open-ended questions, and community brainstorming.

If you are contributing for the first time or need an accommodation to participate, mention it in your issue or pull request—we are glad to help you get started.
