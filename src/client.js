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
  if (strip) {
    let pick = null; try { pick = JSON.parse(strip.dataset.list || "[]").find(o => o.s <= today && o.e >= today) || null; } catch (e) {}
    if (pick) { strip.dataset.start = pick.s; strip.dataset.end = pick.e; const sp = strip.querySelector("span"); if (sp) sp.textContent = pick.t; }
    const offerOn = !!strip.dataset.start && strip.dataset.start <= today && strip.dataset.end >= today;
    let lo = null; try { lo = JSON.parse(strip.dataset.lo || "null"); } catch (e) {}
    strip.hidden = !offerOn && !lo;
    const sp = strip.querySelector("span");
    if (lo && sp) {
      const items = (offerOn ? [{ t: sp.textContent, h: strip.getAttribute("href") }] : []).concat([lo]);
      let k = 0; const show = i => { sp.textContent = items[i].t; strip.setAttribute("href", items[i].h); };
      show(0);
      let still = false; try { still = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
      if (items.length > 1 && !still) setInterval(() => { sp.classList.add("of-fade"); setTimeout(() => { k = (k + 1) % items.length; show(k); sp.classList.remove("of-fade"); }, 300); }, 5000);
    }
  }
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
  /* Omar's replies: links to our own site become tappable (other text stays plain text) */
  const linkBubble = text => { const p = bubble("bot", ""); const re = /https:\/\/(?:www\.)?cairovoyage\.com\/[^\s<>"'،)\]]*/g; let i = 0, m;
    while ((m = re.exec(text))) { const u = m[0].replace(/[.,!?:;؟،]+$/, ""); p.appendChild(document.createTextNode(text.slice(i, m.index)));
      const a = el("a", "wac-link", u.replace(/^https:\/\/(www\.)?/, "")); a.href = u; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); i = m.index + u.length; re.lastIndex = i; }
    p.appendChild(document.createTextNode(text.slice(i))); scroll(); return p; };
  const bookBtn = text => { const b = el("button", "wac-book", A.book); b.type = "button"; b.addEventListener("click", () => wa(text)); body.appendChild(b); scroll(); };
  const quick = list => { const q = el("div", "wac-q wac-chips"); list.forEach(t => { const b = el("button", null, t); b.type = "button"; b.addEventListener("click", () => send(t)); q.appendChild(b); }); form.before(q); };
  /* switch the box to the assistant (new chat look: online avatar, quick-question chips above a pill composer with a round send button) */
  const SEND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h13M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.1.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1.9 2 1.2 2.3 1.4.3.1.4.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.8.9c.3.1.4.2.5.3 0 .2 0 .7-.1 1.3z"/></svg>';
  const toAI = () => {
    mode = "ai"; box.classList.add("wac-ai");
    box.querySelector(".wac-h b").textContent = A.t; box.querySelector(".wac-h small").textContent = A.s;
    box.querySelector(".wac-av").classList.add("wac-live");
    const x = box.querySelector(".wac-x"); x.innerHTML = '<span aria-hidden="true">✕</span> '; x.appendChild(document.createTextNode(A.back)); x.classList.add("wac-back"); x.setAttribute("aria-label", A.back);
    body.textContent = ""; bubble("bot", A.hi); quick(A.q);
    ta.placeholder = A.ph; ta.setAttribute("aria-label", A.ph); ta.rows = 1;
    ta.setAttribute("autocomplete", "off"); ta.setAttribute("enterkeyhint", "send"); ta.setAttribute("autocapitalize", "sentences");
    goBtn.innerHTML = SEND_SVG; goBtn.setAttribute("aria-label", A.go); goBtn.title = A.go; goBtn.classList.add("wac-go");
    micBtn();
    /* WhatsApp-style layout: the composer is the last thing at the bottom; "talk to a person" is a small green WhatsApp button in the header */
    const h = el("button", "wac-human wac-top-wa"); h.type = "button"; h.innerHTML = WA_SVG; h.setAttribute("aria-label", A.human); h.title = A.human;
    h.addEventListener("click", () => { const last = log.filter(m => m.role === "user").map(m => m.content).slice(-1)[0]; wa(last || ""); });
    x.before(h);
    const foot = el("div", "wac-foot"); foot.appendChild(el("small", null, A.note)); form.before(foot);
    body.setAttribute("aria-live", "polite");
  };
  /* voice typing: tap the mic, speak, and the words appear in the box (browser speech recognition, free; hidden where the browser has none) */
  const MIC_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11z"/></svg>';
  const MIC = { ar: ["اضغط واتكلم", "بسمعك... اضغط تاني للإيقاف", "اسمح للموقع باستخدام المايك من إعدادات المتصفح", "المايك ما سمعش حاجة، اضغط تاني واتكلم"], en: ["Tap and speak", "Listening... tap again to stop", "Please allow the microphone in your browser settings", "Didn't catch that, tap the mic and try again"], fr: ["Appuyez et parlez", "J'écoute... appuyez pour arrêter", "Autorisez le micro dans les réglages du navigateur", "Je n'ai rien entendu, appuyez à nouveau"], de: ["Tippen und sprechen", "Ich höre zu... zum Stoppen tippen", "Bitte das Mikrofon in den Browser-Einstellungen erlauben", "Nichts gehört, bitte nochmal tippen"], it: ["Tocca e parla", "Ti ascolto... tocca per fermare", "Consenti il microfono nelle impostazioni del browser", "Non ho sentito, tocca di nuovo"] };
  const MIC_LANG = { ar: "ar-EG", en: "en-US", fr: "fr-FR", de: "de-DE", it: "it-IT" };
  const micBtn = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR || form.querySelector(".wac-mic")) return;
    const T = MIC[box.dataset.lang] || MIC.en; const ph = ta.placeholder;
    const m = el("button", "wac-mic"); m.type = "button"; m.innerHTML = MIC_SVG; m.setAttribute("aria-label", T[0]); m.title = T[0];
    /* iOS Safari quirks: a session can hang without ever firing onend/onerror, and the keyboard's own
       dictation can hold the mic. So: fresh instance every tap, ignore events from old instances,
       never wait on onend to unlock the button, watchdog timers, and no auto-focus on touch screens. */
    let rec = null, base = "", dog = 0, cap = 0, gotSome = false;
    const touch = matchMedia("(pointer: coarse)").matches;
    const clear = () => { clearTimeout(dog); clearTimeout(cap); dog = cap = 0; };
    const kill = r => { if (!r) return; r.onresult = r.onerror = r.onend = r.onstart = r.onspeechend = null; try { r.abort(); } catch (e) {} };
    const done = (r, focus) => { if (r && r !== rec) return; const old = rec; rec = null; clear(); kill(old); m.classList.remove("on"); m.setAttribute("aria-pressed", "false"); ta.placeholder = ph; if (focus && !touch && ta.value.trim()) ta.focus(); };
    const say = msg => { ta.placeholder = msg; setTimeout(() => { if (!rec) ta.placeholder = ph; }, 4000); };
    m.addEventListener("click", () => {
      if (rec) { const r = rec; try { r.stop(); } catch (e) {} setTimeout(() => done(r, true), 700); m.classList.remove("on"); return; }
      if (document.activeElement === ta) ta.blur();
      const r = rec = new SR(); r.lang = MIC_LANG[box.dataset.lang] || "en-US"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
      base = ta.value.trim() ? ta.value.trim() + " " : ""; gotSome = false;
      r.onresult = e => { if (r !== rec) return; gotSome = true; clearTimeout(dog); let t = "", fin = false; for (let i = 0; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) fin = true; } ta.value = base + t; grow();
        if (fin) { try { r.stop(); } catch (x) {} setTimeout(() => done(r, true), 500); } };
      r.onerror = e => { if (r !== rec) return; const er = e && e.error; done(r); if (er === "not-allowed" || er === "service-not-allowed") say(T[2]); else if (er && er !== "aborted" && er !== "no-speech") say(T[3]); };
      r.onend = () => done(r, true);
      /* nothing heard for 8 s -> unlock; any session longer than 20 s -> close it */
      dog = setTimeout(() => { if (r === rec && !gotSome) { done(r); say(T[3]); } }, 8000);
      cap = setTimeout(() => done(r, true), 20000);
      try { r.start(); m.classList.add("on"); m.setAttribute("aria-pressed", "true"); ta.placeholder = T[1]; } catch (e) { done(r); say(T[3]); }
    });
    goBtn.before(m);
  };
  /* the message box grows with the text (up to 4 lines) instead of being a big empty box */
  const grow = () => { if (mode !== "ai") return; ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 120) + "px"; };
  ta.addEventListener("input", grow);
  const check = () => { if (checked) return; checked = true;
    fetch("/api/chat", { headers: { accept: "application/json" } }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.on && A.t) { toAI(); askBtn(); } }).catch(() => {}); };
  /* the assistant has its own button with a clear name; the WhatsApp buttons go straight to WhatsApp again */
  const askBtn = () => {
    if (document.querySelector(".wac-ask")) return;
    const b = el("button", "wac-ask"); b.type = "button"; b.setAttribute("aria-haspopup", "dialog");
    b.innerHTML = '<span class="wac-ask-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5l1.9 5.1 5.1 1.9-5.1 1.9L12 16.5l-1.9-5.1L5 9.5l5.1-1.9zM18.5 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9zM6 15.5l.7 1.8 1.8.7-1.8.7L6 20.5l-.7-1.8-1.8-.7 1.8-.7z"/></svg></span>';
    b.appendChild(el("span", "wac-ask-t", A.ask || A.t));
    b.addEventListener("click", () => box.hidden ? open() : close());
    box.before(b); requestAnimationFrame(() => b.classList.add("on"));
  };
  const ask = async text => {
    log.push({ role: "user", content: text }); bubble("user", text);
    const q = box.querySelector(".wac-q"); if (q) q.remove();
    busy = true; goBtn.disabled = true; const w = bubble("bot", ""); w.classList.add("wac-wait"); w.setAttribute("aria-label", A.wait); w.innerHTML = "<i></i><i></i><i></i>";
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
    if (shown) linkBubble(shown);
    if (m && m[1].trim()) bookBtn(m[1].trim());
  };
  const send = t => { t = (t || "").trim(); if (!t) { ta.focus(); return; }
    if (mode === "ai") { if (busy) return; ta.value = ""; grow(); ask(t.slice(0, 700)); return; }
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
  let raf = 0; const fitSoon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fit(); }); };
  if (vv) { vv.addEventListener("resize", fitSoon); vv.addEventListener("scroll", fitSoon); }
  const kb = on => document.documentElement.classList.toggle("wac-kb", on && phone());
  ta.addEventListener("focus", () => { kb(true); setTimeout(fit, 50); setTimeout(fit, 350); });
  ta.addEventListener("blur", () => { kb(false); setTimeout(fit, 50); setTimeout(fit, 350); });
  const lock = () => { if (locked || !phone()) return; locked = true; savedY = window.scrollY;
    const st = document.body.style; st.position = "fixed"; st.top = -savedY + "px"; st.left = "0"; st.right = "0"; st.width = "100%"; };
  const unlock = () => { if (!locked) return; locked = false;
    const st = document.body.style; st.position = st.top = st.left = st.right = st.width = ""; window.scrollTo({ top: savedY, behavior: "instant" }); };
  const open = () => { check(); box.hidden = false; document.documentElement.classList.add("wac-open"); const k = document.querySelector(".wac-ask"); if (k) k.setAttribute("aria-expanded", "true"); lock(); requestAnimationFrame(() => { box.classList.add("on"); fit(); }); };
  const close = () => { ta.blur(); const k = document.querySelector(".wac-ask"); if (k) k.setAttribute("aria-expanded", "false"); box.classList.remove("on"); document.documentElement.classList.remove("wac-open"); unlock(); setTimeout(() => { box.hidden = true; }, 200); };
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest(".fab, .m-bar .m-wa");
    if (!a) return;
    if (mode === "ai") { document.dispatchEvent(new Event("wac-send")); return; }   // assistant on: WhatsApp buttons open WhatsApp directly
    e.preventDefault(); box.hidden ? open() : close();
  });
  box.querySelector(".wac-x").addEventListener("click", close);
  box.querySelectorAll(".wac-q button").forEach(b => b.addEventListener("click", () => send(b.textContent)));
  form.addEventListener("submit", e => { e.preventDefault(); send(ta.value); });
  ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(ta.value); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) close(); });
  /* warm up the check after the page settles, so the first click already shows the right box */
  setTimeout(check, 1200);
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

