(function (raiz) {
  "use strict";

  function generador(semilla) {
    var a = semilla >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function semillaDe(texto) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < texto.length; i++) {
      h ^= texto.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  }

  function barajar(v, azar) {
    var w = v.slice();
    for (var i = w.length - 1; i > 0; i--) {
      var j = Math.floor(azar() * (i + 1));
      var t = w[i]; w[i] = w[j]; w[j] = t;
    }
    return w;
  }

  function asignacion(M, id) {
    var nCom = M.comunicadores.length;
    var lista = id % M.n_listas;
    var giro = Math.floor(id / M.n_listas) % nCom;
    var orden = [];
    for (var b = 0; b < nCom; b++) { orden.push(M.comunicadores[(b + giro) % nCom]); }
    var botones = (Math.floor(id / (M.n_listas * nCom)) % 2 === 0) ? M.etiquetas.slice() : M.etiquetas.slice().reverse();
    return { lista: lista, ordenBloques: orden, ordenBotones: botones };
  }

  function idDesdeCondicion(condicion, nCombinaciones, azar) {
    return condicion + nCombinaciones * (1 + Math.floor(azar() * 49999));
  }

  var ALFABETO = "23456789abcdefghjkmnpqrstuvwxyz";

  function nuevoCodigo(bytes) {
    var b = bytes(12), s = "";
    for (var i = 0; i < 12; i++) { s += ALFABETO.charAt(b[i] % 31); }
    return s;
  }

  function idSesion(condicion, nCombinaciones, bytes) {
    var b = bytes(4);
    var k = ((b[0] << 16) | (b[1] << 8) | b[2]) * 64 + (b[3] & 63);
    return condicion + nCombinaciones * (1 + (k % 50000000));
  }

  function construirSesion(M, id, opciones) {
    opciones = opciones || {};
    var pasadas = opciones.pasadas || M.pasadas_familiarizacion;
    var nEj = opciones.ejemplos === undefined ? 4 : opciones.ejemplos;
    var as = asignacion(M, id);
    var azar = generador(semillaDe("G2C3-fam-" + id));
    var ensayos = [];
    M.huggins.forEach(function (h, i) {
      ensayos.push({ fase: "huggins", ensayo: i + 1, archivo: h.archivo, correcto_huggins: h.correcto });
    });
    var porClip = {};
    as.ordenBloques.forEach(function (pid) {
      M.prueba[pid].forEach(function (cl) { porClip[pid + "|" + cl.clip_id] = cl; });
    });
    as.ordenBloques.forEach(function (pid, b) {
      var alias = "Persona " + String.fromCharCode(65 + b);
      ensayos.push({ fase: "instrucciones_bloque", bloque: b + 1, comunicador: pid, alias: alias });
      as.ordenBotones.forEach(function (e) {
        var deE = barajar(M.familiarizacion[pid].filter(function (cl) { return cl.etiqueta === e; }), azar).slice(0, nEj);
        deE.forEach(function (cl, k) {
          ensayos.push({ fase: "ejemplo", bloque: b + 1, comunicador: pid, alias: alias, ensayo: k + 1,
                         total_ejemplos: deE.length, clip_id: cl.clip_id, condicion: "orig", etiqueta: e,
                         archivo: cl.archivo });
        });
      });
      var n = 0;
      for (var p = 1; p <= pasadas; p++) {
        barajar(M.familiarizacion[pid], azar).forEach(function (cl) {
          n += 1;
          ensayos.push({ fase: "fam", bloque: b + 1, comunicador: pid, alias: alias, pasada: p, ensayo: n,
                         clip_id: cl.clip_id, condicion: "orig", etiqueta: cl.etiqueta, archivo: cl.archivo });
        });
      }
      ensayos.push({ fase: "aviso_prueba", bloque: b + 1, comunicador: pid, alias: alias });
      barajar(M.listas[as.lista][pid], azar).forEach(function (a, k) {
        var cl = porClip[pid + "|" + a.clip_id];
        ensayos.push({ fase: "prueba", bloque: b + 1, comunicador: pid, alias: alias, ensayo: k + 1,
                       clip_id: a.clip_id, condicion: a.condicion, etiqueta: cl.etiqueta,
                       archivo: cl.archivos[a.condicion] });
      });
      if (b < as.ordenBloques.length - 1) { ensayos.push({ fase: "pausa", bloque: b + 1 }); }
    });
    return { lista: as.lista, ordenBloques: as.ordenBloques, ordenBotones: as.ordenBotones, ensayos: ensayos };
  }

  var COLUMNAS = ["id", "codigo", "asignacion", "modo", "lista", "orden_bloques", "orden_botones", "edad", "dificultad_auditiva",
                  "auriculares", "cuida_bebe", "familiar_autista", "comunicacion_familiar", "experiencia_profesional", "sesion_previa_navegador", "dispositivo",
                  "fase", "bloque", "comunicador", "pasada", "ensayo", "clip_id", "condicion", "etiqueta",
                  "respuesta", "correcto", "confianza", "rt_ms", "reescucha", "sin_voz", "error_audio", "archivo", "huggins_aciertos",
                  "huggins_aprobado", "version_estimulos", "version_consentimiento", "consentimiento_fecha_hora", "fecha_hora"];

  function campoCSV(x) {
    if (x === undefined || x === null) { return ""; }
    var s = String(x);
    if (/[",\n;]/.test(s)) { s = '"' + s.replace(/"/g, '""') + '"'; }
    return s;
  }

  function aCSV(filas) {
    var out = [COLUMNAS.join(",")];
    filas.forEach(function (f) { out.push(COLUMNAS.map(function (c) { return campoCSV(f[c]); }).join(",")); });
    return out.join("\n") + "\n";
  }

  var api = { generador: generador, semillaDe: semillaDe, barajar: barajar, asignacion: asignacion,
              idDesdeCondicion: idDesdeCondicion, nuevoCodigo: nuevoCodigo, idSesion: idSesion, construirSesion: construirSesion, aCSV: aCSV, COLUMNAS: COLUMNAS };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; } else { raiz.Logica = api; }
})(this);
