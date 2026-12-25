const seed = [
  [
    "Elm School",
    "AI in the classroom",
    "Plan lessons with an AI assistant and review its suggestions.",
  ],
  [
    "Cedar Studio",
    "Data storytelling",
    "Turn charts into clear, accessible explanations.",
  ],
  [
    "Oak Academy",
    "Creative prompting",
    "Experiment with prompts for writing and illustration.",
  ],
];
const fresh = () => ({
  queue: seed.map(([provider, title, summary]) => ({
    provider,
    title,
    summary,
    status: "Pending",
  })),
  sessions: [],
  filter: "Pending",
  paused: false,
  open: -1,
});
let sim = fresh(),
  dark = false;
const action = (id, label, cls = "") =>
  `<button type="button" data-sim="${id}" class="${cls}">${label}</button>`;
export function studio() {
  const count = (s) => sim.queue.filter((c) => c.status === s).length;
  const runs = sim.sessions.length;
  return `<section class="studio">
 <div class="overview"><h2>Catalogue overview</h2><p>Fictional data only. Changes last until reload and never affect the visitor preview.</p>
 <div class="totals" role="status"><span>${12 + count("Approved")} listed</span><span>${count("Pending")} pending</span><span>${count("Approved")} approved</span><span>${count("Rejected")} rejected</span></div></div>
 <section class="chalk"><h3>Daily discovery · 7:15 AM IST</h3><p>${sim.paused ? "Paused" : "Enabled"} in simulation only</p><div class="row">${action("run", "Run now", "rust")}${action("toggle", sim.paused ? "Resume" : "Pause")}${action("reset", "Reset demo")}</div></section>
 <section class="queue"><div class="row split"><h3>Review queue</h3><select id="queueFilter" aria-label="Review status">${["Pending", "Approved", "Rejected", "All"].map((v) => `<option ${sim.filter === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>
 ${sim.queue.map((c, i) => (sim.filter !== "All" && c.status !== sim.filter ? "" : `<section class="sheet"><div><small>${c.provider}${sim.filter === "All" ? " · " + c.status : ""}</small><h4>${c.title}</h4></div>${action("open-" + i, sim.open === i ? "Close" : "Review →", "outline")}${sim.open === i ? `<div class="decision"><p>${c.summary}</p><p>Demo listing · ${c.status}</p><div class="row">${action("approve-" + i, "Approve", "rust")}${action("reject-" + i, "Reject", "outline")}${action("defer-" + i, "Pending")}</div></div>` : ""}</section>`)).join("") || "<p>No entries in this queue.</p>"}</section>
 <div class="health"><section class="sheet"><h3>Source health</h3>Elm School · Healthy<br>Cedar Studio · ${runs ? "Healthy" : "Retry pending"}<br>Oak Academy · Healthy</section>
 <section class="sheet"><h3>Refresh history</h3>${sim.sessions.map((t) => t + "<br>").join("")}07:15 IST · Partial coverage<br>Yesterday · Complete</section></div>
 </section>`;
}
export function setupStudio(root) {
  const target = root.querySelector(".studio");
  if (!target) return;
  const header = root.querySelector("header");
  const brand = header.querySelector(".brand");
  header.replaceChildren(brand);
  header.insertAdjacentHTML(
    "beforeend",
    `<div class="row">Owner dashboard · Simulation · ${action("theme", "Theme")}</div>`,
  );
  document.body.classList.toggle("night", dark);
  function update() {
    root.querySelector(".studio").outerHTML = studio();
  }
  header.querySelector("[data-sim]").onclick = () => {
    dark = !dark;
    document.body.classList.toggle("night", dark);
  };
  const area = target.parentElement;
  area.onchange = (e) => {
    if (e.target.id === "queueFilter") {
      sim.filter = e.target.value;
      sim.open = -1;
      update();
    }
  };
  area.onclick = (e) => {
    const key = e.target.closest("[data-sim]")?.dataset.sim;
    if (!key) return;
    const [op, n] = key.split("-"),
      i = Number(n);
    if (op === "reset") sim = fresh();
    if (op === "toggle") sim.paused = !sim.paused;
    if (op === "run") {
      const first = !sim.sessions.length;
      if (first)
        sim.queue.push({
          provider: "Cedar Studio",
          title: "AI for visual reports",
          summary: "Practise turning a data brief into a visual outline.",
          status: "Pending",
        });
      sim.sessions.unshift(
        new Date().toLocaleTimeString("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
        }) +
          " IST · " +
          (first ? "1 new listing" : "No changes"),
      );
      sim.filter = "Pending";
      sim.open = -1;
    }
    if (op === "open") sim.open = sim.open === i ? -1 : i;
    if (["approve", "reject", "defer"].includes(op)) {
      sim.queue[i].status = {
        approve: "Approved",
        reject: "Rejected",
        defer: "Pending",
      }[op];
      sim.open = -1;
    }
    update();
  };
}
