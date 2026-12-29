import { spawnSync } from "node:child_process";

const git = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], { encoding: "utf8" });
if (git.status === 0 && git.stdout.trim() === "true") {
  const install = spawnSync("lefthook", ["install"], { stdio: "inherit" });
  if (install.error) throw install.error;
  process.exitCode = install.status ?? 1;
} else {
  console.log("No Git working tree; skipping Git hook installation.");
}
