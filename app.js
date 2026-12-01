(function () {
  "use strict";
  var M = window.MANIFIESTO, L = window.Logica, C = window.CONFIG, T = window.TEXTOS;
  var params = new URLSearchParams(window.location.search);
  var AUTO = params.get("auto") === "1";
  var ENVIAR_EN_AUTO = params.get("enviar") === "1";
  var PARAR = params.get("parar");
  var MODO = params.get("modo") || C.modo;
  var OPC = { pasadas: C.pasadas_familiarizacion, ejemplos: C.ejemplos_por_etiqueta };
  var raiz = document.getElementById("app");
  var relleno = document.getElementById("progreso-relleno");
  var filas = [], datos = {}, sesion = null, indice = 0, hugAciertos = 0, famAciertos = 0, famHechos = 0;
  var azarAuto = L.generador(L.semillaDe("auto-" + (params.get("id") || "0")));
  var narracion = null;
  var cache = {};
  var bytesAzar = function (n) {
    var b = new Uint8Array(n);
    if (window.crypto && window.crypto.getRandomValues) { window.crypto.getRandomValues(b); }
    else { for (var i = 0; i < n; i++) { b[i] = Math.floor(Math.random() * 256); } }
    return b;
  };
  var SVG_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  var SVG_ALTAVOZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zm-2.5-8.7v2.1a7 7 0 0 1 0 13.2v2.1a9 9 0 0 0 0-17.4z"/></svg>';

  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (k === "texto") { e.textContent = v; } else if (k === "html") { e.innerHTML = v; }
      else if (k === "clase") { e.className = v; }
      else if (k.slice(0, 2) === "on") { e.addEventListener(k.slice(2), v); } else { e.setAttribute(k, v); }
    });
    (hijos || []).forEach(function (h) { if (h) { e.appendChild(h); } });
    return e;
  }

  function pantalla(hijos, clase) {
    pararNarracion();
    raiz.innerHTML = "";
    raiz.appendChild(el("section", { clase: "tarjeta " + (clase || "") }, hijos));
    window.scrollTo(0, 0);
    actualizarProgreso();
  }

  function actualizarProgreso() {
    if (!sesion) { relleno.style.width = "0%"; return; }
    var conSonido = sesion.ensayos.filter(function (t) { return ["huggins", "ejemplo", "fam", "prueba"].indexOf(t.fase) >= 0; });
    var hechos = sesion.ensayos.slice(0, indice).filter(function (t) { return conSonido.indexOf(t) >= 0; }).length;
    relleno.style.width = Math.round(100 * hechos / conSonido.length) + "%";
  }

  function ahora() { return new Date().toISOString(); }

  function sustituir(s, t) { return s.replace("{alias}", t && t.alias ? t.alias : ""); }

  function nombre(e) { return M.nombres[e]; }

  function esMovil() {
    return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 768);
  }

  function precargar(archivos, alProgreso, alFin) {
    var pendientes = archivos.filter(function (f, i) { return f && archivos.indexOf(f) === i && !cache[f]; });
    var total = pendientes.length, hechos = 0, terminado = false;
    var fin = function () { if (!terminado) { terminado = true; alFin(); } };
    if (!total || AUTO) { fin(); return; }
    pendientes.forEach(function (f) {
      var a = new Audio();
      a.preload = "auto";
      var listo = function () {
        hechos += 1;
        if (alProgreso) { alProgreso(hechos, total); }
        if (hechos >= total) { fin(); }
      };
      a.addEventListener("canplaythrough", listo, { once: true });
      a.addEventListener("error", listo, { once: true });
      a.src = f;
      a.load();
      cache[f] = a;
    });
    setTimeout(fin, 30000);
  }

  function archivosBloque(bloque) {
    return sesion.ensayos.filter(function (t) { return t.bloque === bloque && t.archivo; }).map(function (t) { return t.archivo; });
  }

  function reproducir(archivo, fin, alError) {
    if (AUTO) { setTimeout(fin, 1); return; }
    var a = cache[archivo] || new Audio(archivo);
    cache[archivo] = a;
    var hecho = false;
    a.onended = function () { if (!hecho) { hecho = true; fin(); } };
    a.onerror = function () { if (alError) { alError(); } };
    try { a.currentTime = 0; } catch (e) { a.src = archivo; }
    var p = a.play();
    if (p && p.catch) { p.catch(function () { if (alError) { alError(); } }); }
  }

  function botonPlay(archivo, alTerminar, etiquetaAccesible) {
    var aviso = el("p", { clase: "aviso-audio" });
    var b = el("button", { clase: "play", "aria-label": etiquetaAccesible || "Escuchar", html: SVG_PLAY });
    b.addEventListener("click", function () {
      b.disabled = true;
      b.classList.add("sonando");
      aviso.textContent = "";
      reproducir(archivo, function () {
        b.classList.remove("sonando");
        alTerminar();
      }, function () {
        b.classList.remove("sonando");
        b.disabled = false;
        aviso.textContent = "No se ha podido reproducir el sonido. Pulse de nuevo.";
      });
    });
    return { boton: b, nodo: el("div", { clase: "zona-play" }, [b, aviso]) };
  }

  function textoPlano(bloque) {
    return bloque.parrafos.join(" ");
  }

  function pararNarracion() {
    if (narracion && narracion.audio) { narracion.audio.pause(); }
    if (window.speechSynthesis) { window.speechSynthesis.cancel(); }
    narracion = null;
  }

  function botonNarracion(clave, bloque) {
    var b = el("button", { clase: "narrar", html: SVG_ALTAVOZ + "<span>Escuchar la explicación</span>" });
    b.addEventListener("click", function () {
      if (narracion) { pararNarracion(); b.classList.remove("activo"); return; }
      b.classList.add("activo");
      var fin = function () { b.classList.remove("activo"); narracion = null; };
      var a = new Audio("locucion/" + clave + ".wav");
      narracion = { audio: a };
      a.addEventListener("ended", fin);
      a.addEventListener("error", function () {
        narracion = { audio: null };
        var voces = window.speechSynthesis ? window.speechSynthesis.getVoices().filter(function (v) { return /^es/i.test(v.lang); }) : [];
        if (!voces.length) {
          fin();
          b.disabled = true;
          b.querySelector("span").textContent = "Explicación hablada no disponible en este navegador";
          return;
        }
        var u = new SpeechSynthesisUtterance(textoPlano(bloque));
        u.lang = "es-ES";
        u.voice = voces[0];
        u.rate = 0.95;
        u.onend = fin;
        window.speechSynthesis.speak(u);
      });
      a.play().catch(function () { return null; });
    });
    return b;
  }

  function cabecera(bloque, clave, t) {
    var hijos = [el("h1", { texto: sustituir(bloque.titulo, t) })];
    if (clave && !AUTO) { hijos.push(botonNarracion(clave, bloque)); }
    bloque.parrafos.forEach(function (p) { hijos.push(el("p", { texto: p })); });
    return hijos;
  }

  function registrar(t, extra) {
    var f = { id: datos.id, codigo: datos.codigo, asignacion: datos.asignacion, modo: MODO, lista: sesion.lista,
              orden_bloques: sesion.ordenBloques.join("-"), orden_botones: sesion.ordenBotones.join("-"),
              edad: datos.edad, dificultad_auditiva: datos.dificultad, auriculares: datos.auriculares,
              cuida_bebe: datos.bebe, familiar_autista: datos.familiar, comunicacion_familiar: datos.comunicacion,
              fase: t.fase, bloque: t.bloque, comunicador: t.comunicador, pasada: t.pasada, ensayo: t.ensayo,
              clip_id: t.clip_id, condicion: t.condicion, etiqueta: t.etiqueta, archivo: t.archivo,
              version_estimulos: M.version_estimulos, fecha_hora: ahora() };
    Object.keys(extra || {}).forEach(function (k) { f[k] = extra[k]; });
    filas.push(f);
    try { localStorage.setItem("G2C3_fam_" + datos.codigo, JSON.stringify(filas)); } catch (e) { return; }
  }

  function bienvenida() {
    if (MODO === "linea" && esMovil() && !AUTO) {
      pantalla([el("h1", { texto: "Use un ordenador, por favor" }),
        el("p", { texto: "Este estudio necesita un ordenador y auriculares. Abra este mismo enlace desde un ordenador." })]);
      return;
    }
    var b = el("button", { clase: "principal", texto: "Comenzar", onclick: consentimiento });
    pantalla(cabecera(T.bienvenida, "bienvenida").concat([
      el("p", { clase: "nota", texto: "Duración aproximada: " + C.duracion_estimada_min + " minutos." }),
      el("div", { clase: "acciones" }, [b, el("button", { clase: "enlace", texto: "Créditos", onclick: creditos })])]));
    if (AUTO) { b.click(); }
  }

  function consentimiento() {
    var casilla = el("input", { type: "checkbox", id: "acepto" });
    var b = el("button", { clase: "principal", texto: "Acepto y continúo", disabled: "true", onclick: formulario });
    casilla.addEventListener("change", function () { b.disabled = !casilla.checked; });
    pantalla([el("h1", { texto: "Información y consentimiento" }),
      el("div", { clase: "caja-texto" }, [
        el("p", { texto: "[Hoja de información para participantes y consentimiento informado. Texto pendiente de aprobación por el Comité de Ética de la " + C.institucion + ".]" }),
        el("p", { texto: "Contacto: " + C.contacto })]),
      el("label", { clase: "casilla", "for": "acepto" }, [casilla, el("span", { texto: "He leído la información y acepto participar." })]),
      el("div", { clase: "acciones" }, [b])]);
    if (AUTO) { casilla.checked = true; b.disabled = false; b.click(); }
  }

  function campo(etq, control, ayuda) {
    return el("div", { clase: "campo" }, [el("label", { texto: etq }), ayuda ? el("p", { clase: "ayuda", texto: ayuda }) : null, control]);
  }

  function selector(opciones) {
    return el("select", {}, [el("option", { value: "", texto: "Elija una opción" })].concat(
      opciones.map(function (o) { return el("option", { value: o[0], texto: o[1] }); })));
  }

  function formulario() {
    if (AUTO && PARAR === "formulario") { AUTO = false; }
    var edad = el("input", { type: "number", min: "18", max: "99", inputmode: "numeric" });
    var dif = selector([["no", "No"], ["si", "Sí"]]);
    var aur = selector([["cascos", "Cascos que cubren la oreja"], ["boton", "Auriculares de botón o intraurales"],
                        ["ninguno", "No uso auriculares"], ["no_sabe", "No lo sé"]]);
    var bebe = selector([["no", "No"], ["si", "Sí"], ["nr", "Prefiero no responder"]]);
    var fam = selector([["no", "No"], ["si", "Sí"], ["nr", "Prefiero no responder"]]);
    var com = selector([["frases", "Habla con frases"], ["palabras", "Usa algunas palabras sueltas"],
                        ["sin_palabras", "Se comunica sobre todo sin palabras (sonidos, gestos o sistemas de comunicación aumentativa)"],
                        ["nr", "Prefiero no responder"]]);
    var zonaCom = campo("¿Cómo se comunica principalmente esa persona?", com,
                        "Si hay más de una persona autista en su familia, piense en la que use menos lenguaje oral.");
    zonaCom.style.display = "none";
    fam.addEventListener("change", function () { zonaCom.style.display = fam.value === "si" ? "" : "none"; });
    var aviso = el("p", { clase: "error" });
    var b = el("button", { clase: "principal", texto: "Continuar" });
    b.addEventListener("click", function () {
      var e = parseInt(edad.value, 10);
      if (isNaN(e) || !dif.value || !aur.value ||
          !bebe.value || !fam.value || (fam.value === "si" && !com.value)) {
        aviso.textContent = "Complete todos los campos, por favor.";
        return;
      }
      if (e < 18) {
        pantalla([el("h1", { texto: "Gracias por su interés" }),
          el("p", { texto: "Este estudio solo puede realizarse con personas mayores de edad." })]);
        return;
      }
      datos = { edad: e, dificultad: dif.value, auriculares: aur.value, bebe: bebe.value, familiar: fam.value,
                comunicacion: fam.value === "si" ? com.value : "" };
      datos.codigo = L.nuevoCodigo(bytesAzar);
      b.disabled = true;
      b.textContent = "Preparando…";
      obtenerCondicion(function (cnd, origen) {
        var forzado = AUTO && params.get("id") !== null ? parseInt(params.get("id"), 10) : NaN;
        datos.asignacion = isNaN(forzado) ? origen : "prueba";
        datos.id = isNaN(forzado) ? L.idSesion(cnd, C.combinaciones, bytesAzar) : forzado;
        sesion = L.construirSesion(M, datos.id, OPC);
        precargar([M.calibracion].concat(M.huggins.map(function (h) { return h.archivo; })), null, calibracion);
      });
    });
    var hijos = [el("h1", { texto: "Algunos datos sobre usted" })].concat([
      campo("Edad", edad),
      campo("¿Tiene alguna dificultad auditiva diagnosticada?", dif),
      campo("¿Qué va a usar para escuchar?", aur),
      el("div", { clase: "separador" }, [el("p", { clase: "ayuda", texto: "Las preguntas siguientes nos ayudan a saber si la experiencia previa influye en cómo se perciben estos sonidos. Puede elegir no responder." })]),
      campo("En los últimos tres años, ¿se ha ocupado de forma habitual del cuidado de algún bebé de 0 a 18 meses?", bebe,
            "Por ejemplo, un hijo o hija, un nieto o nieta, un sobrino o sobrina."),
      campo("¿Hay alguna persona autista en su familia cercana?", fam,
            "Por ejemplo, hijo o hija, hermano o hermana, padre o madre, o pareja."),
      zonaCom, aviso, el("div", { clase: "acciones" }, [b])]);
    pantalla(hijos);
    if (AUTO) {
      edad.value = "30"; dif.value = "no"; aur.value = "cascos";
      bebe.value = "no"; fam.value = "si"; fam.dispatchEvent(new Event("change")); com.value = "palabras";
      b.click();
    }
  }

  function obtenerCondicion(cb) {
    var azar = function () {
      var tope = 256 - (256 % C.combinaciones), x = bytesAzar(1)[0];
      while (x >= tope) { x = bytesAzar(1)[0]; }
      cb(x % C.combinaciones, "azar");
    };
    if (!C.datapipe_id || (AUTO && !ENVIAR_EN_AUTO)) { azar(); return; }
    var hecho = false;
    var una = function (f) { return function (x) { if (!hecho) { hecho = true; f(x); } }; };
    var porAzar = una(azar);
    setTimeout(porAzar, 10000);
    fetch("https://pipe.jspsych.org/api/condition/", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "*/*" },
      body: JSON.stringify({ experimentID: C.datapipe_id })
    }).then(function (r) { return r.json(); }).then(una(function (j) {
      var c = parseInt(j.condition, 10);
      if (isNaN(c)) { azar(); } else { cb(c % C.combinaciones, "datapipe"); }
    })).catch(porAzar);
  }

  function calibracion() {
    var sig = el("button", { clase: "principal", texto: "Continuar", disabled: "true", onclick: instruccionesHuggins });
    var p = botonPlay(M.calibracion, function () { sig.disabled = false; p.boton.disabled = false; }, "Escuchar el sonido de referencia");
    pantalla([el("h1", { texto: "Ajuste del volumen" }),
      el("p", { texto: "Póngase los auriculares. Pulse el botón y ajuste el volumen del ordenador para que el ruido se oiga con claridad pero resulte cómodo. Puede escucharlo las veces que quiera. Después no cambie el volumen." }),
      p.nodo, el("div", { clase: "acciones" }, [sig])]);
    if (AUTO) { p.boton.click(); setTimeout(function () { sig.click(); }, 5); }
  }

  function instruccionesHuggins() {
    var b = el("button", { clase: "principal", texto: "Empezar", onclick: siguiente });
    pantalla(cabecera(T.auriculares, "auriculares").concat([el("div", { clase: "acciones" }, [b])]));
    if (AUTO) { b.click(); }
  }

  function siguiente() {
    if (indice >= sesion.ensayos.length) { final(); return; }
    var t = sesion.ensayos[indice];
    indice += 1;
    if (AUTO && PARAR === t.fase) { AUTO = false; }
    ({ huggins: ensayoHuggins, instrucciones_bloque: instruccionesBloque, ejemplo: ensayoEjemplo, fam: ensayoFam,
       aviso_prueba: avisoPrueba, prueba: ensayoPrueba, pausa: pausa })[t.fase](t);
  }

  function etiquetaFase(texto) { return el("p", { clase: "fase", texto: texto }); }

  function ensayoHuggins(t) {
    var t0 = 0;
    var opciones = [1, 2, 3].map(function (k) {
      return el("button", { clase: "opcion numero", texto: String(k), disabled: "true", onclick: function () {
        var ok = k === t.correcto_huggins;
        if (ok) { hugAciertos += 1; }
        registrar(t, { respuesta: k, correcto: ok ? 1 : 0, rt_ms: Math.round(performance.now() - t0) });
        siguiente();
      } });
    });
    var p = botonPlay(t.archivo, function () {
      t0 = performance.now();
      opciones.forEach(function (o) { o.disabled = false; });
    }, "Escuchar los tres ruidos");
    pantalla([etiquetaFase("Comprobación de auriculares · " + t.ensayo + " de " + M.huggins.length),
      el("h2", { texto: "¿En qué ruido había un tono?" }), p.nodo, el("div", { clase: "opciones" }, opciones)]);
    if (AUTO) { p.boton.click(); setTimeout(function () { opciones[t.correcto_huggins - 1].click(); }, 3); }
  }

  function instruccionesBloque(t) {
    famAciertos = 0; famHechos = 0;
    var b = el("button", { clase: "principal", texto: "Cargando sonidos…", disabled: "true", onclick: siguiente });
    pantalla(cabecera(T.bloque, "bloque", t).concat([el("div", { clase: "acciones" }, [b])]));
    precargar(archivosBloque(t.bloque), function (h, n) {
      b.textContent = "Cargando sonidos… " + Math.round(100 * h / n) + " %";
    }, function () {
      b.textContent = "Empezar";
      b.disabled = false;
      if (AUTO) { b.click(); }
    });
  }

  function ensayoEjemplo(t) {
    var sig = el("button", { clase: "principal", texto: "Siguiente", disabled: "true", onclick: function () {
      registrar(t, {});
      siguiente();
    } });
    var p = botonPlay(t.archivo, function () { sig.disabled = false; p.boton.disabled = false; }, "Escuchar el ejemplo");
    pantalla([etiquetaFase(t.alias + " · ejemplos"),
      el("h2", { texto: "Así suena un sonido de " + nombre(t.etiqueta).toLowerCase() }),
      el("div", { clase: "chip", texto: nombre(t.etiqueta) + " · ejemplo " + t.ensayo + " de " + t.total_ejemplos }),
      p.nodo, el("p", { clase: "nota", texto: "Puede escucharlo más de una vez." }), el("div", { clase: "acciones" }, [sig])]);
    if (AUTO) { p.boton.click(); setTimeout(function () { sig.click(); }, 3); }
  }

  function botonesRespuesta(alResponder) {
    return sesion.ordenBotones.map(function (e) {
      return el("button", { clase: "opcion", texto: nombre(e), disabled: "true", "data-etiqueta": e,
                            onclick: function () { alResponder(e); } });
    });
  }

  function respuestaAuto(t, botones) {
    var acierta = azarAuto() < 0.7;
    var resp = acierta ? t.etiqueta : M.etiquetas.filter(function (e) { return e !== t.etiqueta; })[0];
    botones.filter(function (b) { return b.getAttribute("data-etiqueta") === resp; })[0].click();
  }

  function ensayoFam(t) {
    var total = sesion.ensayos.filter(function (x) { return x.fase === "fam" && x.bloque === t.bloque; }).length;
    var t0 = 0;
    var zonaRetro = el("div", { clase: "retro" });
    var botones = botonesRespuesta(function (resp) {
      var rt = Math.round(performance.now() - t0);
      var ok = resp === t.etiqueta;
      botones.forEach(function (b) { b.disabled = true; });
      famHechos += 1;
      if (ok) { famAciertos += 1; }
      marcador.textContent = "Aciertos: " + famAciertos + " de " + famHechos;
      barraAciertos.style.width = Math.round(100 * famAciertos / famHechos) + "%";
      registrar(t, { respuesta: resp, correcto: ok ? 1 : 0, rt_ms: rt, reescucha: ok ? 0 : 1 });
      if (ok) {
        zonaRetro.appendChild(el("p", { clase: "bien", texto: "Correcto" }));
        setTimeout(siguiente, AUTO ? 1 : 650);
      } else {
        zonaRetro.appendChild(el("p", { clase: "mal", texto: "Era " + nombre(t.etiqueta).toLowerCase() + ". Escúchelo otra vez." }));
        p.boton.classList.add("sonando");
        reproducir(t.archivo, function () {
          p.boton.classList.remove("sonando");
          setTimeout(siguiente, AUTO ? 1 : 350);
        }, function () { setTimeout(siguiente, 350); });
      }
    });
    var p = botonPlay(t.archivo, function () { t0 = performance.now(); botones.forEach(function (b) { b.disabled = false; }); });
    var marcador = el("span", { texto: "Aciertos: " + famAciertos + " de " + famHechos });
    var barraAciertos = el("span", { clase: "relleno-aciertos" });
    barraAciertos.style.width = famHechos ? Math.round(100 * famAciertos / famHechos) + "%" : "0%";
    pantalla([etiquetaFase(t.alias + " · aprendizaje " + t.ensayo + " de " + total),
      el("div", { clase: "marcador" }, [marcador, el("span", { clase: "barra-aciertos" }, [barraAciertos])]),
      p.nodo, el("div", { clase: "opciones" }, botones), zonaRetro]);
    if (AUTO) { p.boton.click(); setTimeout(function () { respuestaAuto(t, botones); }, 3); }
  }

  function avisoPrueba(t) {
    var b = el("button", { clase: "principal", texto: "Empezar la prueba", onclick: siguiente });
    pantalla(cabecera(T.prueba, "prueba", t).concat([el("div", { clase: "acciones" }, [b])]));
    if (AUTO) { b.click(); }
  }

  function ensayoPrueba(t) {
    var total = sesion.ensayos.filter(function (x) { return x.fase === "prueba" && x.bloque === t.bloque; }).length;
    var t0 = 0;
    var zonaConf = el("div", { clase: "confianza" });
    var botones = botonesRespuesta(function (resp) {
      var rt = Math.round(performance.now() - t0);
      botones.forEach(function (b) { b.disabled = true; b.classList.toggle("elegida", b.getAttribute("data-etiqueta") === resp); });
      var niveles = ["Al azar", "Poco seguro", "Bastante seguro", "Muy seguro"].map(function (txt, i) {
        return el("button", { clase: "nivel", html: "<b>" + (i + 1) + "</b><span>" + txt + "</span>", onclick: function () {
          registrar(t, { respuesta: resp, correcto: resp === t.etiqueta ? 1 : 0, confianza: i + 1, rt_ms: rt });
          siguiente();
        } });
      });
      zonaConf.appendChild(el("p", { clase: "pregunta", texto: "¿Qué seguridad tiene en su respuesta?" }));
      zonaConf.appendChild(el("div", { clase: "niveles" }, niveles));
      if (AUTO) { setTimeout(function () { niveles[Math.floor(azarAuto() * 4)].click(); }, 1); }
    });
    var p = botonPlay(t.archivo, function () { t0 = performance.now(); botones.forEach(function (b) { b.disabled = false; }); });
    pantalla([etiquetaFase(t.alias + " · prueba " + t.ensayo + " de " + total), p.nodo,
      el("div", { clase: "opciones" }, botones), zonaConf]);
    if (AUTO) { p.boton.click(); setTimeout(function () { respuestaAuto(t, botones); }, 3); }
  }

  function pausa() {
    var b = el("button", { clase: "principal", texto: "Continuar", onclick: siguiente });
    pantalla([el("h1", { texto: "Descanso" }),
      el("p", { texto: "Ha terminado la primera parte. Descanse un momento y pulse continuar cuando quiera conocer a la segunda persona." }),
      el("div", { clase: "acciones" }, [b])]);
    if (AUTO) { b.click(); }
  }

  function descargar(csv, nombreFichero) {
    var a = el("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: nombreFichero });
    document.body.appendChild(a); a.click(); a.remove();
  }

  function enviar(csv, nombreFichero, estado, bDesc) {
    estado.textContent = "Enviando sus respuestas…";
    fetch("https://pipe.jspsych.org/api/data/", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "*/*" },
      body: JSON.stringify({ experimentID: C.datapipe_id, filename: nombreFichero, data: csv })
    }).then(function (r) {
      if (!r.ok) {
        return r.text().then(function (t) { throw new Error(r.status + (t ? " " + t.slice(0, 200) : "")); });
      }
      estado.textContent = "Sus respuestas se han enviado correctamente. Ya puede cerrar esta ventana.";
      estado.setAttribute("data-envio", "ok");
    }).catch(function (err) {
      estado.textContent = "No se han podido enviar las respuestas (" + err.message + "). Guarde la copia y envíela a " + C.contacto + ", por favor.";
      estado.setAttribute("data-envio", "error");
      estado.parentNode.insertBefore(bDesc, estado.nextSibling);
    });
  }

  function final() {
    var aprobado = hugAciertos >= M.huggins_aprobado ? 1 : 0;
    filas.forEach(function (f) { f.huggins_aciertos = hugAciertos; f.huggins_aprobado = aprobado; });
    var csv = L.aCSV(filas);
    var prefijo = AUTO ? "PRUEBA_" : "";
    var nombreFichero = prefijo + "G2C3_fam_" + datos.codigo + ".csv";
    try { localStorage.setItem("G2C3_fam_" + datos.codigo + "_csv", csv); } catch (e) {}
    var estado = el("p", { clase: "nota", id: "estado-envio" });
    var bDesc = el("button", { clase: "secundario", texto: "Guardar una copia de los datos", onclick: function () { descargar(csv, nombreFichero); } });
    var codigo = el("p", { clase: "nota", texto: "Su código de participación es " + datos.codigo + ". Consérvelo si en algún momento quiere retirar sus datos del estudio." });
    pantalla(cabecera(T.final, "final").concat([codigo, estado,
      el("div", { clase: "acciones" }, [MODO === "linea" ? null : bDesc, el("button", { clase: "enlace", texto: "Créditos", onclick: creditos })]),
      el("pre", { id: "csv", clase: AUTO ? "" : "oculto", texto: csv })]));
    relleno.style.width = "100%";
    if (C.datapipe_id && (!AUTO || ENVIAR_EN_AUTO)) {
      if (MODO !== "linea") { descargar(csv, nombreFichero); }
      enviar(csv, nombreFichero, estado, bDesc);
    } else if (!AUTO) {
      descargar(csv, nombreFichero);
      estado.textContent = "Los datos se han guardado en este equipo (" + nombreFichero + ").";
    }
    document.title = "FIN";
  }

  function creditos() {
    var actual = raiz.firstChild;
    var volver = el("button", { clase: "secundario", texto: "Volver", onclick: function () { pararNarracion(); raiz.innerHTML = ""; raiz.appendChild(actual); } });
    pantalla([el("h1", { texto: "Créditos" }),
      el("p", { texto: "Los sonidos proceden de la base de datos ReCANVo (Johnson, Narain, Quatieri, Maes y Picard, 2023), publicada en Zenodo con licencia Creative Commons Reconocimiento 4.0 (CC BY 4.0). Algunos se han procesado con los supresores de ruido DeepFilterNet3, Demucs y MetricGAN+, y con el códec Opus." }),
      el("p", { texto: "Estudio desarrollado en el Instituto de Diseño y Fabricación de la " + C.institucion + "." }),
      el("div", { clase: "acciones" }, [volver])]);
  }

  (function () {
    var zona = document.getElementById("logos");
    (C.logos || []).forEach(function (l) {
      var img = el("img", { src: l.archivo, alt: l.nombre || "" });
      img.addEventListener("error", function () { img.remove(); });
      zona.appendChild(img);
    });
  })();
  if (window.speechSynthesis) { window.speechSynthesis.getVoices(); }
  bienvenida();
})();
