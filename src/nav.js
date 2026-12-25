/* inner pages: the menu drawer and the Cairo clock (the home page has the same code in app.js) */
(function () {
  var hdr = document.getElementById("hdr"), mb = document.getElementById("menuBtn"), nav = document.getElementById("nav");
  if (hdr && mb && nav) {
    var close = function () { if (hdr.classList.contains("open")) { hdr.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); } };
    mb.addEventListener("click", function () { var o = hdr.classList.toggle("open"); mb.setAttribute("aria-expanded", o); });
    nav.addEventListener("click", close);
    window.addEventListener("scroll", close, { passive: true });
    document.addEventListener("pointerdown", function (e) { if (!hdr.contains(e.target)) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }
  var el = document.getElementById("cairoClock"); if (!el) return;
  var f; try { f = new Intl.DateTimeFormat(el.dataset.lang, { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit" }); } catch (e) { return; }
  var tick = function () { el.querySelector("b").textContent = f.format(new Date()); };
  tick(); el.hidden = false; setInterval(tick, 20000);
})();

/* owner rule 2026-12-09: no download option on site videos (hides the browser's download button and the right-click menu on videos) */
(function () {
  var fix = function (v) { if (v.dataset.nodl) return; v.dataset.nodl = "1"; v.setAttribute("controlsList", "nodownload noplaybackrate"); v.setAttribute("disablePictureInPicture", ""); v.setAttribute("disableRemotePlayback", ""); };
  var all = function () { Array.prototype.forEach.call(document.querySelectorAll("video"), fix); };
  all();
  document.addEventListener("contextmenu", function (e) { if (e.target && e.target.closest && e.target.closest("video")) e.preventDefault(); });
  if (window.MutationObserver) new MutationObserver(all).observe(document.documentElement, { childList: true, subtree: true });
})();

/* floating glass header (design touch 12-20): adds .is-float once the page scrolls, for a stronger glass and shadow */
(function () {
  var h = document.getElementById("hdr"); if (!h) return;
  var t = 0, f = function () { t = 0; h.classList.toggle("is-float", window.scrollY > 12); };
  window.addEventListener("scroll", function () { if (!t) { t = 1; requestAnimationFrame(f); } }, { passive: true }); f();
})();

/* tap feedback on booking / WhatsApp buttons (design touch 12-20): a light sweep and a soft gold ring on each press */
(function () {
  var SEL = ".v2-btn,.v2-send,.v2-fbook,.cc-book,.btn-wa-h,.m-book,.loh-btn,.mm-wa,.hdr .btn";
  document.addEventListener("pointerdown", function (e) {
    var b = e.target && e.target.closest && e.target.closest(SEL); if (!b) return;
    b.classList.remove("cv-tap"); void b.offsetWidth; b.classList.add("cv-tap");
    setTimeout(function () { b.classList.remove("cv-tap"); }, 650);
  }, { passive: true });
})();
