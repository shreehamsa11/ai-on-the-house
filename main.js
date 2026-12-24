import { panel, when } from "./discovery-ui";
import snapshot from "./discovery/public.json";
let feed = snapshot,
  all = [],
  online = false;
function hydrate() {
  all = baseline.map((old) => {
    const item = feed.courses.find((x) => x.id === old.id);
    return item
      ? {
          ...old,
          ...item,
          summary: old.summary,
          level: old.level,
          condition: item.category === "A" ? old.condition : item.condition,
        }
      : old.format
        ? old
        : {
            ...old,
            inactive: true,
            freeCertificate: false,
            cert: "Awaiting verification",
          };
  });
  for (const item of feed.courses)
    if (!all.some((c) => c.id === item.id)) all.push(item);
}
async function reload(force = true) {
  try {
    const response = await fetch("/api/catalogue", { cache: "no-store" });
    if (
      response.ok &&
      response.headers.get("content-type")?.includes("application/json")
    ) {
      const fresh = await response.json();
      const changed = JSON.stringify(fresh) !== JSON.stringify(feed) || !online;
      feed = fresh;
      online = true;
      hydrate();
      if (
        !force &&
        (!changed || document.activeElement?.matches("input,select,textarea"))
      )
        return;
    } else if (!force) return;
  } catch {
    if (online) {
      online = false;
      feed = { ...feed, status: "Connection lost · last known data" };
      if (!force) render();
    }
    if (!force) return;
  }
  render();
}
hydrate();
function stats() {
  const live = visible().filter((c) => c.category);
  return `<section class="wrap pulse"><div class="row split"><h3>Scout’s latest discoveries</h3>${link("fresh", "Browse discoveries →", "btn")}</div>
 <div class="metrics">${[
   ["Verified courses", live.length],
   ["Free certificates", live.filter((c) => c.freeCertificate).length],
   ["Providers", new Set(live.map((c) => c.provider)).size],
   [
     "First indexed today",
     live.filter(
       (c) =>
         new Date(c.first).toLocaleDateString("en-IN", {
           timeZone: "Asia/Kolkata",
         }) ===
         new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }),
     ).length,
   ],
 ]
   .map(([k, v]) => `<div>${k}<strong>${v}</strong></div>`)
   .join("")}</div>
 <p>Last successful scan · ${when(feed.last)} · ${online ? "Development database" : "Saved snapshot"} · ${feed.status} <br>Next scheduled search · Off during design review</p><div class="row">${link("providers", "Provider directory →")}${link("reading", "Prompting & AI reading →")}</div></section>`;
}
function discoveries() {
  const items = visible().filter((c) => c.category);
  return (
    stats() +
    `<h2>Fresh Out of the Internet</h2>${grid([...items].sort((a, b) => b.first.localeCompare(a.first)).slice(0, 3))}<h3>Free Certificate Radar</h3>${link("certificates", "Browse verified credentials →", "btn")}<h3>Free for Now</h3><p>No verified limited-time offers in this scan.</p><h3>Recently verified</h3>${grid([...items].sort((a, b) => b.checked.localeCompare(a.checked)).slice(0, 3))}`
  );
}
function providers() {
  return (
    "<h2>Course provider directory</h2>" +
    feed.providers
      .map((p) => {
        const courses = visible().filter(
          (c) => c.category && c.provider === p.name.replace(" Learn", ""),
        );
        return `<h3><a href="${p.url}" target="_blank" rel="noopener">${p.name} ↗</a></h3>${courses.length} verified · ${courses.filter((c) => c.freeCertificate).length} free certificates · ${when(p.last)}<p>${[...new Set(courses.map((c) => c.topic))].join(" · ")}</p>`;
      })
      .join("")
  );
}
import { promptPath } from "./data";
import { globe } from "./globe";
import "@fontsource/kalam/latin-700.css";
import "@fontsource/patrick-hand/latin-400.css";
import "@fontsource/caveat/latin-700.css";
import "./style.css";
import {
  createIcons,
  Search,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Scale,
  Award,
  Menu,
  Code,
  Bot,
  Brain,
  Database,
  ChartColumn,
  Sparkles,
  HouseHeart,
  Settings,
  Check,
  Heart,
} from "lucide";
import { courses as baseline, defaults } from "./data";
import { scene, startTips } from "./scene";
const icons = {
  Search,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Scale,
  Award,
  Menu,
  Code,
  Bot,
  Brain,
  Database,
  ChartColumn,
  Sparkles,
  HouseHeart,
  Settings,
  Check,
  Heart,
};
const root = document.querySelector("#app"),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;"),
  I = (name) => `<i data-lucide="${name}"></i>`;
