/* Ubicación de envío, opcional: GPS o pin a mano. Solo se agrega al mensaje de WhatsApp; no se guarda. */
(() => {
  const S = window.SITE, f = document.getElementById("armador"), caja = document.getElementById("envio");
  if (!f || !S || !caja) return;
  const $ = (id) => document.getElementById(id);
  const lienzo = $("envio-mapa"), estado = $("envio-estado"), zona = $("envio-zona"), quitar = $("envio-quitar"), gps = $("envio-gps"), mano = $("envio-mano");
  let mapa = null, pin = null, carga = null;

  const decir = (t) => { estado.textContent = t; };
  const km = (a, b) => {
    const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos(((a[0] + b[0]) / 2) * r), y = (b[0] - a[0]) * r;
    return Math.hypot(x, y) * 6371;
  };
  const enZona = (p) => S.zonasEnvio.some((z) => km(z.centro, p) <= z.km);
  const avisar = () => f.dispatchEvent(new Event("change"));

  function guardar(ll) {
    const p = [+ll.lat.toFixed(5), +ll.lng.toFixed(5)], dentro = enZona(p);
    window.ENVIO = { enlace: `https://www.google.com/maps?q=${p[0]},${p[1]}`, dentro };
    zona.hidden = dentro; quitar.hidden = false; avisar();
  }
  function borrar() {
    if (pin) { pin.remove(); pin = null; }
    window.ENVIO = null; zona.hidden = true; quitar.hidden = true; avisar();
  }
  function poner(ll) {
    if (!pin) {
      pin = L.marker(ll, { draggable: true, autoPan: true, keyboard: true, title: "Punto de entrega", alt: "Punto de entrega",
        icon: L.divIcon({ className: "envio-pin", iconSize: [44, 52], iconAnchor: [22, 50], html: '<svg viewBox="0 0 44 52" aria-hidden="true"><path d="M22 50S40 32 40 20a18 18 0 1 0-36 0c0 12 18 30 18 30Z"/><circle cx="22" cy="20" r="7"/></svg>' }) }).addTo(mapa);
      pin.on("dragend", () => { guardar(pin.getLatLng()); decir("Listo. Tu ubicación irá en el pedido."); });
    } else pin.setLatLng(ll);
    guardar(pin.getLatLng());
  }

  // El mapa solo se descarga si la persona lo pide
  const cargar = () => carga || (carga = new Promise((ok, mal) => {
    const c = document.createElement("link"), s = document.createElement("script");
    c.rel = "stylesheet"; c.href = "assets/mapa/leaflet.css"; s.src = "assets/mapa/leaflet.js";
    s.onload = ok; s.onerror = () => { carga = null; c.remove(); s.remove(); mal(); };
    document.head.append(c, s);
  }));
  async function abrir() {
    await cargar();
    lienzo.hidden = false;
    if (mapa) { mapa.invalidateSize(); return; }
    mapa = L.map(lienzo, { scrollWheelZoom: false }).setView(S.zonasEnvio[0].centro, 14);
    mapa.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(mapa);
    mapa.on("click", (e) => { poner(e.latlng); decir("Listo. Puedes mover el pin si hace falta."); });
  }
  const verMapa = () => lienzo.scrollIntoView({ block: "center", behavior: "instant" }); // que la barra de abajo no lo tape
  const sinMapa = () => decir("No se pudo abrir el mapa. Escribe tu dirección abajo.");

  mano.addEventListener("click", async () => {
    try { await abrir(); verMapa(); if (!pin) decir("Toca el mapa en el lugar de entrega."); } catch { sinMapa(); }
  });
  gps.addEventListener("click", async () => {
    gps.disabled = true; decir("Buscando tu ubicación");
    try { await abrir(); verMapa(); } catch { gps.disabled = false; return sinMapa(); }
    const falla = (e) => {
      gps.disabled = false;
      decir(e && e.code === 1 ? "No hay permiso para ver tu ubicación. Toca el mapa en el lugar de entrega." : "No pudimos ubicarte. Toca el mapa en el lugar de entrega.");
    };
    if (!navigator.geolocation) return falla();
    navigator.geolocation.getCurrentPosition((g) => {
      gps.disabled = false;
      const ll = L.latLng(g.coords.latitude, g.coords.longitude), m = g.coords.accuracy;
      mapa.setView(ll, m > 1000 ? 14 : m > 150 ? 16 : 17); poner(ll);
      decir(m > 150 ? "Es una ubicación aproximada. Mueve el pin hasta tu puerta." : "Revisa el pin y muévelo si no está en tu puerta.");
    }, falla, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  });
  quitar.addEventListener("click", () => { borrar(); decir("Ubicación quitada."); });
})();
