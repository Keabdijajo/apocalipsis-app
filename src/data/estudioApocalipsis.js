import { apocalipsisConfig, capitulosApocalipsis } from "./apocalipsisMeta";

export async function cargarCapituloApocalipsis(capitulo) {
  const numCap = Number(capitulo);
  const capFormateado = String(numCap).padStart(2, "0");
  const ruta = `${import.meta.env.BASE_URL}${apocalipsisConfig.carpetaBiblia}/${apocalipsisConfig.prefijoArchivo}_${capFormateado}_read.txt`;

  const respuesta = await fetch(ruta);
  if (!respuesta.ok) {
    throw new Error(`No se encontró el archivo del capítulo ${numCap} en public/biblia.`);
  }

  const contenido = await respuesta.text();
  const contentType = respuesta.headers.get("content-type") || "";
  if (contentType.includes("text/html") || /^\s*<!doctype html/i.test(contenido)) {
    throw new Error(`El archivo del capítulo ${numCap} no se encontró en public/biblia.`);
  }

  const lineas = contenido
    .replace(/\uFEFF/g, "")
    .split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0);

  const versiculos = [];
  let contador = 1;

  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];

    if (/^apocalipsis\.?$/i.test(linea)) continue;
    if (i <= 2 && /^\d{1,3}\.?$/.test(linea)) continue;

    const conNumero = linea.match(/^(\d{1,3})\.\s*(.+)$/);
    if (conNumero) {
      versiculos.push({
        numero: Number(conNumero[1]),
        texto: conNumero[2].trim()
      });
      contador = Number(conNumero[1]) + 1;
      continue;
    }

    versiculos.push({
      numero: contador,
      texto: linea
    });
    contador += 1;
  }

  return versiculos;
}

