"use strict";
/* Family driver page for Gulf and Arab families. Its own world, inspired by the Arabian Gulf (UAE, Qatar, Saudi Arabia):
   golden dunes, wind towers and minarets, a falcon in flight, a camel caravan, swaying palms, Sadu weaving bands,
   a dallah with rising steam, majlis-style cards and a dhow on the waves. Text: content/landing-families.json + gulf-ui.json. */
const { esc, waLink } = require("./shared.js");
const { founderCard } = require("./founder-card.js");
const UI = require("./gulf-ui.json");
const LANGS = ["ar", "en", "fr", "de", "it"];

const palm = cls => '<svg class="gf-palm ' + cls + '" viewBox="0 0 120 240" aria-hidden="true"><path d="M58 240c4-60 2-120 6-150" stroke="#5B3A22" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M58 240c4-60 2-120 6-150" stroke="#7A5232" stroke-width="3" fill="none" stroke-dasharray="4 7"/>'
  + '<g class="gf-fronds" fill="#2F6B4F"><path d="M64 90c-20-14-44-12-60 4 18-6 38-4 60-4z"/><path d="M64 90c18-16 42-18 56-6-16-4-36-2-56 6z"/><path d="M64 90c-8-22-30-34-50-32 18 6 34 16 50 32z"/><path d="M64 90c6-24 26-38 46-38-16 8-32 20-46 38z"/><path d="M64 90c-22-2-40 10-48 28 14-14 30-22 48-28z"/><path d="M64 90c20 0 38 14 44 32-12-14-28-24-44-32z"/><path d="M64 90c0-22 6-40 18-50-6 16-12 32-18 50z"/></g>'
  + '<g fill="#8A5A2B"><circle cx="60" cy="96" r="4"/><circle cx="67" cy="98" r="4"/><circle cx="63" cy="103" r="4"/></g></svg>';

const falcon = '<svg class="gf-falcon" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true"><path id="gfFly" d="M-60 200C200 120 420 60 640 110S1000 40 1280 70" fill="none"/>'
  + '<g><g transform="translate(-26 -14)"><path class="w1" d="M26 14C18 4 8 2 0 6c8 1 14 4 20 10z" fill="#3A2A1C"/><path class="w2" d="M26 14c8-10 18-12 26-8-8 1-14 4-20 10z" fill="#3A2A1C"/><path d="M20 12c4-3 10-3 14 0l6 2-6 2c-4 3-10 3-14 0z" fill="#4A3524"/><circle cx="38" cy="13" r="1.2" fill="#F3E6CF"/></g><animateMotion dur="18s" repeatCount="indefinite" rotate="auto"><mpath href="#gfFly"/></animateMotion></g></svg>';

const camel = '<g class="gf-camel"><path d="M0 22c2-8 8-12 14-10 4-8 12-8 16 0 4-2 8 0 9 4l6-10 4 2-4 14c0 4-2 6-4 6v14h-3V30h-14v12h-3V30H6v12H3V30C0 30-1 26 0 22z" fill="#5B3A22"/></g>';

/* city skyline: wind towers, domes, minarets and a slim tower, a nod to Dubai, Doha and Riyadh */
const skyline = '<svg class="gf-city" viewBox="0 0 1200 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#B98B5A" opacity=".55">'
  + '<path d="M40 180V120h34v-14h-6v-8h30v8h-6v14h34V180z"/><path d="M96 98h8v-8h6v8h8"/><path d="M220 180v-40q30-40 60 0v40z"/><path d="M300 180V40l6-20 6 20v140z"/><path d="M300 70h12M300 100h12" stroke="#B98B5A" stroke-width="3"/>'
  + '<path d="M420 180V100h40v80z"/><path d="M416 100h48l-4-12h-40z"/><path d="M430 88V74h20v14"/>'
  + '<path d="M560 180V10l4-10 4 10v170z"/><path d="M552 180V60h24v120z"/><path d="M546 180v-60h36v60z"/>'
  + '<path d="M660 180v-50q36-48 72 0v50z"/><path d="M690 86l6-12 6 12z"/><path d="M760 180V50l5-18 5 18v130z"/>'
  + '<path d="M860 180V110h30v-14h-5v-8h26v8h-5v14h30V180z"/><path d="M980 180v-70q24-30 48 0v70z"/><path d="M1060 180V70h22v110z"/><path d="M1056 70h30l-15-30z"/><path d="M1120 180v-36q22-30 44 0v36z"/></g></svg>';

