import { useEffect, useRef } from "react";

const PALETAS_BLOQUE = {
  1: { cieloA: "#140b09", cieloB: "#4e2a12", luz: "#f7d988", acento: "#d4882a", modo: "candeleros" },
  2: { cieloA: "#160d0b", cieloB: "#3d1e15", luz: "#f3c76b", acento: "#b84a27", modo: "cartas" },
  3: { cieloA: "#120d14", cieloB: "#362028", luz: "#f6e1a6", acento: "#c59b43", modo: "cartas" },
  4: { cieloA: "#0d1324", cieloB: "#2b3b63", luz: "#fff0b8", acento: "#78a6ff", modo: "trono" },
  5: { cieloA: "#1c0d0c", cieloB: "#591d16", luz: "#ffd27d", acento: "#e05a36", modo: "trono" }
};

function obtenerTema(capitulo) {
  if (PALETAS_BLOQUE[capitulo]) return PALETAS_BLOQUE[capitulo];
  if (capitulo <= 11) return { cieloA: "#120c09", cieloB: "#3b2314", luz: "#f2c86b", acento: "#c47d2b", modo: "sellos" };
  if (capitulo <= 16) return { cieloA: "#1a0a0a", cieloB: "#4d1414", luz: "#ffbe73", acento: "#d93829", modo: "juicio" };
  if (capitulo <= 19) return { cieloA: "#140b12", cieloB: "#3f1829", luz: "#f7d794", acento: "#b53c63", modo: "babilonia" };
  return { cieloA: "#0c1624", cieloB: "#1e456e", luz: "#fff3c4", acento: "#6ec6ff", modo: "nueva_jerusalen" };
}

export default function EscenaApocalipsisCanvas({ capitulo = 1, reproduciendo = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const tema = obtenerTema(capitulo);
    let animId = 0;
    let tiempo = 0;

    const particulas = Array.from({ length: 46 }, (_, i) => ({
      x: ((i * 73) % 1000) / 1000,
      y: ((i * 137) % 1000) / 1000,
      radio: 1 + (i % 3) * 0.8,
      velocidad: 0.0004 + (i % 5) * 0.00018,
      fase: i * 0.7
    }));

    function dibujar() {
      const w = canvas.width;
      const h = canvas.height;

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, tema.cieloA);
      grad.addColorStop(1, tema.cieloB);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Halo central pulsante
      const pulso = 0.85 + Math.sin(tiempo * 0.03) * 0.15;
      const halo = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, w * 0.45 * pulso);
      halo.addColorStop(0, `${tema.luz}44`);
      halo.addColorStop(0.55, `${tema.acento}1c`);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // Partículas / estrellas
      for (const p of particulas) {
        if (reproduciendo) {
          p.y -= p.velocidad;
          if (p.y < -0.05) p.y = 1.05;
        }
        const px = (p.x + Math.sin(tiempo * 0.015 + p.fase) * 0.015) * w;
        const py = p.y * h;
        const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(tiempo * 0.05 + p.fase));
        ctx.beginPath();
        ctx.arc(px, py, p.radio, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 232, 168, ${alpha.toFixed(2)})`;
        ctx.fill();
      }

      // Siete candeleros / estrellas en arco (firma visual del Cap. 1 y del libro)
      const totalLuces = 7;
      for (let i = 0; i < totalLuces; i++) {
        const t = i / (totalLuces - 1);
        const ang = Math.PI * (0.16 + t * 0.68);
        const cx = w * 0.5 - Math.cos(ang) * (w * 0.33);
        const cy = h * 0.78 - Math.sin(ang) * (h * 0.24);
        const llama = 1 + Math.sin(tiempo * 0.08 + i) * 0.16;

        // Columna del candelero en capítulo 1
        if (capitulo === 1) {
          ctx.strokeStyle = "#c59b43";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx, h * 0.92);
          ctx.lineTo(cx, cy + 8);
          ctx.stroke();
        }

        const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 24 * llama);
        glow.addColorStop(0, "#fff8d6");
        glow.addColorStop(0.45, tema.luz);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, 24 * llama, 0, Math.PI * 2);
        ctx.fill();
      }

      // Horizonte / mar de Patmos
      ctx.fillStyle = "rgba(8, 5, 4, 0.72)";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.86);
      for (let x = 0; x <= w; x += 24) {
        const ola = Math.sin(x * 0.02 + tiempo * 0.04) * 5;
        ctx.lineTo(x, h * 0.86 + ola);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      if (reproduciendo) tiempo += 1;
      animId = requestAnimationFrame(dibujar);
    }

    dibujar();
    return () => cancelAnimationFrame(animId);
  }, [capitulo, reproduciendo]);

  return (
    <canvas
      ref={canvasRef}
      width={800}
      height={420}
      style={{
        width: "100%",
        maxHeight: "420px",
        borderRadius: "3px",
        display: "block",
        border: "1px solid rgba(197, 155, 67, 0.45)"
      }}
    />
  );
}
