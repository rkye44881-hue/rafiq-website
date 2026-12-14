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
