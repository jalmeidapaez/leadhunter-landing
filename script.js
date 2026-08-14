// ===== Navbar: glass on scroll =====
(function () {
  const inner = document.querySelector(".nav-inner");
  const onScroll = () => inner.classList.toggle("scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();

// ===== Contadores animados (StatsBand) =====
(function () {
  const stats = document.querySelectorAll(".stat");
  if (!stats.length) return;

  function animar(el) {
    const target = Number(el.dataset.target);
    const suffix = el.dataset.suffix || "";
    const valEl = el.querySelector(".stat-val");
    const sufEl = el.querySelector(".stat-suf");
    const duracion = 1400;
    const inicio = performance.now();

    function tick(now) {
      const p = Math.min((now - inicio) / duracion, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      valEl.textContent = Math.round(eased * target);
      if (p < 1) requestAnimationFrame(tick);
      else sufEl.textContent = suffix;
    }
    requestAnimationFrame(tick);
  }

  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          animar(e.target);
          obs.unobserve(e.target);
        }
      });
    },
    { threshold: 0.35 },
  );
  stats.forEach((s) => obs.observe(s));
})();

// ===== Loop de conversación del hero (Martina Rossi, elenco ficticio) =====
(function () {
  const body = document.getElementById("chat-body");
  const liveTag = document.getElementById("widget-live");
  if (!body) return;

  const guion = [
    { tipo: "nota", texto: "Solicitud de conexión enviada a Martina Rossi" },
    { tipo: "nota", texto: "Martina aceptó la conexión" },
    { tipo: "out", texto: "Hola Martina! Vi que en Consultora Meridiano están sumando gente al equipo de proyectos. ¿Cómo llevan hoy el seguimiento de propuestas?" },
    { tipo: "in", texto: "Hola! La verdad que a mano, se nos escapan cosas jaja" },
    { tipo: "out", texto: "Nos pasa con muchas consultoras. Armamos un diagnóstico corto de 15 min para ver dónde se pierde más tiempo, ¿te sirve esta semana?" },
    { tipo: "in", texto: "Dale, pero antes decime cuánto sale" },
    { tipo: "escalate", texto: "Preguntó precio — esto sí te lo consulta" },
  ];

  let i = 0;
  let timer = null;

  function burbuja(item) {
    const div = document.createElement("div");
    if (item.tipo === "nota") { div.className = "chat-note"; div.textContent = item.texto; }
    else if (item.tipo === "escalate") { div.className = "chat-escalate"; div.textContent = item.texto; }
    else { div.className = "chat-bubble " + (item.tipo === "out" ? "chat-out" : "chat-in"); div.textContent = item.texto; }
    return div;
  }

  function paso() {
    if (i >= guion.length) {
      body.innerHTML = "";
      liveTag.innerHTML = '<span class="live-dot"></span>Sin intervención humana';
      i = 0;
      timer = setTimeout(paso, 900);
      return;
    }
    const item = guion[i];
    body.appendChild(burbuja(item));
    while (body.children.length > 5) body.removeChild(body.firstChild);
    body.scrollTop = body.scrollHeight;

    if (item.tipo === "escalate") {
      liveTag.innerHTML = '<span class="live-dot" style="background:#f2b84b;box-shadow:0 0 0 3px rgba(242,184,75,0.2)"></span>Escala a un humano';
    }

    i++;
    const espera = item.tipo === "nota" ? 1400 : item.tipo === "escalate" ? 2600 : 1900;
    timer = setTimeout(paso, espera);
  }

  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducido) {
    guion.forEach((item) => body.appendChild(burbuja(item)));
  } else {
    paso();
  }
})();

// ===== Tabs del recorrido por la app =====
(function () {
  const tabs = document.querySelectorAll(".tour-tab");
  const panels = document.querySelectorAll(".tour-panel");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      panels.forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      document.querySelector(`.tour-panel[data-panel="${tab.dataset.tab}"]`).classList.add("active");
    });
  });
})();

