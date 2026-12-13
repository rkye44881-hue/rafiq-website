/* Cairo layover page: reveal on scroll, live Cairo clock, split-flap board text, and the planner (day plan with times). */
(function () {
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ar = document.documentElement.lang === "ar";
  var dg = function (s) { return ar ? String(s).replace(/\d/g, function (x) { return "٠١٢٣٤٥٦٧٨٩"[x]; }) : String(s); };
  /* reveal */
  var rv = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !still) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .15, rootMargin: "0px 0px -40px 0px" }); Array.prototype.forEach.call(rv, function (e) { io.observe(e); }); }
  else Array.prototype.forEach.call(rv, function (e) { e.classList.add("in"); });
  /* Cairo clock on the board */
  var ck = document.getElementById("loClock");
  var tickC = function () { try { ck.textContent = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit" }).format(new Date()) + " CAI"; } catch (e) {} };
  if (ck) { tickC(); setInterval(tickC, 20000); }
  /* split-flap */
  if (!still) {
    var CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    Array.prototype.forEach.call(document.querySelectorAll(".lo-row .fl"), function (el, k) {
      var fin = el.getAttribute("data-t"); if (!/^[\x00-\x7F✈ &éèàüäöß'\-]+$/.test(fin)) return;
      var n = 0, max = 16 + k * 5;
      var t = setInterval(function () { n++; el.textContent = fin.split("").map(function (ch, i) { return ch === " " || n > max * (i + 1) / fin.length ? ch : CH[Math.random() * CH.length | 0]; }).join(""); if (n > max) { clearInterval(t); el.textContent = fin; } }, 45);
    });
  }
  /* planner */
  var pass = document.querySelector(".lo-pass"); if (!pass) return;
  var L; try { L = JSON.parse(pass.getAttribute("data-l")); } catch (e) { return; }
  var a = document.getElementById("loA"), d = document.getElementById("loD"), day = document.getElementById("loDay");
  var mins = function (v) { var p = String(v || "").split(":"); return p.length < 2 ? null : (+p[0]) * 60 + (+p[1]); };
  var hhmm = function (m) { m = ((Math.round(m / 5) * 5 % 1440) + 1440) % 1440; return dg(("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2)); };
  var dur = function (m) { return dg(Math.floor(m / 60)) + " " + L.h + (m % 60 ? " " + dg(m % 60) + " " + L.m : ""); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var run = function () {
    var A = mins(a.value), D = mins(d.value); if (A === null || D === null) return;
    if (D <= A) D += 1440;
    var start = A + 60, leave = D - 180, free = leave - start, k = free < 360 ? 0 : free < 480 ? 1 : 2;
    var H = document.getElementById("loH"), Lv = document.getElementById("loL"), Pp = document.getElementById("loP"), S = document.getElementById("loS"), bar = document.getElementById("loBar");
    Pp.textContent = hhmm(D - 120); Lv.textContent = hhmm(leave);
    var rows = [[A, L.land, 1], [start, L.meet, 0]];
    if (free < 180) { H.textContent = free > 0 ? dur(free) : "—"; S.textContent = L.short; S.className = "warn"; bar.style.width = "8%"; }
    else {
      H.textContent = dur(free); S.className = "";
      S.textContent = L.names[k] + (free > 600 ? " · " + L.long : "");
      bar.style.width = Math.min(100, free / 6) + "%";
      var drive = k === 0 ? 25 : 75, stops = L.stops[k], slot = (free - drive) / stops.length;
      stops.forEach(function (s, i) { rows.push([start + drive + slot * i, s, 0]); });
    }
    rows.push([leave, L.back, 0], [D, L.fly, 1]);
    day.innerHTML = rows.map(function (r, i) { return '<li style="--k:' + i + '"' + (r[2] ? ' class="air"' : '') + '><time>' + hhmm(r[0]) + '</time><i></i><span>' + (r[2] ? "✈ " : "") + esc(r[1]) + '</span></li>'; }).join("");
    document.getElementById("loWA").href = L.wa + encodeURIComponent(L.msg.replace("{a}", a.value).replace("{d}", d.value));
  };
  Array.prototype.forEach.call(pass.querySelectorAll(".lo-tp"), function (tp) {
    var hi = tp.querySelector("input"), sh = tp.querySelector(".lo-th"), sm = tp.querySelector(".lo-tm2");
    var upd = function () { hi.value = sh.value + ":" + sm.value; run(); };
    sh.addEventListener("change", upd); sm.addEventListener("change", upd);
  });
  run();
})();
/* video: load only when tapped */
(function () {
  var b = document.querySelector(".lo-vbtn"); if (!b) return;
  b.addEventListener("click", function () {
    var v = document.createElement("video");
    v.src = b.getAttribute("data-src"); v.controls = true; v.autoplay = true; v.playsInline = true; v.setAttribute("playsinline", "");
    v.poster = b.querySelector("img").currentSrc || b.querySelector("img").src;
    b.replaceWith(v); var p = v.play(); if (p && p.catch) p.catch(function () {});
  });
})();
