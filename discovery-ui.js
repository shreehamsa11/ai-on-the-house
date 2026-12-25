const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const when = (x) =>
  x
    ? new Date(x).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      }) + " IST"
    : "No successful scan";
let data,
  secret = "",
  timer,
  refresh;
const btn = (op, text, id = "") =>
  `<button class="btn" data-job="${op}" data-id="${esc(id)}">${text}</button>`;
export function panel(fn) {
  refresh = fn;
  if (!data)
    return `<h2>Discovery desk</h2><a href="#owner">← Owner dashboard</a><p>Private development preview · Enter the owner key to run checks and inspect records.</p><form id="unlock" class="row"><input required type="password" autocomplete="off" placeholder="Owner key" aria-label="Owner key"><button class="btn primary">Unlock reports</button></form><p id="error" role="alert"></p>`;
  const r = data.reports[0] || {},
    active = data.sources.filter((s) => s.method === "Public course index");
  const stats = [
    ["Registered", data.sources.length],
    ["Enabled", active.filter((s) => s.enabled).length],
    ["Last scan", r.status || "None"],
    ["Published", data.records.filter((c) => c.state === "published").length],
    ["Review", data.records.filter((c) => c.state === "review").length],
  ];
  return `<div class="row split"><h2>Discovery desk</h2>${btn("lock", "Lock")}</div><div class="metrics">${stats.map(([k, v]) => `<div>${k}<strong>${v}</strong></div>`).join("")}</div>
 <p>Last run · ${when(r.finished)} · Daily schedule inactive during review</p><div class="row">${data.busy ? '<strong role="status">Checking official pages…</strong>' : btn("full", "Run discovery") + btn("deep", "Recheck without cache") + (active.some((s) => s.enabled && s.status === "Temporarily unavailable") ? btn("retry", "Retry failures") : "")}${btn("export", "Download reports")}</div><p role="alert" id="error"></p>
 <h3>Daily discovery reports</h3><div class="lookup"><input type="search" data-filter="report" placeholder="Search reports by date, status or course" aria-label="Search reports by date, status or course"></div><small role="status" id="reportCount"></small>${data.reports.map((report, i) => `<details data-entry="report" ${i === 0 ? "open" : ""}><summary>#${report.id || "—"} · ${esc(report.status)} · ${when(report.started)}</summary><p>${report.finished ? Math.round((Date.parse(report.finished) - Date.parse(report.started)) / 1000) + " seconds" : ""} · ${report.successful || 0}/${report.attempted || 0} sources completed · ${report.discovered || 0} new records · ${report.published || 0} published · ${report.newCertificates || 0} new free credentials · ${report.updated || 0} changes · ${report.duplicates || 0} repeats · ${report.removed || 0} removed · ${report.expired || 0} expired · ${report.review || 0} in review</p>${(report.sources || []).map((s) => `<p data-entry="source">${esc(s.name)} · ${s.checked} checked · ${esc(s.status)} ${esc(s.errors.flat().join(" "))}</p>`).join("")}<details><summary>Course decisions</summary>${(report.items || []).map((t) => esc(t.join(" · "))).join("<br>")}</details></details>`).join("")}
 <h3>Approved integrations</h3>${active.map((s) => `<div class="line"><strong>${esc(s.name)}</strong><p>${esc(s.status)} · ${when(s.lastSuccess)}</p><div class="row">${btn(s.enabled ? "disable" : "enable", s.enabled ? "Disable" : "Enable", s.name)}${s.enabled ? btn("full", "Refresh source", s.name) : ""}</div></div>`).join("")}
 <details><summary>All ${data.sources.length} registry entries</summary><p>Candidate locations require permission and catalogue checks before activation.</p><form class="row" id="candidate"><input required name="name" placeholder="Source name" aria-label="Source name"><input required type="url" name="candidate" placeholder="https://example.org/courses" aria-label="Candidate URL"><button class="btn">Add or edit candidate</button></form><div class="lookup"><input type="search" data-filter="source" placeholder="Search sources by name, status or URL" aria-label="Search sources by name, status or URL"></div><small role="status" id="sourceCount"></small>${data.sources.map((s) => `<p data-entry="source">${esc(s.name)} · ${esc(s.status)}<br><small>${esc(s.catalogue || s.candidate || "URL unresolved")}</small></p>`).join("")}</details>
 <h3>Verification records</h3><p>Uncertain fees and credentials stay out of default results. Expand a record to inspect evidence.</p>
 <div class="lookup"><input type="search" data-filter="record" placeholder="Search verification records and evidence" aria-label="Search verification records and evidence"></div><small role="status" id="recordCount"></small>${data.records.map((c) => `<details data-entry="record"><summary>${esc(c.title)} · ${c.category} · ${c.state}</summary><a target="_blank" rel="noopener" href="${esc(c.url)}">Official page ↗</a> · <a target="_blank" rel="noopener" href="${esc(c.evidence)}">Credential source ↗</a><p>${when(c.checked)} · ${esc(c.proof.join(" / ")) || "No conclusive evidence found."}</p>${c.state === "published" ? btn("hide", "Archive", c.id) : c.state === "hidden" ? btn("restore", "Restore", c.id) : ""}</details>`).join("")}
 <h3>New provider leads</h3>${data.search ? btn("search", "Find providers") : "Search API unconfigured. No global searches have been scheduled."}${data.leads.map((l) => "<p>" + esc(l.url) + "</p>").join("")}`;
}
async function request(payload) {
  clearTimeout(timer);
  try {
    const r = await fetch("/api/discovery", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Scout-Key": secret },
      body: JSON.stringify(payload),
    });
    if (!r.headers.get("content-type")?.includes("application/json"))
      throw Error("Use the development server for owner access.");
    const result = await r.json();
    if (!r.ok) throw Error(result.error || "Cannot connect");
    if (!secret) return;
    data = result;
    if (location.hash !== "#discovery") return;
    if (data.busy) timer = setTimeout(() => request({ op: "view" }), 4000);
    await refresh();
  } catch (e) {
    const alert = document.querySelector("#error");
    if (alert) alert.textContent = e.message;
  }
}
document.addEventListener(
  "submit",
  (e) => {
    if (!["unlock", "candidate"].includes(e.target.id)) return;
    e.preventDefault();
    if (e.target.id === "unlock") {
      secret = e.target.querySelector("input").value.trim();
      request({ op: "view" });
    } else
      request({ op: "source", ...Object.fromEntries(new FormData(e.target)) });
  },
  true,
);
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-job]");
  if (!b) return;
  const { job: op, id } = b.dataset;
  if (op === "lock") {
    secret = "";
    data = null;
    clearTimeout(timer);
    refresh();
    return;
  }
  if (op === "export") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.download = "scout-reports.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return;
  }
  if (["enable", "disable"].includes(op))
    request({ op: "source", name: id, enabled: op === "enable" });
  else request({ op, id, only: id });
});
window.addEventListener("hashchange", () => {
  if (location.hash !== "#discovery") {
    secret = "";
    data = null;
    clearTimeout(timer);
  }
});

document.addEventListener("input", (event) => {
  const key = event.target.dataset.filter;
  if (!key) return;
  const words = event.target.value.toLowerCase().trim().split(/\s+/);
  let count = 0;
  for (const el of document.querySelectorAll('[data-entry="' + key + '"]')) {
    const text = el.textContent.toLowerCase();
    el.hidden = !words.every((w) => text.includes(w));
    if (!el.hidden) count++;
  }
  document.getElementById(key + "Count").textContent =
    count + " matching entries";
});
