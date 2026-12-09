/* Guide phase 1: one page per top place (all five site languages), a "My day" planner page, and the PWA files.
   Owner rule 2026-12-09: no ticket prices and no opening hours here; every page links to the official website instead. */
"use strict";
const { esc, ic, waLink } = require("./shared.js");

const PP_LANGS = ["ar", "en", "fr", "de", "it"];
const PP_UI = {
  ar: {
    guide: "دليل القاهرة والجيزة", home: "الرئيسية", duration: "مدة الزيارة", area: "المكان",
    highlights: "أهم حاجات تشوفها", tips: "نصايح للزيارة", faq: "أسئلة شائعة", near: "أماكن قريبة تزورها معاه",
    add: "ضيف ليومي", added: "في يومي ✓", myday: "يومي", maps: "افتح في خرائط جوجل", official: "الموقع الرسمي",
    note: "مواعيد الزيارة وأسعار التذاكر بتتغير، فراجعها على الموقع الرسمي قبل ما تروح.",
    noteNoOfficial: "المواعيد ممكن تتغير في المواسم والأعياد، فاسأل السواق أو راجع خرائط جوجل قبل ما تروح.",
    ctaT: "عايز تزور {p} بسواق خاص؟", ctaP: "عربية نضيفة ومكيّفة وسواق يستناك لحد ما تخلّص، وسعر ثابت متفق عليه من الأول.", ctaB: "احجز على واتساب",
    msg: "مرحبًا {B}، عايز أحجز سواق خاص لزيارة {p}",
    titleSfx: "دليل الزيارة", descTpl: "{p} في {a}: إيه اللي تشوفه، مدة الزيارة، نصايح، وأماكن قريبة. ومعاها سواق خاص من {B}.",
    top: "أهم {n} مزار في القاهرة والجيزة", topSub: "صفحة لكل مكان: إيه اللي تشوفه، وقت الزيارة، ونصايح، وتضيفه ليومك.",
    mdTitle: "يومي في القاهرة", mdIntro: "الأماكن اللي ضفتها من الدليل. رتبها زي ما تحب وابعتها للسواق على واتساب.",
    mdEmpty: "لسه مضفتش أي مكان. افتح أي مزار من الدليل ودوس «ضيف ليومي».", mdBrowse: "تصفح الأماكن",
    mdSend: "ابعت يومي على واتساب", mdUp: "لفوق", mdDown: "لتحت", mdRemove: "شيل", mdClear: "امسح الكل",
    mdMsg: "مرحبًا {B}، دي الأماكن اللي عايز أزورها مع سواق خاص:", mdSaved: "متخزن على جهازك بس، من غير حساب.",
    install: "ثبّت الدليل على موبايلك", installHow: "من قايمة المتصفح اختار «إضافة إلى الشاشة الرئيسية».",
    mapTitle: "خريطة مزارات القاهرة والجيزة", mapIntro: "كل المزارات اللي في الدليل على خريطة واحدة. دوس على أي نقطة تشوف المكان وتفتح صفحته.", mapAll: "الكل", mapOpen: "صفحة المكان", mapLink: "شوف كل المزارات على الخريطة", mapOn: "شوفه على الخريطة", mapList: "كل الأماكن اللي على الخريطة", mapDesc: "خريطة تفاعلية لأهم {n} مزار في القاهرة والجيزة والعاصمة الإدارية، ولكل مكان صفحة فيها اللي تشوفه ونصايح الزيارة.",
    sitesH: "المزارات اللي في الشارع", sitesSub: "بالترتيب من الشمال (باب الفتوح) للجنوب (باب زويلة)", galH: "صور من المكان", vidH: "فيديو من المكان", fullPage: "صفحة المكان كاملة",
    types: { pharaonic: "آثار فرعونية", islamic: "القاهرة الإسلامية", coptic: "مصر القديمة", museum: "متحف", market: "سوق" }
  },
  en: {
    guide: "Cairo & Giza guide", home: "Home", duration: "Visit time", area: "Where",
    highlights: "What to see", tips: "Tips for your visit", faq: "Questions", near: "Nearby places to combine",
    add: "Add to my day", added: "In my day ✓", myday: "My day", maps: "Open in Google Maps", official: "Official website",
    note: "Opening times and ticket prices change, so check the official website before you go.",
    noteNoOfficial: "Times can change in seasons and holidays, so ask your driver or check Google Maps before you go.",
    ctaT: "Want to visit {p} with a private driver?", ctaP: "A clean, air-conditioned car and a driver who waits until you are done, at a fixed price agreed in advance.", ctaB: "Book on WhatsApp",
    msg: "Hello {B}, I'd like to book a private driver to visit {p}",
    titleSfx: "Visitor guide", descTpl: "{p} in {a}: what to see, how long to stay, tips and nearby places. Visit with a private driver from {B}.",
    top: "Top {n} places in Cairo & Giza", topSub: "A page for each place: what to see, how long to stay, tips, and add it to your day.",
    mdTitle: "My day in Cairo", mdIntro: "The places you added from the guide. Put them in order and send them to your driver on WhatsApp.",
    mdEmpty: "You have not added any place yet. Open any place in the guide and tap \u201cAdd to my day\u201d.", mdBrowse: "Browse the places",
    mdSend: "Send my day on WhatsApp", mdUp: "Up", mdDown: "Down", mdRemove: "Remove", mdClear: "Clear all",
    mdMsg: "Hello {B}, these are the places I'd like to visit with a private driver:", mdSaved: "Saved on your device only, no account needed.",
    install: "Install the guide on your phone", installHow: "From your browser menu choose \u201cAdd to Home screen\u201d.",
    mapTitle: "Map of Cairo & Giza sights", mapIntro: "Every place in the guide on one map. Tap any pin to see the place and open its page.", mapAll: "All", mapOpen: "Place page", mapLink: "See all places on the map", mapOn: "See it on the map", mapList: "All places on the map", mapDesc: "Interactive map of the top {n} sights in Cairo, Giza and the New Capital, each with its own page: what to see and visiting tips.",
    sitesH: "Sites along the street", sitesSub: "In order from north (Bab al-Futuh) to south (Bab Zuweila)", galH: "Photos from the visit", vidH: "Video from the visit", fullPage: "Full place page",
    types: { pharaonic: "Ancient Egypt", islamic: "Islamic Cairo", coptic: "Old Cairo", museum: "Museum", market: "Bazaar" }
  },
  fr: {
    guide: "Guide du Caire et de Gizeh", home: "Accueil", duration: "Durée de visite", area: "Où",
    highlights: "À voir", tips: "Conseils pour la visite", faq: "Questions fréquentes", near: "Lieux proches à combiner",
    add: "Ajouter à ma journée", added: "Dans ma journée ✓", myday: "Ma journée", maps: "Ouvrir dans Google Maps", official: "Site officiel",
    note: "Les horaires et les prix des billets changent : vérifiez-les sur le site officiel avant d'y aller.",
    noteNoOfficial: "Les horaires peuvent changer selon la saison et les fêtes : demandez à votre chauffeur ou vérifiez sur Google Maps avant d'y aller.",
    ctaT: "Visiter {p} avec un chauffeur privé ?", ctaP: "Une voiture propre et climatisée, un chauffeur qui vous attend jusqu'à la fin de la visite, et un prix fixe convenu à l'avance.", ctaB: "Réserver sur WhatsApp",
    msg: "Bonjour {B}, je souhaite réserver un chauffeur privé pour visiter {p}",
    titleSfx: "Guide de visite", descTpl: "{p} ({a}) : que voir, durée de visite, conseils et lieux proches. Visitez avec un chauffeur privé de {B}.",
    top: "Les {n} sites incontournables du Caire et de Gizeh", topSub: "Une page par lieu : que voir, combien de temps prévoir, conseils, et ajoutez-le à votre journée.",
    mdTitle: "Ma journée au Caire", mdIntro: "Les lieux que vous avez ajoutés depuis le guide. Mettez-les dans l'ordre et envoyez-les à votre chauffeur sur WhatsApp.",
    mdEmpty: "Vous n'avez encore ajouté aucun lieu. Ouvrez un lieu du guide et touchez « Ajouter à ma journée ».", mdBrowse: "Parcourir les lieux",
    mdSend: "Envoyer ma journée sur WhatsApp", mdUp: "Monter", mdDown: "Descendre", mdRemove: "Retirer", mdClear: "Tout effacer",
    mdMsg: "Bonjour {B}, voici les lieux que je souhaite visiter avec un chauffeur privé :", mdSaved: "Enregistré uniquement sur votre appareil, sans compte.",
    install: "Installez le guide sur votre téléphone", installHow: "Dans le menu du navigateur, choisissez « Ajouter à l'écran d'accueil ».",
    mapTitle: "Carte des sites du Caire et de Gizeh", mapIntro: "Tous les lieux du guide sur une seule carte. Touchez un repère pour voir le lieu et ouvrir sa page.", mapAll: "Tous", mapOpen: "Page du lieu", mapLink: "Voir tous les lieux sur la carte", mapOn: "Voir sur la carte", mapList: "Tous les lieux de la carte", mapDesc: "Carte interactive des {n} principaux sites du Caire, de Gizeh et de la Nouvelle Capitale, chacun avec sa page : que voir et conseils de visite.",
    sitesH: "Les monuments de la rue", sitesSub: "Du nord (Bab al-Futuh) au sud (Bab Zuweila)", galH: "Photos de la visite", vidH: "Vidéo de la visite", fullPage: "Page complète du lieu",
    types: { pharaonic: "Égypte ancienne", islamic: "Le Caire islamique", coptic: "Vieux Caire", museum: "Musée", market: "Bazar" }
  },
  de: {
    guide: "Kairo- und Gizeh-Reiseführer", home: "Startseite", duration: "Besuchsdauer", area: "Wo",
    highlights: "Sehenswert", tips: "Tipps für den Besuch", faq: "Häufige Fragen", near: "In der Nähe, gut zu kombinieren",
    add: "Zu meinem Tag", added: "In meinem Tag ✓", myday: "Mein Tag", maps: "In Google Maps öffnen", official: "Offizielle Website",
    note: "Öffnungszeiten und Eintrittspreise ändern sich. Prüfen Sie sie vor dem Besuch auf der offiziellen Website.",
    noteNoOfficial: "Die Zeiten können sich je nach Saison und an Feiertagen ändern. Fragen Sie Ihren Fahrer oder schauen Sie vorher in Google Maps nach.",
    ctaT: "{p} mit privatem Fahrer besuchen?", ctaP: "Ein sauberes, klimatisiertes Auto und ein Fahrer, der wartet, bis Sie fertig sind, zu einem vorab vereinbarten Festpreis.", ctaB: "Über WhatsApp buchen",
    msg: "Hallo {B}, ich möchte einen privaten Fahrer für einen Besuch von {p} buchen",
    titleSfx: "Besucherführer", descTpl: "{p} ({a}): Sehenswertes, Besuchsdauer, Tipps und Orte in der Nähe. Besuchen Sie es mit einem privaten Fahrer von {B}.",
    top: "Die {n} wichtigsten Sehenswürdigkeiten in Kairo und Gizeh", topSub: "Eine Seite pro Ort: was Sie sehen, wie lange Sie bleiben, Tipps, und fügen Sie ihn Ihrem Tag hinzu.",
    mdTitle: "Mein Tag in Kairo", mdIntro: "Die Orte, die Sie aus dem Reiseführer hinzugefügt haben. Bringen Sie sie in eine Reihenfolge und schicken Sie sie Ihrem Fahrer per WhatsApp.",
    mdEmpty: "Sie haben noch keinen Ort hinzugefügt. Öffnen Sie einen Ort im Reiseführer und tippen Sie auf „Zu meinem Tag“.", mdBrowse: "Orte ansehen",
    mdSend: "Meinen Tag per WhatsApp senden", mdUp: "Nach oben", mdDown: "Nach unten", mdRemove: "Entfernen", mdClear: "Alle löschen",
    mdMsg: "Hallo {B}, diese Orte möchte ich mit einem privaten Fahrer besuchen:", mdSaved: "Nur auf Ihrem Gerät gespeichert, kein Konto nötig.",
    install: "Reiseführer auf dem Handy installieren", installHow: "Wählen Sie im Browsermenü „Zum Startbildschirm hinzufügen“.",
    mapTitle: "Karte der Sehenswürdigkeiten in Kairo und Gizeh", mapIntro: "Alle Orte des Reiseführers auf einer Karte. Tippen Sie auf eine Markierung, um den Ort zu sehen und seine Seite zu öffnen.", mapAll: "Alle", mapOpen: "Zur Ortsseite", mapLink: "Alle Orte auf der Karte ansehen", mapOn: "Auf der Karte ansehen", mapList: "Alle Orte auf der Karte", mapDesc: "Interaktive Karte der {n} wichtigsten Sehenswürdigkeiten in Kairo, Gizeh und der Neuen Hauptstadt, jede mit eigener Seite: Sehenswertes und Besuchstipps.",
    sitesH: "Die Bauwerke entlang der Straße", sitesSub: "Von Norden (Bab al-Futuh) nach Süden (Bab Zuweila)", galH: "Fotos vom Besuch", vidH: "Video vom Besuch", fullPage: "Ganze Ortsseite",
    types: { pharaonic: "Altes Ägypten", islamic: "Islamisches Kairo", coptic: "Alt-Kairo", museum: "Museum", market: "Basar" }
  },
  it: {
    guide: "Guida del Cairo e di Giza", home: "Home", duration: "Durata della visita", area: "Dove",
    highlights: "Da vedere", tips: "Consigli per la visita", faq: "Domande frequenti", near: "Luoghi vicini da abbinare",
    add: "Aggiungi alla mia giornata", added: "Nella mia giornata ✓", myday: "La mia giornata", maps: "Apri in Google Maps", official: "Sito ufficiale",
    note: "Orari e prezzi dei biglietti cambiano: controllali sul sito ufficiale prima di andare.",
    noteNoOfficial: "Gli orari possono cambiare a seconda della stagione e delle feste: chiedi al tuo autista o controlla Google Maps prima di andare.",
    ctaT: "Vuoi visitare {p} con un autista privato?", ctaP: "Un'auto pulita e climatizzata e un autista che ti aspetta fino alla fine della visita, a un prezzo fisso concordato in anticipo.", ctaB: "Prenota su WhatsApp",
    msg: "Buongiorno {B}, vorrei prenotare un autista privato per visitare {p}",
    titleSfx: "Guida alla visita", descTpl: "{p} ({a}): cosa vedere, quanto tempo serve, consigli e luoghi vicini. Visitalo con un autista privato di {B}.",
    top: "I {n} luoghi da non perdere al Cairo e a Giza", topSub: "Una pagina per ogni luogo: cosa vedere, quanto tempo serve, consigli, e aggiungilo alla tua giornata.",
    mdTitle: "La mia giornata al Cairo", mdIntro: "I luoghi che hai aggiunto dalla guida. Mettili in ordine e mandali al tuo autista su WhatsApp.",
    mdEmpty: "Non hai ancora aggiunto nessun luogo. Apri un luogo della guida e tocca «Aggiungi alla mia giornata».", mdBrowse: "Sfoglia i luoghi",
    mdSend: "Invia la mia giornata su WhatsApp", mdUp: "Su", mdDown: "Giù", mdRemove: "Rimuovi", mdClear: "Cancella tutto",
    mdMsg: "Buongiorno {B}, questi sono i luoghi che vorrei visitare con un autista privato:", mdSaved: "Salvato solo sul tuo dispositivo, senza account.",
    install: "Installa la guida sul telefono", installHow: "Dal menu del browser scegli «Aggiungi a schermata Home».",
    mapTitle: "Mappa dei luoghi del Cairo e di Giza", mapIntro: "Tutti i luoghi della guida su un'unica mappa. Tocca un segnaposto per vedere il luogo e aprire la sua pagina.", mapAll: "Tutti", mapOpen: "Pagina del luogo", mapLink: "Vedi tutti i luoghi sulla mappa", mapOn: "Vedi sulla mappa", mapList: "Tutti i luoghi sulla mappa", mapDesc: "Mappa interattiva dei {n} luoghi principali del Cairo, di Giza e della Nuova Capitale, ognuno con la sua pagina: cosa vedere e consigli per la visita.",
    sitesH: "I monumenti lungo la strada", sitesSub: "Da nord (Bab al-Futuh) a sud (Bab Zuweila)", galH: "Foto della visita", vidH: "Video della visita", fullPage: "Pagina completa del luogo",
    types: { pharaonic: "Antico Egitto", islamic: "Cairo islamica", coptic: "Vecchio Cairo", museum: "Museo", market: "Bazar" }
  }
};

