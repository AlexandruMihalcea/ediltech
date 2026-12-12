/* ==========================================================
   DATI AZIENDA — unico posto da modificare.
   I campi "DA_COMPLETARE" restano evidenziati in giallo nel sito
   finché non vengono sostituiti.
   ========================================================== */
const SITE = {
  nome: "EdilTech",
  ragioneSociale: "EdilTech S.r.l.s.",
  piva: "03219900598",
  referente: "Adriano",
  sede: "Piazza Bruno Bozzi 9, 04100 Latina (LT)",
  zona: "Latina e provincia · Lazio",
  telefono: "+39 347 114 6745",
  telefonoHref: "+393471146745",
  whatsapp: "393471146745",              // confermato da Alex 24/11
  email: "ediltechsrls@hotmail.com",
  orari: "Lunedì–Venerdì 8:00–18:00",
};

const NAV = [
  ["index.html", "Home"],
  ["infissi-pvc.html", "Infissi PVC"],
  ["portoni-blindati.html", "Portoni blindati"],
  ["ristrutturazioni.html", "Ristrutturazioni"],
  ["sostenibilita.html", "Sostenibilità"],
  ["contatti.html", "Contatti"],
];

const isTodo = (v) => !v || v.startsWith("DA_COMPLETARE");
const show = (v, fallback = "da completare") =>
  isTodo(v) ? `<span class="todo">${fallback}</span>` : v;

const logo = `
  <a class="logo" href="index.html" aria-label="EdilTech S.r.l.s. — home">
    <svg class="logo-icon" viewBox="5 4 49 56" fill="none" stroke="#5fa346" stroke-width="3.4" stroke-linecap="square" aria-hidden="true"><path d="M15.5 33V57H9V29.5H22.5V57H29.5V14.5H15.5V25"/><path d="M29.5 22H43V57H50V7H36.5V18"/></svg>
    <span class="logo-text"><span class="logo-word">EDILTECH</span><span class="logo-tag">EDILIZIA ECOSOSTENIBILE</span></span>
  </a>`;

function renderHeader() {
  const here = location.pathname.split("/").pop() || "index.html";
  const links = NAV.map(([href, label]) =>
    `<li><a href="${href}"${href === here ? ' aria-current="page"' : ""}>${label}</a></li>`).join("");
  document.getElementById("site-header").outerHTML = `
  <header class="site-header">
    <nav class="nav wrap" aria-label="Principale">
      ${logo}
      <ul class="nav-links" id="nav-links">${links}</ul>
      <a class="btn btn-primary btn-sm nav-cta" href="preventivo.html">Calcola preventivo</a>
      <button class="menu-btn" aria-label="Apri menu" aria-expanded="false" aria-controls="nav-links">
        <span></span><span></span><span></span>
      </button>
    </nav>
  </header>`;
  const btn = document.querySelector(".menu-btn");
  const list = document.getElementById("nav-links");
  btn.addEventListener("click", () => {
    const open = list.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
  });
}

