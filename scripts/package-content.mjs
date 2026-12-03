import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { zipSync } from "fflate";

const root = new URL("../", import.meta.url);
const release = new URL("release/", root);
const engineName = "pick-n-of-x-core.zip";
const languageName = "pick-n-of-x-lang-english.zip";
const dist = new URL("dist/", root);

await rm(release, { recursive: true, force: true });
await mkdir(release, { recursive: true });

const stagedEngine = {};
const engineEntries = [
  "index.html",
];
for (const entry of engineEntries) {
  stagedEngine[entry] = new Uint8Array(await readFile(new URL(entry, dist)));
}
await collectDistAssets(new URL("assets/", dist), stagedEngine, "assets/");

const language = {
  "lang/english/pick_n_x.json": new Uint8Array(
    await readFile(new URL("content/lang/english/pick_n_x.json", root)),
  ),
};

await writeFile(new URL(engineName, release), zipSync(stagedEngine, { level: 6 }));
await writeFile(new URL(languageName, release), zipSync(language, { level: 6 }));
console.log(`Created ${engineName} and ${languageName}.`);

async function collectDistAssets(directory, target, prefix) {
  let entries;
  try {
    entries = await (await import("node:fs/promises")).readdir(directory, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const url = new URL(`${entry.name}${entry.isDirectory() ? "/" : ""}`, directory);
    const path = `${prefix}${entry.name}${entry.isDirectory() ? "/" : ""}`;
    if (entry.isDirectory()) {
      await collectDistAssets(url, target, path);
    } else {
      target[path] = new Uint8Array(await readFile(url));
    }
  }
}
