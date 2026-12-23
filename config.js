/* Aquí se cambia lo que varía: toppings, WhatsApp y correo. */
window.SITE = {
  nome: "Río Açaí",

  /* TOPPINGS. Para quitar uno por temporada, borra su nombre. Para agregar, escríbelo entre comillas. */
  toppings: {
    "Fruta fresca": ["Fresa", "Banana", "Kiwi", "Piña", "Sandía", "Durazno", "Arándano fresco"],
    "Toppings secos / crocantes": ["Granola", "Almendra", "Nuez", "Maní", "Coco rallado", "Chía", "Quinoa pop", "Semilla de calabaza", "Arándano deshidratado", "Barquillo", "Leche en polvo"],
    "Aderezos / dulces": ["Mantequilla de maní", "Nutella", "Chocolate", "Manjar", "Miel", "Leche condensada", "Chía pudding vainilla", "Chía pudding cacao Pacari", "Galleta blanca", "Gomitas"],
  },
  /* Llevan estrella de favorito */
  favoritos: ["Mantequilla de maní", "Leche en polvo"],
  /* Lo que se recomienda en cada tamaño: [fruta fresca, secos, aderezos] */
  sugerencias: { infantil: [1, 1, 1], pequeno: [2, 1, 1], bowl: [2, 2, 1], grande: [2, 2, 2] },
  /* Zonas de envío para el aviso del mapa: centro y radio aproximado en kilómetros */
  zonasEnvio: [
    { nombre: "Riobamba", centro: [-1.6717, -78.6575], km: 7.5 },
    { nombre: "Guano", centro: [-1.6078, -78.6400], km: 3.5 },
    { nombre: "Chambo", centro: [-1.7321, -78.5951], km: 3 },
  ],
  /* Horario de atención, todos los días. Fuera de él la página avisa que está cerrado */
  horario: { abre: "10:30", cierra: "19:30", zona: "America/Guayaquil" },
  /* Tamaños que no llevan proteína */
  sinProteina: ["infantil"],
  precioEmpaque: 0.25,
  precioToppingAdicional: 0.5,

  whatsapp: {
    numero: "593969148327",
    mensagem: "¡Hola, Río Açaí! Vengo de su página web y tengo una consulta:",
  },

  contato: {
    email: "pedidos@rioacai.ec",
    web3formsChave: "", // opcional: clave de web3forms.com. Vacío = usa FormSubmit.
    assunto: "Consulta desde la página web",
    sucesso: "Gracias. Recibimos tu mensaje.",
    falha: "No se pudo enviar. Escríbenos por WhatsApp.",
  },

  frames: {
    total: 262,
    desktop: "assets/frames/desktop/f_{n}.webp",
    mobile: "assets/frames/mobile/f_{n}.webp",
  },
};
