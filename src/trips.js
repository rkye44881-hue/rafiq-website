"use strict";
/* "Today's Trip" (رحلة النهارده): a cartoon series, one place per trip in about 20 seconds.
   Its own look (paper, stickers, a white car on a dotted road), all on one page: today's trip on top, earlier ones below.
   Texts and the list of trips are in content/trips.json; the videos and posters are in media/trips/. */
const inlineStyle = require("./inline-css.js");
const { esc, waLink } = require("./shared.js");
const DATA = require("../content/trips.json");
const LANGS = ["ar", "en", "fr", "de", "it"];
const LCODE = { ar: "ع", en: "EN", fr: "FR", de: "DE", it: "IT" };
const LNAME = { ar: "العربية", en: "English", fr: "Français", de: "Deutsch", it: "Italiano" };
const WA_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 8.2c-.3 0-.7.3-.8.9-.2 1 .3 2.5 1.7 3.9s2.9 1.9 3.9 1.7c.6-.1.9-.5.9-.8v-1l-1.8-.8-.8.8c-.9-.4-1.7-1.2-2.1-2.1l.8-.8L10 8.2z" fill="currentColor"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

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
  const foot = '<footer class="tp-foot"><p>' + esc(U.foot) + '</p><p class="tp-fl"><a href="/' + lang + '/">' + esc(U.home) + '</a><a href="/' + lang + '/guide/">' + esc({ ar: "الدليل السياحي", en: "Guide", fr: "Guide", de: "Reiseführer", it: "Guida" }[lang]) + '</a><a href="/' + lang + '/prices/">' + esc(U.prices) + '</a></p><p>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</p></footer>';
  return head + top + '<main>' + o.body + '</main>' + foot + analytics.body + '</body></html>';
}

/* price panel: the same real offer on every trip */
function priceBox(lang, c, waHref) {
  const U = DATA.ui[lang];
  return '<section class="tp-how"><div class="tp-wrap tp-how-in"><div><p class="tp-k light">' + esc(U.howK) + '</p><h2>' + esc(U.howT) + '</h2><ul>' + U.how.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul></div>'
    + '<div class="tp-price"><p class="tp-pr"><small>' + esc(U.from) + '</small> <b dir="ltr">' + money(lang) + '</b></p><p class="tp-per">' + esc(U.per) + '</p><a class="tp-wa" target="_blank" rel="noopener" href="' + waHref + '">' + WA_IC + '<span>' + esc(U.cta) + '</span></a><p class="tp-ph" dir="ltr">+20 120 157 3544</p></div></div></section>';
}

function renderTripsHub(lang, c, analytics) {
  const U = DATA.ui[lang], ar = lang === "ar", set = c.settings, base = (set.site_url || "").replace(/\/$/, ""), url = base + "/" + lang + "/trips/";
  const trips = publishedTrips(c).slice().sort((a, b) => b.n - a.n), m = "/media/trips/";
  const wa = t => waLink(set.whatsapp, U.msg.replace("{p}", t[lang].place).replace("{n}", t.n));
  const video = (t, lazy) => '<video controls playsinline preload="none" poster="' + m + t.slug + '-' + lang + (lazy ? '-poster-sm.webp' : '-poster.webp') + '" width="1080" height="1920" aria-label="' + esc(t[lang].place + " · " + U.name) + '"><source src="' + m + t.slug + '-' + lang + '.mp4" type="video/mp4"></video>';
  const nums = T => '<ol class="tp-nums">' + T.items.map(i => '<li><b dir="ltr">' + esc(i.num) + '<small>' + esc(i.unit) + '</small></b><span>' + esc(i.h) + '</span></li>').join("") + '</ol>';
  const guide = t => t.guide ? '<a class="tp-go" href="/' + lang + '/guide/' + t.guide + '/">' + esc({ ar: "اعرف أكتر عن المكان", en: "More about the place", fr: "En savoir plus sur le lieu", de: "Mehr über den Ort", it: "Scopri di più sul luogo" }[lang]) + (ar ? " ←" : " →") + '</a>' : '';
  const f = trips[0], rest = trips.slice(1);
  const feat = !f ? '' : '<article class="tp-feat" id="' + esc(f.slug) + '"><div class="tp-phone">' + video(f) + '</div><div class="tp-copy"><p class="tp-chip big">' + esc(U.today + " · " + tripNo(U, f.n, lang)) + '</p><h2>' + esc(f[lang].place) + '</h2><p class="tp-where">' + esc(f[lang].where) + '</p><p class="tp-lead">' + esc(f[lang].intro) + '</p>' + nums(f[lang])
    + '<p class="tp-act"><a class="tp-wa" target="_blank" rel="noopener" href="' + wa(f) + '">' + WA_IC + '<span>' + esc(U.cta) + '</span></a>' + guide(f) + '</p></div></article>';
  const older = rest.length ? '<section class="tp-sec"><div class="tp-wrap"><h2 class="tp-h2">' + esc(U.earlier) + '</h2><div class="tp-cards">' + rest.map(t => '<article class="tp-card" id="' + esc(t.slug) + '"><div class="tp-shot">' + video(t, true) + '</div><div class="tp-ctx"><p class="tp-chip">' + esc(tripNo(U, t.n, lang)) + '</p><h3>' + esc(t[lang].place) + '</h3><p class="tp-where">' + esc(t[lang].where) + '</p><p class="tp-desc">' + esc(t[lang].intro) + '</p>' + guide(t) + '</div></article>').join("") + '</div></div></section>' : '';
  const vids = trips.map(t => ({ "@context": "https://schema.org", "@type": "VideoObject", name: t[lang].place + " | " + U.name + " " + t.n, description: t[lang].seo_desc, thumbnailUrl: [base + m + t.slug + "-" + lang + "-poster.webp"], uploadDate: t.date + "T09:00:00+02:00", duration: "PT" + t.seconds[lang] + "S", contentUrl: base + m + t.slug + "-" + lang + ".mp4", url: url + "#" + t.slug, inLanguage: lang }));
  const pageLd = { "@context": "https://schema.org", "@type": "CollectionPage", name: U.name, description: U.seo_desc, inLanguage: lang, url, publisher: { "@type": "Organization", name: set.brand_latin, url: base + "/" } };
  const body = '<section class="tp-hero"><div class="tp-wrap"><div class="tp-headline"><p class="tp-k">' + esc(U.kicker) + '</p><h1>' + esc(U.h1) + '</h1><p class="tp-lead">' + esc(U.lead) + '</p></div>' + feat + '</div></section>' + older + priceBox(lang, c, waLink(set.whatsapp, U.msgHub));
  return shell(lang, c, analytics, { path: "trips/", title: U.seo_title, desc: U.seo_desc, image: m + (f ? f.slug : "red-pyramid") + "-og.jpg", ld: [pageLd].concat(vids), body });
}

module.exports = { renderTripsHub, publishedTrips, TRIPS: DATA };
