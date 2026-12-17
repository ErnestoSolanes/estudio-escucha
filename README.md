# Estudio de escucha

Aplicación web de un experimento de percepción auditiva del Instituto de Diseño y Fabricación (IDF) de la Universitat Politècnica de València, en colaboración con AIJU, Instituto Tecnológico de Producto Infantil y Ocio. Los participantes aprenden a reconocer sonidos reales de personas que se comunican sin palabras y después los identifican, unas veces en su versión original y otras después de pasar por un procesado de audio.

La aplicación está publicada en https://ernestosolanes.github.io/estudio-escucha/.

## La línea de investigación

Muchas personas autistas hablan muy poco o nada y se comunican, entre otras formas, con vocalizaciones no verbales. Las personas de su entorno aprenden con el tiempo qué expresa cada sonido, por ejemplo alegría, frustración o una petición. Estos sonidos son propios de cada persona y su significado se aprende en la convivencia.

Cada vez más, esa comunicación pasa por tecnología de audio. Las videollamadas, muchos audífonos y los asistentes de voz incorporan supresores de ruido basados en redes neuronales. Estos supresores se entrenan sobre todo con habla y tratan como ruido lo que no se parece al habla. Una vocalización no verbal puede quedar atenuada o alterada en ese proceso, sin que nadie lo note.

Nuestra línea de investigación estudia si esto ocurre y en qué medida. Una parte del trabajo usa oyentes computacionales, modelos que aprenden a reconocer las vocalizaciones de cada persona y permiten comparar muchos procesados de forma controlada. Este estudio es la parte con personas. Su objetivo es comprobar si unos oyentes que acaban de aprender los sonidos de una persona los reconocen igual de bien cuando han pasado por un supresor de ruido.

## Qué hace el participante

La sesión dura unos quince minutos y se puede hacer en un ordenador, una tableta o un móvil. El único requisito es usar auriculares, y una prueba al principio comprueba que se llevan puestos. La aplicación anota el tipo de dispositivo (ordenador, tableta o móvil) para poder comprobar en el análisis que no influye en los resultados.

1. Lee la información del estudio y da su consentimiento.
2. Responde a unas preguntas breves sobre su edad, su audición, los auriculares que usa y su experiencia con bebés y con personas autistas, también en el ámbito profesional. Las preguntas sobre experiencia admiten la respuesta "prefiero no responder".
3. Ajusta el volumen con un sonido de referencia.
4. Hace una comprobación de auriculares basada en el tono de Huggins, un tono que solo se percibe cuando cada oído recibe una señal distinta.
5. Conoce a la primera persona. Escucha ejemplos de sus sonidos de alegría y de frustración, practica con respuesta inmediata y después identifica sonidos nuevos sin saber si acierta, indicando en cada uno su grado de seguridad y si no ha oído ninguna voz.
6. Hace un descanso y repite el paso anterior con la segunda persona.

## Diseño del experimento

Cada sonido de la fase de prueba se presenta en una de cinco versiones. Una es el sonido original, tres son el resultado de pasarlo por tres supresores de ruido distintos y la quinta es el sonido comprimido con el códec Opus, que sirve de referencia de un procesado habitual en las comunicaciones. Las versiones se reparten en cinco listas siguiendo un cuadrado latino, de modo que cada participante oye cada sonido una sola vez y todos los sonidos aparecen en todas sus versiones a lo largo de las listas.

El orden de las dos personas y la posición de los botones de respuesta también se alternan. Las cinco listas, los dos órdenes y las dos posiciones dan veinte combinaciones, que se asignan de forma rotatoria a medida que llegan los participantes. Todos los sonidos se presentan al mismo nivel sonoro, sin limitar los picos, para que el volumen no favorezca a ninguna versión. Los sonidos de alegría y de frustración de cada persona se eligen con duraciones parecidas, para que la duración no delate de qué tipo es cada uno.

El protocolo y el plan de análisis se fijan antes de empezar la recogida de datos.

## Participar

La participación se abrirá cuando el estudio cuente con la aprobación del Comité de Ética de la Universitat Politècnica de València. Pueden participar personas mayores de edad, con o sin relación con el autismo. Para cualquier consulta, escriba a esolanes@idf.upv.es.

## Datos y privacidad

La aplicación no pide el nombre, el correo ni ningún otro dato identificativo. Al empezar, el navegador genera un código aleatorio de doce caracteres que identifica la sesión. Ese código aparece en la pantalla final, y el participante puede usarlo para pedir la retirada de sus datos.

Para saber si alguien repite el estudio sin tener que preguntárselo, la aplicación deja en el navegador una marca que indica solo si allí ya se empezó o se completó una sesión. La marca no contiene ningún dato personal ni sale del navegador; únicamente se anota en las respuestas si estaba presente. Cuando el envío termina bien, la aplicación borra la copia de seguridad de las respuestas que guardaba en el navegador.

Las respuestas se guardan en un fichero CSV por sesión. Al terminar, el fichero se envía a través de DataPipe a una carpeta privada del equipo de investigación en Google Drive. Las condiciones de conservación y uso de los datos serán las que apruebe el Comité de Ética.

## La aplicación

Es una página estática escrita en HTML, CSS y JavaScript, sin dependencias externas ni proceso de compilación.

| Fichero | Contenido |
|---|---|
| `index.html` | Estructura y estilos de la página |
| `app.js` | Desarrollo de la sesión, reproducción de los sonidos y envío de los datos |
| `logica.js` | Asignación de listas, construcción de la sesión y formato CSV |
| `textos.js` | Textos de las instrucciones |
| `config.js` | Parámetros de la sesión, contacto y logos |
| `estimulos.js` | Relación de sonidos, listas y versiones |
| `estimulos/` | Sonidos del experimento |
| `locucion/` | Locuciones de las instrucciones |

Para probarla en un ordenador propio basta con servir la carpeta y abrirla en el navegador.

```bash
git clone https://github.com/ErnestoSolanes/estudio-escucha.git
cd estudio-escucha
python3 -m http.server 8000
```

Después se abre http://localhost:8000. Con http://localhost:8000/?auto=1 la sesión se completa sola con respuestas simuladas y no envía ningún dato, lo que permite revisar el recorrido completo en unos segundos.

## Sonidos y créditos

Las vocalizaciones proceden de la base de datos ReCANVo (Johnson, Narain, Quatieri, Maes y Picard, 2023), publicada en Zenodo con licencia Creative Commons Reconocimiento 3.0 Estados Unidos (CC BY 3.0 US). Para este estudio se han procesado con los supresores de ruido DeepFilterNet3, Demucs y MetricGAN+ y con el códec Opus, y se han ajustado a un nivel sonoro común. Los tonos de la comprobación de auriculares y el sonido de referencia del volumen se han generado para el estudio. Las locuciones se han sintetizado con el modelo XTTS-v2 de Coqui.

## Contacto

J. Ernesto Solanes, Instituto de Diseño y Fabricación, Universitat Politècnica de València. Correo esolanes@idf.upv.es.

## English summary

This repository hosts the web application of a listening experiment run at the Universitat Politècnica de València. Participants learn to recognise real nonverbal vocalisations of minimally speaking autistic communicators and then identify new ones, presented either unprocessed or after neural noise suppression or Opus coding. The study asks whether noise suppression, which is trained mostly on speech, makes these vocalisations harder to recognise for listeners who have just learned them. The application is a dependency-free static page. Sounds come from the ReCANVo dataset (CC BY 3.0 US). Participation will open after approval by the university's ethics committee.
