/* ==========================================================
   CALCOLATORE PREVENTIVO — finestre in PVC
   Unico posto dove cambiare prezzo e IVA.
   ========================================================== */
const CONFIG = {
  // Prezzo deciso da Alex/Adriano il 23 nov 2026: €550 al m², IVA esclusa.
  // (Dal preventivo reale si ricavava anche €525/m² + €72 a finestra, più preciso sulle finestre piccole:
  //  per tornare a quel modello basta rimettere prezzoMq: 525 e costoFinestra: 72.)
  prezzoMq: 550,     // € al m² (IVA esclusa)
  costoFinestra: 0,  // € fissi per finestra (IVA esclusa). 0 = solo prezzo al m²
  iva: 0.22,         // 22%
  minimoMq: null,    // es. 1.5 = ogni finestra si conta almeno 1,5 m². null = nessun minimo
  maxCm: 400,        // limite tecnico dei campi
  // Misure per singola anta dalla scheda Salamander flex A (anta standard 1.500 × 2.600 mm).
  // Finestra a 2 ante: larghezza massima = 2 × larghezza anta.
  anta: { maxLarghezza: 150, maxAltezza: 260,
          minLarghezza: null, minAltezza: null },   // MINIME: da inserire quando arriva il dato del fornitore
  // Colori del profilo. supplemento = % aggiunta al totale DOPO l'IVA (0.15 = +15%).
  // Per aggiungere un colore: copia la riga K21 e cambia codice, nome, immagine.
  colori: [
    { codice: "BIANCO", nome: "Bianco", supplemento: 0, swatch: "#f4f5f2" },
    { codice: "K21", nome: "Effetto legno", supplemento: 0.15, img: "assets/media/colori/k21.jpg" },
    { codice: "K35", nome: "Bianco legnato", supplemento: 0.15, img: "assets/media/colori/k35.jpg" },
    { codice: "K43", nome: "Legno grigio", supplemento: 0.15, img: "assets/media/colori/k43.jpg" },   // nome provvisorio: da confermare
    { codice: "K51", nome: "Legno dorato", supplemento: 0.15, img: "assets/media/colori/k51.jpg" },   // nome provvisorio: da confermare
  ],
};
let colore = CONFIG.colori[0];

/* ==========================================================
   CONTATORE UTILIZZI — anonimo, senza cookie, senza dati personali.
   Invia a un Google Sheet (Apps Script) solo: evento, n. finestre, m², totale.
   Incolla qui l'URL della Web App (vedi adrian-materiali/contatore/ISTRUZIONI.md).
   Vuoto = contatore spento.
   ========================================================== */
const TRACKER_URL = "";
const TRACK_LOCAL = new URLSearchParams(location.search).has("track"); // su localhost conta solo con ?track
const SESSION = Math.random().toString(36).slice(2, 10);              // id della singola visita (non salvato)
const sent = new Set();

function track(evento, t) {
  if (!TRACKER_URL) return;
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (local && !TRACK_LOCAL) return;
  const body = JSON.stringify({
    evento,
    finestre: t ? t.pezzi : 0,
    mq: t ? Math.round(t.mq * 100) / 100 : 0,
    totale: t ? t.totale : 0,
    colore: colore.codice,
    sessione: SESSION,
    dispositivo: matchMedia("(hover: hover)").matches ? "computer" : "telefono",
  });
  try {
    fetch(TRACKER_URL, { method: "POST", mode: "no-cors", keepalive: true,
      headers: { "Content-Type": "text/plain;charset=utf-8" }, body });
  } catch (_) { /* il contatore non deve mai bloccare il calcolatore */ }
}

// "calcolo" = una visita in cui l'utente ha inserito misure valide (una volta per visita,
// dopo 2,5 s che ha smesso di scrivere: non contiamo ogni tasto premuto).
let calcTimer;
function trackCalcolo(t) {
  if (sent.has("calcolo") || !userTyped || t.pezzi === 0) return;
  clearTimeout(calcTimer);
  calcTimer = setTimeout(() => { if (!sent.has("calcolo")) { sent.add("calcolo"); track("calcolo", compute(readRows())); } }, 2500);
}
let userTyped = false;

