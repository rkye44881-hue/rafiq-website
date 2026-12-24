"use strict";
/* "Today's Trip" (رحلة النهارده): a cartoon series, one place per trip in about 20 seconds.
   Its own look (paper, stickers, a white car on a dotted road), with a hub page and one page per trip.
   Texts and the list of trips are in content/trips.json; the videos and posters are in media/trips/. */
const inlineStyle = require("./inline-css.js");
const { esc, waLink } = require("./shared.js");
const DATA = require("../content/trips.json");
const LANGS = ["ar", "en", "fr", "de", "it"];
const LCODE = { ar: "ع", en: "EN", fr: "FR", de: "DE", it: "IT" };
const LNAME = { ar: "العربية", en: "English", fr: "Français", de: "Deutsch", it: "Italiano" };
const WA_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 8.2c-.3 0-.7.3-.8.9-.2 1 .3 2.5 1.7 3.9s2.9 1.9 3.9 1.7c.6-.1.9-.5.9-.8v-1l-1.8-.8-.8.8c-.9-.4-1.7-1.2-2.1-2.1l.8-.8L10 8.2z" fill="currentColor"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

/* the series' white car, side view (the same car as in the videos) */
const CAR = '<g class="tp-car"><ellipse cx="0" cy="2" rx="96" ry="7" fill="#103F49" opacity=".16"/>'
  + '<path d="M-92,-22 Q-92,-44 -70,-46 L-44,-50 Q-30,-78 -2,-80 L34,-80 Q58,-78 70,-52 L84,-46 Q94,-42 94,-28 L94,-16 Q94,-10 86,-10 L-84,-10 Q-92,-10 -92,-18Z" fill="#FFFFFF" stroke="#103F49" stroke-width="4" stroke-linejoin="round"/>'
  + '<path d="M-36,-50 Q-26,-70 -2,-72 L10,-72 L10,-50Z M18,-72 L32,-72 Q50,-70 60,-50 L18,-50Z" fill="#BFE0E4" stroke="#103F49" stroke-width="3" stroke-linejoin="round"/>'
  + '<path d="M84,-34 h9" stroke="#C9A04A" stroke-width="6" stroke-linecap="round"/><path d="M-90,-32 h7" stroke="#9A4C26" stroke-width="6" stroke-linecap="round"/>'
  + '<g fill="#24343A"><circle cx="-52" cy="-10" r="17"/><circle cx="52" cy="-10" r="17"/></g><g fill="#DCCBB2"><circle cx="-52" cy="-10" r="7"/><circle cx="52" cy="-10" r="7"/></g></g>';
const FACE = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><circle cx="-16" cy="0" r="6" fill="#3A1C12"/><circle cx="16" cy="0" r="6" fill="#3A1C12"/><path d="M-12,16 Q0,28 12,16" fill="none" stroke="#3A1C12" stroke-width="5" stroke-linecap="round"/><circle cx="-30" cy="14" r="7" fill="#F1A58A" opacity=".7"/><circle cx="30" cy="14" r="7" fill="#F1A58A" opacity=".7"/></g>';
const PALM = x => '<g transform="translate(' + x + ' 300)"><path d="M0,0 q4,-34 -2,-62" fill="none" stroke="#8A6A3C" stroke-width="6" stroke-linecap="round"/><g fill="none" stroke="#42766F" stroke-width="6" stroke-linecap="round"><path d="M-2,-62 q-22,-14 -36,2"/><path d="M-2,-62 q22,-16 38,-2"/><path d="M-2,-62 q-10,-24 -30,-22"/><path d="M-2,-62 q12,-24 30,-20"/></g></g>';
/* scene drawings, one per kind of place: "red" = the Red Pyramid with the Bent Pyramid behind it */
const ART = {
  red: '<path d="M350,300 L402,190 L480,132 L558,190 L610,300Z" fill="#DDBF90"/><path d="M480,132 L558,190 L610,300 L524,300Z" fill="#C9A874"/>'
    + '<path d="M60,300 L250,40 L440,300Z" fill="#C2674A"/><path d="M250,40 L440,300 L322,300Z" fill="#A9553A"/>' + FACE(238, 168, 1)
};
function scene(kind, flip) {
  return '<svg class="tp-scene" viewBox="0 0 640 380" role="img" aria-hidden="true"' + (flip ? ' style="transform:scaleX(-1)"' : '') + '>'
    + '<rect width="640" height="380" rx="28" fill="#CFE6E6"/><circle cx="548" cy="72" r="34" fill="#F1D48A"/>'
    + '<g fill="#fff" opacity=".85"><ellipse cx="120" cy="70" rx="46" ry="14"/><ellipse cx="96" cy="60" rx="26" ry="14"/><ellipse cx="140" cy="56" rx="30" ry="17"/><ellipse cx="420" cy="52" rx="34" ry="10"/></g>'
    + '<path d="M0,300 q80,-46 190,0 q120,-40 230,0 q110,-36 220,0 V380 H0Z" fill="#EBD9B4"/>' + (ART[kind] || ART.red) + PALM(590) + PALM(30)
    + '<rect y="300" width="640" height="80" fill="#DCCBB2"/><path d="M0,300 H640" stroke="#C9B48F" stroke-width="4"/><path d="M12,344 H628" stroke="#F7F5EF" stroke-width="6" stroke-dasharray="26 22" stroke-linecap="round"/>'
    + '<g transform="translate(150 330) scale(.74)">' + CAR + '</g></svg>';
}
const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, "\\u003c") + '</script>';
const money = lang => lang === "ar" ? "80$" : lang === "en" ? "$80" : "80 $";
const tripNo = (U, n, lang) => lang === "ar" || lang === "en" ? U.trip + " " + n : lang === "de" ? "Nr. " + n : lang === "fr" ? "N° " + n : "N. " + n;
const publishedTrips = c => DATA.trips.filter(t => !(t.date > c.today) || c.previewDrafts);

