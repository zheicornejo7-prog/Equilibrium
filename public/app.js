const state = { articles: [], category: "All", query: "" };
const grid = document.querySelector("#article-grid");
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function renderArticles() {
  if (!grid) return;
  const list = state.articles.filter(a =>
    (state.category === "All" || a.category === state.category) &&
    `${a.title} ${a.excerpt} ${a.category}`.toLowerCase().includes(state.query.toLowerCase())
  );
  if (!list.length) {
    grid.innerHTML = `<div class="empty-state"><span class="empty-symbol">E.</span><h3>${state.articles.length ? "No matching articles." : "Your knowledge library starts here."}</h3><p>${state.articles.length ? "Try another search or category." : "New articles will appear here after they have been researched, reviewed, and approved for publication."}</p></div>`;
    return;
  }
  grid.innerHTML = list.map(a => `<article class="article-card"><a href="/article.html?slug=${encodeURIComponent(a.slug)}"><div class="article-card-body"><span class="article-category">${escapeHTML(a.category)}</span><h3>${escapeHTML(a.title)}</h3><p>${escapeHTML(a.excerpt)}</p><div class="article-meta">${escapeHTML(a.readingTime || "5 min read")} · ${escapeHTML(a.publishedAt || "")}</div></div></a></article>`).join("");
}
async function loadArticles() {
  try {
    const response = await fetch("/data/articles.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Article list unavailable");
    state.articles = await response.json();
    renderArticles();
  } catch {
    if (grid) grid.innerHTML = `<div class="empty-state"><h3>Articles are temporarily unavailable.</h3><p>Please try again later.</p></div>`;
  }
}
document.querySelectorAll("[data-filter], [data-category]").forEach(button => button.addEventListener("click", () => {
  state.category = button.dataset.filter || button.dataset.category;
  document.querySelectorAll("[data-filter]").forEach(b => b.classList.toggle("active", b.dataset.filter === state.category));
  document.querySelector("#latest")?.scrollIntoView({ behavior: "smooth" });
  renderArticles();
}));
document.querySelector("#search")?.addEventListener("input", e => { state.query = e.target.value; renderArticles(); });
document.querySelector("#menu-toggle")?.addEventListener("click", () => document.querySelector("#main-nav")?.classList.toggle("open"));
document.querySelector("#year") && (document.querySelector("#year").textContent = new Date().getFullYear());
loadArticles();

function markdownToHTML(markdown = "") {
  const esc = escapeHTML(markdown);
  return esc.split(/\n{2,}/).map(block => {
    if (/^### /.test(block)) return `<h3>${block.slice(4)}</h3>`;
    if (/^## /.test(block)) return `<h2>${block.slice(3)}</h2>`;
    if (/^# /.test(block)) return `<h2>${block.slice(2)}</h2>`;
    if (/^(?:- |\* )/m.test(block)) return `<ul>${block.split("\n").map(line => line.replace(/^(?:- |\* )/, "").trim()).filter(Boolean).map(line => `<li>${line}</li>`).join("")}</ul>`;
    return `<p>${block.replace(/\n/g, "<br>")}</p>`;
  }).join("\n").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");
}
(async function loadArticlePage() {
  const target = document.querySelector("#article-page");
  if (!target) return;
  const slug = new URLSearchParams(location.search).get("slug");
  try {
    const response = await fetch("/data/articles.json");
    const articles = await response.json();
    const article = articles.find(a => a.slug === slug);
    if (!article) throw new Error("Not found");
    document.title = `${article.title} — Equilibrium`;
    target.innerHTML = `<a class="back-link" href="/#latest">← Back to articles</a><p class="eyebrow" style="margin-top:35px">${escapeHTML(article.category)}</p><h1 class="article-title">${escapeHTML(article.title)}</h1><p style="color:var(--muted)">${escapeHTML(article.excerpt)}</p><p class="article-meta">${escapeHTML(article.publishedAt || "")} · ${escapeHTML(article.readingTime || "5 min read")}</p><div class="article-content">${markdownToHTML(article.body)}</div><h3>Sources and further reading</h3><ul>${(article.sources || []).map(s => `<li><a href="${safeURL(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(s.title || s.url)}</a></li>`).join("")}</ul><p class="article-meta">This article is educational information, not professional advice. Please consult original sources for important decisions.</p>`;
  } catch {
    target.innerHTML = `<h1>Article not found</h1><p>This article may have moved or is not available.</p><a class="back-link" href="/">Return to Equilibrium</a>`;
  }
})();
function safeURL(value = "") { try { const u = new URL(value); return ["https:","http:"].includes(u.protocol) ? escapeHTML(u.href) : "#"; } catch { return "#"; } }
