/* Ramadan page: reveal on scroll + live countdown to the expected start of Ramadan (Cairo time) */
(function () {
  var els = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (e) { io.observe(e); });
  } else els.forEach(function (e) { e.classList.add("in"); });
  var cd = document.querySelector(".rm-cd"); if (!cd) return;
  var target = Date.parse(cd.getAttribute("data-target")), ar = cd.getAttribute("data-ar") === "1";
  var dg = function (n) { var s = (n < 10 ? "0" : "") + n; return ar ? s.replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }) : s; };
  var set = function (k, v) { var b = cd.querySelector('[data-u="' + k + '"]'); if (b) b.textContent = dg(v); };
  function tick() {
    var ms = target - Date.now();
    if (ms <= 0) { cd.classList.add("on"); cd.querySelector("p").textContent = cd.getAttribute("data-on"); return; }
    var s = Math.floor(ms / 1000);
    set("d", Math.floor(s / 86400)); set("h", Math.floor(s % 86400 / 3600)); set("m", Math.floor(s % 3600 / 60)); set("s", s % 60);
    setTimeout(tick, 1000);
  }
  tick();
})();
/* iftar / imsak + prayer times: switch to today's row during Ramadan, count down to iftar or imsak, mark the next prayer */
(function () {
  var g = document.querySelector(".rm-tgrid"); if (!g) return;
  var rows; try { rows = JSON.parse(g.getAttribute("data-times")); } catch (e) { return; }
  var lang = g.getAttribute("data-lang"), am = g.getAttribute("data-am"), pm = g.getAttribute("data-pm");
  var K = ["imsak", "fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
  var now = function () { var p = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date()); var o = {}; p.forEach(function (x) { o[x.type] = x.value; }); return o; };
  var ar = function (s) { return lang === "ar" ? String(s).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }) : String(s); };
  var fmt = function (m) { var H = Math.floor(m / 60) % 24, M = m % 60, mm = (M < 10 ? "0" : "") + M; if (lang === "ar" || lang === "en") { var h = H % 12 || 12; return ar(h + ":" + mm + " " + (H >= 12 ? pm : am)); } return H + ":" + mm; };
  var n = now(), key = n.year + "-" + n.month + "-" + n.day, idx = -1;
  rows.forEach(function (r, i) { var k = r[0] + "-" + ("0" + r[1]).slice(-2) + "-" + ("0" + r[2]).slice(-2); if (k === key) idx = i; });
  if (idx < 0) return;
  var r = rows[idx];
  K.forEach(function (k, i) { g.querySelectorAll('[data-k="' + k + '"]').forEach(function (b) { b.textContent = fmt(r[3 + i]); }); });
  var day = g.querySelector("[data-day]"), months = JSON.parse(g.getAttribute("data-months"));
  if (day) day.textContent = g.getAttribute("data-today").replace("{n}", ar(idx + 1)) + " · " + ar(r[2]) + " " + months[r[1] - 1];
  var tr = document.querySelector('.rm-imtab tr[data-date="' + key + '"]'); if (tr) tr.classList.add("td");
  var cd = g.querySelector("[data-cd]"), nx = g.querySelector("[data-next]");
  function tick() {
    var t = now(), cur = (+t.hour) * 3600 + (+t.minute) * 60 + (+t.second);
    var ifs = r[3 + 5] * 60, ims = (rows[idx + 1] ? rows[idx + 1][3] : r[3]) * 60 + 86400, todayIms = r[3] * 60;
    var target, lb;
    if (cur < todayIms) { target = todayIms; lb = cd.getAttribute("data-tm"); }
    else if (cur < ifs) { target = ifs; lb = cd.getAttribute("data-ti"); }
    else { target = ims; lb = cd.getAttribute("data-tm"); }
    var s = target - cur, h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    cd.hidden = false; cd.textContent = lb + ": " + ar(h + ":" + ("0" + m).slice(-2) + ":" + ("0" + sec).slice(-2));
    var lis = g.querySelectorAll(".rm-prlist li"), next = null;
    for (var i = 1; i < K.length; i++) { if (r[3 + i] * 60 > cur) { next = K[i]; break; } }
    lis.forEach(function (li) { li.classList.toggle("nx", li.getAttribute("data-p") === next); });
    if (nx && next) { nx.hidden = false; nx.textContent = nx.getAttribute("data-lb") + ": " + g.querySelector('.rm-prlist li[data-p="' + next + '"] .rm-prn').textContent; }
    setTimeout(tick, 1000);
  }
  tick();
})();
