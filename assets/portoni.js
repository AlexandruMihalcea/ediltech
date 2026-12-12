/* Configuratore porta blindata Thermoenergy:
   modello, telaio, pannello ESTERNO (lato strada) e INTERNO (lato casa), vista fronte/retro. */
(function () {
  const P = "assets/media/portoni/pannelli/", F = "assets/media/portoni/famiglie/";
  const cap = (s) => s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace("Tranche", "Tranchè").replace("Pvc", "PVC");

  const kronos = [];
  ["Afrodite", "Ares", "Helios", "Poseidon", "Zeus", "Athena"].forEach((f) =>
    (f === "Afrodite" ? ["Bianco", "Grigio"] : ["Bianco", "Grigio", "Noce", "Verde"]).forEach((t) =>
      kronos.push({ nome: `${f} ${t}`, src: `${P}${f.toLowerCase()}-${t.toLowerCase()}.webp` })));

  const ESTERNO = [
    { gruppo: "Kronos® Forms · vetroresina", nota: "ogni esposizione", items: kronos },
    { gruppo: "Art pantografati · vetroresina", nota: "ogni esposizione",
      items: ["tree-of-life", "rose", "tulip", "madrid", "elba", "flux", "square", "traps", "helios-corten", "effect", "jupiter", "wire", "drops"]
        .map((n) => ({ nome: cap(n), src: `${F}${n}.webp` })) },
    { gruppo: "Kronos® Elements · alluminio", nota: "solo ingresso riparato", riparato: true,
      items: ["orizzontale", "verticale", "millerighe", "lux", "perlinato", "dune", "penta", "pietra", "mercantile"]
        .map((n) => ({ nome: cap(n), src: `${F}${n}.webp` })) },
  ];
  const INTERNO = [
    { gruppo: "MDF / PVC", nota: "interno", items: ["capri", "ischia", "procida", "helios-pvc"].map((n) => ({ nome: cap(n), src: `${F}${n}.webp` })) },
    { gruppo: "Laminati", nota: "solo interno", tile: true,
      items: ["bianco-liscio", "noce-medio", "ciliegio", "mogano", "bianco-alter", "bianco-azimut", "bianco-matrix", "bianco-nuvola",
        "bianco-palissandro", "beton-maloja", "blu-palissandro", "ciliegio-sbiancato", "matrix-grey", "noce-alter", "noce-naturale",
        "olmo-bianco", "olmo-perla", "penelope", "rovere-naturale", "rovere-sbiancato", "rovere-tranche", "silver-tranche"]
        .map((n) => ({ nome: `Laminato ${cap(n)}`, src: `${F}lam-${n}.webp?v=202611250111`, tile: true })) },
  ];

  const MODELLI = {
    cl3:    { nome: "Thermoenergy Classe 3",    rc: "RC3", u: "1,3 W/m²K",        misure: "80/85/90 × 200/210/220 cm" },
    doppia: { nome: "Thermoenergy Doppia anta", rc: "RC3", u: "fino a 1,4 W/m²K", misure: "80/90 + 30 × 210 cm" },
    cl4:    { nome: "Thermoenergy Classe 4",    rc: "RC4", u: "1,3 W/m²K",        misure: "80/85/90 × 210 cm" },
  };

  const door = document.getElementById("door");
  if (!door) return;
  const flat = (groups) => groups.flatMap((g) => g.items.map((it) => Object.assign(it, { riparato: !!g.riparato })));
  const extAll = flat(ESTERNO), intAll = flat(INTERNO);
  const state = {
    modello: "cl3", telaio: "antracite", vista: "esterno",
    est: extAll.find((p) => p.nome === "Ares Noce"), int: intAll.find((p) => p.nome === "Laminato Bianco Liscio"),
  };

  function buildGrid(el, groups, key) {
    let i = 0;
    el.innerHTML = groups.map((g) => `
      <div class="pg-group"><div class="pg-head">${g.gruppo}<em class="${g.riparato ? "cov" : ""}">${g.nota}</em></div>
      <div class="pg-items ${g.tile ? "pg-tiles" : ""}">${g.items.map((p) => `
        <button type="button" class="panel-thumb ${g.tile ? "is-tile" : ""}" data-k="${key}" data-i="${i++}" aria-label="${p.nome}" title="${p.nome}">
          <img src="${p.src}" alt="" loading="lazy"><span>${p.nome.replace("Laminato ", "")}</span>
        </button>`).join("")}</div></div>`).join("");
  }
  const gridE = document.getElementById("panel-grid"), gridI = document.getElementById("panel-grid-int");
  buildGrid(gridE, ESTERNO, "est");
  buildGrid(gridI, INTERNO, "int");
  [gridE, gridI].forEach((g) => g.addEventListener("click", (e) => {
    const b = e.target.closest(".panel-thumb"); if (!b) return;
    const k = b.dataset.k;
    state[k] = (k === "est" ? extAll : intAll)[+b.dataset.i];
    state.vista = k === "est" ? "esterno" : "interno";          // mostra il lato appena scelto
    document.querySelector(`input[name="vista"][value="${state.vista}"]`).checked = true;
    render();
  }));
  document.querySelectorAll('input[name="modello"], input[name="telaio"], input[name="vista"]').forEach((r) =>
    r.addEventListener("change", () => { state[r.name] = r.value; render(); }));

  function paint(p) {
    door.querySelectorAll(".door-panel").forEach((img) => {
      img.classList.toggle("is-tile", !!p.tile);
      if (p.tile) { img.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="; img.style.backgroundImage = `url("${p.src.replace(".webp", "-tile.webp")}")`; img.style.opacity = 1; return; }
      img.style.backgroundImage = "";
      if (img.getAttribute("src") === p.src) return;
      img.style.opacity = 0; img.onload = () => (img.style.opacity = 1); img.src = p.src;
    });
  }

  function render() {
    const m = MODELLI[state.modello];
    Object.assign(door.dataset, { modello: state.modello, telaio: state.telaio, vista: state.vista });
    const tag = document.getElementById("view-tag");
    tag.textContent = state.vista === "esterno" ? "Lato esterno" : "Lato interno"; tag.dataset.vista = state.vista;
    const p = state.vista === "esterno" ? state.est : state.int;
    paint(p);
    for (const [g, k] of [[gridE, "est"], [gridI, "int"]])
      g.querySelectorAll(".panel-thumb").forEach((b) =>
        b.classList.toggle("on", (k === "est" ? extAll : intAll)[+b.dataset.i] === state[k]));
    document.getElementById("panel-name").textContent = `· ${state.est.nome}`;
    document.getElementById("panel-name-int").textContent = `· ${state.int.nome}`;
    document.getElementById("door-title").textContent = `${m.nome} — lato ${state.vista}`;
    const telaio = state.telaio === "bianco" ? "telaio bianco" : "telaio grigio antracite";
    document.getElementById("door-sub").innerHTML =
      `<b>Esterno:</b> ${state.est.nome}${state.est.riparato ? " (solo ingresso riparato)" : ""} · <b>Interno:</b> ${state.int.nome}<br>` +
      `${telaio} · ${m.rc} · U ${m.u} · misure ${m.misure}`;
    const msg = `Buongiorno, vorrei un preventivo per una porta blindata ${m.nome} (${m.rc}), ${telaio}. ` +
      `Pannello esterno: ${state.est.nome}. Pannello interno: ${state.int.nome}. Grazie!`;
    const cta = document.getElementById("door-cta");
    if (typeof SITE !== "undefined" && SITE.whatsapp) cta.href = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}`;
  }
  render();
})();