function renderFooter() {
  const year = new Date().getFullYear();
  document.getElementById("site-footer").outerHTML = `
  <footer class="site-footer">
    <div class="wrap">
      <div class="footer-grid">
        <div>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 0 548 262" class="footer-logo" role="img" aria-label="EdilTech S.r.l.s. — Edilizia ecosostenibile">
            <g transform="translate(208.7 -1.5) scale(2.1)" fill="none" stroke="#8dc47a" stroke-width="3" stroke-linecap="square"><path d="M15.5 33V57H9V29.5H22.5V57H29.5V14.5H15.5V25"/><path d="M29.5 22H43V57H50V7H36.5V18"/></g>
            <path d="M213 61H2V247H14M526 247H538V61H327" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="4"/>
            <text x="270" y="219" text-anchor="middle" textLength="436" lengthAdjust="spacingAndGlyphs" font-family="'Barlow Condensed','Arial Narrow',sans-serif" font-weight="300" font-size="137" fill="#ffffff">EDILTECH</text>
            <text x="270" y="256" text-anchor="middle" textLength="490" lengthAdjust="spacing" font-family="Montserrat,Arial,sans-serif" font-weight="500" font-size="20" fill="#bfe0b3">S.R.L.S. EDILIZIA ECOSOSTENIBILE</text>
          </svg>
          <p>Infissi in PVC, portoni blindati e ristrutturazioni. Case più calde d'inverno, più fresche d'estate, con meno energia.</p>
        </div>
        <div>
          <h4>Servizi</h4>
          <ul>
            <li><a href="infissi-pvc.html">Infissi in PVC</a></li>
            <li><a href="portoni-blindati.html">Portoni blindati</a></li>
            <li><a href="ristrutturazioni.html">Ristrutturazioni</a></li>
            <li><a href="preventivo.html">Preventivo online</a></li>
          </ul>
        </div>
        <div>
          <h4>Contatti</h4>
          <ul>
            <li><a href="tel:${SITE.telefonoHref}">${SITE.referente} · ${SITE.telefono}</a></li>
            <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
            <li>${SITE.sede}</li>
          </ul>
        </div>
      </div>
      <div class="legal">
        <span>© ${year} ${show(SITE.ragioneSociale, "ragione sociale")} · P.IVA ${show(SITE.piva, "P.IVA")}</span>
        <span><a href="privacy.html">Privacy e cookie</a></span>
      </div>
    </div>
  </footer>`;
}

function fillContacts() {
  const links = {
    telefono: () => `<a href="tel:${SITE.telefonoHref}">${SITE.telefono}</a> <small>(${SITE.referente})</small>`,
    email: () => `<a href="mailto:${SITE.email}">${SITE.email}</a>`,
    whatsapp: () => `<a href="https://wa.me/${SITE.whatsapp}" target="_blank" rel="noopener">Scrivici su WhatsApp</a>`,
  };
  document.querySelectorAll("[data-site]").forEach((el) => {
    const k = el.dataset.site;
    el.innerHTML = links[k] && !isTodo(SITE[k]) ? links[k]() : show(SITE[k], k);
  });
}

function reveal() {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) return els.forEach((e) => e.classList.add("in"));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}

renderHeader();
renderFooter();
fillContacts();
reveal();

// Rispetta "riduci movimento": il video resta fermo sul poster.
if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll("video[autoplay]").forEach((v) => { v.removeAttribute("autoplay"); v.pause(); });
}

// Finestra hero: parte al passaggio del cursore. Quando il cursore esce,
// finisce il giro e si ferma chiusa (fotogramma 0). Su touch: parte quando è visibile.
(function heroWindow() {
  const v = document.querySelector(".window-video");
  if (!v || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let wanted = false;
  const OPEN_AT = 0.9; // s: il video inizia con 1 s di finestra ferma, saltiamolo
  const start = () => { wanted = true; if (v.paused && v.currentTime < OPEN_AT) v.currentTime = OPEN_AT; v.play().catch(() => {}); };
  const stop = () => { wanted = false; };            // si ferma a fine giro
  v.addEventListener("ended", () => {
    v.currentTime = 0;                 // a fine giro torna chiusa
    if (wanted) { v.currentTime = OPEN_AT; v.play().catch(() => {}); }
  });
  if (matchMedia("(hover: hover)").matches) {
    const box = v.closest(".window");
    box.addEventListener("mouseenter", start);
    box.addEventListener("mouseleave", stop);
  } else if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.6 }).observe(v);
  }
})();

// Link con #ancora da un'altra pagina (es. "Scheda tecnica completa"): l'header viene
// creato via JS e sposta la pagina, quindi riportiamo la sezione in vista a pagina pronta.
(function scrollToHash() {
  if (!location.hash) return;
  const go = () => {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) el.scrollIntoView({ behavior: "instant", block: "start" });
  };
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  requestAnimationFrame(go);
  window.addEventListener("load", go, { once: true });
})();
