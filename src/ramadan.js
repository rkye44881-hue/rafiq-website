"use strict";
/* Ramadan 2027 landing page. Its own world: a night sky over Cairo's domes and minarets, swinging fanous lanterns,
   a glowing crescent, Islamic star patterns, a live countdown to Ramadan, mihrab-arch cards with moving icons
   (sunset, the iftar cannon, Taraweeh, the mesaharaty drum), Eid fireworks. Text: content/landing-ramadan.json + ramadan-ui.json. */
const { esc, waLink, arDigits } = require("./shared.js");
const { founderCard } = require("./founder-card.js");
const UI = require("./ramadan-ui.json");
const { imsakiya } = require("./prayer.js");
const LANGS = ["ar", "en", "fr", "de", "it"];

/* deterministic pseudo-random so every build is the same */
const rnd = (() => { let s = 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })();

const DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
  + '<radialGradient id="rmGlass" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#FFE7A3"/><stop offset=".45" stop-color="#F0A93B"/><stop offset="1" stop-color="#8E2A1E"/></radialGradient>'
  + '<radialGradient id="rmGlass2" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#D8FFF1"/><stop offset=".45" stop-color="#2FB58C"/><stop offset="1" stop-color="#0B4A3B"/></radialGradient>'
  + '<radialGradient id="rmFlame" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF6D5"/><stop offset=".5" stop-color="#FFD36B" stop-opacity=".9"/><stop offset="1" stop-color="#FFB13B" stop-opacity="0"/></radialGradient>'
  + '<linearGradient id="rmGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DA8B"/><stop offset="1" stop-color="#B9842F"/></linearGradient>'
  + '</defs></svg>';

/* fanous (Ramadan lantern) */
const lantern = (cls, glass) => '<svg class="rm-fan ' + cls + '" viewBox="0 0 80 230" aria-hidden="true"><line x1="40" y1="0" x2="40" y2="40" stroke="url(#rmGold)" stroke-width="1.6"/><circle cx="40" cy="45" r="5" fill="none" stroke="url(#rmGold)" stroke-width="2.2"/>'
  + '<path d="M30 50h20l9 15H21z" fill="url(#rmGold)"/><path d="M36 50l4-6 4 6z" fill="url(#rmGold)"/>'
  + '<path d="M21 65h38l9 22v50l-9 22H21l-9-22V87z" fill="url(#' + glass + ')" stroke="url(#rmGold)" stroke-width="2.6"/>'
  + '<g stroke="url(#rmGold)" stroke-width="1.6" fill="none" opacity=".9"><path d="M30 65v94M40 65v94M50 65v94"/><path d="M12 87h56M12 137h56"/><path d="M21 112q19-18 38 0M21 112q19 18 38 0"/></g>'
  + '<circle class="rm-flame" cx="40" cy="112" r="17" fill="url(#rmFlame)"/>'
  + '<path d="M21 159h38l-8 15H29z" fill="url(#rmGold)"/><path d="M33 174h14l-7 20z" fill="url(#rmGold)"/><circle cx="40" cy="199" r="3" fill="url(#rmGold)"/></svg>';

const crescent = '<svg class="rm-moon" viewBox="0 0 120 120" aria-hidden="true"><defs><mask id="rmCut"><rect width="120" height="120" fill="#fff"/><circle cx="76" cy="46" r="44" fill="#000"/></mask></defs><circle cx="58" cy="60" r="46" fill="url(#rmGold)" mask="url(#rmCut)"/><path class="rm-moonstar" d="M92 70l3.5 8 8.5.8-6.5 5.6 2 8.4-7.5-4.5-7.5 4.5 2-8.4-6.5-5.6 8.5-.8z" fill="#FFE7A3"/></svg>';

