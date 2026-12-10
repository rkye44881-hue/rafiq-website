/* Browser behaviour: explore accordion, "my day" plan, booking form, copy buttons, mobile menu. */
(function () {
  "use strict";
  const { esc, arDigits, waLink, ic } = window.Shared;
  const D = JSON.parse(document.getElementById("data").textContent);
  const L = D.labels, E = L.explore, lang = D.lang;
  const fill = s => String(s).split("{B}").join(D.brand);
  const wa = text => waLink(D.whatsapp, fill(text));
  const num = n => arDigits(n, lang);
  const S = { cat: null, gov: "all", type: "all", q: "", showAll: false, picks: [] };
  const LIMIT = 6;

  /* ---------- mobile menu ---------- */
  const hdr = document.getElementById("hdr"), mb = document.getElementById("menuBtn");
  mb.addEventListener("click", () => { const o = hdr.classList.toggle("open"); mb.setAttribute("aria-expanded", o); });
  /* a tap on a link OR on any empty part of the open menu closes it */
  document.getElementById("nav").addEventListener("click", () => { hdr.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); });
  /* the menu closes by itself when the page moves, or when the person taps outside it */
  const closeMenu = () => { if (hdr.classList.contains("open")) { hdr.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); } };
  window.addEventListener("scroll", closeMenu, { passive: true });
  document.addEventListener("pointerdown", e => { if (!hdr.contains(e.target)) closeMenu(); });

  /* ---------- explore ---------- */
  const catName = id => (D.categories.find(c => c.id === id) || {}).name || id;
  const catDesc = id => (D.categories.find(c => c.id === id) || {}).description || "";
  function items() {
    if (!S.cat) return [];
    if (S.cat === "tours") return D.tours.map((t, i) => ({ id: "tours:" + i, name: t.n, alt: "", area: t.city, g: "", t: "", tour: t, img: t.img }));
    return (D.places[S.cat] || []).map((p, i) => ({ id: S.cat + ":" + i, name: p.n, alt: p.a, area: p.area, g: p.g, t: p.t, img: p.img, d: p.d || "" }));
  }
  function nameOf(id) {
    const [cat, i] = id.split(":");
    if (cat === "tours") return D.tours[+i].n;
    const p = D.places[cat][+i];
    return p.a ? p.n + " (" + p.a + ")" : p.n;
  }
  function syncCats() {
    document.querySelectorAll("[data-cat]").forEach(x => { const on = x.dataset.cat === S.cat; x.setAttribute("aria-pressed", on); x.setAttribute("aria-expanded", on); });
  }
  /* the panel goes after the last tile of the tapped tile's row, so it opens underneath it */
  function placePanel() {
    const grid = document.getElementById("exCats"), panel = document.getElementById("exPanel");
    if (!S.cat) return;
    const tiles = [...grid.querySelectorAll(".ex-cat")];
    const cols = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length);
    const idx = tiles.findIndex(t => t.dataset.cat === S.cat);
    tiles[Math.min(Math.floor(idx / cols) * cols + cols - 1, tiles.length - 1)].after(panel);
  }
  function renderPanel() {
    const panel = document.getElementById("exPanel");
    if (!S.cat) { panel.hidden = true; panel.innerHTML = ""; renderTray(); return; }
    const all = items();
    let filters = "";
    if (S.cat !== "tours") {
      filters += ["all"].concat(D.govs || ["cairo", "giza"]).filter(g => g === "all" || all.some(it => it.g === g)).map(g => '<button type="button" data-gov="' + g + '" aria-pressed="' + (S.gov === g) + '">' + esc(g === "all" ? E.all : E.gov[g]) + '</button>').join("");
      const types = ["pharaonic", "islamic", "coptic", "jewish"].filter(t => all.some(it => it.t === t));
      if (types.length) filters += '<span class="sep"></span>' + ["all"].concat(types).map(t => '<button type="button" data-type="' + t + '" aria-pressed="' + (S.type === t) + '">' + esc(t === "all" ? E.all : E.type[t]) + '</button>').join("");
    }
    panel.hidden = false;
    panel.innerHTML = '<div class="ex-top"><div><h3>' + esc(catName(S.cat)) + '</h3><p>' + esc(catDesc(S.cat)) + '</p></div><button type="button" class="ex-close" id="exClose">✕ ' + esc(E.close) + '</button></div>'
      + '<div class="ex-tools"><div class="fchips">' + filters + '</div><label class="ex-search">' + ic("search") + '<input type="search" id="exQ" aria-label="' + esc(E.search) + '" placeholder="' + esc(E.search) + '"></label></div>'
      + '<div class="places" id="exList"></div><div id="exMore"></div>';
    panel.querySelectorAll("[data-gov]").forEach(b => b.addEventListener("click", () => { S.gov = b.dataset.gov; renderPanel(); }));
    panel.querySelectorAll("[data-type]").forEach(b => b.addEventListener("click", () => { S.type = b.dataset.type; renderPanel(); }));
    const q = document.getElementById("exQ"); q.value = S.q;
    q.addEventListener("input", () => { S.q = q.value; S.showAll = !!S.q.trim(); renderList(); });
    document.getElementById("exClose").addEventListener("click", () => {
      const b = document.querySelector('[data-cat="' + S.cat + '"]'); S.cat = null; syncCats(); renderPanel();
      if (b) b.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    renderList();
  }
  function renderList() {
    const list = document.getElementById("exList"); if (!list) return;
    const q = S.q.trim().toLowerCase();
    const found = items().filter(it => (S.cat === "tours" || S.gov === "all" || it.g === S.gov) && (S.type === "all" || it.t === S.type)
      && (!q || (it.name + " " + it.alt + " " + it.area).toLowerCase().includes(q)));
    const shown = S.showAll ? found : found.slice(0, LIMIT);
    list.innerHTML = shown.length ? shown.map(it => {
      const picked = S.picks.includes(it.id);
      const tags = (it.g ? '<span class="tg">' + esc(E.gov[it.g]) + '</span>' : '') + (it.t ? '<span class="tg">' + esc(E.type[it.t]) + '</span>' : '');
      const extra = !it.tour && it.d ? '<p class="tour-d">' + esc(it.d) + '</p>' : it.tour ? '<p class="tour-d">' + esc(it.tour.d) + '</p><div class="meta"><span>' + num(it.tour.h) + ' ' + esc(L.hours) + '</span><span>' + (String(it.tour.price).trim() ? esc(L.priceFrom.replace("{p}", it.tour.price)) : esc(L.priceAsk)) + '</span></div>' : '';
      const msg = it.tour ? L.wa.tour.replace("{t}", it.name) : L.wa.place.replace("{p}", nameOf(it.id));
      return '<article class="place' + (picked ? " on" : "") + '">' + (it.img ? '<div class="thumb"><img src="' + esc(it.img) + '" alt="' + esc(it.name) + '" loading="lazy"></div>' : '')
        + '<h4>' + esc(it.name) + '</h4>' + (it.alt ? '<span class="alt">' + esc(it.alt) + '</span>' : '')
        + '<span class="loc">' + ic("pin") + esc(it.area) + tags + '</span>' + extra
        + '<div class="acts"><a class="sbtn go" target="_blank" rel="noopener" href="' + wa(msg) + '">' + ic("car") + esc(E.take) + '</a>'
        + '<button type="button" class="sbtn" data-pick="' + it.id + '" aria-pressed="' + picked + '">' + ic(picked ? "check" : "plus") + esc(picked ? E.added : E.add) + '</button></div></article>';
    }).join("") : '<p class="ex-empty">' + esc(E.empty) + '</p>';
    const more = document.getElementById("exMore");
    more.innerHTML = found.length > LIMIT && !q ? '<button type="button" class="ex-more" id="exMoreBtn">' + esc(S.showAll ? E.less : E.more.replace("{n}", num(found.length))) + '</button>' : '';
    const mbtn = document.getElementById("exMoreBtn"); if (mbtn) mbtn.addEventListener("click", () => { S.showAll = !S.showAll; renderList(); });
    list.querySelectorAll("[data-pick]").forEach(b => b.addEventListener("click", () => {
      const k = S.picks.indexOf(b.dataset.pick); if (k >= 0) S.picks.splice(k, 1); else S.picks.push(b.dataset.pick);
      renderList();
    }));
    renderTray();
  }
  function renderTray() {
    const tray = document.getElementById("exTray");
    document.body.classList.toggle("has-picks", S.picks.length > 0);
    if (!S.picks.length) { tray.innerHTML = ""; return; }
    const names = S.picks.map(nameOf);
    const msg = L.wa.plan.replace("{list}", names.map((n, i) => (i + 1) + ". " + n).join("\n"));
    tray.innerHTML = '<div class="tray"><b>' + esc(E.myday) + ' · ' + num(S.picks.length) + '</b><div class="picks">' + names.map(n => '<span>' + esc(n) + '</span>').join("") + '</div>'
      + '<button type="button" class="clr" id="exClr">' + esc(E.clear) + '</button><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(msg) + '">' + ic("chat") + esc(E.plan) + '</a></div>';
    document.getElementById("exClr").addEventListener("click", () => { S.picks = []; renderList(); if (!S.cat) renderTray(); });
  }
  document.querySelectorAll("[data-cat]").forEach(b => b.addEventListener("click", () => {
    const c = b.dataset.cat;
    S.cat = S.cat === c ? null : c; S.gov = "all"; S.type = "all"; S.q = ""; S.showAll = false;
    syncCats(); placePanel(); renderPanel();
    if (S.cat) b.scrollIntoView({ block: "start", behavior: "smooth" });
  }));
  window.addEventListener("resize", placePanel);

  /* ---------- North Coast: tap a place to open its card ---------- */
  document.querySelectorAll(".vchip").forEach(b => b.addEventListener("click", () => {
    const card = document.getElementById(b.getAttribute("aria-controls"));
    const open = card.hidden;
    document.querySelectorAll(".vcard").forEach(x => { x.hidden = true; });
    document.querySelectorAll(".vchip").forEach(x => x.setAttribute("aria-expanded", "false"));
    card.hidden = !open; b.setAttribute("aria-expanded", String(open));
  }));

  /* ---------- booking form → WhatsApp ---------- */
  const svcSel = document.getElementById("bk-svc");
  if (svcSel) {
  const v = id => (document.getElementById(id) || {}).value || "—";
  /* "by the day" needs no pick-up / drop-off: hide those two fields and leave them out of the message */
  const NO_ROUTE = ["driver"];
  const routeFlds = ["bk-from", "bk-to"].map(id => (document.getElementById(id) || {}).parentNode).filter(Boolean);
  function updateBooking() {
    const svc = svcSel.selectedIndex >= 0 ? svcSel.options[svcSel.selectedIndex].text : "—";
    const noRoute = NO_ROUTE.includes(svcSel.value);
    routeFlds.forEach(f => { f.hidden = noRoute; });
    const fl = document.getElementById("bk-flight"), isAir = svcSel.value === "airport";
    if (fl) fl.parentNode.hidden = !isAir;
    const ph = document.getElementById("bk-price");
    if (ph) { const t = ph.dataset[svcSel.value === "driver" ? "driver" : isAir ? "airport" : "x"] || ""; ph.hidden = !t; ph.querySelector("b").textContent = t; }
    const tpl = noRoute ? L.wa.booking.split("\n").filter(l => !/\{(from|to)\}/.test(l)).join("\n") : L.wa.booking;
    const msg = tpl.replace("{svc}", svc).replace("{from}", v("bk-from")).replace("{to}", v("bk-to"))
      .replace("{date}", v("bk-date")).replace("{time}", v("bk-time")).replace("{pax}", v("bk-pax")).replace("{name}", v("bk-name"));
    const fl2 = document.getElementById("bk-flight");
    const msg2 = fl2 && svcSel.value === "airport" && fl2.value.trim() ? msg + "\n" + fl2.dataset.lab + ": " + fl2.value.trim() : msg;
    const rt = document.getElementById("bk-return");
    document.getElementById("bk-send").href = wa(rt && rt.checked ? msg2 + "\n" + rt.dataset.msg : msg2);
  }
  ["bk-svc", "bk-from", "bk-to", "bk-date", "bk-time", "bk-pax", "bk-name", "bk-return", "bk-flight"].forEach(id => {
    const el = document.getElementById(id); if (el) { el.addEventListener("input", updateBooking); el.addEventListener("change", updateBooking); }
  });
  /* choosing the service from the list also lights up the matching tab */
  svcSel.addEventListener("change", () => tabs.forEach(x => x.setAttribute("aria-pressed", x.dataset.bt === svcSel.value)));
  document.getElementById("bookForm").addEventListener("submit", e => e.preventDefault());
  const tabs = document.querySelectorAll("[data-bt]");
  const pickTab = b => {
    tabs.forEach(x => x.setAttribute("aria-pressed", x === b));
    if ([...svcSel.options].some(o => o.value === b.dataset.bt)) svcSel.value = b.dataset.bt;
    updateBooking();
  };
  tabs.forEach(b => b.addEventListener("click", () => pickTab(b)));
  if (tabs[0]) pickTab(tabs[0]); else updateBooking();
  }

  /* ---------- North Coast drive-time calculator ---------- */
  const cf = document.getElementById("calc-from"), ct = document.getElementById("calc-to");
  if (cf && ct && D.calc) {
    const C = D.calc;
    const upd = () => {
      const z = C.zones.find(x => x.id === ct.value) || C.zones[0];
      const h = z.hours[cf.value];
      const H = Math.floor(h), M = Math.round((h - H) * 60);
      const hTxt = (H ? (lang === "ar" && H < 3 ? ["", "ساعة", "ساعتين"][H] : num(H) + " " + (H > 1 && H < 11 ? C.hours : C.hour)) : "") + (M ? (H ? C.and : "") + num(M) + " " + C.min : "");
      document.getElementById("calc-out").textContent = C.result.replace("{h}", hTxt);
      document.getElementById("calc-send").href = wa(C.msg.replace("{from}", cf.options[cf.selectedIndex].text).replace("{to}", ct.options[ct.selectedIndex].text));
    };
    cf.addEventListener("change", upd); ct.addEventListener("change", upd); upd();
  }

  /* ---------- copy buttons ---------- */
  document.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", () => {
    const span = b.querySelector("span");
    const done = () => { span.textContent = L.contact.copied; setTimeout(() => { span.textContent = L.contact.copy; }, 1600); };
    const select = () => { const el = b.closest(".cbox").querySelector(".v"); const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
    try { navigator.clipboard.writeText(b.dataset.copy).then(done, select); } catch (e) { select(); }
  }));

  /* ---------- home v2: quick place search in the hero → the place's guide page (services and tours → WhatsApp) ---------- */
  const q = document.getElementById("v2q"), qr = document.getElementById("v2qr");
  if (q && qr) {
    const norm = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[ً-ْـ̀-ͯ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
    const list = [];
    ((L.where && L.where.items) || []).forEach(([, t, msg], i) => list.push({ n: t, area: "", u: (D.whereU || [])[i], msg: L.wa.service.replace("{t}", msg) }));
    Object.values(D.places || {}).forEach(arr => arr.forEach(p => list.push({ n: p.n, a: p.a, area: p.area, u: p.u, msg: L.wa.place.replace("{p}", p.n) })));
    (D.pages || []).forEach(p => list.push({ n: p.n, a: p.a, area: p.area, u: p.u }));
    (D.tours || []).forEach(t => list.push({ n: t.n, area: t.city, u: t.u, msg: L.wa.tour.replace("{t}", t.n) }));
    list.forEach(x => { x.k = norm([x.n, x.a, x.area].join(" ")); });
    const render = () => {
      const v = norm(q.value.trim());
      if (v.length < 2) { qr.hidden = true; qr.innerHTML = ""; return; }
      const hits = list.filter(x => x.k.includes(v)).slice(0, 4);
      const raw = q.value.trim();
      /* topics from the visitor guide (with a short excerpt) come right after the quick links */
      if (window.CVSearch) window.CVSearch.load(D.lang).then(idx => {
        if (q.value.trim() !== raw) return;
        const seen = new Set(hits.map(x => x.u).filter(Boolean));
        const top = window.CVSearch.find(idx, raw, 9).filter(x => !seen.has(x.u)).slice(0, 5);
        const box = qr.querySelector(".ss-slot"); if (box) box.innerHTML = window.CVSearch.html(D.lang, top, raw, { head: true, all: top.length > 0 });
      });
      qr.innerHTML = hits.map(x => (x.u ? '<a class="v2-qr-pg" href="' + esc(x.u) + '"><b>' : '<a target="_blank" rel="noopener" href="' + esc(wa(x.msg)) + '"><b>') + esc(x.n) + '</b>' + (x.area ? '<small>' + esc(x.area) + '</small>' : '') + '</a>').join("")
        + '<div class="ss-slot"></div>'
        + '<a class="v2-qr-wa" target="_blank" rel="noopener" href="' + esc(wa(L.wa.place.replace("{p}", q.value.trim()))) + '">' + esc(q.dataset.empty) + '</a>';
      qr.hidden = false;
    };
    q.addEventListener("input", render);
    q.addEventListener("focus", render);
    document.addEventListener("click", e => { if (!e.target.closest(".v2-search")) qr.hidden = true; });
    q.addEventListener("keydown", e => { if (e.key === "Escape") { qr.hidden = true; q.blur(); } });
  }

})();