let state = JSON.parse(localStorage.scoutV1 || "null") || {
    saved: {},
    compare: [],
    hidden: [],
    design: defaults,
  },
  draft,
  filters = {},
  q = "",
  notice = "",
  flash = false;
const save = () => (localStorage.scoutV1 = JSON.stringify(state));
const visible = () =>
  all.filter((c) => !c.inactive && !state.hidden.includes(c.id));
const by = (id) =>
  all.find((c) => c.id === id) ||
  (Object.hasOwn(state.saved, id) || state.compare.includes(id)
    ? { id: "archived", inactive: true, title: "Archived course" }
    : null);
const route = () => location.hash.slice(1) || "home";
const link = (r, l, cls = "") =>
  `<a class="${cls} ${r === route() ? "active" : ""}" href="#${r}">${l}</a>`;
const button = (a, l, cls = "") =>
  `<button class="${cls}" data-act="${a}">${l}</button>`;
function search() {
  return `<form id="search">${I("search")}<input type="search" aria-label="Search catalogue" value="${esc(q)}" placeholder="Teach me AI without making my wallet cry..."><button aria-label="Search">${I("arrow-right")}</button></form>`;
}
const official = (c) =>
  `<a class="btn" href="${c.url}" target="_blank" rel="noopener">Go to official course ${I("arrow-up-right")}</a>`;
function actions(c) {
  return `<div class="row">${button("save:" + c.id, I("bookmark") + (c.id in state.saved ? "Saved" : "Save"), c.id in state.saved ? "selected" : "")}${button("compare:" + c.id, I("scale") + (state.compare.includes(c.id) ? "Remove" : "Compare"))}</div>`;
}
function card(c) {
  if (c.inactive)
    return "<article><h3>Course unavailable</h3>Saved progress retained.</article>";
  return `<article style="--paper:var(--${["blue", "yellow", "lilac", "sage", "peach"][all.indexOf(c) % 5]})"><div class="row"><strong>${I(c.icon)} ${c.provider}</strong><small>${c.freeCertificate ? "100% Free" : c.category ? "Free to learn" : "Free reading"}</small></div><h3>${link(c.id, c.title)}</h3>${c.format ? c.format + " · " : ""}${c.topic} · ${c.level} · ${c.duration}<p>${I("award")} ${c.cert}<br><small>Checked ${c.checked ? when(c.checked) : "24 Dec 2026"}</small></p>${route() === "learning" ? progress(c) : ""}${actions(c)}${official(c)}</article>`;
}
const grid = (list) =>
  list.length
    ? `<div class="grid">${list.map(card).join("")}</div>`
    : `<p>No courses match yet. ${button("clear", "Clear filters", "btn")}</p>`;
