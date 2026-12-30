"use strict";
/* Cairo layover / transit landing page. Its own world: a night sky with glass panels, a plane flying a dotted
   route, a departure board, a layover planner that builds the day with times, a map of drive times, plans,
   passport-stamp trust points, visa notes and FAQ (FAQPage + Service schema). */
const inlineStyle = require("./inline-css.js");
const { esc, waLink } = require("./shared.js");
const { founderCard } = require("./founder-card.js");
const T = require("./layover-text.json");
const LANGS = ["ar", "en", "fr", "de", "it"];
const P = [[540, 66], [462, 116], [414, 258], [362, 156], [300, 214], [156, 150], [80, 272]];
const PLANE = '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>';
const SKYLINE = require("./skyline.js").skyline("nile");

/* Time picker drawn by the page itself (two selects, 24-hour), so the digits and words follow the page's language, not the visitor's phone. */
function tpick(id, hour, ar) {
  const dg = s => ar ? String(s).replace(/\d/g, x => "٠١٢٣٤٥٦٧٨٩"[x]) : String(s);
  const two = n => ("0" + n).slice(-2);
  const hs = Array.from({ length: 24 }, (_, h) => '<option value="' + two(h) + '"' + (h === hour ? ' selected' : '') + '>' + dg(two(h)) + '</option>').join("");
  const ms = Array.from({ length: 12 }, (_, k) => '<option value="' + two(k * 5) + '"' + (k === 0 ? ' selected' : '') + '>' + dg(two(k * 5)) + '</option>').join("");
  return '<span class="lo-tp" dir="ltr"><select class="lo-th" aria-label="' + (ar ? "الساعة" : "hour") + '">' + hs + '</select><b>:</b><select class="lo-tm2" aria-label="' + (ar ? "الدقائق" : "minutes") + '">' + ms + '</select><input type="hidden" id="' + id + '" value="' + two(hour) + ':00"></span>';
}

