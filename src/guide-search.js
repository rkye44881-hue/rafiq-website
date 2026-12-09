"use strict";
/* search in the Cairo & Giza guide: filters chapters and place cards, opens matches, highlights the words */
(function () {
  var box = document.getElementById("encQ");
  if (!box) return;
  function norm(t) {
    return (t || "").toLowerCase().replace(/[ً-ٟـ]/g, "").replace(/[إأآا]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
  }
  var chapters = Array.prototype.slice.call(document.querySelectorAll(".enc-ch"));
  var places = Array.prototype.slice.call(document.querySelectorAll(".gplace"));
  var blocks = [];
  chapters.forEach(function (ch) {
    var list = Array.prototype.slice.call(ch.querySelectorAll(".enc-body p, .enc-body h3, .enc-body h4"));
    list.forEach(function (el) { el.setAttribute("data-orig", el.innerHTML); });
    ch.setAttribute("data-open", ch.open ? "1" : "0");
  });
  places.forEach(function (pl) { pl.setAttribute("data-orig", pl.innerHTML); });
  function esc(t) { return t.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function highlight(el, words) {
    var raw = el.getAttribute("data-orig");
    var tmp = document.createElement("div"); tmp.innerHTML = raw;
    var text = tmp.textContent;
    var out = esc(text);
    words.forEach(function (w) {
      var re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      out = out.replace(re, function (m) { return "<mark>" + m + "</mark>"; });
    });
    el.innerHTML = out;
  }
  function run() {
    var q = norm(box.value);
    var words = q ? q.split(" ").filter(Boolean) : [];
    var count = 0;
    chapters.forEach(function (ch) {
      var ps = Array.prototype.slice.call(ch.querySelectorAll(".enc-body p, .enc-body h3, .enc-body h4"));
      ps.forEach(function (el) { el.innerHTML = el.getAttribute("data-orig"); });
      if (!words.length) { ch.hidden = false; ch.open = ch.getAttribute("data-open") === "1"; return; }
      var all = norm(ch.textContent);
      var hit = words.every(function (w) { return all.indexOf(w) > -1; });
      ch.hidden = !hit;
      if (hit) {
        count++; ch.open = true;
        ps.forEach(function (el) { if (words.some(function (w) { return norm(el.textContent).indexOf(w) > -1; })) highlight(el, words); });
      }
    });
    places.forEach(function (pl) {
      pl.innerHTML = pl.getAttribute("data-orig");
      if (!words.length) { pl.hidden = false; return; }
      var hit = words.every(function (w) { return norm(pl.textContent).indexOf(w) > -1; });
      pl.hidden = !hit;
      if (hit) { count++; }
    });
    /* the top-places cards (between the search box and the chapters) filter too */
    var tops = Array.prototype.slice.call(document.querySelectorAll(".pp-card")), topHit = 0;
    tops.forEach(function (a) {
      var t = norm(a.textContent);
      var hit = !words.length || words.every(function (w) { return t.indexOf(w) > -1 || (w.indexOf("ال") === 0 && w.length > 4 && t.indexOf(w.slice(2)) > -1); });
      a.hidden = !hit; if (hit && words.length) { topHit++; count++; }
    });
    var topSec = document.getElementById("top-places");
    if (topSec) topSec.hidden = words.length > 0 && !topHit;
    /* while searching, the contents list and the intro step aside so the results start right under the search box */
    var toc = document.querySelector(".enc-toc"), intro = document.querySelector(".enc-front");
    if (toc) toc.hidden = words.length > 0;
    if (intro) intro.hidden = words.length > 0;
    var out = document.getElementById("encCount");
    if (!words.length) out.textContent = "";
    else out.textContent = count ? box.getAttribute("data-count") + ": " + count : box.getAttribute("data-none");
  }
  box.addEventListener("input", run);
  box.addEventListener("search", run);
  /* /guide/#ch-N opens that chapter */
  var h0 = location.hash.slice(1), ch0 = h0 && document.getElementById(h0);
  if (ch0 && ch0.tagName === "DETAILS") { ch0.open = true; var go = function () { ch0.scrollIntoView({ block: "start" }); }; setTimeout(go, 60); window.addEventListener("load", function () { setTimeout(go, 60); }); }
  /* /guide/?q=… (from the home page search) opens the guide already searched */
  var q0 = ""; try { q0 = new URLSearchParams(location.search).get("q") || ""; } catch (e) {}
  if (q0) { box.value = q0; run(); var hit = document.querySelector(".gplace:not([hidden]), .pp-card:not([hidden]), .enc-ch:not([hidden])"); (hit || box).scrollIntoView({ block: "start" }); }
})();