const ppUrl = (lang, slug) => "/" + lang + "/guide/" + slug + "/";
/* place pages exist in all five site languages, so the header language buttons keep the same page */
const otherLangs = html => html;
const mapsUrl = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q + ", Egypt");

/* small shared script: "add to my day" (localStorage), service worker registration */
const PP_SCRIPT = '<script>(function(){var K="cv-myday";function g(){try{return JSON.parse(localStorage.getItem(K)||"[]")}catch(e){return[]}}function s(a){try{localStorage.setItem(K,JSON.stringify(a))}catch(e){}}'
  + 'function paint(){var a=g();document.querySelectorAll("[data-myday]").forEach(function(b){var on=a.indexOf(b.getAttribute("data-myday"))>-1;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);var t=b.querySelector(".t");if(t)t.textContent=on?b.getAttribute("data-on"):b.getAttribute("data-off")});document.querySelectorAll("[data-myday-count]").forEach(function(c){c.textContent=a.length?"("+a.length+")":""})}'
  + 'document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-myday]");if(!b)return;var a=g(),k=b.getAttribute("data-myday"),i=a.indexOf(k);if(i>-1)a.splice(i,1);else a.push(k);s(a);paint()});paint();'
  + 'if("serviceWorker" in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})})();</script>';

function ppHead(lang, c, o) {
  const set = c.settings, ar = lang === "ar";
  const base = (set.site_url || "").replace(/\/$/, "");
  return '<!doctype html><html lang="' + lang + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(o.title) + '</title><meta name="description" content="' + esc(o.desc) + '">' + (o.noindex ? '<meta name="robots" content="noindex,follow">' : '')
    + (o.alt ? PP_LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + o.alt(k) + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + o.alt("en") + '">' : '')
    + '<link rel="canonical" href="' + base + o.path + '">'
    + '<meta property="og:title" content="' + esc(o.title) + '"><meta property="og:description" content="' + esc(o.desc) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + base + o.path + '">'
    + (o.image ? '<meta property="og:image" content="' + esc(base + o.image) + '">' : '')
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/media/pwa/apple-touch-icon.png"><meta name="theme-color" content="#103F49">'
    + '<link rel="stylesheet" href="/media/fonts/fonts.css"><link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + o.analyticsHead
    + (o.ld || []).map(x => '<script type="application/ld+json">' + JSON.stringify(x).replace(/</g, "\\u003c") + '</script>').join("") + '</head><body>';
}