const ESTUDIOS_BASE = {
  1: {
    resumen:
      "El capítulo inaugura el libro estableciendo su origen divino, su propósito profético y la identidad gloriosa de Jesucristo. Juan, desterrado en Patmos por causa del testimonio, recibe la orden de escribir a las siete iglesias de Asia y contempla al Hijo del Hombre caminando en medio de los candeleros de oro.",
    lecturaPostRapto:
      "Cristo no es un observador distante de la historia, sino el Señor vivo que sostiene a su iglesia dentro del conflicto. La bendición recae sobre quienes leen, escuchan y guardan la palabra profética, no sobre espectadores curiosos. La teofanía reúne atributos del Anciano de Días y del Mesías resucitado, disipando el temor con las llaves de la muerte y del Hades.",
    bosquejo: [
      { tramo: "vv. 1–3", tema: "Prólogo, título y bienaventuranza de la lectura profética." },
      { tramo: "vv. 4–8", tema: "Salutación trinitaria, doxología al Redentor y declaración del Alfa y la Omega." },
      { tramo: "vv. 9–16", tema: "Visión en Patmos: los siete candeleros y el Hijo del Hombre." },
      { tramo: "vv. 17–20", tema: "Palabra de aliento, llaves soberanas y clave del misterio." }
    ],
    simbolos: ["Alfa y Omega (Dt 32:39; Is 44:6)", "Siete candeleros de oro", "Espada de dos filos", "Llaves de la muerte y el Hades"],
    aplicacion:
      "Frente a la incertidumbre cultural o la persecución, el eje de la serie es anclar la mirada en la soberanía presente de Cristo antes de analizar cualquier cronograma.",
    guionVideo:
      "Plano inicial de Patmos al atardecer, voz en off sobre la visión del Hijo del Hombre y transición a las siete estrellas.",
    promptIA:
      "Cinematic wide shot of rocky Patmos island coast at golden hour, dramatic volumetric clouds, ancient Greek scroll glow, film grain, 16:9"
  },
  2: {
    resumen:
      "Comienza el ciclo de las siete cartas dictadas por Cristo a los ángeles de las iglesias en Asia Menor. En este capítulo se abordan Éfeso, Esmirna, Pérgamo y Tiatira, combinando diagnóstico pastoral, exhortación doctrinal y promesas escatológicas para el que vence.",
    lecturaPostRapto:
      "Cada carta sigue una arquitectura literaria deliberada que expone la tensión entre fidelidad interna y presión externa. Esmirna no recibe reproche alguno pese a su pobreza y martirio; Éfeso conserva la ortodoxia pero pierde el amor inicial; Pérgamo y Tiatira toleran acomodos idolátricos que corroen la vida comunitaria.",
    bosquejo: [
      { tramo: "vv. 1–7", tema: "Éfeso: ortodoxia firme, llamado a recuperar el primer amor." },
      { tramo: "vv. 8–11", tema: "Esmirna: tribulación, pobreza material y corona de vida." },
      { tramo: "vv. 12–17", tema: "Pérgamo: testimonio en el trono de Satanás y advertencia contra Balaam." },
      { tramo: "vv. 18–29", tema: "Tiatira: obras crecientes empañadas por la tolerancia a Jezabel." }
    ],
    simbolos: ["Árbol de la vida", "Corona de vida", "Maná escondido y piedrecita blanca", "Vara de hierro"],
    aplicacion:
      "La integridad espiritual no se mide solo por resistir al Imperio, sino por purificar la mesa y la doctrina dentro de la propia comunidad.",
    guionVideo:
      "Mapa animado del Asia Menor iluminando cuatro rutas postales mientras se contrastan las promesas a cada iglesia.",
    promptIA:
      "Stylized historical map of Roman Asia Minor at night, glowing golden route lines connecting Ephesus, Smyrna, Pergamum, Thyatira, moody lighting"
  },
  3: {
    resumen:
      "Concluyen las cartas a las siete iglesias con los mensajes a Sardis, Filadelfia y Laodicea. El contraste entre una iglesia con fama de vida pero moribunda, una pequeña comunidad fiel con puerta abierta y una iglesia autosuficiente marca el cierre del pórtico pastoral.",
    lecturaPostRapto:
      "El juicio comienza por la casa de Dios. La autosuficiencia económica de Laodicea cega su diagnóstico espiritual, mientras que Filadelfia muestra que la fidelidad bajo poca fuerza recibe respaldo divino. La imagen de Cristo a la puerta interpela primero a una iglesia tibia.",
    bosquejo: [
      { tramo: "vv. 1–6", tema: "Sardis: despertar de una fe nominal y vestiduras blancas." },
      { tramo: "vv. 7–13", tema: "Filadelfia: la llave de David, puerta abierta y columna en el templo." },
      { tramo: "vv. 14–22", tema: "Laodicea: tibieza, colirio espiritual y promesa del trono." }
    ],
    simbolos: ["Libro de la vida", "Llave de David", "Vestiduras blancas", "Puerta y cena con el Señor"],
    aplicacion:
      "La riqueza material puede anestesiar el discernimiento; la verdadera fortaleza de la iglesia es guardar la palabra sin negarla.",
    guionVideo:
      "Secuencia visual de puertas abiertas, murallas antiguas y el llamado a abrir la puerta del corazón.",
    promptIA:
      "Ancient stone doorway in a quiet city at dawn, warm beam of light breaking through mist, documentary series aesthetic"
  }
};

export const explicacionPostRapto = ESTUDIOS_BASE;

export const glosarioApocalipsis = [
  {
    termino: "Apocalipsis",
    griego: "Apokálypsis (ἀποκάλυψις)",
    significado:
      "Descubrimiento, revelación o correr el velo para mostrar lo que estaba oculto.",
    uso: "No significa catástrofe sin sentido, sino la manifestación final de Cristo."
  },
  {
    termino: "Testigo / Mártir",
    griego: "Mártyr (μάρτυς)",
    significado:
      "Quien da testimonio público de la verdad, incluso hasta entregar la vida.",
    uso: "Conecta directamente con los fieles de Esmirna, Antipas y los dos testigos."
  },
  {
    termino: "Bestia",
    griego: "Thērī́on (θηρίον)",
    significado:
      "Fiera salvaje o poder imperial opresor que imita la autoridad divina.",
    uso: "Representa sistemas políticos y coercitivos que exigen lealtad absoluta."
  },
  {
    termino: "Vencedor",
    griego: "Nikōn (νικῶν)",
    significado:
      "Quien persevera en la fidelidad a Cristo a pesar de la presión, la seducción o el martirio.",
    uso: "Articula las siete promesas de Apocalipsis 2–3 y culmina en 21:7."
  }
];