/* Cairo domes and minarets with windows that light up one by one */
function skyline() {
  let w = "";
  const win = (x, y) => { w += '<rect class="rm-win" x="' + x + '" y="' + y + '" width="7" height="13" rx="3.5" style="animation-delay:' + (rnd() * 6).toFixed(2) + 's"/>'; };
  for (let i = 0; i < 9; i++) win(520 + i * 18, 205);
  for (let i = 0; i < 5; i++) win(150 + i * 18, 222);
  for (let i = 0; i < 5; i++) win(925 + i * 18, 222);
  const minaret = (x, h) => '<path d="M' + x + ' 260V' + (260 - h) + 'h14V260z"/><path d="M' + (x - 4) + ' ' + (260 - h * 0.62) + 'h22v6h-22z"/><path d="M' + (x - 3) + ' ' + (260 - h * 0.86) + 'h20v5h-20z"/><path d="M' + (x + 1) + ' ' + (260 - h) + 'q6-26 12 0z"/><path d="M' + (x + 7) + ' ' + (260 - h - 24) + 'v-10" stroke="#C9A04A" stroke-width="2"/>';
  return '<svg class="rm-city" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="rm-far" fill="#0C2A33">'
    + '<path d="M0 260V215h60v-20q30-30 60 0v20h40V260z"/><path d="M300 260v-30q40-50 80 0v30z"/><path d="M820 260v-34q44-52 88 0v34z"/><path d="M1080 260v-40h40v-16q20-24 40 0v16h40V260z"/>' + minaret(270, 150) + minaret(1050, 140) + '</g>'
    + '<g class="rm-near" fill="#061A20">'
    + '<path d="M120 260v-44h20q50-70 100 0h20v44z"/><path d="M890 260v-44h20q50-70 100 0h20v44z"/>'
    + '<path d="M480 260V200h18q102-150 204 0h18V260z"/><path d="M590 120l10-18 10 18z" fill="#C9A04A"/><path d="M600 84a7 7 0 1 0 6 11 9 9 0 1 1-6-11z" fill="#E8C56A"/>'
    + minaret(440, 190) + minaret(746, 190) + minaret(80, 120) + minaret(1110, 120)
    + '<rect x="0" y="252" width="1200" height="8"/></g><g class="rm-wins" fill="#FFC85A">' + w + '</g></svg>';
}

/* small moving icons for the four parts of the day */
const ICONS = [
  '<svg viewBox="0 0 80 80" class="ic-sun" aria-hidden="true"><circle class="s" cx="40" cy="44" r="14" fill="#F6B14A"/><g class="r" stroke="#F6B14A" stroke-width="3" stroke-linecap="round"><path d="M40 18v-6M58 26l4-4M22 26l-4-4M66 44h6M8 44h6"/></g><rect x="0" y="52" width="80" height="28" fill="#0E3B3A"/><path d="M6 60h68M16 68h48" stroke="#2C6B63" stroke-width="2.5" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 80 80" class="ic-cannon" aria-hidden="true"><g class="puff"><circle cx="66" cy="22" r="7" fill="#EDE3CF"/><circle cx="74" cy="14" r="5" fill="#EDE3CF"/><circle cx="58" cy="12" r="4" fill="#EDE3CF"/></g><circle class="flash" cx="60" cy="30" r="5" fill="#FFD36B"/><g class="body"><path d="M14 44l40-16 4 9-40 16z" fill="#C9A04A"/><path d="M52 27l6-2 4 10-6 2z" fill="#8D6A26"/></g><circle cx="26" cy="54" r="11" fill="none" stroke="#E8C56A" stroke-width="4"/><circle cx="26" cy="54" r="3" fill="#E8C56A"/><path d="M8 66h48" stroke="#2C6B63" stroke-width="3" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 80 80" class="ic-mosque" aria-hidden="true"><g class="tw" fill="#FFE7A3"><circle cx="14" cy="14" r="1.8"/><circle cx="66" cy="10" r="1.6"/><circle cx="58" cy="24" r="1.3"/></g><path class="cr" d="M36 6a7 7 0 1 0 6 11 9 9 0 1 1-6-11z" fill="#F6DA8B"/><path d="M20 66V48h6q14-26 28 0h6v18z" fill="#E8C56A"/><path d="M38 22v6" stroke="#E8C56A" stroke-width="2"/><rect x="62" y="28" width="7" height="38" fill="#E8C56A"/><path d="M62 28q3.5-10 7 0z" fill="#E8C56A"/><rect x="8" y="34" width="7" height="32" fill="#E8C56A"/><path d="M8 34q3.5-10 7 0z" fill="#E8C56A"/><rect class="dr" x="36" y="54" width="8" height="12" rx="4" fill="#0E3B3A"/><path d="M4 66h72" stroke="#2C6B63" stroke-width="3" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 80 80" class="ic-drum" aria-hidden="true"><g class="w" fill="none" stroke="#F6DA8B" stroke-width="2.5" stroke-linecap="round"><path d="M58 22q8 8 0 16"/><path d="M64 16q14 14 0 28"/></g><ellipse cx="34" cy="34" rx="20" ry="7" fill="#F2E3C2"/><path d="M14 34v22q20 12 40 0V34" fill="#B8572E"/><path d="M14 40l40 0M18 48l32 0" stroke="#E8C56A" stroke-width="2"/><ellipse cx="34" cy="34" rx="20" ry="7" fill="none" stroke="#E8C56A" stroke-width="2"/><g class="st"><path d="M44 10l-6 22" stroke="#EDE3CF" stroke-width="3.5" stroke-linecap="round"/><circle cx="38" cy="32" r="3" fill="#EDE3CF"/></g></svg>'
];
const STAR8 = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3 5.5L21 5l-1.5 6L23 12l-3.5 1L21 19l-6-1.5L12 23l-3-5.5L3 19l1.5-6L1 12l3.5-1L3 5l6 1.5z" fill="currentColor"/></svg>';


