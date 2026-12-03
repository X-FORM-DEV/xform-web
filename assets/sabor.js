// X.FORM · Sabor: cifras que cuentan, cursor de arquitecto, luz que sigue al mouse, botones
// magnéticos, banda de palabras que corre con el scroll, barra de avance y hora de Bogotá.
// Todo respeta «reducir movimiento» y en pantallas táctiles se apaga lo que depende del mouse.
(function(){
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fino = matchMedia("(pointer: fine)").matches;
  const raiz = document.documentElement;

  // ---------- cifras que cuentan al aparecer ----------
  const cifras = [...document.querySelectorAll(".facts b, .kpis b")];
  function nodoTexto(el){ for (const n of el.childNodes) if (n.nodeType === 3 && /\d/.test(n.nodeValue)) return n; return null; }
  function cuenta(el){
    const n = nodoTexto(el); if (!n) return;
    const orig = n.nodeValue, m = orig.match(/([\d.,]+)/); if (!m) return;
    const fin = parseFloat(m[1].replace(/\./g, "").replace(",", ".")), miles = m[1].includes(".") || fin >= 1000;
    if (quieto || !fin) return;
    const t0 = performance.now(), T = 1600;
    (function paso(t){
      const k = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - k, 4), v = Math.round(fin * e);
      n.nodeValue = k < 1 ? orig.replace(m[1], miles ? v.toLocaleString("es-CO") : String(v)) : orig;
      if (k < 1) requestAnimationFrame(paso);
    })(t0);
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { cuenta(e.target); io.unobserve(e.target); } }), { threshold: .6 });
    cifras.forEach(c => io.observe(c));
  }

  // ---------- plano de La firma: se dibuja trazo a trazo con el scroll ----------
  // Cada trazo lleva su turno (data-o, de 1 a 10): ejes, lindero, muros, ventanas, puertas,
  // mobiliario, cotas y al final los nombres de los espacios. Sin JavaScript queda dibujado entero.
  const plano = document.querySelector("[data-plano]");
  if (plano) {
    const piezas = [...plano.querySelectorAll("[data-o]")].map(el => ({ el, o: +el.dataset.o, tx: el.tagName === "text" }));
    const N = 10, DUR = .22;
    let ultimo = -1;
    function dibuja(){
      const r = plano.getBoundingClientRect(), vh = innerHeight;
      // empieza cuando el plano asoma por abajo y termina cuando llega a la mitad de la pantalla
      const p = quieto ? 1 : Math.max(0, Math.min(1, (vh * 1.05 - r.top) / (vh * .62 + r.height * .35)));
      if (Math.abs(p - ultimo) < .002) return; ultimo = p;
      piezas.forEach(({ el, o, tx }) => {
        const ini = (o - 1) / N * (1 - DUR), k = Math.max(0, Math.min(1, (p - ini) / DUR));
        if (tx) el.style.setProperty("--a", k); else el.style.setProperty("--d", 1 - k);
      });
    }
    addEventListener("scroll", dibuja, { passive: true }); addEventListener("resize", dibuja); dibuja();
  }

  // ---------- Proceso: del terreno a la obra. Cada fase entra con un barrido y una línea lima ----------
  const pista = document.getElementById("procPista");
  if (pista) {
    const imgs = [...pista.querySelectorAll(".pf")], tabs = [...pista.querySelectorAll(".ptab")], lin = [...pista.querySelectorAll(".pl")];
    const scan = pista.querySelector(".proc-scan"), N = imgs.length;
    let actual = 0;
    const marca = n => {
      if (n === actual) return; actual = n;
      tabs.forEach(t => { const on = +t.dataset.f === n; t.classList.toggle("on", on); t.setAttribute("aria-pressed", on); });
      lin.forEach(l => l.classList.toggle("on", +l.dataset.f === n));
    };
    const pinta = t => { // t va de 0 a N-1
      for (let k = 1; k < N; k++) {
        const r = Math.max(0, Math.min(1, t - (k - 1)));
        const im = imgs[k];
        im.style.clipPath = r <= 0 ? "inset(0 100% 0 0)" : r >= 1 ? "none" : "inset(0 " + ((1 - r) * 100).toFixed(2) + "% 0 0)";
        im.style.transform = "scale(" + (1.04 - .04 * r).toFixed(4) + ")";
      }
      const k = Math.min(N - 1, Math.floor(t)), r = t - k;
      if (scan) {
        const vivo = k < N - 1 && r > .02 && r < .98;
        scan.style.opacity = vivo ? 1 : 0;
        if (vivo) scan.style.left = (r * 100).toFixed(2) + "%";
      }
      tabs.forEach((tb, i) => tb.style.setProperty("--p", Math.max(0, Math.min(1, t - i + 1)).toFixed(3)));
      marca(Math.min(N, Math.floor(t + .5) + 1));
    };
    const progreso = () => {
      const r = pista.getBoundingClientRect(), largo = r.height - innerHeight;
      return largo > 0 ? Math.max(0, Math.min(1, -r.top / largo)) : 0;
    };
    const anima = () => pinta(progreso() * (N - 1) * 1.08 - .04);
    if (quieto) {
      const fija = n => { imgs.forEach((im, i) => { im.style.clipPath = i < n ? "none" : "inset(0 100% 0 0)"; im.style.transform = "none"; }); actual = 0; marca(n); };
      tabs.forEach(t => t.addEventListener("click", () => fija(+t.dataset.f))); fija(1);
    } else {
      let pend = false;
      addEventListener("scroll", () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; anima(); }); } }, { passive: true });
      addEventListener("resize", anima); anima();
      tabs.forEach(t => t.addEventListener("click", () => {
        const n = +t.dataset.f, largo = pista.offsetHeight - innerHeight;
        const objetivo = pista.getBoundingClientRect().top + scrollY + largo * Math.min(1, (n - 1 + .04) / ((N - 1) * 1.08));
        scrollTo({ top: objetivo, behavior: "smooth" });
      }));
    }
  }

  // ---------- clientes y aliados: si existe el logo en assets/logos, reemplaza el nombre ----------
  document.querySelectorAll(".al[data-logo]").forEach(el => {
    const id = el.dataset.logo, nombre = el.textContent;
    const prueba = ext => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = "assets/logos/" + id + "." + ext; });
    prueba("svg").catch(() => prueba("png")).then(im => {
      document.querySelectorAll('.al[data-logo="' + id + '"]').forEach(e => { const c = im.cloneNode(); c.alt = nombre; c.decoding = "async"; e.textContent = ""; e.appendChild(c); });
    }).catch(() => {});
  });

  // ---------- fotos de proyectos y fases: escalonadas ----------
  document.querySelectorAll(".cards .card").forEach((c, i) => c.style.setProperty("--d", (i % 3) * 0.12 + "s"));
  document.querySelectorAll(".fases .fase").forEach((c, i) => c.style.setProperty("--d", i * 0.22 + "s"));
  document.querySelectorAll(".srv article").forEach((c, i) => c.style.setProperty("--d", i * 0.1 + "s"));

  // ---------- barra de avance en el menú ----------
  const barra = document.createElement("i"); barra.className = "avance"; barra.setAttribute("aria-hidden", "true");
  const hd = document.getElementById("top"); if (hd) hd.appendChild(barra);
  let ultimoY = scrollY, vel = 0;
  function alScroll(){
    const max = raiz.scrollHeight - innerHeight;
    barra.style.transform = "scaleX(" + (max > 0 ? scrollY / max : 0) + ")";
  }
  addEventListener("scroll", alScroll, { passive: true }); alScroll();

  // ---------- banda de palabras: corre sola y acelera con el scroll ----------
  const banda = document.querySelector(".banda-pista");
  if (banda && !quieto) {
    let x = 0, vis = true;
    new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(banda);
    (function anda(){
      vel += ((scrollY - ultimoY) - vel) * .1; ultimoY = scrollY;
      if (vis) {
        x -= .45 + Math.abs(vel) * .35;
        const w = banda.scrollWidth / 2; if (-x > w) x += w;
        banda.style.transform = "translate3d(" + x + "px,0,0) skewX(" + Math.max(-8, Math.min(8, -vel * .25)) + "deg)";
      }
      requestAnimationFrame(anda);
    })();
  }

  // ---------- hora de Bogotá en Hablemos ----------
  const reloj = document.getElementById("hora");
  if (reloj) {
    const pon = () => { try { reloj.textContent = new Intl.DateTimeFormat("es-CO", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Bogota" }).format(new Date()); } catch (e) {} };
    pon(); setInterval(pon, 20000);
  }

  if (!fino || quieto) return;

  // ---------- cursor de arquitecto ----------
  const punto = document.createElement("div"), aro = document.createElement("div");
  punto.className = "cur-punto"; aro.className = "cur-aro"; aro.innerHTML = "<span></span>";
  [punto, aro].forEach(e => { e.setAttribute("aria-hidden", "true"); document.body.appendChild(e); });
  raiz.classList.add("con-cursor");
  let mx = innerWidth / 2, my = innerHeight / 2, ax = mx, ay = my;
  addEventListener("pointermove", e => {
    mx = e.clientX; my = e.clientY;
    punto.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
    const t = e.target.closest ? e.target : null;
    const card = t && t.closest(".card"), vista = t && t.closest("#mvVista"), enlace = t && t.closest("a,button,label,input");
    aro.classList.toggle("ver", !!card); aro.classList.toggle("girar", !!vista && !card); aro.classList.toggle("link", !!enlace && !card && !vista);
    aro.firstChild.textContent = card ? (raiz.lang === "en" ? "VIEW" : "VER") : vista ? (raiz.lang === "en" ? "DRAG" : "GIRA") : "";
    const claro = t && t.closest(".light,.white,dialog.ficha");
    aro.classList.toggle("claro", !!claro); punto.classList.toggle("claro", !!claro);
  }, { passive: true });
  document.addEventListener("pointerleave", () => { aro.style.opacity = punto.style.opacity = 0; });
  document.addEventListener("pointerenter", () => { aro.style.opacity = punto.style.opacity = ""; });
  (function sigue(){ ax += (mx - ax) * .18; ay += (my - ay) * .18; aro.style.transform = "translate3d(" + ax + "px," + ay + "px,0)"; requestAnimationFrame(sigue); })();

  // ---------- luz que sigue al mouse en los servicios ----------
  document.querySelectorAll(".srv article").forEach(a => {
    a.addEventListener("pointermove", e => {
      const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      a.style.setProperty("--mx", x * 100 + "%"); a.style.setProperty("--my", y * 100 + "%");
      a.style.transform = "perspective(900px) rotateX(" + ((.5 - y) * 4) + "deg) rotateY(" + ((x - .5) * 5) + "deg)";
    });
    a.addEventListener("pointerleave", () => { a.style.transform = ""; });
  });

  // ---------- botones magnéticos ----------
  document.querySelectorAll(".btn, nav.menu a.cta, .mv-cta").forEach(b => {
    b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); b.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * .18 + "px," + (e.clientY - r.top - r.height / 2) * .28 + "px)"; });
    b.addEventListener("pointerleave", () => { b.style.transform = ""; });
  });
})();