export const lugaresApocalipsis = [
  {
    nombre: "Isla de Patmos",
    region: "Mar Egeo",
    historia:
      "Pequeña isla rocosa usada por Roma como lugar de destierro y trabajos forzados hacia finales del siglo I.",
    relevancia: "Escenario donde Juan recibe la revelación inicial."
  },
  {
    nombre: "Éfeso",
    region: "Asia Menor (actual Turquía)",
    historia:
      "Puerto comercial y centro cultural con el templo de Artemisa; iglesia fundacional con fuerte tradición apostólica.",
    relevancia: "Primera carta: celo doctrinal pero riesgo de perder el primer amor."
  },
  {
    nombre: "Babilonia",
    region: "Simbólica / Mesopotamia",
    historia:
      "Antiguo imperio opresor de Israel; en Apocalipsis funciona como arquetipo de poder económico y religioso corrupto.",
    relevancia: "Protagonista de los capítulos 17 y 18."
  }
];

export const personajesApocalipsis = [
  {
    nombre: "Juan de Patmos",
    rol: "Autor y testigo",
    biografia:
      "Apóstol y anciano desterrado por causa de la palabra de Dios; actúa como puente entre la visión celestial y las iglesias.",
    capitulos: [1, 4, 5, 10, 17, 19, 21, 22]
  },
  {
    nombre: "El Cordero (Jesucristo)",
    rol: "Redentor y Rey",
    biografia:
      "Figura central del libro: inmolado pero vivo, el único digno de abrir los sellos y consumar el reino.",
    capitulos: [5, 6, 7, 14, 17, 19, 21, 22]
  },
  {
    nombre: "Los Dos Testigos",
    rol: "Profetas escatológicos",
    biografia:
      "Dos figuras revestidas de cilicio que profetizan durante 1,260 días antes de su muerte y resurrección pública.",
    capitulos: [11]
  }
];

function construirEstudioPorDefecto(meta) {
  const cap = meta.capitulo;
  const rango = `1–${meta.versiculos}`;

  return {
    resumen: `En Apocalipsis ${cap} (${meta.bloque}), el relato desarrolla "${meta.titulo}" a lo largo de ${meta.versiculos} versículos. Dentro de la arquitectura del libro, este capítulo articula la transición entre las señales visibles de la historia y el gobierno soberano de Dios sobre las naciones.`,
    lecturaPostRapto: `El comentario teológico de Apocalipsis ${cap} exige leer las imágenes en su gramática apocalíptica y veterotestamentaria. Lejos de ofrecer un calendario sensacionalista, el texto desenmascara los poderes que reclaman lealtad absoluta y reafirma que la fidelidad del pueblo de Dios permanece bajo custodia divina hasta la consumación.`,
    bosquejo: [
      { tramo: `vv. 1–${Math.max(2, Math.floor(meta.versiculos * 0.35))}`, tema: `Apertura y planteamiento de ${meta.titulo.toLowerCase()}.` },
      { tramo: `vv. ${Math.max(3, Math.floor(meta.versiculos * 0.35) + 1)}–${Math.max(4, Math.floor(meta.versiculos * 0.75))}`, tema: "Desarrollo dramático, tensiones simbólicas y respuesta celestial." },
      { tramo: `vv. ${Math.max(5, Math.floor(meta.versiculos * 0.75) + 1)}–${meta.versiculos}`, tema: "Resolución teológica, adoración o advertencia final del capítulo." }
    ],
    simbolos: [
      `Bloque: ${meta.bloque}`,
      `Extensión: ${rango} versículos`,
      "Soberanía del Cordero y testimonio profético"
    ],
    aplicacion: `Para el episodio ${cap} de la serie, conviene contrastar el impacto visual de la escena con su mensaje central: discernimiento, esperanza y obediencia práctica.`,
    guionVideo: `Episodio ${cap}: introducción visual al bloque '${meta.bloque}', lectura de pasajes clave y cierre teológico.`,
    promptIA: `Epic biblical series scene for Revelation chapter ${cap}, ${meta.titulo}, dramatic lighting, 16:9`
  };
}

export function obtenerEstudioCapitulo(capitulo) {
  const meta =
    capitulosApocalipsis.find((c) => c.capitulo === Number(capitulo)) ||
    capitulosApocalipsis[0];
  const base = ESTUDIOS_BASE[meta.capitulo] || construirEstudioPorDefecto(meta);

  return { ...meta, ...base };
}
