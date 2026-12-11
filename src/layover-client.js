/* Cairo layover page: split-flap board text, and the layover planner. */
(function () {
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!still) {
    var CH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    Array.prototype.forEach.call(document.querySelectorAll(".lo-row .fl"), function (el, k) {
      var fin = el.getAttribute("data-t"); if (!/^[\x00-\x7F✈ &éèàüäöß'\-]+$/.test(fin)) return;
      var n = 0, max = 14 + k * 4;
      var t = setInterval(function () { n++; el.textContent = fin.split("").map(function (ch, i) { return ch === " " || n > max * (i + 1) / fin.length ? ch : CH[Math.random() * CH.length | 0]; }).join(""); if (n > max) { clearInterval(t); el.textContent = fin; } }, 45);
    });
  }
  var pass = document.querySelector(".lo-pass"); if (!pass) return;
  var L; try { L = JSON.parse(pass.getAttribute("data-l")); } catch (e) { return; }
  var a = document.getElementById("loA"), d = document.getElementById("loD");
  var ar = document.documentElement.lang === "ar";
  var dg = function (s) { return ar ? String(s).replace(/\d/g, function (x) { return "٠١٢٣٤٥٦٧٨٩"[x]; }) : String(s); };
  var mins = function (v) { var p = String(v || "").split(":"); return p.length < 2 ? null : (+p[0]) * 60 + (+p[1]); };
  var hhmm = function (m) { m = ((m % 1440) + 1440) % 1440; return dg(("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2)); };
  var dur = function (m) { return dg(Math.floor(m / 60)) + " " + L.h + (m % 60 ? " " + dg(m % 60) + " " + L.m : ""); };
  var run = function () {
    var A = mins(a.value), D = mins(d.value); if (A === null || D === null) return;
    if (D <= A) D += 1440;
    var start = A + 60, leave = D - 180, free = leave - start;
    var H = document.getElementById("loH"), Lv = document.getElementById("loL"), Pp = document.getElementById("loP"), S = document.getElementById("loS"), bar = document.getElementById("loBar");
    Pp.textContent = hhmm(D - 120); Lv.textContent = hhmm(leave);
    if (free < 180) { H.textContent = free > 0 ? dur(free) : "—"; S.textContent = L.short; S.className = "warn"; bar.style.width = "8%"; }
    else {
      H.textContent = dur(free); S.className = "";
      S.textContent = (free < 360 ? L.plans[0] : free < 480 ? L.plans[1] : L.plans[2]) + (free > 600 ? " · " + L.long : "");
      bar.style.width = Math.min(100, free / 6) + "%";
    }
    document.getElementById("loWA").href = L.wa + encodeURIComponent(L.msg.replace("{a}", a.value).replace("{d}", d.value));
  };
  a.addEventListener("input", run); d.addEventListener("input", run); run();
})();
