/* Armador de pedido por pasos: escribe el mensaje y abre WhatsApp. No cobra ni guarda datos. */
(() => {
  const S = window.SITE, f = document.getElementById("armador");
  if (!f || !S) return;
  const $ = (id) => document.getElementById(id);
  const num = (n) => n.toFixed(2).replace(".", ","), dinero = (n) => "$" + num(n);
  const el = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; };
  const grupos = Object.entries(S.toppings), caja = $("toppings");
  const NUM = ["", "una", "dos"], UN = ["", "un", "dos"];

  caja.textContent = "";
  grupos.forEach(([titulo, nombres], gi) => {
    const g = el("div", "top-grupo"), cab = el("p", "top-titulo", titulo), pista = el("span", "top-pista"), l = el("div", "top-lista");
    pista.dataset.grupo = gi; cab.append(pista); g.setAttribute("role", "group"); g.setAttribute("aria-label", titulo);
    for (const n of nombres) {
      const et = el("label", "top"), i = el("input"), s = el("span", "", n);
      i.type = "checkbox"; i.name = "topping"; i.value = n; i.dataset.grupo = gi; et.append(i);
      if (S.favoritos.includes(n)) {
        et.classList.add("top--favorito"); et.append(document.querySelector(".estrella").cloneNode(true)); s.append(el("small", "", "Favorito"));
      }
      et.append(s); l.append(et);
    }
    g.append(cab, l); caja.append(g);
  });

  let orden = [];        // toppings en el orden en que se eligen
  const listos = [];     // vasos ya agregados
  const marcado = (n) => f.querySelector(`[name=${n}]:checked`);

  function leer() {
    const b = marcado("base"), t = marcado("tamano"), p = marcado("proteina");
    const incluye = +t.dataset.incluye, extra = orden.slice(incluye);
    const lineas = [[`${t.dataset.nombre}, base ${b.dataset.nombre}`, +t.dataset.precio]];
    if (extra.length) lineas.push([`${extra.length} ${extra.length > 1 ? "toppings adicionales" : "topping adicional"}: ${extra.join(", ")}`, extra.length * S.precioToppingAdicional]);
    if (p) lineas.push([p.dataset.nombre, +p.dataset.precio]);
    lineas.push(["Empaque para llevar", S.precioEmpaque]);
    return { base: b, tam: t, incluye, extra, incluidos: orden.slice(0, incluye), lineas, suma: lineas.reduce((s, l) => s + l[1], 0) };
  }
  const bebidas = () => [...f.querySelectorAll("[name=bebida]:checked")].map((i) => [`${i.dataset.nombre} ${marcado("temp-" + i.value).value}`, +i.dataset.precio]);

  /* Datos de entrega: nombre, teléfono y ubicación en el mapa o dirección escrita */
  const CAMPOS = ["envio-nombre", "envio-tel", "envio-ref"];
  let intento = false;
  function revisar() {
    const [nom, tel, ref] = CAMPOS.map((id) => $(id).value.trim()), n = tel.replace(/\D/g, "").length;
    const mal = [nom.length < 2, n < 9 || n > 15, !window.ENVIO && ref.length < 4];
    CAMPOS.forEach((id, i) => { $(id).closest(".campo").classList.toggle("erro", mal[i]); $(id).setAttribute("aria-invalid", String(mal[i])); });
    const falta = ["tu nombre", tel ? "un teléfono completo" : "tu teléfono", "tu ubicación o dirección"].filter((_, i) => mal[i]);
    const texto = falta.length ? `Falta ${falta.length > 1 ? falta.slice(0, -1).join(", ") + " y " + falta.at(-1) : falta[0]}.` : "";
    if ($("envio-falta").textContent !== texto) $("envio-falta").textContent = texto;
    const primero = CAMPOS.find((_, i) => mal[i]), aviso = $("envio-falta");
    if (primero && aviso.previousElementSibling !== $(primero)) $(primero).after(aviso); // el aviso va bajo el campo que falta
    return primero;
  }

  function pintarRecibo(vasos, beb, total) {
    const r = $("recibo"); r.textContent = "";
    vasos.forEach((v, i) => {
      const caja = el("div", "rec-vaso");
      if (vasos.length > 1) {
        const c = el("p", "rec-n", `Vaso ${i + 1}`);
        if (i < listos.length) { const q = el("button", "link", "Quitar"); q.type = "button"; q.setAttribute("aria-label", `Quitar vaso ${i + 1}`); q.onclick = () => { listos.splice(i, 1); actualizar(); }; c.append(q); }
        caja.append(c);
      }
      v.lineas.forEach(([t, p], k) => {
        const l = el("p", k ? "rec-l" : "rec-l rec-l--base"); l.append(el("span", "", t), el("span", "preco", num(p))); caja.append(l);
        if (!k) { const u = el("ul", "rec-top"); (v.incluidos.length ? v.incluidos : ["Toppings por elegir"]).forEach((x) => u.append(el("li", "", x))); caja.append(u); }
      });
      r.append(caja);
    });
    if (beb.length) { const caja = el("div", "rec-vaso"); beb.forEach(([t, p]) => { const l = el("p", "rec-l"); l.append(el("span", "", t), el("span", "preco", num(p))); caja.append(l); }); r.append(caja); }
    const t = el("p", "rec-total"); t.append(el("span", "", "Total sin envío"), el("span", "", dinero(total))); r.append(t);
  }

  function actualizar() {
    const v = leer(), k = v.tam.value, nombre = v.tam.dataset.nombre.replace(/ \(\d+ oz\)|, \d+ oz(?=\))/, "").toLowerCase(), [a, b, c] = S.sugerencias[k];
    $("incluye").firstElementChild.textContent = `Tu ${k === "bowl" ? "" : "vaso "}${nombre} incluye ${v.incluye} toppings`;
    $("sugerencia").textContent = `Te sugerimos ${NUM[a]} ${a > 1 ? "frutas frescas" : "fruta fresca"}, ${UN[b]} ${b > 1 ? "toppings secos" : "topping seco"} y ${UN[c]} ${c > 1 ? "aderezos o dulces" : "aderezo o dulce"}.`;
    f.querySelectorAll(".top-pista").forEach((p) => {
      const g = +p.dataset.grupo, hay = f.querySelectorAll(`[name=topping][data-grupo="${g}"]:checked`).length;
      p.textContent = hay ? `${hay} de ${[a, b, c][g]} ${[a, b, c][g] > 1 ? "sugeridos" : "sugerido"}` : `Sugerido: ${[a, b, c][g]}`;
    });
    const pts = $("puntos"); pts.textContent = "";
    for (let i = 0; i < Math.max(v.incluye, orden.length); i++) pts.append(el("i", i < orden.length ? (i < v.incluye ? "si" : "mas") : ""));
    const n = v.extra.length, falta = v.incluye - orden.length;
    $("cuenta").textContent = n ? `Elegiste ${n} más de los ${v.incluye} incluidos: se ${n > 1 ? "suman" : "suma"} ${num(n * S.precioToppingAdicional)} a tu pedido`
      : falta && orden.length ? `Te ${falta > 1 ? "quedan" : "queda"} ${falta} por elegir. Cada adicional cuesta 50 centavos` : "Cada adicional cuesta 50 centavos";
    $("cuenta").classList.toggle("cuenta--mas", n > 0);

    const src = `assets/img/vasos/${k}-${v.base.value}.webp`, foto = $("foto");
    if (foto.dataset.pedida !== src) {
      foto.dataset.pedida = src; // si se cambia rápido, solo entra la última
      const nueva = new Image(); nueva.onload = () => { if (foto.dataset.pedida !== src) return; foto.classList.remove("entra"); foto.src = src; void foto.offsetWidth; foto.classList.add("entra"); }; nueva.src = src;
      foto.alt = `${v.tam.dataset.nombre} de ${v.base.dataset.nombre}`;
    }
    const vasos = [...listos, v], beb = bebidas(), total = vasos.reduce((s, x) => s + x.suma, 0) + beb.reduce((s, x) => s + x[1], 0);
    pintarRecibo(vasos, beb, total);
    $("resumen").textContent = listos.length ? `${vasos.length} vasos` : v.lineas[0][0].replace(/ \(\d+ oz\)|, \d+ oz(?=\))/, "");
    $("total").textContent = dinero(total);

    const msj = ["¡Hola, Río Açaí! Vengo de su página web y quiero hacer un pedido."];
    vasos.forEach((x, i) => {
      msj.push("", vasos.length > 1 ? `*Vaso ${i + 1}*` : "*Mi pedido*", `Tamaño: ${x.tam.dataset.nombre} (${dinero(+x.tam.dataset.precio)})`, `Base: ${x.base.dataset.nombre}`, `Toppings: ${x.incluidos.join(", ") || "por elegir"}`);
      x.lineas.slice(1).forEach(([t, p]) => msj.push(`${t} (${dinero(p)})`));
    });
    if (beb.length) msj.push("", ...beb.map(([t, p]) => `${t} (${dinero(p)})`));
    msj.push("", `*Total sin envío: ${dinero(total)}*`, "Pago por transferencia. El envío lo pago aparte.");
    const envio = window.ENVIO, [nom, tel, ref] = CAMPOS.map((id) => $(id).value.trim());
    msj.push("", "*Datos de entrega*", `Nombre: ${nom}`, `Teléfono: ${tel}`);
    if (envio) msj.push(`Ubicación: ${envio.enlace}`);
    if (ref) msj.push(`${envio ? "Referencia" : "Dirección"}: ${ref}`);
    if (envio && !envio.dentro) msj.push("El punto está fuera de la zona de envío. ¿Llegan hasta aquí?");
    $("envio-ref-t").textContent = envio ? "Referencia (opcional)" : "Dirección y referencia";
    if (intento) revisar();
    $("enviar").href = `https://wa.me/${S.whatsapp.numero}?text=${encodeURIComponent(msj.join("\n"))}`;
  }

  f.addEventListener("change", (e) => {
    const i = e.target;
    if (i.name === "topping") orden = i.checked ? [...orden, i.value] : orden.filter((t) => t !== i.value);
    if (i.name === "proteina" && i.checked) f.querySelectorAll("[name=proteina]").forEach((o) => { if (o !== i) o.checked = false; });
    actualizar();
  });
  CAMPOS.forEach((id) => $(id).addEventListener("input", actualizar));
  $("enviar").addEventListener("click", (e) => {
    intento = true; const primero = revisar();
    if (!primero) return;
    e.preventDefault(); $(primero).focus({ preventScroll: true }); $(primero).scrollIntoView({ block: "center" });
  });
  $("otro").addEventListener("click", () => {
    listos.push(leer()); orden = [];
    f.querySelectorAll("[name=topping],[name=proteina]").forEach((i) => (i.checked = false));
    actualizar(); f.querySelector(".paso").scrollIntoView({ block: "start" });
  });
  f.addEventListener("submit", (e) => e.preventDefault());
  f.reset(); actualizar();

  document.getElementById("giro-pedir")?.addEventListener("click", () => {
    f.querySelector("[name=tamano][value=grande]").checked = true; f.querySelector("[name=base][value=miti]").checked = true; actualizar();
  });

  /* Videos cortos: solo corren mientras se ven */
  const vids = document.querySelectorAll("video[data-bucle]");
  if (!document.documentElement.classList.contains("estatico") && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: 0.2 });
    vids.forEach((v) => io.observe(v));
  }
})();
