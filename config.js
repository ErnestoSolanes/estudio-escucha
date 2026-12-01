var CONFIG = {
  modo: "linea",
  datapipe_id: "TU_EXPERIMENT_ID",
  pasadas_familiarizacion: 3,
  ejemplos_por_etiqueta: 4,
  combinaciones: 20,
  duracion_estimada_min: 20,
  institucion: "Universitat Politècnica de València",
  contacto: "esolanes@idf.upv.es",
  logos: [
    { archivo: "logos/upv.png", nombre: "Universitat Politècnica de València" },
    { archivo: "logos/micin.svg", nombre: "Gobierno de España, Ministerio de Ciencia, Innovación y Universidades" }
  ]
};
if (typeof module !== "undefined") { module.exports = CONFIG; }