function renderPlacePage(lang, c, p, h) {
  const U = PP_UI[lang], set = c.settings, ar = lang === "ar";
  const T = p[lang], brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const all = c.placePages.places, bySlug = Object.fromEntries(all.map(x => [x.slug, x]));
  const path = ppUrl(lang, p.slug);
  const title = T.name + " | " + U.titleSfx + " | " + brand;
  const desc = U.descTpl.split("{p}").join(T.name).split("{a}").join(T.area).split("{B}").join(brand);
  const wa = waLink(set.whatsapp, U.msg.split("{B}").join(brand).split("{p}").join(T.name));
  const ld = [
    { "@context": "https://schema.org", "@type": "TouristAttraction", name: T.name, alternateName: p[ar ? "en" : "ar"].name, description: T.intro[0], url: base + path, inLanguage: lang,
      address: { "@type": "PostalAddress", addressLocality: T.area, addressCountry: "EG" }, hasMap: mapsUrl(p.maps), touristType: U.types[p.type] || undefined,
      image: p.image ? base + p.image : undefined, sameAs: p.official || undefined },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: U.home, item: base + "/" + lang + "/" },
      { "@type": "ListItem", position: 2, name: U.guide, item: base + "/" + lang + "/guide/" },
      { "@type": "ListItem", position: 3, name: T.name, item: base + path }] },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: T.faq.map(q => ({ "@type": "Question", name: q[0], acceptedAnswer: { "@type": "Answer", text: q[1] } })) }
  ];
  const head = ppHead(lang, c, { title, desc, path, image: p.image, alt: k => ppUrl(k, p.slug), ld, analyticsHead: h.analytics.head });
  const nearCards = p.near.map(s => bySlug[s]).filter(Boolean).map(x => '<a class="pp-card" href="' + ppUrl(lang, x.slug) + '"><b>' + esc(x[lang].name) + '</b><small>' + esc(x[lang].area) + ' · ' + esc(x[lang].duration) + '</small></a>').join("");
  const body = '<nav class="pp-crumb wrap" aria-label="breadcrumb"><a href="/' + lang + '/">' + esc(U.home) + '</a> › <a href="/' + lang + '/guide/">' + esc(U.guide) + '</a> › <span>' + esc(T.name) + '</span></nav>'
    + '<section class="sec pp-hero"><div class="wrap pp-hero-in' + (p.image ? '' : ' no-img') + '"><div class="pp-hero-tx">'
    + '<p class="eyebrow">' + esc(U.types[p.type] || U.guide) + '</p><h1>' + esc(T.name) + '</h1>'
    + '<ul class="pp-facts"><li>' + ic("pin") + '<span><small>' + esc(U.area) + '</small>' + esc(T.area) + '</span></li><li>' + ic("clock") + '<span><small>' + esc(U.duration) + '</small>' + esc(T.duration) + '</span></li></ul>'
    + '<div class="pp-actions"><button type="button" class="pp-add" data-myday="' + esc(p.slug) + '" data-on="' + esc(U.added) + '" data-off="' + esc(U.add) + '" aria-pressed="false">' + ic("check") + '<span class="t">' + esc(U.add) + '</span></button>'
    + '<a class="pp-btn" target="_blank" rel="noopener" href="' + esc(mapsUrl(p.maps)) + '">' + ic("pin") + esc(U.maps) + '</a>'
    + (p.official ? '<a class="pp-btn" target="_blank" rel="noopener" href="' + esc(p.official) + '">' + ic("copy") + esc(U.official) + '</a>' : '')
    + '<a class="pp-btn pp-myday" href="/' + lang + '/guide/my-day/">' + esc(U.myday) + ' <span data-myday-count></span></a>' + (p.geo ? '<a class="pp-btn" href="/' + lang + '/guide/map/#' + p.slug + '">' + esc(U.mapOn) + '</a>' : '') + '</div></div>'
    + (p.image ? '<figure class="pp-pic' + (p.imageTall ? ' tall' : '') + '"><img src="' + esc(p.image) + '" alt="' + esc(T.imageAlt || T.name) + '" width="' + (p.imageTall ? 750 : 800) + '" height="' + (p.imageTall ? 1000 : 600) + '" fetchpriority="high" decoding="async">' + (T.imageAlt ? '<figcaption>' + esc(T.imageAlt) + '</figcaption>' : '') + '</figure>' : '')
    + '</div></section>'
    + '<section class="sec pp-body"><div class="wrap pp-grid"><article class="pp-main">'
    + T.intro.map(t => '<p>' + esc(t) + '</p>').join("")
    + (p.sites && p.sites.length ? '<h2>' + esc(U.sitesH + " (" + p.sites.length + ")") + '</h2><p class="pp-sites-sub">' + esc(U.sitesSub) + '</p><ol class="pp-sites">' + p.sites.map(x => '<li><b>' + esc(x[lang][0]) + '</b><span>' + esc(x[lang][1]) + '</span></li>').join("") + '</ol>' : '')
    + '<h2>' + esc(U.highlights) + '</h2><ul class="pp-list">' + T.highlights.map(t => '<li>' + esc(t) + '</li>').join("") + '</ul>'
    + (p.gallery && p.gallery.length ? '<h2>' + esc(U.galH) + '</h2><div class="pp-gal">' + p.gallery.map(g => '<a href="' + esc(g.src.replace(".webp", "-lg.webp")) + '" target="_blank" rel="noopener"><img src="' + esc(g.src) + '" alt="' + esc(g[lang]) + '" width="420" height="560" loading="lazy" decoding="async"><span>' + esc(g[lang]) + '</span></a>').join("") + '</div>' : '')
    + (p.videos && p.videos.length ? '<h2>' + esc(U.vidH) + '</h2><div class="pp-vids">' + p.videos.map(v => '<video controls playsinline muted preload="none" width="360" height="640" poster="/media/' + esc(v) + '-poster-sm.webp" src="/media/' + esc(v) + '.mp4"></video>').join("") + '</div>' : '')
    + '<h2>' + esc(U.tips) + '</h2><ul class="pp-list pp-tips">' + T.tips.map(t => '<li>' + esc(t) + '</li>').join("") + '</ul>'
    + '<p class="pp-note">' + esc(p.official ? U.note : U.noteNoOfficial) + (p.official ? ' <a target="_blank" rel="noopener" href="' + esc(p.official) + '">' + esc(U.official) + '</a>' : '') + '</p>'
    + '<h2>' + esc(U.faq) + '</h2>' + T.faq.map(q => '<details class="pp-faq"><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>').join("")
    + '</article><aside class="pp-side"><div class="pp-cta"><h2>' + esc(U.ctaT.split("{p}").join(T.name)) + '</h2><p>' + esc(U.ctaP) + '</p><a class="v2-btn gold" target="_blank" rel="noopener" href="' + esc(wa) + '">' + ic("chat") + esc(U.ctaB) + '</a></div></aside></div></section>'
    + (nearCards ? '<section class="sec pp-near"><div class="wrap"><h2>' + esc(U.near) + '</h2><div class="pp-cards">' + nearCards + '</div></div></section>' : '');
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide pp-page">' + otherLangs(h.header(path.slice(4))) + body + h.footer + h.waKit + '</div>' + h.analytics.body + PP_SCRIPT + '</body></html>';
}

