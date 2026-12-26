# Repository instructions

This repository publishes the GitHub profile README for `wgshtg`.

## README change workflow

1. Create an issue describing the reason, scope, and acceptance criteria (or use the existing relevant issue).
2. Create a feature branch from the current `main`; do not edit `main` directly.
3. Update the README without unrelated changes. Keep public-profile content factual and approved by the owner.
4. Open a pull request targeting `main` with `Closes #<issue-number>` in its description. Include a summary and verification notes.
5. Wait for **Profile README validation / validate-profile** to succeed on the exact proposed commit. Investigate failures and re-run by pushing the fix. Do not merge while checks are pending or failing.
6. Merge only when authorized and checks pass. Confirm the automatic `main` push run succeeds on the published GitHub profile, and record the run link in the PR or issue. If publication checks fail, keep the incident visible and fix it in a follow-up PR.

## Validation policy

- Test all six widths (320, 375, 390, 414, 768, 1366 CSS pixels) in the light and dark GitHub themes using Chrome.
- Check that the candidate content is present, elements fit, color contrast is at least 4.5:1, links are present and GitHub destinations respond, and the published revision matches the candidate.
- Keep the README free of external image widgets (currently no images). A deliberate change to this policy requires its own issue and review; do not silently weaken tests to make a PR pass.
- Do not encode fixed label/link counts: README content may legitimately grow. The immutable proposed revision is the reference.
- Do not change validation rules or disable checks merely to make a change pass.
- Automated mobile tests are Chrome viewport emulation, not physical iOS Safari or GitHub App testing.

The workflow also supports manual runs. Its status is evidence; branch protection is a separate repository setting.
