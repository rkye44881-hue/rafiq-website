"use strict";
/* Site search over the visitor guide (place pages + every encyclopedia topic).
   Used by the home hero search and the guide page search: results with a short excerpt, shown right under the box.
   The index (/assets/search-<lang>.json) is loaded only when the visitor starts typing. */
(function () {
  var LBL = {
    ar: { from: "من الدليل السياحي", all: "كل النتايج في الدليل", none: "مفيش نتايج في الدليل، جرّب كلمة تانية", place: "صفحة مزار" },
    en: { from: "From the visitor guide", all: "All results in the guide", none: "No results in the guide, try another word", place: "Place page" },
    fr: { from: "Dans le guide", all: "Tous les résultats dans le guide", none: "Aucun résultat dans le guide, essayez un autre mot", place: "Page du lieu" },
    de: { from: "Aus dem Reiseführer", all: "Alle Ergebnisse im Reiseführer", none: "Keine Ergebnisse im Reiseführer, versuchen Sie ein anderes Wort", place: "Ortsseite" },
    it: { from: "Dalla guida", all: "Tutti i risultati nella guida", none: "Nessun risultato nella guida, prova un'altra parola", place: "Pagina del luogo" }
  };
  function norm(s) { return String(s || "").toLowerCase().normalize("NFKD").replace(/[\u064B-\u0652\u0640\u0300-\u036f]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه"); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function loose(w) { /* a word as a regex that also matches alif/ya/ta-marbuta variants and accents */
    return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[اأإآ]/g, "[اأإآ]").replace(/[يى]/g, "[يى]").replace(/[هة]/g, "[هة]")
      .replace(/e/g, "[eéèêë]").replace(/a/g, "[aàâä]").replace(/i/g, "[iîï]").replace(/o/g, "[oôö]").replace(/u/g, "[uùûü]").replace(/c/g, "[cç]");
  }
  var cache = {};
  function load(lang, v) {
    if (!v) { var sc = document.querySelector('script[src*="site-search.js"]'); v = sc ? (sc.src.split("v=")[1] || "") : ""; }
    if (!cache[lang]) cache[lang] = fetch("/assets/search-" + lang + ".json?v=" + (v || "")).then(function (r) { return r.json(); }).then(function (a) {
      a.forEach(function (x) { x.nt = norm(x.t); x.nall = norm(x.t + " " + x.c + " " + x.x); }); return a;
    }).catch(function () { delete cache[lang]; return []; });
    return cache[lang];
  }
  function find(idx, q, max) {
    var words = norm(q).trim().split(/\s+/).filter(function (w) { return w.length > 1; });
    if (!words.length) return [];
    /* Arabic: also accept a word without its leading "ال" */
    var alts = words.map(function (w) { return w.indexOf("ال") === 0 && w.length > 4 ? [w, w.slice(2)] : [w]; });
    var res = [];
    idx.forEach(function (x) {
      var ok = alts.every(function (a) { return a.some(function (w) { return x.nall.indexOf(w) > -1; }); });
      if (!ok) return;
      var score = 0;
      alts.forEach(function (a) { if (a.some(function (w) { return x.nt.indexOf(w) > -1; })) score += 10; a.forEach(function (w) { var i = -1, n = 0; while ((i = x.nall.indexOf(w, i + 1)) > -1 && n < 6) n++; score += n; }); });
      if (x.k === "p") score += 3;
      res.push({ x: x, s: score });
    });
    res.sort(function (a, b) { return b.s - a.s; });
    return res.slice(0, max || 8).map(function (r) { return r.x; });
  }
  function snippet(text, q) {
    var words = norm(q).trim().split(/\s+/).filter(function (w) { return w.length > 1; });
    var sents = String(text || "").replace(/([.!?؟:])\s+/g, "$1\n").split("\n");
    var pick = sents.find(function (s) { var n = norm(s); return words.some(function (w) { return n.indexOf(w) > -1 || (w.indexOf("ال") === 0 && n.indexOf(w.slice(2)) > -1); }); }) || sents[0] || "";
    if (pick.length > 190) pick = pick.slice(0, 187) + "…";
    var out = esc(pick);
    words.forEach(function (w) { var ww = w.indexOf("ال") === 0 && w.length > 4 ? w.slice(2) : w; try { out = out.replace(new RegExp("(" + loose(ww) + ")", "gi"), "<mark>$1</mark>"); } catch (e) {} });
    return out;
  }
  function html(lang, list, q, opts) {
    var L = LBL[lang] || LBL.en;
    if (!list.length) return opts && opts.showNone ? '<p class="ss-none">' + esc(L.none) + '</p>' : "";
    return (opts && opts.head ? '<p class="ss-h">' + esc(L.from) + '</p>' : "")
      + list.map(function (x) { return '<a class="ss-item" href="' + esc(x.u) + '"><b>' + esc(x.t) + '</b><small>' + esc(x.k === "p" ? L.place + " · " + x.c : x.c) + '</small><span>' + snippet(x.x, q) + '</span></a>'; }).join("")
      + (opts && opts.all ? '<a class="ss-all" href="/' + lang + '/guide/?q=' + encodeURIComponent(q) + '">' + esc(L.all) + ' ›</a>' : "");
  }
  window.CVSearch = { load: load, find: find, html: html };
})();