function renderMyDayPage(lang, c, h) {
  const U = PP_UI[lang], set = c.settings, ar = lang === "ar", brand = ar ? set.brand_ar : set.brand_latin;
  const path = "/" + lang + "/guide/my-day/";
  const data = c.placePages.places.map(p => ({ s: p.slug, n: p[lang].name, a: p[lang].area, d: p[lang].duration, u: ppUrl(lang, p.slug) }));
  const head = ppHead(lang, c, { title: U.mdTitle + " | " + brand, desc: U.mdIntro, path, noindex: true, alt: k => "/" + k + "/guide/my-day/", analyticsHead: h.analytics.head });
  const body = '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(U.guide) + '</p><h1>' + esc(U.mdTitle) + '</h1><p class="sub">' + esc(U.mdIntro) + '</p><p class="pp-saved">' + esc(U.mdSaved) + '</p></div></section>'
    + '<section class="sec md-sec"><div class="wrap"><ol class="md-list" id="mdList"></ol><div class="md-empty" id="mdEmpty" hidden><p>' + esc(U.mdEmpty) + '</p><a class="v2-btn gold" href="/' + lang + '/guide/#top-places">' + esc(U.mdBrowse) + '</a></div>'
    + '<div class="md-actions" id="mdActions" hidden><a class="v2-btn gold" id="mdSend" target="_blank" rel="noopener" href="#">' + ic("chat") + esc(U.mdSend) + '</a><button type="button" class="pp-btn" id="mdClear">' + esc(U.mdClear) + '</button></div>'
    + '<div class="md-install"><b>' + esc(U.install) + '</b><p>' + esc(U.installHow) + '</p></div></div></section>';
  const js = '<script>(function(){var P=' + JSON.stringify(data).replace(/</g, "\\u003c") + ',K="cv-myday",W=' + JSON.stringify("https://wa.me/" + String(set.whatsapp).replace(/\D/g, "") + "?text=") + ',M=' + JSON.stringify(U.mdMsg.split("{B}").join(brand))
    + ',L=' + JSON.stringify({ up: U.mdUp, down: U.mdDown, rm: U.mdRemove }) + ';var by={};P.forEach(function(p){by[p.s]=p});'
    + 'function g(){try{return JSON.parse(localStorage.getItem(K)||"[]").filter(function(k){return by[k]})}catch(e){return[]}}function s(a){try{localStorage.setItem(K,JSON.stringify(a))}catch(e){}}'
    + 'function e(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]})}'
    + 'function draw(){var a=g(),ol=document.getElementById("mdList");ol.innerHTML=a.map(function(k,i){var p=by[k];return "<li class=\\"md-item\\"><div><a href=\\""+p.u+"\\"><b>"+e(p.n)+"</b></a><small>"+e(p.a)+" · "+e(p.d)+"</small></div><div class=\\"md-btns\\"><button type=\\"button\\" data-i=\\""+i+"\\" data-m=\\"-1\\" aria-label=\\""+L.up+"\\">↑</button><button type=\\"button\\" data-i=\\""+i+"\\" data-m=\\"1\\" aria-label=\\""+L.down+"\\">↓</button><button type=\\"button\\" data-i=\\""+i+"\\" data-m=\\"0\\" aria-label=\\""+L.rm+"\\">✕</button></div></li>"}).join("");'
    + 'document.getElementById("mdEmpty").hidden=a.length>0;document.getElementById("mdActions").hidden=a.length===0;'
    + 'document.getElementById("mdSend").href=W+encodeURIComponent(M+"\\n"+a.map(function(k,i){return (i+1)+". "+by[k].n}).join("\\n"))}'
    + 'document.addEventListener("click",function(ev){var b=ev.target.closest&&ev.target.closest("[data-m]");if(b){var a=g(),i=+b.getAttribute("data-i"),m=+b.getAttribute("data-m");if(m===0)a.splice(i,1);else{var j=i+m;if(j<0||j>=a.length)return;var t=a[i];a[i]=a[j];a[j]=t}s(a);draw();return}if(ev.target.id==="mdClear"){s([]);draw()}});draw();'
    + 'if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch(function(){})})();</script>';
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide md-page">' + otherLangs(h.header("guide/my-day/")) + body + h.footer + h.waKit + '</div>' + h.analytics.body + js + '</body></html>';
}

