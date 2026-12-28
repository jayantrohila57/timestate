# Semantic versioning

The root [package.json](../package.json) holds the Timestate repo version. Private workspace package versions are independent of this repo-wide version. The root [changelog](../CHANGELOG.md) records what changed, with an `Unreleased` section and dated versions in newest-first order. `0.0.0` is the starting value before the first tagged commit, which uses `0.1.0`.

## Choosing a version

Use the highest bump that applies to the complete change. Evaluate compatibility against documented CLI commands, environment configuration, persisted data, and public interfaces.

| Change                                                           | Bump                        |
| ---------------------------------------------------------------- | --------------------------- |
| Compatible fix, docs-only change, or internal maintenance        | Patch                       |
| Compatible feature or deprecation                                | Minor                       |
| Breaking change during initial development (`0.y.z`)             | Minor, with migration notes |
| Breaking change once the public interfaces are stable (`1.0.0+`) | Major, with migration notes |

During alpha development, use SemVer prerelease versions such as `0.41.0-alpha.1`. Increment the prerelease sequence for subsequent checkpoints targeting the same version; promote to the version without the suffix only when stable for that release. The numeric core remains governed by the table above. The repository validator accepts valid SemVer prerelease identifiers and requires an exact changelog match, including the suffix. Existing stable tags are immutable. The shared sidebar currently displays the Alpha stage.

Use `1.0.0` when the project explicitly declares its interfaces stable. The patch bump for maintenance and the breaking-change rule before `1.0.0` are local conventions. See [Semantic Versioning 2.0.0](https://semver.org/).

## When asked to commit

1. Review staged, unstaged, and untracked changes. Establish the commit scope and preserve unrelated work. Compare the intended contents against the latest release tag in the current branch's history. For the first tag, summarize the starting capabilities. Draft concise notes under `Unreleased` and include migration steps when needed.
2. Choose the version, check that `v<version>` is available repository-wide, and update the root version. Move the notes into a `## <version> - YYYY-MM-DD` section and leave `Unreleased` ready for the next change. If the tag exists on a different commit, resolve the version before committing. Keep the existing tag in place.
3. Stage the intended files, including the version and changelog. Review the staged diff and run [`pnpm verify`](verification.md) with the usual hooks enabled. If unrelated workspace changes would affect verification, verify the staged snapshot in an isolated checkout. The gate checks that the root version agrees with the latest changelog entry. Fix any failure before committing and tagging.
4. Commit on the current branch. Tag the resulting commit with `git tag -a v<version> <commit-sha> -m "Timestate v<version>"` and verify that the tag resolves to that commit. Tags mark commits and stay there as the branch advances. Keep the commit and tag local unless the user requests a push.

If the commit succeeds and tagging fails, check that the existing commit contains the matching version and notes, then finish tagging that commit. If a tagged change needs correction, make a new versioned commit.
