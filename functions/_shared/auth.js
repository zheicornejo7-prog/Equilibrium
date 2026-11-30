export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
export function authorized(request, env) {
  const expected = env.ADMIN_TOKEN;
  const provided = request.headers.get("Authorization") || "";
  return Boolean(expected && provided === `Bearer ${expected}`);
}
export function slugify(value) {
  return String(value || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "equilibrium-article";
}
