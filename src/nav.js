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