// Formato italiano fisso (1.506,46) — Intl salta il punto sotto i 10.000 in alcuni browser.
const it = (x) => {
  const [int, dec] = Math.abs(x).toFixed(2).split(".");
  return (x < 0 ? "-" : "") + int.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + dec;
};
const eur = { format: (x) => `€ ${it(x)}` };
const num = { format: it };
const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;

const rowsEl = document.getElementById("rows");
const tpl = document.getElementById("row-template");
let counter = 0;

function addRow(h = "", l = "", q = 1) {
  counter++;
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.querySelectorAll(".field input").forEach((inp) => {
    inp.id = `${inp.name}-${counter}`;
    inp.previousElementSibling.htmlFor = inp.id;
  });
  node.querySelectorAll(".ante-toggle input").forEach((inp) => { inp.name = `ante-${counter}`; });
  const activate = () => { activeRow = node; drawPreview(); };
  node.addEventListener("focusin", activate);
  node.addEventListener("click", activate);
  node.querySelector('[name="altezza"]').value = h;
  node.querySelector('[name="larghezza"]').value = l;
  node.querySelector('[name="quantita"]').value = q;
  node.querySelector(".remove-row").addEventListener("click", () => {
    if (rowsEl.children.length > 1) { node.remove(); if (activeRow === node) activeRow = rowsEl.lastElementChild; update(); }
  });
  node.addEventListener("input", () => { userTyped = true; activeRow = node; update(); });
  node.addEventListener("change", () => { activeRow = node; update(); });
  rowsEl.appendChild(node);
  activeRow = node;
  update();
}

function readRows() {
  return [...rowsEl.children].map((row, i) => {
    const h = parseFloat(row.querySelector('[name="altezza"]').value.replace(",", "."));
    const l = parseFloat(row.querySelector('[name="larghezza"]').value.replace(",", "."));
    const q = parseInt(row.querySelector('[name="quantita"]').value, 10);
    const ante = parseInt((row.querySelector(".ante-toggle input:checked") || {}).value || "2", 10);
    const A = CONFIG.anta;
    let warn = "";
    if (h > 0 && l > 0) {
      const maxL = A.maxLarghezza * ante;
      if (l > maxL || h > A.maxAltezza)
        warn = `Oltre la misura massima per ${ante === 1 ? "1 anta" : "2 ante"} (${maxL} × ${A.maxAltezza} cm)` +
               (ante === 1 && l > A.maxLarghezza && l <= A.maxLarghezza * 2 && h <= A.maxAltezza ? ": prova con 2 ante." : ": contattaci per una soluzione su misura.");
      else if ((A.minLarghezza && l < A.minLarghezza * ante) || (A.minAltezza && h < A.minAltezza))
        warn = `Sotto la misura minima (${A.minLarghezza * ante || "–"} × ${A.minAltezza || "–"} cm).`;
    }
    const ok = h > 0 && l > 0 && q > 0 && !warn;
    let mq = ok ? (h * l) / 10000 : 0;
    if (ok && CONFIG.minimoMq) mq = Math.max(mq, CONFIG.minimoMq);
    const unit = ok ? round2(mq * CONFIG.prezzoMq + CONFIG.costoFinestra) : 0;   // prezzo a finestra, IVA esclusa
    return { row, i, h, l, q, ante, ok, warn, mq, mqTot: ok ? mq * q : 0, unit, importo: ok ? round2(unit * q) : 0 };
  });
}

function compute(rows) {
  const mq = rows.reduce((s, r) => s + r.mqTot, 0);
  const pezzi = rows.reduce((s, r) => s + (r.ok ? r.q : 0), 0);
  const imponibile = round2(rows.reduce((s, r) => s + r.importo, 0));   // somma delle righe: PDF e sito coincidono
  const iva = round2(imponibile * CONFIG.iva);
  const supplemento = round2((imponibile + iva) * colore.supplemento);   // colore: % sul totale dopo IVA
  return { mq, imponibile, iva, supplemento, colore, totale: round2(imponibile + iva + supplemento), pezzi };
}

