
/* Touches on every page: a thin road with a little car that shows scroll progress, and the New Year
   celebration (Dec 20 - Jan 7, Cairo time): fireworks once per visit, the car in a party hat pulling a
   year banner, a greeting pill with a countdown on Dec 31, and a gold offer strip.
   Preview: ?season=newyear, or ?season=countdown (midnight 20 seconds from now). */
(function () {
  if (window.__cvTouches) return; window.__cvTouches = 1;
  /* iPhone only applies :active styles when the page listens to touches */
  document.addEventListener("touchstart", function () {}, { passive: true });
  /* date fields: show a placeholder while empty */
  var DPH = { ar: "اختر التاريخ", en: "Choose a date", fr: "Choisir une date", de: "Datum wählen", it: "Scegli una data" }[(document.documentElement.lang || "en").slice(0, 2)] || "Choose a date";
  Array.prototype.forEach.call(document.querySelectorAll(".v2-f input[type=date]"), function (inp) {
    var f = inp.closest(".v2-f"), ph = document.createElement("span"); ph.className = "dt-ph"; ph.setAttribute("aria-hidden", "true"); ph.textContent = DPH; inp.after(ph);
    var sync = function () { f.classList.toggle("dt-empty", !inp.value); }; inp.addEventListener("input", sync); inp.addEventListener("change", sync); sync();
  });
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lang = (document.documentElement.lang || "en").slice(0, 2), ar = lang === "ar", rtl = document.documentElement.dir === "rtl";
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };
  var cairo = function () { try { return new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" })); } catch (e) { return new Date(); } };
  var now = cairo(), md = (now.getMonth() + 1) * 100 + now.getDate();
  var q = (location.search.match(/[?&]season=(\w+)/) || [])[1];
  var party = q === "newyear" || q === "countdown" || (!q && (md >= 1220 || md <= 107));
  var year = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  var dg = function (s) { return ar ? String(s).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }) : String(s); };

  /* ---- scroll road ---- */
  var carSvg = function () {
    var body = '<path d="M18 70 Q16 50 34 46 L58 22 Q64 16 74 16 H140 Q150 16 156 24 L176 46 Q190 50 190 66 V80 Q190 86 184 86 H24 Q18 86 18 80Z" fill="#F48FB8" stroke="#1F2A44" stroke-width="8"/><path d="M66 26 H104 V46 H50Z M112 26 H140 Q146 26 150 32 L162 46 H112Z" fill="#DDF0FF" stroke="#1F2A44" stroke-width="6"/><circle cx="56" cy="86" r="18" fill="#1F2A44"/><circle cx="148" cy="86" r="18" fill="#1F2A44"/>';
    if (!party) return '<svg class="sr-car" viewBox="0 0 200 110">' + body + '</svg>';
    /* car faces left; the banner trails on its right. In LTR the whole rig is mirrored, so the text is mirrored back. */
    var tx = rtl ? '' : ' transform="translate(586 0) scale(-1 1)"';
    return '<svg class="sr-car party" viewBox="0 -40 380 150">' + body
      + '<path d="M86 17 L104 -30 L122 17Z" fill="#F6C453" stroke="#1F2A44" stroke-width="5"/><path d="M92 2 L116 2 M96 -12 L112 -12" stroke="#D9467F" stroke-width="5"/><circle cx="104" cy="-32" r="9" fill="#D9467F" stroke="#1F2A44" stroke-width="4"/>'
      + '<path d="M188 58 Q205 40 222 52" fill="none" stroke="#1F2A44" stroke-width="4"/>'
      + '<rect x="222" y="22" width="150" height="66" rx="16" fill="#F6C453" stroke="#1F2A44" stroke-width="5"/>'
      + '<text x="297" y="72" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="48" fill="#1F2A44"' + tx + '>' + year + '</text></svg>';
  };
  var road = document.createElement("div"); road.className = "sr-road" + (party ? " party" : ""); road.setAttribute("aria-hidden", "true");
  road.innerHTML = '<i class="sr-fill"></i>' + carSvg();
  document.body.appendChild(road);
  var fill = road.querySelector(".sr-fill"), car = road.querySelector(".sr-car"), ticking = false;
  var upd = function () {
    ticking = false; var h = document.documentElement.scrollHeight - innerHeight, u = h > 0 ? Math.min(1, Math.max(0, scrollY / h)) : 0;
    fill.style.transform = "scaleX(" + u + ")";
    car.style.transform = "translateX(" + ((rtl ? -1 : 1) * u * (road.clientWidth - car.getBoundingClientRect().width)) + "px)" + (rtl ? "" : " scaleX(-1)");
    road.classList.toggle("on", scrollY > 120 || party);
    if (pill && !pill.classList.contains("cd")) pill.classList.toggle("away", scrollY > 260);
  };
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener("resize", function () { place(); upd(); });

  if (!party) { var pill = null, place = function () {}; upd(); return; }

  /* ---- gold offer strip ---- */
  var strip = document.querySelector(".of-strip"); if (strip) strip.classList.add("of-gold");

  /* ---- greeting pill + Dec 31 countdown ---- */
  var T = { ar: ["سنة سعيدة {y}", "باقي {t} على {y}"], en: ["Happy New Year {y}", "{y} in {t}"], fr: ["Bonne année {y}", "{y} dans {t}"], de: ["Frohes neues Jahr {y}", "{y} in {t}"], it: ["Buon anno {y}", "{y} tra {t}"] }[lang] || ["Happy New Year {y}", "{y} in {t}"];
  var CLOSE = { ar: "إغلاق", en: "Close", fr: "Fermer", de: "Schließen", it: "Chiudi" }[lang] || "Close";
  var target = null;
  if (q === "countdown") target = Date.now() + 20000;
  else if (now.getMonth() === 11 && now.getDate() === 31) target = Date.now() + ((24 - now.getHours()) * 3600 - now.getMinutes() * 60 - now.getSeconds()) * 1000;
  var pill = null;
  if (ss("cv-ny-x") !== "1") {
    pill = document.createElement("div"); pill.className = "ny-pill"; pill.setAttribute("role", "status");
    pill.innerHTML = '<span class="ny-spark" aria-hidden="true"></span><span class="ny-t"></span><button type="button" class="ny-x" aria-label="' + CLOSE + '">×</button>';
    document.body.appendChild(pill);
    pill.querySelector(".ny-x").onclick = function () { pill.remove(); pill = null; ss("cv-ny-x", "1"); };
  }
  var place = function () { if (!pill) return; var hd = document.querySelector(".hdr, header"), st = document.querySelector(".of-strip:not([hidden])");
    var b = hd ? hd.getBoundingClientRect().bottom : 60; if (st && scrollY < 50) b = Math.max(b, st.getBoundingClientRect().bottom);
    pill.style.top = Math.max(10, Math.min(b, 170) + 10) + "px"; };
  var two = function (n) { return (n < 10 ? "0" : "") + n; };
  var tick = function () {
    if (!pill) return;
    var t = pill.querySelector(".ny-t");
    if (target) {
      var left = Math.max(0, Math.round((target - Date.now()) / 1000));
      if (left > 0) { pill.classList.add("cd"); t.textContent = T[1].replace("{y}", dg(year)).replace("{t}", dg(two(Math.floor(left / 3600)) + ":" + two(Math.floor(left % 3600 / 60)) + ":" + two(left % 60))); setTimeout(tick, 1000); return; }
      target = null; pill.classList.remove("cd"); pill.classList.add("boom"); fireworks(6500);
    }
    t.textContent = T[0].replace("{y}", dg(year));
  };
  place(); tick(); upd();

  /* ---- fireworks (canvas, a few seconds, once per visit) ---- */
  function fireworks(ms) {
    if (still) return;
    var cv = document.createElement("canvas"); cv.className = "fw-canvas"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv);
    var x = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1), W, H;
    var size = function () { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }; size();
    var COLS = ["#F6C453", "#F48FB8", "#9FD3F7", "#ffffff", "#D9467F", "#3E8ED8"], rockets = [], sparks = [], t0 = performance.now(), last = 0;
    var launch = function () { rockets.push({ x: W * (0.15 + Math.random() * 0.7), y: H, vy: -(H * 0.011 + Math.random() * H * 0.004), ty: H * (0.12 + Math.random() * 0.3), c: COLS[Math.random() * COLS.length | 0] }); };
    var burst = function (r) { var n = 60 + (Math.random() * 24 | 0); for (var i = 0; i < n; i++) { var a = Math.PI * 2 * i / n, sp = 2 + Math.random() * 3.2; sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: Math.random() < .25 ? "#ffffff" : r.c }); } };
    var frame = function (t) {
      var el = t - t0; x.clearRect(0, 0, W, H);
      if (el < ms - 1200 && t - last > 380) { last = t; launch(); if (Math.random() < .5) launch(); }
      rockets = rockets.filter(function (r) { r.y += r.vy; x.fillStyle = r.c; x.beginPath(); x.arc(r.x, r.y, 2.2, 0, 7); x.fill(); if (r.y <= r.ty) { burst(r); return false; } return true; });
      sparks = sparks.filter(function (s) { s.x += s.vx; s.y += s.vy; s.vy += 0.045; s.vx *= 0.985; s.life -= 0.013; x.globalAlpha = Math.max(0, s.life); x.fillStyle = s.c; x.beginPath(); x.arc(s.x, s.y, 2.8, 0, 7); x.fill(); x.globalAlpha = 1; return s.life > 0; });
      if (el < ms || sparks.length) requestAnimationFrame(frame); else cv.remove();
    };
    addEventListener("resize", size); requestAnimationFrame(frame);
  }
  if (!target && ss("cv-fw") !== "1") {
    var go = function () { setTimeout(function () { ss("cv-fw", "1"); fireworks(3800); }, 700); };
    if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
  }
})();