const TYPE_COLORS = { pharaonic: "#9A4C26", islamic: "#103F49", coptic: "#7A5C99", museum: "#42766F", market: "#C9A04A" };
function renderMapPage(lang, c, h) {
  const U = PP_UI[lang], set = c.settings, ar = lang === "ar", brand = ar ? set.brand_ar : set.brand_latin;
  const path = "/" + lang + "/guide/map/", places = c.placePages.places.filter(p => p.geo);
  const base = (set.site_url || "").replace(/\/$/, "");
  const ld = { "@context": "https://schema.org", "@type": "ItemList", name: U.mapTitle, itemListElement: places.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "TouristAttraction", name: p[lang].name, url: base + ppUrl(lang, p.slug), geo: { "@type": "GeoCoordinates", latitude: p.geo[0], longitude: p.geo[1] } } })) };
  const head = ppHead(lang, c, { title: U.mapTitle + " | " + brand, desc: U.mapDesc.replace("{n}", places.length), path, alt: k => "/" + k + "/guide/map/", ld: [ld], analyticsHead: h.analytics.head })
    .replace("</head>", '<link rel="stylesheet" href="/vendor/leaflet/leaflet.css"></head>');
  const types = Object.keys(U.types).filter(t => places.some(p => p.type === t));
  const data = places.map(p => ({ s: p.slug, t: p.type, n: p[lang].name, a: p[lang].area, d: p[lang].duration, u: ppUrl(lang, p.slug), i: p.card || "", g: p.geo }));
  const body = '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(U.guide) + '</p><h1>' + esc(U.mapTitle) + '</h1><p class="sub">' + esc(U.mapIntro) + '</p></div></section>'
    + '<section class="sec map-sec"><div class="wrap"><div class="gal-chips map-chips"><button type="button" class="on" data-t="">' + esc(U.mapAll) + ' <span>' + places.length + '</span></button>'
    + types.map(t => '<button type="button" data-t="' + t + '"><i style="background:' + TYPE_COLORS[t] + '"></i>' + esc(U.types[t]) + ' <span>' + places.filter(p => p.type === t).length + '</span></button>').join("") + '</div>'
    + '<div id="cvmap" class="cv-map" dir="ltr" role="region" aria-label="' + esc(U.mapTitle) + '"></div>'
    + '<h2 class="map-list-h">' + esc(U.mapList) + '</h2><ol class="map-list">' + places.map(p => '<li data-t="' + p.type + '"><a href="' + ppUrl(lang, p.slug) + '"><i style="background:' + TYPE_COLORS[p.type] + '"></i><b>' + esc(p[lang].name) + '</b><small>' + esc(p[lang].area) + '</small></a></li>').join("") + '</ol></div></section>';
  const js = '<script src="/vendor/leaflet/leaflet.js"></script><script>(function(){var P=' + JSON.stringify(data).replace(/</g, "\\u003c") + ',C=' + JSON.stringify(TYPE_COLORS) + ',O=' + JSON.stringify(U.mapOpen) + ',TY=' + JSON.stringify(U.types) + ';'
    + 'var map=L.map("cvmap",{scrollWheelZoom:false,tap:true});L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"&copy; <a href=\\"https://www.openstreetmap.org/copyright\\">OpenStreetMap</a>"}).addTo(map);'
    + 'function esc(x){return String(x).replace(/[&<>"]/g,function(ch){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[ch]})}'
    + 'var M={},all=[];P.forEach(function(p){var ic=L.divIcon({className:"cv-pin",html:"<span style=\\"background:"+C[p.t]+"\\"></span>",iconSize:[26,26],iconAnchor:[13,26],popupAnchor:[0,-24]});'
    + 'var m=L.marker(p.g,{icon:ic,title:p.n,alt:p.n}).bindPopup("<a class=\\"cv-pop\\" href=\\""+p.u+"\\">"+(p.i?"<img src=\\""+p.i+"\\" alt=\\"\\" width=\\"240\\" height=\\"180\\">":"")+"<small>"+esc(TY[p.t]||"")+"</small><b>"+esc(p.n)+"</b><span>"+esc(p.a)+" · "+esc(p.d)+"</span><em>"+esc(O)+"</em></a>",{maxWidth:260,minWidth:220});m.addTo(map);m._t=p.t;M[p.s]=m;all.push(m)});'
    + 'var core=all.filter(function(m){return m.getLatLng().lng<31.5});function fit(list){if(list.length)map.fitBounds(L.featureGroup(list).getBounds().pad(0.08))}fit(core);setTimeout(function(){map.invalidateSize();if(!M[decodeURIComponent(location.hash.slice(1))])fit(core)},300);'
    + 'var h=decodeURIComponent(location.hash.slice(1));if(M[h]){map.setView(M[h].getLatLng(),15);M[h].openPopup()}'
    + 'document.querySelector(".map-chips").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;[].forEach.call(this.children,function(x){x.classList.toggle("on",x===b)});var t=b.getAttribute("data-t"),vis=[];all.forEach(function(m){var on=!t||m._t===t;if(on){m.addTo(map);vis.push(m)}else map.removeLayer(m)});document.querySelectorAll(".map-list li").forEach(function(li){li.hidden=!!t&&li.getAttribute("data-t")!==t});fit(t?vis:core)});'
    + '})();</script>';
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide map-page">' + otherLangs(h.header("guide/map/")) + body + h.footer + h.waKit + '</div>' + h.analytics.body + PP_SCRIPT + js + '</body></html>';
}

