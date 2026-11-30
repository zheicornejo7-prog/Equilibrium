import { cp, mkdir, readdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "dist");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(path.join(root, "public"), out, { recursive: true });

const articlesDir = path.join(root, "content", "articles");
await mkdir(articlesDir, { recursive: true });
const names = (await readdir(articlesDir)).filter(name => name.endsWith(".json")).sort();
const articles = [];
const slugs = new Set();
let invalidCount = 0;
for (const name of names) {
  try {
    const article = JSON.parse(await readFile(path.join(articlesDir, name), "utf8"));
    const required = ["slug", "title", "body"];
    if (!required.every(key => typeof article[key] === "string" && article[key].trim())) {
      throw new Error("missing or empty slug, title, or body");
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)) {
      throw new Error("slug must contain lowercase letters, numbers, and hyphens only");
    }
    if (slugs.has(article.slug)) throw new Error(`duplicate slug: ${article.slug}`);
    slugs.add(article.slug);
    if (!Array.isArray(article.sources)) article.sources = [];
    articles.push(article);
  } catch (error) {
    invalidCount++;
    console.error(`Invalid article ${name}: ${error.message}`);
  }
}
if (invalidCount) {
  console.error(`Build stopped: ${invalidCount} invalid article file(s).`);
  process.exitCode = 1;
}
articles.sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));
await mkdir(path.join(out, "data"), { recursive: true });
await writeFile(path.join(out, "data", "articles.json"), JSON.stringify(articles, null, 2));
console.log(`Built Equilibrium with ${articles.length} published article(s).`);