/* "Draw your day": tap places in order, draw the route, estimate the time, send on WhatsApp. */
(function () {
  var sec = document.getElementById("s-plan"); if (!sec) return;
  var stops, ui; try { stops = JSON.parse(sec.getAttribute("data-stops")); ui = JSON.parse(sec.getAttribute("data-ui")); } catch (e) { return; }
  var by = {}; stops.forEach(function (s) { by[s.id] = s; });
  var pick = [], ar = document.documentElement.lang === "ar";
  var route = sec.querySelector(".pl-route"), car = sec.querySelector(".pl-car"), list = sec.querySelector(".pl-list"),
      sum = sec.querySelector(".pl-sum"), send = sec.querySelector(".pl-send"), map = sec.querySelector(".pl-map");
  var dg = function (n) { var t = String(n); return ar ? t.replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }).replace(".", "٫") : t; };
  var hours = function () {
    var t = 0; pick.forEach(function (id, i) { var s = by[id]; t += s.h; if (i) { var p = by[pick[i - 1]]; t += (8 + Math.hypot(s.x - p.x, s.y - p.y) * 0.17) / 60; } });
    return Math.max(0.5, Math.round(t * 2) / 2);
  };
  var path = [], len = 0, segs = [];
  var draw = function () {
    path = pick.map(function (id) { return [by[id].x, by[id].y]; });
    route.setAttribute("points", path.map(function (p) { return p.join(","); }).join(" "));
    segs = []; len = 0; for (var i = 1; i < path.length; i++) { var d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push(d); len += d; }
    route.style.strokeDasharray = len + " " + len; route.style.strokeDashoffset = len; route.getBoundingClientRect(); route.style.strokeDashoffset = 0;
    Array.prototype.forEach.call(sec.querySelectorAll(".pl-pin"), function (b) {
      var k = pick.indexOf(b.getAttribute("data-id")); b.setAttribute("aria-pressed", k > -1 ? "true" : "false");
      b.querySelector(".pl-dot").textContent = k > -1 ? dg(k + 1) : "";
    });
    list.innerHTML = "";
    if (!pick.length) { var e = document.createElement("li"); e.className = "pl-empty"; e.textContent = ui.empty; list.appendChild(e); }
    pick.forEach(function (id, i) {
      var li = document.createElement("li"), n = document.createElement("span"), x = document.createElement("button");
      n.className = "pl-n"; n.textContent = dg(i + 1); li.appendChild(n); li.appendChild(document.createTextNode(by[id].n));
      x.type = "button"; x.className = "pl-x"; x.setAttribute("aria-label", ui.remove + " " + by[id].n); x.textContent = "×";
      x.onclick = function () { pick.splice(pick.indexOf(id), 1); draw(); }; li.appendChild(x); list.appendChild(li);
    });
    var h = hours();
    sum.hidden = !pick.length;
    var unit = ar ? (h >= 3 && h <= 10 ? ui.hrs : ui.hr) : (h <= 1 ? ui.hr : ui.hrs);
    sum.querySelector(".pl-t").textContent = ui.total + ": " + dg(h) + " " + unit;
    var f = sum.querySelector(".pl-fit"); f.textContent = h > 10 ? ui.over : ui.fits; f.className = "pl-fit" + (h > 10 ? " over" : "");
    var msg = ui.msg + "\n" + pick.map(function (id, i) { return (i + 1) + ") " + by[id].n; }).join("\n") + (pick.length ? "\n" + ui.time + " " + h + " " + unit : "");
    send.href = ui.wa + encodeURIComponent(msg); send.setAttribute("aria-disabled", pick.length ? "false" : "true");
    car.style.opacity = path.length ? 1 : 0; if (path.length) place(0);
  };
  var place = function (u) {
    var d = u * len, i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
    var a = path[i], b = path[i + 1] || a, r = segs[i] ? d / segs[i] : 0;
    var x = a[0] + (b[0] - a[0]) * r, y = a[1] + (b[1] - a[1]) * r;
    car.style.left = (x / 6) + "%"; car.style.top = (y / 4.2) + "%";
    car.style.transform = "translate(-50%,-80%) scaleX(" + (b[0] < a[0] ? 1 : -1) + ")";
  };
  sec.addEventListener("click", function (ev) {
    var b = ev.target.closest(".pl-pin"); if (b) { var id = b.getAttribute("data-id"), k = pick.indexOf(id); if (k > -1) pick.splice(k, 1); else pick.push(id); draw(); return; }
    if (ev.target.closest(".pl-reset")) { pick = []; draw(); }
    if (ev.target.closest(".pl-send") && !pick.length) { ev.preventDefault(); map.classList.remove("pl-hint"); map.getBoundingClientRect(); map.classList.add("pl-hint"); }
  });
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, on = false, t0 = 0;
  var tick = function (t) { if (!on) return; if (path.length > 1 && len) { var dur = Math.max(3000, len * 14), u = ((t - t0) % (dur + 1200)) / dur; place(Math.min(1, u)); } requestAnimationFrame(tick); };
  if (!still && "IntersectionObserver" in window) new IntersectionObserver(function (es) { var v = es[0].isIntersecting; if (v && !on) { on = true; t0 = performance.now(); requestAnimationFrame(tick); } else if (!v) on = false; }).observe(map);
  draw();
})();

