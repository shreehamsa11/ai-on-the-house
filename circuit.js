// Each signal follows the same path as its copper trace, including at narrow widths.
function traces(side) {
  const paths = [
    "M0 16H36L78 58H151",
    "M0 90H151",
    "M0 164H36L78 122H151",
    "M15 50H37L64 77H151",
    "M15 130H37L64 103H151",
  ];
  return `<svg class="wire ${side}" aria-hidden="true" viewBox="0 0 150 180" preserveAspectRatio="none">
 ${paths.map((d, i) => `<g style="--delay:${i * -0.43}s"><path d="${d}"/><path class="charge" pathLength="100" d="${d}"/><circle cx="${i < 3 ? 3 : 15}" cy="${[16, 90, 164, 50, 130][i]}" r="3"/></g>`).join("")}</svg>`;
}
export function circuit() {
  return `<div class="matcher"><h4>Matcher</h4><div class="processor">
 ${traces("inbound")}<div class="core" aria-label="AI course matcher"><b>AI</b></div>${traces("outbound")}
 </div></div>`;
}
export function showMatches(board, list) {
  const providers = [...new Set(list.map((c) => c.provider))];
  const credentials = [
    ...new Set(
      list.map((c) =>
        c.format
          ? "Unverified"
          : c.category === "A"
            ? "Free certificate"
            : c.category === "B"
              ? "Paid certificate"
              : "No certificate",
      ),
    ),
  ];
  board.querySelector("#labcount").textContent =
    list.length + " matching " + (list.length === 1 ? "course" : "courses");
  board.querySelector("#providers").textContent =
    providers.join(" · ") || "Try changing a filter";
  board.querySelector("#credentials").textContent =
    credentials.join(" · ") || "—";
  board.querySelector("#viewMatches").disabled = !list.length;
  for (const line of board.querySelectorAll(".charge,.core b")) {
    for (const animation of line.getAnimations()) animation.currentTime = 0;
  }
}
