export const scene = `<div class="scene" role="group" aria-label="Scout hovering at the centre of Earth">
<canvas class="planet"></canvas><div class="air"></div>
<svg class="path" viewBox="0 0 500 500"><path d="M190 180 Q300 -50 405 210 T240 380 L180 230 Z"/></svg>
<svg class="scout" viewBox="0 0 400 425">
<defs>
<radialGradient id="pearl" cx=".39" cy=".25" r=".75"><stop stop-color="#fff"/><stop offset=".52" stop-color="#fffaf0"/><stop offset=".8" stop-color="#c4dae4"/><stop offset=".96" stop-color="#7897ac"/><stop offset="1" stop-color="#c2ecff"/></radialGradient>
<radialGradient id="teal" cx=".3" cy=".18" r=".85"><stop stop-color="#92fff6"/><stop offset=".4" stop-color="#08bfbe"/><stop offset=".82" stop-color="#026478"/><stop offset="1" stop-color="#072a45"/></radialGradient>
<radialGradient id="orange" cx=".4" cy=".25" r=".78"><stop stop-color="#ffda73"/><stop offset=".5" stop-color="#ff8b20"/><stop offset=".9" stop-color="#c34308"/><stop offset="1" stop-color="#ff9725"/></radialGradient>
<linearGradient id="glass" x2=".25" y2="1"><stop stop-color="#455770"/><stop offset=".34" stop-color="#091630"/><stop offset="1" stop-color="#010b1f"/></linearGradient>
<g id="arm"><circle r="28" fill="url(#teal)"/><ellipse cy="55" rx="26" ry="50" fill="url(#pearl)"/><path d="M-25 68Q0 80 25 68" fill="none" stroke="#227285" stroke-width="4"/><ellipse cy="93" rx="25" ry="27" fill="url(#orange)"/><ellipse cx="18" cy="88" rx="10" ry="14" fill="url(#orange)"/></g>
</defs>
<ellipse cx="200" cy="401" rx="36" ry="6" fill="none" stroke="#8dfcff" stroke-width="4" style="filter:drop-shadow(0 0 7px cyan)"/>
<use href="#arm" transform="translate(119 263) rotate(39)"/>
<g class="wave"><use href="#arm" transform="translate(281 263) rotate(-124)"/></g>
<path d="M116 249C87 297 141 381 200 381S313 297 284 249Q200 189 116 249" fill="url(#pearl)" stroke="#14566a" stroke-width="3"/>
<path d="M120 330Q200 309 280 330M137 260Q200 303 263 260" fill="none" stroke="#557480" stroke-width="2"/>
<path d="M170 313Q160 306 166 329Q176 361 200 361T234 329Q240 306 230 313Z" fill="url(#teal)" stroke="#05384e" stroke-width="4"/>
<path d="M200 344L187 331C180 322 195 319 200 327C205 319 220 322 213 331Z" fill="#99ffff"/>
<g class="head">
<path d="M193 53V28Q200 17 207 28V53" stroke="#0d4757" stroke-width="4" fill="url(#teal)"/>
<circle class="beacon" cx="200" cy="24" r="14" fill="url(#orange)"/>
<rect x="41" y="106" width="318" height="104" rx="48" fill="url(#teal)" stroke="#083d52" stroke-width="3"/>
<ellipse cx="53" cy="158" rx="10" ry="28" fill="url(#orange)"/><ellipse cx="347" cy="158" rx="10" ry="28" fill="url(#orange)"/>
<rect x="66" y="40" width="268" height="224" rx="107" fill="url(#pearl)" stroke="url(#teal)" stroke-width="9"/>
<path d="M102 69Q123 26 200 31T298 69Q200 34 102 69" fill="url(#orange)"/>
<path d="M113 85Q144 55 230 64" stroke="white" stroke-width="7" stroke-linecap="round" fill="none"/>
<rect x="87" y="83" width="226" height="157" rx="72" fill="url(#glass)" stroke="#123649" stroke-width="6"/>
<path d="M104 137Q122 83 197 93Q140 98 104 137" fill="#fff9"/>
<g class="eyes" fill="#58faff"><rect x="137" y="129" width="29" height="43" rx="13"/><rect x="234" y="129" width="29" height="43" rx="13"/></g>
<path d="M178 190Q200 216 222 190" stroke="#58faff" stroke-linecap="round" stroke-width="10" fill="none"/>
</g></svg><span class="note"></span></div>`;
document.addEventListener("pointermove", (e) => {
  const head = document.querySelector(".head");
  if (
    !head ||
    document.body.classList.contains("still") ||
    matchMedia("(prefers-reduced-motion:reduce)").matches
  )
    return;
  const r = head.getBoundingClientRect(),
    limit = (x) => Math.min(1, Math.max(-1, x / 300));
  head.style.setProperty("--x", limit(e.clientX - r.x - r.width / 2));
  head.style.setProperty("--y", limit(e.clientY - r.y - r.height / 2));
});

const hints = [
  "Hi, I’m Scout! What shall we learn?",
  "Try searching for “Python”.",
  "Try searching for “prompt writing”!",
  "New to AI? Try “beginner”.",
  "Compare up to four courses!",
  "Save a course to track your progress.",
  "Check the certificate requirements!",
];
let timer;
export function startTips() {
  clearInterval(timer);
  const bubble = document.querySelector(".hero .note");
  if (!bubble) return;
  const input = document.querySelector(".hero input");
  let index = 0;
  const paused = () =>
    document.body.classList.contains("still") ||
    matchMedia("(prefers-reduced-motion:reduce)").matches;
  function say(message) {
    bubble.textContent = message;
    if (!paused())
      bubble.animate(
        [
          { opacity: 0.6, translate: "0 4px" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 240 },
      );
  }
  function restart(message) {
    clearInterval(timer);
    say(message);
    timer = setInterval(() => {
      if (!paused() && !document.hidden) say(hints[++index % hints.length]);
    }, 5500);
  }
  restart(hints[0]);
  input.addEventListener("focus", () => restart("Try a topic or a provider."));
  input.addEventListener("input", () => {
    const value = input.value.trim().toLowerCase();
    const tip = !value
      ? "Try a topic or a provider."
      : value.includes("python")
        ? "Python is great for building AI!"
        : value.includes("agent")
          ? "Try the Hugging Face course!"
          : value.includes("cert")
            ? "Check what you need to pass!"
            : "Ready? Hit the arrow to search!";
    if (bubble.textContent !== tip) restart(tip);
  });
  for (const link of document.querySelectorAll(".hero .ctas a")) {
    const suggest = () =>
      restart(
        link.hash === "#certificates"
          ? "See how to earn a free certificate!"
          : "Filter by level, topic or provider!",
      );
    link.addEventListener("pointerenter", suggest);
    link.addEventListener("focus", suggest);
  }
}