/* prayer-time helpers: 12-hour with ص/م in Arabic, AM/PM in English, 24-hour in fr/de/it */
const PR_IC = [
  '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 24h24" stroke="#E8C56A" stroke-width="2" stroke-linecap="round"/><path d="M18 6a6 6 0 1 0 5 9 7 7 0 1 1-5-9z" fill="#E8C56A"/><circle cx="9" cy="9" r="1.2" fill="#FFE7A3"/></svg>',
  '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 22a8 8 0 0 1 16 0z" fill="#F6B14A"/><path d="M4 22h24M16 8v3M7 12l2 2M25 12l-2 2" stroke="#F6B14A" stroke-width="2" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="6" fill="#F6DA8B"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l3 3M22 22l3 3M25 7l-3 3M10 22l-3 3" stroke="#F6DA8B" stroke-width="2" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="20" cy="14" r="6" fill="#F0B65A"/><path d="M4 26h24" stroke="#E8C56A" stroke-width="2" stroke-linecap="round"/><path d="M6 26l6-8 5 8" fill="#C9A04A"/></svg>',
  '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 22a7 7 0 0 1 14 0z" fill="#F08A4B"/><path d="M4 22h24M8 26h16" stroke="#F08A4B" stroke-width="2" stroke-linecap="round"/></svg>',
  '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M14 5a8 8 0 1 0 8 13 10 10 0 1 1-8-13z" fill="#E8C56A"/><circle cx="24" cy="8" r="1.3" fill="#FFE7A3"/><circle cx="27" cy="14" r="1" fill="#FFE7A3"/></svg>'
];
function fmtTime(h, lang, U) {
  let t = Math.round(h * 60); let H = Math.floor(t / 60) % 24, M = t % 60;
  const two = n => (n < 10 ? "0" : "") + n;
  let s;
  if (lang === "ar" || lang === "en") { const pm = H >= 12; let h12 = H % 12; if (h12 === 0) h12 = 12; s = h12 + ":" + two(M) + " " + (pm ? U.pm : U.am); }
  else s = H + ":" + two(M);
  return lang === "ar" ? s.replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]) : s;
}

