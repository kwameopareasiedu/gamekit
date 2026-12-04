import fs from "fs-extra";

function ensureEngineVersionHasReleaseNotes() {
  const enginePackageInfo = JSON.parse(
    fs.readFileSync("packages/engine/package.json", { encoding: "utf-8" }),
  );
  const engineVersion = enginePackageInfo.version;
  const releaseNotesDir = "packages/docs/pages/releases";
  const releaseNotes = fs
    .readdirSync(releaseNotesDir, { encoding: "utf-8" })
    .map((item) => item.substring(0, item.lastIndexOf(".")));

  if (!releaseNotes.includes(engineVersion)) {
    console.error(`engine version "${engineVersion}" has no release notes in "${releaseNotesDir}"`);
    process.exit(-1);
  }
}

ensureEngineVersionHasReleaseNotes();
