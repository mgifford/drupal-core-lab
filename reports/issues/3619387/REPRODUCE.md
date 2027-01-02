# Reproduce #3619387: Sidebar toggle shows child errors

Issue: https://www.drupal.org/project/drupal/issues/3619387
Merge request: !17013 · Fork branch: `3619387-sidebar-child-errors` (see [BRANCHES.md](BRANCHES.md))
Patch: [branches/3619387-sidebar-child-errors.patch](branches/3619387-sidebar-child-errors.patch)

## The problem in one paragraph

In the Default Admin theme, the closed sidebar does not indicate that a field
inside it has a validation error. The current merge request adds an error badge
and text to the toggle, and opens the sidebar on wide screens when it contains
an error.

## Compare the sites

The `3619387-latest` comparison uses the same core `main` commit on both sides.
Before has no patches. After has the current MR patch only. The recipe
`recipes/repro_3619387/recipe.yml` installs the Article fixture, URL alias
support, Navigation and Default Admin on both sides.

1. Open https://drupal-compare.ddev.site and select `3619387-latest`.
2. Select **Log in both** and wait for both Article forms.
3. Select **Mobile**. In each frame, enter a title, open the sidebar and
   **URL alias**, and enter `no-slash`.
4. Close the sidebar and select **Save** in each frame. Turn mirroring off
   while testing interactions.
5. Compare the error badge and toggle label. For the wide-screen case, repeat
   with a desktop-width frame and the sidebar closed before saving.

Use **Side by side**, **Onion skin**, or **Difference** in the viewer.
The [served-file diff](compare/3619387-latest/SUMMARY.md) compares the form as
it initially loads; it is not the submitted error state.

To restart the comparison, run `node scripts/lab-env.mjs start 3619387-latest`.
Existing latest environments remain at their recorded core commit; a later run
must verify whether `main` has moved.

## Earlier material

The older material in [`issue-3619387-sidebar-errors/`](issue-3619387-sidebar-errors/)
does not represent the current MR. See [EVIDENCE.md](EVIDENCE.md) for the
current run and its limits.