function shell(lang, c, analytics, o) {
  const U = DATA.ui[lang], ar = lang === "ar", set = c.settings, base = (set.site_url || "").replace(/\/$/, "");
  const url = k => base + "/" + k + "/" + o.path, brand = ar ? set.brand_ar : set.brand_latin;
  const head = '<!doctype html><html lang="' + lang + '" dir="' + (ar ? "rtl" : "ltr") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(o.title) + '</title><meta name="description" content="' + esc(o.desc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + url(k) + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + url("en") + '"><link rel="canonical" href="' + url(lang) + '">'
    + '<meta property="og:title" content="' + esc(o.title) + '"><meta property="og:description" content="' + esc(o.desc) + '"><meta property="og:type" content="' + (o.ogType || "website") + '"><meta property="og:url" content="' + url(lang) + '"><meta property="og:image" content="' + base + o.image + '"><meta name="twitter:card" content="summary_large_image">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">' + inlineStyle("trips") + analytics.head + o.ld.map(ld).join("") + '</head><body class="tp">';
  const top = '<header class="tp-top"><a class="tp-brand" href="/' + lang + '/">' + esc(brand) + '</a><a class="tp-series" href="/' + lang + '/trips/"><i aria-hidden="true"></i>' + esc(U.name) + '</a>'
    + '<nav class="tp-lang" aria-label="Language">' + LANGS.map(k => '<a href="/' + k + '/' + o.path + '" hreflang="' + k + '" title="' + LNAME[k] + '"' + (k === lang ? ' aria-current="page"' : '') + '>' + LCODE[k] + '</a>').join("") + '</nav></header>';
  const foot = '<footer class="tp-foot"><p>' + esc(U.foot) + '</p><p class="tp-fl"><a href="/' + lang + '/">' + esc(U.home) + '</a><a href="/' + lang + '/trips/">' + esc(U.all) + '</a><a href="/' + lang + '/guide/">' + esc({ ar: "الدليل السياحي", en: "Guide", fr: "Guide", de: "Reiseführer", it: "Guida" }[lang]) + '</a><a href="/' + lang + '/prices/">' + esc(U.prices) + '</a></p><p>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</p></footer>';
  return head + top + '<main>' + o.body + '</main>' + foot + analytics.body + '</body></html>';
}

/* price panel: the same real offer on every trip */
function priceBox(lang, c, waHref) {
  const U = DATA.ui[lang];
  return '<section class="tp-how"><div class="tp-wrap tp-how-in"><div><p class="tp-k light">' + esc(U.howK) + '</p><h2>' + esc(U.howT) + '</h2><ul>' + U.how.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul></div>'
    + '<div class="tp-price"><p class="tp-pr"><small>' + esc(U.from) + '</small> <b dir="ltr">' + money(lang) + '</b></p><p class="tp-per">' + esc(U.per) + '</p><a class="tp-wa" target="_blank" rel="noopener" href="' + waHref + '">' + WA_IC + '<span>' + esc(U.cta) + '</span></a><p class="tp-ph" dir="ltr">+20 120 157 3544</p></div></div></section>';
}

function renderTripsHub(lang, c, analytics) {
  const U = DATA.ui[lang], ar = lang === "ar", set = c.settings, base = (set.site_url || "").replace(/\/$/, "");
  const trips = publishedTrips(c).slice().sort((a, b) => b.n - a.n), up = DATA.upcoming[lang].slice(Math.max(0, trips.length - 1));
  const m = "/media/trips/";
  const cards = trips.map(t => { const T = t[lang];
    return '<article class="tp-card"><a class="tp-shot" href="/' + lang + '/trips/' + t.slug + '/" aria-label="' + esc(T.place) + '"><img src="' + m + t.slug + '-' + lang + '-poster.webp" srcset="' + m + t.slug + '-' + lang + '-poster-sm.webp 360w, ' + m + t.slug + '-' + lang + '-poster.webp 720w" sizes="(max-width:640px) 44vw, 250px" width="720" height="1280" alt="' + esc(T.place + " · " + U.name) + '" loading="lazy" decoding="async"><span class="tp-play">' + PLAY + '</span><span class="tp-len" dir="ltr">0:' + t.seconds[lang] + '</span></a>'
      + '<div class="tp-ctx"><p class="tp-chip">' + esc(tripNo(U, t.n, lang)) + '</p><h2><a href="/' + lang + '/trips/' + t.slug + '/">' + esc(T.place) + '</a></h2><p class="tp-where">' + esc(T.where) + '</p><ol class="tp-mini">' + T.items.map(i => '<li><b dir="ltr">' + esc(i.num) + '<small>' + esc(i.unit) + '</small></b><span>' + esc(i.h) + '</span></li>').join("") + '</ol><a class="tp-go" href="/' + lang + '/trips/' + t.slug + '/">' + esc(U.open) + (ar ? " ←" : " →") + '</a></div></article>'; }).join("");
  const soon = up.length ? '<section class="tp-sec"><div class="tp-wrap"><p class="tp-k">' + esc(U.soon) + '</p><h2 class="tp-h2">' + esc(U.soonT) + '</h2><ol class="tp-soon">' + up.map((n, i) => '<li><b>' + (trips.length + i + 1) + '</b><span>' + esc(n) + '</span></li>').join("") + '</ol></div></section>' : '';
  const listLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: U.name, description: U.seo_desc, inLanguage: lang, url: base + "/" + lang + "/trips/",
    mainEntity: { "@type": "ItemList", itemListElement: trips.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t[lang].place, url: base + "/" + lang + "/trips/" + t.slug + "/" })) } };
  const body = '<section class="tp-hero"><div class="tp-wrap tp-hero-in"><div class="tp-copy"><p class="tp-k">' + esc(U.kicker) + '</p><h1>' + esc(U.h1) + '</h1><p class="tp-lead">' + esc(U.lead) + '</p><ul class="tp-why">' + U.why.map(w => '<li>' + esc(w) + '</li>').join("") + '</ul></div><div class="tp-art">' + scene("red", ar) + '</div></div></section>'
    + '<section class="tp-sec"><div class="tp-wrap"><h2 class="tp-h2">' + esc(U.all) + '</h2><div class="tp-cards">' + cards + '</div></div></section>' + soon + priceBox(lang, c, waLink(set.whatsapp, U.msgHub));
  return shell(lang, c, analytics, { path: "trips/", title: U.seo_title, desc: U.seo_desc, image: m + (trips[0] ? trips[0].slug : "red-pyramid") + "-og.jpg", ld: [listLd], body });
}