const dunes = '<svg class="gf-dunes" viewBox="0 0 1200 260" preserveAspectRatio="none" aria-hidden="true">'
  + '<path class="d1" d="M0 150C160 90 300 120 460 100S760 40 940 90s200 40 260 20V260H0z" fill="#E2BF84"/>'
  + '<g class="gf-caravan">' + '<g transform="translate(0 0)">' + camel + '</g><g transform="translate(60 6) scale(.9)">' + camel + '</g><g transform="translate(112 10) scale(.8)">' + camel + '</g></g>'
  + '<path class="d2" d="M0 190C200 140 380 170 560 150S900 110 1060 150s110 20 140 10V260H0z" fill="#D2A464"/>'
  + '<path class="d3" d="M0 225C220 200 420 230 640 212S1000 190 1200 210V260H0z" fill="#BE8C4E"/></svg>';

const dallah = '<svg class="gf-dallah" viewBox="0 0 120 140" aria-hidden="true"><g class="gf-steam" fill="none" stroke="#C69B3C" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M96 34c-6-8 6-12 0-20"/><path d="M106 38c-6-8 6-12 0-20"/></g>'
  + '<path d="M44 30h28l-4-10H48z" fill="#C69B3C"/><path d="M58 8l6 12h-12z" fill="#E2BF5E"/><circle cx="58" cy="6" r="4" fill="#E2BF5E"/>'
  + '<path d="M42 30h32c2 20 14 30 14 54 0 26-16 40-30 40S28 110 28 84c0-24 12-34 14-54z" fill="url(#gfBrass)" stroke="#8D6A26" stroke-width="2"/>'
  + '<path d="M86 64c14-6 22-18 26-30" stroke="#C69B3C" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M30 66c-14 4-16 30-2 34" stroke="#C69B3C" stroke-width="5" fill="none"/>'
  + '<path d="M36 100h44M38 84h40" stroke="#8D6A26" stroke-width="2"/><ellipse cx="58" cy="126" rx="26" ry="5" fill="#8D6A26"/>'
  + '<g transform="translate(86 104)"><path d="M0 0h22l-4 14H4z" fill="#F3E6CF" stroke="#C69B3C" stroke-width="2"/><path d="M4 4h14" stroke="#8A1538" stroke-width="2"/></g></svg>';

const dhow = '<svg class="gf-dhow" viewBox="0 0 160 120" aria-hidden="true"><path d="M78 10v76" stroke="#5B3A22" stroke-width="4"/><path d="M80 14c30 14 46 40 50 68H80z" fill="#F3E6CF" stroke="#C69B3C" stroke-width="2"/><path d="M76 24c-18 12-28 32-30 56h30z" fill="#EAD9B8" stroke="#C69B3C" stroke-width="2"/>'
  + '<path d="M18 86h128c-8 14-20 22-38 22H48c-14 0-24-8-30-22z" fill="#7A5232"/><path d="M26 92h112" stroke="#C69B3C" stroke-width="2"/><path d="M78 6l10 4-10 4z" fill="#8A1538"/></svg>';

