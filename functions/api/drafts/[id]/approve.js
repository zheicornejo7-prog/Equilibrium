import { authorized, json } from "../../../_shared/auth.js";

function base64UTF8(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
export async function onRequestPost({ request, env, params }) {
  if (!authorized(request, env)) return json({ error: "Unauthorized" }, 401);
  if (!env.DRAFTS) return json({ error: "DRAFTS KV binding is not configured." }, 503);
  if (!env.GITHUB_TOKEN || !env.GITHUB_OWNER || !env.GITHUB_REPO) {
    return json({ error: "GitHub publishing secrets are not configured." }, 503);
  }
  const id = String(params.id || "");
  const key = `draft:${id}`;
  const draft = await env.DRAFTS.get(key, "json");
  if (!draft) return json({ error: "Draft not found or expired." }, 404);

  const branch = env.GITHUB_BRANCH || "main";
  const path = `content/articles/${draft.slug}.json`;
  const article = {
    title: draft.title,
    excerpt: draft.excerpt,
    category: draft.category,
    body: draft.body,
    sources: draft.sources || [],
    slug: draft.slug,
    readingTime: draft.readingTime || "5 min read",
    publishedAt: new Date().toISOString().slice(0, 10)
  };
  const apiURL = `https://api.github.com/repos/${encodeURIComponent(env.GITHUB_OWNER)}/${encodeURIComponent(env.GITHUB_REPO)}/contents/${path}`;
  const headers = {
    "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
    "User-Agent": "Equilibrium-Publisher"
  };
  let existingSha;
  const existing = await fetch(`${apiURL}?ref=${encodeURIComponent(branch)}`, { headers });
  if (existing.ok) {
    const existingData = await existing.json();
    existingSha = existingData.sha;
  } else if (existing.status !== 404) {
    return json({ error: "Could not check the target article path in GitHub." }, 502);
  }

  const commitBody = {
    message: `Publish article: ${draft.title}`,
    content: base64UTF8(JSON.stringify(article, null, 2) + "\n"),
    branch,
    ...(existingSha ? { sha: existingSha } : {})
  };
  const published = await fetch(apiURL, { method: "PUT", headers, body: JSON.stringify(commitBody) });
  const publishedData = await published.json().catch(() => ({}));
  if (!published.ok) {
    return json({ error: publishedData.message || `GitHub publishing failed (${published.status}).` }, 502);
  }
  await env.DRAFTS.delete(key);
  return json({ ok: true, article: { title: article.title, slug: article.slug }, commit: publishedData.commit?.sha });
}
