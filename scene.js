export const scene = `<div class="scene" role="img" aria-label="Scout waves beside a clay Earth">
<div class="orbit"></div><img src="/earth.png" alt="">
<svg class="path" viewBox="0 0 500 500"><path d="M190 180 Q300 -50 405 210 T240 380 L180 230 Z"/></svg>
<div class="scout"><div class="arm"></div><div class="arm wave"></div><div class="foot"></div><div class="foot right"></div><div class="body"><span>♥</span></div><div class="head"><div class="ear"></div><div class="ear right"></div><div class="antenna"></div><div class="shell"><div class="visor"><div class="eyes"><i></i><b></b><i></i></div></div></div></div></div>
<span class="note">Hi, I’m Scout!<svg viewBox="0 0 90 42"><path d="M80 5Q65 43 8 23l15 -6M8 23l11 13"/></svg></span>
<span class="star">✦</span><span class="star two">✦</span><span class="star three">✧</span></div>`;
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