const ICONS = {
  plane: '<svg viewBox="0 0 64 64" class="gi gi-plane" aria-hidden="true"><path d="M6 50h52" stroke="#C69B3C" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 6"/><g class="p"><path d="M44 30l12-4c3-1 4 2 2 3l-12 6-10 12-5-1 5-9-10 4-4 5-4-1 3-7-5-4 4-1 6 3 10-5-8-8 5-1z" fill="#0D3B57"/></g></svg>',
  bag: '<svg viewBox="0 0 64 64" class="gi gi-bag" aria-hidden="true"><g class="b"><rect x="16" y="20" width="32" height="34" rx="6" fill="#8A1538"/><path d="M26 20v-6h12v6" stroke="#5B3A22" stroke-width="4" fill="none"/><path d="M24 26v22M40 26v22" stroke="#F3E6CF" stroke-width="2.5"/></g><circle cx="22" cy="57" r="3" fill="#5B3A22"/><circle cx="42" cy="57" r="3" fill="#5B3A22"/></svg>',
  mosque: '<svg viewBox="0 0 64 64" class="gi gi-mosque" aria-hidden="true"><path class="c" d="M30 4a6 6 0 1 0 5 9 8 8 0 1 1-5-9z" fill="#C69B3C"/><path d="M14 56V40h5q13-22 26 0h5v16z" fill="#13807A"/><rect x="52" y="22" width="6" height="34" fill="#13807A"/><path d="M52 22q3-9 6 0z" fill="#13807A"/><rect x="6" y="28" width="6" height="28" fill="#13807A"/><path d="M6 28q3-9 6 0z" fill="#13807A"/><rect class="d" x="28" y="46" width="8" height="10" rx="4" fill="#F3E6CF"/></svg>',
  driver: '<svg viewBox="0 0 64 64" class="gi gi-driver" aria-hidden="true"><circle cx="32" cy="22" r="10" fill="#7A5232"/><path d="M20 18c2-8 22-8 24 0l-2 2H22z" fill="#0D3B57"/><path d="M12 58c2-14 10-20 20-20s18 6 20 20z" fill="#0D3B57"/><path d="M28 40l4 8 4-8" fill="#F3E6CF"/><g class="h"><path d="M44 46l10-6 4 4-10 8z" fill="#C69B3C"/></g></svg>',
  tag: '<svg viewBox="0 0 64 64" class="gi gi-tag" aria-hidden="true"><path d="M32 6v8" stroke="#5B3A22" stroke-width="2"/><g class="t"><path d="M20 16h24l6 10v26a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V26z" fill="#C69B3C"/><circle cx="32" cy="22" r="3" fill="#F3E6CF"/><text x="32" y="46" text-anchor="middle" font-family="Arial" font-weight="800" font-size="15" fill="#2A1E14">$</text></g></svg>',
  shield: '<svg viewBox="0 0 64 64" class="gi gi-shield" aria-hidden="true"><path class="s" d="M32 6l22 8v16c0 14-10 24-22 28C20 54 10 44 10 30V14z" fill="#13807A"/><path class="k" d="M22 32l7 7 14-15" stroke="#F3E6CF" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pyramid: '<svg viewBox="0 0 64 64" class="gi gi-pyr" aria-hidden="true"><circle class="sun" cx="48" cy="16" r="7" fill="#E2A23C"/><path d="M4 54L24 22l20 32z" fill="#D2A464"/><path d="M24 22l20 32H30z" fill="#B98B5A"/><path d="M36 54l12-18 12 18z" fill="#C9A06A"/><path d="M2 54h60" stroke="#5B3A22" stroke-width="2"/></svg>',
  shop: '<svg viewBox="0 0 64 64" class="gi gi-shop" aria-hidden="true"><g class="b"><path d="M14 22h36l-3 34H17z" fill="#8A1538"/><path d="M24 22v-4a8 8 0 0 1 16 0v4" stroke="#5B3A22" stroke-width="3" fill="none"/><path d="M18 30h28" stroke="#F3E6CF" stroke-width="2" stroke-dasharray="3 3"/></g></svg>',
  boat: '<svg viewBox="0 0 64 64" class="gi gi-boat" aria-hidden="true"><path class="m" d="M48 8a6 6 0 1 0 5 9 8 8 0 1 1-5-9z" fill="#C69B3C"/><g class="bt"><path d="M30 10v34" stroke="#5B3A22" stroke-width="2.5"/><path d="M32 12c10 8 14 20 14 30H32z" fill="#F3E6CF" stroke="#C69B3C" stroke-width="1.5"/><path d="M10 44h44c-3 6-8 9-15 9H25c-7 0-12-3-15-9z" fill="#7A5232"/></g><path class="wv" d="M2 58q6-4 12 0t12 0 12 0 12 0 12 0" stroke="#13807A" stroke-width="2.5" fill="none"/></svg>'
};
const DAY_IC = ["plane", "pyramid", "shop", "boat"];
const WHY_IC = ["plane", "bag", "mosque", "driver", "tag", "shield"];

