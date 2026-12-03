import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/", import.meta.url));

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(entries.map(async (entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? filesIn(path) : [path];
    }))
  ).flat();
}

const files = await filesIn(root);
const textExtensions = /\.(?:html|css|js|json)$/;
const violations = [];

for (const file of files) {
  if (file.endsWith(".map")) violations.push(`Source map emitted: ${file}`);
  if (!textExtensions.test(file)) continue;
  const text = await readFile(file, "utf8");
  if (/(?:src|href)=["']\/(?!\/)/.test(text)) violations.push(`Root-relative HTML path in ${file}`);
  if (/url\(\s*["']?\//.test(text)) violations.push(`Root-relative CSS URL in ${file}`);
  const hasRemoteResource = [
    /(?:src|href)=["']https?:\/\//,
    /url\(\s*["']?https?:\/\//,
    /(?:fetch|EventSource|WebSocket)\s*\(\s*["'`]https?:\/\//,
    /\.open\s*\(\s*["']GET["']\s*,\s*["'`]https?:\/\//,
  ].some((pattern) => pattern.test(text));
  if (hasRemoteResource) violations.push(`Remote resource in ${file}`);
  if (/serviceWorker\s*\.\s*register/.test(text)) violations.push(`Service worker registration in ${file}`);
}

if (violations.length > 0) {
  console.error(violations.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Offline audit passed for ${files.length} files.`);
}