/* ---------- gentle reveal while scrolling ----------
   Cards fade and rise a little as they come into view. Added by script only,
   so without JavaScript (or with "reduce motion" on) everything shows at once. */
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const els = document.querySelectorAll(".svc-card, .city, .car, .step, .pr");
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  els.forEach(el => {
    const sibs = Array.prototype.indexOf.call(el.parentNode.children, el);
    el.style.setProperty("--rv-d", Math.min(sibs, 5) * 80 + "ms");
    el.classList.add("rv");
    io.observe(el);
  });
})();

/* ---------- monthly offers ----------
   Checks today's date (Cairo time) every time the page opens: running offers stay on top with a
   "days left" count, ended ones move to "past offers", and the home-page bar hides once the offer ends. */
(function () {
  "use strict";
  let today;
  try { today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date()); } catch (e) { return; }
  const D = (() => { try { return JSON.parse(document.getElementById("data").textContent); } catch (e) { return {}; } })();
  const digits = n => D.lang === "ar" ? String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]) : String(n);
  const strip = document.querySelector(".of-strip");
  if (strip) strip.hidden = !(strip.dataset.start <= today && strip.dataset.end >= today);
  const now = document.getElementById("ofNow");
  if (!now) return;
  const past = document.getElementById("ofPast"), pastWrap = document.getElementById("ofPastWrap"), empty = document.getElementById("ofEmpty");
  const cards = Array.prototype.slice.call(document.querySelectorAll(".of-card"));
  let running = 0, ended = 0;
  cards.sort((a, b) => b.dataset.end.localeCompare(a.dataset.end)).forEach(card => {
    const s = card.dataset.start, e = card.dataset.end;
    const dt = card.querySelector(".of-date");
    if (dt) dt.textContent = e < today ? dt.dataset.ended : dt.dataset.now;
    if (e < today) { card.classList.add("is-ended"); past.appendChild(card); ended++; }
    else if (s <= today) {
      card.classList.remove("is-ended"); now.appendChild(card); running++;
      const left = card.querySelector(".of-left");
      const days = Math.round((Date.parse(e + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
      if (left) left.textContent = days === 0 ? left.dataset.last : left.dataset.left.replace("{n}", digits(days));
    }
  });
  empty.hidden = running > 0;
  pastWrap.hidden = ended === 0;
})();

/* back to top: appears after the first screen, on the side opposite the WhatsApp button */
(function () {
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "to-top";
  btn.setAttribute("aria-label", document.documentElement.lang === "ar" ? "ارجع لأول الصفحة" : "Back to top");
  btn.innerHTML = "&#8593;";
  document.body.appendChild(btn);
  function sync() { btn.classList.toggle("show", window.scrollY > window.innerHeight); }
  window.addEventListener("scroll", sync, { passive: true });
  btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  sync();
})();

/* "احجز" buttons open the booking form straight away (it stays closed on the page until a visitor asks for it) */
(function () {
  function openBook() { var d = document.getElementById("bookBox"); if (d && !d.open) d.open = true; }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#s-book"], a[href*="#bookBox"]');
    if (a) openBook();
  }, true);
  if (/#(s-book|bookBox)$/.test(location.hash)) openBook();
  window.addEventListener("hashchange", function () { if (/#(s-book|bookBox)$/.test(location.hash)) openBook(); });
})();

/* scroll reveal for the home page sections (skipped for people who ask for less motion) */
(function () {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("js-rv");
  var targets = document.querySelectorAll(".sec .sec-head, .svc-cards > *, .fleet > *, .cities > *, .steps > *");
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  targets.forEach(function (el) { el.classList.add("rv"); io.observe(el); });
})();

/* home v2 fleet showcase: tabs, arrows and dots switch the car shown */
(function () {
  const cars = document.querySelectorAll(".v2-fcar");
  if (!cars.length) return;
  const tabs = document.querySelectorAll(".v2-ftabs [data-car]"), dots = document.querySelectorAll(".v2-fdots [data-car]");
  let cur = 0;
  const show = i => {
    cur = (i + cars.length) % cars.length;
    cars.forEach((c, k) => { c.hidden = k !== cur; });
    tabs.forEach((t, k) => t.setAttribute("aria-selected", String(k === cur)));
    dots.forEach((d, k) => d.classList.toggle("on", k === cur));
  };
  tabs.forEach(t => t.addEventListener("click", () => show(+t.dataset.car)));
  dots.forEach(d => d.addEventListener("click", () => show(+d.dataset.car)));
  document.querySelectorAll(".v2-farr").forEach(b => b.addEventListener("click", () => show(cur + (b.classList.contains("next") ? 1 : -1))));
})();

/* home v2: the book bar floats at the bottom once the visitor scrolls past the top of the page (desktop and phone) */
(function () {
  if (!document.querySelector(".v2")) return;
  const onScroll = () => document.body.classList.toggle("v2-scrolled", window.scrollY > 520);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();

/* Chat box: the Claude assistant when it is switched on (GET /api/chat says so), otherwise the plain WhatsApp box */
(function () {
  const box = document.getElementById("wac"); if (!box) return;
  const ta = box.querySelector("textarea"), body = box.querySelector(".wac-b"), form = box.querySelector(".wac-f"), goBtn = form.querySelector("button");
  const wa = t => { document.dispatchEvent(new Event("wac-send")); window.open("https://wa.me/" + box.dataset.n + (t ? "?text=" + encodeURIComponent(t) : ""), "_blank", "noopener"); };
  let mode = "wa", checked = false, busy = false; const log = []; let A = {};
  try { A = JSON.parse(box.dataset.ai || "{}"); } catch (e) {}
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const scroll = () => { body.scrollTop = body.scrollHeight; };
  const bubble = (who, text) => { const p = el("p", "wac-msg" + (who === "user" ? " wac-me" : ""), text); body.appendChild(p); scroll(); return p; };
  const bookBtn = text => { const b = el("button", "wac-book", A.book); b.type = "button"; b.addEventListener("click", () => wa(text)); body.appendChild(b); scroll(); };
  const quick = list => { const q = el("div", "wac-q"); list.forEach(t => { const b = el("button", null, t); b.type = "button"; b.addEventListener("click", () => send(t)); q.appendChild(b); }); body.appendChild(q); };
  /* switch the box to the assistant */
  const toAI = () => {
    mode = "ai"; box.classList.add("wac-ai");
    box.querySelector(".wac-h b").textContent = A.t; box.querySelector(".wac-h small").textContent = A.s;
    const x = box.querySelector(".wac-x"); x.textContent = "✕ " + A.back; x.classList.add("wac-back"); x.setAttribute("aria-label", A.back);
    body.textContent = ""; bubble("bot", A.hi); quick(A.q);
    ta.placeholder = A.ph; ta.setAttribute("aria-label", A.ph); goBtn.textContent = A.go;
    const foot = el("div", "wac-foot"); const h = el("button", "wac-human", A.human); h.type = "button";
    h.addEventListener("click", () => { const last = log.filter(m => m.role === "user").map(m => m.content).slice(-1)[0]; wa(last || ""); });
    foot.appendChild(h); foot.appendChild(el("small", null, A.note)); form.after(foot);
    body.setAttribute("aria-live", "polite");
  };
  const check = () => { if (checked) return; checked = true;
    fetch("/api/chat", { headers: { accept: "application/json" } }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.on && A.t) toAI(); }).catch(() => {}); };
  const ask = async text => {
    log.push({ role: "user", content: text }); bubble("user", text);
    const q = body.querySelector(".wac-q"); if (q) q.remove();
    busy = true; goBtn.disabled = true; const w = bubble("bot", A.wait); w.classList.add("wac-wait");
    let reply = "", err = "";
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang: box.dataset.lang, messages: log.slice(-12) }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.reply) reply = j.reply; else err = j.error === "busy" ? A.busy : A.err;
    } catch (e) { err = A.err; }
    w.remove(); busy = false; goBtn.disabled = false;
    if (!reply) { log.pop(); bubble("bot", err); return; }
    log.push({ role: "assistant", content: reply });
    const m = reply.match(/\[\[\s*BOOK:\s*([\s\S]*?)\]\]/);
    const shown = reply.replace(/\[\[\s*BOOK:[\s\S]*?\]\]/g, "").trim();
    if (shown) bubble("bot", shown);
    if (m && m[1].trim()) bookBtn(m[1].trim());
  };
  const send = t => { t = (t || "").trim(); if (!t) { ta.focus(); return; }
    if (mode === "ai") { if (busy) return; ta.value = ""; ask(t.slice(0, 700)); return; }
    wa(t); close(); };
  /* on phones the box is a full-screen sheet: the page behind it is frozen (iOS-safe body lock)
     and the sheet follows the visible area when the keyboard opens or closes */
  const vv = window.visualViewport, phone = () => window.matchMedia("(max-width:980px)").matches;
  let savedY = 0, locked = false;
  const fit = () => {
    if (!box.classList.contains("on") || !phone()) return;
    box.style.setProperty("--wac-h", (vv ? vv.height : window.innerHeight) + "px");
    box.style.setProperty("--wac-top", (vv ? vv.offsetTop : 0) + "px");
    body.scrollTop = body.scrollHeight;
  };
  if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
  ta.addEventListener("focus", () => { setTimeout(fit, 50); setTimeout(fit, 350); });
  ta.addEventListener("blur", () => { setTimeout(fit, 50); setTimeout(fit, 350); });
  const lock = () => { if (locked || !phone()) return; locked = true; savedY = window.scrollY;
    const st = document.body.style; st.position = "fixed"; st.top = -savedY + "px"; st.left = "0"; st.right = "0"; st.width = "100%"; };
  const unlock = () => { if (!locked) return; locked = false;
    const st = document.body.style; st.position = st.top = st.left = st.right = st.width = ""; window.scrollTo({ top: savedY, behavior: "instant" }); };
  const open = () => { check(); box.hidden = false; document.documentElement.classList.add("wac-open"); lock(); requestAnimationFrame(() => { box.classList.add("on"); fit(); }); };
  const close = () => { ta.blur(); box.classList.remove("on"); document.documentElement.classList.remove("wac-open"); unlock(); setTimeout(() => { box.hidden = true; }, 200); };
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest(".fab, .m-bar .m-wa");
    if (a) { e.preventDefault(); box.hidden ? open() : close(); }
  });
  box.querySelector(".wac-x").addEventListener("click", close);
  box.querySelectorAll(".wac-q button").forEach(b => b.addEventListener("click", () => send(b.textContent)));
  form.addEventListener("submit", e => { e.preventDefault(); send(ta.value); });
  ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(ta.value); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) close(); });
  /* warm up the check after the page settles, so the first click already shows the right box */
  setTimeout(check, 2500);
})();