function update() {
  const rows = readRows();
  rows.forEach((r) => {
    r.row.querySelector(".row-num").textContent = `Finestra ${r.i + 1}`;
    r.row.querySelector(".row-mq").textContent = r.ok ? `${num.format(r.mqTot)} m²` : "";
    const w = r.row.querySelector(".row-warn"); w.textContent = r.warn; w.hidden = !r.warn;
  });
  const t = compute(rows);
  document.getElementById("out-pezzi").textContent = t.pezzi;
  document.getElementById("out-mq").textContent = `${num.format(t.mq)} m²`;
  document.getElementById("out-imponibile").textContent = eur.format(t.imponibile);
  document.getElementById("out-iva").textContent = eur.format(t.iva);
  const lc = document.getElementById("line-colore");
  lc.hidden = !t.supplemento;
  document.getElementById("lbl-colore").textContent = `Colore ${colore.codice} (+${Math.round(colore.supplemento * 100)}%)`;
  document.getElementById("out-colore").textContent = eur.format(t.supplemento);
  document.getElementById("out-totale").textContent = eur.format(t.totale);
  updateLinks(rows, t);
  trackCalcolo(t);
  drawPreview(rows);
}

/* ==========================================================
   ANTEPRIMA IN SCALA della finestra attiva (quella che si sta modificando):
   proporzioni reali, quote, 1 o 2 ante, colore del telaio.
   ========================================================== */
let activeRow = null;
const anteLabel = (n) => (n === 1 ? "1 anta" : "2 ante");
function drawPreview(rows = readRows()) {
  const svg = document.getElementById("pv-svg");
  if (!svg) return;
  const r = rows.find((x) => x.row === activeRow) || rows[0];
  if (!r) return;
  document.getElementById("pv-title").textContent = `Finestra ${r.i + 1}`;
  const nomeColore = colore.codice === "BIANCO" ? "Bianco" : `${colore.codice} ${colore.nome}`;
  document.getElementById("pv-sub").textContent = `${anteLabel(r.ante)} · ${nomeColore}${r.q > 1 ? ` · ${r.q} pezzi` : ""}${r.warn ? " · fuori misura" : ""}`;
  if (!(r.h > 0 && r.l > 0)) {
    svg.innerHTML = `<text x="220" y="150" text-anchor="middle" class="pv-empty">Inserisci altezza e larghezza</text>`;
    return;
  }
  const L = Math.min(r.l, CONFIG.maxCm), H = Math.min(r.h, CONFIG.maxCm);
  const s = Math.min(280 / L, 215 / H);                 // cm → px, in scala
  const w = L * s, h = H * s;
  const x0 = 40 + (370 - w) / 2, y0 = 20 + (220 - h) / 2;
  const ft = Math.max(5, 6.5 * s);                      // telaio fisso ~6,5 cm
  const sf = Math.max(5, 7.5 * s);                      // anta ~7,5 cm
  const fill = colore.img ? "url(#pv-tex)" : "#f7f8f5";
  const edge = colore.img ? "rgba(0,0,0,.35)" : "#9aa49a";
  const ox = x0 + ft, oy = y0 + ft, ow = w - 2 * ft, oh = h - 2 * ft;   // vano interno
  const n = r.ante, gap = 1.5;
  let sashes = "";
  for (let k = 0; k < n; k++) {
    const sw = (ow - gap * (n - 1)) / n, sx = ox + k * (sw + gap);
    const gx = sx + sf, gy = oy + sf, gw = Math.max(sw - 2 * sf, 2), gh = Math.max(oh - 2 * sf, 2);
    // simbolo anta-ribalta: tratteggio dalla cerniera alla maniglia
    const hingeLeft = n === 1 ? true : k === 0;
    const hx = hingeLeft ? gx : gx + gw, mx = hingeLeft ? gx + gw : gx;
    sashes += `
      <rect x="${sx}" y="${oy}" width="${sw}" height="${oh}" fill="${fill}" stroke="${edge}" stroke-width="1"/>
      <rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" fill="url(#pv-glass)" stroke="${edge}" stroke-width="1"/>
      <path d="M${hx} ${gy} L${mx} ${gy + gh / 2} L${hx} ${gy + gh} M${gx} ${gy + gh} L${gx + gw / 2} ${gy} L${gx + gw} ${gy + gh}" fill="none" stroke="#5b8fb0" stroke-width=".8" stroke-dasharray="4 4" opacity=".45"/>`;
    if ((n === 1) || k === 0) {                         // maniglia sul lato di chiusura
      const hxm = (n === 1 ? sx + sw - sf / 2 : sx + sw - sf / 2) - 2;
      sashes += `<rect x="${hxm}" y="${oy + oh / 2 - 9}" width="4" height="18" rx="2" fill="#d9dcdf" stroke="#7d868f" stroke-width=".8"/>`;
    }
  }
  const dimX = x0 - 18, dimY = y0 + h + 18;
  svg.innerHTML = `
    <defs>
      <linearGradient id="pv-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#d8ecf5"/><stop offset=".55" stop-color="#bcdcea"/><stop offset="1" stop-color="#a9d0e2"/>
      </linearGradient>
      ${colore.img ? `<pattern id="pv-tex" patternUnits="userSpaceOnUse" width="70" height="70"><image href="${colore.img}" width="70" height="70" preserveAspectRatio="xMidYMid slice"/></pattern>` : ""}
    </defs>
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${fill}" stroke="${edge}" stroke-width="1.2"/>
    <rect x="${ox}" y="${oy}" width="${ow}" height="${oh}" fill="#eef1ec"/>
    ${sashes}
    <g class="pv-dim">
      <path d="M${dimX} ${y0} V${y0 + h} M${dimX - 5} ${y0} H${dimX + 5} M${dimX - 5} ${y0 + h} H${dimX + 5}"/>
      <path d="M${x0} ${dimY} H${x0 + w} M${x0} ${dimY - 5} V${dimY + 5} M${x0 + w} ${dimY - 5} V${dimY + 5}"/>
    </g>
    <rect x="${dimX - 12}" y="${y0 + h / 2 - 38}" width="24" height="76" fill="#f3f6f1"/>
    <text class="pv-label" transform="translate(${dimX} ${y0 + h / 2}) rotate(-90)" text-anchor="middle" dominant-baseline="central">${num.format(H).replace(",00", "")} cm</text>
    <rect x="${x0 + w / 2 - 40}" y="${dimY - 12}" width="80" height="24" fill="#f3f6f1"/>
    <text class="pv-label" x="${x0 + w / 2}" y="${dimY}" text-anchor="middle" dominant-baseline="central">${num.format(L).replace(",00", "")} cm</text>`;
}

