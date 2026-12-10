
/* Price calculator (home + prices pages): airport / day with driver / city to city -> final price + WhatsApp. */
(function () {
  var sec = document.getElementById("s-price"); if (!sec) return;
  var cars, inter, ui; try { cars = JSON.parse(sec.getAttribute("data-cars")); inter = JSON.parse(sec.getAttribute("data-inter")); ui = JSON.parse(sec.getAttribute("data-ui")); } catch (e) { return; }
  var lang = (document.documentElement.lang || "en").slice(0, 2), ar = lang === "ar";
  var q = function (s) { return sec.querySelector(s); }, qa = function (s) { return sec.querySelectorAll(s); };
  var st = { t: 0, car: 0, dest: 0, rt: false, days: 1, z: false }, shown = 0;
  var dg = function (v) { var s = String(v); return ar ? s.replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }) : s; };
  var money = function (v) { return lang === "en" ? "$" + v : (ar ? dg(v) + "$" : v + " $"); };
  var price = function () {
    var c = cars[st.car] || cars[0], z = st.z ? 10 : 0;
    if (st.t === 0) return (c.a + z) * (st.rt ? 2 : 1);
    if (st.t === 1) return (c.d + z) * st.days;
    var d = inter[st.dest] || inter[0]; return st.rt && d.rt ? d.rt : d.ow;
  };
  var dayTxt = function () { var n = st.days; if (!ar) return n + " " + (n === 1 ? ui.day : ui.dayN); return n === 1 ? "يوم واحد" : n === 2 ? "يومان" : n <= 10 ? dg(n) + " أيام" : dg(n) + " يومًا"; };
  var what = function () {
    var c = cars[st.car] || cars[0];
    if (st.t === 0) return ui.tabs[0] + " · " + c.n + " · " + (st.rt ? ui.rt : ui.ow) + (st.z ? " · " + ui.zayed : "");
    if (st.t === 1) return ui.tabs[1] + " · " + c.n + " · " + dayTxt() + (st.z ? " · " + ui.zayed : "");
    var d = inter[st.dest] || inter[0]; return ui.from + (ar ? " ← " : " → ") + d.n + " · " + (st.rt && d.rt ? ui.rtCity : ui.ow);
  };
  var anim = function (to) {
    var el = q(".cc-price"), from = shown, t0 = performance.now(), still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    shown = to; el.classList.remove("pop"); el.getBoundingClientRect(); el.classList.add("pop");
    if (still || !from) { el.textContent = money(to); return; }
    (function f(t) { var u = Math.min(1, (t - t0) / 450); el.textContent = money(Math.round(from + (to - from) * (1 - Math.pow(1 - u, 3)))); if (u < 1) requestAnimationFrame(f); })(t0);
  };
  var draw = function () {
    Array.prototype.forEach.call(qa(".cc-tab"), function (b, i) { b.setAttribute("aria-selected", i === st.t ? "true" : "false"); });
    Array.prototype.forEach.call(qa(".cc-chip.car"), function (b, i) { b.setAttribute("aria-pressed", i === st.car ? "true" : "false"); });
    Array.prototype.forEach.call(qa(".cc-chip.dest"), function (b, i) { b.setAttribute("aria-pressed", i === st.dest ? "true" : "false"); });
    q(".cc-cars").hidden = st.t === 2; q(".cc-dest").hidden = st.t !== 2; q(".cc-days").hidden = st.t !== 1; q(".cc-zayed").hidden = st.t === 2;
    var d = inter[st.dest] || inter[0], canRt = st.t === 0 || (st.t === 2 && d.rt);
    q(".cc-trip").hidden = st.t === 1;
    var rtB = q('.cc-opt[data-v="rt"]'); rtB.hidden = !canRt; rtB.textContent = st.t === 2 ? ui.rtCity : ui.rt;
    if (!canRt) st.rt = false;
    Array.prototype.forEach.call(qa(".cc-opt"), function (b) { b.setAttribute("aria-pressed", (b.getAttribute("data-v") === "rt") === st.rt ? "true" : "false"); });
    q(".cc-dn").textContent = dg(st.days); q(".cc-z").checked = st.z;
    var notes = JSON.parse(q(".cc-note").getAttribute("data-n")); q(".cc-note").textContent = notes[st.t];
    var p = price(), w = what(); anim(p); q(".cc-what").textContent = w;
    q(".cc-book").href = ui.wa + encodeURIComponent(ui.msg + "\n" + w + "\n" + money(p).replace(/[٠-٩]/g, function (x) { return "٠١٢٣٤٥٦٧٨٩".indexOf(x); }));
  };
  sec.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !sec.contains(b)) return;
    if (b.classList.contains("cc-tab")) { st.t = +b.getAttribute("data-t"); st.rt = false; }
    else if (b.classList.contains("car")) st.car = +b.getAttribute("data-i");
    else if (b.classList.contains("dest")) st.dest = +b.getAttribute("data-i");
    else if (b.classList.contains("cc-opt")) st.rt = b.getAttribute("data-v") === "rt";
    else if (b.classList.contains("cc-plus")) st.days = Math.min(30, st.days + 1);
    else if (b.classList.contains("cc-minus")) st.days = Math.max(1, st.days - 1);
    else return;
    draw();
  });
  q(".cc-z").addEventListener("change", function (e) { st.z = e.target.checked; draw(); });
  draw();
})();
