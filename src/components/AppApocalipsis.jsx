import { useEffect, useMemo, useRef, useState } from "react";
import { apocalipsisConfig, capitulosApocalipsis } from "../data/apocalipsisMeta";
import {
  cargarCapituloApocalipsis,
  obtenerEstudioCapitulo,
  glosarioApocalipsis,
  lugaresApocalipsis,
  personajesApocalipsis
} from "../data/estudioApocalipsis";
import { buscarDefinicionDiccionario } from "../data/diccionarioApocalipsis";
import EscenaApocalipsisCanvas from "./EscenaApocalipsisCanvas";

function normalizarTexto(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function construirRegexBusqueda(palabraNorm, exacta) {
  const base = escaparRegex(palabraNorm);
  if (exacta) {
    return new RegExp(`(?<![a-z0-9])${base}(?![a-z0-9])`, "g");
  }
  return new RegExp(base, "g");
}

function resaltarCoincidencia(texto, palabra, exacta) {
  const limpia = palabra.trim();
  if (!limpia) return texto;
  const base = escaparRegex(limpia);
  const patron = exacta
    ? `(?<![\\p{L}\\p{N}])${base}(?![\\p{L}\\p{N}])`
    : base;
  const regex = new RegExp(`(${patron})`, "giu");
  const partes = texto.split(regex);
  const testExacto = new RegExp(`^${patron}$`, "iu");

  return partes.map((parte, idx) => {
    const coincide = exacta
      ? testExacto.test(parte)
      : parte.toLowerCase() === limpia.toLowerCase();
    return coincide ? (
      <mark key={idx} style={styles.mark}>
        {parte}
      </mark>
    ) : (
      parte
    );
  });
}

function EmblemaCelestial({ lado }) {
  const esIzquierdo = lado === "izq";
  return (
    <aside style={styles.sidePanel} aria-hidden="true">
      <div style={styles.sideCard}>
        <div style={styles.rayGlow} />
        <div style={styles.emblemRing}>
          <span style={styles.emblemGlyph}>{esIzquierdo ? "Α" : "Ω"}</span>
        </div>
        <div style={styles.sideLabel}>{esIzquierdo ? "EL PRINCIPIO" : "EL FIN"}</div>
        <div style={styles.sideDivider} />

        <svg viewBox="0 0 180 220" style={styles.sideSvg}>
          <defs>
            <radialGradient id={`halo-${lado}`} cx="50%" cy="35%" r="55%">
              <stop offset="0%" stopColor="#f8e19b" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#c59b43" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#140d09" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="90" cy="78" r="72" fill={`url(#halo-${lado})`} />
          <line x1="90" y1="22" x2="90" y2="138" stroke="#e8c675" strokeWidth="2.4" />
          <line x1="52" y1="62" x2="128" y2="62" stroke="#e8c675" strokeWidth="2.4" />
          <circle cx="90" cy="62" r="14" fill="none" stroke="#f7df9e" strokeWidth="1.6" />
          {[
            [30, 165],
            [50, 148],
            [70, 138],
            [90, 134],
            [110, 138],
            [130, 148],
            [150, 165]
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="3.4" fill="#f5d788" />
          ))}
          <path
            d="M44 196 Q90 176 136 196 M66 206 L114 206"
            fill="none"
            stroke="#c59b43"
            strokeWidth="2"
          />
        </svg>

        <div style={styles.sideMotto}>
          {esIzquierdo
            ? "Santo, Santo, Santo\nSeñor Dios Todopoderoso"
            : "Digno es el Cordero\nPor los siglos de los siglos"}
        </div>
      </div>
    </aside>
  );
}