function summary(rows, t) {
  const lines = rows.filter((r) => r.ok).map((r) =>
    `• Finestra ${r.i + 1} (${anteLabel(r.ante)}): ${r.l} × ${r.h} cm (L × H), quantità ${r.q} (${num.format(r.mqTot)} m²)`);
  return [
    "Buongiorno, ho calcolato un preventivo indicativo sul vostro sito:",
    ...lines,
    `Totale superficie: ${num.format(t.mq)} m²`,
    `Colore: ${colore.codice === "BIANCO" ? "Bianco" : `${colore.codice} (${colore.nome})`}`,
    `Totale indicativo IVA inclusa: ${eur.format(t.totale)}`,
    "Vorrei fissare un sopralluogo. Grazie!",
  ].join("\n");
}

function updateLinks(rows, t) {
  const text = summary(rows, t);
  const wa = document.getElementById("send-wa");
  const mail = document.getElementById("send-mail");
  const ready = t.pezzi > 0;
  if (SITE.whatsapp) {
    wa.href = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
    wa.hidden = false;
  } else {
    wa.hidden = true;
  }
  mail.href = isTodo(SITE.email) ? "contatti.html"
    : `mailto:${SITE.email}?subject=${encodeURIComponent("Richiesta preventivo finestre")}&body=${encodeURIComponent(text)}`;
  [wa, mail, document.getElementById("download-pdf")].forEach((a) => a.classList.toggle("disabled", !ready));
}

document.getElementById("add-row").addEventListener("click", () => addRow());

