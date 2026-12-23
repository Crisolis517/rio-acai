/* Vaso 360°: gira al bajar por la página, al arrastrarlo o con el control */
(() => {
  const caja = document.getElementById("giro"), rango = document.getElementById("giro-rango");
  if (!caja || !rango) return;
  const total = +caja.dataset.total, canvas = caja.querySelector("canvas"), ctx = canvas.getContext("2d");
  const cuadros = [], quieto = document.documentElement.classList.contains("estatico");
  let pos = 0, manual = false, x0 = null, p0 = 0, cargado = false;
  const vuelta = (n) => ((n % total) + total) % total;
  const pintar = () => {
    const i = Math.round(vuelta(pos)) % total, img = cuadros[i];
    if (img && img.complete && img.naturalWidth) { ctx.drawImage(img, 0, 0, canvas.width, canvas.height); caja.classList.add("listo"); }
    rango.value = i;
  };
  const cargar = () => {
    if (cargado) return; cargado = true;
    for (let i = 0; i < total; i++) {
      const im = new Image(); im.onload = () => { if (i === Math.round(vuelta(pos)) % total) pintar(); };
      im.src = `assets/giro/g_${String(i + 1).padStart(2, "0")}.webp`; cuadros[i] = im;
    }
  };
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); cargar(); } }, { rootMargin: "900px 0px" }).observe(caja);
  if (!quieto) {
    let pedido = false;
    addEventListener("scroll", () => {
      if (manual || pedido) return; pedido = true;
      requestAnimationFrame(() => {
        pedido = false; const r = caja.getBoundingClientRect(), p = (innerHeight - r.top) / (innerHeight + r.height);
        if (p > 0 && p < 1) { pos = p * total; pintar(); }
      });
    }, { passive: true });
  }
  rango.addEventListener("input", () => { manual = true; pos = +rango.value; pintar(); });
  caja.addEventListener("pointerdown", (e) => { cargar(); manual = true; x0 = e.clientX; p0 = pos; caja.setPointerCapture(e.pointerId); });
  caja.addEventListener("pointermove", (e) => { if (x0 !== null) { pos = p0 + ((e.clientX - x0) / caja.clientWidth) * total * -0.8; pintar(); } });
  for (const ev of ["pointerup", "pointercancel"]) caja.addEventListener(ev, () => { x0 = null; });
})();
