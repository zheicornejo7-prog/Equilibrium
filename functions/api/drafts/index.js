import { authorized, json } from "../../_shared/auth.js";
export async function onRequestGet({ request, env }) {
  if (!authorized(request, env)) return json({ error: "Unauthorized" }, 401);
  if (!env.DRAFTS) return json({ error: "DRAFTS KV binding is not configured." }, 503);
  const listed = await env.DRAFTS.list({ prefix: "draft:" });
  const drafts = [];
  for (const key of listed.keys) {
    const value = await env.DRAFTS.get(key.name, "json");
    if (value) drafts.push(value);
  }
  drafts.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return json({ drafts });
}