/* Small touches: (1) the hero car card plays a short silent loop once the page has loaded,
   (2) a thin road with a little car shows how far down the page you are,
   (3) seasonal decorations (New Year, Ramadan, Eid) switch on by Cairo date. */
(function () {
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var save = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""));
  var hero = document.querySelector(".v2-hero"); if (!hero) return;
  var lang = (document.documentElement.lang || "en").slice(0, 2);

  /* 1) hero loop */
  var v = hero.querySelector(".v2-loop");
  if (v && !still && !save) {
    var start = function () {
      v.src = v.getAttribute("data-src");
      v.addEventListener("playing", function () { v.classList.add("on"); }, { once: true });
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) { var q = v.play(); if (q && q.catch) q.catch(function () {}); } else v.pause(); }).observe(v);
    };
    var later = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(start, { timeout: 3000 }); };
    if (document.readyState === "complete") later(); else window.addEventListener("load", later, { once: true });
  }

  /* 3) seasons, by Cairo date (?season=newyear|ramadan|eid to preview) */
  var d; try { d = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" })); } catch (e) { d = new Date(); }
  var md = (d.getMonth() + 1) * 100 + d.getDate(), y = d.getFullYear();
  var R = { 2027: [208, 309, 310, 312], 2028: [128, 226, 227, 229], 2029: [116, 214, 215, 217] }[y];   /* Ramadan start/end, Eid al-Fitr start/end (MMDD, approximate) */
  var season = (location.search.match(/[?&]season=(\w+)/) || [])[1] || (md >= 1220 || md <= 107 ? "newyear" : R && md >= R[0] && md <= R[1] ? "ramadan" : R && md >= R[2] && md <= R[3] ? "eid" : "");
  if (!season || season === "newyear" || season === "countdown") return;   /* New Year runs on every page (touches.js) */
  var ny = d.getMonth() === 11 ? y + 1 : y;
  var T = { newyear: { ar: "سنة سعيدة " + ny, en: "Happy New Year " + ny, fr: "Bonne année " + ny, de: "Frohes neues Jahr " + ny, it: "Buon anno " + ny },
            ramadan: { ar: "رمضان كريم", en: "Ramadan Kareem", fr: "Ramadan Kareem", de: "Ramadan Kareem", it: "Ramadan Kareem" },
            eid: { ar: "عيد مبارك", en: "Eid Mubarak", fr: "Aïd Moubarak", de: "Eid Mubarak", it: "Eid Mubarak" } }[season];
  if (!T) return;
  hero.classList.add("ss-" + season);
  var chip = document.createElement("p"); chip.className = "ss-chip"; chip.textContent = T[lang] || T.en;
  var copy = hero.querySelector(".v2-copy"); if (copy) copy.insertBefore(chip, copy.firstChild);
  var deco = document.createElement("div"); deco.className = "ss-deco"; deco.setAttribute("aria-hidden", "true");
  var lantern = '<svg viewBox="0 0 40 90"><path d="M20 0v14" stroke="#B8893A" stroke-width="1.5"/><path d="M13 14h14l-2 6H15z" fill="#B8893A"/><path d="M12 20h16l6 14-6 26H12L6 34z" fill="#F7C873" stroke="#8A5A1F" stroke-width="1.5"/><path d="M14 26h12l4 9-4 18H14l-4-18z" fill="#FFE9B0" opacity=".9"/><path d="M12 60h16l-3 6H15z" fill="#B8893A"/><path d="M20 66v8" stroke="#B8893A" stroke-width="2"/><circle cx="20" cy="76" r="2.5" fill="#B8893A"/></svg>';
  if (season === "newyear") { var h = ""; for (var i = 0; i < 18; i++) h += '<i style="--x:' + Math.round(Math.random() * 100) + '%;--d:' + (Math.random() * 4).toFixed(2) + 's;--s:' + (0.6 + Math.random() * 0.8).toFixed(2) + ';--c:' + ["#F6C453", "#F48FB8", "#9FD3F7", "#ffffff"][i % 4] + '"></i>'; deco.innerHTML = h; }
  else deco.innerHTML = '<span class="ln l1">' + lantern + '</span><span class="ln l2">' + lantern + '</span><span class="ln l3">' + lantern + '</span>';
  hero.appendChild(deco);
})();