function renderGulf(lang, c, analytics) {
  const LP = c.landingFamilies, T = LP[lang], U = UI[lang], ar = lang === "ar", set = c.settings, D = c.driverPage[lang];
  const base = (set.site_url || "").replace(/\/$/, ""), slug = LP.slug + "/", url = base + "/" + lang + "/" + slug;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const waMain = waLink(set.whatsapp, T.msg.split("{B}").join(brand));
  const arrow = ar ? " ←" : " →";
  const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, "\\u003c") + '</script>';
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: T.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  const svcLd = { "@context": "https://schema.org", "@type": "Service", name: T.h1, description: T.description, serviceType: "Private driver in Cairo for families", areaServed: { "@type": "City", name: "Cairo" }, url,
    provider: { "@type": "LocalBusiness", name: set.brand_latin, url: base + "/", telephone: "+" + String(set.whatsapp).replace(/\D/g, "") },
    offers: D.rows.map(r => ({ "@type": "Offer", name: r[0], price: r[1].replace(/[^0-9]/g, ""), priceCurrency: "USD" })) };
  const head = '<!doctype html><html lang="' + lang + '" dir="' + (ar ? "rtl" : "ltr") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(T.title) + '</title><meta name="description" content="' + esc(T.description) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/' + slug + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/' + slug + '"><link rel="canonical" href="' + url + '">'
    + '<meta property="og:title" content="' + esc(T.title) + '"><meta property="og:description" content="' + esc(T.description) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + base + LP.image + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#F3E6CF"><link rel="stylesheet" href="/media/fonts/fonts.css"><link rel="stylesheet" href="/assets/gulf.css?v=' + c.version + '">'
    + '<script>document.documentElement.classList.add("js")</script>' + analytics.head + ld(faqLd) + ld(svcLd) + '</head><body class="gf">'
    + '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="gfBrass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2D58A"/><stop offset=".5" stop-color="#C69B3C"/><stop offset="1" stop-color="#8D6A26"/></linearGradient></defs></svg>';

  const top = '<header class="gf-top"><a class="gf-brand" href="/' + lang + '/"><span class="gf-logo">' + ICONS.boat.replace('class="gi gi-boat"', 'class="gi"') + '</span><span class="gf-bt">' + esc(brand) + '</span></a><nav class="gf-lang" aria-label="Language">'
    + LANGS.map(k => '<a href="/' + k + '/' + slug + '"' + (k === lang ? ' aria-current="page"' : '') + '>' + { ar: "ع", en: "EN", fr: "FR", de: "DE", it: "IT" }[k] + '</a>').join("") + '</nav><a class="gf-wa" target="_blank" rel="noopener" href="' + waMain + '">WhatsApp</a></header>';

  const hero = '<section class="gf-hero"><div class="gf-sun" aria-hidden="true"></div>' + falcon + skyline + palm("p1") + palm("p2") + palm("p3")
    + '<div class="gf-wrap gf-hero-in"><p class="gf-kick rv"><span class="gf-sadu-dot"></span>' + esc(U.kick) + '<span class="gf-sadu-dot"></span></p><h1 class="rv d1">' + esc(T.h1) + '</h1><p class="gf-sub rv d2">' + esc(T.intro) + '</p>'
    + '<div class="gf-ctas rv d3"><a class="gf-btn main" target="_blank" rel="noopener" href="' + waMain + '">' + esc(T.cta) + '</a><a class="gf-btn line" href="#gf-day">' + esc(U.dayT) + arrow + '</a></div></div>' + dunes + '</section>';
  const sadu = '<div class="gf-sadu" aria-hidden="true"></div>';

  const day = '<section class="gf-sec" id="gf-day"><div class="gf-wrap"><div class="gf-head rv"><h2>' + esc(U.dayT) + '</h2><p>' + esc(U.dayS) + '</p></div><div class="gf-route"><svg class="gf-routeline" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path d="M20 20H980" /></svg><div class="gf-days">'
    + T.plan.map((p, k) => '<article class="gf-tent rv d' + (k + 1) + '"><div class="gf-tent-ic">' + ICONS[DAY_IC[k]] + '</div><span class="gf-step">' + (ar ? "٠١٢٣٤٥٦٧٨٩"[k + 1] : k + 1) + '</span><h3>' + esc(p[0]) + '</h3><p>' + esc(p[1]) + '</p></article>').join("") + '</div></div></div></section>';

  const why = '<section class="gf-sec gf-majlis"><div class="gf-wrap"><div class="gf-head rv"><div class="gf-dallahwrap">' + dallah + '</div><p class="gf-hos">' + esc(U.hos) + '</p><h2>' + esc(U.whyT) + '</h2></div><div class="gf-why">'
    + U.why.map((w, k) => '<div class="gf-wcard rv d' + (k % 3 + 1) + '"><div class="gf-wic">' + ICONS[WHY_IC[k]] + '</div><h3>' + esc(w[0]) + '</h3><p>' + esc(w[1]) + '</p></div>').join("") + '</div></div></section>';

  const places = (LP.links || []).map(s => (c.placePages.places.find(p => p.slug === s) || null)).filter(Boolean);
  const placesSec = places.length ? '<section class="gf-sec"><div class="gf-wrap"><div class="gf-head rv"><h2>' + esc(U.placesT) + '</h2></div><div class="gf-places">'
    + places.map((p, k) => '<a class="gf-place rv d' + (k % 3 + 1) + '" href="/' + lang + '/guide/' + p.slug + '/"><span class="gf-lattice">' + (p.card ? '<img src="' + esc(p.card) + '" alt="' + esc(p[lang].name) + '" width="400" height="300" loading="lazy" decoding="async">' : '') + '</span><b>' + esc(p[lang].name) + '</b><small>' + esc(p[lang].area) + '</small></a>').join("") + '</div></div></section>' : '';

  const price = '<section class="gf-sec"><div class="gf-wrap"><div class="gf-price rv"><div class="gf-price-l"><p class="gf-k2">' + esc(U.priceT) + '</p><h2>' + esc(U.priceB) + '</h2><p>' + esc(U.priceS) + '</p>'
    + '<table class="gf-pt"><thead><tr><th>' + esc(U.car) + '</th><th>' + esc(U.price) + '</th></tr></thead><tbody>' + D.rows.map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join("") + '</tbody></table><p class="gf-note">' + esc(T.priceNote) + '</p></div>'
    + '<div class="gf-price-r"><h3>' + esc(U.incT) + '</h3><ul>' + T.includes.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul><a class="gf-btn main" target="_blank" rel="noopener" href="' + waMain + '">' + esc(T.cta) + '</a></div></div></div></section>';

  const faq = '<section class="gf-sec"><div class="gf-wrap gf-faqwrap"><div class="gf-head rv"><h2>' + esc(U.faqT) + '</h2></div>' + T.faq.map(([q, a]) => '<details class="gf-faq rv"><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join("") + '</div></section>';
  const fin = '<section class="gf-fin"><div class="gf-wrap rv"><h2>' + esc(U.finT) + '</h2><p>' + esc(U.finS) + '</p><a class="gf-btn main big" target="_blank" rel="noopener" href="' + waMain + '">' + esc(T.cta) + '</a><p class="gf-home"><a href="/' + lang + '/">' + esc(U.home) + arrow + '</a></p></div>'
    + '<div class="gf-sea" aria-hidden="true"><div class="gf-dhowwrap">' + dhow + '</div><svg class="gf-waves" viewBox="0 0 1200 80" preserveAspectRatio="none"><path class="w1" d="M0 30q50-20 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0V80H0z" fill="#13807A"/><path class="w2" d="M0 44q50-18 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0V80H0z" fill="#0D3B57"/></svg></div></section>';
  const foot = '<footer class="gf-foot"><span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span><span dir="ltr">+' + esc(String(set.whatsapp).replace(/\D/g, "")) + '</span></footer>';

  return head + top + '<main>' + hero + sadu + day + why + placesSec + price + founderCard(lang, set, set.clients_count, false, true) + faq + fin + '</main>' + foot
    + '<script src="/assets/gulf.js?v=' + c.version + '" defer></script>' + analytics.body + '</body></html>';
}
module.exports = { renderGulf };
