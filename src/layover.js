"use strict";
/* Cairo layover / transit landing page: its own "departure board" look, a layover planner,
   a map of drive times from the airport, plans by hours, trust points, visa notes and FAQ (with schema). */
const { esc, waLink } = require("./shared.js");
const T = require("./layover-text.json");
const LANGS = ["ar", "en", "fr", "de", "it"];
const P = [[540, 66], [462, 116], [392, 246], [362, 156], [300, 214], [156, 150], [80, 272]];

function renderLayover(lang, c, analytics) {
  const L = T[lang], ar = lang === "ar", set = c.settings;
  const base = (set.site_url || "").replace(/\/$/, ""), url = base + "/" + lang + "/cairo-layover/";
  const brand = ar ? set.brand_ar : set.brand_latin;
  const wa = t => waLink(set.whatsapp, t);
  const revs = (c.tripadvisor || []).filter(r => /الزهراني|Maher|Ar_shm/.test(r.n)).slice(0, 3);
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: L.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  const svcLd = { "@context": "https://schema.org", "@type": "Service", name: L.seo_title.split("|")[0].trim(), description: L.seo_desc, serviceType: "Cairo layover private driver tour", areaServed: { "@type": "City", name: "Cairo" },
    provider: { "@type": "LocalBusiness", name: set.brand_latin, url: base + "/", telephone: "+" + String(set.whatsapp).replace(/\D/g, "") },
    offers: { "@type": "Offer", price: "70", priceCurrency: "USD", url, description: L.from } };
  const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, "\\u003c") + '</script>';
  const pin = (i, k) => '<g class="lo-pin' + (i ? "" : " air") + '" transform="translate(' + P[i][0] + ' ' + P[i][1] + ')"><circle r="' + (i ? 7 : 12) + '"/>' + (i ? "" : '<path d="M-6 1l5-1 3-6 1 .5-1.5 6 4-.5 1 1.5-5 1.5-1 5-1-.3.3-5-5 .3z" fill="#0D1B2A"/>') + '</g>';
  const head = '<!doctype html><html lang="' + lang + '" dir="' + (ar ? "rtl" : "ltr") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + esc(L.seo_title) + '</title><meta name="description" content="' + esc(L.seo_desc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/cairo-layover/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/cairo-layover/"><link rel="canonical" href="' + url + '">'
    + '<meta property="og:title" content="' + esc(L.seo_title) + '"><meta property="og:description" content="' + esc(L.seo_desc) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + base + '/media/library/pyramids-of-giza.webp">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#0D1B2A"><link rel="stylesheet" href="/media/fonts/fonts.css"><link rel="stylesheet" href="/assets/layover.css?v=' + c.version + '">'
    + analytics.head + ld(faqLd) + ld(svcLd) + '</head><body class="lo">';
  const top = '<header class="lo-top"><a class="lo-brand" href="/' + lang + '/">' + esc(brand) + '</a><nav class="lo-lang">' + LANGS.map(k => '<a href="/' + k + '/cairo-layover/"' + (k === lang ? ' aria-current="page"' : '') + '>' + { ar: "ع", en: "EN", fr: "FR", de: "DE", it: "IT" }[k] + '</a>').join("") + '</nav><a class="lo-wa" target="_blank" rel="noopener" href="' + wa(L.msg.replace("{a}", "…").replace("{d}", "…")) + '">WhatsApp</a></header>';
  const hero = '<section class="lo-hero"><div class="lo-runway" aria-hidden="true"></div><div class="lo-wrap lo-hero-in"><div class="lo-copy"><p class="lo-kick">✈ ' + esc(L.kicker) + '</p><h1>' + esc(L.h1a) + '<span>' + esc(L.h1b) + '</span></h1><p class="lo-sub">' + esc(L.sub) + '</p>'
    + '<div class="lo-ctas"><a class="lo-btn amber" href="#lo-plan">' + esc(L.planT) + '</a><a class="lo-btn line" target="_blank" rel="noopener" href="' + wa(L.msg.replace("{a}", "…").replace("{d}", "…")) + '">' + esc(L.cta) + '</a></div><p class="lo-from">' + esc(L.from) + '</p></div>'
    + '<div class="lo-board" role="table" aria-label="' + esc(L.kicker) + '"><div class="lo-board-h" role="row">' + L.board.map(b => '<span role="columnheader">' + esc(b) + '</span>').join("") + '</div>'
    + L.boardRows.map((r, i) => '<div class="lo-row' + (i === L.boardRows.length - 1 ? " last" : "") + '" role="row"><span class="fl" role="cell" data-t="' + esc(r[0]) + '">' + esc(r[0]) + '</span><span class="fl tm" role="cell" data-t="' + r[1] + '">' + r[1] + '</span><span class="st" role="cell">' + esc(r[2]) + '</span></div>').join("") + '</div></div></section>';
  const plan = '<section class="lo-sec lo-cream" id="lo-plan"><div class="lo-wrap"><h2>' + esc(L.planT) + '</h2><p class="lo-lead">' + esc(L.planS) + '</p>'
    + '<div class="lo-pass" data-l=\'' + esc(JSON.stringify({ h: L.h, m: L.m, short: L.rShort, long: L.rLong, msg: L.msg, wa: waLink(set.whatsapp, ""), plans: L.plans.map(p => p[1] + " · " + p[3].join(ar ? " ← " : " → ")) })) + '\'>'
    + '<div class="lo-pass-in"><label><span>' + esc(L.land) + '</span><input type="time" id="loA" value="08:00"></label><span class="lo-arrow" aria-hidden="true">✈</span><label><span>' + esc(L.dep) + '</span><input type="time" id="loD" value="19:00"></label></div>'
    + '<div class="lo-pass-out" aria-live="polite"><div class="lo-res"><span>' + esc(L.rHave) + '</span><b id="loH">—</b></div><div class="lo-res"><span>' + esc(L.rLeave) + '</span><b id="loL">—</b></div><div class="lo-res"><span>' + esc(L.rAirport) + '</span><b id="loP">—</b></div>'
    + '<div class="lo-bar" aria-hidden="true"><i id="loBar"></i></div><p class="lo-sug"><span>' + esc(L.rPlan) + '</span><b id="loS">—</b></p><a class="lo-btn amber full" id="loWA" target="_blank" rel="noopener" href="' + wa(L.msg) + '">' + esc(L.cta) + '</a></div></div></div></section>';
  const map = '<section class="lo-sec lo-night"><div class="lo-wrap"><h2>' + esc(L.mapT) + '</h2><p class="lo-lead">' + esc(L.mapS) + '</p><div class="lo-map"><svg viewBox="0 0 600 330" role="img" aria-label="' + esc(L.mapT) + '"><path class="lo-nile" d="M248 -10C236 60 262 110 248 160C236 210 270 250 258 340"/>'
    + P.slice(1).map((p, i) => '<line class="lo-ln" x1="540" y1="66" x2="' + p[0] + '" y2="' + p[1] + '" style="--d:' + (i * .15) + 's"/>').join("")
    + P.map((p, i) => pin(i)).join("")
    + P.map((p, i) => '<text class="lo-lb' + (i ? "" : " air") + '" x="' + p[0] + '" y="' + (p[1] + (i ? 22 : -20)) + '" text-anchor="middle">' + esc(L.places[i]) + '</text>' + (i ? '<text class="lo-tm" x="' + p[0] + '" y="' + (p[1] - 13) + '" text-anchor="middle">' + esc(L.times[i]) + '</text>' : "")).join("")
    + '</svg></div></div></section>';
  const plans = '<section class="lo-sec lo-cream"><div class="lo-wrap"><h2>' + esc(L.plansT) + '</h2><div class="lo-plans">' + L.plans.map(p => '<article class="lo-bp"><div class="lo-bp-h"><span class="gate">GATE ' + p[0] + '</span><b>' + esc(p[2]) + '</b></div><h3>' + esc(p[1]) + '</h3><ol>' + p[3].map(s => '<li>' + esc(s) + '</li>').join("") + '</ol><div class="lo-bp-f" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></article>').join("") + '</div></div></section>';
  const trust = '<section class="lo-sec lo-night"><div class="lo-wrap"><h2>' + esc(L.trustT) + '</h2><p class="lo-lead">' + esc(L.trustS) + '</p><div class="lo-trust">' + L.trust.map(t => '<div class="lo-tr"><span class="ic" aria-hidden="true">' + t[0] + '</span><h3>' + esc(t[1]) + '</h3><p>' + esc(t[2]) + '</p><span class="stamp" aria-hidden="true">✓</span></div>').join("") + '</div>'
    + (revs.length ? '<h3 class="lo-revh">' + esc(L.revT) + '</h3><div class="lo-revs">' + revs.map(r => '<figure><blockquote>' + esc(r.t[lang] || r.t.en) + '</blockquote><figcaption>' + esc(r.n) + ' · ' + ({ x: "X", google: "Google" }[r.src] || "TripAdvisor") + '</figcaption></figure>').join("") + '</div>' : '') + '</div></section>';
  const price = '<section class="lo-sec lo-amber"><div class="lo-wrap lo-price"><div><p class="lo-kick dark">' + esc(L.priceT) + '</p><h2>' + esc(L.priceB) + '</h2><p>' + esc(L.priceS) + '</p></div><a class="lo-btn dark" target="_blank" rel="noopener" href="' + wa(L.msg.replace("{a}", "…").replace("{d}", "…")) + '">' + esc(L.cta) + '</a></div></section>';
  const visa = '<section class="lo-sec lo-cream"><div class="lo-wrap"><h2>' + esc(L.visaT) + '</h2><ul class="lo-check">' + L.visa.map(v => '<li>' + esc(v) + '</li>').join("") + '</ul></div></section>';
  const faq = '<section class="lo-sec lo-cream lo-faqs"><div class="lo-wrap"><h2>' + esc(L.faqT) + '</h2>' + L.faq.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join("") + '<p class="lo-art"><a href="/' + lang + '/blog/cairo-layover-guide/">' + esc(L.art) + (ar ? " ←" : " →") + '</a></p></div></section>';
  const fin = '<section class="lo-sec lo-night lo-final"><div class="lo-wrap"><h2>' + esc(L.finalT) + '</h2><p class="lo-lead">' + esc(L.finalS) + '</p><a class="lo-btn amber" target="_blank" rel="noopener" href="' + wa(L.msg.replace("{a}", "…").replace("{d}", "…")) + '">' + esc(L.cta) + '</a><p class="lo-home"><a href="/' + lang + '/">' + esc(L.home) + '</a> · <a href="/' + lang + '/prices/">' + ({ ar: "الأسعار", en: "Prices", fr: "Tarifs", de: "Preise", it: "Prezzi" }[lang]) + '</a> · <a href="/' + lang + '/reviews/">' + ({ ar: "آراء العملاء", en: "Reviews", fr: "Avis", de: "Bewertungen", it: "Recensioni" }[lang]) + '</a></p></div></section>';
  return head + top + '<main>' + hero + plan + map + plans + trust + price + visa + faq + fin + '</main><script src="/assets/layover.js?v=' + c.version + '" defer></script>' + analytics.body + '</body></html>';
}
module.exports = { renderLayover, LAYOVER_TEXT: T };