function renderTrip(lang, c, t, analytics) {
  const U = DATA.ui[lang], T = t[lang], ar = lang === "ar", set = c.settings, base = (set.site_url || "").replace(/\/$/, "");
  const m = "/media/trips/" + t.slug + "-" + lang, url = base + "/" + lang + "/trips/" + t.slug + "/", no = tripNo(U, t.n, lang);
  const wa = waLink(set.whatsapp, U.msg.replace("{p}", T.place).replace("{n}", t.n));
  const all = publishedTrips(c), others = all.filter(x => x.slug !== t.slug).sort((a, b) => b.n - a.n).slice(0, 3);
  const vidLd = { "@context": "https://schema.org", "@type": "VideoObject", name: T.seo_title.split("|")[0].trim(), description: T.seo_desc, thumbnailUrl: [base + m + "-poster.webp"], uploadDate: t.date + "T09:00:00+02:00", duration: "PT" + t.seconds[lang] + "S", contentUrl: base + m + ".mp4", inLanguage: lang,
    publisher: { "@type": "Organization", name: set.brand_latin, url: base + "/" } };
  const crumbLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [[U.home, base + "/" + lang + "/"], [U.name, base + "/" + lang + "/trips/"], [T.place, url]].map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x[0], item: x[1] })) };
  const hero = '<section class="tp-hero trip"><div class="tp-wrap tp-trip-in"><div class="tp-copy"><nav class="tp-crumb" aria-label="Breadcrumb"><a href="/' + lang + '/">' + esc(U.home) + '</a><span aria-hidden="true">/</span><a href="/' + lang + '/trips/">' + esc(U.name) + '</a></nav>'
    + '<p class="tp-chip big">' + esc(no) + '</p><h1>' + esc(T.place) + '</h1><p class="tp-where">' + esc(T.where) + '</p><p class="tp-lead">' + esc(T.intro) + '</p>'
    + '<ol class="tp-nums">' + T.items.map((i, k) => '<li><a href="#tp-i' + (k + 1) + '"><b dir="ltr">' + esc(i.num) + '<small>' + esc(i.unit) + '</small></b><span>' + esc(i.cap) + '</span></a></li>').join("") + '</ol>'
    + '<a class="tp-wa" target="_blank" rel="noopener" href="' + wa + '">' + WA_IC + '<span>' + esc(U.cta) + '</span></a></div>'
    + '<div class="tp-phone"><video controls playsinline preload="none" poster="' + m + '-poster.webp" width="1080" height="1920" aria-label="' + esc(T.place + " · " + U.name) + '"><source src="' + m + '.mp4" type="video/mp4"></video><p class="tp-vcap">' + esc(U.watch) + ' · <span dir="ltr">' + t.seconds[lang] + ' ' + esc(U.sec) + '</span></p></div></div></section>';
  const items = '<section class="tp-sec"><div class="tp-wrap"><p class="tp-k">' + esc(T.place) + '</p><h2 class="tp-h2">' + esc(U.see) + '</h2><ol class="tp-items">' + T.items.map((i, k) => '<li id="tp-i' + (k + 1) + '"><span class="tp-n" aria-hidden="true">' + (k + 1) + '</span><div class="tp-fact"><b dir="ltr">' + esc(i.num) + '<small>' + esc(i.unit) + '</small></b><span>' + esc(i.cap) + '</span></div><h3>' + esc(i.h) + '</h3><p>' + esc(i.p) + '</p></li>').join("") + '</ol>'
    + '<p class="tp-links">' + (t.guide ? '<a href="/' + lang + '/guide/' + t.guide + '/">' + esc(U.guide.replace("{p}", T.guideName || T.place)) + (ar ? " ←" : " →") + '</a>' : '') + '<a href="/' + lang + '/prices/">' + esc(U.prices) + (ar ? " ←" : " →") + '</a><a href="/' + lang + '/trips/">' + esc(U.all) + (ar ? " ←" : " →") + '</a></p></div></section>';
  const more = others.length ? '<section class="tp-sec"><div class="tp-wrap"><h2 class="tp-h2">' + esc(U.all) + '</h2><ul class="tp-more">' + others.map(x => '<li><a href="/' + lang + '/trips/' + x.slug + '/"><b>' + x.n + '</b><span>' + esc(x[lang].place) + '</span></a></li>').join("") + '</ul></div></section>' : '';
  const langs = '<section class="tp-sec tight"><div class="tp-wrap"><p class="tp-k">' + esc(U.langs) + '</p><p class="tp-ll">' + LANGS.filter(k => k !== lang).map(k => '<a href="/' + k + '/trips/' + t.slug + '/" hreflang="' + k + '" lang="' + k + '">' + esc(t[k].place) + ' <small>' + LNAME[k] + '</small></a>').join("") + '</p></div></section>';
  return shell(lang, c, analytics, { path: "trips/" + t.slug + "/", title: T.seo_title, desc: T.seo_desc, image: "/media/trips/" + t.slug + "-og.jpg", ogType: "video.other", ld: [vidLd, crumbLd], body: hero + items + priceBox(lang, c, wa) + more + langs });
}

module.exports = { renderTripsHub, renderTrip, publishedTrips, TRIPS: DATA };