function home(d) {
  let list = visible()
    .filter((c) => c.category)
    .sort(
      (a, b) =>
        10 * (Number(b === all[d.feature]) - Number(a === all[d.feature])) +
        Number(b.id === "hf-deep-rl-course") -
        Number(a.id === "hf-deep-rl-course"),
    );
  return `<section class="hero wrap"><div class="intro"><span class="tape">${I("sparkles")} AI skills. Zero bills.</span><h1>${esc(d.headline)}<br><em>${esc(d.second)}</em></h1><p>Meet Scout, your friendly little robot on a mission to find the internet’s best free AI courses.</p>${search()}<div class="row ctas">${link("explore", esc(d.cta) + " " + I("arrow-right"), "btn primary")}${link("certificates", I("award") + " Show me free certificates", "btn")}</div></div>${scene}</section>
${d.show ? `<section class="shelf"><div class="wrap"><div class="row split"><h2>${I("sparkles")} Scout’s picks</h2>${link("explore", "View all courses " + I("arrow-right"))}</div>${grid(list.slice(0, 3))}</div></section>` : ""}
${stats()}<section class="wrap page"><h2>The internet’s free AI classroom</h2><p>${list.length} learning options · ${list.filter((c) => c.freeCertificate).length} with free certificates · ${new Set(list.map((c) => c.provider)).size} providers · Verified course catalogue</p><div class="row">${[...new Set(list.map((c) => c.topic))].map((t) => button("topic:" + t, t, "btn")).join("")}</div><h3>How it works</h3><p>Explore the catalogue, compare up to four courses and save a shortlist. Enrol with the provider, then track your progress here.</p>${link("roadmaps", "See learning roadmaps →", "btn")}<details><summary>Are certificates really free?</summary>Only the Free certificates page lists exclusively verified free credentials. Completion requirements apply. Paid upgrades are optional.</details><details><summary>Where does Scout search?</summary>Scout searches stored records in this preview. Provider terms may change.</details></section>`;
}
function select(key, label, values) {
  return `<label>${label}<select name="${key}">${values.map((v) => `<option ${filters[key] === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
}
function results() {
  let words = q
    .toLowerCase()
    .replace(/under (five|\d+) (hours?|weeks?)/g, "")
    .split(/[^a-z0-9]+/)
    .filter(
      (w) =>
        w &&
        !"a an ai for me i want free the with certificate certificates certification courses course learn teach to in and beginner beginners introductory intermediate"
          .split(" ")
          .includes(w),
    );
  let limit = q.match(/under (five|\d+) (hour|week)/i);
  let list = visible().filter(
    (c) =>
      (c.freeCertificate ||
        (route() !== "certificates" &&
          !/\b(certificates?|certification)\b/i.test(q))) &&
      (c.category ||
        route() === "reading" ||
        q.trim() ||
        (filters.topic && filters.topic !== "All") ||
        (filters.provider && filters.provider !== "All")) &&
      (route() !== "reading" || c.format) &&
      words.every((w) =>
        [
          c.title,
          c.summary,
          c.provider,
          c.topic,
          c.level,
          c.format,
          c.cert,
          promptPath.includes(c.id)
            ? "generative AI large language models LLM"
            : "",
          ["writing", "prompts", "advanced", "guide"].includes(c.id)
            ? "prompt engineering prompt writing prompting prompts write better prompts"
            : "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(w),
      ) &&
      (!limit ||
        (limit[2] === "week" &&
          c.weeks &&
          c.weeks < Number(limit[1] === "five" ? 5 : limit[1]))) &&
      (!/\bbeginners?\b/i.test(q) || c.level === "Beginner") &&
      (!/\bintermediate\b/i.test(q) || c.level === "Intermediate") &&
      ["provider", "level", "topic"].every(
        (k) => !filters[k] || filters[k] === "All" || filters[k] === c[k],
      ) &&
      (filters.duration !== "Up to 7 weeks" || (c.weeks && c.weeks <= 7)),
  );
  if (!filters.sort || filters.sort === "Relevance") {
    const rank = (c) =>
      words.reduce(
        (n, w) =>
          n +
          (c.title.toLowerCase().includes(w) ? 4 : 0) +
          (c.topic.toLowerCase().includes(w) ? 2 : 0),
        0,
      );
    list.sort((a, b) => rank(b) - rank(a));
  }
  if (filters.sort === "Recently verified")
    list.sort((a, b) => (b.checked || "").localeCompare(a.checked || ""));
  if (filters.sort === "Newest")
    list.sort((a, b) => (b.first || "").localeCompare(a.first || ""));
  if (filters.sort === "Shortest")
    list.sort((a, b) => (a.weeks || 99) - (b.weeks || 99));
  if (filters.sort === "Title")
    list.sort((a, b) => a.title.localeCompare(b.title));
  return `<p role="status">${list.length} results in the preview catalogue · ${list.filter((c) => c.freeCertificate).length} with free certificates</p>${grid(list)}`;
}
function explore(r) {
  return `${flash ? '<div class="mini scan">' + scene + "</div>" : ""}<h2>${r === "certificates" ? "Free certificates" : r === "reading" ? "Free reading" : "Explore courses"}</h2>${search()}<form class="row" id="filters">${[
    "provider",
    "level",
    "topic",
  ]
    .map((k) =>
      select(k, k, [
        "All",
        ...new Set(
          visible()
            .filter((c) => r !== "certificates" || c.freeCertificate)
            .map((c) => c[k]),
        ),
      ]),
    )
    .join(
      "",
    )}${select("duration", "Duration", ["All", "Up to 7 weeks"])}${select("sort", "Sort", ["Relevance", "Newest", "Recently verified", "Shortest", "Title"])}${button("clear", "Reset", "btn")}</form><p>Reading resources appear in topic searches. ${link("reading", "Browse free reading →")} · ${link("fresh", "Latest checks →")}</p><div id="results">${results()}</div>`;
}
function detail(c) {
  if (c.inactive) return "Course unavailable. Saved progress retained.";
  return `<div class="detail">${link("explore", "← Explore courses")}<h2>${c.title}</h2><strong>${c.provider} · ${c.format ? c.format + " · " : ""}${c.topic} · ${c.level} · ${c.duration}</strong><p>${c.summary}</p><h3>Free-o-Meter · ${c.freeCertificate ? "100% Free" : c.category ? "Free to learn" : "Free reading"}</h3>${c.cert}. ${c.condition}<p><a href="${c.evidence}" target="_blank">${c.freeCertificate ? "Certificate evidence" : "Learning material"} ↗</a> · Checked ${c.checked ? when(c.checked) : "24 Dec 2026"}</p>${c.proof ? `<details><summary>Verification evidence</summary>${esc(c.proof.join(" / "))}<p>First indexed · ${when(c.first)}</p></details>` : ""}<p>English · Difficulty is an editorial guide. Geographic eligibility and enrolment deadlines are unverified.</p>${actions(c)}${official(c)}</div>`;
}
function compare() {
  return `<h2>Compare courses</h2>Pick up to four courses.<div class="options">${visible()
    .map(
      (c) =>
        `<label><input type="checkbox" value="${c.id}" ${state.compare.includes(c.id) ? "checked" : state.compare.length >= 4 ? "disabled" : ""}> ${c.title}</label>`,
    )
    .join("")}</div><div class="scroll">${
    state.compare.length
      ? `<table>${Object.entries({
          title: "Course",
          provider: "Provider",
          level: "Level",
          duration: "Duration",
          cert: "Certificate",
          condition: "Requirements",
          url: "Enrol",
        })
          .map(
            ([k, l]) =>
              `<tr><th>${l}</th>${state.compare
                .map(by)
                .map(
                  (c) =>
                    `<td>${k === "url" ? official(c) : k === "title" ? link(c.id, c.title) : c[k]}</td>`,
                )
                .join("")}</tr>`,
          )
          .join("")}</table>`
      : ""
  }</div>`;
}
function progress(c) {
  return `<label>Progress <output>${state.saved[c.id]}%</output><input type="range" step="5" value="${state.saved[c.id]}" data-progress="${c.id}"></label>`;
}
function learning() {
  let ids = Object.keys(state.saved);
  return `<h2>My learning</h2><p>${ids.length} saved · <span id="done">${completed()}</span> completed · Stored on this browser only</p>${ids.length ? grid(ids.map(by)) : link("explore", "Find a course to save →", "btn primary")}`;
}
const completed = () =>
  Object.values(state.saved).filter((v) => v === 100).length;
function owner() {
  return `<h2>Owner dashboard</h2>${link("discovery", "Discovery desk →", "btn primary")}<p>Local demo · No authentication or live jobs. Changes affect this browser only.</p><div class="row">${link("editor", I("settings") + " Visual editor", "btn primary")}${state.previous ? button("undo", "Restore previous design", "btn") : ""}</div><h3>${visible().length} visible courses · ${new Set(all.map((c) => c.provider)).size} sources</h3>${all.map((c) => `<div class="row split line">${link(c.id, c.title)}${button("hide:" + c.id, state.hidden.includes(c.id) ? "Show" : "Hide", "btn")}</div>`).join("")}<h3>Source review</h3>${[...new Set(all.map((c) => c.provider))].join(", ")} · See Discovery desk for scan history. Daily automation awaits approval.</p>`;
}
function editor() {
  draft ??= { ...state.design };
  return `<h2>Visual editor</h2><form id="editor"><div class="options">${Object.entries(
    draft,
  )
    .map(
      ([k, v]) =>
        `<label>${k} ${k === "font" || k === "feature" ? `<select name="${k}">${(k === "font" ? ["Kalam", "Caveat", "Patrick Hand"] : all.map((c) => c.title)).map((t, i) => `<option value="${k === "font" ? t : i}" ${(k === "font" ? t : i) == v ? "selected" : ""}>${t}</option>`).join("")}</select>` : `<input name="${k}" type="${typeof v === "boolean" ? "checkbox" : typeof defaults[k] === "string" && defaults[k].startsWith("#") ? "color" : "text"}" ${v === true ? "checked" : ""} value="${esc(v)}" maxlength="70">`}</label>`,
    )
    .join(
      "",
    )}</div></form><div class="row">${link("draft", "Preview draft", "btn primary")}${button("discard", "Discard changes", "btn")}</div>`;
}
function render() {
  let r = route(),
    d = r === "draft" && draft ? draft : state.design;
  for (let k in d)
    if (String(defaults[k]).startsWith("#") || k === "font")
      document.body.style.setProperty("--" + k, d[k]);
  document.body.className = (d.motion ? "" : "still ") + (flash ? "found" : "");
  root.innerHTML = `${r === "draft" ? `<aside>Draft only ${link("editor", "Keep editing", "btn")} ${button("apply", "Apply locally", "btn")}</aside>` : ""}${d.banner ? `<aside>${esc(d.banner)}</aside>` : ""}<header class="wrap">${link("home", '<svg viewBox="0 0 32 32"><path style="fill:var(--peach);transform:none" d="M3 13L16 2L29 13V27Q29 30 26 30H6Q3 30 3 27Z" stroke="currentColor"/><path style="fill:var(--ink)" d="M16 24C3 15 13 10 16 15C19 10 29 15 16 24"/></svg>' + "AI on the House", "brand")}<nav>${link("home", "Home")}${link("explore", "Explore courses")}${link("certificates", "Free certificates")}${link("roadmaps", "Roadmaps")}${link("compare", "Compare" + (state.compare.length ? " (" + state.compare.length + ")" : ""))}</nav>${link("learning", I("book-open") + " My learning", "btn learn")}<button id="menu" aria-label="Toggle menu" data-act="menu">${I("menu")}</button></header><main>${["home", "draft"].includes(r) ? home(d) : `<section class="wrap page">${r === "discovery" ? panel(reload) : r === "fresh" ? discoveries() : r === "providers" ? providers() : by(r) ? detail(by(r)) : r === "learning" ? learning() : r === "compare" ? compare() : r === "owner" ? owner() : r === "editor" ? editor() : r === "roadmaps" ? `<h2>Learning roadmaps</h2><h3>Prompt writing &amp; engineering</h3><p>Start with how language models work, write your first prompt, then test and review the results.</p>${grid(promptPath.map(by).filter((c) => visible().includes(c)))}<h3>From Python to AI agents</h3>${grid(["python", "ai", "agents"].map(by).filter((c) => visible().includes(c)))}<h3>Data foundations</h3>${grid(visible().filter((c) => c.topic === "Data Science"))}` : explore(r)}</section>`}</main><footer class="wrap row split">AI on the House · Preview only ${link("owner", I("settings") + " Owner demo")}</footer><div role="status" id="toast"></div>`;
  createIcons({ icons });
  const note = document.querySelector(".mini .note");
  if (note)
    note.textContent = document.querySelector("#results article")
      ? "Found some!"
      : "Try again?";
  globe();
  startTips();
  flash = false;
}
let timer;
function toast(t) {
  clearTimeout(timer);
  document.querySelector("#toast").textContent = t;
  timer = setTimeout(
    () => (document.querySelector("#toast").textContent = ""),
    2000,
  );
}
function act(a) {
  let [key, id] = a.split(":");
  if (key === "menu")
    return document.querySelector("nav").classList.toggle("open");
  if (key === "save") {
    if (id in state.saved) delete state.saved[id];
    else state.saved[id] = 0;
  }
  if (key === "compare") {
    if (state.compare.includes(id))
      state.compare = state.compare.filter((x) => x !== id);
    else if (state.compare.length < 4) state.compare.push(id);
    else return toast("Four selected. Remove one in Compare.");
  }
  if (key === "clear" || key === "topic") {
    q = "";
    filters = id ? { topic: id } : {};
    location.hash = "explore";
  }
  if (key === "hide") {
    if (state.hidden.includes(id))
      state.hidden = state.hidden.filter((x) => x !== id);
    else {
      state.hidden.push(id);
      state.compare = state.compare.filter((x) => x !== id);
    }
  }
  if (key === "apply" && draft) {
    state.previous = state.design;
    state.design = draft;
    draft = null;
    location.hash = "home";
  }
  if (key === "discard" || key === "undo") {
    draft = null;
    if (key === "undo") {
      state.design = state.previous;
      delete state.previous;
    }
    location.hash = "owner";
  }
  save();
  render();
  if (key === "save")
    toast(
      id in state.saved ? "Saved to My learning" : "Removed from My learning",
    );
}
root.onclick = (e) => {
  let b = e.target.closest("[data-act]");
  if (b) {
    e.preventDefault();
    act(b.dataset.act);
  } else if (e.target.closest("a")) {
    document.querySelector("nav").classList.remove("open");
    if (
      ["#home", "#certificates", "#explore", "#reading"].includes(
        e.target.closest("a").hash,
      )
    ) {
      q = "";
      filters = {};
      if (e.target.closest("a").hash === location.hash) {
        render();
        scrollTo(0, 0);
      }
    }
  }
};
root.onchange = (e) => {
  let t = e.target;
  if (t.form?.id === "filters") {
    filters = Object.fromEntries(new FormData(t.form));
    document.querySelector("#results").innerHTML = results();
    createIcons({ icons });
  } else if (t.type === "checkbox" && !t.form) act("compare:" + t.value);
};
root.oninput = (e) => {
  let t = e.target;
  if (t.form?.id === "editor")
    draft[t.name] = t.type === "checkbox" ? t.checked : t.value;
  if (t.dataset.progress) {
    state.saved[t.dataset.progress] = +t.value;
    t.previousElementSibling.value = t.value + "%";
    document.querySelector("#done").textContent = completed();
    save();
  }
};
root.onsubmit = (e) => {
  e.preventDefault();
  if (e.target.id !== "search") return;
  q = e.target.querySelector("input").value;
  flash = true;
  if (["home", "draft"].includes(route())) {
    filters = {};
    location.hash = "explore";
  } else render();
};
window.onhashchange = () => {
  render();
  scrollTo(0, 0);
};
render();

reload();
setInterval(() => {
  if (
    !document.hidden &&
    ["home", "explore", "fresh", "certificates", "providers"].includes(route())
  )
    reload(false);
}, 30000);