// ===== Fondo de partículas — puerto directo de components/FondoParticulas.tsx =====
(function () {
  const canvas = document.getElementById("particulas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const AZUL = "15, 158, 142";
  const INTENSIDAD = 1;
  const REPULSION_RADIO = 260;
  const REPULSION_FUERZA = 9;
  const RETORNO = 0.05;
  const AMORTIGUACION = 0.85;

  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conPuntero = !reducido && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  let ancho = 0, alto = 0, particulas = [], raf = 0;
  let mouseX = null, mouseY = null;

  function crear() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = window.innerWidth;
    alto = window.innerHeight;
    canvas.width = ancho * dpr;
    canvas.height = alto * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cantidad = Math.min(Math.round((ancho * alto) / 11000), 96);
    particulas = Array.from({ length: cantidad }, () => {
      const z = 0.4 + Math.random() * 0.6;
      const velocidad = (0.055 + Math.random() * 0.09) * z;
      const angulo = Math.random() * Math.PI * 2;
      return {
        x: Math.random() * ancho,
        y: Math.random() * alto,
        vx: Math.cos(angulo) * velocidad,
        vy: Math.sin(angulo) * velocidad,
        r: (1.5 + Math.random() * 2.1) * z,
        z,
        ox: 0, oy: 0, ovx: 0, ovy: 0,
      };
    });
  }

  const px = (p) => p.x + p.ox;
  const py = (p) => p.y + p.oy;

  function dibujar() {
    ctx.clearRect(0, 0, ancho, alto);
    const MAX = 168;
    for (let i = 0; i < particulas.length; i++) {
      for (let j = i + 1; j < particulas.length; j++) {
        const a = particulas[i], b = particulas[j];
        const dx = px(a) - px(b), dy = py(a) - py(b);
        const d2 = dx * dx + dy * dy;
        if (d2 > MAX * MAX) continue;
        const d = Math.sqrt(d2);
        const alfa = (1 - d / MAX) * 0.62 * INTENSIDAD * Math.min(a.z, b.z);
        ctx.strokeStyle = `rgba(${AZUL}, ${alfa})`;
        ctx.lineWidth = 1.4 * Math.min(a.z, b.z) + 0.4;
        ctx.beginPath();
        ctx.moveTo(px(a), py(a));
        ctx.lineTo(px(b), py(b));
        ctx.stroke();
      }
    }
    for (const p of particulas) {
      ctx.fillStyle = `rgba(${AZUL}, ${0.1 * p.z * INTENSIDAD})`;
      ctx.beginPath();
      ctx.arc(px(p), py(p), p.r * 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${AZUL}, ${Math.min(0.22 + p.z * 0.72 * INTENSIDAD, 0.95)})`;
      ctx.beginPath();
      ctx.arc(px(p), py(p), p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function animar() {
    for (const p of particulas) {
      p.x += p.vx;
      p.y += p.vy;
      const m = 12;
      if (p.x < -m) p.x = ancho + m;
      if (p.x > ancho + m) p.x = -m;
      if (p.y < -m) p.y = alto + m;
      if (p.y > alto + m) p.y = -m;

      if (mouseX !== null && mouseY !== null && REPULSION_RADIO > 0) {
        const dx = px(p) - mouseX, dy = py(p) - mouseY;
        const d2 = dx * dx + dy * dy;
        if (d2 < REPULSION_RADIO * REPULSION_RADIO) {
          const d = Math.sqrt(d2) || 0.001;
          const caida = 1 - d / REPULSION_RADIO;
          const fuerza = caida * caida * REPULSION_FUERZA * p.z;
          p.ovx += (dx / d) * fuerza;
          p.ovy += (dy / d) * fuerza;
        }
      }
      p.ovx = (p.ovx - p.ox * RETORNO) * AMORTIGUACION;
      p.ovy = (p.ovy - p.oy * RETORNO) * AMORTIGUACION;
      p.ox += p.ovx;
      p.oy += p.ovy;
    }
    dibujar();
    raf = requestAnimationFrame(animar);
  }

  function arrancar() {
    cancelAnimationFrame(raf);
    if (reducido) dibujar();
    else raf = requestAnimationFrame(animar);
  }

  crear();
  arrancar();

  window.addEventListener("resize", () => { crear(); arrancar(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else arrancar();
  });
  if (conPuntero) {
    window.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      const fuera = x < 0 || y < 0 || x > rect.width || y > rect.height;
      mouseX = fuera ? null : x;
      mouseY = fuera ? null : y;
    }, { passive: true });
    document.addEventListener("mouseleave", () => { mouseX = null; mouseY = null; });
  }
})();