/* the top-places grid shown at the top of /ar/guide/ and /en/guide/ */
function topPlacesSection(lang, c) {
  if (!PP_LANGS.includes(lang) || !c.placePages) return "";
  const U = PP_UI[lang];
  return '<section class="sec pp-top" id="top-places"><div class="wrap"><h2>' + esc(U.top.replace("{n}", c.placePages.places.length)) + '</h2><p class="sub">' + esc(U.topSub) + ' <a href="/' + lang + '/guide/my-day/">' + esc(U.myday) + ' <span data-myday-count></span></a></p><p><a class="pp-btn pp-maplink" href="/' + lang + '/guide/map/">' + esc(U.mapLink) + '</a></p><div class="pp-cards">'
    + c.placePages.places.map(p => '<a class="pp-card' + (p.card ? ' has-img' : '') + '" href="' + ppUrl(lang, p.slug) + '">' + (p.card ? '<img src="' + esc(p.card) + '" alt="" width="400" height="300" loading="lazy" decoding="async">' : '') + '<small class="pp-type">' + esc(U.types[p.type] || "") + '</small><b>' + esc(p[lang].name) + '</b><small>' + esc(p[lang].area) + ' · ' + esc(p[lang].duration) + '</small></a>').join("")
    + '</div></div></section>';
}

