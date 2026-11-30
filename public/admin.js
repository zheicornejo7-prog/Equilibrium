let adminToken = "";
const $ = s => document.querySelector(s);
const status = (message, error = false) => { $("#status").textContent = message; $("#status").style.color = error ? "#a33" : "inherit"; };
async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { "Content-Type": "application/json", "Authorization": `Bearer ${adminToken}`, ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
$("#connect").addEventListener("click", async () => {
  adminToken = $("#token").value.trim();
  if (!adminToken) return alert("Enter your admin token.");
  try {
    await api("/api/drafts");
    $("#generator").hidden = false; $("#drafts-panel").hidden = false;
    $("#token").value = ""; await loadDrafts();
  } catch (e) { adminToken = ""; alert(e.message); }
});
$("#generate").addEventListener("click", async () => {
  $("#generate").disabled = true; status("Generating and researching your draft. This may take a minute…");
  try {
    const result = await api("/api/drafts/generate", { method: "POST", body: JSON.stringify({ category: $("#category").value, topic: $("#topic").value.trim() }) });
    status(`Draft created: ${result.draft.title}`); $("#topic").value = ""; await loadDrafts();
  } catch (e) { status(e.message, true); }
  finally { $("#generate").disabled = false; }
});
$("#refresh").addEventListener("click", loadDrafts);
async function loadDrafts() {
  const data = await api("/api/drafts");
  const host = $("#drafts");
  if (!data.drafts.length) { host.innerHTML = "<p>No drafts yet. Generate your first article above.</p>"; return; }
  host.innerHTML = data.drafts.map(d => `<article class="draft-card"><span class="article-category">${esc(d.category)}</span><h3>${esc(d.title)}</h3><p>${esc(d.excerpt)}</p><p class="article-meta">${esc(d.createdAt)} · ${esc(d.readingTime || "5 min read")}</p><details><summary>Review full draft and sources</summary><pre>${esc(d.body)}\n\nSOURCES\n${(d.sources || []).map(s => `${s.title}: ${s.url}`).join("\n")}</pre></details><p><button data-approve="${esc(d.id)}">Approve and publish</button></p></article>`).join("");
  host.querySelectorAll("[data-approve]").forEach(button => button.addEventListener("click", async () => {
    if (!confirm("Publish this article to the public Equilibrium website?")) return;
    button.disabled = true; button.textContent = "Publishing…";
    try { await api(`/api/drafts/${encodeURIComponent(button.dataset.approve)}/approve`, { method: "POST", body: "{}" }); await loadDrafts(); alert("Approved. GitHub and Cloudflare will now deploy the article."); }
    catch (e) { button.disabled = false; button.textContent = "Approve and publish"; alert(e.message); }
  }));
}
function esc(s = "") { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
