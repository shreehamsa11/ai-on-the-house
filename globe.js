// Orthographic projection. Cache the surface coordinates and lighting for each pixel.
async function texture(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, 2048, 1024);
  return ctx.getImageData(0, 0, 2048, 1024).data;
}
let maps;
export async function globe() {
  const canvas = document.querySelector(".planet");
  if (!canvas) return;
  maps ??= Promise.all([
    texture("./earth_atmos_2048.jpg"),
    texture("./earth_clouds_1024.png"),
  ]);
  const [land, cloud] = await maps;
  if (!canvas.isConnected) return;
  const n =
    (canvas.width =
    canvas.height =
      Math.min(1160, Math.ceil(canvas.clientWidth * devicePixelRatio)));
  const ctx = canvas.getContext("2d"),
    frame = ctx.createImageData(n, n),
    out = frame.data;
  const pos = new Int32Array(n * n),
    light = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const x = (2 * ((i % n) + 0.5)) / n - 1,
      y = (2 * (Math.floor(i / n) + 0.5)) / n - 1,
      z = Math.sqrt(1 - x * x - y * y);
    if (!z) continue;
    pos[i] =
      (Math.floor(512 + (Math.asin(y) * 1024) / Math.PI) << 11) +
      Math.floor(1024 + (Math.atan2(x, z) * 1024) / Math.PI);
    light[i] = Math.max(0.09, 0.26 + 0.82 * z + 0.52 * x - 0.47 * y);
    out[i * 4 + 3] = 255;
  }
  const start = performance.now(),
    motion = matchMedia("(prefers-reduced-motion:reduce)");
  function paint() {
    if (!canvas.isConnected) return;
    const t = (performance.now() - start) / 1000;
    if (
      (canvas.getBoundingClientRect().bottom > 0 && !document.hidden) ||
      t < 1
    ) {
      const shift = Math.floor(174 + t * 6),
        wind = Math.floor(174 + t * 7);
      for (let i = 0; i < pos.length; i++) {
        const l = light[i];
        if (!l) continue;
        const p = pos[i],
          v = p & ~2047,
          k = 4 * (v + ((p + shift) & 2047)),
          a = Math.min(1, cloud[4 * (v + ((p + wind) & 2047)) + 3] / 190);
        const j = i * 4,
          s = (1 - a) * l;
        out[j] = land[k] * s + 218 * a * l;
        out[j + 1] = land[k + 1] * s + 232 * a * l + 6;
        out[j + 2] = land[k + 2] * s + 245 * a * l + 19;
      }
      ctx.putImageData(frame, 0, 0);
    }
    if (!motion.matches && !document.body.classList.contains("still"))
      setTimeout(paint, 160);
  }
  paint();
}