// Selettore colore
(function renderColors() {
  const box = document.getElementById("colors");
  CONFIG.colori.forEach((c, i) => {
    const id = `col-${c.codice}`;
    const extra = c.supplemento ? `+${Math.round(c.supplemento * 100)}%` : "incluso";
    box.insertAdjacentHTML("beforeend", `
      <label class="color-opt" for="${id}">
        <input type="radio" name="colore" id="${id}" value="${c.codice}" ${i === 0 ? "checked" : ""}>
        <span class="color-swatch" style="${c.img ? `background-image:url('${c.img}')` : `background:${c.swatch}`}"></span>
        <span class="color-name">${c.codice === "BIANCO" ? c.nome : c.codice}<small>${c.codice === "BIANCO" ? "Standard" : c.nome}</small><em>${extra}</em></span>
      </label>`);
  });
  box.addEventListener("change", (e) => {
    colore = CONFIG.colori.find((c) => c.codice === e.target.value) || CONFIG.colori[0];
    userTyped = true; update();
  });
})();

/* ==========================================================
   PREVENTIVO IN PDF — tutto nel browser, nessun dato inviato.
   jsPDF (MIT) è salvato nel sito e caricato solo al primo clic.
   ========================================================== */
let jspdfLoading;
function loadJsPDF() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  return (jspdfLoading ||= new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = "assets/vendor/jspdf.umd.min.js";
    s.onload = () => ok(window.jspdf); s.onerror = ko;
    document.head.appendChild(s);
  }));
}
async function dataURL(src) {
  const blob = await (await fetch(src)).blob();
  return new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });
}

