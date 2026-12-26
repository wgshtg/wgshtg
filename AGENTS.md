# Repository instructions

This repository publishes the GitHub profile README for `wgshtg`.

## Keep translations in sync

When editing `README.md`, Claude Code and Codex translate the changed English content into Traditional Chinese (Taiwan) and Japanese in the same PR without waiting for a separate request. Use only the approved public English content. Preserve technical names, links, the language switcher and reviewed translations outside the change. Do not send text to a translation service.

1. Keep each paragraph, heading, list item or technology row on one line. After the English edit, run `node scripts/profile-sync.cjs plan` from the repository root. The comparison starts at the branch point with `origin/main`.
2. Translate each listed line yourself, including its Markdown. Write a temporary JSON file outside the repository keyed by the reported English line numbers, with Traditional Chinese first and Japanese second. For example, `{"5":["- 測試","- テスト"]}` translates `- Testing` on line 5.
3. Run `node scripts/profile-sync.cjs sync /absolute/path/to/pairs.json`. Omit the path when the plan is empty. The tool reuses unchanged translations and mirrors moves and deletions. If a translation already has edits, preserve them and update affected rows directly in `README.zh-TW.md` and `README.ja.md`.
4. Review both translations for meaning and natural wording. Run `node scripts/profile-sync.cjs check` before committing. The check detects structural drift and stale rows but cannot judge translation quality. Translation-only corrections are welcome.

## Repository change workflow

1. Create an issue describing the reason, scope, and acceptance criteria (or use the existing relevant issue).
2. Create a feature branch from the current `main`; all repository changes must go through a PR, including documentation and CI changes. Do not edit `main` directly.
3. Update the files relevant to the issue without unrelated changes. Keep public-profile content factual and approved by the owner.
4. Open a pull request targeting `main` with `Closes #<issue-number>` in its description. Include a summary and verification notes.
5. Wait for **Profile README validation / validate-profile** to succeed on the exact proposed commit. Investigate failures and re-run by pushing the fix. Do not merge while checks are pending or failing.
6. Merge only when authorized and checks pass. Confirm the automatic `main` push run succeeds on the published GitHub profile, and record the run link in the PR or issue. If publication checks fail, keep the incident visible and fix it in a follow-up PR.

## Validation policy

- Test all three languages at six widths (320, 375, 390, 414, 768, 1366 CSS pixels) in the light and dark GitHub themes using Chrome.
- Run `node --test scripts/profile-sync.test.cjs` when changing synchronization behavior.
- Check that the candidate content is present, elements fit, color contrast is at least 4.5:1, links are present and GitHub destinations respond, and the published revision matches the candidate.
- Keep the README free of external image widgets (currently no images). A deliberate change to this policy requires its own issue and review; do not silently weaken tests to make a PR pass.
- Do not encode fixed label/link counts: README content may legitimately grow. The immutable proposed revision is the reference.
- Do not change validation rules or disable checks merely to make a change pass.
- Automated mobile tests are Chrome viewport emulation, not physical iOS Safari or GitHub App testing.

The workflow runs on every PR targeting `main` and every push to `main`, and supports manual runs. Keep its `validate-profile` check available for branch protection; do not add path filters that skip this required check.

## Prevent recurrence

For a recurring profile error, identify the affected edit and prefer a regression test that fails on it. If automation cannot catch it, propose a targeted comment or instruction for approval. Remove obsolete or duplicate guidance when updating it.
