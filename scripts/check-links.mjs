import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../dist/", import.meta.url);
const files = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.name.endsWith(".html")) files.push(path);
  }
}
await walk(root.pathname);
const navSource = await readFile(new URL("../src/data/nav.ts", import.meta.url), "utf8");
const declaredRoutes = new Set([...navSource.matchAll(/href:\s*"([^"]+)"/g)].map((match) => match[1]));
const errors = [];
for (const file of files) {
  const html = await readFile(file, "utf8");
  for (const match of html.matchAll(/(?:href|src)=(["'])(.*?)\1/g)) {
    const value = match[2].trim();
    if (!value || value.startsWith("#") || /^(https?:|mailto:|tel:|data:|javascript:)/i.test(value)) continue;
    const path = value.split(/[?#]/)[0];
    if (!path.startsWith("/")) continue;
    const target = join(root.pathname, path.replace(/^\//, ""));
    try {
      await readFile(target);
    } catch {
      if (path.endsWith("/") || !path.includes(".")) {
        try { await readFile(join(target, "index.html")); continue; } catch {}
        if (declaredRoutes.has(path)) continue;
      }
      errors.push(`${file.replace(root.pathname, "dist/")}: missing ${value}`);
    }
  }
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Checked local assets and declared routes in ${files.length} HTML files.`);