export default function AppApocalipsis() {
  const [capituloActual, setCapituloActual] = useState(1);
  const [versiculoDestino, setVersiculoDestino] = useState(null);
  const [pestana, setPestana] = useState("texto");
  const [versiculos, setVersiculos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [esEscritorio, setEsEscritorio] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1120 : false
  );

  const [narrando, setNarrando] = useState(false);
  const [indiceNarracion, setIndiceNarracion] = useState(0);
  const [vocesDisponibles, setVocesDisponibles] = useState([]);
  const [vozSeleccionada, setVozSeleccionada] = useState("");
  const narracionActivaRef = useRef(false);

  const [bibliaCompleta, setBibliaCompleta] = useState({});
  const [cargandoBiblia, setCargandoBiblia] = useState(false);
  const [palabraConcordancia, setPalabraConcordancia] = useState("");
  const [busquedaExacta, setBusquedaExacta] = useState(true);
  const [filtroCapituloConcordancia, setFiltroCapituloConcordancia] = useState(null);
  const [definicionExterna, setDefinicionExterna] = useState({
    estado: "idle",
    texto: "",
    fuente: ""
  });

  const estudio = useMemo(() => obtenerEstudioCapitulo(capituloActual), [capituloActual]);
  const epFormateado = String(capituloActual).padStart(2, "0");
  const soportaVoz =
    typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (!soportaVoz) return;

    function cargarVoces() {
      const lista = window.speechSynthesis.getVoices() || [];
      const espanol = lista.filter((v) => v.lang.toLowerCase().startsWith("es"));
      const finalList = espanol.length > 0 ? espanol : lista;
      setVocesDisponibles(finalList);

      if (!vozSeleccionada && finalList.length > 0) {
        const preferida =
          finalList.find((v) => /natural|online|neural|co|mx|us/i.test(v.name)) ||
          finalList[0];
        setVozSeleccionada(preferida.name);
      }
    }

    cargarVoces();
    window.speechSynthesis.onvoiceschanged = cargarVoces;
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [soportaVoz, vozSeleccionada]);

  function detenerNarracion() {
    narracionActivaRef.current = false;
    if (soportaVoz) {
      window.speechSynthesis.cancel();
    }
    setNarrando(false);
  }

  function iniciarNarracionCapitulo() {
    if (!soportaVoz || versiculos.length === 0) return;
    detenerNarracion();
    narracionActivaRef.current = true;
    setNarrando(true);

    const vozObjeto = vocesDisponibles.find((v) => v.name === vozSeleccionada) || null;
    const cola = versiculos.map((v) => `Versículo ${v.numero}. ${v.texto}`);

    const hablarDesde = (idx) => {
      if (!narracionActivaRef.current || idx >= cola.length) {
        detenerNarracion();
        return;
      }
      setIndiceNarracion(idx);
      const utter = new SpeechSynthesisUtterance(cola[idx]);
      utter.lang = vozObjeto?.lang || "es-ES";
      if (vozObjeto) utter.voice = vozObjeto;
      utter.rate = 0.96;
      utter.pitch = 0.95;
      utter.onend = () => {
        if (narracionActivaRef.current) hablarDesde(idx + 1);
      };
      utter.onerror = () => detenerNarracion();
      window.speechSynthesis.speak(utter);
    };

    hablarDesde(0);
  }

  useEffect(() => {
    detenerNarracion();
    setIndiceNarracion(0);
  }, [capituloActual]);

  useEffect(() => {
    return () => {
      detenerNarracion();
    };
  }, []);

  useEffect(() => {
    const idFuente = "apocalipsis-google-fonts";
    if (!document.getElementById(idFuente)) {
      const link = document.createElement("link");
      link.id = idFuente;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=EB+Garamond:ital,wght@0,400;0,600;1,400&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    const onResize = () => setEsEscritorio(window.innerWidth >= 1120);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError("");

    cargarCapituloApocalipsis(capituloActual)
      .then((datos) => {
        if (!activo) return;
        setVersiculos(datos);
        setBibliaCompleta((prev) => ({ ...prev, [capituloActual]: datos }));
      })
      .catch((err) => {
        if (activo) {
          setError(err.message || "Error al cargar el capítulo.");
          setVersiculos([]);
        }
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [capituloActual]);

  useEffect(() => {
    if (pestana !== "atlas") return;
    const faltantes = capitulosApocalipsis
      .map((c) => c.capitulo)
      .filter((cap) => !bibliaCompleta[cap]);

    if (faltantes.length === 0) return;

    let activo = true;
    setCargandoBiblia(true);

    Promise.all(
      faltantes.map(async (cap) => {
        try {
          const datos = await cargarCapituloApocalipsis(cap);
          return [cap, datos];
        } catch {
          return [cap, []];
        }
      })
    )
      .then((entradas) => {
        if (!activo) return;
        setBibliaCompleta((prev) => {
          const copia = { ...prev };
          for (const [cap, datos] of entradas) {
            copia[cap] = datos;
          }
          return copia;
        });
      })
      .finally(() => {
        if (activo) setCargandoBiblia(false);
      });

    return () => {
      activo = false;
    };
  }, [pestana, bibliaCompleta]);

  useEffect(() => {
    if (pestana !== "texto" || !versiculoDestino || cargando) return;
    const timer = setTimeout(() => {
      const el = document.getElementById(`versiculo-${versiculoDestino}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [pestana, versiculoDestino, cargando, versiculos]);

  useEffect(() => {
    const limpia = normalizarTexto(palabraConcordancia.trim());
    if (limpia.length < 2) {
      setDefinicionExterna({ estado: "idle", texto: "", fuente: "" });
      return;
    }

    const enGlosario = glosarioApocalipsis.some(
      (g) =>
        normalizarTexto(g.termino).includes(limpia) ||
        limpia.includes(normalizarTexto(g.termino))
    );
    const enLugares = lugaresApocalipsis.some((l) =>
      normalizarTexto(l.nombre).includes(limpia)
    );
    const enPersonajes = personajesApocalipsis.some((p) =>
      normalizarTexto(p.nombre).includes(limpia)
    );

    if (enGlosario || enLugares || enPersonajes || buscarDefinicionDiccionario(limpia)) {
      setDefinicionExterna({ estado: "idle", texto: "", fuente: "" });
      return;
    }

    let activo = true;
    const controller = new AbortController();
    setDefinicionExterna({ estado: "loading", texto: "", fuente: "" });

    const timeout = setTimeout(() => {
      fetch(
        `https://es.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(
          palabraConcordancia.trim().toLowerCase()
        )}`,
        { signal: controller.signal }
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!activo) return;
          const entradasEs = data?.es || data?.["es-es"] || [];
          const primeraDefinicion = entradasEs[0]?.definitions?.[0]?.definition;
          if (primeraDefinicion) {
            const textoPlano = primeraDefinicion
              .replace(/<[^>]+>/g, "")
              .replace(/"/g, '"')
              .replace(/'/g, "'")
              .trim();
            setDefinicionExterna({
              estado: "ok",
              texto: textoPlano,
              fuente: "Diccionario (Wiktionary)"
            });
          } else {
            setDefinicionExterna({ estado: "notfound", texto: "", fuente: "" });
          }
        })
        .catch(() => {
          if (activo) {
            setDefinicionExterna({ estado: "notfound", texto: "", fuente: "" });
          }
        });
    }, 350);

    return () => {
      activo = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [palabraConcordancia]);

  const versiculosFiltrados = useMemo(() => {
    const q = normalizarTexto(busqueda.trim());
    if (!q) return versiculos;
    return versiculos.filter(
      (v) => String(v.numero).includes(q) || normalizarTexto(v.texto).includes(q)
    );
  }, [versiculos, busqueda]);

  const analisisPalabra = useMemo(() => {
    const cruda = palabraConcordancia.trim();
    const norm = normalizarTexto(cruda);
    if (!norm) {
      return {
        palabra: "",
        totalApariciones: 0,
        versiculosConCoincidencia: 0,
        capitulosConCoincidencia: 0,
        conteoPorCapitulo: [],
        ocurrencias: [],
        significado: null
      };
    }

    const regexConteo = construirRegexBusqueda(norm, busquedaExacta);
    const ocurrencias = [];
    const conteoPorCapitulo = [];
    let totalApariciones = 0;

    for (const capMeta of capitulosApocalipsis) {
      const lista = bibliaCompleta[capMeta.capitulo] || [];
      let totalCap = 0;

      for (const v of lista) {
        const textoNorm = normalizarTexto(v.texto);
        regexConteo.lastIndex = 0;
        const coincidencias = textoNorm.match(regexConteo);
        if (coincidencias && coincidencias.length > 0) {
          totalApariciones += coincidencias.length;
          totalCap += coincidencias.length;
          ocurrencias.push({
            capitulo: capMeta.capitulo,
            tituloCapitulo: capMeta.titulo,
            versiculo: v.numero,
            vecesEnVersiculo: coincidencias.length,
            texto: v.texto
          });
        }
      }

      if (totalCap > 0) {
        conteoPorCapitulo.push({ capitulo: capMeta.capitulo, total: totalCap });
      }
    }

    const entradaGlosario = glosarioApocalipsis.find(
      (g) =>
        normalizarTexto(g.termino).includes(norm) ||
        norm.includes(normalizarTexto(g.termino))
    );
    const entradaDiccionario = buscarDefinicionDiccionario(norm);
    const entradaLugar = lugaresApocalipsis.find((l) =>
      normalizarTexto(l.nombre).includes(norm)
    );
    const entradaPersonaje = personajesApocalipsis.find((p) =>
      normalizarTexto(p.nombre).includes(norm)
    );

    let significado = null;
    if (entradaGlosario) {
      significado = {
        titulo: entradaGlosario.termino,
        griego: entradaGlosario.griego,
        texto: entradaGlosario.significado,
        uso: entradaGlosario.uso,
        fuente: "Glosario teológico de Apocalipsis"
      };
    } else if (entradaDiccionario) {
      significado = {
        titulo: cruda,
        griego:
          entradaDiccionario.clave !== norm ? `Raíz: ${entradaDiccionario.clave}` : "",
        texto: entradaDiccionario.texto,
        uso: "",
        fuente: "Léxico bíblico de Apocalipsis"
      };
    } else if (entradaLugar) {
      significado = {
        titulo: entradaLugar.nombre,
        griego: entradaLugar.region,
        texto: entradaLugar.historia,
        uso: entradaLugar.relevancia,
        fuente: "Atlas histórico de Apocalipsis"
      };
    } else if (entradaPersonaje) {
      significado = {
        titulo: entradaPersonaje.nombre,
        griego: entradaPersonaje.rol,
        texto: entradaPersonaje.biografia,
        uso: "",
        fuente: "Personajes de Apocalipsis"
      };
    } else if (definicionExterna.estado === "ok") {
      significado = {
        titulo: cruda,
        griego: "",
        texto: definicionExterna.texto,
        uso: "",
        fuente: definicionExterna.fuente
      };
    } else if (totalApariciones > 0) {
      const capsResumen = conteoPorCapitulo
        .slice(0, 6)
        .map((c) => `Ap ${c.capitulo}`)
        .join(", ");
      significado = {
        titulo: cruda,
        griego: "",
        texto: `Término presente ${totalApariciones} ${
          totalApariciones === 1 ? "vez" : "veces"
        } en ${conteoPorCapitulo.length} ${
          conteoPorCapitulo.length === 1 ? "capítulo" : "capítulos"
        } de Apocalipsis (${capsResumen}).`,
        uso: "Revisa los pasajes resaltados abajo para leer su función literaria y teológica en contexto.",
        fuente: "Concordancia contextual RVR1909"
      };
    }

    return {
      palabra: cruda,
      totalApariciones,
      versiculosConCoincidencia: ocurrencias.length,
      capitulosConCoincidencia: conteoPorCapitulo.length,
      conteoPorCapitulo,
      ocurrencias,
      significado
    };
  }, [palabraConcordancia, bibliaCompleta, definicionExterna, busquedaExacta]);

  const ocurrenciasFiltradas = useMemo(() => {
    if (!filtroCapituloConcordancia) return analisisPalabra.ocurrencias;
    return analisisPalabra.ocurrencias.filter(
      (oc) => oc.capitulo === filtroCapituloConcordancia
    );
  }, [analisisPalabra.ocurrencias, filtroCapituloConcordancia]);

  function cambiarCapitulo(delta) {
    setVersiculoDestino(null);
    setCapituloActual((prev) => {
      const siguiente = prev + delta;
      if (siguiente < 1) return 1;
      if (siguiente > apocalipsisConfig.totalCapitulos) return apocalipsisConfig.totalCapitulos;
      return siguiente;
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function irAVersiculo(cap, numVersiculo) {
    setCapituloActual(cap);
    setVersiculoDestino(numVersiculo);
    setBusqueda("");
    setPestana("texto");
  }

  const versiculoNarrado = versiculos[indiceNarracion];

  return (
    <div style={styles.shell}>
      <header style={styles.hero}>
        <div style={styles.heroOverlay}>
          <div style={styles.heroTopRow}>
            <span style={styles.pill}>{apocalipsisConfig.versionBiblica}</span>
            <select
              aria-label="Seleccionar capítulo"
              value={capituloActual}
              onChange={(e) => {
                setVersiculoDestino(null);
                setCapituloActual(Number(e.target.value));
              }}
              style={styles.select}
            >
              {capitulosApocalipsis.map((cap) => (
                <option key={cap.capitulo} value={cap.capitulo}>
                  Cap. {cap.capitulo} · {cap.bloque}
                </option>
              ))}
            </select>
          </div>

          <div style={styles.heroCenter}>
            <div style={styles.ornament}>✦ ────────── ✧ ────────── ✦</div>
            <h1 style={styles.heroTitle}>{apocalipsisConfig.titulo}</h1>
          </div>
        </div>
      </header>

      <div
        style={{
          ...styles.stage,
          gridTemplateColumns: esEscritorio ? "230px minmax(0, 820px) 230px" : "minmax(0, 1fr)"
        }}
      >
        {esEscritorio && <EmblemaCelestial lado="izq" />}

        <main style={styles.main}>
          <section style={styles.chapterBanner}>
            <button
              type="button"
              onClick={() => cambiarCapitulo(-1)}
              disabled={capituloActual === 1}
              style={{
                ...styles.navArrow,
                ...(capituloActual === 1 ? styles.navArrowDisabled : {})
              }}
            >
              ‹ Ant.
            </button>

            <div style={styles.chapterBannerCenter}>
              <div style={styles.chapterLabel}>
                APOCALIPSIS {estudio.capitulo} · {estudio.bloque.toUpperCase()}
              </div>
              <h2 style={styles.capTitle}>{estudio.titulo}</h2>
              <div style={styles.verseCount}>{estudio.versiculos} versículos</div>
            </div>

            <button
              type="button"
              onClick={() => cambiarCapitulo(1)}
              disabled={capituloActual === apocalipsisConfig.totalCapitulos}
              style={{
                ...styles.navArrow,
                ...(capituloActual === apocalipsisConfig.totalCapitulos
                  ? styles.navArrowDisabled
                  : {})
              }}
            >
              Sig. ›
            </button>
          </section>

          {pestana === "texto" && (
            <section style={styles.folioFrame}>
              <div style={styles.folioInner}>
                <input
                  type="search"
                  placeholder="Buscar palabra o número de versículo en este capítulo..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  style={styles.search}
                />

                {cargando && <p style={styles.muted}>Desenrollando el pergamino…</p>}
                {error && <p style={styles.error}>{error}</p>}

                {!cargando && !error && (
                  <div style={styles.versesList}>
                    {versiculosFiltrados.map((v) => {
                      const esDestino = versiculoDestino === v.numero;
                      return (
                        <div
                          key={v.numero}
                          id={`versiculo-${v.numero}`}
                          style={{
                            ...styles.verseRow,
                            ...(esDestino ? styles.verseRowHighlight : {})
                          }}
                        >
                          <span style={styles.verseBadge}>{v.numero}</span>
                          <p style={styles.verseText}>{v.texto}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={styles.folioFooter}>✦ Fin del capítulo {estudio.capitulo} ✦</div>
              </div>
            </section>
          )}

          {pestana === "estudio" && (
            <div style={styles.stack}>
              <section style={styles.folioFrame}>
                <div style={styles.folioInner}>
                  <h3 style={styles.sectionTitle}>✦ Argumento del capítulo</h3>
                  <p style={styles.bodyText}>{estudio.resumen}</p>

                  <div style={styles.goldDivider} />

                  <h3 style={styles.sectionTitle}>✦ Comentario teológico</h3>
                  <p style={styles.bodyText}>{estudio.lecturaPostRapto}</p>
                </div>
              </section>

              <section style={styles.folioFrame}>
                <div style={styles.folioInner}>
                  <h3 style={styles.sectionTitle}>✦ Bosquejo por secciones</h3>
                  <div style={styles.outlineList}>
                    {(estudio.bosquejo || []).map((bloque) => (
                      <div key={bloque.tramo} style={styles.outlineRow}>
                        <span style={styles.outlineBadge}>{bloque.tramo}</span>
                        <p style={styles.outlineText}>{bloque.tema}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section style={styles.folioFrame}>
                <div style={styles.folioInner}>
                  <h3 style={styles.sectionTitle}>✦ Símbolos y ecos bíblicos</h3>
                  <div style={styles.chipsWrap}>
                    {(estudio.simbolos || []).map((simbolo) => (
                      <span key={simbolo} style={styles.symbolChip}>
                        {simbolo}
                      </span>
                    ))}
                  </div>

                  <div style={styles.goldDivider} />

                  <h3 style={styles.sectionTitle}>✦ Enfoque para la serie y vida cristiana</h3>
                  <p style={styles.bodyText}>{estudio.aplicacion}</p>
                </div>
              </section>
            </div>
          )}

          {pestana === "serie" && (
            <section style={styles.folioFrame}>
              <div style={styles.folioInner}>
                <h3 style={styles.sectionTitle}>
                  ✦ Episodio {epFormateado} · Apocalipsis Hablado
                </h3>

                <div style={styles.episodeStrip}>
                  {capitulosApocalipsis.map((cap) => {
                    const numEp = String(cap.capitulo).padStart(2, "0");
                    const activo = cap.capitulo === capituloActual;
                    return (
                      <button
                        key={cap.capitulo}
                        type="button"
                        onClick={() => {
                          setVersiculoDestino(null);
                          setCapituloActual(cap.capitulo);
                        }}
                        style={{
                          ...styles.epPill,
                          ...(activo ? styles.epPillActive : {})
                        }}
                      >
                        EP {numEp}
                      </button>
                    );
                  })}
                </div>

                <div style={styles.cinemaBox}>
                  <EscenaApocalipsisCanvas
                    capitulo={capituloActual}
                    reproduciendo={narrando}
                  />
                  {narrando && versiculoNarrado && (
                    <p style={styles.liveVerse}>
                      {capituloActual}:{versiculoNarrado.numero} — “{versiculoNarrado.texto}”
                    </p>
                  )}
                </div>

                {soportaVoz && (
                  <div style={styles.narrationBar}>
                    <select
                      aria-label="Voz para narración"
                      value={vozSeleccionada}
                      onChange={(e) => setVozSeleccionada(e.target.value)}
                      style={styles.voiceSelect}
                    >
                      {vocesDisponibles.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={narrando ? detenerNarracion : iniciarNarracionCapitulo}
                      style={styles.goldButton}
                    >
                      {narrando ? "Detener narración" : "Narrar capítulo"}
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {pestana === "atlas" && (
            <div style={styles.stack}>
              <section style={styles.folioFrame}>
                <div style={styles.folioInner}>
                  <h3 style={styles.sectionTitle}>✦ Buscador de Palabra y Concordancia</h3>
                  <p style={styles.bodyText}>
                    Escribe una palabra para ver su significado, cuántas veces aparece en Apocalipsis
                    y en qué capítulos y versículos se encuentra.
                  </p>

                  <div style={styles.searchRow}>
                    <input
                      type="search"
                      placeholder="Ej.: bienaventurado, testimonio, señor, efeso..."
                      value={palabraConcordancia}
                      onChange={(e) => {
                        setPalabraConcordancia(e.target.value);
                        setFiltroCapituloConcordancia(null);
                      }}
                      style={{ ...styles.search, marginBottom: 0 }}
                    />
                    {palabraConcordancia && (
                      <button
                        type="button"
                        onClick={() => {
                          setPalabraConcordancia("");
                          setFiltroCapituloConcordancia(null);
                        }}
                        style={styles.clearBtn}
                      >
                        Limpiar
                      </button>
                    )}
                  </div>

                  <div style={styles.modeRow}>
                    <button
                      type="button"
                      onClick={() => setBusquedaExacta(true)}
                      style={{
                        ...styles.modeBtn,
                        ...(busquedaExacta ? styles.modeBtnActive : {})
                      }}
                    >
                      Palabra exacta
                    </button>
                    <button
                      type="button"
                      onClick={() => setBusquedaExacta(false)}
                      style={{
                        ...styles.modeBtn,
                        ...(!busquedaExacta ? styles.modeBtnActive : {})
                      }}
                    >
                      Contiene / variantes
                    </button>
                  </div>

                  {cargandoBiblia && (
                    <p style={styles.muted}>Indexando los 22 capítulos de Apocalipsis…</p>
                  )}

                  {analisisPalabra.palabra && (
                    <div style={styles.concordanceBox}>
                      <div style={styles.statsGrid}>
                        <div style={styles.statCard}>
                          <div style={styles.statNum}>{analisisPalabra.totalApariciones}</div>
                          <div style={styles.statLabel}>Apariciones</div>
                        </div>
                        <div style={styles.statCard}>
                          <div style={styles.statNum}>
                            {analisisPalabra.versiculosConCoincidencia}
                          </div>
                          <div style={styles.statLabel}>Versículos</div>
                        </div>
                        <div style={styles.statCard}>
                          <div style={styles.statNum}>
                            {analisisPalabra.capitulosConCoincidencia}
                          </div>
                          <div style={styles.statLabel}>Capítulos</div>
                        </div>
                      </div>

                      {analisisPalabra.conteoPorCapitulo.length > 0 && (
                        <div style={styles.chapterChipsRow}>
                          <button
                            type="button"
                            onClick={() => setFiltroCapituloConcordancia(null)}
                            style={{
                              ...styles.capChip,
                              ...(filtroCapituloConcordancia === null ? styles.capChipActive : {})
                            }}
                          >
                            Todos ({analisisPalabra.ocurrencias.length})
                          </button>
                          {analisisPalabra.conteoPorCapitulo.map((item) => (
                            <button
                              key={item.capitulo}
                              type="button"
                              onClick={() => setFiltroCapituloConcordancia(item.capitulo)}
                              style={{
                                ...styles.capChip,
                                ...(filtroCapituloConcordancia === item.capitulo
                                  ? styles.capChipActive
                                  : {})
                              }}
                            >
                              Cap. {item.capitulo} · {item.total}
                            </button>
                          ))}
                        </div>
                      )}

                      <div style={styles.meaningBox}>
                        <div style={styles.meaningHeader}>
                          <strong style={styles.itemTitle}>
                            Significado de “{analisisPalabra.palabra}”
                          </strong>
                          {analisisPalabra.significado?.griego && (
                            <span style={styles.greek}>{analisisPalabra.significado.griego}</span>
                          )}
                        </div>
                        {analisisPalabra.significado ? (
                          <>
                            <p style={styles.bodyText}>{analisisPalabra.significado.texto}</p>
                            {analisisPalabra.significado.uso && (
                              <p style={styles.usageText}>
                                Contexto / uso: {analisisPalabra.significado.uso}
                              </p>
                            )}
                            <div style={styles.sourceTag}>
                              Fuente: {analisisPalabra.significado.fuente}
                            </div>
                          </>
                        ) : definicionExterna.estado === "loading" ? (
                          <p style={styles.muted}>Consultando significado…</p>
                        ) : (
                          <p style={styles.muted}>
                            Sin definición registrada para esta palabra; revisa sus apariciones abajo.
                          </p>
                        )}
                      </div>

                      <h4 style={styles.subSectionTitle}>
                        Dónde aparece ({ocurrenciasFiltradas.length} pasajes)
                      </h4>

                      {ocurrenciasFiltradas.length === 0 ? (
                        <p style={styles.muted}>
                          No se encontraron apariciones de “{analisisPalabra.palabra}”.
                        </p>
                      ) : (
                        <div style={styles.occurrencesList}>
                          {ocurrenciasFiltradas.map((oc, idx) => (
                            <div
                              key={`${oc.capitulo}-${oc.versiculo}-${idx}`}
                              style={styles.occurrenceCard}
                            >
                              <div style={styles.occurrenceTop}>
                                <button
                                  type="button"
                                  onClick={() => irAVersiculo(oc.capitulo, oc.versiculo)}
                                  style={styles.jumpBtn}
                                >
                                  Apocalipsis {oc.capitulo}:{oc.versiculo} →
                                </button>
                                <span style={styles.countPill}>
                                  {oc.vecesEnVersiculo}{" "}
                                  {oc.vecesEnVersiculo === 1 ? "vez" : "veces"}
                                </span>
                              </div>
                              <p style={styles.occurrenceText}>
                                {resaltarCoincidencia(
                                  oc.texto,
                                  analisisPalabra.palabra,
                                  busquedaExacta
                                )}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>

              <section style={styles.folioFrame}>
                <div style={styles.folioInner}>
                  <h3 style={styles.sectionTitle}>✦ Léxico y simbología</h3>
                  {glosarioApocalipsis.map((item) => (
                    <div key={item.termino} style={styles.item}>
                      <div style={styles.itemHeader}>
                        <button
                          type="button"
                          onClick={() => {
                            setPalabraConcordancia(item.termino.split(" ")[0]);
                            setFiltroCapituloConcordancia(null);
                          }}
                          style={styles.linkTitleBtn}
                        >
                          {item.termino}
                        </button>
                        <span style={styles.greek}>{item.griego}</span>
                      </div>
                      <p style={styles.bodyText}>{item.significado}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section style={styles.folioFrame}>
                <div style={styles.folioInner}>
                  <h3 style={styles.sectionTitle}>✦ Lugares históricos</h3>
                  {lugaresApocalipsis.map((lugar) => (
                    <div key={lugar.nombre} style={styles.item}>
                      <div style={styles.itemHeader}>
                        <strong style={styles.itemTitle}>{lugar.nombre}</strong>
                        <span style={styles.greek}>{lugar.region}</span>
                      </div>
                      <p style={styles.bodyText}>{lugar.historia}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section style={styles.folioFrame}>
                <div style={styles.folioInner}>
                  <h3 style={styles.sectionTitle}>✦ Personajes clave</h3>
                  {personajesApocalipsis.map((p) => (
                    <div key={p.nombre} style={styles.item}>
                      <div style={styles.itemHeader}>
                        <strong style={styles.itemTitle}>{p.nombre}</strong>
                        <span style={styles.greek}>{p.rol}</span>
                      </div>
                      <p style={styles.bodyText}>{p.biografia}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </main>

        {esEscritorio && <EmblemaCelestial lado="der" />}
      </div>

      <nav style={styles.bottomNav} aria-label="Navegación principal">
        {[
          ["texto", "Escritura"],
          ["estudio", "Comentario"],
          ["serie", "Apocalipsis Hablado"],
          ["atlas", "Concordancia"]
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPestana(id)}
            style={{
              ...styles.navBtn,
              ...(pestana === id ? styles.navBtnActive : {})
            }}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}

const styles = {
  shell: {
    minHeight: "100vh",
    background:
      "radial-gradient(circle at 50% 0%, #4a2d16 0%, #22140c 38%, #0e0806 100%)",
    color: "#2b2016",
    fontFamily: "'EB Garamond', Georgia, 'Palatino Linotype', serif",
    paddingBottom: "88px"
  },
  hero: {
    background: "linear-gradient(180deg, #1b120d 0%, #2c1d14 100%)",
    borderBottom: "3px solid #c59b43",
    boxShadow: "0 10px 28px rgba(0, 0, 0, 0.55)"
  },
  heroOverlay: {
    maxWidth: "1280px",
    margin: "0 auto",
    padding: "16px 18px 24px"
  },
  heroTopRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "14px"
  },
  pill: {
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "11px",
    letterSpacing: "0.14em",
    textTransform: "uppercase",
    color: "#f2d68b",
    background: "rgba(197, 155, 67, 0.14)",
    border: "1px solid rgba(197, 155, 67, 0.5)",
    padding: "5px 10px",
    borderRadius: "2px"
  },
  select: {
    background: "#1b120c",
    color: "#f6e7c1",
    border: "1px solid #c59b43",
    borderRadius: "2px",
    padding: "7px 10px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "12px",
    maxWidth: "100%"
  },
  heroCenter: {
    textAlign: "center"
  },
  ornament: {
    color: "#c59b43",
    fontSize: "12px",
    letterSpacing: "0.2em",
    marginBottom: "8px"
  },
  heroTitle: {
    margin: 0,
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "26px",
    fontWeight: 700,
    letterSpacing: "0.08em",
    color: "#f4d88c",
    textShadow: "0 2px 10px rgba(0, 0, 0, 0.7)"
  },
  stage: {
    maxWidth: "1340px",
    margin: "0 auto",
    padding: "20px 14px",
    display: "grid",
    gap: "20px",
    alignItems: "start"
  },
  sidePanel: {
    position: "sticky",
    top: "24px"
  },
  sideCard: {
    position: "relative",
    overflow: "hidden",
    background:
      "linear-gradient(180deg, rgba(48, 28, 16, 0.92) 0%, rgba(20, 12, 8, 0.96) 100%)",
    border: "1px solid #b88e3d",
    borderRadius: "6px",
    padding: "22px 14px",
    textAlign: "center",
    boxShadow: "0 14px 34px rgba(0, 0, 0, 0.65)"
  },
  rayGlow: {
    position: "absolute",
    inset: "-30% -20% auto -20%",
    height: "220px",
    background:
      "radial-gradient(circle, rgba(246, 214, 129, 0.22) 0%, rgba(197, 155, 67, 0) 70%)",
    pointerEvents: "none"
  },
  emblemRing: {
    width: "68px",
    height: "68px",
    margin: "0 auto 10px",
    borderRadius: "50%",
    border: "2px solid #e3be6c",
    background: "radial-gradient(circle, #6d1c17 0%, #2a0d0a 100%)",
    display: "grid",
    placeItems: "center",
    boxShadow: "0 0 22px rgba(235, 198, 110, 0.35)"
  },
  emblemGlyph: {
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "34px",
    color: "#f9e29c",
    fontWeight: 700
  },
  sideLabel: {
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "11px",
    letterSpacing: "0.22em",
    color: "#e6c373"
  },
  sideDivider: {
    height: "1px",
    margin: "12px auto",
    width: "76%",
    background: "linear-gradient(90deg, transparent, #c59b43, transparent)"
  },
  sideSvg: {
    width: "100%",
    height: "auto",
    display: "block"
  },
  sideMotto: {
    marginTop: "10px",
    fontStyle: "italic",
    fontSize: "15px",
    lineHeight: 1.45,
    color: "#f2dfb5",
    whiteSpace: "pre-line"
  },
  main: {
    width: "100%",
    display: "grid",
    gap: "18px"
  },
  stack: { display: "grid", gap: "18px" },
  chapterBanner: {
    display: "grid",
    gridTemplateColumns: "auto 1fr auto",
    gap: "10px",
    alignItems: "center",
    background: "linear-gradient(180deg, #352319 0%, #241710 100%)",
    border: "1px solid #a88234",
    borderRadius: "4px",
    padding: "14px 12px",
    boxShadow: "0 6px 18px rgba(0,0,0,0.4)"
  },
  chapterBannerCenter: {
    textAlign: "center"
  },
  chapterLabel: {
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "11px",
    letterSpacing: "0.14em",
    color: "#d7b56a"
  },
  capTitle: {
    margin: "5px 0 4px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "19px",
    color: "#fdf3dc"
  },
  verseCount: {
    fontSize: "13px",
    fontStyle: "italic",
    color: "#cbb893"
  },
  navArrow: {
    background: "#1c120d",
    color: "#f2d68b",
    border: "1px solid #c59b43",
    borderRadius: "3px",
    padding: "8px 10px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "12px",
    cursor: "pointer"
  },
  navArrowDisabled: {
    opacity: 0.35,
    cursor: "default"
  },
  folioFrame: {
    background: "linear-gradient(145deg, #c7a04a 0%, #8f6b29 50%, #c7a04a 100%)",
    padding: "4px",
    borderRadius: "4px",
    boxShadow: "0 14px 36px rgba(0, 0, 0, 0.55)"
  },
  folioInner: {
    background: "radial-gradient(circle at top, #fdf8ec 0%, #f3e8d0 100%)",
    border: "1px solid #7d5b22",
    borderRadius: "2px",
    padding: "24px 20px"
  },
  outlineList: {
    display: "grid",
    gap: "10px"
  },
  outlineRow: {
    display: "grid",
    gridTemplateColumns: "92px 1fr",
    gap: "12px",
    alignItems: "baseline",
    paddingBottom: "10px",
    borderBottom: "1px solid rgba(184, 152, 93, 0.28)"
  },
  outlineBadge: {
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "12px",
    fontWeight: 700,
    color: "#f6df9e",
    background: "linear-gradient(180deg, #7c1f1b 0%, #52110e 100%)",
    border: "1px solid #c59b43",
    borderRadius: "2px",
    textAlign: "center",
    padding: "3px 6px"
  },
  outlineText: {
    margin: 0,
    fontSize: "18px",
    lineHeight: 1.5,
    color: "#2b2016"
  },
  chipsWrap: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px"
  },
  symbolChip: {
    background: "#fbf3e2",
    color: "#5b1a16",
    border: "1px solid #b89140",
    borderRadius: "3px",
    padding: "6px 12px",
    fontSize: "15px",
    fontStyle: "italic"
  },
  search: {
    width: "100%",
    boxSizing: "border-box",
    background: "#fbf4e5",
    color: "#2b2016",
    border: "1px solid #b8985d",
    borderRadius: "3px",
    padding: "10px 14px",
    marginBottom: "20px",
    fontFamily: "inherit",
    fontSize: "16px"
  },
  searchRow: {
    display: "flex",
    gap: "8px",
    alignItems: "center",
    marginTop: "12px"
  },
  clearBtn: {
    background: "#352319",
    color: "#f2d68b",
    border: "1px solid #c59b43",
    borderRadius: "3px",
    padding: "10px 14px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "12px",
    cursor: "pointer",
    whiteSpace: "nowrap"
  },
  modeRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginTop: "10px"
  },
  modeBtn: {
    background: "#efe2c6",
    color: "#4a3521",
    border: "1px solid #b8985d",
    borderRadius: "3px",
    padding: "6px 12px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "11px",
    letterSpacing: "0.06em",
    cursor: "pointer"
  },
  modeBtnActive: {
    background: "linear-gradient(180deg, #7c1f1b 0%, #52110e 100%)",
    color: "#f6df9e",
    border: "1px solid #c59b43",
    fontWeight: 700
  },
  concordanceBox: {
    marginTop: "18px",
    display: "grid",
    gap: "14px"
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "10px"
  },
  statCard: {
    background: "#261912",
    color: "#f7e7c2",
    border: "1px solid #c59b43",
    borderRadius: "3px",
    padding: "12px 8px",
    textAlign: "center"
  },
  statNum: {
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "24px",
    fontWeight: 700,
    color: "#f4d88c"
  },
  statLabel: {
    fontSize: "12px",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#d9c69e"
  },
  chapterChipsRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "6px"
  },
  capChip: {
    background: "#f4e8ce",
    color: "#3c2918",
    border: "1px solid #b8985d",
    borderRadius: "999px",
    padding: "4px 10px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "11px",
    cursor: "pointer"
  },
  capChipActive: {
    background: "#261912",
    color: "#f4d88c",
    border: "1px solid #c59b43",
    fontWeight: 700
  },
  meaningBox: {
    background: "#fbf4e5",
    border: "1px solid #c59b43",
    borderLeft: "4px solid #7c1f1b",
    borderRadius: "3px",
    padding: "14px 16px"
  },
  meaningHeader: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: "6px"
  },
  usageText: {
    margin: "8px 0 0",
    fontSize: "16px",
    fontStyle: "italic",
    color: "#4a321d"
  },
  sourceTag: {
    marginTop: "8px",
    fontSize: "13px",
    fontStyle: "italic",
    color: "#7d5b22"
  },
  subSectionTitle: {
    margin: "4px 0 0",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "15px",
    color: "#5b1a16"
  },
  occurrencesList: {
    display: "grid",
    gap: "10px",
    maxHeight: "420px",
    overflowY: "auto",
    paddingRight: "4px"
  },
  occurrenceCard: {
    background: "#fffaf0",
    border: "1px solid #d7c094",
    borderRadius: "3px",
    padding: "10px 12px"
  },
  occurrenceTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
    marginBottom: "6px"
  },
  jumpBtn: {
    background: "linear-gradient(180deg, #7c1f1b 0%, #52110e 100%)",
    color: "#f6df9e",
    border: "1px solid #c59b43",
    borderRadius: "2px",
    padding: "4px 10px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "12px",
    cursor: "pointer"
  },
  countPill: {
    fontSize: "12px",
    fontWeight: 600,
    color: "#6b1d19",
    background: "#efe1c3",
    border: "1px solid #c59b43",
    borderRadius: "999px",
    padding: "2px 9px"
  },
  occurrenceText: {
    margin: 0,
    fontSize: "17px",
    lineHeight: 1.55,
    color: "#2b2016"
  },
  mark: {
    background: "#f2cb6b",
    color: "#23120b",
    padding: "0 3px",
    borderRadius: "2px",
    fontWeight: 600
  },
  linkTitleBtn: {
    background: "transparent",
    border: "none",
    padding: 0,
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "16px",
    fontWeight: 700,
    color: "#6b1d19",
    textDecoration: "underline",
    cursor: "pointer"
  },
  versesList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px"
  },
  verseRow: {
    display: "grid",
    gridTemplateColumns: "34px 1fr",
    gap: "10px",
    alignItems: "baseline",
    paddingBottom: "10px",
    borderBottom: "1px solid rgba(184, 152, 93, 0.28)"
  },
  verseRowHighlight: {
    background: "rgba(197, 155, 67, 0.22)",
    padding: "8px",
    borderRadius: "3px"
  },
  verseBadge: {
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "12px",
    fontWeight: 700,
    color: "#f6df9e",
    background: "linear-gradient(180deg, #7c1f1b 0%, #52110e 100%)",
    border: "1px solid #c59b43",
    borderRadius: "2px",
    textAlign: "center",
    padding: "2px 0"
  },
  verseText: {
    margin: 0,
    lineHeight: 1.65,
    fontSize: "19px",
    textAlign: "left",
    color: "#261b12"
  },
  folioFooter: {
    marginTop: "22px",
    paddingTop: "12px",
    borderTop: "1px solid #cfb88c",
    textAlign: "center",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "12px",
    letterSpacing: "0.14em",
    color: "#7d5b22"
  },
  sectionTitle: {
    margin: "0 0 10px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "17px",
    color: "#6b1d19",
    borderBottom: "1px solid #d7c094",
    paddingBottom: "6px"
  },
  goldDivider: {
    height: "1px",
    background: "linear-gradient(90deg, transparent, #b89140, transparent)",
    margin: "20px 0"
  },
  bodyText: {
    margin: "6px 0 0",
    lineHeight: 1.68,
    fontSize: "18px",
    color: "#2e2116"
  },
  muted: {
    color: "#6e563a",
    fontStyle: "italic",
    fontSize: "17px"
  },
  error: {
    color: "#8b1e1e",
    fontWeight: 600
  },
  episodeStrip: {
    display: "flex",
    flexWrap: "wrap",
    gap: "6px",
    marginBottom: "14px"
  },
  epPill: {
    background: "#efe2c6",
    color: "#4a3521",
    border: "1px solid #b8985d",
    borderRadius: "2px",
    padding: "5px 9px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "11px",
    cursor: "pointer"
  },
  epPillActive: {
    background: "linear-gradient(180deg, #7c1f1b 0%, #52110e 100%)",
    color: "#f6df9e",
    border: "1px solid #c59b43",
    fontWeight: 700
  },
  cinemaBox: {
    background: "radial-gradient(circle at center, #381814 0%, #140b09 100%)",
    border: "2px solid #c59b43",
    borderRadius: "4px",
    padding: "12px",
    textAlign: "center",
    color: "#f5e6c4",
    margin: "12px 0 14px",
    boxShadow: "inset 0 0 30px rgba(0,0,0,0.75)"
  },
  liveVerse: {
    margin: "10px auto 0",
    maxWidth: "680px",
    fontSize: "17px",
    color: "#fff4d2",
    background: "rgba(0,0,0,0.35)",
    padding: "8px 12px",
    borderRadius: "3px"
  },
  narrationBar: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    alignItems: "center",
    justifyContent: "space-between"
  },
  voiceSelect: {
    flex: "1 1 240px",
    minWidth: 0,
    background: "#fffaf0",
    color: "#2b2016",
    border: "1px solid #b8985d",
    borderRadius: "3px",
    padding: "10px 12px",
    fontFamily: "inherit",
    fontSize: "15px"
  },
  goldButton: {
    background: "linear-gradient(180deg, #7c1f1b 0%, #52110e 100%)",
    color: "#f6df9e",
    border: "1px solid #c59b43",
    borderRadius: "3px",
    padding: "10px 18px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "13px",
    letterSpacing: "0.08em",
    cursor: "pointer",
    boxShadow: "0 4px 10px rgba(0,0,0,0.25)",
    whiteSpace: "nowrap"
  },
  item: {
    borderTop: "1px solid #e0cfa9",
    paddingTop: "12px",
    marginTop: "12px"
  },
  itemHeader: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    alignItems: "baseline",
    justifyContent: "space-between"
  },
  itemTitle: {
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "16px",
    color: "#2b1d12"
  },
  greek: {
    fontSize: "15px",
    fontStyle: "italic",
    color: "#7c1f1b"
  },
  bottomNav: {
    position: "fixed",
    bottom: 0,
    left: 0,
    right: 0,
    background: "linear-gradient(180deg, #2a1c13 0%, #170f0b 100%)",
    borderTop: "2px solid #c59b43",
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    padding: "7px 8px",
    gap: "6px",
    boxShadow: "0 -6px 20px rgba(0,0,0,0.5)"
  },
  navBtn: {
    background: "transparent",
    color: "#cbb893",
    border: "1px solid transparent",
    borderRadius: "3px",
    padding: "10px 4px",
    fontFamily: "'Cinzel', Georgia, serif",
    fontSize: "11px",
    letterSpacing: "0.04em",
    cursor: "pointer",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis"
  },
  navBtnActive: {
    background: "linear-gradient(180deg, #7c1f1b 0%, #52110e 100%)",
    color: "#f6df9e",
    border: "1px solid #c59b43",
    fontWeight: 700
  }
};