function renderRamadan(lang, c, analytics) {
  const LP = c.landingRamadan, T = LP[lang], U = UI[lang], ar = lang === "ar", set = c.settings;
  const D = c.driverPage[lang];
  const base = (set.site_url || "").replace(/\/$/, ""), slug = LP.slug + "/", url = base + "/" + lang + "/" + slug;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const wa = t => waLink(set.whatsapp, t.split("{B}").join(brand));
  const waMain = wa(T.msg);
  const arrow = ar ? " ←" : " →";
  const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, "\\u003c") + '</script>';
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: T.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  const svcLd = { "@context": "https://schema.org", "@type": "Service", name: T.h1, description: T.description, serviceType: "Private driver in Cairo during Ramadan", areaServed: { "@type": "City", name: "Cairo" }, url,
    provider: { "@type": "LocalBusiness", name: set.brand_latin, url: base + "/", telephone: "+" + String(set.whatsapp).replace(/\D/g, "") },
    offers: D.rows.map(r => ({ "@type": "Offer", name: r[0], price: r[1].replace(/[^0-9]/g, ""), priceCurrency: "USD" })) };
  const head = '<!doctype html><html lang="' + lang + '" dir="' + (ar ? "rtl" : "ltr") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(T.title) + '</title><meta name="description" content="' + esc(T.description) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/' + slug + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/' + slug + '"><link rel="canonical" href="' + url + '">'
    + '<meta property="og:title" content="' + esc(T.title) + '"><meta property="og:description" content="' + esc(T.description) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + base + LP.image + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#061A20"><link rel="stylesheet" href="/media/fonts/fonts.css"><link rel="stylesheet" href="/assets/ramadan.css?v=' + c.version + '">'
    + '<script>document.documentElement.classList.add("js")</script>' + analytics.head + ld(faqLd) + ld(svcLd) + '</head><body class="rm">';

  const top = '<header class="rm-top"><a class="rm-brand" href="/' + lang + '/"><span class="rm-logo">' + crescent + '</span><span class="rm-bt">' + esc(brand) + '</span></a><nav class="rm-lang" aria-label="Language">'
    + LANGS.map(k => '<a href="/' + k + '/' + slug + '"' + (k === lang ? ' aria-current="page"' : '') + '>' + { ar: "ع", en: "EN", fr: "FR", de: "DE", it: "IT" }[k] + '</a>').join("") + '</nav><a class="rm-wa" target="_blank" rel="noopener" href="' + waMain + '">WhatsApp</a></header>';

  let stars = ""; for (let i = 0; i < 46; i++) stars += '<i style="left:' + (rnd() * 100).toFixed(1) + '%;top:' + (rnd() * 62).toFixed(1) + '%;animation-delay:' + (rnd() * 4).toFixed(2) + 's;--s:' + (1 + rnd() * 2).toFixed(1) + 'px"></i>';
  const unit = (k, n) => '<div class="rm-cd-u"><b data-u="' + k + '">' + (ar ? "٠٠" : "00") + '</b><span>' + esc(U.u[n]) + '</span></div>';
  const hero = '<section class="rm-hero"><div class="rm-stars" aria-hidden="true">' + stars + '</div><div class="rm-moonwrap">' + crescent + '</div>'
    + '<div class="rm-fans" aria-hidden="true">' + lantern("f1", "rmGlass") + lantern("f2", "rmGlass2") + lantern("f3", "rmGlass") + lantern("f4", "rmGlass2") + '</div>'
    + '<div class="rm-wrap rm-hero-in"><p class="rm-kick rv"><span>' + STAR8 + '</span>' + esc(U.kick) + '<span>' + STAR8 + '</span></p><h1 class="rv d1">' + esc(T.h1) + '</h1><p class="rm-sub rv d2">' + esc(T.intro) + '</p>'
    + '<div class="rm-cd rv d3" data-target="2027-02-07T22:00:00Z" data-ar="' + (ar ? 1 : 0) + '" data-on="' + esc(U.on) + '"><p>' + esc(U.cd) + '</p><div class="rm-cd-row">' + unit("d", 0) + unit("h", 1) + unit("m", 2) + unit("s", 3) + '</div></div>'
    + '<div class="rm-ctas rv d4"><a class="rm-btn gold" target="_blank" rel="noopener" href="' + waMain + '">' + esc(T.cta) + '</a><a class="rm-btn line" href="#rm-day">' + esc(U.dayT) + arrow + '</a></div></div>'
    + skyline() + '</section>';
  const band = '<div class="rm-band" aria-hidden="true"></div>';

  const day = '<section class="rm-sec" id="rm-day"><div class="rm-wrap"><div class="rm-head rv"><span class="rm-orn">' + STAR8 + '</span><h2>' + esc(U.dayT) + '</h2><p>' + esc(U.dayS) + '</p></div><div class="rm-arches">'
    + T.plan.map((p, k) => '<article class="rm-arch a' + k + ' rv d' + (k + 1) + '"><div class="rm-arch-ic">' + ICONS[k] + '</div><span class="rm-arch-tag">' + esc(U.icons[k]) + '</span><h3>' + esc(p[0]) + '</h3><p>' + esc(p[1]) + '</p></article>').join("") + '</div></div></section>';

  /* iftar / imsak card + prayer times for Cairo + the full 30-day timetable */
  const IMS = imsakiya();
  const KEYS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
  const dg = n => ar ? String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]) : String(n);
  const dateLb = r => dg(r.d) + " " + U.months[r.m - 1];
  const d1 = IMS[0];
  const tdata = IMS.map(r => [r.y, r.m, r.d].concat(["imsak"].concat(KEYS).map(k => Math.round(r.t[k] * 60))));
  const times = '<section class="rm-sec rm-times" id="rm-times"><div class="rm-wrap"><div class="rm-head rv"><span class="rm-orn">' + STAR8 + '</span><h2>' + esc(U.imT) + '</h2><p>' + esc(U.imS) + '</p></div>'
    + '<div class="rm-tgrid" data-times="' + esc(JSON.stringify(tdata)) + '" data-lang="' + lang + '" data-am="' + esc(U.am) + '" data-pm="' + esc(U.pm) + '" data-today="' + esc(U.today) + '" data-months="' + esc(JSON.stringify(U.months)) + '">'
    + '<div class="rm-ifcard rv"><div class="rm-iflamp">' + lantern("f6", "rmGlass") + '</div><p class="rm-ifday" data-day>' + esc(U.day1) + ' · ' + esc(dateLb(d1)) + '</p><h3>' + esc(U.ifT) + '</h3>'
    + '<div class="rm-ifrow"><div class="rm-ifbox im"><span>' + esc(U.imsak) + '</span><b data-k="imsak">' + esc(fmtTime(d1.t.imsak, lang, U)) + '</b></div><div class="rm-ifbox ift"><span>' + esc(U.iftar) + '</span><b data-k="maghrib">' + esc(fmtTime(d1.t.maghrib, lang, U)) + '</b></div></div>'
    + '<p class="rm-ifcd" data-cd hidden data-ti="' + esc(U.toIftar) + '" data-tm="' + esc(U.toImsak) + '"></p></div>'
    + '<div class="rm-prcard rv d1"><h3>' + esc(U.prT) + '</h3><ul class="rm-prlist">' + KEYS.map((k, i) => '<li data-p="' + k + '"><span class="rm-pric">' + PR_IC[i] + '</span><span class="rm-prn">' + esc(U.pn[i]) + '</span><b data-k="' + k + '">' + esc(fmtTime(d1.t[k], lang, U)) + '</b></li>').join("") + '</ul><p class="rm-next" data-next hidden data-lb="' + esc(U.next) + '"></p></div></div>'
    + '<details class="rm-imtab rv"><summary>' + esc(U.show) + '</summary><div class="rm-tabwrap"><table><thead><tr>' + U.th.map(h => '<th>' + esc(h) + '</th>').join("") + '</tr></thead><tbody>'
    + IMS.map(r => '<tr data-date="' + r.y + '-' + String(r.m).padStart(2, "0") + '-' + String(r.d).padStart(2, "0") + '"><td>' + dg(r.day) + '</td><td>' + esc(dateLb(r)) + '</td><td>' + esc(fmtTime(r.t.imsak, lang, U)) + '</td><td>' + esc(fmtTime(r.t.fajr, lang, U)) + '</td><td>' + esc(fmtTime(r.t.maghrib, lang, U)) + '</td><td>' + esc(fmtTime(r.t.isha, lang, U)) + '</td></tr>').join("")
    + '</tbody></table></div></details></div></section>';
  const places = (LP.links || []).map(s => (c.placePages.places.find(p => p.slug === s) || null)).filter(Boolean);
  const placesSec = places.length ? '<section class="rm-sec rm-night"><div class="rm-wrap"><div class="rm-head rv"><span class="rm-orn">' + STAR8 + '</span><h2>' + esc(U.placesT) + '</h2></div><div class="rm-places">'
    + places.map((p, k) => '<a class="rm-place rv d' + (k % 4 + 1) + '" href="/' + lang + '/guide/' + p.slug + '/"><span class="rm-frame">' + (p.card ? '<img src="' + esc(p.card) + '" alt="' + esc(p[lang].name) + '" width="400" height="300" loading="lazy" decoding="async">' : '') + '</span><b>' + esc(p[lang].name) + '</b><small>' + esc(p[lang].area) + '</small></a>').join("") + '</div></div></section>' : '';

  const price = '<section class="rm-sec"><div class="rm-wrap"><div class="rm-price rv"><span class="rm-corner c1"></span><span class="rm-corner c2"></span><span class="rm-corner c3"></span><span class="rm-corner c4"></span>'
    + '<div class="rm-price-l"><p class="rm-kick2">' + esc(U.priceT) + '</p><h2>' + esc(U.priceB) + '</h2><p>' + esc(U.priceS) + '</p>'
    + '<table class="rm-pt"><thead><tr><th>' + esc(U.car) + '</th><th>' + esc(U.price) + '</th></tr></thead><tbody>' + D.rows.map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join("") + '</tbody></table><p class="rm-note">' + esc(T.priceNote) + '</p></div>'
    + '<div class="rm-price-r"><h3>' + esc(U.incT) + '</h3><ul>' + T.includes.map(x => '<li><span>' + STAR8 + '</span>' + esc(x) + '</li>').join("") + '</ul><a class="rm-btn gold" target="_blank" rel="noopener" href="' + waMain + '">' + esc(T.cta) + '</a></div></div></div></section>';

  let fw = ""; for (let b = 0; b < 5; b++) { let dots = ""; for (let i = 0; i < 12; i++) dots += '<i style="--a:' + (i * 30) + 'deg"></i>'; fw += '<span class="rm-fw b' + b + '">' + dots + '</span>'; }
  const eid = '<section class="rm-sec rm-eid"><div class="rm-fws" aria-hidden="true">' + fw + '</div><div class="rm-wrap rv"><div class="rm-eid-moon">' + crescent + '</div><h2>' + esc(U.eidT) + '</h2><p>' + esc(U.eidS) + '</p><a class="rm-btn gold" target="_blank" rel="noopener" href="' + wa(U.eidM) + '">' + esc(U.eidB) + '</a></div></section>';

  const faq = '<section class="rm-sec"><div class="rm-wrap rm-faqwrap"><div class="rm-head rv"><span class="rm-orn">' + STAR8 + '</span><h2>' + esc(U.faqT) + '</h2></div>' + T.faq.map(([q, a]) => '<details class="rm-faq rv"><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join("") + '</div></section>';
  const fin = '<section class="rm-sec rm-fin"><div class="rm-wrap rv"><div class="rm-finlamp">' + lantern("f5", "rmGlass") + '</div><h2>' + esc(U.finT) + '</h2><p>' + esc(U.finS) + '</p><a class="rm-btn gold big" target="_blank" rel="noopener" href="' + waMain + '">' + esc(T.cta) + '</a><p class="rm-home"><a href="/' + lang + '/">' + esc(U.home) + arrow + '</a></p></div></section>';
  const foot = '<footer class="rm-foot"><span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span><span dir="ltr">+' + esc(String(set.whatsapp).replace(/\D/g, "")) + '</span></footer>';

  return head + DEFS + top + '<main>' + hero + band + times + day + placesSec + price + eid + founderCard(lang, set, set.clients_count, true, true) + faq + fin + '</main>' + foot
    + '<script src="/assets/ramadan.js?v=' + c.version + '" defer></script>' + analytics.body + '</body></html>';
}
module.exports = { renderRamadan };