function renderLayover(lang, c, analytics) {
  const L = T[lang], ar = lang === "ar", set = c.settings;
  const base = (set.site_url || "").replace(/\/$/, ""), url = base + "/" + lang + "/cairo-layover/";
  const brand = ar ? set.brand_ar : set.brand_latin;
  const wa = t => waLink(set.whatsapp, t);
  const waGen = wa(L.msg.replace("{a}", "…").replace("{d}", "…"));
  const arrow = ar ? " ←" : " →";
  const revs = (c.tripadvisor || []).filter(r => /الزهراني|Maher|Ar_shm/.test(r.n)).slice(0, 3);
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: L.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  const svcLd = { "@context": "https://schema.org", "@type": "Service", name: L.seo_title.split("|")[0].trim(), description: L.seo_desc, serviceType: "Cairo layover private driver tour", areaServed: { "@type": "City", name: "Cairo" },
    provider: { "@type": "LocalBusiness", name: set.brand_latin, url: base + "/", telephone: "+" + String(set.whatsapp).replace(/\D/g, "") },
    offers: { "@type": "Offer", price: "80", priceCurrency: "USD", url, description: L.from } };
  const vl = ar ? "ar" : "en", vsrc = "/media/layover/layover-reel-" + vl + ".mp4", vpost = "/media/layover/layover-reel-" + vl + "-poster.webp";
  const vidLd = { "@context": "https://schema.org", "@type": "VideoObject", name: L.vidName, description: L.vidS, thumbnailUrl: [base + vpost], uploadDate: "2026-12-13T00:00:00+02:00", duration: "PT29S", contentUrl: base + vsrc, inLanguage: vl };
  const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, "\\u003c") + '</script>';
  const head = '<!doctype html><html lang="' + lang + '" dir="' + (ar ? "rtl" : "ltr") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(L.seo_title) + '</title><meta name="description" content="' + esc(L.seo_desc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/cairo-layover/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/cairo-layover/"><link rel="canonical" href="' + url + '">'
    + '<meta property="og:title" content="' + esc(L.seo_title) + '"><meta property="og:description" content="' + esc(L.seo_desc) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + base + '/media/library/pyramids-of-giza.webp">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#070F1C">' + inlineStyle("layover")
    + '<script>document.documentElement.classList.add("js")</script>' + analytics.head + ld(faqLd) + ld(svcLd) + ld(vidLd) + '</head><body class="lo">';
  const sky = '<div class="lo-sky" aria-hidden="true"><i class="o1"></i><i class="o2"></i><i class="o3"></i></div>';
  const top = '<header class="lo-top"><a class="lo-brand" href="/' + lang + '/"><span class="lo-logo">✈</span><span class="lo-bt">' + esc(brand) + '</span></a><nav class="lo-lang" aria-label="Language">' + LANGS.map(k => '<a href="/' + k + '/cairo-layover/"' + (k === lang ? ' aria-current="page"' : '') + '>' + { ar: "ع", en: "EN", fr: "FR", de: "DE", it: "IT" }[k] + '</a>').join("") + '</nav><a class="lo-wa" target="_blank" rel="noopener" href="' + waGen + '">WhatsApp</a></header>';
  const hero = '<section class="lo-hero"><div class="lo-clouds" aria-hidden="true"><i></i><i></i><i></i></div>'
    + '<svg class="lo-flight" viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true"><path id="loRoute" d="M-40 360C220 300 360 120 640 150S1040 60 1260 20" fill="none"/><g class="lo-jet"><g transform="translate(-14 -14) scale(1.2)"><g transform="rotate(90 12 12)">' + PLANE + '</g></g><animateMotion dur="14s" repeatCount="indefinite" rotate="auto"><mpath href="#loRoute"/></animateMotion></g></svg>'
    + '<div class="lo-wrap lo-hero-in"><div class="lo-copy rv"><p class="lo-kick"><span class="dot"></span>' + esc(L.kicker) + '</p><h1>' + esc(L.h1a) + '<span>' + esc(L.h1b) + '</span></h1><p class="lo-sub">' + esc(L.sub) + '</p>'
    + '<div class="lo-ctas"><a class="lo-btn amber" href="#lo-plan">' + esc(L.planT) + arrow + '</a><a class="lo-btn glass" target="_blank" rel="noopener" href="' + waGen + '">' + esc(L.cta) + '</a></div><p class="lo-from"><b>' + (lang === "en" ? "$80" : lang === "ar" ? "80$" : "80 $") + '</b> · ' + esc(L.from.replace(/^[^·]*·\s*/, "")) + '</p></div>'
    + '<div class="lo-board glass rv d1" role="table" aria-label="' + esc(L.kicker) + '"><div class="lo-board-top"><span>CAI ✈ DEPARTURES</span><span class="lo-clock" id="loClock">--:--</span></div><div class="lo-board-h" role="row">' + L.board.map(b => '<span role="columnheader">' + esc(b) + '</span>').join("") + '</div>'
    + L.boardRows.map((r, i) => '<div class="lo-row' + (i === L.boardRows.length - 1 ? " last" : "") + '" role="row"><span class="fl" role="cell" data-t="' + esc(r[0]) + '">' + esc(r[0]) + '</span><span class="fl tm" role="cell" data-t="' + r[1] + '">' + r[1] + '</span><span class="st" role="cell">' + esc(r[2]) + '</span></div>').join("") + '</div></div>'
    + SKYLINE + '</section>';
  const tick = L.boardRows.map(r => '<span>✈ CAI → ' + esc(r[0].replace(" ✈", "")) + ' · ' + r[1] + ' · <b>' + esc(r[2]) + '</b></span>').join("");
  const ticker = '<div class="lo-ticker" aria-hidden="true"><div class="lo-tk">' + tick + tick + tick + '</div></div>';
  const video = '<section class="lo-sec lo-vid"><div class="lo-wrap lo-vgrid"><div class="lo-vtx rv"><p class="lo-kick"><span class="dot"></span>' + esc(L.vidK) + '</p><h2>' + esc(L.vidT) + '</h2><p class="lo-sub">' + esc(L.vidS) + '</p><ul class="lo-vl">' + L.vidL.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul></div>'
    + '<div class="lo-phone rv"><button class="lo-vbtn" type="button" data-src="' + vsrc + '" aria-label="' + esc(L.vidPlay) + '"><img src="' + vpost + '" srcset="/media/layover/layover-reel-' + vl + '-poster-sm.webp 360w, ' + vpost + ' 720w" sizes="(max-width:600px) 80vw, 340px" width="720" height="1280" alt="' + esc(L.vidName) + '" loading="lazy" decoding="async"><span class="lo-play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span><span class="lo-vlab">' + esc(L.vidPlay) + ' · 0:29</span></button></div></div></section>';
  const plan = '<section class="lo-sec" id="lo-plan"><div class="lo-wrap"><div class="lo-head rv"><p class="lo-kick"><span class="dot"></span>01</p><h2>' + esc(L.planT) + '</h2><p class="lo-lead">' + esc(L.planS) + '</p></div>'
    + '<div class="lo-pass glass rv d1" data-l=\'' + esc(JSON.stringify({ h: L.h, m: L.m, short: L.rShort, long: L.rLong, msg: L.msg, wa: waLink(set.whatsapp, ""), meet: L.meet, back: L.back, land: L.land2, fly: L.fly, names: L.plans.map(p => p[1]), stops: L.plans.map(p => p[3]) })) + '\'>'
    + '<div class="lo-pass-in"><div class="lo-pass-brand"><span>BOARDING PASS</span><span>CAI</span></div><label><span>' + esc(L.land) + '</span>' + tpick("loA", 8, ar) + '</label><div class="lo-arrow" aria-hidden="true"><i></i><svg viewBox="0 0 24 24">' + PLANE + '</svg><i></i></div><label><span>' + esc(L.dep) + '</span>' + tpick("loD", 19, ar) + '</label></div>'
    + '<div class="lo-pass-out" aria-live="polite"><div class="lo-res"><span>' + esc(L.rHave) + '</span><b id="loH">—</b></div><div class="lo-res"><span>' + esc(L.rLeave) + '</span><b id="loL">—</b></div><div class="lo-res"><span>' + esc(L.rAirport) + '</span><b id="loP">—</b></div>'
    + '<div class="lo-bar" aria-hidden="true"><i id="loBar"></i></div><p class="lo-sug"><span>' + esc(L.rPlan) + '</span><b id="loS">—</b></p></div></div>'
    + '<div class="lo-day glass rv d2"><h3>' + esc(L.dayT) + '</h3><ol id="loDay"></ol><a class="lo-btn amber full" id="loWA" target="_blank" rel="noopener" href="' + wa(L.msg) + '">' + esc(L.cta) + '</a></div></div></section>';
  const map = '<section class="lo-sec"><div class="lo-wrap"><div class="lo-head rv"><p class="lo-kick"><span class="dot"></span>02</p><h2>' + esc(L.mapT) + '</h2><p class="lo-lead">' + esc(L.mapS) + '</p></div><div class="lo-map glass rv d1"><svg viewBox="0 0 600 330" role="img" aria-label="' + esc(L.mapT) + '"><defs><radialGradient id="loGlow"><stop offset="0" stop-color="#FFC24B" stop-opacity=".55"/><stop offset="1" stop-color="#FFC24B" stop-opacity="0"/></radialGradient></defs><path class="lo-nile" d="M248 -10C236 60 262 110 248 160C236 210 270 250 258 340"/><circle cx="540" cy="66" r="70" fill="url(#loGlow)"/>'
    + P.slice(1).map((p, i) => '<path id="loL' + i + '" class="lo-ln" d="M540 66Q' + ((540 + p[0]) / 2) + ' ' + (Math.min(66, p[1]) - 40) + ' ' + p[0] + ' ' + p[1] + '" style="--d:' + (i * .15) + 's"/>').join("")
    + '<g class="lo-mplane"><g transform="translate(-10 -10) scale(.85)"><g transform="rotate(90 12 12)">' + PLANE + '</g></g><animateMotion dur="7s" repeatCount="indefinite" rotate="auto"><mpath href="#loL5"/></animateMotion></g>'
    + P.map((p, i) => '<g class="lo-pin' + (i ? "" : " air") + '" transform="translate(' + p[0] + ' ' + p[1] + ')">' + (i ? '<circle class="pulse" r="7"/>' : "") + '<circle r="' + (i ? 7 : 12) + '"/>' + (i ? "" : '<g transform="translate(-8 -8) scale(.68)" fill="#0D1B2A">' + PLANE + '</g>') + '</g>').join("")
    + P.map((p, i) => '<text class="lo-lb' + (i ? "" : " air") + '" x="' + p[0] + '" y="' + (p[1] + (i ? 22 : -20)) + '" text-anchor="middle">' + esc(L.places[i]) + '</text>' + (i ? '<text class="lo-tm" x="' + p[0] + '" y="' + (p[1] - 13) + '" text-anchor="middle">' + esc(L.times[i]) + '</text>' : "")).join("")
    + '</svg></div></div></section>';
  const plans = '<section class="lo-sec"><div class="lo-wrap"><div class="lo-head rv"><p class="lo-kick"><span class="dot"></span>03</p><h2>' + esc(L.plansT) + '</h2></div><div class="lo-plans">' + L.plans.map((p, k) => '<article class="lo-bp glass rv d' + (k + 1) + '"><div class="lo-bp-h"><span class="gate">GATE ' + p[0] + '</span><b>' + esc(p[2]) + '</b></div><h3>' + esc(p[1]) + '</h3><ol>' + p[3].map(s => '<li>' + esc(s) + '</li>').join("") + '</ol><div class="lo-bp-f" aria-hidden="true"><span>CAI</span><svg viewBox="0 0 24 24">' + PLANE + '</svg><span>CAI</span></div></article>').join("") + '</div></div></section>';
  const trust = '<section class="lo-sec"><div class="lo-wrap"><div class="lo-head rv"><p class="lo-kick"><span class="dot"></span>04</p><h2>' + esc(L.trustT) + '</h2><p class="lo-lead">' + esc(L.trustS) + '</p></div><div class="lo-trust">' + L.trust.map((t, k) => '<div class="lo-tr glass rv d' + (k % 3 + 1) + '"><span class="ic" aria-hidden="true">' + t[0] + '</span><h3>' + esc(t[1]) + '</h3><p>' + esc(t[2]) + '</p><span class="stamp" aria-hidden="true">OK<br>✓</span></div>').join("") + '</div>'
    + (revs.length ? '<h3 class="lo-revh rv">' + esc(L.revT) + '</h3><div class="lo-revs">' + revs.map((r, k) => '<figure class="glass rv d' + (k + 1) + '"><blockquote>' + esc(r.t[lang] || r.t.en) + '</blockquote><figcaption>' + esc(r.n) + ' · ' + ({ x: "X", google: "Google" }[r.src] || "TripAdvisor") + '</figcaption></figure>').join("") + '</div>' : '') + '</div></section>';
  const price = '<section class="lo-sec"><div class="lo-wrap"><div class="lo-price rv"><div><p class="lo-kick dark">' + esc(L.priceT) + '</p><h2>' + esc(L.priceB) + '</h2><p>' + esc(L.priceS) + '</p></div><a class="lo-btn dark" target="_blank" rel="noopener" href="' + waGen + '">' + esc(L.cta) + '</a></div></div></section>';
  const visa = '<section class="lo-sec"><div class="lo-wrap lo-two"><div class="rv"><div class="lo-head"><p class="lo-kick"><span class="dot"></span>05</p><h2>' + esc(L.visaT) + '</h2></div><ul class="lo-check">' + L.visa.map(v => '<li class="glass">' + esc(v) + '</li>').join("") + '</ul></div>'
    + '<div class="lo-faqs rv d1"><div class="lo-head"><p class="lo-kick"><span class="dot"></span>06</p><h2>' + esc(L.faqT) + '</h2></div>' + L.faq.map(([q, a]) => '<details class="glass"><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join("") + '<p class="lo-art"><a href="/' + lang + '/blog/cairo-layover-guide/">' + esc(L.art) + arrow + '</a></p></div></div></section>';
  const fin = '<section class="lo-sec lo-final"><div class="lo-wrap rv"><svg class="lo-takeoff" viewBox="0 0 24 24" aria-hidden="true">' + PLANE + '</svg><h2>' + esc(L.finalT) + '</h2><p class="lo-lead">' + esc(L.finalS) + '</p><a class="lo-btn amber big" target="_blank" rel="noopener" href="' + waGen + '">' + esc(L.cta) + '</a><p class="lo-home"><a href="/' + lang + '/">' + esc(L.home) + '</a> · <a href="/' + lang + '/prices/">' + ({ ar: "الأسعار", en: "Prices", fr: "Tarifs", de: "Preise", it: "Prezzi" }[lang]) + '</a> · <a href="/' + lang + '/reviews/">' + ({ ar: "آراء العملاء", en: "Reviews", fr: "Avis", de: "Bewertungen", it: "Recensioni" }[lang]) + '</a></p></div></section>';
  return head + sky + top + '<main>' + hero + ticker + video + plan + map + plans + trust + founderCard(lang, set, set.clients_count, true, true) + price + visa + fin + '</main><script src="/assets/layover.js?v=' + c.version + '" defer></script>' + analytics.body + '</body></html>';
}
module.exports = { renderLayover, LAYOVER_TEXT: T };
