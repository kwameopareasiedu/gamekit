import fs from "fs-extra";
import { relative, resolve } from "node:path";

const __dirname = import.meta.dirname;

function ensureEngineVersionHasReleaseNotes() {
  const pkgFile = resolve(__dirname, "../package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgFile, { encoding: "utf-8" }));
  const releaseNotesDir = resolve(__dirname, "../../docs/pages/releases");
  const releaseNotes = fs
    .readdirSync(releaseNotesDir, { encoding: "utf-8" })
    .map((item) => item.substring(0, item.lastIndexOf(".")));

  if (!releaseNotes.includes(pkg.version)) {
    console.error(
      `engine version "${pkg.version}" has no release notes in "${relative(process.cwd(), releaseNotesDir)}"`,
    );
    process.exit(-1);
  }
}

ensureEngineVersionHasReleaseNotes();
