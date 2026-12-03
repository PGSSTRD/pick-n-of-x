import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";

const root = new URL("../release/", import.meta.url);
const engine = unzipSync(new Uint8Array(await readFile(new URL("pick-n-of-x-core.zip", root))));
const language = unzipSync(new Uint8Array(await readFile(new URL("pick-n-of-x-lang-english.zip", root))));
const violations = [];

if (!("index.html" in engine)) violations.push("Engine ZIP is missing root index.html.");
if (Object.keys(engine).some((path) => path.startsWith("lang/"))) violations.push("Engine ZIP contains lang/.");
if (Object.keys(language).some((path) => !path.startsWith("lang/english/"))) {
  violations.push("Language ZIP contains files outside lang/english/.");
}
if (!("lang/english/pick_n_x.json" in language)) violations.push("Language ZIP is missing pick_n_x.json.");
const html = strFromU8(engine["index.html"]);
if (!html.includes('id="root"')) violations.push("index.html is missing #root.");

if (violations.length) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Package tests passed (${Object.keys(engine).length} engine, ${Object.keys(language).length} language files).`);
}
