import { readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
const headings = [...changelog.matchAll(/^## (.+)$/gm)].map(([, heading]) => heading);
const [firstHeading, latestRelease] = headings;
const versionPattern =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*)?(?:\+[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*)?$/;
const releaseVersion = latestRelease?.match(/^([^ ]+) - \d{4}-\d{2}-\d{2}$/)?.[1];

if (typeof version !== "string" || !versionPattern.test(version)) {
  throw new Error(
    "Set the root package.json version to valid SemVer (MAJOR.MINOR.PATCH, optionally with a prerelease suffix).",
  );
}

if (firstHeading !== "Unreleased") {
  throw new Error("Start CHANGELOG.md with an Unreleased section before the dated versions.");
}

if (version === "0.0.0" ? latestRelease !== undefined : releaseVersion !== version) {
  throw new Error(
    version === "0.0.0"
      ? "Keep only Unreleased in CHANGELOG.md while the root version is 0.0.0."
      : `The first dated changelog section must be '## ${version} - YYYY-MM-DD'.`,
  );
}