/* link from a place in the long guide list to its own page (matched by the English name in guide.json) */
function placePageFor(lang, c, nameEn) {
  if (!PP_LANGS.includes(lang) || !c.placePages) return null;
  const p = c.placePages.places.find(x => x.match === nameEn);
  return p ? { url: ppUrl(lang, p.slug), label: PP_UI[lang].fullPage } : null;
}

function pwaFiles(c) {
  const set = c.settings;
  const manifest = { name: set.brand_latin + " · " + set.brand_ar, short_name: set.brand_latin, description: "Cairo & Giza guide with a private driver", start_url: "/ar/guide/?source=pwa", scope: "/", display: "standalone", background_color: "#F7F5EF", theme_color: "#103F49", lang: "ar", dir: "rtl",
    icons: [{ src: "/media/pwa/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/media/pwa/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/media/pwa/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
    shortcuts: [{ name: "دليل القاهرة", url: "/ar/guide/" }, { name: "Cairo guide", url: "/en/guide/" }] };
  /* service worker: only guide pages and static assets are cached; pages are network-first so a deploy is seen at once */
  const sw = "const V='cv-guide-" + c.version + "';\n"
    + "self.addEventListener('install',e=>{self.skipWaiting()});\n"
    + "self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});\n"
    + "self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;\n"
    + " const page=r.mode==='navigate'&&/^\\/(ar|en|fr|de|it)\\/guide\\//.test(u.pathname);const asset=/^\\/(assets|media\\/fonts|media\\/pwa)\\//.test(u.pathname);\n"
    + " if(page){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r)));return}\n"
    + " if(asset){e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res})))}});\n";
  return { manifest: JSON.stringify(manifest, null, 2), sw };
}

module.exports = { PP_LANGS, renderPlacePage, renderMyDayPage, renderMapPage, topPlacesSection, placePageFor, pwaFiles, ppUrl, PP_SCRIPT };