/* FAQ tabs */
(function () {
  const tabs = document.querySelectorAll(".faq-tabs button"); if (!tabs.length) return;
  tabs.forEach(b => b.addEventListener("click", () => {
    tabs.forEach(t => t.setAttribute("aria-selected", t === b));
    document.querySelectorAll(".faq details[data-g]").forEach(d => { d.hidden = d.dataset.g !== b.dataset.g; if (d.hidden) d.open = false; });
  }));
})();

/* Cairo clock next to the logo */
(function () {
  const el = document.getElementById("cairoClock"); if (!el) return;
  let f; try { f = new Intl.DateTimeFormat(el.dataset.lang, { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" }); } catch (e) { return; }
  const tick = () => { el.querySelector("b").textContent = f.format(new Date()); };
  tick(); el.hidden = false; setInterval(tick, 20000);
})();

/* "Video of the week": nothing loads until the visitor presses play (only a small lazy poster image before that).
   The page is built with the current video; if a new week has started since the last build, swap to it here. */
(function () {
  var sec = document.getElementById("s-video");
  if (!sec) return;
  try {
    var list = JSON.parse(sec.getAttribute("data-list") || "[]"), every = +sec.getAttribute("data-every") || 7;
    var today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
    var live = list.filter(function (x) { return x.s <= today; });
    if (live.length) {
      var last = live[live.length - 1];
      var steps = Math.floor(Math.floor((Date.parse(today) - Date.parse(last.s)) / 864e5) / every);
      var v = live[(live.length - 1 + steps) % live.length];
      var a = sec.querySelector(".wv-play");
      if (v && a && a.getAttribute("href") !== v.v) {
        a.setAttribute("href", v.v);
        var im = a.querySelector("img"); im.src = v.p; im.alt = v.t;
        sec.querySelector(".wv-title").textContent = v.t;
        sec.querySelector(".wv-desc").textContent = v.d;
      }
    }
  } catch (e) {}
  sec.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".wv-play");
    if (!a) return;
    e.preventDefault();
    var vid = document.createElement("video");
    vid.src = a.getAttribute("href");
    vid.poster = a.querySelector("img").src;
    vid.controls = true; vid.autoplay = true; vid.playsInline = true;
    vid.setAttribute("playsinline", ""); vid.setAttribute("controlsList", "nodownload noplaybackrate"); vid.setAttribute("disablePictureInPicture", ""); vid.width = 540; vid.height = 960;
    a.parentNode.replaceChild(vid, a);
    var p = vid.play(); if (p && p.catch) p.catch(function () {});
  });
})();

/* owner rule 2026-12-09: no download option on site videos (hides the browser's download button and the right-click menu on videos) */
(function () {
  var fix = function (v) { if (v.dataset.nodl) return; v.dataset.nodl = "1"; v.setAttribute("controlsList", "nodownload noplaybackrate"); v.setAttribute("disablePictureInPicture", ""); v.setAttribute("disableRemotePlayback", ""); };
  var all = function () { Array.prototype.forEach.call(document.querySelectorAll("video"), fix); };
  all();
  document.addEventListener("contextmenu", function (e) { if (e.target && e.target.closest && e.target.closest("video")) e.preventDefault(); });
  if (window.MutationObserver) new MutationObserver(all).observe(document.documentElement, { childList: true, subtree: true });
})();
