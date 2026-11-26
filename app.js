/* Lietuvos gamtos garsai: map + cards + one shared audio player. Data: data/animals.js, data/protected-areas.geojson */
(() => {
  "use strict";

  const HABITATS = {
    miskai:   "Miškai",
    pelkes:   "Pelkės ir šlapžemės",
    pievos:   "Pievos ir laukai",
    vandenys: "Upės ir ežerai",
    pajuris:  "Pajūris ir Kuršių nerija",
  };
  const GROUPS = { pauksciai: "Paukščiai", zinduoliai: "Žinduoliai", varliagyviai: "Varliagyviai", vabzdziai: "Vabzdžiai" };

  // Habitat types present in each protected area (hand-assigned, approximate). First one = map colour.
  const PARKS = {
    "Kuršių Nerijos nacionalinis parkas":        ["pajuris", "miskai"],
    "Pajūrio regioninis parkas":                 ["pajuris", "miskai"],
    "Nemuno deltos regioninis parkas":           ["pelkes", "pievos", "vandenys", "pajuris"],
    "Rambyno regioninis parkas":                 ["pievos", "vandenys", "miskai"],
    "Panemunių regioninis parkas":               ["vandenys", "miskai", "pievos"],
    "Ventos regioninis parkas":                  ["vandenys", "pievos"],
    "Neries regioninis parkas":                  ["vandenys", "miskai"],
    "Asvejos regioninis parkas":                 ["vandenys", "miskai"],
    "Aukštaitijos nacionalinis parkas":          ["miskai", "vandenys", "pelkes"],
    "Labanoro regioninis parkas":                ["miskai", "vandenys", "pelkes"],
    "Dzūkijos nacionalinis parkas":              ["miskai", "vandenys", "pievos"],
    "Žemaitijos nacionalinis parkas":            ["miskai", "vandenys", "pelkes"],
    "Viešvilės valstybinis gamtinis rezervatas": ["miskai", "pelkes"],
    "Čepkelių valstybinis gamtinis rezervatas":  ["pelkes", "miskai"],
    "Žuvinto biosferos rezervatas":              ["pelkes", "vandenys", "pievos"],
    "Kamanų valstybinis gamtinis rezervatas":    ["pelkes", "miskai"],
  };

  const MAX_SECONDS = 30;  // long clips fade out here
  const FADE = 1.5;

  const animals = window.ANIMALS || [];
  const byId = Object.fromEntries(animals.map(a => [a.id, a]));
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const habColor = h => css(`--h-${h}`);
  const swatch = h => `<span class="swatch" style="background:var(--h-${h})"></span>`;

  const state = { habitat: null, group: null, selected: null };

  /* ---------- filters ---------- */
  function chip(label, pressed, extra = "") {
    return `<button type="button" class="chip" aria-pressed="${pressed}" ${extra}>${label}</button>`;
  }
  function renderChips() {
    $("#habitat-chips").innerHTML =
      chip("Visos buveinės", state.habitat === null, 'data-hab=""') +
      Object.entries(HABITATS).map(([k, v]) => chip(swatch(k) + esc(v), state.habitat === k, `data-hab="${k}"`)).join("");
    $("#group-chips").innerHTML =
      chip("Visi gyvūnai", state.group === null, 'data-group=""') +
      Object.entries(GROUPS).map(([k, v]) => chip(esc(v), state.group === k, `data-group="${k}"`)).join("");
  }
  $("#habitat-chips").addEventListener("click", e => {
    const b = e.target.closest("[data-hab]"); if (!b) return;
    state.habitat = b.dataset.hab || null; renderChips(); renderCards(); styleParks(true);
  });
  $("#group-chips").addEventListener("click", e => {
    const b = e.target.closest("[data-group]"); if (!b) return;
    state.group = b.dataset.group || null; renderChips(); renderCards();
  });

  /* ---------- cards ---------- */
  const ICON_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4 2.5v11l9-5.5z"/></svg>';
  const ICON_STOP = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect fill="currentColor" x="3.5" y="3.5" width="9" height="9" rx="1.5"/></svg>';

  function visible(a) {
    return (!state.habitat || a.habitats.includes(state.habitat)) && (!state.group || a.group === state.group);
  }
  function recLine(r) {
    const where = r.place === "nenurodyta" ? "vieta nenurodyta" : r.place;
    return `Įrašyta: ${esc(where)}${r.year && !r.place.includes(r.year) ? ", " + esc(r.year) : ""} · ${esc(r.license)}`;
  }
  function renderCards() {
    const list = animals.filter(visible);
    $("#cards").innerHTML = list.map(a => `
      <li>
        <button type="button" class="card" data-id="${a.id}" aria-pressed="${state.selected === a.id}"
                aria-label="${esc(a.lt)} – groti įrašą">
          <span class="card-head">
            <span class="play">${state.selected === a.id && playing ? ICON_STOP : ICON_PLAY}</span>
            <span class="names">
              <span class="lt">${esc(a.lt)}</span><br>
              <span class="en">${esc(a.en)} · <span class="la">${esc(a.la)}</span></span>
            </span>
          </span>
          <span class="tags">${a.habitats.map(h => `<span class="tag">${swatch(h)}${esc(HABITATS[h])}</span>`).join("")}</span>
          <span class="where">${esc(a.where)}</span>
          <span class="fact">${esc(a.fact)}</span>
          <span class="rec">${recLine(a.rec)}</span>
          <span class="progress"></span>
        </button>
      </li>`).join("") || `<li class="small">Pagal šiuos filtrus gyvūnų nėra.</li>`;
  }
  $("#cards").addEventListener("click", e => {
    const b = e.target.closest(".card"); if (b) toggle(b.dataset.id);
  });

  /* ---------- credits ---------- */
  $("#credits").innerHTML = animals.map(a => {
    const r = a.rec;
    const lic = r.licenseUrl ? `<a href="${esc(r.licenseUrl)}" rel="license noopener" target="_blank">${esc(r.license)}</a>` : esc(r.license);
    const xc = r.xc ? ` (<a href="${esc(r.xc)}" target="_blank" rel="noopener">xeno-canto</a>)` : "";
    return `<tr><td>${esc(a.lt)}<br><span class="small">${esc(a.en)}</span></td>
      <td><a href="${esc(r.page)}" target="_blank" rel="noopener">${esc(r.title)}</a>${xc}</td>
      <td>${esc(r.author || "nenurodyta")}</td><td>${lic}</td></tr>`;
  }).join("");

  /* ---------- audio ---------- */
  const audio = new Audio();
  audio.preload = "none";
  let ctx = null, gain = null, playing = false, raf = 0;

  function ensureGraph() {
    if (ctx || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      gain = ctx.createGain();
      ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
    } catch { ctx = null; gain = null; }
  }
  function setGain(v, at = 0) {
    if (!gain) return;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(v, t + at);
  }
  function clipEnd() { return Math.min(audio.duration || MAX_SECONDS, MAX_SECONDS); }

  function tick() {
    const card = document.querySelector(`.card[data-id="${state.selected}"] .progress`);
    const end = clipEnd();
    if (card && end) card.style.transform = `scaleX(${Math.min(audio.currentTime / end, 1)})`;
    if (audio.currentTime >= end - FADE && !audio.dataset.fading) { audio.dataset.fading = "1"; setGain(0, FADE); }
    if (audio.currentTime >= end) { stop(); return; }
    raf = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(raf);
    audio.pause();
    playing = false;
    delete audio.dataset.fading;
    document.querySelectorAll(".card .progress").forEach(p => p.style.transform = "scaleX(0)");
    updatePlayIcons();
    nowPlaying();
  }
  function play(id) {
    const a = byId[id]; if (!a) return;
    ensureGraph();
    if (ctx && ctx.state === "suspended") ctx.resume();
    cancelAnimationFrame(raf);
    delete audio.dataset.fading;
    if (!audio.src.endsWith(a.rec.file)) audio.src = a.rec.file;
    audio.currentTime = 0;
    setGain(1);
    playing = true;
    audio.play().then(() => { raf = requestAnimationFrame(tick); })
      .catch(err => { playing = false; updatePlayIcons(); nowPlaying(`Nepavyko paleisti įrašo (${esc(err.name || "klaida")}).`); });
    updatePlayIcons();
    nowPlaying();
  }
  audio.addEventListener("ended", stop);
  // Backup for background tabs, where requestAnimationFrame pauses: still fade and stop at the cap.
  audio.addEventListener("timeupdate", () => {
    if (!playing) return;
    const end = clipEnd();
    if (audio.currentTime >= end - FADE && !audio.dataset.fading) { audio.dataset.fading = "1"; setGain(0, FADE); }
    if (audio.currentTime >= end) stop();
  });
  audio.addEventListener("error", () => { if (playing) { stop(); nowPlaying("Įrašo nepavyko įkelti."); } });

  function toggle(id) {
    if (state.selected === id && playing) { stop(); return; }
    select(id);
    play(id);
  }
  function select(id) {
    state.selected = id;
    document.querySelectorAll(".card").forEach(c => c.setAttribute("aria-pressed", String(c.dataset.id === id)));
    styleParks(true);
  }
  function updatePlayIcons() {
    document.querySelectorAll(".card").forEach(c => {
      const on = c.dataset.id === state.selected && playing;
      c.querySelector(".play").innerHTML = on ? ICON_STOP : ICON_PLAY;
      c.setAttribute("aria-label", `${byId[c.dataset.id].lt} – ${on ? "sustabdyti" : "groti"} įrašą`);
    });
  }
  function nowPlaying(msg) {
    const el = $("#now");
    if (msg) { el.innerHTML = msg; return; }
    const a = byId[state.selected];
    if (!a) { el.textContent = ""; return; }
    const hl = matchingParks(a.habitats).length;
    el.innerHTML = `${playing ? "Groja" : "Pasirinkta"}: <strong>${esc(a.lt)}</strong> (${esc(a.en)}). ` +
      `Žemėlapyje ${hl === 1 ? "paryškinta 1 teritorija" : hl < 10 ? `paryškintos ${hl} teritorijos` : `paryškinta ${hl} teritorijų`} su jam tinkamomis buveinėmis` +
      (a.known.length ? `, ryškiu kontūru – ${a.known.map(k => esc(shortName(k))).join(", ")}.` : ".");
  }

  /* ---------- map ---------- */
  const LT_BOUNDS = L.latLngBounds([53.88, 20.85], [56.45, 26.84]);
  const map = L.map("map", { zoomSnap: 0.25, scrollWheelZoom: false, maxBounds: LT_BOUNDS.pad(0.6) });
  map.setView([55.17, 23.9], 7);
  // The container can be 0×0 at load (hidden tab, slow layout): fit only once it has a size, and on every resize.
  let fitted = false;
  const fitWhenSized = () => {
    const el = map.getContainer();
    if (!el.clientWidth || !el.clientHeight) return;
    map.invalidateSize();
    if (!fitted) { fitted = true; map.fitBounds(LT_BOUNDS, { padding: [8, 8] }); }
  };
  fitWhenSized();
  if (window.ResizeObserver) new ResizeObserver(fitWhenSized).observe(map.getContainer());
  map.on("focus", () => map.scrollWheelZoom.enable());
  map.on("blur", () => map.scrollWheelZoom.disable());
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 14, minZoom: 5,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);

  const parkLayers = [];   // {name, habitats, layer}
  const shortName = n => n
    .replace(" valstybinis gamtinis rezervatas", " rezervatas")
    .replace(" biosferos rezervatas", " rezervatas")
    .replace("Kuršių Nerijos", "Kuršių nerijos")
    .replace(" nacionalinis parkas", " NP").replace(" regioninis parkas", " RP");
  const matchingParks = habs => parkLayers.filter(p => p.habitats.some(h => habs.includes(h)));

  function styleParks(fit) {
    const a = byId[state.selected];
    const active = a ? a.habitats : state.habitat ? [state.habitat] : null;
    const known = a ? a.known : [];
    const hits = [];
    for (const p of parkLayers) {
      const match = !active || p.habitats.some(h => active.includes(h));
      const isKnown = known.includes(p.name);
      const color = habColor(active ? (p.habitats.find(h => active.includes(h)) || p.habitats[0]) : p.habitats[0]);
      p.layer.setStyle({
        color, fillColor: color,
        weight: isKnown ? 3.5 : match ? 1.5 : 1,
        opacity: match ? 0.95 : 0.35,
        fillOpacity: !active ? 0.22 : isKnown ? 0.55 : match ? 0.35 : 0.04,
      });
      if (isKnown) p.layer.bringToFront();
      if (active && match) hits.push(p);
    }
    if (!fit || !map.getContainer().clientWidth) return;
    if (hits.length && hits.length < parkLayers.length) {
      const b = L.latLngBounds([]); hits.forEach(p => b.extend(p.layer.getBounds()));
      map.flyToBounds(b.pad(0.15), { maxZoom: 9, duration: 0.6 });
    } else {
      map.flyToBounds(LT_BOUNDS, { padding: [8, 8], duration: 0.6 });
    }
  }

  function popupHtml(p) {
    const list = animals.filter(a => a.habitats.some(h => p.habitats.includes(h)));
    return `<div class="popup"><h3>${esc(p.name)}</h3>
      <div class="tags">${p.habitats.map(h => `<span class="tag">${swatch(h)}${esc(HABITATS[h])}</span>`).join("")}</div>
      <div class="small">Čia tinkamos buveinės šiems gyvūnams:</div>
      <ul>${list.map(a => `<li><button type="button" data-play="${a.id}">▶ ${esc(a.lt)}</button></li>`).join("")}</ul></div>`;
  }
  map.getContainer().addEventListener("click", e => {
    const b = e.target.closest("[data-play]"); if (!b) return;
    const id = b.dataset.play;
    if (state.group && byId[id].group !== state.group) { state.group = null; renderChips(); renderCards(); }
    if (state.habitat && !byId[id].habitats.includes(state.habitat)) { state.habitat = null; renderChips(); renderCards(); }
    map.closePopup();
    select(id); play(id);
  });

  function legend() {
    $("#legend").innerHTML = Object.entries(HABITATS).map(([k, v]) => `<li>${swatch(k)}${esc(v)}</li>`).join("");
  }

  fetch("data/protected-areas.geojson")
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(gj => {
      L.geoJSON(gj, {
        onEachFeature: (f, layer) => {
          const name = f.properties.name;
          const p = { name, habitats: PARKS[name] || ["miskai"], layer };
          parkLayers.push(p);
          layer.bindTooltip(esc(shortName(name)), { sticky: true, direction: "top" });
          layer.bindPopup(() => popupHtml(p), { maxWidth: 290 });
        },
      }).addTo(map);
      styleParks(false);
      if (state.selected) nowPlaying();
    })
    .catch(() => { $("#now").textContent = "Nepavyko įkelti teritorijų ribų (atidarykite puslapį per serverį, ne kaip failą)."; });

  // Recolour when the system theme flips
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => styleParks(false));

  renderChips();
  renderCards();
  legend();
})();