/* Art: line drawing draws itself on view; Cairo sky by local Cairo time; name in hieroglyphs. */
(function () {
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* 1) line drawings */
  var lines = document.querySelectorAll(".art-line");
  if (still || !("IntersectionObserver" in window)) Array.prototype.forEach.call(lines, function (l) { l.classList.add("drawn"); });
  else { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("drawn"); io.unobserve(e.target); } }); }, { threshold: 0.35 }); Array.prototype.forEach.call(lines, function (l) { io.observe(l); }); }

  /* 2) sky over the hero, following the real time in Cairo (?sky=dawn|day|golden|sunset|night to preview) */
  var sky = document.querySelector(".v2-hero .sky");
  if (sky) {
    var d; try { d = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" })); } catch (e) { d = new Date(); }
    var SUN = [[6.83, 17.25], [6.58, 17.67], [6.08, 18], [6.5, 19.25], [6, 19.58], [5.92, 19.92], [6.08, 19.92], [6.33, 19.58], [6.58, 19], [6.92, 18.42], [6.33, 17], [6.75, 16.92]][d.getMonth()];
    var h = d.getHours() + d.getMinutes() / 60, up = SUN[0], down = SUN[1];
    var ph = h < up - 0.5 || h > down + 0.75 ? "night" : h < up + 0.6 ? "dawn" : h < down - 1.5 ? "day" : h < down - 0.3 ? "golden" : "sunset";
    var q = (location.search.match(/[?&]sky=(\w+)/) || [])[1]; if (/^(dawn|day|golden|sunset|night)$/.test(q || "")) ph = q;
    sky.setAttribute("data-sky", ph);
    if (ph === "night") { var s = ""; for (var i = 0; i < 34; i++) s += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 70).toFixed(1) + '%;--d:' + (Math.random() * 4).toFixed(2) + 's;--s:' + (0.5 + Math.random()).toFixed(2) + '"></i>'; sky.querySelector(".sky-stars").innerHTML = s; }
    requestAnimationFrame(function () { sky.classList.add("on"); });
  }

  /* 3) name in hieroglyphs (sound-based, for fun) */
  var hs = document.getElementById("s-hiero"); if (!hs) return;
  var G = { a: "\u{1313F}", b: "\u{130C0}", c: "\u{133A1}", d: "\u{130A7}", e: "\u{131CB}", f: "\u{13191}", g: "\u{133BC}", h: "\u{13254}", i: "\u{131CB}", j: "\u{13193}", k: "\u{133A1}", l: "\u{130ED}", m: "\u{13153}", n: "\u{13216}", o: "\u{1336F}", p: "\u{132AA}", q: "\u{1320E}", r: "\u{1308B}", s: "\u{132F4}", t: "\u{133CF}", u: "\u{13171}", v: "\u{13191}", w: "\u{13171}", x: "\u{133A1}\u{132F4}", y: "\u{131CC}", z: "\u{13283}", sh: "\u{13219}", ch: "\u{1337F}", kh: "\u{1340D}", th: "\u{133CF}", ph: "\u{13191}", oo: "\u{13171}", ee: "\u{131CC}" };
  var AR = { "ا": "a", "أ": "a", "إ": "i", "آ": "a", "ء": "a", "ؤ": "u", "ئ": "i", "ب": "b", "ت": "t", "ث": "t", "ج": "j", "ح": "h", "خ": "kh", "د": "d", "ذ": "d", "ر": "r", "ز": "z", "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "g", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "ة": "t", "و": "w", "ي": "y", "ى": "a" };
  var spell = function (name) {
    var t = String(name).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[ً-ْ]/g, "");
    t = t.replace(/[؀-ۿ]/g, function (ch) { return AR[ch] || ""; }).replace(/[^a-z]/g, "");
    var out = "", i = 0;
    while (i < t.length) { var two = t.substr(i, 2); if (G[two] && two.length === 2) { out += G[two]; i += 2; continue; } if (t[i] === t[i - 1]) { i++; continue; } out += G[t[i]] || ""; i++; }
    return out;
  };
  var inp = hs.querySelector("input"), gl = hs.querySelector(".hg-glyphs"), nm = hs.querySelector(".hg-name");
  var draw = function () { var v = inp.value.trim().slice(0, 18); gl.textContent = spell(v) || "\u{13010}"; nm.textContent = v; };
  inp.addEventListener("input", draw); draw();
  hs.querySelector(".hg-save").addEventListener("click", function () {
    var glyphs = Array.from(gl.textContent), name = nm.textContent, W = 1080, H = 1080;
    var go = function () {
      var c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d");
      var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#FBF8F2"); g.addColorStop(1, "#EFE6D8"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      var size = Math.min(110, 760 / Math.max(1, glyphs.length)), cw = Math.max(size * glyphs.length + 120, 320), ch = size + 120, cx = (W - cw) / 2, cy = 330;
      x.strokeStyle = "#B8893A"; x.lineWidth = 8; x.beginPath(); var r = ch / 2;
      x.moveTo(cx + r, cy); x.lineTo(cx + cw - r, cy); x.arc(cx + cw - r, cy + r, r, -Math.PI / 2, Math.PI / 2); x.lineTo(cx + r, cy + ch); x.arc(cx + r, cy + r, r, Math.PI / 2, Math.PI * 1.5); x.stroke();
      x.beginPath(); x.moveTo(cx + cw + 18, cy + 10); x.lineTo(cx + cw + 18, cy + ch - 10); x.stroke();
      x.fillStyle = "#103F49"; x.font = size + "px Hiero"; x.textBaseline = "middle"; x.textAlign = "center";
      glyphs.forEach(function (s, i) { x.fillText(s, cx + 60 + size * (i + 0.5), cy + ch / 2); });
      x.font = "700 64px Amiri, 'IBM Plex Sans Arabic', serif"; x.fillStyle = "#103F49"; x.fillText(name, W / 2, cy + ch + 120);
      x.font = "600 34px Manrope, 'IBM Plex Sans Arabic', sans-serif"; x.fillStyle = "#42766F"; x.fillText("cairovoyage.com", W / 2, H - 90);
      var a = document.createElement("a"); a.download = "name-hieroglyphs.png"; a.href = c.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove();
    };
    if (document.fonts && document.fonts.load) document.fonts.load("100px Hiero", glyphs.join("")).then(go, go); else go();
  });
})();
