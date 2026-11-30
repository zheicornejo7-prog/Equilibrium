import { authorized, json, slugify } from "../../_shared/auth.js";

const categories = ["Education", "Business", "Technology & AI", "Productivity"];
function extractText(data) {
  const parts = [];
  for (const item of data.output || []) {
    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text) parts.push(content.text);
    }
  }
  return parts.join("\n");
}
function makeId() {
  return `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
}
export async function onRequestPost({ request, env }) {
  if (!authorized(request, env)) return json({ error: "Unauthorized" }, 401);
  if (!env.DRAFTS) return json({ error: "DRAFTS KV binding is not configured." }, 503);
  if (!env.OPENAI_API_KEY) return json({ error: "OPENAI_API_KEY secret is missing." }, 503);

  let input;
  try { input = await request.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }
  const category = categories.includes(input.category) ? input.category : "Education";
  const topic = String(input.topic || "").trim().slice(0, 180);
  const topicInstruction = topic
    ? `Write about this specific topic: ${topic}.`
    : `Choose one timely but evergreen, useful topic within ${category}. Avoid repeating generic introductory topics.`;

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      title: { type: "string" },
      excerpt: { type: "string" },
      category: { type: "string", enum: categories },
      body: { type: "string" },
      readingTime: { type: "string" },
      sources: {
        type: "array",
        items: {
          type: "object", additionalProperties: false,
          properties: { title: { type: "string" }, url: { type: "string" } },
          required: ["title", "url"]
        }
      }
    },
    required: ["title", "excerpt", "category", "body", "readingTime", "sources"]
  };

  const prompt = `You are the research and editorial assistant for Equilibrium, an educational knowledge hub.
${topicInstruction}
Category: ${category}.
Use web research to identify trustworthy, relevant sources. Prefer primary sources, official documentation, universities, public institutions, and established research organizations. Never invent facts, quotations, statistics, or URLs. If reliable sources cannot be found, state the limitation in the article and do not invent references.
Write an original, practical article of about 700-1000 words in clear, accessible English. Include a concise introduction, useful H2 headings using Markdown, practical examples, and a short conclusion. Do not make medical, legal, or financial promises. Do not copy source text. Explain uncertainty where appropriate. Include 3-6 real source URLs actually consulted. The article should be useful to a reader, not search-engine filler. Return only the requested structured fields.`;

  let response;
  try {
    response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: env.OPENAI_MODEL || "gpt-6.2-astra",
        tools: [{ type: "web_search" }],
        input: prompt,
        text: { format: { type: "json_schema", name: "equilibrium_article_draft", strict: true, schema } }
      })
    });
  } catch {
    return json({ error: "Could not reach the AI service. Try again later." }, 502);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    return json({ error: data.error?.message || `AI request failed (${response.status}). Check model access and API billing.` }, 502);
  }
  const raw = extractText(data);
  let article;
  try { article = JSON.parse(raw); } catch { return json({ error: "The AI response could not be read as a structured article. Please retry." }, 502); }

  if (!article.title || !article.body || !Array.isArray(article.sources)) {
    return json({ error: "The AI returned an incomplete draft. Please retry." }, 502);
  }
  article.category = categories.includes(article.category) ? article.category : category;
  article.id = makeId();
  article.slug = `${slugify(article.title)}-${article.id.slice(-4)}`;
  article.createdAt = new Date().toISOString();
  article.status = "pending_review";
  article.sources = article.sources.filter(s => {
    try { return ["https:", "http:"].includes(new URL(s.url).protocol); } catch { return false; }
  }).slice(0, 8);
  await env.DRAFTS.put(`draft:${article.id}`, JSON.stringify(article), { expirationTtl: 60 * 60 * 24 * 30 });
  return json({ draft: article }, 201);
}
