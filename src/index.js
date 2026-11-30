
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const respond = (data, status = 200) =>
      Response.json(data, {
        status,
        headers: corsHeaders
      });

    if (url.pathname === "/api/health") {
      return respond({
        status: "online",
        name: "Equilibrium AI Hub",
        version: "2.0.0"
      });
    }

    if (url.pathname === "/api/generate" && request.method === "POST") {
      if (!env.OPENAI_API_KEY) {
        return respond({ error: "AI service is not configured." }, 503);
      }

      try {
        const { topic } = await request.json();

        if (typeof topic !== "string" || !topic.trim() || topic.length > 300) {
          return respond({ error: "Enter a valid topic (maximum 300 characters)." }, 400);
        }

        const response = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-5-mini",
            instructions: "You are the Equilibrium Knowledge Hub AI editor. Create accurate, useful, original educational article drafts. Use clear headings, practical explanations, and a short conclusion. Do not invent facts or sources. Flag claims that need verification. Return a suitable title and article content. This is a draft and must not be published automatically.",
            input: `Create an educational article draft about: ${topic.trim()}`
          })
        });

        const result = await response.json();

        if (!response.ok) {
          return respond({
            error: "AI generation failed.",
            details: result.error?.message || "Please check your API configuration."
          }, response.status);
        }

        const content = (result.output || [])
          .flatMap(item => item.content || [])
          .filter(item => item.type === "output_text")
          .map(item => item.text)
          .join("\n");

        return respond({
          status: "draft",
          content,
          message: "Draft generated. Human approval is required before publishing."
        });

      } catch (error) {
        return respond({ error: "Unable to generate draft." }, 500);
      }
    }

    return respond({
      name: "Equilibrium AI Hub",
      version: "2.0.0",
      message: "Welcome to Equilibrium."
    });
  }
};
