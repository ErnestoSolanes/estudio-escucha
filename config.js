var CONFIG = {
  modo: "linea",
  datapipe_id: "lfGgUOLV850c",
  pasadas_familiarizacion: 1,
  ejemplos_por_etiqueta: 4,
  combinaciones: 20,
  duracion_estimada_min: 15,
  institucion: "Universitat Politècnica de València",
  contacto: "esolanes@idf.upv.es",
  logos: [
    { archivo: "logos/upv.png", nombre: "Universitat Politècnica de València" },
    { archivo: "logos/idf.png", nombre: "Instituto de Diseño y Fabricación" },
    { archivo: "logos/aiju.svg", nombre: "AIJU Instituto Tecnológico de Producto Infantil y Ocio" },
    { archivo: "logos/micin.svg", nombre: "Gobierno de España, Ministerio de Ciencia, Innovación y Universidades" }
  ]
};
if (typeof module !== "undefined") { module.exports = CONFIG; }