async function buildPDF() {
  const all = readRows(); const rows = all.filter((r) => r.ok);
  if (!rows.length) return null;
  const t = compute(all);
  const { jsPDF } = await loadJsPDF();
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, M = 18;
  const GREEN = [46, 138, 28], DEEP = [15, 69, 7], INK = [17, 21, 17], SOFT = [92, 100, 92], LINE = [222, 228, 220], TINT = [240, 246, 237];
  const now = new Date(), p2 = (n) => String(n).padStart(2, "0");
  const numero = `PV-${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}-${p2(now.getHours())}${p2(now.getMinutes())}`;
  const data = `${p2(now.getDate())}/${p2(now.getMonth() + 1)}/${now.getFullYear()}`;
  const E = (x) => eur.format(x), N = (x) => num.format(x);

  // Intestazione
  doc.addImage(await dataURL("assets/media/logo-pdf.png"), "PNG", M, 13, 46, 21);
  doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(...INK);
  doc.text(SITE.ragioneSociale, W - M, 17, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...SOFT);
  [`P.IVA ${SITE.piva}`, SITE.sede, `Tel. ${SITE.telefono} (${SITE.referente})`, SITE.email]
    .forEach((l, i) => doc.text(l, W - M, 22.5 + i * 4.3, { align: "right" }));
  doc.setFillColor(...GREEN); doc.rect(M, 41, W - 2 * M, 0.9, "F");

  // Titolo
  doc.setFont("helvetica", "bold"); doc.setFontSize(19); doc.setTextColor(...INK);
  doc.text("Preventivo indicativo", M, 54);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor(...SOFT);
  doc.text("Fornitura e posa di finestre in PVC \u2014 sistema Salamander flex A", M, 60.5);
  doc.setFontSize(9.5); doc.setTextColor(...INK);
  doc.text(`N. ${numero}`, W - M, 54, { align: "right" });
  doc.text(`Data: ${data}`, W - M, 60.5, { align: "right" });
  doc.setFontSize(9.5); doc.setTextColor(...SOFT);
  doc.text(`Colore del profilo: ${colore.codice === "BIANCO" ? "Bianco" : `${colore.codice} \u2014 ${colore.nome}`}`, M, 66);

  // Tabella
  const cols = [
    { h: "#", x: M + 2, a: "left" },
    { h: "Misure (L \u00d7 H)", x: M + 10, a: "left" },
    { h: "m\u00b2 cad.", x: M + 76, a: "right" },
    { h: "Q.t\u00e0", x: M + 92, a: "right" },
    { h: "m\u00b2 tot.", x: M + 112, a: "right" },
    { h: "Prezzo cad.*", x: M + 142, a: "right" },
    { h: "Importo*", x: W - M - 2, a: "right" },
  ];
  let y = 76;
  const header = () => {
    doc.setFillColor(...TINT); doc.rect(M, y - 5.2, W - 2 * M, 8, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.8); doc.setTextColor(...DEEP);
    cols.forEach((c) => doc.text(c.h, c.x, y, { align: c.a }));
    y += 8.5;
  };
  header();
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
  rows.forEach((r, k) => {
    if (y > 250) { doc.addPage(); y = 24; header(); doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); }
    doc.setTextColor(...INK);
    const vals = [String(k + 1), `${anteLabel(r.ante)} ${N(r.l).replace(",00", "")} \u00d7 ${N(r.h).replace(",00", "")} cm`, N(r.mq), String(r.q), N(r.mqTot), E(r.unit), E(r.importo)];
    cols.forEach((c, j) => doc.text(vals[j], c.x, y, { align: c.a }));
    doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, y + 3, W - M, y + 3);
    y += 8.2;
  });

  // Totali
  if (y > 225) { doc.addPage(); y = 24; }
  y += 4;
  const bx = W - M - 82, lx = bx + 5, rx = W - M - 5;
  const line = (label, value, bold) => {
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setTextColor(...INK);
    doc.text(label, lx, y); doc.text(value, rx, y, { align: "right" }); y += 6.5;
  };
  doc.setFontSize(9.8);
  line("Superficie totale", `${N(t.mq)} m\u00b2`);
  line("Imponibile", E(t.imponibile));
  line(`IVA ${Math.round(CONFIG.iva * 100)}%`, E(t.iva));
  if (t.supplemento) line(`Colore ${colore.codice} (+${Math.round(colore.supplemento * 100)}%)`, E(t.supplemento));
  y += 1;
  doc.setFillColor(...GREEN); doc.roundedRect(bx, y - 6, 82, 13, 2, 2, "F");
  doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(10);
  doc.text("Totale IVA inclusa", lx, y + 2.2);
  doc.setFontSize(14); doc.text(E(t.totale), rx, y + 2.6, { align: "right" });
  y += 18;

  // Note
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.4); doc.setTextColor(...SOFT);
  const note = [
    "* Importi IVA esclusa, per finestre in PVC con vetrocamera e apertura anta ribalta." + (t.supplemento ? ` Il supplemento colore ${colore.codice} (+${Math.round(colore.supplemento * 100)}%) \u00e8 calcolato sul totale IVA inclusa.` : ""),
    "I prezzi possono variare leggermente in base al modello scelto (profilo, apertura, vetro e colore).",
    "Stima indicativa calcolata online: non costituisce offerta vincolante. Il prezzo definitivo viene confermato dopo il sopralluogo gratuito.",
  ];
  note.forEach((n) => { const ls = doc.splitTextToSize(n, W - 2 * M); doc.text(ls, M, y); y += ls.length * 4 + 1.5; });

  // Prossimo passo
  y += 4;
  doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...DEEP);
  doc.text("Prossimo passo: prenota il sopralluogo gratuito", M, y);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...INK);
  doc.text(`Chiama o scrivi su WhatsApp a ${SITE.referente}: ${SITE.telefono} \u00b7 ${SITE.email}`, M, y + 6);

  // Piè di pagina su ogni pagina
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...LINE); doc.line(M, 282, W - M, 282);
    doc.setFontSize(7.8); doc.setTextColor(...SOFT); doc.setFont("helvetica", "normal");
    doc.text(`${SITE.ragioneSociale} \u00b7 Edilizia ecosostenibile \u00b7 P.IVA ${SITE.piva}`, M, 287);
    doc.text(`Pagina ${i} di ${pages}`, W - M, 287, { align: "right" });
  }
  return { doc, nome: `Preventivo-EdilTech-${numero}.pdf` };
}

document.getElementById("send-wa").addEventListener("click", () => track("whatsapp", compute(readRows())));
document.getElementById("send-mail").addEventListener("click", () => track("email", compute(readRows())));

document.getElementById("download-pdf").addEventListener("click", async (e) => {
  const btn = e.currentTarget; const label = btn.textContent;
  btn.textContent = "Preparazione PDF…";
  try {
    const out = await buildPDF();
    if (out) { out.doc.save(out.nome); track("pdf", compute(readRows())); }
  } catch (err) {
    console.error(err); alert("Non è stato possibile creare il PDF. Riprova o contattaci direttamente.");
  } finally { btn.textContent = label; }
});
document.getElementById("rate-label").textContent = `IVA ${Math.round(CONFIG.iva * 100)}%`;
addRow(120, 140, 1);
