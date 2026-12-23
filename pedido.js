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

  /* Cada vaso guarda lo elegido. El formulario muestra el vaso activo */
  const CLAVE = "rio-pedido", nuevo = (v) => ({ base: v ? v.base : "miti", tam: v ? v.tam : "bowl", prot: "", orden: [], ok: false });
  let vasos = [nuevo()], activo = 0, paso = 1;
  const marcado = (n) => f.querySelector(`[name=${n}]:checked`), opcion = (n, v) => f.querySelector(`[name="${n}"][value="${v}"]`);

  const nombreDe = (v) => v.tam.dataset.nombre;
  function calcular(v) {
    if (S.sinProteina.includes(v.tam)) v.prot = ""; // el Infantil nunca lleva ni cobra proteína
    const b = opcion("base", v.base), t = opcion("tamano", v.tam), p = v.prot && opcion("proteina", v.prot);
    const incluye = +t.dataset.incluye, extra = v.orden.slice(incluye);
    const lineas = [[`${t.dataset.nombre}, base ${b.dataset.nombre}`, +t.dataset.precio]];
    if (extra.length) lineas.push([`${extra.length} ${extra.length > 1 ? "toppings adicionales" : "topping adicional"}: ${extra.join(", ")}`, extra.length * S.precioToppingAdicional]);
    if (p) lineas.push([p.dataset.nombre, +p.dataset.precio]);
    lineas.push(["Empaque para llevar", S.precioEmpaque]);
    return { base: b, tam: t, incluye, extra, incluidos: v.orden.slice(0, incluye), falta: Math.max(0, incluye - v.orden.length), lineas, suma: lineas.reduce((s, l) => s + l[1], 0) };
  }
  function mostrar() {
    const v = vasos[activo];
    opcion("base", v.base).checked = true; opcion("tamano", v.tam).checked = true;
    f.querySelectorAll("[name=proteina]").forEach((i) => (i.checked = i.value === v.prot));
    f.querySelectorAll("[name=topping]").forEach((i) => (i.checked = v.orden.includes(i.value)));
    actualizar();
  }
  function ir(i, n) { activo = i; mostrar(); irPaso(n); }

  /* Un paso por pantalla. El botón Atrás del teléfono también vuelve un paso */
  const PASOS = 5, SIGUE = ["", "Elegir toppings", "Ir a extras", "Ver resumen", "Datos de entrega"];
  function pintarPaso() {
    f.dataset.paso = paso;
    f.querySelectorAll(".paso").forEach((p) => p.classList.toggle("activo", +p.dataset.n === paso));
    $("etapas").querySelectorAll("button").forEach((b) => {
      const n = +b.dataset.ir; b.classList.toggle("hecha", n < paso);
      if (n === paso) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    $("paso-n").textContent = `Paso ${paso} de ${PASOS}`;
    $("atras").hidden = paso === 1; $("siguiente").hidden = paso === PASOS; $("enviar").hidden = paso !== PASOS;
    const nada = paso === 3 && !vasos[activo].prot && !f.querySelector("[name=bebida]:checked");
    $("siguiente").textContent = nada ? "No, gracias" : SIGUE[paso] || "";
  }
  function arriba() { $("pedido").scrollIntoView({ block: "start", behavior: "instant" }); }
  function irPaso(n, desdeHistorial) {
    if (!desdeHistorial && n !== paso) { history.replaceState({ paso }, ""); history.pushState({ paso: n }, ""); }
    paso = n; pintarPaso(); guardar(); arriba();
    f.querySelector(".paso.activo h3").focus({ preventScroll: true });
  }
  function pedirPaso(n) {
    if (n === paso) return arriba();
    if (n > 2 && paso < 3 && avisar([activo], () => irPaso(n), "Seguir así")) return;
    irPaso(n);
  }
  addEventListener("popstate", (e) => { if (e.state && e.state.paso) irPaso(e.state.paso, true); });
  function quitar(i) {
    vasos.splice(i, 1); if (activo > i || activo >= vasos.length) activo--;
    mostrar(); $("otro").focus({ preventScroll: true });
  }

  /* Si se recarga la página, el pedido sigue ahí mientras la pestaña esté abierta. Los datos personales no se guardan */
  function guardar() {
    try { sessionStorage.setItem(CLAVE, JSON.stringify({ vasos, activo, paso, beb: [...f.querySelectorAll("[name=bebida]:checked")].map((i) => [i.value, marcado("temp-" + i.value).value]) })); } catch {}
  }
  function recuperar() {
    try {
      const d = JSON.parse(sessionStorage.getItem(CLAVE)); if (!d) return;
      const bien = d.vasos.filter((v) => opcion("base", v.base) && opcion("tamano", v.tam)).map((v) => ({ ...nuevo(v), prot: v.prot && opcion("proteina", v.prot) ? v.prot : "", orden: v.orden.filter((n) => opcion("topping", n))}));
      if (!bien.length) return;
      vasos = bien; activo = Math.min(Math.max(0, d.activo | 0), bien.length - 1); paso = Math.min(Math.max(1, d.paso | 0), PASOS);
      d.beb.forEach(([k, temp]) => { const b = opcion("bebida", k), r = opcion("temp-" + k, temp); if (b) b.checked = true; if (r) r.checked = true; });
    } catch {}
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

  function pintarRecibo(lista, beb, total) {
    const r = $("recibo"); r.textContent = "";
    lista.forEach((v, i) => {
      const caja = el("div", "rec-vaso");
      const c = el("p", "rec-n"), acc = el("span", "rec-acc"); c.append(el("span", "", lista.length > 1 ? `Vaso ${i + 1}` : "Tu vaso"), acc);
      [["Cambiar", () => ir(i, 1)], ["Quitar", () => quitar(i)]].slice(0, lista.length > 1 ? 2 : 1).forEach(([txt, hacer]) => {
        const q = el("button", "link", txt); q.type = "button"; q.setAttribute("aria-label", `${txt} vaso ${i + 1}`); q.onclick = hacer; acc.append(q);
      });
      caja.append(c);
      v.lineas.forEach(([t, p], k) => {
        const l = el("p", k ? "rec-l" : "rec-l rec-l--base"); l.append(el("span", "", t), el("span", "preco", num(p))); caja.append(l);
        if (!k) {
          const u = el("ul", "rec-top"); v.incluidos.forEach((x) => u.append(el("li", "", x)));
          if (v.falta && !vasos[i].ok) u.append(el("li", "rec-falta", v.incluidos.length ? `${v.falta > 1 ? "Faltan" : "Falta"} ${v.falta} por elegir` : "Toppings por elegir"));
          caja.append(u);
        }
      });
      r.append(caja);
    });
    if (beb.length) { const caja = el("div", "rec-vaso"); beb.forEach(([t, p]) => { const l = el("p", "rec-l"); l.append(el("span", "", t), el("span", "preco", num(p))); caja.append(l); }); r.append(caja); }
    const t = el("p", "rec-total"); t.append(el("span", "", "Total sin envío"), el("span", "", dinero(total))); r.append(t);
  }

  function actualizar() {
    const act = vasos[activo], orden = act.orden, v = calcular(act), k = v.tam.value, nombre = v.tam.dataset.nombre.replace(/ \(\d+ oz\)|, \d+ oz(?=\))/, "").toLowerCase(), [a, b, c] = S.sugerencias[k];
    $("incluye").firstElementChild.textContent = `${orden.length} de ${v.incluye} toppings`;
    $("sugerencia").textContent = `Tu ${nombreDe(v)} incluye ${v.incluye}. Te sugerimos ${NUM[a]} ${a > 1 ? "frutas" : "fruta"}, ${UN[b]} ${b > 1 ? "secos" : "seco"} y ${UN[c]} ${c > 1 ? "aderezos o dulces" : "aderezo o dulce"}.`;
    f.querySelectorAll(".top-pista").forEach((p) => {
      const g = +p.dataset.grupo, hay = f.querySelectorAll(`[name=topping][data-grupo="${g}"]:checked`).length;
      p.textContent = hay ? `${hay} ${hay > 1 ? "elegidos" : "elegido"}` : `Sugerido: ${[a, b, c][g]}`;
    });
    const sinProt = S.sinProteina.includes(k);
    f.querySelector(".proteina").hidden = sinProt; $("sin-proteina").hidden = !sinProt; $("extras").classList.toggle("extras--solo", sinProt);
    if (sinProt) f.querySelectorAll("[name=proteina]").forEach((i) => (i.checked = false));
    const pts = $("puntos"); pts.textContent = "";
    for (let i = 0; i < Math.max(v.incluye, orden.length); i++) pts.append(el("i", i < orden.length ? (i < v.incluye ? "si" : "mas") : ""));
    const n = v.extra.length, falta = v.incluye - orden.length;
    $("cuenta").textContent = n ? `${n} ${n > 1 ? "adicionales" : "adicional"}: + ${num(n * S.precioToppingAdicional)}`
      : falta ? `Te ${falta > 1 ? "faltan" : "falta"} ${falta}` : `Listo. Cada adicional, ${num(S.precioToppingAdicional)}`;
    $("cuenta").classList.toggle("cuenta--mas", n > 0);

    const src = `assets/img/vasos/${k}-${v.base.value}.webp`, foto = $("foto");
    if (foto.dataset.pedida !== src) {
      foto.dataset.pedida = src; $("mini").src = src; // si se cambia rápido, solo entra la última
      const nueva = new Image(); nueva.onload = () => { if (foto.dataset.pedida !== src) return; foto.classList.remove("entra"); foto.src = src; void foto.offsetWidth; foto.classList.add("entra"); }; nueva.src = src;
      foto.alt = `${v.tam.dataset.nombre} de ${v.base.dataset.nombre}`;
    }
    const lista = vasos.map(calcular), beb = bebidas(), total = lista.reduce((s, x) => s + x.suma, 0) + beb.reduce((s, x) => s + x[1], 0);
    pintarRecibo(lista, beb, total);
    $("resumen").textContent = vasos.length > 1 ? `${vasos.length} vasos` : `${nombreDe(v)}, ${v.base.dataset.nombre}`;
    $("total").textContent = dinero(total);

    const msj = ["¡Hola, Río Açaí! Vengo de su página web y quiero hacer un pedido."];
    lista.forEach((x, i) => {
      msj.push("", vasos.length > 1 ? `*Vaso ${i + 1}*` : "*Mi pedido*", `Tamaño: ${x.tam.dataset.nombre} (${dinero(+x.tam.dataset.precio)})`, `Base: ${x.base.dataset.nombre}`, `Toppings (${x.incluidos.length} de ${x.incluye}): ${x.incluidos.join(", ") || "por elegir"}`);
      if (x.falta && x.incluidos.length) msj.push("Confirmo que no quiero más toppings en este vaso");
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
    pintarPaso(); guardar();
  }

  /* Aviso cuando faltan toppings: al seguir, al agregar otro vaso y al enviar */
  const dlg = $("aviso-pedido");
  function boton(texto, principal, hacer) {
    const b = el("button", principal ? "botao" : "botao botao--secundario", texto); b.type = "button"; b.onclick = hacer; return b;
  }
  function avisar(indices, seguir, textoSeguir) {
    const faltan = indices.map((i) => ({ i, v: calcular(vasos[i]), e: vasos[i] })).filter((c) => !c.e.ok && c.v.falta);
    if (!faltan.length) return false;
    const cero = faltan.find((c) => !c.v.incluidos.length), varios = vasos.length > 1, textos = [], acc = $("aviso-acciones"); let titulo;
    if (faltan.length === 1) {
      const { i, v } = faltan[0], n = v.falta;
      titulo = cero ? (varios ? `Elige los toppings del vaso ${i + 1}` : "Elige tus toppings")
        : `${varios ? `Al vaso ${i + 1} le` : "Te"} ${n > 1 ? "faltan" : "falta"} ${n} ${n > 1 ? "toppings" : "topping"}`;
      textos.push(cero ? `Tu ${nombreDe(v)} incluye ${v.incluye} y todavía no eliges ninguno.` : `Tu ${nombreDe(v)} incluye ${v.incluye} y elegiste ${v.incluidos.length}. Ya ${n > 1 ? "están" : "está"} en el precio.`);
    } else {
      titulo = "Te faltan toppings";
      faltan.forEach(({ i, v }) => textos.push(`Vaso ${i + 1}, ${nombreDe(v)}: elegiste ${v.incluidos.length} de ${v.incluye}.`));
      textos.push("Ya están en el precio.");
    }
    $("aviso-t").textContent = titulo;
    $("aviso-x").replaceChildren(...textos.map((x) => el("p", "", x)));
    const c = cero || faltan[0];
    acc.replaceChildren(boton(cero ? "Elegir toppings" : c.v.falta > 1 || faltan.length > 1 ? "Elegir los que faltan" : "Elegir el que falta", true, () => { dlg.close(); ir(c.i, 2); }));
    if (cero) {
      if (varios) acc.append(boton(`Quitar el vaso ${cero.i + 1}`, false, () => { dlg.close(); quitar(cero.i); irPaso(4); }));
    } else {
      const confirmar = () => { faltan.forEach((x) => { x.e.ok = true; }); dlg.close(); };
      if (seguir.tagName) {
        const a = el("a", "botao botao--secundario", textoSeguir);
        a.href = seguir.href; a.target = "_blank"; a.rel = "noopener"; a.id = "enviar-asi"; a.addEventListener("click", confirmar); acc.append(a);
      } else acc.append(boton(textoSeguir, false, () => { confirmar(); seguir(); }));
    }
    dlg.showModal(); return true;
  }
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

  f.addEventListener("change", (e) => {
    const i = e.target, v = vasos[activo];
    if (i.name === "topping") { v.orden = i.checked ? [...v.orden, i.value] : v.orden.filter((t) => t !== i.value); v.ok = false; }
    if (i.name === "base") v.base = i.value;
    if (i.name === "tamano") { v.tam = i.value; v.ok = false; }
    if (i.name === "proteina") { v.prot = i.checked ? i.value : ""; f.querySelectorAll("[name=proteina]").forEach((o) => { if (o !== i) o.checked = false; }); }
    actualizar();
  });
  CAMPOS.forEach((id) => $(id).addEventListener("input", actualizar));
  $("enviar").addEventListener("click", (e) => {
    intento = true; const primero = revisar();
    if (primero) { e.preventDefault(); if (paso !== PASOS) irPaso(PASOS); arriba(); $(primero).focus({ preventScroll: true }); $(primero).scrollIntoView({ block: "nearest", behavior: "instant" }); return; }
    if (avisar(vasos.map((_, i) => i), $("enviar"), "Enviar así")) e.preventDefault();
  });
  const agregar = () => { vasos.push(nuevo(vasos[activo])); ir(vasos.length - 1, 1); };
  $("otro").addEventListener("click", () => { if (!avisar([activo], agregar, "Agregar así")) agregar(); });
  f.addEventListener("submit", (e) => e.preventDefault());
  $("siguiente").addEventListener("click", () => pedirPaso(paso + 1));
  $("atras").addEventListener("click", () => irPaso(paso - 1));
  $("etapas").addEventListener("click", (e) => { const b = e.target.closest("[data-ir]"); if (b) pedirPaso(+b.dataset.ir); });
  f.reset(); recuperar(); mostrar();

  /* Mientras se arma el pedido, el menú deja espacio a los pasos */
  const raiz = document.documentElement;
  const dentro = () => { const r = f.getBoundingClientRect(); raiz.classList.toggle("en-pedido", r.top < 90 && r.bottom > innerHeight * 0.6); };
  addEventListener("scroll", dentro, { passive: true }); addEventListener("resize", dentro); dentro();

  /* Horario de Ecuador: avisa si está cerrado, sin impedir el pedido */
  function horario() {
    const h = S.horario, min = (x) => { const [a, b] = x.split(":"); return a * 60 + +b; };
    const ahora = min(new Date().toLocaleTimeString("en-GB", { timeZone: h.zona, hour: "2-digit", minute: "2-digit" }));
    const cerrado = ahora < min(h.abre) || ahora >= min(h.cierra);
    document.querySelectorAll(".cerrado").forEach((p) => {
      p.hidden = !cerrado;
      p.textContent = cerrado ? `Ahora estamos cerrados. Puedes enviar tu pedido y te respondemos ${ahora < min(h.abre) ? "hoy" : "mañana"} desde las ${h.abre}.` : "";
    });
  }
  horario(); setInterval(horario, 60000); document.addEventListener("visibilitychange", horario);

  /* Videos cortos: solo corren mientras se ven */
  const vids = document.querySelectorAll("video[data-bucle]");
  if (!document.documentElement.classList.contains("estatico") && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: 0.2 });
    vids.forEach((v) => io.observe(v));
  }
})();
