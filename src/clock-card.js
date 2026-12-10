/* owner 2026-12-10: tap the Cairo clock in the header -> a small card in the middle of the screen with the time,
   date and the weather in Cairo right now (from /api/weather). Tap anywhere to close it. */
(function () {
  var clk = document.getElementById("cairoClock"); if (!clk) return;
  var loc = clk.dataset.lang || "en", lang = loc.slice(0, 2);
  var T = {
    ar: { t: "القاهرة الآن", w: "درجة الحرارة", lo: "أقل", hi: "أعلى", rain: "مطر متوقع اليوم", norain: "مفيش مطر متوقع اليوم", na: "الطقس مش متاح دلوقتي", tap: "اضغط في أي مكان للإغلاق" },
    en: { t: "Cairo now", w: "Temperature", lo: "Low", hi: "High", rain: "Rain expected today", norain: "No rain expected today", na: "Weather is not available right now", tap: "Tap anywhere to close" },
    fr: { t: "Le Caire maintenant", w: "Température", lo: "Min", hi: "Max", rain: "Pluie prévue aujourd'hui", norain: "Pas de pluie prévue aujourd'hui", na: "Météo indisponible pour le moment", tap: "Touchez n'importe où pour fermer" },
    de: { t: "Kairo jetzt", w: "Temperatur", lo: "Tief", hi: "Hoch", rain: "Heute Regen erwartet", norain: "Heute kein Regen erwartet", na: "Wetter gerade nicht verfügbar", tap: "Zum Schließen irgendwo tippen" },
    it: { t: "Il Cairo ora", w: "Temperatura", lo: "Min", hi: "Max", rain: "Pioggia prevista oggi", norain: "Nessuna pioggia prevista oggi", na: "Meteo non disponibile al momento", tap: "Tocca ovunque per chiudere" }
  }[lang] || null;
  if (!T) return;
  var ICON = function (s) {
    s = s || "";
    if (/thunder/.test(s)) return "⛈️"; if (/snow|sleet/.test(s)) return "🌨️"; if (/rain/.test(s)) return "🌧️";
    if (/fog/.test(s)) return "🌫️"; if (/cloudy/.test(s) && !/partly/.test(s)) return "☁️"; if (/partly|fair/.test(s)) return /night/.test(s) ? "☁️" : "⛅";
    return /night/.test(s) ? "🌙" : "☀️";
  };
  var css = document.createElement("style");
  css.textContent = ".cc-bg{position:fixed;inset:0;z-index:90;background:rgba(11,47,55,.45);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);display:grid;place-items:center;padding:20px;opacity:0;transition:opacity .2s}.cc-bg.on{opacity:1}"
    + ".cc{width:min(320px,100%);background:#F7F5EF;border:1px solid rgba(201,160,74,.6);border-radius:24px;box-shadow:0 30px 70px rgba(8,36,42,.4);overflow:hidden;text-align:center;color:#24343A;transform:scale(.94);transition:transform .2s}.cc-bg.on .cc{transform:none}"
    + ".cc-top{background:linear-gradient(135deg,#103F49,#0B2F37);color:#F7F5EF;padding:18px 16px 16px;border-bottom:2px solid #C9A04A}.cc-top small{display:block;color:#DCCBB2;font-size:.85rem;letter-spacing:.04em}"
    + ".cc-time{display:block;font-size:2.6rem;font-weight:700;line-height:1.15;margin:4px 0 2px}.cc-date{display:block;font-size:.9rem;color:#DCCBB2}"
    + ".cc-w{padding:16px}.cc-temp{display:flex;align-items:center;justify-content:center;gap:10px;font-size:2.2rem;font-weight:700;color:#103F49}.cc-temp i{font-style:normal;font-size:2.2rem}"
    + ".cc-sub{margin:6px 0 0;font-size:.9rem;color:#42766F}.cc-rain{margin:8px 0 0;font-size:.88rem;color:#24343A}.cc-tap{display:block;margin:-4px 0 14px;font-size:.75rem;color:#6B7A80}"
    + ".hdr-clock{cursor:pointer}@media (prefers-reduced-motion:reduce){.cc-bg,.cc{transition:none}}";
  document.head.appendChild(css);
  clk.setAttribute("role", "button"); clk.setAttribute("tabindex", "0"); clk.setAttribute("aria-haspopup", "dialog");
  var data = null, bg = null, timer = 0;
  var fmt = function (o) { try { return new Intl.DateTimeFormat(loc, Object.assign({ timeZone: "Africa/Cairo" }, o)).format(new Date()); } catch (e) { return ""; } };
  var paintW = function () {
    var box = bg && bg.querySelector(".cc-w"); if (!box) return;
    if (data === null) { box.innerHTML = '<div class="cc-temp">…</div>'; return; }
    if (!data || data.temp == null) { box.innerHTML = '<p class="cc-sub">' + T.na + "</p>"; return; }
    box.innerHTML = '<div class="cc-temp" aria-label="' + T.w + '"><i aria-hidden="true">' + ICON(data.sky) + "</i>" + data.temp + "°C</div>"
      + '<p class="cc-sub">' + T.lo + " " + data.low + "° · " + T.hi + " " + data.high + "°</p>"
      + '<p class="cc-rain">' + (data.rain > 0.2 ? "☔ " + T.rain : T.norain) + "</p>";
  };
  var paintT = function () { if (!bg) return; bg.querySelector(".cc-time").textContent = fmt({ hour: "numeric", minute: "2-digit" }); bg.querySelector(".cc-date").textContent = fmt({ weekday: "long", day: "numeric", month: "long" }); };
  var close = function () { if (!bg) return; var b = bg; bg = null; clearInterval(timer); b.classList.remove("on"); setTimeout(function () { b.remove(); }, 200); clk.focus && clk.focus(); };
  var open = function () {
    if (bg) return close();
    bg = document.createElement("div"); bg.className = "cc-bg"; bg.setAttribute("role", "dialog"); bg.setAttribute("aria-label", T.t);
    bg.innerHTML = '<div class="cc"><div class="cc-top"><small>' + T.t + '</small><b class="cc-time"></b><span class="cc-date"></span></div><div class="cc-w"></div><small class="cc-tap">' + T.tap + "</small></div>";
    bg.addEventListener("click", close);
    document.body.appendChild(bg); paintT(); paintW(); timer = setInterval(paintT, 15000);
    requestAnimationFrame(function () { bg && bg.classList.add("on"); });
    if (!data) fetch("/api/weather").then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { data = j; paintW(); }).catch(function () { data = {}; paintW(); });
  };
  clk.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); open(); });
  clk.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  window.addEventListener("scroll", close, { passive: true });
})();
