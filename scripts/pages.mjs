// Runs after the site is built: writes every page as its own complete HTML file, the sitemap and llms.txt.
// node scripts/pages.mjs [folder of the built site]
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

process.env.NODE_ENV = "production";
const out = path.resolve(process.argv[2] ?? "dist");
const code = `${out}-ssr`;
await build({ logLevel: "warn", build: { ssr: "src/entry-server.tsx", outDir: code, emptyOutDir: true, copyPublicDir: false } });
const { written, lost, sitemap, llms } = await import(pathToFileURL(path.join(code, "entry-server.js")).href);

const template = await readFile(path.join(out, "index.html"), "utf8");
const swap = (html, part, text) => {
  if (html.split(part).length < 2) throw new Error(`index.html has no ${part}`);
  return html.replace(part, () => text);
};
const page = ({ path: at, lang, head, body }) => {
  let html = swap(template, '<html lang="en">', `<html lang="${lang}">`);
  html = swap(html, /<!-- page -->.*?<!-- \/page -->/s, head);
  if (at !== "/") html = swap(html, /\s*<!-- only the first page -->.*?<!-- \/only the first page -->/s, "");
  return at ? swap(html, '<div id="root"></div>', `<div id="root" data-path="${at}">${body}</div>`) : html;
};
for (const each of written) {
  const folder = path.join(out, each.path);
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, "index.html"), page(each));
}
await Promise.all([
  writeFile(path.join(out, "404.html"), page(lost)),
  writeFile(path.join(out, "sitemap.xml"), sitemap),
  writeFile(path.join(out, "llms.txt"), llms),
  rm(code, { recursive: true }),
]);
console.log(`${written.length} pages written`);
