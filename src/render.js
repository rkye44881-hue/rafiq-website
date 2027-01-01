/* Builds the full HTML page for one language from the content files. */
"use strict";
/* headline words that rise in one after another (each word wrapped at build time, CSS does the motion) */
/* Arabic home title: the word «طريقتك» ("your way") is stretched with a kashida, the classic lengthening stroke of Arabic
   calligraphy, so the word itself draws the road; a small pin marks the end of it (styles: "road in the word" in style.css).
   The kashida letters are ordinary Arabic text, and search engines read the word the same with or without them. */
const roadWord = (html, lang) => lang !== "ar" ? html : html.replace(/<span class="kw"( style="[^"]*")>طريقتك<\/span>/, '<span class="kw rd"$1>طريقت' + "ـ".repeat(11) + 'ك<i class="rd-dot" aria-hidden="true"></i><i class="rd-pin" aria-hidden="true"></i></span>');
const kinetic = html => { let i = 0; return html.split(/(<[^>]+>)/).map(part => part.startsWith("<") ? part : part.split(/(\s+)/).map(w => w && !/^\s+$/.test(w) ? '<span class="kw" style="--i:' + (i++) + '">' + w + '</span>' : w).join("")).join(""); };
const { esc, md, arDigits, waLink, prettyPhone, ic, scene, carSvg, skyline, rMark, seal, areaIn } = require("./shared.js");
const { founderCard } = require("./founder-card.js");
const PP = require("./place-pages.js");

const LANGS = ["ar", "en", "fr", "de", "it"];
const LANG_BTN = { ar: "ع", en: "EN", fr: "FR", de: "DE", it: "IT" };
const HTML_LANG = { ar: "ar", en: "en", fr: "fr", de: "de", it: "it" };
/* hero search: the service words and day trips open guide pages too (owner 2026-12-09: every result leads into the guide, not WhatsApp) */
const heroWhereUrls = lang => [PP.ppUrl(lang, "cairo-airport"), PP.ppUrl(lang, "giza-pyramids"), "/" + lang + "/north-coast/", "/" + lang + "/guide/map/#days"];
const { fayoumMap } = require("./fayoum-map.js");
const HERO_TOUR_URL = { giza: l => PP.ppUrl(l, "giza-pyramids"), gem: l => PP.ppUrl(l, "grand-egyptian-museum"), old: l => "/" + l + "/guide/map/#day-islamic-cairo", alex: l => "/" + l + "/guide/#ch-15", sahel: l => "/" + l + "/north-coast/", fayoum: l => PP.ppUrl(l, "fayoum-wadi-el-hitan") };
const heroTourUrl = (lang, id) => (HERO_TOUR_URL[id] || (l => "/" + l + "/guide/map/#days"))(lang);
/* hero search: a place opens its own guide page when it has one, otherwise the guide searched for its name */
/* French puts a (non-breaking) space before a colon */
const CL = lang => lang === "fr" ? "\u00a0: " : ": ";
/* Arabic counted nouns: 1 → one, 2 → dual, 3–10 → plural, 11+ → singular; other languages keep the template as is */
const arCount = (n, lang, tpl, forms) => { if (lang !== "ar") return tpl; const k = n === 1 ? 0 : n === 2 ? 1 : (n % 100 >= 3 && n % 100 <= 10) ? 2 : 3; return forms[k]; };
const AR_PLACES = ["مكان واحد", "مكانين", "{n} أماكن", "{n} مكان"];
const ppSlugByName = c => { const m = {}; ((c.placePages && c.placePages.places) || []).forEach(p => { m[p.match] = p.slug; m[p.en.name] = p.slug; }); return m; };
const ppPageFor = (c, p) => { const s = ppSlugByName(c)[p.name_en]; return s ? c.placePages.places.find(x => x.slug === s) : null; };
const placeUrl = (lang, c, p) => { const s = ppSlugByName(c)[p.name_en]; return s ? PP.ppUrl(lang, s) : "/" + lang + "/guide/?q=" + encodeURIComponent(lang === "ar" ? p.name_ar : (p["name_" + lang] || p.name_en)); };
const guidePagesNotInPlaces = (lang, c) => { const m = ppSlugByName(c), used = new Set(Object.values(c.places).flat().filter(p => p.visible).map(p => m[p.name_en]).filter(Boolean));
  return ((c.placePages && c.placePages.places) || []).filter(p => !used.has(p.slug)).map(p => ({ n: p[lang].name, a: lang === "ar" ? "" : p.ar.name, area: p[lang].area, u: PP.ppUrl(lang, p.slug) })); };
const GUIDE_HERO = { ar: ["تصفّح الدليل السياحي", "خريطة المزارات"], en: ["Browse the visitor guide", "Map of the sights"], fr: ["Parcourir le guide", "Carte des sites"], de: ["Zum Reiseführer", "Karte der Sehenswürdigkeiten"], it: ["Sfoglia la guida", "Mappa dei luoghi"] };
const GUIDE_NAV = { ar: ["الدليل السياحي", "الخريطة"], en: ["Guide", "Map"], fr: ["Guide", "Carte"], de: ["Reiseführer", "Karte"], it: ["Guida", "Mappa"] };
const TRIPS_NAV = { ar: "رحلة النهارده", en: "Today's Trip", fr: "Le voyage du jour", de: "Ausflug des Tages", it: "Il viaggio di oggi" };
const BLOG_NAV = { ar: "المدونة", en: "Blog", fr: "Blog", de: "Blog", it: "Blog" };
const guideNavLinks = lang => '<a class="nav-guide" href="/' + lang + '/guide/">' + esc(GUIDE_NAV[lang][0]) + '</a>' + '<a class="nav-blog" href="/' + lang + '/blog/">' + esc(BLOG_NAV[lang]) + '</a>' + '<a class="nav-trips" href="/' + lang + '/trips/">' + esc(TRIPS_NAV[lang]) + '</a>';
const NAV_IDS = ["s-services", "s-explore", "s-cities", "s-fleet", "s-steps", "s-faq", "s-contact"];
const SVC_ICONS = { driver: "wheel", airport: "plane", yourday: "compass", tours: "pyramid", intercity: "route" };
const CAT_ICONS = { villages: "pin", hotels: "bed", restaurants: "fork", beaches: "wave", events: "music", trips: "route", museums: "museum", sites: "pyramid", mosques: "mosque", landmarks: "pin", malls: "bag", parks: "tree", markets: "lamp", tours: "compass" };
const CITY_SCENES = { cairo: "giza", alex: "alex", sahel: "sahel", egypt: "road" };
const PROM_ICONS = ["tag", "clock", "car", "shield", "swap", "pin"];
const TRUST_ICONS = ["pin", "route", "tag", "chat"];
const CALC_AND = { ar: " و", en: " ", fr: " ", de: " ", it: " " };
const CALC_MIN = { ar: "دقيقة", en: "min", fr: "min", de: "Min.", it: "min" };
const SAHEL_WA = {
  ar: { hello: "مرحبًا {B}، أريد حجز عربية بسائق في الساحل الشمالي.", calc: "مرحبًا {B}، أريد توصيلة من {from} إلى {to}. التاريخ: \nعدد الركاب: " },
  en: { hello: "Hello {B}, I'd like a car with driver on the North Coast.", calc: "Hello {B}, I'd like a transfer from {from} to {to}. Date: \nPassengers: " },
  it: { hello: "Ciao {B}, vorrei un'auto con autista sulla Costa Nord.", calc: "Ciao {B}, vorrei un transfer da {from} a {to}. Data: \nPasseggeri: " },
  fr: { hello: "Bonjour {B}, je souhaite une voiture avec chauffeur sur la Côte Nord.", calc: "Bonjour {B}, je souhaite un transfert de {from} à {to}. Date : \nPassagers : " },
  de: { hello: "Hallo {B}, ich möchte ein Auto mit Fahrer an der Nordküste.", calc: "Hallo {B}, ich möchte einen Transfer von {from} nach {to}. Datum: \nPersonen: " }
};

/* ---------- Google tag + cookie choice. Nothing is added until settings.ga_id is set.
   Consent Mode v2: Google's tag loads but stores nothing until the visitor accepts. ---------- */
const CONSENT_UI = {
  ar: { text: "بنستخدم كوكيز عشان نفهم الزيارات ونحسن الموقع.", accept: "موافق", reject: "رفض" },
  en: { text: "We use cookies to understand visits and improve the site.", accept: "Accept", reject: "Decline" },
  it: { text: "Usiamo i cookie per capire come viene usato il sito e migliorarlo.", accept: "Accetta", reject: "Rifiuta" },
  fr: { text: "Nous utilisons des cookies pour comprendre les visites et améliorer le site.", accept: "Accepter", reject: "Refuser" },
  de: { text: "Wir verwenden Cookies, um Besuche zu verstehen und die Website zu verbessern.", accept: "Akzeptieren", reject: "Ablehnen" }
};
/* speed: a 400px copy (name-sm.webp) of a home photo, if there is one, so phones download a smaller file */
const _fs = require("fs"), _path = require("path");
const smSet = src => { if (!/^\/media\/home\/[\w-]+\.webp$/.test(src)) return ""; const sm = src.replace(/\.webp$/, "-sm.webp"); if (!_fs.existsSync(_path.join(__dirname, "..", sm))) return ""; return ' srcset="' + sm + ' 400w, ' + src + ' 760w" sizes="(max-width: 640px) 50vw, 440px"'; };
/* speed: the whole stylesheet inlined in the home pages, so the first paint does not wait for another download */
let _css = null;
const inlineCss = () => { if (_css === null) _css = _fs.readFileSync(_path.join(__dirname, "style.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").replace(/\n+/g, "\n").trim() + "\n" + _fs.readFileSync(_path.join(__dirname, "..", "media/fonts/fonts.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n"); return _css; };
function analytics(lang, set) {
  const id = (set.ga_id || "").trim();
  const pixel = (set.tiktok_pixel_id || "").replace(/[^A-Za-z0-9]/g, "");
  if (!id && !pixel) return { head: "", body: "" };
  const u = CONSENT_UI[lang];
  const googleHead = !id ? "" : '<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}'
    + 'gtag("consent","default",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});'
    + 'gtag("js",new Date());gtag("config",' + JSON.stringify(id) + ');</script>'
    ;
  // The TikTok pixel script is sync so ttq exists before the banner script runs; it holds events until consent is granted.
  const tiktokHead = "";
  /* speed: Google and TikTok scripts start after the first scroll/tap, or 3.5 s after the page has loaded, so they do not slow the first view.
     gtag() and the consent default above queue everything until then, so no event is lost. */
  const later = [id ? "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id) : "", pixel ? "/tiktok-pixel.js" : ""].filter(Boolean);
  const lazyHead = '<script>(function(){var d=0,s=' + JSON.stringify(later) + ';function L(){if(d)return;d=1;s.forEach(function(u){var e=document.createElement("script");e.async=true;e.src=u;document.head.appendChild(e)})}'
    + '["scroll","pointerdown","keydown","touchstart"].forEach(function(t){addEventListener(t,L,{once:true,passive:true})});addEventListener("load",function(){setTimeout(L,3500)})})();</script>';
  // Google Ads: WhatsApp and phone taps count as conversions. Uses the same gtag and consent as Analytics.
  const adsSendTo = (set.google_ads_send_to || "").trim();
  const adsHead = !id || !adsSendTo ? "" : '<script>gtag("config",' + JSON.stringify(adsSendTo.split("/")[0]) + ');'
    + 'document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest(\'a[href*="wa.me"], a[href^="tel:"]\');'
    + 'if(a&&!(document.getElementById("wac")&&a.matches(".fab,.m-bar .m-wa")))gtag("event","conversion",{send_to:' + JSON.stringify(adsSendTo) + ',value:1.0,currency:"EGP"})},true);'
    + 'document.addEventListener("wac-send",function(){gtag("event","conversion",{send_to:' + JSON.stringify(adsSendTo) + ',value:1.0,currency:"EGP"})});</script>';
  const head = googleHead + adsHead + tiktokHead + lazyHead;
  const body = '<div class="cookie" id="cookie" hidden><p>' + esc(u.text) + '</p><div class="cookie-b">'
    + '<button type="button" data-consent="denied">' + esc(u.reject) + '</button><button type="button" data-consent="granted">' + esc(u.accept) + '</button></div></div>'
    + '<script>(function(){var k="cv-consent",b=document.getElementById("cookie"),c=null;try{c=localStorage.getItem(k)}catch(e){}'
    + 'function update(v){if(window.gtag)gtag("consent","update",{analytics_storage:v,ad_storage:v,ad_user_data:v,ad_personalization:v});'
    + 'if(window.ttq)ttq[v==="granted"?"grantConsent":"revokeConsent"]()}'
    + 'if(c==="granted"||c==="denied")update(c);else b.hidden=false;'
    + 'b.addEventListener("click",function(e){var v=e.target.getAttribute("data-consent");if(!v)return;try{localStorage.setItem(k,v)}catch(err){}update(v);b.hidden=true})})();</script>';
  return { head, body };
}

/* Call numbers in the footer: each one is a tap-to-call link. WhatsApp stays on set.whatsapp. */
const phoneLinks = set => '<bdi dir="ltr">' + (set.phones || []).map(n => '<a href="tel:+' + esc(n) + '">+' + esc(n) + '</a>').join(" · ") + '</bdi>';

/* small footer link to the client reviews page (the page itself is not on the home page) */
const REV_LINK = { ar: "آراء العملاء", en: "Client reviews", fr: "Avis clients", de: "Kundenbewertungen", it: "Recensioni" };
const ABOUT_LINK = { ar: "عنّا", en: "About", fr: "À propos", de: "Über uns", it: "Chi siamo" };
const BLOG_LINK = { ar: "المدونة", en: "Blog", fr: "Blog", de: "Blog", it: "Blog" };
const TERMS_LINK = { ar: "شروط الحجز والإلغاء", en: "Booking & cancellation", fr: "Réservation et annulation", de: "Buchung & Stornierung", it: "Prenotazione e cancellazione" };
const revLink = lang => '<a class="rev-link" href="/' + lang + '/prices/">' + PRICE_LINK[lang] + '</a><a class="rev-link" href="/' + lang + '/reviews/">' + REV_LINK[lang] + '</a><a class="rev-link" href="/' + lang + '/about/">' + ABOUT_LINK[lang] + '</a><a class="rev-link" href="/' + lang + '/blog/">' + BLOG_LINK[lang] + '</a><a class="rev-link" href="/' + lang + '/trips/">' + esc(TRIPS_NAV[lang]) + '</a><a class="rev-link" href="/' + lang + '/terms/">' + TERMS_LINK[lang] + '</a>';
/* the founder line shown in every footer */
const FOUNDER_LABEL = { ar: "المؤسس", en: "Founder", fr: "Fondateur", de: "Gründer", it: "Fondatore" };
const founderLine = (set, lang) => '<span>' + esc(FOUNDER_LABEL[lang]) + CL(lang) + esc(lang === "ar" ? set.founder_ar : set.founder_en) + '</span>';
/* the contact email as a tap-to-write link */
const emailLink = set => '<a href="mailto:' + esc(set.email) + '">' + esc(set.email) + '</a>';
/* small WhatsApp chat box: opens from the WhatsApp buttons, writes the message, sends on WhatsApp (no outside script) */
const WAC = {
  ar: { t: "تواصل معانا", s: "الرد على واتساب", hi: "أهلًا بيك 👋 عاوز تحجز إيه؟ اختار أو اكتب رسالتك.", q: ["توصيل من/إلى مطار القاهرة", "يوم في الأهرامات والمتحف الكبير", "عربية بسواق يوم كامل", "رحلة إسكندرية أو الساحل"], ph: "اكتب رسالتك...", send: "ابعت على واتساب", close: "إغلاق",
    ai: { ask: "اسأل عمر · مساعدنا الذكي", back: "رجوع للموقع", t: "عمر · مساعد رحلة القاهرة", s: "مساعد ذكي · يرد فورًا", hi: "أهلًا وسهلًا 👋 أنا عمر، المساعد الذكي لرحلة القاهرة. اسألني عن الأسعار والسيارات والمطار والرحلات، وأجهّز لك طلب الحجز على واتساب.", q: ["كم سعر توصيل المطار؟", "ماذا يشمل اليوم الكامل؟", "أريد سيارة لـ 7 ركاب", "كيف أحجز وأدفع؟"], ph: "اكتب سؤالك...", go: "إرسال", book: "أرسل طلب الحجز على واتساب", human: "تحدّث مع شخص على واتساب", wait: "يكتب...", err: "حدثت مشكلة. حاول مرة أخرى أو راسلنا على واتساب.", busy: "رسائل كثيرة في وقت قصير. انتظر دقيقة أو راسلنا على واتساب.", note: "مساعد ذكي وقد يخطئ. الحجز يتأكد على واتساب." } },
  en: { t: "Chat with us", s: "We reply on WhatsApp", hi: "Hello 👋 What would you like to book? Pick one or type your message.", q: ["Cairo airport transfer", "Pyramids & Grand Egyptian Museum day", "Car with driver, full day", "Alexandria or North Coast trip"], ph: "Type your message...", send: "Send on WhatsApp", close: "Close",
    ai: { ask: "Ask Omar, our assistant", back: "Back to site", t: "Omar · Cairo Voyage assistant", s: "AI assistant · instant replies", hi: "Hello 👋 I'm Omar, the Cairo Voyage AI assistant. Ask me about prices, cars, airport pickups and day trips, and I'll prepare your booking request for WhatsApp.", q: ["How much is an airport transfer?", "What's included in a full day?", "I need a car for 7 people", "How do I book and pay?"], ph: "Ask a question...", go: "Send", book: "Send booking request on WhatsApp", human: "Talk to a person on WhatsApp", wait: "Typing...", err: "Something went wrong. Please try again or message us on WhatsApp.", busy: "Too many messages in a short time. Please wait a minute or message us on WhatsApp.", note: "AI assistant, it can make mistakes. Bookings are confirmed on WhatsApp." } },
  fr: { t: "Écrivez-nous", s: "Réponse sur WhatsApp", hi: "Bonjour 👋 Que souhaitez-vous réserver ? Choisissez ou écrivez votre message.", q: ["Transfert aéroport du Caire", "Journée Pyramides & Grand Musée", "Voiture avec chauffeur, journée", "Alexandrie ou Côte Nord"], ph: "Votre message...", send: "Envoyer sur WhatsApp", close: "Fermer",
    ai: { ask: "Demandez à Omar", back: "Retour au site", t: "Omar · Assistant Cairo Voyage", s: "Assistant IA · réponse immédiate", hi: "Bonjour 👋 Je suis Omar, l'assistant IA de Cairo Voyage. Posez-moi vos questions sur les prix, les voitures, l'aéroport et les excursions, et je prépare votre demande de réservation pour WhatsApp.", q: ["Combien coûte un transfert aéroport ?", "Que comprend une journée complète ?", "Il me faut une voiture pour 7 personnes", "Comment réserver et payer ?"], ph: "Votre question...", go: "Envoyer", book: "Envoyer la demande sur WhatsApp", human: "Parler à une personne sur WhatsApp", wait: "En train d'écrire...", err: "Un problème est survenu. Réessayez ou écrivez-nous sur WhatsApp.", busy: "Trop de messages en peu de temps. Patientez une minute ou écrivez-nous sur WhatsApp.", note: "Assistant IA, il peut se tromper. La réservation est confirmée sur WhatsApp." } },
  de: { t: "Schreiben Sie uns", s: "Antwort per WhatsApp", hi: "Hallo 👋 Was möchten Sie buchen? Wählen Sie oder schreiben Sie uns.", q: ["Flughafentransfer Kairo", "Tag: Pyramiden & Großes Museum", "Auto mit Fahrer, ganzer Tag", "Alexandria oder Nordküste"], ph: "Ihre Nachricht...", send: "Per WhatsApp senden", close: "Schließen",
    ai: { ask: "Fragen Sie Omar", back: "Zurück zur Seite", t: "Omar · Cairo Voyage Assistent", s: "KI-Assistent · antwortet sofort", hi: "Hallo 👋 Ich bin Omar, der KI-Assistent von Cairo Voyage. Fragen Sie mich nach Preisen, Autos, Flughafenabholung und Tagesausflügen, und ich bereite Ihre Buchungsanfrage für WhatsApp vor.", q: ["Was kostet ein Flughafentransfer?", "Was ist im ganzen Tag enthalten?", "Ich brauche ein Auto für 7 Personen", "Wie buche und bezahle ich?"], ph: "Ihre Frage...", go: "Senden", book: "Buchungsanfrage per WhatsApp senden", human: "Mit einem Menschen auf WhatsApp sprechen", wait: "Schreibt...", err: "Etwas ist schiefgelaufen. Bitte erneut versuchen oder uns auf WhatsApp schreiben.", busy: "Zu viele Nachrichten in kurzer Zeit. Bitte eine Minute warten oder uns auf WhatsApp schreiben.", note: "KI-Assistent, er kann sich irren. Buchungen werden auf WhatsApp bestätigt." } },
  it: { t: "Scrivici", s: "Rispondiamo su WhatsApp", hi: "Ciao 👋 Cosa vuoi prenotare? Scegli o scrivi il tuo messaggio.", q: ["Transfer aeroporto del Cairo", "Giornata Piramidi e Grande Museo", "Auto con autista, giornata intera", "Alessandria o Costa Nord"], ph: "Scrivi il messaggio...", send: "Invia su WhatsApp", close: "Chiudi",
    ai: { ask: "Chiedi a Omar", back: "Torna al sito", t: "Omar · Assistente Cairo Voyage", s: "Assistente IA · risposta immediata", hi: "Ciao 👋 Sono Omar, l'assistente IA di Cairo Voyage. Chiedimi prezzi, auto, transfer aeroportuali e gite, e preparo la tua richiesta di prenotazione per WhatsApp.", q: ["Quanto costa un transfer aeroportuale?", "Cosa include una giornata intera?", "Mi serve un'auto per 7 persone", "Come prenoto e pago?"], ph: "La tua domanda...", go: "Invia", book: "Invia la richiesta su WhatsApp", human: "Parla con una persona su WhatsApp", wait: "Sta scrivendo...", err: "Qualcosa è andato storto. Riprova o scrivici su WhatsApp.", busy: "Troppi messaggi in poco tempo. Attendi un minuto o scrivici su WhatsApp.", note: "Assistente IA, può sbagliare. La prenotazione si conferma su WhatsApp." } }
};
const waChat = (lang, set) => { const W = WAC[lang] || WAC.en; return '<div class="wac" id="wac" hidden data-n="' + esc(set.whatsapp) + '" data-lang="' + esc(lang) + '" data-ai="' + esc(JSON.stringify(W.ai)) + '" role="dialog" aria-label="' + esc(W.t) + '"><div class="wac-h"><span class="wac-av" aria-hidden="true"><svg viewBox="0 0 100 100"><path d="M76 24 A36 36 0 1 0 76 76" fill="none" stroke="#F7F5EF" stroke-width="12" stroke-linecap="round"/><path d="M38 80 H62 L52 34 H48z" fill="#C9A04A"/></svg></span><span><b>' + esc(W.t) + '</b><small>' + esc(W.s) + '</small></span><button type="button" class="wac-x" aria-label="' + esc(W.close) + '">×</button></div><div class="wac-b"><p class="wac-msg">' + esc(W.hi) + '</p><div class="wac-q">' + W.q.map(q => '<button type="button">' + esc(q) + '</button>').join("") + '</div></div><form class="wac-f"><textarea rows="2" aria-label="' + esc(W.ph) + '" placeholder="' + esc(W.ph) + '"></textarea><button type="submit">' + esc(W.send) + '</button></form></div>'; };
/* mobile bottom bar: book, WhatsApp and call (replaces the floating WhatsApp button under 900px) */
const MBAR = { ar: { book: "احجز", wa: "واتساب" }, en: { book: "Book", wa: "WhatsApp" }, fr: { book: "Réserver", wa: "WhatsApp" }, de: { book: "Buchen", wa: "WhatsApp" }, it: { book: "Prenota", wa: "WhatsApp" } };
const mobileBar = (lang, set, bookHref) => { const M = MBAR[lang]; return '<nav class="m-bar" aria-label="' + esc(M.book) + '"><a class="m-book" href="' + (bookHref || "#s-book") + '">' + esc(M.book) + '</a><a class="m-wa" target="_blank" rel="noopener" href="' + waLink(set.whatsapp, "Hello " + (lang === "ar" ? set.brand_ar : set.brand_latin)) + '">' + esc(M.wa) + '</a></nav>'; };
/* WhatsApp button + mobile book/WhatsApp bar for inner pages (prices, service, blog, guide...); "Book" goes to the home booking card */
const waKit = (lang, c) => { const set = c.settings, L = c.labels[lang], brand = lang === "ar" ? set.brand_ar : set.brand_latin; return '<a class="fab" target="_blank" rel="noopener" href="' + waLink(set.whatsapp, String(L.wa.hello).split("{B}").join(brand)) + '" aria-label="WhatsApp">' + ic("chat") + '<span>' + esc(L.whatsapp) + '</span></a>' + mobileBar(lang, set, "/" + lang + "/#s-book") + '<div class="m-bar-sp" aria-hidden="true"></div>'; };
/* how to book in 3 steps + booking terms + TripAdvisor rating: shown on the prices and private-driver pages */
const TRUST_UI = {
  ar: { h: "إزاي تحجز في 3 خطوات", steps: ["ابعتلنا على واتساب: التاريخ والمكان وعدد الأفراد", "نأكدلك العربية والسعر الثابت قبل الرحلة", "السواق يستناك في الميعاد، وتدفع آخر اليوم"], ta: "تقييمنا على TripAdvisor" },
  en: { h: "How to book in 3 steps", steps: ["Message us on WhatsApp: date, place and number of people", "We confirm the car and a fixed price before the trip", "Your driver meets you on time, and you pay at the end of the day"], ta: "Our rating on TripAdvisor" },
  fr: { h: "Réserver en 3 étapes", steps: ["Écrivez-nous sur WhatsApp : date, lieu et nombre de personnes", "Nous confirmons la voiture et un prix fixe avant le trajet", "Votre chauffeur vous attend à l'heure, et vous payez en fin de journée"], ta: "Notre note sur TripAdvisor" },
  de: { h: "In 3 Schritten buchen", steps: ["Schreiben Sie uns auf WhatsApp: Datum, Ort und Personenzahl", "Wir bestätigen das Auto und einen Festpreis vor der Fahrt", "Ihr Fahrer wartet pünktlich, und Sie zahlen am Ende des Tages"], ta: "Unsere Bewertung auf TripAdvisor" },
  it: { h: "Prenota in 3 passi", steps: ["Scrivici su WhatsApp: data, luogo e numero di persone", "Confermiamo l'auto e un prezzo fisso prima del viaggio", "L'autista ti aspetta puntuale e paghi a fine giornata"], ta: "La nostra valutazione su TripAdvisor" }
};
const trustBox = (lang, c) => { const T = TRUST_UI[lang], set = c.settings, terms = (V2_UI[lang] || V2_UI.en).terms; return '<div class="trust-box"><h2 class="svc-h">' + esc(T.h) + '</h2><ol class="trust-steps">' + T.steps.map(t => '<li>' + esc(t) + '</li>').join("") + '</ol><ul class="trust-terms">' + terms.map(t => '<li>' + ic("check") + esc(t) + '</li>').join("") + '</ul>' + (set.tripadvisor_rating && set.tripadvisor_url ? '<p class="trust-ta"><a target="_blank" rel="noopener" href="' + esc(set.tripadvisor_url) + '">★ ' + esc(T.ta) + CL(lang) + '<b>' + arDigits(set.tripadvisor_rating, lang) + ' / ' + arDigits(5, lang) + '</b> (' + arDigits(set.tripadvisor_count, lang) + ')</a></p>' : '') + '</div>'; };
/* Footer links for the social accounts that have a URL in settings (empty ones are skipped) */
/* Photos and short clips of our Jetour T2, shown on every page just above the footer */
const MEDIA_UI = {
  ar: { title: "شوف العربية", alt: "جيتور T2 مع سائق خاص" },
  en: { title: "See the car", alt: "Jetour T2 with a private driver" },
  fr: { title: "Voir la voiture", alt: "Jetour T2 avec chauffeur privé" },
  de: { title: "Das Auto ansehen", alt: "Jetour T2 mit Privatfahrer" },
  it: { title: "Guarda l'auto", alt: "Jetour T2 con autista privato" }
};
/* Photo library: an endless strip of library photos (duplicated once so the loop has no jump) */
const GALLERY_UI = {
  ar: { carsTitle: "عربياتنا", title: "مكتبة الصور", intro: "صور حقيقية من القاهرة والجيزة والإسكندرية والساحل الشمالي، وعربيات جيتور T2 مع سائق.", more: "كل صورة هنا من رحلاتنا الفعلية. تقدر تشوف العربية، والأماكن اللي بنوصلها، وتحجز سواق خاص لنفس الوجهة من واتساب.", link: "المكتبة كاملة", seoTitle: "مكتبة الصور | رحلة القاهرة", seoDesc: "صور حقيقية من القاهرة والجيزة والإسكندرية والساحل الشمالي، وعربيات جيتور T2 بسائق خاص.", locale: "ar_EG" },
  en: { carsTitle: "Our cars", title: "Photo library", intro: "Real photos from Cairo, Giza, Alexandria and the North Coast, and our Jetour T2 cars with drivers.", more: "Every photo here is from our real trips. See the car, the places we drive to, and book a private driver for the same route on WhatsApp.", link: "See the full library", seoTitle: "Photo library | Cairo Voyage", seoDesc: "Real photos of Cairo, Giza, Alexandria and the North Coast, and our Jetour T2 cars with private drivers.", locale: "en_US" },
  fr: { carsTitle: "Nos voitures", title: "Photothèque", intro: "De vraies photos du Caire, de Gizeh, d'Alexandrie et de la Côte Nord, et nos Jetour T2 avec chauffeur.", more: "Chaque photo vient de nos trajets réels. Découvrez la voiture et les lieux où nous conduisons, et réservez un chauffeur pour le même trajet sur WhatsApp.", link: "Voir toute la photothèque", seoTitle: "Photothèque | Cairo Voyage", seoDesc: "Vraies photos du Caire, de Gizeh, d'Alexandrie et de la Côte Nord, et nos Jetour T2 avec chauffeur privé.", locale: "fr_FR" },
  de: { carsTitle: "Unsere Autos", title: "Fotogalerie", intro: "Echte Fotos aus Kairo, Gizeh, Alexandria und der Nordküste sowie unsere Jetour T2 mit Fahrer.", more: "Jedes Foto hier stammt von unseren echten Fahrten. Sehen Sie das Auto und die Orte, zu denen wir fahren, und buchen Sie einen Fahrer für dieselbe Strecke per WhatsApp.", link: "Ganze Galerie ansehen", seoTitle: "Fotogalerie | Cairo Voyage", seoDesc: "Echte Fotos von Kairo, Gizeh, Alexandria und der Nordküste und unsere Jetour T2 mit Privatfahrer.", locale: "de_DE" },
  it: { carsTitle: "Le nostre auto", title: "Galleria fotografica", intro: "Foto reali del Cairo, di Giza, Alessandria e della Costa Nord, e le nostre Jetour T2 con autista.", more: "Ogni foto qui viene dai nostri viaggi reali. Guardate l'auto e i luoghi dove guidiamo, e prenotate un autista per lo stesso percorso su WhatsApp.", link: "Guarda tutta la galleria", seoTitle: "Galleria foto | Cairo Voyage", seoDesc: "Foto reali del Cairo, Giza, Alessandria e della Costa Nord, e le nostre Jetour T2 con autista privato.", locale: "it_IT" }
};
const photoCaption = (p, lang) => (p.caption && (p.caption[lang] || p.caption.en)) || "";
function libraryStrip(lang, c) {
  const u = MEDIA_UI[lang], G = GALLERY_UI[lang];
  // a video shows its poster in the strip (no video loads there); the gallery page plays it
  const tile = (p, hidden) => '<img src="' + (p.type === "video" ? "/media/" + p.slug + "-poster-sm.webp" : p.src || "/media/library/" + p.slug + "-sm.webp") + '" alt="' + (hidden ? "" : esc(photoCaption(p, lang))) + '" loading="lazy"' + (hidden ? ' aria-hidden="true"' : '') + '>';
  const eager = (t, i) => t;
  /* owner 2026-12-10: the moving strip shows our cars only, simple; every other photo lives on the gallery page */
  const pics = c.library.filter(p => p.type !== "video" && p.strip !== false && p.category === "cars");
  const once = pics.map((p, i) => eager(tile(p, false), i)).join(""), twice = pics.map((p, i) => eager(tile(p, true), i)).join("");
  return '<section class="sec media-strip" aria-label="' + esc(G.carsTitle) + '"><div class="wrap ms-head"><h2 class="ms-title">' + esc(G.carsTitle) + '</h2><a class="ms-link" href="/' + lang + '/gallery/">' + esc(G.link) + '</a></div>'
    + '<div class="ms-marquee"><div class="ms-track" style="--n:' + pics.length + '">' + once + twice + '</div></div></section>';
}

const MAP_LINK = { ar: "موقعنا على الخريطة", en: "Find us on the map", fr: "Nous trouver sur la carte", de: "Auf der Karte finden", it: "Trovaci sulla mappa" };
const mapLink = (set, lang, cls) => set.maps_url ? '<a class="' + (cls || "map-link") + '" target="_blank" rel="noopener" href="' + esc(set.maps_url) + '"><svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>' + MAP_LINK[lang] + '</a>' : "";
const FOLLOW = { ar: "تابعنا", en: "Follow us", fr: "Suivez-nous", de: "Folgen Sie uns", it: "Seguici" };
function socials(set, lang) {
  const links = [["instagram_url", "Instagram"], ["tiktok_url", "TikTok"], ["facebook_url", "Facebook"], ["x_url", "X"]]
    .filter(([k]) => set[k])
    .map(([k, label]) => '<a href="' + esc(set[k]) + '" target="_blank" rel="noopener">' + label + '</a>').join("");
  return (links ? '<div class="soc"><span>' + FOLLOW[lang] + '</span>' + links + '</div>' : "") + touristBadge(lang);
}
/* Tourist.com "Tourist Friendly" award badge (owner's listing 114820); image served by badge.tourist.com (allowed in _headers img-src) */
const TB_ALT = { ar: "Tourist Friendly – خصم حتى 10% مع Tourist Card", en: "Tourist Friendly – up to 10% off with Tourist Card", fr: "Tourist Friendly – jusqu'à 10 % de réduction avec la Tourist Card", de: "Tourist Friendly – bis zu 10 % Rabatt mit der Tourist Card", it: "Tourist Friendly – fino al 10% di sconto con la Tourist Card" };
const touristBadge = (lang) => '<a class="tb-badge" href="https://tourist.com/p/114820?s=website" target="_blank" rel="noopener"><img src="https://badge.tourist.com/badge/114820.svg?variant=award&amp;theme=dark&amp;msg=discount&amp;lang=en&amp;v=2" width="132" height="156" alt="' + esc(TB_ALT[lang] || TB_ALT.en) + '" loading="lazy" decoding="async"></a>';

/* ---------- monthly offers page: interface words per language ---------- */
const OFFERS_UI = {
  ar: { nav: "العروض", title: "عروض رحلة القاهرة", intro: "عروض لفترة محدودة على سيارة بسائق خاص. احجز قبل ما العرض يخلص.", past: "عروض سابقة", ended: "منتهي", gone: "العرض منتهي، والسعر ده مبقاش متاح.", ends: "ينتهي {d}", endedOn: "انتهى {d}", left: "باقي {n} يوم", last: "آخر يوم في العرض!", book: "احجز العرض على واتساب", msg: "مرحبًا {B}، أريد حجز العرض: {t}", emptyT: "عروض جديدة قريبًا ✨", emptyP: "اسألنا على واتساب عن أفضل سعر لرحلتك.", emptyBtn: "اسألنا على واتساب", strip: "✦ {t} بـ {p}", off: "خصم", seoTitle: "عروض رحلة القاهرة | خصومات سائق خاص في القاهرة", seoDesc: "عروض شهرية على سيارة بسائق خاص في القاهرة: خصومات لفترة محدودة، سعر ثابت شامل الضريبة والخدمة، والحجز على واتساب.", locale: "ar-EG" },
  en: { nav: "Offers", title: "Cairo Voyage offers", intro: "Limited-time deals on a private car with driver. Book before the offer ends.", past: "Past offers", ended: "Ended", gone: "This offer has ended and its price is no longer available.", ends: "Ends {d}", endedOn: "Ended {d}", left: "{n} days left", last: "Last day of the offer!", book: "Book this offer on WhatsApp", msg: "Hello {B}, I'd like to book the offer: {t}", emptyT: "New offers coming soon ✨", emptyP: "Ask us on WhatsApp for the best price for your trip.", emptyBtn: "Ask on WhatsApp", strip: "✦ {t} for {p}", off: "off", seoTitle: "Offers | Private driver deals in Cairo | Cairo Voyage", seoDesc: "Monthly deals on a private car with driver in Cairo: limited-time discounts, fixed price with taxes and service included, book on WhatsApp.", locale: "en-GB" },
  it: { nav: "Offerte", title: "Offerte Cairo Voyage", intro: "Offerte a tempo limitato su un'auto privata con autista. Prenota prima che l'offerta finisca.", past: "Offerte passate", ended: "Terminata", gone: "L'offerta è terminata e questo prezzo non è più disponibile.", ends: "Termina il {d}", endedOn: "Terminata il {d}", left: "Mancano {n} giorni", last: "Ultimo giorno dell'offerta!", book: "Prenota questa offerta su WhatsApp", msg: "Ciao {B}, vorrei prenotare l'offerta: {t}", emptyT: "Nuove offerte in arrivo ✨", emptyP: "Chiedici su WhatsApp il prezzo migliore per il tuo viaggio.", emptyBtn: "Chiedi su WhatsApp", strip: "✦ {t} a {p}", off: "di sconto", seoTitle: "Offerte | Autista privato al Cairo | Cairo Voyage", seoDesc: "Offerte mensili su un'auto privata con autista al Cairo: sconti a tempo limitato, prezzo fisso con tasse e servizio inclusi, prenota su WhatsApp.", locale: "it-IT" },
  fr: { nav: "Offres", title: "Offres Cairo Voyage", intro: "Offres à durée limitée sur une voiture privée avec chauffeur. Réservez avant la fin de l'offre.", past: "Offres passées", ended: "Terminée", gone: "L'offre est terminée et ce prix n'est plus disponible.", ends: "Se termine le {d}", endedOn: "Terminée le {d}", left: "Plus que {n} jours", last: "Dernier jour de l'offre !", book: "Réserver cette offre sur WhatsApp", msg: "Bonjour {B}, je souhaite réserver l'offre : {t}", emptyT: "Nouvelles offres bientôt ✨", emptyP: "Demandez-nous sur WhatsApp le meilleur prix pour votre voyage.", emptyBtn: "Demander sur WhatsApp", strip: "✦ {t} à {p}", off: "de remise", seoTitle: "Offres | Chauffeur privé au Caire | Cairo Voyage", seoDesc: "Offres mensuelles sur une voiture privée avec chauffeur au Caire : remises à durée limitée, prix fixe taxes et service compris, réservation sur WhatsApp.", locale: "fr-FR" },
  de: { nav: "Angebote", title: "Cairo Voyage Angebote", intro: "Zeitlich begrenzte Angebote für ein Privatauto mit Fahrer. Buchen Sie, bevor das Angebot endet.", past: "Frühere Angebote", ended: "Beendet", gone: "Das Angebot ist beendet, dieser Preis gilt nicht mehr.", ends: "Endet am {d}", endedOn: "Beendet am {d}", left: "Noch {n} Tage", last: "Letzter Tag des Angebots!", book: "Dieses Angebot auf WhatsApp buchen", msg: "Hallo {B}, ich möchte das Angebot buchen: {t}", emptyT: "Neue Angebote in Kürze ✨", emptyP: "Fragen Sie uns auf WhatsApp nach dem besten Preis für Ihre Reise.", emptyBtn: "Auf WhatsApp fragen", strip: "✦ {t} für {p}", off: "Rabatt", seoTitle: "Angebote | Privatfahrer in Kairo günstiger | Cairo Voyage", seoDesc: "Monatliche Angebote für ein Privatauto mit Fahrer in Kairo: zeitlich begrenzte Rabatte, Festpreis inkl. Steuern und Service, Buchung per WhatsApp.", locale: "de-DE" }
};
/* today's date in Cairo as YYYY-MM-DD (offers switch on Cairo time) */
const cairoToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());

/* new home page (v2): the few words it adds, per language */
/* strings for the flight field, price hint, hero rating, reviews block and Cairo clock */
const V5 = {"ar": {"flight": "رقم الرحلة", "flightPh": "مثال: MS 986", "from": "يبدأ من", "air": "توصيل المطار", "day": "يوم كامل", "fin": "يُؤكَّد السعر النهائي على واتساب حسب السيارة والمشوار.", "ta": "على تريب أدفايزر", "cairo": "القاهرة", "vids": "شاهد آراء العملاء بالفيديو", "revT": "آراء عملائنا"}, "en": {"flight": "Flight number", "flightPh": "e.g. MS 986", "from": "From", "air": "Airport transfer", "day": "Full day", "fin": "Final price confirmed on WhatsApp, based on the car and the trip.", "ta": "on TripAdvisor", "cairo": "Cairo", "vids": "Watch our clients on video", "revT": "What our clients say"}, "fr": {"flight": "Numéro de vol", "flightPh": "ex. MS 986", "from": "À partir de", "air": "Transfert aéroport", "day": "Journée", "fin": "Prix final confirmé sur WhatsApp selon la voiture et le trajet.", "ta": "sur TripAdvisor", "cairo": "Le Caire", "vids": "Nos clients en vidéo", "revT": "L'avis de nos clients"}, "de": {"flight": "Flugnummer", "flightPh": "z. B. MS 986", "from": "Ab", "air": "Flughafentransfer", "day": "Ganzer Tag", "fin": "Endpreis per WhatsApp bestätigt, je nach Auto und Strecke.", "ta": "auf TripAdvisor", "cairo": "Kairo", "vids": "Unsere Kunden im Video", "revT": "Das sagen unsere Kunden"}, "it": {"flight": "Numero del volo", "flightPh": "es. MS 986", "from": "Da", "air": "Transfer aeroporto", "day": "Giornata intera", "fin": "Prezzo finale confermato su WhatsApp in base all'auto e al viaggio.", "ta": "su TripAdvisor", "cairo": "Il Cairo", "vids": "I nostri clienti in video", "revT": "Cosa dicono i clienti"}};
const V2_UI = {
  ar: { terms: ["إلغاء مجاني حتى ٢٤ ساعة قبل الرحلة", "بدون أي مقدم للحجز", "ادفع آخر اليوم أو في آخر الرحلة"], searchPh: "ابحث عن مكان: المتحف، الأهرامات، المطار…", searchWa: "لم تجد المكان؟ راسلنا على واتساب ←", stops: ["المطار", "المتحف الكبير", "الأهرامات", "خان الخليلي"], gem: "المتحف المصري الكبير", air: { title: "توصيل المطار *براحة وفخامة*", sub: "استقبال من مطار القاهرة أو توصيل إليه بسيارة نظيفة وسائق يتابع موعد رحلتك. السعر ثابت قبل أن تتحرك." }, ret: "رحلة عودة", retMsg: "مع رحلة عودة", book: "احجز", map: "من المطار لأي مكان في مصر", pyr: "الأهرامات", clients: "عميل سعيد", years: "سنة على الطريق", tourism: "سنة في السياحة", send: "احجز على واتساب", words: ["استكشف", "عيش التجربة", "استمتع", "مصر", "القاهرة", "الأهرامات", "الإسكندرية", "الساحل"], revTitle: "آراء عملائنا بالفيديو", revText: "عملاء حقيقيون يحكون عن رحلاتهم معنا، بصوتهم.", revAll: "شاهد كل الآراء" },
  en: { terms: ["Free cancellation up to 24 hours before", "No deposit to book", "Pay at the end of the day or the trip"], searchPh: "Search a place: museum, pyramids, airport…", searchWa: "Not listed? Message us on WhatsApp →", stops: ["Airport", "Grand Museum", "Pyramids", "Khan el-Khalili"], gem: "the Grand Egyptian Museum", air: { title: "Airport transfers, *in comfort and style*", sub: "Pick-up from or drop-off at Cairo Airport in a clean car, with a driver who follows your flight time. A fixed price before you ride." }, ret: "Return trip", retMsg: "With a return trip", book: "Book", map: "From the airport to anywhere in Egypt", pyr: "The Pyramids", clients: "happy clients", years: "years on the road", tourism: "years in tourism", send: "Book on WhatsApp", words: ["Explore", "Experience", "Enjoy", "Egypt", "Cairo", "Pyramids", "Alexandria", "North Coast"], revTitle: "Our clients, on video", revText: "Real clients talking about their trips with us, in their own words.", revAll: "Watch all reviews" },
  fr: { terms: ["Annulation gratuite jusqu'à 24 h avant", "Aucun acompte pour réserver", "Paiement en fin de journée ou de voyage"], searchPh: "Chercher un lieu : musée, pyramides, aéroport…", searchWa: "Pas dans la liste ? Écrivez-nous sur WhatsApp →", stops: ["Aéroport", "Grand Musée", "Pyramides", "Khan el-Khalili"], gem: "le Grand Musée Égyptien", air: { title: "Transferts aéroport, *confort et élégance*", sub: "Prise en charge ou dépose à l'aéroport du Caire, voiture propre et chauffeur qui suit l'heure de votre vol. Prix fixe avant le départ." }, ret: "Aller-retour", retMsg: "Avec retour", book: "Réserver", map: "De l'aéroport partout en Égypte", pyr: "Les Pyramides", clients: "clients satisfaits", years: "ans sur la route", tourism: "ans dans le tourisme", send: "Réserver sur WhatsApp", words: ["Explorer", "Vivre", "Profiter", "Égypte", "Le Caire", "Pyramides", "Alexandrie", "Côte Nord"], revTitle: "Nos clients en vidéo", revText: "De vrais clients parlent de leur voyage avec nous, avec leurs mots.", revAll: "Voir tous les avis" },
  de: { terms: ["Kostenlos stornieren bis 24 Std. vorher", "Keine Anzahlung nötig", "Zahlung am Ende des Tages oder der Reise"], searchPh: "Ort suchen: Museum, Pyramiden, Flughafen…", searchWa: "Nicht dabei? Schreiben Sie uns auf WhatsApp →", stops: ["Flughafen", "Großes Museum", "Pyramiden", "Khan el-Khalili"], gem: "das Große Ägyptische Museum", air: { title: "Flughafentransfer, *bequem und stilvoll*", sub: "Abholung oder Fahrt zum Flughafen Kairo im sauberen Auto, mit einem Fahrer, der Ihre Flugzeit verfolgt. Festpreis vor der Fahrt." }, ret: "Rückfahrt", retMsg: "Mit Rückfahrt", book: "Buchen", map: "Vom Flughafen überall hin in Ägypten", pyr: "Die Pyramiden", clients: "zufriedene Kunden", years: "Jahre am Steuer", tourism: "Jahre im Tourismus", send: "Über WhatsApp buchen", words: ["Entdecken", "Erleben", "Genießen", "Ägypten", "Kairo", "Pyramiden", "Alexandria", "Nordküste"], revTitle: "Unsere Kunden im Video", revText: "Echte Kunden erzählen von ihrer Reise mit uns, in eigenen Worten.", revAll: "Alle Bewertungen ansehen" },
  it: { terms: ["Cancellazione gratuita fino a 24 ore prima", "Nessun anticipo per prenotare", "Paghi a fine giornata o a fine viaggio"], searchPh: "Cerca un luogo: museo, piramidi, aeroporto…", searchWa: "Non c’è? Scrivici su WhatsApp →", stops: ["Aeroporto", "Grande Museo", "Piramidi", "Khan el-Khalili"], gem: "il Grande Museo Egizio", air: { title: "Transfer aeroporto, *comodità e stile*", sub: "Prelievo o accompagnamento all'aeroporto del Cairo in un'auto pulita, con un autista che segue l'orario del tuo volo. Prezzo fisso prima di partire." }, ret: "Andata e ritorno", retMsg: "Con ritorno", book: "Prenota", map: "Dall'aeroporto ovunque in Egitto", pyr: "Le Piramidi", clients: "clienti soddisfatti", years: "anni alla guida", tourism: "anni nel turismo", send: "Prenota su WhatsApp", words: ["Esplora", "Vivi", "Goditi", "Egitto", "Il Cairo", "Piramidi", "Alessandria", "Costa Nord"], revTitle: "I nostri clienti in video", revText: "Clienti veri raccontano il loro viaggio con noi, con parole loro.", revAll: "Guarda tutte le recensioni" }
};
/* happy-clients counter: the number from settings, plus clients_per_day for every day since clients_start_date (Cairo time).
   The page carries the base and the date, and a tiny inline script keeps the number right on later days without a rebuild. */
const clientsNow = set => { const base = +set.clients_count || 887, per = +(set.clients_per_day || 0), start = set.clients_start_date;
  if (!per || !start) return base; const days = Math.floor((Date.parse(cairoToday()) - Date.parse(start)) / 864e5); return base + Math.max(0, days) * per; };
const clientsAttrs = set => ' data-clients="' + (+set.clients_count || 887) + '" data-cstart="' + esc(set.clients_start_date || "") + '" data-cper="' + (+(set.clients_per_day || 0)) + '"';
const clientsScript = '<script>(function(){var t=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo"}).format(new Date());document.querySelectorAll("[data-clients]").forEach(function(e){var b=+e.dataset.clients,p=+e.dataset.cper||0,s=e.dataset.cstart;if(!p||!s)return;var n=b+Math.max(0,Math.floor((Date.parse(t)-Date.parse(s))/864e5))*p;var v=String(n);if(/[٠-٩]/.test(e.textContent))v=v.replace(/[0-9]/g,function(d){return"٠١٢٣٤٥٦٧٨٩"[d]});e.textContent=v+(e.dataset.plus===undefined?"":"+");});})();</script>';
/* articles card in the menu, under the places guide: the newest published article and its picture; opens the blog */
const MENU_BLOG = { ar: ["المقالات", "آخر مقال"], en: ["Articles", "Latest article"], fr: ["Articles", "Dernier article"], de: ["Artikel", "Neuester Artikel"], it: ["Articoli", "Ultimo articolo"] };
function menuBlog(lang, c) {
  const p = blogPosts(c, lang)[0], T = MENU_BLOG[lang];
  if (!p) return "";
  return '<a class="mb-card" href="/' + lang + '/blog/"><span class="mb-tx"><b>' + esc(T[0]) + '</b><small>' + esc(T[1]) + '</small><span>' + esc(p.title[lang]) + '</span></span>'
    + '<img src="' + esc(coverSm(p.cover) || p.cover) + '" alt="" width="108" height="72" loading="lazy" decoding="async"></a>';
}
/* mobile menu v3 (shared by every page): one big "book a car" card, six icon cards, more links, call / WhatsApp */
function menuDrawer(lang, c, pre) {
  const ar = lang === "ar", set = c.settings, L = c.labels[lang], OU = OFFERS_UI[lang];
  const NCt = (c.northcoast && (c.northcoast.text[lang] || c.northcoast.text.en)) || {}; const sahelLinkText = NCt.nav || "North Coast";
  const brand = ar ? set.brand_ar : set.brand_latin;
  const wa = text => waLink(set.whatsapp, String(text).split("{B}").join(brand));
  const MM = { ar: { book: ["احجز سيارة", "اختار المشوار والميعاد، ونرد عليك بسعر ثابت"], items: [["خدمات النقل", "مشاوير، يوم كامل، سفر"], ["أسطول السيارات", "SUV وعائلية وفان"], ["استقبال المطار", "من وإلى مطار القاهرة"], ["من نحن", "أبو خالد وفريقه"], ["الأسئلة الشائعة", "كل اللي محتاج تعرفه"], ["تواصل معنا", "واتساب، تليفون، إيميل"]], more: "كمان في الموقع", call: "اتصل بنا", reviews: "آراء العملاء", prices: "الأسعار" },
    en: { book: ["Book a car", "Pick your trip and time, get a fixed price"], items: [["Transport services", "Rides, full day, intercity"], ["Our fleet", "SUV, family cars, van"], ["Airport pick-up", "To and from Cairo Airport"], ["About us", "Abu Khalid and his team"], ["FAQ", "Everything you need to know"], ["Contact us", "WhatsApp, phone, email"]], more: "Also on the site", call: "Call us", reviews: "Reviews", prices: "Prices" },
    fr: { book: ["Réserver une voiture", "Choisissez trajet et heure, prix fixe"], items: [["Nos services", "Trajets, journée, interurbain"], ["Notre flotte", "SUV, familiale, van"], ["Accueil aéroport", "De et vers l'aéroport du Caire"], ["Qui sommes-nous", "Abu Khalid et son équipe"], ["FAQ", "Tout ce qu'il faut savoir"], ["Contact", "WhatsApp, téléphone, e-mail"]], more: "Aussi sur le site", call: "Appeler", reviews: "Avis", prices: "Tarifs" },
    de: { book: ["Auto buchen", "Fahrt und Zeit wählen, Festpreis erhalten"], items: [["Unsere Leistungen", "Fahrten, ganzer Tag, Überland"], ["Unsere Flotte", "SUV, Familienauto, Van"], ["Flughafentransfer", "Von und zum Flughafen Kairo"], ["Über uns", "Abu Khalid und sein Team"], ["FAQ", "Alles, was Sie wissen müssen"], ["Kontakt", "WhatsApp, Telefon, E-Mail"]], more: "Außerdem", call: "Anrufen", reviews: "Bewertungen", prices: "Preise" },
    it: { book: ["Prenota un'auto", "Scegli viaggio e orario, prezzo fisso"], items: [["Servizi di trasporto", "Corse, giornata, tra città"], ["La nostra flotta", "SUV, familiare, van"], ["Transfer aeroporto", "Da e per l'aeroporto del Cairo"], ["Chi siamo", "Abu Khalid e il suo team"], ["FAQ", "Tutto quello che serve sapere"], ["Contatti", "WhatsApp, telefono, e-mail"]], more: "Anche sul sito", call: "Chiama", reviews: "Recensioni", prices: "Prezzi" } }[lang];
  const mmLinks = [pre + "#s-services", pre + "#s-fleet", pre + "#s-book", "/" + lang + "/about/", pre + "#s-faq", pre + "#s-contact"];
  const mmIcons = ["route", "car", "plane", "user", "list", "chat"];
  /* the menu drawer: liquid-glass background with slowly moving colour, a tile for every special page drawn in that page's own look */
  const MT = {
    tp: { h: "/trips/", ar: ["رحلة النهارده", "مكان في 20 ثانية بالكرتون"], en: ["Today's Trip", "One place in 20 seconds"], fr: ["Le voyage du jour", "Un lieu en 20 secondes"], de: ["Ausflug des Tages", "Ein Ort in 20 Sekunden"], it: ["Il viaggio di oggi", "Un luogo in 20 secondi"] },
    lo: { h: "/cairo-layover/", ar: ["ترانزيت في القاهرة", "الأهرامات قبل طيارتك"], en: ["Cairo layover", "Pyramids before your flight"], fr: ["Escale au Caire", "Les Pyramides avant le vol"], de: ["Zwischenstopp Kairo", "Pyramiden vor dem Abflug"], it: ["Scalo al Cairo", "Piramidi prima del volo"] },
    rm: { h: "/ramadan-private-driver-cairo/", ar: ["رمضان في القاهرة", "من الفطار للسحور"], en: ["Ramadan in Cairo", "Iftar to suhoor"], fr: ["Ramadan au Caire", "De l'iftar au sohour"], de: ["Ramadan in Kairo", "Vom Iftar bis Suhur"], it: ["Ramadan al Cairo", "Dall'iftar al suhur"] },
    gf: { h: "/family-private-driver-cairo/", ar: ["العائلات الخليجية", "حيّاكم في القاهرة"], en: ["Gulf families", "One car for the family"], fr: ["Familles du Golfe", "Une voiture pour tous"], de: ["Familien vom Golf", "Ein Auto für alle"], it: ["Famiglie del Golfo", "Un'auto per tutti"] },
    of: { h: "/offers/", ar: ["العروض", "عرض جديد كل شهر"], en: ["Offers", "A new deal every month"], fr: ["Offres", "Une offre par mois"], de: ["Angebote", "Jeden Monat neu"], it: ["Offerte", "Ogni mese una nuova"] },
    nc: { h: "/north-coast/", ar: ["الساحل الشمالي", "صيفك على مزاجك"], en: ["North Coast", "Summer by the sea"], fr: ["Côte nord", "L'été à la mer"], de: ["Nordküste", "Sommer am Meer"], it: ["Costa nord", "L'estate al mare"] },
    pg: { h: "/pyramids-gem-private-driver/", ar: ["الأهرامات والمتحف", "يوم كامل بسواق"], en: ["Pyramids & GEM", "A full day with a driver"], fr: ["Pyramides et GEM", "Une journée avec chauffeur"], de: ["Pyramiden & GEM", "Ein Tag mit Fahrer"], it: ["Piramidi e GEM", "Una giornata con autista"] },
    pr: { h: "/prices/", ar: ["الأسعار", "من ٨٠$ لليوم"], en: ["Prices", "From $80 a day"], fr: ["Tarifs", "Dès 80 $ la journée"], de: ["Preise", "Ab 80 $ pro Tag"], it: ["Prezzi", "Da 80 $ al giorno"] },
    vd: { h: "/videos/", ar: ["فيديوهاتنا", "شوف قبل ما تركب"], en: ["Videos", "See before you ride"], fr: ["Vidéos", "Voir avant de partir"], de: ["Videos", "Vorher ansehen"], it: ["Video", "Guarda prima"] },
    rv: { h: "/reviews/", ar: ["آراء الضيوف", "فيديوهات حقيقية"], en: ["Reviews", "Real guest videos"], fr: ["Avis", "De vraies vidéos"], de: ["Bewertungen", "Echte Gästevideos"], it: ["Recensioni", "Video veri"] },
    ga: { h: "/gallery/", ar: ["معرض الصور", "صور حقيقية من رحلاتنا"], en: ["Photo gallery", "Real photos from our trips"], fr: ["Galerie", "Photos de nos trajets"], de: ["Galerie", "Echte Fotos"], it: ["Galleria", "Foto vere"] },
    hg: { h: "/hieroglyphs/", ar: ["اسمك بالهيروغليفي", "جرّبها دلوقتي"], en: ["Your name in hieroglyphs", "Try it"], fr: ["Votre nom en hiéroglyphes", "Essayez"], de: ["Ihr Name in Hieroglyphen", "Ausprobieren"], it: ["Il tuo nome in geroglifici", "Provalo"] },
    gd: { h: "/guide/", ar: ["دليل الأماكن", "القاهرة ومصر"], en: ["Places guide", "Cairo and Egypt"], fr: ["Guide des lieux", "Le Caire et l'Égypte"], de: ["Ortsführer", "Kairo und Ägypten"], it: ["Guida ai luoghi", "Il Cairo e l'Egitto"] }
  };
  const MT_ART = {
    tp: '<svg class="mt-trip" viewBox="0 0 120 70"><circle cx="100" cy="14" r="8" fill="#F1D48A"/><path d="M8 62L44 10l36 52z" fill="#C2674A"/><path d="M44 10l36 52H58z" fill="#A9553A"/><g fill="#3A1C12"><circle cx="38" cy="38" r="2"/><circle cx="46" cy="38" r="2"/></g><path d="M38 44q4 4 8 0" fill="none" stroke="#3A1C12" stroke-width="1.6" stroke-linecap="round"/><path d="M0 62h120" stroke="#DCCBB2" stroke-width="3" stroke-dasharray="7 6"/><g transform="translate(84 50)"><path d="M-17,6 v-6 q0,-4 5,-4 l4,-1 q3,-6 9,-6 h6 q5,0 8,6 l4,1 q3,1 3,4 v6z" fill="#fff" stroke="#103F49" stroke-width="1.5"/><circle cx="-9" cy="7" r="3.6" fill="#24343A"/><circle cx="11" cy="7" r="3.6" fill="#24343A"/></g></svg>',
    lo: '<span class="mt-stars"></span><span class="mt-plane">✈</span>',
    rm: '<svg class="mt-moon" viewBox="0 0 40 40"><path d="M22 4a14 14 0 1 0 12 20A16 16 0 1 1 22 4z" fill="#E8C56A"/></svg><svg class="mt-fan" viewBox="0 0 20 52"><path d="M10 0v10" stroke="#E8C56A" stroke-width="1.2"/><path d="M6 12h8l3 6v16l-3 6H6l-3-6V18z" fill="#F0A93B" stroke="#E8C56A" stroke-width="1.4"/><circle cx="10" cy="26" r="4" fill="#FFF3CF" opacity=".8"/><path d="M7 40h6l-3 7z" fill="#E8C56A"/></svg>',
    gf: '<svg class="mt-palm" viewBox="0 0 40 60"><path d="M20 60c1-16 0-30 2-40" stroke="#5B3A22" stroke-width="3" fill="none"/><g class="fr" fill="#2F6B4F"><path d="M22 20c-6-4-14-4-20 2 6-2 12-2 20-2z"/><path d="M22 20c6-5 14-6 18-2-6-1-12 0-18 2z"/><path d="M22 20c-2-8-10-12-16-10 6 2 11 5 16 10z"/><path d="M22 20c2-8 9-13 15-12-6 3-11 7-15 12z"/></g></svg><span class="mt-sadu"></span>',
    of: '<span class="mt-pct">%</span>',
    nc: '<svg class="mt-wave" viewBox="0 0 200 30" preserveAspectRatio="none"><path d="M0 15q12-10 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V30H0z" fill="rgba(255,255,255,.35)"/></svg>',
    pg: '<svg class="mt-pyr" viewBox="0 0 70 40"><circle class="sun" cx="54" cy="10" r="5" fill="#FFD27A"/><path d="M2 40L22 10l20 30z" fill="#E2BF84"/><path d="M22 10l20 30H30z" fill="#C79A5A"/><path d="M34 40l12-16 12 16z" fill="#D8B074"/></svg>',
    pr: '<span class="mt-coin">$</span>',
    vd: '<span class="mt-play"><i></i></span>',
    rv: '<span class="mt-stars5">★★★★★</span>',
    ga: '<img class="mt-img" src="/media/library/jetour-t2-gem-great-gate-sm.webp" alt="" loading="lazy" decoding="async">',
    hg: '<span class="mt-cart">☥ ✦ ☥</span>',
    gd: '<svg class="mt-comp" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="2"/><g class="nd"><path d="M20 6l4 14h-8z" fill="#FF8A65"/><path d="M20 34l-4-14h8z" fill="#fff"/></g></svg>'
  };
  const MT_ORDER = ["tp", "lo", "rm", "gf", "of", "nc", "pg", "pr", "vd", "rv", "ga", "hg", "gd"];
  const MT_H = { ar: "صفحات مميزة", en: "Featured pages", fr: "Pages à découvrir", de: "Besondere Seiten", it: "Pagine speciali" }[lang];
  const tiles = '<p class="mm-more-h"><span>✦</span>' + esc(MT_H) + '<span>✦</span></p><div class="mt-grid">' + MT_ORDER.map((k, i) => '<a class="mt mt-' + k + '" href="/' + lang + MT[k].h + '" style="--d:' + i + '"><span class="mt-art" aria-hidden="true">' + MT_ART[k] + '</span><span class="mt-tx"><b>' + esc(MT[k][lang][0]) + '</b><small>' + esc(MT[k][lang][1]) + '</small></span></a>').join("") + '</div>' + menuBlog(lang, c);
  const navM = '<div class="nav-m"><span class="mm-glass" aria-hidden="true"><i class="g1"></i><i class="g2"></i><i class="g3"></i></span>'
    + '<a class="mm-book" href="/' + lang + '/book/"><span class="mm-book-tx"><b>' + esc(MM.book[0]) + '</b><small>' + esc(MM.book[1]) + '</small></span><span class="mm-book-go" aria-hidden="true">' + (ar ? "&larr;" : "&rarr;") + '</span></a>'
    + tiles
    + '<p class="mm-more-h"><span>✦</span>' + esc(MM.more) + '<span>✦</span></p><div class="mm-grid">' + MM.items.map((it, i) => '<a class="mm-card" href="' + mmLinks[i] + '" style="--d:' + (i + 1) + '"><span class="mm-ic">' + ic(mmIcons[i]) + '</span><b>' + esc(it[0]) + '</b><small>' + esc(it[1]) + '</small></a>').join("") + '</div>'
    + '<div class="mm-cta"><a class="mm-wa" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '">' + ic("chat") + esc(L.whatsapp) + '</a><a class="mm-call" href="tel:+' + esc(set.whatsapp) + '">' + esc(MM.call) + '</a></div></div>';
  return { MM, navM, mmLinks };
}
const cairoClock = lang => '<span class="hdr-clock" id="cairoClock" data-lang="' + (lang === "ar" ? "ar-EG" : lang) + '" title="' + esc(V5[lang].cairo) + '" hidden><small>' + esc(V5[lang].cairo) + '</small><b></b></span>';
const menuButton = L => '<button class="menu-btn" type="button" id="menuBtn" aria-expanded="false" aria-controls="nav" aria-label="' + esc(L.menu) + '"><span class="mb-bars" aria-hidden="true"><i></i><i></i><i></i></span></button>';
/* header for the inner pages: menu button, logo, Cairo clock, the same drawer as the home page (links into the home page), languages */
function siteHeader(lang, c, pagePath, extra) {
  const ar = lang === "ar", set = c.settings, L = c.labels[lang], pre = "/" + lang + "/";
  const { MM, navM, mmLinks } = menuDrawer(lang, c, pre);
  const langs = '<div class="langs" role="group" aria-label="' + ({ ar: "اللغة", fr: "Langue", de: "Sprache", it: "Lingua" }[lang] || "Language") + '">' + LANGS.map(k => '<a class="lang-pick" href="/' + k + '/' + pagePath + '" hreflang="' + k + '" aria-current="' + (k === lang) + '">' + LANG_BTN[k] + '</a>').join("") + '</div>';
  const navHead = '<div class="nav-head"><span class="nav-brand">' + esc(ar ? set.brand_ar : set.brand_latin) + '</span><button class="nav-x" type="button" aria-label="' + esc(L.menu) + '">&#10005;</button></div>';
  const list = '<div class="nav-list">' + MM.items.map((it, i) => '<a href="' + mmLinks[i] + '">' + esc(it[0]) + '</a>').join("") + ('<a href="/' + lang + '/cairo-layover/">' + esc({ ar: "ترانزيت في القاهرة", en: "Cairo layover", fr: "Escale au Caire", de: "Zwischenstopp Kairo", it: "Scalo al Cairo" }[lang]) + '</a>') + (HIERO_UI[lang] ? '<a href="/' + lang + '/hieroglyphs/">' + esc(HIERO_UI[lang].title.replace(/\*/g, "")) + '</a>' : "") + ('<a href="/' + lang + '/videos/">' + esc(WEEKLY_UI[lang].nav) + '</a>') + guideNavLinks(lang) + '</div>';
  return '<header class="hdr" id="hdr"><div class="wrap"><a class="logo" href="/' + lang + '/" aria-label="' + esc(ar ? set.brand_ar : set.brand_latin) + '">' + rMark() + '<span class="l1">' + esc(ar ? set.brand_ar : set.brand_latin.toUpperCase()) + '</span></a>' + cairoClock(lang)
    + '<nav class="nav" id="nav">' + navHead + navM + list + '<div class="nav-langs">' + langs + '</div></nav>' + langs + (extra || "") + menuButton(L) + '</div></header><script src="/assets/nav.js?v=' + c.version + '" defer></script>';
}
/* Artistic touches on the home page: a gold line drawing of Cairo that draws itself as it scrolls into view,
   and "your name in hieroglyphs" inside a royal cartouche. */
const ART_PATHS = [
  "M0 128H1200",
  "M40 128L120 48L200 128", "M120 48L134 128", "M160 128L222 66L284 128", "M222 66L232 128", "M262 128L298 92L334 128",
  "M380 128C382 100 378 80 384 62", "M384 62C370 56 360 60 352 70", "M384 62C396 52 410 54 418 64", "M384 62C378 48 372 44 362 42", "M384 62C392 46 402 42 412 42",
  "M470 128V100H660V128", "M520 100C520 68 610 68 610 100", "M490 100C490 86 520 86 520 100", "M610 100C610 86 640 86 640 100", "M565 72V58", "M561 58H569",
  "M480 100V40L484 28L488 40V100", "M642 100V40L646 28L650 40V100", "M477 60H491", "M639 60H653",
  "M690 128C710 122 730 134 750 128S790 122 810 128S850 134 870 128S910 122 930 128",
  "M760 112Q810 126 862 112", "M812 116V48", "M812 52L782 106L812 104", "M813 48Q852 70 858 106L815 104",
  "M986 128C991 100 995 70 993 40", "M1014 128C1009 100 1005 70 1007 40", "M986 40H1014L1018 28H982Z", "M1000 28V6", "M993 96L1007 84M993 84L1007 96M994 66L1006 56M994 56L1006 66",
  "M1126 50a16 16 0 1 0 -32 0a16 16 0 1 0 32 0", "M1050 70q6 -6 12 0q6 -6 12 0", "M1078 52q5 -5 10 0q5 -5 10 0"
];
const artLine = cls => '<div class="art-line' + (cls ? " " + cls : "") + '" aria-hidden="true"><svg viewBox="0 0 1200 140" preserveAspectRatio="xMidYMax meet">'
  + ART_PATHS.map((d, i) => '<path pathLength="1" style="--i:' + i + '" d="' + d + '"/>').join("") + '</svg></div>';
const HIERO_UI = {
  ar: { eyebrow: "هدية صغيرة", title: "اسمك *بالهيروغليفي*", intro: "اكتب اسمك بالعربي أو بالإنجليزي، ونكتبه لك بعلامات المصريين القدماء داخل خرطوش ملكي.", ph: "اكتب اسمك", def: "كليوباترا", save: "احفظ الصورة", note: "كتابة تقريبية بالأصوات، للمتعة.", go: "جرّب الآن" },
  en: { eyebrow: "A small gift", title: "Your name *in hieroglyphs*", intro: "Type your name and we write it in the signs of the ancient Egyptians, inside a royal cartouche.", ph: "Type your name", def: "Cleopatra", save: "Save the image", note: "A sound-based spelling, just for fun.", go: "Try it" },
  fr: { eyebrow: "Un petit cadeau", title: "Votre nom *en hiéroglyphes*", intro: "Tapez votre nom : nous l'écrivons avec les signes des anciens Égyptiens, dans un cartouche royal.", ph: "Votre prénom", def: "Cléopâtre", save: "Enregistrer l'image", note: "Transcription phonétique, pour le plaisir.", go: "Essayer" },
  de: { eyebrow: "Ein kleines Geschenk", title: "Ihr Name *in Hieroglyphen*", intro: "Geben Sie Ihren Namen ein – wir schreiben ihn mit den Zeichen der alten Ägypter in eine königliche Kartusche.", ph: "Ihr Name", def: "Kleopatra", save: "Bild speichern", note: "Lautliche Umschrift, nur zum Spaß.", go: "Ausprobieren" },
  it: { eyebrow: "Un piccolo regalo", title: "Il tuo nome *in geroglifici*", intro: "Scrivi il tuo nome: lo scriviamo con i segni degli antichi Egizi, dentro un cartiglio reale.", ph: "Il tuo nome", def: "Cleopatra", save: "Salva l'immagine", note: "Trascrizione fonetica, solo per gioco.", go: "Provalo" }
};
/* "Price calculator": airport, day with driver, or city-to-city. Prices come from content/prices.json,
   so a change in the CMS updates the calculator too. Intercity prices are the same for every car. */
const CALC_UI = {
  ar: { eyebrow: "بدون مفاجآت", head: "احسب سعرك *في ثوانٍ*", intro: "اختر الخدمة والعربية، ويظهر لك السعر النهائي فورًا. السعر للعربية كاملة، شامل السائق والبنزين والضريبة.", tabs: ["توصيل مطار", "سواق باليوم", "سفر بين المدن"], car: "اختر العربية", seats: "ركاب", trip: "الرحلة", ow: "ذهاب فقط", rt: "ذهاب وعودة", rtCity: "ذهاب وعودة مع المزارات", days: "عدد الأيام", day: "يوم", dayN: "أيام", zayed: "الشيخ زايد أو أكتوبر (+10$)", dest: "إلى أين؟", from: "من القاهرة", total: "السعر النهائي", fixed: "شامل السائق والبنزين والضريبة · السعر ثابت", book: "احجز بهذا السعر على واتساب", msg: "مرحبًا، أريد الحجز بهذا السعر:", airNote: "مطار القاهرة. مطار سفنكس: 10$ زيادة.", dayNote: "اليوم = 10 ساعات أو 120 كم.", cityNote: "نفس السعر لأي عربية." },
  en: { eyebrow: "No surprises", head: "Work out your price *in seconds*", intro: "Pick the service and the car and see the final price straight away. Prices are for the whole car, with driver, fuel and taxes.", tabs: ["Airport transfer", "Driver by the day", "City to city"], car: "Choose the car", seats: "passengers", trip: "Trip", ow: "One way", rt: "Round trip", rtCity: "Round trip with sightseeing", days: "Days", day: "day", dayN: "days", zayed: "Sheikh Zayed or October (+$10)", dest: "Where to?", from: "From Cairo", total: "Final price", fixed: "Driver, fuel and taxes included · Fixed price", book: "Book at this price on WhatsApp", msg: "Hello, I'd like to book at this price:", airNote: "Cairo Airport. Sphinx Airport: $10 extra.", dayNote: "A day = 10 hours or 120 km.", cityNote: "Same price for any car." },
  fr: { eyebrow: "Sans surprise", head: "Calculez votre prix *en quelques secondes*", intro: "Choisissez le service et la voiture, le prix final s'affiche aussitôt. Prix pour la voiture entière, chauffeur, carburant et taxes compris.", tabs: ["Transfert aéroport", "Chauffeur à la journée", "Ville à ville"], car: "Choisissez la voiture", seats: "passagers", trip: "Trajet", ow: "Aller simple", rt: "Aller-retour", rtCity: "Aller-retour avec visites", days: "Jours", day: "jour", dayN: "jours", zayed: "Cheikh Zayed ou 6-Octobre (+10 $)", dest: "Où allez-vous ?", from: "Depuis Le Caire", total: "Prix final", fixed: "Chauffeur, carburant et taxes compris · Prix fixe", book: "Réserver à ce prix sur WhatsApp", msg: "Bonjour, je voudrais réserver à ce prix :", airNote: "Aéroport du Caire. Aéroport Sphinx : 10 $ de plus.", dayNote: "Une journée = 10 heures ou 120 km.", cityNote: "Même prix pour toutes les voitures." },
  de: { eyebrow: "Keine Überraschungen", head: "Ihr Preis *in Sekunden*", intro: "Wählen Sie Leistung und Auto, der Endpreis erscheint sofort. Preise gelten für das ganze Auto, inklusive Fahrer, Kraftstoff und Steuern.", tabs: ["Flughafentransfer", "Fahrer pro Tag", "Stadt zu Stadt"], car: "Auto wählen", seats: "Personen", trip: "Fahrt", ow: "Einfache Fahrt", rt: "Hin und zurück", rtCity: "Hin und zurück mit Besichtigung", days: "Tage", day: "Tag", dayN: "Tage", zayed: "Scheich Zayed oder 6. Oktober (+10 $)", dest: "Wohin?", from: "Ab Kairo", total: "Endpreis", fixed: "Fahrer, Kraftstoff und Steuern inklusive · Festpreis", book: "Zu diesem Preis per WhatsApp buchen", msg: "Hallo, ich möchte zu diesem Preis buchen:", airNote: "Flughafen Kairo. Flughafen Sphinx: 10 $ mehr.", dayNote: "Ein Tag = 10 Stunden oder 120 km.", cityNote: "Gleicher Preis für jedes Auto." },
  it: { eyebrow: "Nessuna sorpresa", head: "Calcola il tuo prezzo *in pochi secondi*", intro: "Scegli il servizio e l'auto e vedi subito il prezzo finale. Prezzi per l'auto intera, con autista, carburante e tasse.", tabs: ["Transfer aeroporto", "Autista a giornata", "Da città a città"], car: "Scegli l'auto", seats: "passeggeri", trip: "Viaggio", ow: "Solo andata", rt: "Andata e ritorno", rtCity: "Andata e ritorno con visite", days: "Giorni", day: "giorno", dayN: "giorni", zayed: "Sheikh Zayed o 6 Ottobre (+10 $)", dest: "Dove vuoi andare?", from: "Dal Cairo", total: "Prezzo finale", fixed: "Autista, carburante e tasse inclusi · Prezzo fisso", book: "Prenota a questo prezzo su WhatsApp", msg: "Ciao, vorrei prenotare a questo prezzo:", airNote: "Aeroporto del Cairo. Aeroporto Sphinx: 10 $ in più.", dayNote: "Una giornata = 10 ore o 120 km.", cityNote: "Stesso prezzo per qualsiasi auto." }
};
const CALC_SEATS = [["T2", 4], ["X70", 4], ["X90", 4], ["Okavango", 4], ["H1", 7]];
function calcSection(lang, c, set, secHead) {
  const K = CALC_UI[lang], P = (c.prices || {})[lang]; if (!K || !P) return "";
  const n = v => parseInt(String(v || "").replace(/\D/g, ""), 10) || 0;
  const air = {}; (P.rows_air || []).forEach(r => { air[r[0]] = n(r[1]); });
  const cars = (P.rows_hourly || []).map(r => ({ n: r[0], d: n(r[1]), a: air[r[0]] || 0, s: (CALC_SEATS.find(x => r[0].indexOf(x[0]) > -1) || [0, 0])[1] })).filter(x => x.d && x.a).sort((x, y) => x.d - y.d);
  const inter = ((c.prices || {}).intercity || []).map(x => ({ n: x["name_" + lang] || x.name_en, ow: x.one_way, rt: x.round_trip || 0 }));
  const ui = { seats: K.seats, ow: K.ow, rt: K.rt, rtCity: K.rtCity, day: K.day, dayN: K.dayN, tabs: K.tabs, msg: K.msg, from: K.from, zayed: K.zayed.replace(/\s*\(.*\)/, ""), wa: waLink(set.whatsapp, "") };
  const chip = (cls, i, on, html) => '<button type="button" class="cc-chip ' + cls + '" data-i="' + i + '" aria-pressed="' + (on ? "true" : "false") + '">' + html + '</button>';
  return '<section class="sec cc-sec" id="s-price" data-cars="' + esc(JSON.stringify(cars)) + '" data-inter="' + esc(JSON.stringify(inter)) + '" data-ui="' + esc(JSON.stringify(ui)) + '"><div class="wrap">' + secHead({ eyebrow: K.eyebrow, title: K.head, intro: K.intro })
    + '<div class="cc-box"><div class="cc-form"><div class="cc-tabs" role="tablist">' + K.tabs.map((t, i) => '<button type="button" role="tab" class="cc-tab" data-t="' + i + '" aria-selected="' + (i ? "false" : "true") + '">' + ["✈", "🚗", "🛣"][i] + ' ' + esc(t) + '</button>').join("") + '</div>'
    + '<div class="cc-grp cc-cars"><p class="cc-lb">' + esc(K.car) + '</p><div class="cc-chips">' + cars.map((x, i) => chip("car", i, i === 0, '<b>' + esc(x.n) + '</b><small>' + x.s + ' ' + esc(K.seats) + '</small>')).join("") + '</div></div>'
    + '<div class="cc-grp cc-dest" hidden><p class="cc-lb">' + esc(K.dest) + ' <small>' + esc(K.from) + '</small></p><div class="cc-chips">' + inter.map((x, i) => chip("dest", i, i === 0, '<b>' + esc(x.n) + '</b>')).join("") + '</div></div>'
    + '<div class="cc-grp cc-trip"><p class="cc-lb">' + esc(K.trip) + '</p><div class="cc-seg"><button type="button" class="cc-opt" data-v="ow" aria-pressed="true">' + esc(K.ow) + '</button><button type="button" class="cc-opt" data-v="rt" aria-pressed="false">' + esc(K.rt) + '</button></div></div>'
    + '<div class="cc-grp cc-days" hidden><p class="cc-lb">' + esc(K.days) + '</p><div class="cc-step"><button type="button" class="cc-minus" aria-label="-">−</button><output class="cc-dn">1</output><button type="button" class="cc-plus" aria-label="+">+</button></div></div>'
    + '<label class="cc-grp cc-zayed"><input type="checkbox" class="cc-z"> <span>' + esc(K.zayed) + '</span></label>'
    + '</div><div class="cc-res"><p class="cc-tl">' + esc(K.total) + '</p><p class="cc-price" aria-live="polite">—</p><p class="cc-what"></p><p class="cc-fix">' + esc(K.fixed) + '</p>'
    + '<p class="cc-note" data-n=\'' + esc(JSON.stringify([K.airNote, K.dayNote, K.cityNote])) + '\'>' + esc(K.airNote) + '</p>'
    + '<a class="cc-book" target="_blank" rel="noopener" href="' + waLink(set.whatsapp, K.msg) + '">' + ic("chat") + esc(K.book) + '</a></div></div></div></section>';
}
/* "Draw your day": a schematic Cairo map; visitors tap places in order, see the route and a rough time,
   then send the plan on WhatsApp. x/y sit on a 600x420 grid, h = hours spent at the stop. */
const PLAN_STOPS = [
  { id: "air", x: 548, y: 62, h: 0.5, n: ["مطار القاهرة", "Cairo Airport", "Aéroport du Caire", "Flughafen Kairo", "Aeroporto del Cairo"] },
  { id: "khan", x: 452, y: 176, h: 2, n: ["خان الخليلي", "Khan el-Khalili", "Khan el-Khalili", "Khan el-Khalili", "Khan el-Khalili"] },
  { id: "azh", x: 506, y: 236, h: 1, n: ["حديقة الأزهر", "Al-Azhar Park", "Parc Al-Azhar", "Al-Azhar-Park", "Parco Al-Azhar"] },
  { id: "cit", x: 432, y: 270, h: 1.5, n: ["قلعة صلاح الدين", "The Citadel", "La Citadelle", "Zitadelle", "Cittadella"] },
  { id: "tah", x: 352, y: 158, h: 2, up: 1, n: ["المتحف المصري", "Egyptian Museum", "Musée égyptien", "Ägyptisches Museum", "Museo Egizio"] },
  { id: "tow", x: 262, y: 112, h: 1, up: 1, n: ["برج القاهرة", "Cairo Tower", "Tour du Caire", "Kairoer Turm", "Torre del Cairo"] },
  { id: "fel", x: 300, y: 214, h: 1, up: 1, n: ["فلوكة في النيل", "Nile felucca", "Felouque sur le Nil", "Feluke auf dem Nil", "Feluca sul Nilo"] },
  { id: "cop", x: 338, y: 290, h: 1.5, n: ["القاهرة القبطية", "Coptic Cairo", "Le Caire copte", "Koptisches Kairo", "Cairo copta"] },
  { id: "nmec", x: 372, y: 340, h: 1.5, n: ["متحف الحضارة", "Civilization Museum", "Musée de la Civilisation", "Museum der Zivilisation", "Museo della Civiltà"] },
  { id: "gem", x: 168, y: 214, h: 3, n: ["المتحف الكبير", "Grand Egyptian Museum", "Grand Musée égyptien", "Großes Ägypt. Museum", "Grande Museo Egizio"] },
  { id: "pyr", x: 100, y: 276, h: 3, n: ["الأهرامات وأبو الهول", "Pyramids & Sphinx", "Pyramides et Sphinx", "Pyramiden & Sphinx", "Piramidi e Sfinge"] },
  { id: "saq", x: 150, y: 372, h: 2, n: ["سقارة", "Saqqara", "Saqqarah", "Sakkara", "Saqqara"] }
];
const PLAN_UI = {
  ar: { eyebrow: "خطط بنفسك", head: "ارسم يومك *على الخريطة*", intro: "اضغط على الأماكن التي تريد زيارتها بالترتيب، ونرسم لك الطريق ونحسب الوقت تقريبًا. بعدها أرسل خطتك لنا على واتساب.", plan: "خطتك", empty: "اختر أول مكان من الخريطة.", total: "الوقت التقريبي", hr: "ساعة", hrs: "ساعات", fits: "يكفيه يوم واحد مع السائق (10 ساعات).", over: "أطول من 10 ساعات: نقترح تقسيمه على يومين أو إضافة ساعات.", price: "اليوم مع السائق والسيارة يبدأ من ${p}", send: "أرسل خطتي على واتساب", reset: "ابدأ من جديد", remove: "إزالة", msg: "مرحبًا، أريد هذا اليوم معكم:", time: "الوقت التقريبي:", note: "الأوقات تقريبية وتتغير مع الزحام، والسائق يرتب معك الأنسب.", nile: "النيل" },
  en: { eyebrow: "Plan it yourself", head: "Draw your day *on the map*", intro: "Tap the places you want to see, in your order. We draw the route and give you a rough time, then you send the plan to us on WhatsApp.", plan: "Your plan", empty: "Pick your first stop on the map.", total: "Rough time", hr: "hour", hrs: "hours", fits: "Fits in one day with a driver (10 hours).", over: "Longer than 10 hours: we suggest two days or extra hours.", price: "A day with car and driver starts at ${p}", send: "Send my plan on WhatsApp", reset: "Start again", remove: "Remove", msg: "Hello, I'd like this day with you:", time: "Rough time:", note: "Times are rough and change with traffic; your driver will suggest the best order.", nile: "Nile" },
  fr: { eyebrow: "Planifiez vous-même", head: "Dessinez votre journée *sur la carte*", intro: "Touchez les lieux à visiter, dans votre ordre. Nous traçons l'itinéraire et estimons la durée, puis vous nous envoyez le plan sur WhatsApp.", plan: "Votre plan", empty: "Choisissez votre premier arrêt sur la carte.", total: "Durée estimée", hr: "heure", hrs: "heures", fits: "Tient en une journée avec chauffeur (10 heures).", over: "Plus de 10 heures : nous conseillons deux jours ou des heures en plus.", price: "La journée avec voiture et chauffeur dès {p} $", send: "Envoyer mon plan sur WhatsApp", reset: "Recommencer", remove: "Retirer", msg: "Bonjour, je voudrais cette journée avec vous :", time: "Durée estimée :", note: "Les durées sont indicatives et dépendent de la circulation ; votre chauffeur proposera le meilleur ordre.", nile: "Nil" },
  de: { eyebrow: "Selbst planen", head: "Zeichnen Sie Ihren Tag *auf der Karte*", intro: "Tippen Sie die Orte in Ihrer Reihenfolge an. Wir zeichnen die Route und schätzen die Zeit, dann schicken Sie uns den Plan per WhatsApp.", plan: "Ihr Plan", empty: "Wählen Sie den ersten Halt auf der Karte.", total: "Ungefähre Dauer", hr: "Stunde", hrs: "Stunden", fits: "Passt in einen Tag mit Fahrer (10 Stunden).", over: "Länger als 10 Stunden: wir empfehlen zwei Tage oder Extrastunden.", price: "Ein Tag mit Auto und Fahrer ab {p} $", send: "Plan per WhatsApp senden", reset: "Neu beginnen", remove: "Entfernen", msg: "Hallo, ich möchte diesen Tag mit Ihnen:", time: "Ungefähre Dauer:", note: "Die Zeiten sind Schätzungen und hängen vom Verkehr ab; Ihr Fahrer schlägt die beste Reihenfolge vor.", nile: "Nil" },
  it: { eyebrow: "Pianifica tu", head: "Disegna la tua giornata *sulla mappa*", intro: "Tocca i luoghi da visitare, nel tuo ordine. Disegniamo il percorso e stimiamo il tempo, poi ci invii il piano su WhatsApp.", plan: "Il tuo piano", empty: "Scegli la prima tappa sulla mappa.", total: "Tempo stimato", hr: "ora", hrs: "ore", fits: "Sta in una giornata con autista (10 ore).", over: "Più di 10 ore: consigliamo due giorni o ore extra.", price: "La giornata con auto e autista da {p} $", send: "Invia il mio piano su WhatsApp", reset: "Ricomincia", remove: "Rimuovi", msg: "Ciao, vorrei questa giornata con voi:", time: "Tempo stimato:", note: "I tempi sono indicativi e cambiano col traffico; l'autista ti proporrà l'ordine migliore.", nile: "Nilo" }
};
const PLAN_LANGS = ["ar", "en", "fr", "de", "it"];
/* "Video of the week" (Arabic and English home pages only). The newest video whose start date has come is shown;
   once the list runs out it keeps cycling through the same videos every interval_days.
   The same rule runs in the browser (client.js), so the page stays right between builds. */
const WEEKLY_UI = {
  ar: { nav: "فيديوهات", all: "شوف كل الفيديوهات", pageTitle: "فيديوهاتنا", pageIntro: "لقطات حقيقية من رحلاتنا وسياراتنا في القاهرة. فيديو جديد كل أسبوع.", seoTitle: "فيديوهات رحلة القاهرة | سواق خاص وسيارات SUV في القاهرة", eyebrow: "فيديو الأسبوع", head: "شوف رحلتك قبل ما تركب", tag: "جديد كل أسبوع", pts: ["سعر ثابت", "سيارات SUV مكيّفة", "سواق خاص"], cta: "احجز على واتساب", play: "شغّل الفيديو", msg: "مرحبًا {B}، شفت فيديو الأسبوع وعايز أحجز." },
  en: { nav: "Videos", all: "See all videos", pageTitle: "Our videos", pageIntro: "Real clips from our trips and cars around Cairo. A new video every week.", seoTitle: "Cairo Voyage videos | Private driver and SUVs in Cairo", eyebrow: "Video of the week", head: "See your ride before you book", tag: "New every week", pts: ["Fixed price", "A/C SUVs", "Private driver"], cta: "Book on WhatsApp", play: "Play video", msg: "Hello {B}, I watched your video of the week and I'd like to book." },
  fr: { nav: "Vidéos", pageTitle: "Nos vidéos", pageIntro: "De vraies séquences de nos trajets et de nos voitures au Caire (en arabe et en anglais).", seoTitle: "Vidéos Cairo Voyage | Chauffeur privé et SUV au Caire", play: "Lire la vidéo", cta: "Réserver sur WhatsApp", msg: "Bonjour {B}, j'ai vu vos vidéos et je souhaite réserver." },
  de: { nav: "Videos", pageTitle: "Unsere Videos", pageIntro: "Echte Aufnahmen unserer Fahrten und Autos in Kairo (auf Arabisch und Englisch).", seoTitle: "Cairo Voyage Videos | Privatfahrer und SUVs in Kairo", play: "Video abspielen", cta: "Auf WhatsApp buchen", msg: "Hallo {B}, ich habe Ihre Videos gesehen und möchte buchen." },
  it: { nav: "Video", pageTitle: "I nostri video", pageIntro: "Clip reali dei nostri viaggi e delle nostre auto al Cairo (in arabo e in inglese).", seoTitle: "Video Cairo Voyage | Autista privato e SUV al Cairo", play: "Riproduci video", cta: "Prenota su WhatsApp", msg: "Ciao {B}, ho visto i vostri video e vorrei prenotare." }
};
const pickWeekly = (list, today, every) => {
  const live = list.filter(v => v.start <= today);
  if (!live.length) return null;
  const last = live[live.length - 1];
  const days = Math.floor((Date.parse(today) - Date.parse(last.start)) / 864e5);
  const steps = Math.floor(days / (every || 7));
  return live[(live.length - 1 + steps) % live.length];
};

function renderPage(lang, c, page) {
  page = page || "home";
  const sahel = page === "sahel", offersPg = page === "offers", hieroPg = page === "hieroglyphs";
  const pagePath = sahel ? "north-coast/" : offersPg ? "offers/" : hieroPg ? "hieroglyphs/" : "";
  const OU = OFFERS_UI[lang];
  const ar = lang === "ar";
  const L = c.labels[lang], X = c.text[lang], set = c.settings;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const fill = s => String(s).split("{B}").join(brand);
  const wa = text => waLink(set.whatsapp, fill(text));
  const num = n => arDigits(n, lang);
  const arrow = ar ? " ←" : " →";
  const img = (src, alt) => src ? '<img src="' + esc(src) + '"' + smSet(src) + ' alt="' + esc(alt || "") + '" loading="lazy" decoding="async">' : "";
  const heroImg = (src, alt) => src ? '<img src="' + esc(src) + '" alt="' + esc(alt || "") + '" fetchpriority="high">' : "";
  const secHead = s => '<div class="sec-head"><p class="eyebrow">' + esc(s.eyebrow) + '</p><h2>' + md(s.title) + '</h2>' + (s.intro ? '<p>' + esc(s.intro) + '</p>' : '') + '</div>';
  const services = c.services.filter(s => s.visible);
  const NC = c.northcoast, N = NC.text[lang] || NC.text.en;

  const header = () => {
    const logo = '<a class="logo" href="/' + lang + '/" aria-label="' + esc(ar ? set.brand_ar : set.brand_latin) + '">' + rMark() + '<span class="l1">' + esc(ar ? set.brand_ar : set.brand_latin.toUpperCase()) + '</span><span class="l2">' + esc(ar ? set.brand_latin.toUpperCase() : set.brand_ar) + '</span></a>';
    const pre = (sahel || offersPg || hieroPg) ? "/" + lang + "/" : "";
    const sahelLinkText = N.nav;
    const sahelLink = '<a class="nav-sahel" href="/' + lang + '/north-coast/"' + (sahel ? ' aria-current="page"' : '') + '>' + esc(N.nav) + '</a>';
    const offersLink = '<a class="nav-sahel nav-offers" href="/' + lang + '/offers/"' + (offersPg ? ' aria-current="page"' : '') + '>' + esc(OU.nav) + '</a>';
    const guideLink = '<a class="nav-sahel" href="/' + lang + '/guide/">' + esc(GUIDE_UI[lang].title) + '</a>';
    const langs = '<div class="langs" role="group" aria-label="' + ({ ar: "اللغة", fr: "Langue", de: "Sprache", it: "Lingua" }[lang] || "Language") + '">' + LANGS.map(k => '<a class="lang-pick" href="/' + k + '/' + pagePath + '" hreflang="' + k + '" aria-current="' + (k === lang ? "true" : "false") + '">' + LANG_BTN[k] + '</a>').join("") + '</div>';
    /* mobile menu (redesign): brand + close, four tiles, the list, then the languages */
    const tiles = '<div class="nav-tiles"><a class="nav-tile gold" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '"><span class="nt-ic" aria-hidden="true">' + ic("chat") + '</span><b>' + esc(L.whatsapp) + '</b><small>' + esc(lang === "ar" ? "عبر واتساب" : "WhatsApp") + '</small></a>'
      + '<a class="nav-tile" href="/' + lang + '/offers/"><span class="nt-ic" aria-hidden="true">&#9733;</span><b>' + esc(OU.nav) + '</b></a>'
      + '<a class="nav-tile" href="/' + lang + '/guide/"><span class="nt-ic" aria-hidden="true">&#9673;</span><b>' + esc(GUIDE_UI[lang].title) + '</b></a>'
      + '<a class="nav-tile" href="/' + lang + '/north-coast/"><span class="nt-ic" aria-hidden="true">&#8962;</span><b>' + esc(sahelLinkText) + '</b></a></div>';
    const { MM, navM, mmLinks } = menuDrawer(lang, c, pre);
    const navHead = '<div class="nav-head"><span class="nav-brand">' + esc(lang === "ar" ? set.brand_ar : set.brand_latin) + '</span><button class="nav-x" type="button" aria-label="' + esc(L.menu) + '">&#10005;</button></div>';
    const nav = '<nav class="nav" id="nav">' + navHead + tiles + navM + '<div class="nav-list">' + L.nav.map((n, i) => '<a href="' + pre + '#' + NAV_IDS[i] + '">' + esc(n) + '</a>').join("") + ('<a href="/' + lang + '/cairo-layover/">' + esc({ ar: "ترانزيت في القاهرة", en: "Cairo layover", fr: "Escale au Caire", de: "Zwischenstopp Kairo", it: "Scalo al Cairo" }[lang]) + '</a>') + (HIERO_UI[lang] ? '<a href="/' + lang + '/hieroglyphs/">' + esc(HIERO_UI[lang].title.replace(/\*/g, "")) + '</a>' : "") + ('<a href="/' + lang + '/videos/">' + esc(WEEKLY_UI[lang].nav) + '</a>') + guideNavLinks(lang) + '</div><div class="nav-langs">' + langs + '</div></nav>';
    return '<header class="hdr" id="hdr"><div class="wrap">' + logo + '<span class="hdr-clock" id="cairoClock" data-lang="' + (ar ? 'ar-EG' : lang) + '" title="' + esc(V5[lang].cairo) + '" hidden><small>' + esc(V5[lang].cairo) + '</small><b></b></span>' + nav + langs
      + '<a class="btn btn-acc btn-wa-h" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '">' + ic("chat") + esc(L.whatsapp) + '</a>'
      + '<button class="menu-btn" type="button" id="menuBtn" aria-expanded="false" aria-controls="nav" aria-label="' + esc(L.menu) + '"><span class="mb-bars" aria-hidden="true"><i></i><i></i><i></i></span></button></div></header>';
  };

/* hero: the fixed price in one line, under the buttons */
const HERO_PRICE = { ar: "من 80$ · 10 ساعات أو 120 كم · السعر ثابت", en: "From $80 · 10 hours or 120 km · Fixed price", fr: "Dès 80 $ · 10 heures ou 120 km · Prix fixe", de: "Ab 80 $ · 10 Stunden oder 120 km · Festpreis", it: "Da 80 $ · 10 ore o 120 km · Prezzo fisso" };
  const pills = '<div class="hero-pills">' + X.highlights.map((t, i) => '<span>' + ic(TRUST_ICONS[i % 4]) + esc(t) + '</span>').join("") + '</div>';
  const ctas = '<div class="ctas"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '">' + ic("chat") + esc(X.hero.button_1) + '</a><a class="btn btn-ghost" href="#s-services">' + esc(X.hero.button_2) + '</a></div>';
  const heroText = '<div><p class="eyebrow">' + esc(X.hero.eyebrow) + '</p><h1>' + kinetic(md(X.hero.title)) + '</h1><p class="sub">' + esc(X.hero.subtitle) + '</p>' + ctas + '<p class="hero-price">' + esc(HERO_PRICE[lang]) + '</p>' + pills + '</div>';
  /* Arabic hero: light and clean, the car photo up front and a "where to?" picker that opens WhatsApp */
  const W = L.where;
  const whereCard = W ? '<div class="hx-where"><b class="hx-q">' + esc(W.title) + '</b><div class="hx-picks">'
      + W.items.map(([icn, t, msg], i) => '<a class="hx-pick" style="--i:' + i + '" target="_blank" rel="noopener" href="' + wa(L.wa.service.replace("{t}", msg)) + '"><span class="ic">' + ic(icn) + '</span>' + esc(t) + '</a>').join("")
      + '</div><div class="hx-ctas"><a class="btn hx-main" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '">' + ic("chat") + esc(X.hero.button_1) + '</a><a class="btn hx-ghost" href="#s-services">' + esc(X.hero.button_2) + '</a></div><p class="hero-price">' + esc(HERO_PRICE[lang]) + '</p></div>' : '';
  const hero = ar
    ? '<section class="hero-x" id="top"><div class="wrap hx-grid"><div class="hx-text"><p class="eyebrow">' + esc(X.hero.eyebrow) + '</p><h1>' + kinetic(md(X.hero.title)) + '</h1><p class="sub">' + esc(X.hero.subtitle) + '</p></div>'
      + '<div class="hx-media">' + heroImg("/media/car-jetour-t2.webp", "سيارة جيتور T2 مع سائق خاص في القاهرة") + '</div>'
      + whereCard + '<div class="hx-trust">' + X.highlights.map((t, i) => '<span>' + ic(TRUST_ICONS[i % 4]) + esc(t) + '</span>').join("") + '</div></div></section>'
    : '<section class="hero-lt" id="top"><div class="scene">' + (set.hero_image ? heroImg(set.hero_image, X.hero.title.replace(/\*/g, "")) : scene("giza")) + '</div><div class="veil"></div><div class="wrap">' + heroText + '</div></section>';

  /* ---------- home v2 (Dec 2026 redesign): dark luxury hero with a booking bar, then light tourism sections ---------- */
  const V = V2_UI[lang];
  const clients = num(clientsNow(set));
  const cnt = '<b' + clientsAttrs(set) + ' data-plus>' + clients + '+</b>';
  const v2Stats = '<div class="v2-stats"><div>' + cnt + '<span>' + esc(V.clients) + '</span></div><div><b>' + num(25) + '</b><span>' + esc(V.years) + '</span></div><div><b>' + num(15) + '</b><span>' + esc(V.tourism) + '</span></div></div>';
  /* "from $X": the lowest real price of the price table, for the airport and full-day tabs */
  const priceMin = rows => { const ok = (rows || []).map(r => ({ t: r[1], n: parseFloat(String(r[1]).replace(/[^0-9.]/g, "")) })).filter(r => r.n > 0); return ok.length ? ok.sort((a, b) => a.n - b.n)[0].t : ""; };
  const priceHint = () => { const P = (c.prices || {})[lang]; if (!P) return ""; const a = priceMin(P.rows_air), d = priceMin(P.rows_hourly), T = V5[lang];
    return '<p class="v2-price" id="bk-price" hidden data-airport="' + esc(a ? T.from + ' ' + a + ' · ' + T.air : '') + '" data-driver="' + esc(d ? T.from + ' ' + d + ' · ' + T.day + ' (' + (P.h_hourly.split(":").pop() || "").trim() + ')' : '') + '"><b></b><span>' + esc(T.fin) + '</span> <a href="/' + lang + '/prices/">' + esc(P.title) + '</a></p>'; };
  const taNum = v => arDigits(v, lang);
  const v2Bar = () => {
    const B = L.book;
    const tabs = L.bookTabs.filter(([k]) => services.some(s => s.id === k));
    const f = (id, lab, inp, icn) => '<label class="v2-f" for="' + id + '"><span class="v2-fl">' + ic(icn) + esc(lab) + '</span>' + inp + '</label>';
    return '<form class="v2-bar" id="bookForm" aria-label="' + esc(B.title) + '"><div class="v2-tabs" role="group">' + tabs.map(([k, t], i) => '<button type="button" data-bt="' + k + '" aria-pressed="' + (i === 0) + '">' + esc(t) + '</button>').join("") + '</div>'
      + '<select id="bk-svc" class="v2-hide" tabindex="-1" aria-hidden="true">' + services.map(s => '<option value="' + s.id + '">' + esc(s["title_" + lang]) + '</option>').join("") + '</select>'
      + '<div class="v2-fields">'
      + f("bk-from", B.from, '<input id="bk-from" type="text" placeholder="' + esc(B.fromPh) + '">', "pin")
      + f("bk-to", B.to, '<input id="bk-to" type="text" placeholder="' + esc(B.toPh) + '">', "route")
      + f("bk-date", B.date, '<input id="bk-date" type="date">', "cal")
      + f("bk-time", B.time, '<input id="bk-time" type="time" value="09:00">', "clock")
      + f("bk-pax", B.pax, '<select id="bk-pax">' + [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14].map(n => '<option>' + n + '</option>').join("") + '</select>', "user")
      + f("bk-flight", V5[lang].flight, '<input id="bk-flight" type="text" autocomplete="off" placeholder="' + esc(V5[lang].flightPh) + '" data-lab="' + esc(V5[lang].flight) + '">', "plane")
      + '<label class="v2-ret"><input type="checkbox" id="bk-return" data-msg="' + esc(V.retMsg) + '"> ' + esc(V.ret) + '</label>'
      + '<a class="v2-send" id="bk-send" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '">' + ic("chat") + esc(V.send) + '</a></div>'
      + priceHint() + '<p class="v2-note">' + esc(B.note) + '</p></form>';
  };
  /* hero in the light "travel landing" look: copy + clients counter on one side, three framed photo cards on the other */
  const ANKH = '<svg class="v2-ankh" viewBox="0 0 20 32" aria-hidden="true"><ellipse cx="10" cy="7.5" rx="4.8" ry="6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M2.5 15.5h15M10 13.5V30" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';
  const corner = '<span class="v2-corner" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 2.2"/></svg></span>';
  /* route card: the plane lands at the airport, then the black Jetour drives on to the museum, the pyramids and Khan el-Khalili (SVG + SMIL, no script, a few KB) */
  const v2Route = () => {
    const S = V.stops, D = 12;
    const air = "M8 8 C 18 14, 28 30, 38 50", road = "M38 50 C 75 38, 128 42, 150 72 S 162 138, 132 148 S 84 176, 56 164";
    const lab = (x, y, t, a) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (a || "middle") + '">' + esc(t) + '</text>';
    return '<svg class="v2-route" viewBox="2 2 196 192" preserveAspectRatio="xMidYMid meet">'
      + '<path d="' + air + '" class="v2-r-air"/><path d="' + road + '" class="v2-r-road"/>'
      /* airport: tower */
      + '<g class="v2-r-pt" transform="translate(38 50)"><circle r="4.5"/><path d="M-1.5 -14h3v9h-3zM-4 -17h8v3h-8z"/></g>' + lab(38, 27, S[0])
      /* Grand Egyptian Museum: triangular facade */
      + '<g class="v2-r-ic" transform="translate(150 72)"><path d="M-13 6 L-4 -10 L13 6 Z"/><path d="M-8 6v-5M-3 6v-8M2 6v-6M7 6v-3" class="ln"/></g>' + lab(124, 92, S[1])
      /* pyramids */
      + '<g class="v2-r-ic" transform="translate(132 148)"><path d="M-14 6 L-4 -10 L6 6 Z"/><path d="M2 6 L9 -4 L16 6 Z"/></g>' + lab(150, 170, S[2])
      /* Khan el-Khalili: lantern */
      + '<g class="v2-r-ic" transform="translate(56 164)"><path d="M0 -14v3M-4 -11h8l3 5-3 8h-8l-3-8z"/><path d="M-2 2h4v3h-4z"/></g>' + lab(56, 184, S[3])
      /* plane: flies in and lands, then fades */
      + '<g class="v2-r-plane"><g transform="rotate(90)"><path transform="translate(-9 -9) scale(.75)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></g>'
      + '<animateMotion dur="' + D + 's" repeatCount="indefinite" rotate="auto" path="' + air + '" keyPoints="0;1;1" keyTimes="0;.25;1" calcMode="linear"/>'
      + '<animate attributeName="opacity" dur="' + D + 's" repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;.04;.24;.28;1"/></g>'
      /* car: black Jetour seen from above, drives the road */
      + '<g class="v2-r-car" opacity="0"><rect x="-8" y="-4.5" width="16" height="9" rx="2.5"/><rect x="1" y="-3.2" width="3.4" height="6.4" rx="1" class="win"/><rect x="-5.5" y="-3.2" width="2.6" height="6.4" rx="1" class="win"/>'
      + '<animateMotion dur="' + D + 's" repeatCount="indefinite" rotate="auto" path="' + road + '" keyPoints="0;0;1;1" keyTimes="0;.27;.9;1" calcMode="linear"/>'
      + '<animate attributeName="opacity" dur="' + D + 's" repeatCount="indefinite" values="0;0;1;1;0" keyTimes="0;.26;.29;.95;1"/></g>'
      + '</svg>';
  };
  const v2Hero = () => '<section class="v2-hero" id="top"><div class="sky" aria-hidden="true"><i class="sky-sun"></i><i class="sky-moon"></i><span class="sky-stars"></span></div><div class="v2-frame">'
    + '<div class="v2-copy"><p class="v2-eyebrow">' + esc(X.hero.eyebrow) + '</p><h1>' + roadWord(kinetic(md(X.hero.title)), lang) + '</h1><p class="v2-price">' + esc(HERO_PRICE[lang]) + '</p><p class="v2-sub">' + esc(X.hero.subtitle) + '</p>'
    + '<div class="v2-ctas"><a class="v2-btn dark" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '">' + esc(X.hero.button_1) + '</a><a class="v2-btn gold" href="/' + lang + '/book/">' + esc(BOOK_BTN[lang]) + '</a><a class="v2-btn line" href="#s-services">' + esc(X.hero.button_2) + '</a></div>'
    + '<ul class="v2-trust">' + V.terms.map(t => '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>' + esc(t) + '</li>').join("") + '</ul>'
    + '<div class="v2-search" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input id="v2q" type="search" autocomplete="off" placeholder="' + esc(V.searchPh) + '" aria-label="' + esc(V.searchPh) + '" data-empty="' + esc(V.searchWa) + '"><div class="v2-qr" id="v2qr" hidden></div></div>'
    + '<p class="v2-guide-links"><a href="/' + lang + '/guide/">' + ic("list") + esc(GUIDE_HERO[lang][0]) + '</a><a href="/' + lang + '/guide/map/">' + ic("pin") + esc(GUIDE_HERO[lang][1]) + '</a></p>'
    + '<div class="v2-happy"><span class="v2-faces">' + [1, 2, 3].map(i => '<img src="/media/home/client-' + i + '.webp" alt="" width="60" height="60">').join("") + '</span><span>' + cnt + '<small>' + esc(V.clients) + '</small></span>' + (set.tripadvisor_rating ? '<a class="v2-ta-chip" href="#s-reviews"><b>' + taNum(set.tripadvisor_rating) + '</b><span class="v2-ta-dots" aria-hidden="true">●●●●●</span><small>' + esc(V5[lang].ta) + '</small></a>' : '') + '</div>'
    + '</div>'
    + '<div class="v2-cards">'
    + '<a class="v2-card v2-small" target="_blank" rel="noopener" href="' + wa(L.wa.place.replace("{p}", V.gem)) + '">' + img("/media/home/card-jetour-gem.webp", V.gem) + '<video class="v2-loop" muted playsinline loop preload="none" aria-hidden="true" tabindex="-1" data-src="/media/home/hero-car-loop.mp4"></video>' + corner + '</a>'
    + '<div class="v2-map" aria-hidden="true">' + v2Route() + '<span class="v2-map-t">' + esc(V.map) + '</span></div>'
    + '<a class="v2-card v2-big" target="_blank" rel="noopener" href="' + wa(L.wa.place.replace("{p}", V.pyr)) + '">' + '<img src="/media/home/pyramids-card-khafre.webp" alt="' + esc(V.pyr) + '" width="720" height="960" fetchpriority="high">' + '<span class="v2-pill v2-pill-top">' + esc(V.pyr) + '</span>' + corner + '<span class="v2-pill v2-pill-bot">' + esc(V.send) + ' <i>' + (ar ? "&#8598;" : "&#8599;") + '</i></span></a>'
    + '</div></div></section>';
  /* one small line drawing beside each word of the moving strip (same order in every language) */
  const MQ_ICONS = [
    '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13 13l-4.5 2.5L11 11z"/>',
    '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7 10 4.5h4L15.5 7"/><circle cx="12" cy="13.5" r="3.5"/>',
    '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    '<path d="M2.5 12s3.5-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.5 5.5-9.5 5.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/><path d="M8.5 17.2 7 21.5M13.5 17.4l1.5 3.6 3-.8"/>',
    '<path d="M12 2v2.5M10 4.5h4l-.6 2.5h-2.8zM10.6 7l-.9 14h4.6l-.9-14M9.7 21h4.6M8 21h8M10.2 12h3.6M10 16h4"/>',
    '<path d="M1.5 20h21M3.5 20 10 7l6.5 13M13 14l3-4 4.5 10"/>',
    '<path d="M9 21V9h6v12M8 9h8M10 9V6h4v3M12 2.5V6M7.5 21h9M3 4.5l3 1.5M21 4.5l-3 1.5"/>',
    '<path d="M3 11a9 6 0 0 1 18 0zM12 11v9M2 21c2.5-1.5 4.5-1.5 7 0s4.5 1.5 7 0 4.5-1.5 6 0"/>'
  ];
  const v2Marquee = () => { const row = V.words.map((w, i) => '<span class="v2-mq-w"><svg class="v2-mq-ic" viewBox="0 0 24 24" aria-hidden="true">' + (MQ_ICONS[i] || '') + '</svg>' + esc(w) + '</span>' + ANKH).join(""); return '<div class="v2-marquee" aria-hidden="true"><div class="v2-mq-track">' + row + row + '</div></div>'; };
  /* airport band (idea from an airport-transfer site): photo under a deep blue veil, big centered title, white booking card */
  const v2Book = () => { const A = V.air; return '<section class="v2-air" id="s-book"><div class="v2-air-bg">' + img("/media/library/jetour-t2-airport-front.webp", "") + '</div><div class="wrap"><div class="v2-air-head"><h2>' + md(A.title) + '</h2><p>' + esc(A.sub) + '</p></div>' + v2Bar() + '<ul class="v2-terms">' + V.terms.map(t => '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>' + esc(t) + '</li>').join("") + '</ul><p class="v2-terms-more"><a href="/' + lang + '/terms/">' + esc(TERMS_LINK[lang]) + ' ' + arrow + '</a> <a class="v2-terms-link lo-link" href="/' + lang + '/cairo-layover/">✈ ' + esc({ ar: "عندك ترانزيت في القاهرة؟", en: "Layover in Cairo?", fr: "Escale au Caire ?", de: "Zwischenstopp in Kairo?", it: "Scalo al Cairo?" }[lang]) + ' ' + arrow + '</a></p></div></section>'; };
  /* layover card: night sky, a small plane crossing, real photo of our driver at the airport, link to /cairo-layover/ */
  const LOC = {
    ar: { k: "ترانزيت في القاهرة", t: "عندك ترانزيت؟ شوف الأهرامات قبل طيارتك", p: "سواقك يستقبلك في صالة الوصول، يلفّك الأهرامات أو المتحف الكبير، ويرجعك المطار قبل الطيارة بـ3 ساعات.", c: ["حتى 10 ساعات", "من أي مكان في القاهرة", "مياه مجانية"], b: "احسب يومك", f: "من", alt: "سواقنا مع عربيات جيتور في المطار" },
    en: { k: "Cairo layover", t: "Long layover? See the Pyramids before your flight", p: "Your driver meets you at arrivals, takes you to the Pyramids or the Grand Egyptian Museum, and has you back at the airport 3 hours before your flight.", c: ["Up to 10 hours", "Anywhere in Cairo", "Free water"], b: "Plan your layover", f: "from", alt: "Our driver with our Jetour cars at the airport" },
    fr: { k: "Escale au Caire", t: "Longue escale ? Voyez les Pyramides avant votre vol", p: "Votre chauffeur vous attend aux arrivées, vous emmène aux Pyramides ou au Grand Musée égyptien, et vous ramène à l'aéroport 3 heures avant le vol.", c: ["Jusqu'à 10 heures", "Partout au Caire", "Eau offerte"], b: "Planifier mon escale", f: "dès", alt: "Notre chauffeur avec nos Jetour à l'aéroport" },
    de: { k: "Zwischenstopp Kairo", t: "Langer Zwischenstopp? Sehen Sie die Pyramiden vor dem Abflug", p: "Ihr Fahrer holt Sie in der Ankunftshalle ab, fährt Sie zu den Pyramiden oder ins Große Ägyptische Museum und bringt Sie 3 Stunden vor dem Abflug zurück.", c: ["Bis zu 10 Stunden", "Überall in Kairo", "Wasser inklusive"], b: "Zwischenstopp planen", f: "ab", alt: "Unser Fahrer mit unseren Jetour-Autos am Flughafen" },
    it: { k: "Scalo al Cairo", t: "Scalo lungo? Visita le Piramidi prima del volo", p: "Il tuo autista ti aspetta agli arrivi, ti porta alle Piramidi o al Grande Museo Egizio e ti riporta in aeroporto 3 ore prima del volo.", c: ["Fino a 10 ore", "Ovunque al Cairo", "Acqua inclusa"], b: "Pianifica lo scalo", f: "da", alt: "Il nostro autista con le nostre Jetour in aeroporto" }
  };
  const loCard = () => { const T = LOC[lang] || LOC.en; return '<section class="lo-home" id="s-layover"><div class="wrap"><a class="loh" href="/' + lang + '/cairo-layover/"><span class="loh-stars" aria-hidden="true"></span><svg class="loh-path" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 100 C 150 20, 380 10, 620 60"/></svg><span class="loh-plane" aria-hidden="true">✈</span><div class="loh-tx"><span class="loh-k">' + esc(T.k) + '</span><h2>' + esc(T.t) + '</h2><p>' + esc(T.p) + '</p><ul class="loh-c">' + T.c.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul><div class="loh-row"><span class="loh-btn">' + esc(T.b) + ' ' + (ar ? "←" : "→") + '</span><span class="loh-pr">' + esc(T.f) + ' <b>' + (lang === "en" ? "$80" : lang === "ar" ? "80$" : "80 $") + '</b></span></div></div><div class="loh-pic"><img src="/media/library/jetour-cars-airport-driver.webp" srcset="/media/library/jetour-cars-airport-driver-sm.webp 360w, /media/library/jetour-cars-airport-driver.webp 720w" sizes="(max-width:760px) 90vw, 360px" width="720" height="960" alt="' + esc(T.alt) + '" loading="lazy" decoding="async"></div></a></div></section>'; };
  /* fleet showcase (idea from a chauffeur fleet page): a tab per car, one car at a time, big photo, arrows and dots */
  const carShort = n => String(n).split("·").pop().trim();
  /* car photo info (design touch 12-20): seats, bags and the real prices from content/prices.json; shown on hover on desktop, always on phones */
  const carPrice = (rows, f) => { const r = (rows || []).find(x => String(f.name_en).toLowerCase().includes(String(x[0]).toLowerCase())); if (!r) return ""; const v = String(r[1]); return lang === "ar" ? "$" + v.replace(/\D/g, "") : v; };
  const carInfo = f => { const P = (c.prices || {})[lang] || {}, d = carPrice(P.rows_hourly, f), a = carPrice(P.rows_air, f);
    return '<span class="v2-finfo"><span class="v2-fi-spec"><span>' + ic("user") + num(f.seats) + '</span>' + (f.bags != null ? '<span>' + ic("bag") + num(f.bags) + '</span>' : '') + '</span>'
      + (d ? '<span class="v2-fi-pr"><b>' + esc(d) + '</b><small>' + esc((P.headers_hourly || [])[1] || "") + '</small></span>' : '')
      + (a ? '<span class="v2-fi-pr v2-fi-air"><b>' + esc(a) + '</b><small>' + esc((P.headers_air || [])[1] || "") + '</small></span>' : '') + '</span>'; };
  /* luxury touches 12-20: VIP meet & assist with the real welcome reel, and "meet your driver" cards (owner facts only) */
  const VIPT = {
    ar: { k: "استقبال مميز VIP", t: "من باب الطيارة لحد باب العربية", p: "فريقنا يستقبلك جوه مطار القاهرة، يساعدك في التأشيرة والجوازات والشنط، ويمشي معاك لحد العربية. وبره، سواقك بيقابلك بالعربية.", c: ["متابعة على واتساب لحد ما تقابل السواق", "نكلمك على واتساب قبل ما تنزل", "مساعدة في الشنط لحد العربية", "مياه باردة في العربية"], pr: "$30", per: "للفرد", note: "رسوم التأشيرة مش داخلة", b: "احجز الاستقبال المميز", v: "فيديو حقيقي من استقبال ضيوفنا في مطار القاهرة" },
    en: { k: "VIP meet & assist", t: "From the plane door to the car door", p: "Our team meets you inside Cairo Airport, helps with the visa, passports and bags, and walks you to the car. Outside, your driver meets you with the car.", c: ["WhatsApp contact until you meet your driver", "A WhatsApp message before you land", "Help with your bags to the car", "Cold water in the car"], pr: "$30", per: "per person", note: "Visa fee not included", b: "Book VIP meet & assist", v: "Real video of our guests' welcome at Cairo Airport" },
    fr: { k: "Accueil VIP à l'aéroport", t: "De la porte de l'avion à la portière de la voiture", p: "Notre équipe vous accueille dans l'aéroport du Caire, vous aide pour le visa, les passeports et les bagages, puis vous accompagne jusqu'à la voiture. Dehors, votre chauffeur vous retrouve avec la voiture.", c: ["Contact WhatsApp jusqu'à la rencontre avec le chauffeur", "Un message WhatsApp avant l'atterrissage", "Aide avec les bagages jusqu'à la voiture", "De l'eau fraîche dans la voiture"], pr: "30 $", per: "par personne", note: "Frais de visa non inclus", b: "Réserver l'accueil VIP", v: "Vraie vidéo de l'accueil de nos clients à l'aéroport du Caire" },
    de: { k: "VIP-Empfang am Flughafen", t: "Von der Flugzeugtür bis zur Autotür", p: "Unser Team empfängt Sie im Flughafen Kairo, hilft bei Visum, Pässen und Gepäck und begleitet Sie zum Auto. Draußen treffen Sie Ihren Fahrer mit dem Auto.", c: ["WhatsApp-Kontakt, bis Sie Ihren Fahrer treffen", "Eine WhatsApp-Nachricht vor der Landung", "Hilfe mit dem Gepäck bis zum Auto", "Kaltes Wasser im Auto"], pr: "30 $", per: "pro Person", note: "Visagebühr nicht inbegriffen", b: "VIP-Empfang buchen", v: "Echtes Video vom Empfang unserer Gäste am Flughafen Kairo" },
    it: { k: "Accoglienza VIP in aeroporto", t: "Dalla porta dell'aereo alla portiera dell'auto", p: "Il nostro team ti accoglie dentro l'aeroporto del Cairo, ti aiuta con visto, passaporti e bagagli e ti accompagna all'auto. Fuori, l'autista ti raggiunge con l'auto.", c: ["Contatto WhatsApp finché non incontri l'autista", "Un messaggio WhatsApp prima dell'atterraggio", "Aiuto con i bagagli fino all'auto", "Acqua fresca in auto"], pr: "30 $", per: "a persona", note: "Costo del visto non incluso", b: "Prenota l'accoglienza VIP", v: "Video reale dell'accoglienza dei nostri ospiti all'aeroporto del Cairo" }
  };
  const vipSec = () => { const T = VIPT[lang] || VIPT.en, vl = ar ? "ar" : "en";
    return '<section class="vip-sec" id="s-vip"><div class="wrap vip-grid"><div class="vip-phone"><video class="vip-v" muted playsinline loop preload="none" poster="/media/vip/vip-welcome-' + vl + '-poster.webp" data-src="/media/vip/vip-welcome-2-' + vl + '.mp4" width="540" height="960" aria-label="' + esc(T.v) + '"></video></div>'
      + '<div class="vip-tx"><p class="vip-k">' + esc(T.k) + '</p><h2>' + esc(T.t) + '</h2><p>' + esc(T.p) + '</p><ul class="vip-c">' + T.c.map(x => '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>' + esc(x) + '</li>').join("") + '</ul>'
      + '<div class="vip-row"><p class="vip-pr"><b class="gold-num">' + esc(T.pr) + '</b> <span>' + esc(T.per) + '</span><small>' + esc(T.note) + '</small></p><a class="v2-btn gold vip-btn" target="_blank" rel="noopener" href="' + wa(L.wa.service.replace("{t}", T.k)) + '">' + esc(T.b) + '</a></div></div></div></section>'; };
  const DRV = [["هيثم", "Haitham", "x70", "2027"], ["أبو حنين", "Abu Hanin", "x90", "2026"], ["محمد رمضان", "Mohamed Ramadan", "minivan", "2024"]];
  const DRT = {
    ar: { k: "سواقك الخاص", t: "تعرّف على فريق السواقين", p: "قبل رحلتك بيوصلك كارت فيه اسم السواق وعربيته، عشان تعرف مين هيستقبلك.", m: "موديل", s: "بيعرف القاهرة ومصر كويس" },
    en: { k: "Your private driver", t: "Meet our drivers", p: "Before your trip you get a card with your driver's name and car, so you know who will meet you.", m: "model", s: "Knows Cairo and Egypt well" },
    fr: { k: "Votre chauffeur privé", t: "Nos chauffeurs", p: "Avant le voyage, vous recevez une carte avec le nom de votre chauffeur et sa voiture, pour savoir qui vous accueille.", m: "modèle", s: "Connaît bien Le Caire et l'Égypte" },
    de: { k: "Ihr Privatfahrer", t: "Unsere Fahrer", p: "Vor der Reise erhalten Sie eine Karte mit dem Namen Ihres Fahrers und seinem Auto, damit Sie wissen, wer Sie abholt.", m: "Modell", s: "Kennt Kairo und Ägypten gut" },
    it: { k: "Il tuo autista privato", t: "I nostri autisti", p: "Prima del viaggio ricevi una scheda con il nome dell'autista e la sua auto, così sai chi ti accoglierà.", m: "modello", s: "Conosce bene il Cairo e l'Egitto" }
  };
  const driversSec = () => { const T = DRT[lang] || DRT.en;
    return '<section class="drv-sec sec" id="s-drivers"><div class="wrap"><div class="sec-head"><p class="eyebrow">' + esc(T.k) + '</p><h2>' + esc(T.t) + '</h2><p>' + esc(T.p) + '</p></div><div class="drv-grid">'
      + DRV.map(([na, nl, id, yr]) => { const f = c.fleet.find(x => x.id === id); if (!f) return ""; const n = ar ? na : nl;
        return '<article class="drv-card"><div class="drv-pic">' + img(f.image, carShort(f["name_" + lang])) + '</div><div class="drv-body"><span class="drv-av" aria-hidden="true">' + esc(n.replace(/^(أبو|Abu) /, "").charAt(0)) + '</span><h3>' + esc(n) + '</h3><p class="drv-car">' + esc(carShort(f["name_" + lang]).split(",")[0].replace(/ موديل \d+/, "")) + ' · ' + esc(T.m) + ' ' + num(yr) + '</p><p class="drv-s">' + esc(T.s) + '</p></div></article>'; }).join("")
      + '</div></div></section>'; };
  const v2Fleet = () => '<section class="v2-fleet sec dark-band" id="s-fleet"><div class="wrap">' + secHead(X.sections.fleet)
    + '<div class="v2-ftabs" role="tablist">' + c.fleet.map((f, i) => '<button type="button" role="tab" data-car="' + i + '" aria-selected="' + (i === 0) + '">' + esc(carShort(f["name_" + lang])) + '</button>').join("") + '</div>'
    + '<div class="v2-fstage">' + c.fleet.map((f, i) => '<article class="v2-fcar" data-car="' + i + '"' + (i ? ' hidden' : '') + '><div class="v2-fpic"><button type="button" class="v2-farr prev" aria-label="&lsaquo;">' + "&lsaquo;" + '</button><span class="v2-fframe">' + img(f.image, f["name_" + lang]) + carInfo(f) + '</span><button type="button" class="v2-farr next" aria-label="&rsaquo;">' + "&rsaquo;" + '</button><p class="v2-fcap">' + esc(carShort(f["name_" + lang])) + '</p></div>'
      + '<div class="v2-ftx"><p class="eyebrow">' + esc(String(f["name_" + lang]).split("·")[0].trim()) + '</p><h3>' + esc(carShort(f["name_" + lang])) + '</h3><p>' + esc(f["desc_" + lang]) + '</p><div class="v2-fspec"><span>' + ic("user") + num(f.seats) + ' ' + esc(L.seats) + '</span>' + (f.bags != null ? '<span>' + ic("bag") + num(f.bags) + ' ' + esc(L.bags) + '</span>' : '') + '</div><a class="v2-fbook" target="_blank" rel="noopener" href="' + wa(L.wa.service.replace("{t}", f["name_" + lang])) + '">' + esc(V.book) + '</a></div></article>').join("") + '</div>'
    + '<div class="v2-fdots">' + c.fleet.map((f, i) => '<i data-car="' + i + '"' + (i ? '' : ' class="on"') + '></i>').join("") + '</div></div></section>';
  const V2_CITY_IMG = { cairo: "/media/home/mosaic-cairo.webp", alex: "/media/home/mosaic-alex.webp", sahel: "/media/home/mosaic-sahel.webp", egypt: "/media/home/mosaic-egypt.webp" };
  const v2Places = () => '<section class="v2-places sec" id="s-cities"><div class="wrap"><div class="v2-head"><div>' + '<p class="eyebrow">' + esc(X.sections.cities.eyebrow) + '</p><h2>' + md(X.sections.cities.title) + '</h2></div><p>' + esc(X.sections.cities.intro || "") + '</p></div>'
    + '<div class="v2-mosaic">' + X.cities.map((ct, i) => '<a class="v2-pc v2-pc' + i + '" ' + (ct.id === "sahel" ? 'href="/' + lang + '/north-coast/"' : 'target="_blank" rel="noopener" href="' + wa(L.wa.place.replace("{p}", ct.name)) + '"') + '>' + img(V2_CITY_IMG[ct.id] || (set.city_images || {})[ct.id], ct.name) + '<span class="v2-pc-tx"><b>' + esc(ct.name) + '</b><small>' + esc((ct.chips || []).slice(0, 3).join(" · ")) + '</small></span><span class="v2-pc-go" aria-hidden="true">' + (ar ? "&#8598;" : "&#8599;") + '</span></a>').join("")
    + '</div></div></section>';
  const v2Reviews = () => { const vids = (c.reviews || []).slice(0, 4); return '<section class="v2-rev sec"><div class="wrap v2-rev-grid"><div class="v2-rev-count">' + cnt + '<span>' + esc(V.clients) + '</span><h2>' + esc(V.revTitle) + '</h2><p>' + esc(V.revText) + '</p><a class="v2-btn gold" href="/' + lang + '/reviews/">' + esc(V.revAll) + arrow + '</a></div>'
    + '<div class="v2-rev-vids">' + vids.map(r => '<a class="v2-vid" href="/' + lang + '/reviews/"><img src="/media/reviews/' + esc(r.video) + '-poster.webp" alt="' + esc((r.title && (r.title[lang] || r.title.en)) || V.revTitle) + '" loading="lazy"><span class="v2-play" aria-hidden="true">&#9654;</span></a>').join("") + '</div></div></section>'; };

  /* TripAdvisor: real rating + short excerpts (shown translated, with a link to the originals) */
  const TAH = { ar: ["تقييمنا على تريب أدفايزر", "من ٥", "تقييم على الموقع", "مقتطفات من تقييمات عملائنا على TripAdvisor وGoogle وX، والمترجم منها مُشار إليه. اقرأ تقييمات TripAdvisor كاملة على الموقع.", "اقرأ كل التقييمات"],
    en: ["Rated on TripAdvisor", "out of 5", "reviews", "Short excerpts from client reviews on TripAdvisor, Google and X, some translated. Read the full TripAdvisor reviews there.", "Read all reviews"],
    fr: ["Notre note sur TripAdvisor", "sur 5", "avis", "Extraits d'avis clients sur TripAdvisor, Google et X, traduits. Lisez les avis TripAdvisor complets sur le site.", "Lire tous les avis"],
    de: ["Unsere Bewertung auf TripAdvisor", "von 5", "Bewertungen", "Kurze Auszüge aus Kundenbewertungen auf TripAdvisor, Google und X, übersetzt. Die vollständigen TripAdvisor-Bewertungen finden Sie dort.", "Alle Bewertungen lesen"],
    it: ["La nostra valutazione su TripAdvisor", "su 5", "recensioni", "Brevi estratti di recensioni su TripAdvisor, Google e X, tradotti. Leggi le recensioni TripAdvisor complete sul sito.", "Leggi tutte le recensioni"] }[lang];
  const taDate = ym => { try { return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : lang, { month: "long", year: "numeric" }).format(new Date(ym + "-15")); } catch (e) { return ym; } };
  const v2TA = () => { const list = c.tripadvisor || []; if (!list.length || !set.tripadvisor_url) return "";
    const vids = (c.reviews || []).slice(0, 4);
    return '<section class="v2-ta sec" id="s-reviews"><div class="wrap"><div class="v2-ta-head"><div class="v2-ta-score"><b>' + taNum(set.tripadvisor_rating) + '</b><span class="v2-ta-dots" aria-hidden="true">●●●●●</span><small>' + esc(TAH[1]) + '</small><small>' + taNum(set.tripadvisor_count) + ' ' + esc(TAH[2]) + '</small></div><div><p class="eyebrow">' + esc(TAH[0]) + '</p><h2>' + esc(V5[lang].revT) + '</h2><p>' + esc(TAH[3]) + '</p></div><a class="v2-btn gold" target="_blank" rel="noopener" href="' + esc(set.tripadvisor_url) + '">' + esc(TAH[4]) + arrow + '</a></div>'
      + (() => { const card = (r, i, dup) => '<figure class="mq-card"' + (dup ? ' aria-hidden="true"' : '') + ' style="--h:' + (i * 47 % 360) + '"><div class="mq-top"><span class="mq-av" aria-hidden="true">' + esc(String(r.n).trim().charAt(0).toUpperCase()) + '</span><figcaption><b>' + esc(r.n) + '</b><small>' + (r.loc ? esc(r.loc[lang] || r.loc.en) + ' · ' : '') + esc(taDate(r.d)) + ' · <span class="mq-src">' + ({ x: "X", google: "Google" }[r.src] || "TripAdvisor") + '</span></small></figcaption><span class="v2-ta-dots" aria-hidden="true">●●●●●</span></div><blockquote>' + esc(r.t[lang] || r.t.en) + '</blockquote></figure>';
        return '<div class="mq" dir="ltr"><div class="mq-track" style="--n:' + list.length + '">' + list.map((r, i) => card(r, i, false)).join("") + list.map((r, i) => card(r, i, true)).join("") + '</div></div>'; })()
      + (vids.length ? '<div class="v2-ta-vids"><p class="v2-ta-vh">' + esc(V5[lang].vids) + '</p><div class="v2-rev-vids">' + vids.map(r => '<a class="v2-vid" href="/' + lang + '/reviews/"><img src="/media/reviews/' + esc(r.video) + '-poster.webp" alt="' + esc((r.title && (r.title[lang] || r.title.en)) || V.revTitle) + '" loading="lazy"><span class="v2-play" aria-hidden="true">&#9654;</span></a>').join("") + '</div><a class="v2-ta-all" href="/' + lang + '/reviews/">' + esc(V.revAll) + ' ' + arrow + '</a></div>' : '')
      + '</div></section>'; };

  const explore = () => {
    const visCount = id => id === "tours" ? c.tours.filter(t => t.visible).length : (c.places[id] || []).filter(p => p.visible).length;
    const cats = X.categories.filter(cat => visCount(cat.id) > 0).map(cat => '<button type="button" class="ex-cat" data-cat="' + cat.id + '" aria-expanded="false" aria-pressed="false"><span class="ic">' + ic(CAT_ICONS[cat.id] || "pin") + '</span><b>' + esc(cat.name) + '</b><small>' + esc(arCount(visCount(cat.id), lang, L.explore.count, AR_PLACES).replace("{n}", num(visCount(cat.id)))) + '</small><i class="chev" aria-hidden="true"></i></button>').join("");
    return '<section class="sec" id="s-explore"><div class="wrap">' + secHead(X.sections.explore) + '<div class="ex-cats" id="exCats" role="group">' + cats + '<div class="ex-panel" id="exPanel" hidden></div></div><div id="exTray"></div></div></section>';
  };

  const booking = () => {
    const B = L.book;
    const f = (id, lab, inp) => '<div class="fld"><label for="' + id + '">' + esc(lab) + '</label>' + inp + '</div>';
    const opts = services.map(s => '<option value="' + s.id + '">' + esc(s["title_" + lang]) + '</option>').join("");
    return '<section class="bk-sec" id="s-book"><div class="wrap"><details class="bookbox" id="bookBox"><summary><span class="bk-ic">' + ic("car") + '</span><span class="bk-t"><b>' + esc(B.title) + '</b><small>' + esc(B.note) + '</small></span><span class="bk-chev" aria-hidden="true"></span></summary>'
      + '<form class="book-ar" id="bookForm"><div class="bk-tabs" role="group">' + L.bookTabs.filter(([k]) => services.some(s => s.id === k)).map(([k, t], i) => '<button type="button" data-bt="' + k + '" aria-pressed="' + (i === 0) + '">' + esc(t) + '</button>').join("") + '</div><div class="fields">'
      + f("bk-svc", B.svc, '<select id="bk-svc">' + opts + '</select>')
      + f("bk-from", B.from, '<input id="bk-from" type="text" placeholder="' + esc(B.fromPh) + '">')
      + f("bk-to", B.to, '<input id="bk-to" type="text" placeholder="' + esc(B.toPh) + '">')
      + f("bk-name", B.name, '<input id="bk-name" type="text" placeholder="' + esc(B.namePh) + '">')
      + f("bk-date", B.date, '<input id="bk-date" type="date">')
      + f("bk-time", B.time, '<input id="bk-time" type="time" value="09:00">')
      + f("bk-pax", B.pax, '<select id="bk-pax">' + [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14].map(n => '<option>' + n + '</option>').join("") + '</select>')
      + '<div class="fld" style="align-self:end"><a class="btn btn-acc" id="bk-send" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '">' + ic("chat") + esc(B.send) + '</a></div></div></form></details></div></section>';
  };

  const weeklyList = (lang === "ar" || lang === "en") ? ((c.weekly || {}).videos || []).filter(v => v.visible !== false && v.lang === lang && v.start && v.video).sort((a, b) => a.start < b.start ? -1 : 1) : [];
  const weeklyNow = pickWeekly(weeklyList, cairoToday(), (c.weekly || {}).interval_days);
  const planSec = () => {
    const P = PLAN_UI[lang]; if (!P) return "";
    const li = PLAN_LANGS.indexOf(lang);
    const pr = (((c.prices || {})[lang] || {}).rows_hourly || []).map(r => parseInt(String(r[1]).replace(/\D/g, ""), 10)).filter(n => n > 0);
    const from = pr.length ? Math.min.apply(null, pr) : 80;
    const stops = PLAN_STOPS.map(s => ({ id: s.id, x: s.x, y: s.y, h: s.h, up: s.up, n: s.n[li] }));
    const ui = { plan: P.plan, empty: P.empty, total: P.total, hr: P.hr, hrs: P.hrs, fits: P.fits, over: P.over, remove: P.remove, msg: P.msg, time: P.time, wa: waLink(set.whatsapp, "") };
    return '<section class="sec pl-sec" id="s-plan" data-stops="' + esc(JSON.stringify(stops)) + '" data-ui="' + esc(JSON.stringify(ui)) + '"><div class="wrap">' + secHead({ eyebrow: P.eyebrow, title: P.head, intro: P.intro })
      + '<div class="pl-box"><div class="pl-map"><svg class="pl-bg" viewBox="0 0 600 420" preserveAspectRatio="none" aria-hidden="true">'
      + '<defs><linearGradient id="plg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4F3FF"/><stop offset="1" stop-color="#FFE6EF"/></linearGradient></defs>'
      + '<rect width="600" height="420" fill="url(#plg)"/><path d="M0 300 Q60 250 120 240 L210 228" class="pl-desert"/>'
      + '<path class="pl-nile" d="M286 -10 C270 60 300 100 284 150 C270 200 318 230 306 280 C296 330 320 380 312 430"/>'
      + '<ellipse cx="282" cy="132" rx="9" ry="30" class="pl-isle"/><text x="320" y="410" class="pl-nl">' + esc(P.nile) + '</text>'
      + '<path class="pl-road" d="M548 62 L452 176 L352 158 L262 112 M352 158 L300 214 L168 214 L100 276 M432 270 L338 290 L372 340 M452 176 L506 236 L432 270 M100 276 L150 372"/>'
      + '<polyline class="pl-route" points=""/></svg>'
      + '<svg class="pl-car" viewBox="0 0 200 110" aria-hidden="true"><path d="M18 70 Q16 50 34 46 L58 22 Q64 16 74 16 H140 Q150 16 156 24 L176 46 Q190 50 190 66 V80 Q190 86 184 86 H24 Q18 86 18 80Z" fill="#F48FB8" stroke="#1F2A44" stroke-width="6"/><path d="M66 26 H104 V46 H50Z M112 26 H140 Q146 26 150 32 L162 46 H112Z" fill="#DDF0FF" stroke="#1F2A44" stroke-width="5"/><circle cx="56" cy="86" r="17" fill="#1F2A44"/><circle cx="148" cy="86" r="17" fill="#1F2A44"/></svg>'
      + stops.map(s => '<button type="button" class="pl-pin' + (s.up ? ' up' : '') + '" data-id="' + s.id + '" aria-pressed="false" style="left:' + (s.x / 6).toFixed(2) + '%;top:' + (s.y / 4.2).toFixed(2) + '%"><span class="pl-dot"></span><span class="pl-lb">' + esc(s.n) + '</span></button>').join("")
      + '</div><div class="pl-panel"><h3>' + esc(P.plan) + '</h3><ol class="pl-list"><li class="pl-empty">' + esc(P.empty) + '</li></ol>'
      + '<div class="pl-sum" hidden><span class="pl-t"></span><span class="pl-fit"></span></div>'
      + '<p class="pl-price">' + esc(P.price.replace("{p}", from)) + '</p>'
      + '<a class="pl-send" href="' + waLink(set.whatsapp, P.msg) + '" target="_blank" rel="noopener" aria-disabled="true">' + ic("chat") + esc(P.send) + '</a>'
      + '<button type="button" class="pl-reset">' + esc(P.reset) + '</button><p class="pl-note">' + esc(P.note) + '</p></div></div></div></section>';
  };
  const hieroSec = () => { const H = HIERO_UI[lang]; if (!H) return "";
    return '<section class="sec hg-sec" id="s-hiero"><div class="wrap">' + secHead({ eyebrow: H.eyebrow, title: H.title, intro: H.intro }).replace("<h2>", "<h1>").replace("</h2>", "</h1>")   /* this tool is the page's main heading on /<lang>/hieroglyphs/ */
      + '<div class="hg-box"><label class="hg-in"><span class="sr-only">' + esc(H.ph) + '</span><input type="text" maxlength="18" autocomplete="off" spellcheck="false" placeholder="' + esc(H.ph) + '" value="' + esc(H.def) + '"></label>'
      + '<div class="hg-cart" aria-live="polite"><div class="hg-glyphs" lang="egy"></div><p class="hg-name"></p></div>'
      + '<button type="button" class="hg-save">' + esc(H.save) + '</button><p class="hg-note">' + esc(H.note) + '</p></div></div></section>'; };
  /* home keeps a small card; the name tool itself lives on /<lang>/hieroglyphs/ (lighter home page) */
  const hieroCard = () => { const H = HIERO_UI[lang]; if (!H) return "";
    return '<section class="hg-home"><div class="wrap"><a class="hg-card" href="/' + lang + '/hieroglyphs/"><span class="hg-card-k">' + esc(H.eyebrow) + '</span><b>' + md(H.title) + '</b><span class="hg-card-go">' + esc(H.go) + ' ' + (ar ? "←" : "→") + '</span></a></div></section>'; };
  const weeklySec = () => {
    if (!weeklyNow) return "";
    const W = WEEKLY_UI[lang], v = weeklyNow;
    const list = weeklyList.map(x => ({ s: x.start, t: x.title, d: x.description, v: x.video, p: x.poster }));
    return '<section class="sec v2-wv" id="s-video" data-every="' + ((c.weekly || {}).interval_days || 7) + '" data-list="' + esc(JSON.stringify(list)) + '"><div class="wrap">'
      + '<div class="sec-head"><p class="eyebrow">' + esc(W.eyebrow) + '</p><h2>' + esc(W.head) + '</h2></div>'
      + '<div class="wv-panel"><div class="wv-media"><a class="wv-play" href="' + esc(v.video) + '" aria-label="' + esc(W.play) + '"><img src="' + esc(v.poster) + '" alt="' + esc(v.title) + '" width="540" height="960" loading="lazy" decoding="async"><span class="wv-btn" aria-hidden="true"></span></a></div>'
      + '<div class="wv-text"><span class="wv-tag">' + esc(W.tag) + '</span><h3 class="wv-title">' + esc(v.title) + '</h3><p class="wv-desc">' + esc(v.description) + '</p>'
      + '<ul class="wv-pts">' + W.pts.map(t => '<li>' + esc(t) + '</li>').join("") + '</ul>'
      + '<a class="v2-btn gold" target="_blank" rel="noopener" href="' + wa(W.msg) + '">' + ic("chat") + esc(W.cta) + '</a> <a class="wv-all" href="/' + lang + '/videos/">' + esc(W.all) + (ar ? ' &larr;' : ' &rarr;') + '</a></div></div></div></section>';
  };
  const servicesSec = () => '<section class="sec" id="s-services"><div class="wrap">' + secHead(X.sections.services) + '<div class="svc-cards">'
    + services.map(s => '<article class="svc-card' + (s.id === "yourday" ? " feat pk" : "") + '">' + (s.id === "yourday" ? '<span class="blob b1" aria-hidden="true"></span><span class="blob b2" aria-hidden="true"></span>' : '') + '<div class="svc-ph"><img src="' + ({ yourday: "/media/cards/car-jetour-t2.webp", driver: "/media/cards/car-geely-okavango.webp", airport: "/media/cards/car-hyundai-h1.webp", tours: "/media/cards/tour-giza-pyramids-night.webp", intercity: "/media/cards/tour-alexandria-qaitbay.webp" }[s.id] || "/media/hero-jetour-black.webp") + '" alt="" loading="lazy">' + (s.id === "yourday" ? '<div class="road" aria-hidden="true"></div><svg class="pk-car" aria-hidden="true" viewBox="0 0 200 110"><path d="M18 70 Q16 50 34 46 L58 22 Q64 16 74 16 H140 Q150 16 156 24 L176 46 Q190 50 190 66 V80 Q190 86 184 86 H24 Q18 86 18 80Z" fill="#F48FB8" stroke="#1F2A44" stroke-width="5"/><path d="M66 26 H104 V46 H50Z M112 26 H140 Q146 26 150 32 L162 46 H112Z" fill="#DDF0FF" stroke="#1F2A44" stroke-width="4"/><circle cx="56" cy="86" r="17" fill="#1F2A44"/><circle cx="148" cy="86" r="17" fill="#1F2A44"/></svg>' : '') + '</div><div class="ic">' + ic(SVC_ICONS[s.id] || "car") + '</div><h3>' + esc(s["title_" + lang]) + '</h3><p>' + esc(s["desc_" + lang]) + '</p><ul>' + (s["points_" + lang] || []).map(p => '<li>' + esc(p) + '</li>').join("") + '</ul>' + (s.id === "driver" ? '<a class="svc-more" href="/' + lang + '/private-driver-cairo/">' + DRIVER_LINK[lang] + '</a>' : '') + '<a class="go" target="_blank" rel="noopener" href="' + wa(L.wa.service.replace("{t}", s["title_" + lang])) + '">' + esc(L.serviceLink) + arrow + '</a></article>').join("")
    + '</div></div></section>';

  const cities = () => '<section class="sec dark-band" id="s-cities"><div class="wrap">' + secHead(X.sections.cities) + '<div class="cities">'
    + X.cities.map(ct => '<article class="city"><div class="pic">' + ((set.city_images || {})[ct.id] ? img(set.city_images[ct.id], ct.name) : scene(CITY_SCENES[ct.id] || "road")) + '</div><div class="tx"><h3>' + esc(ct.name) + '</h3><p>' + esc(ct.description) + '</p><div class="chips">' + (ct.chips || []).map(x => '<span>' + esc(x) + '</span>').join("") + '</div>' + (ct.id === "sahel" ? '<a class="city-more" href="/' + lang + '/north-coast/">' + esc(N.more) + arrow + '</a>' : '') + '</div></article>').join("")
    + '</div></div></section>';

  const fleet = () => '<section class="sec" id="s-fleet"><div class="wrap">' + secHead(X.sections.fleet) + '<div class="fleet">'
    + c.fleet.map(f => '<article class="car"><div class="shot">' + (f.image ? img(f.image, f["name_" + lang]) : skyline() + '<div class="cv">' + carSvg(f.id) + '</div>') + '</div><div class="ct"><h3>' + esc(f["name_" + lang]) + '</h3><div class="spec"><span>' + ic("user") + num(f.seats) + ' ' + esc(L.seats) + '</span>' + (f.bags != null ? '<span>' + ic("bag") + num(f.bags) + ' ' + esc(L.bags) + '</span>' : '') + '</div><p>' + esc(f["desc_" + lang]) + '</p></div></article>').join("")
    + '</div></div></section>';

  const steps = () => '<section class="sec dark-band" id="s-steps"><div class="wrap">' + secHead(X.sections.steps) + '<div class="steps">'
    + X.steps.map((s, i) => '<div class="step"><span class="n">' + num(i + 1) + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.description) + '</p></div>').join("")
    + '</div></div></section>';

  /* one section instead of two: the three steps, then the promises as a compact list (same copy) */
  const stepsAndPromises = () => '<section class="sec dark-band" id="s-steps"><div class="wrap">' + secHead(X.sections.steps) + '<div class="steps">'
    + X.steps.map((s, i) => '<div class="step"><span class="n">' + num(i + 1) + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.description) + '</p></div>').join("")
    + '</div><div class="sp-promises"><h3 class="sp-h">' + esc(X.sections.promises.title) + '</h3><div class="prom">'
    + X.promises.map((p, i) => '<div class="pr">' + ic(PROM_ICONS[i % PROM_ICONS.length]) + '<div><h3>' + esc(p.title) + '</h3><p>' + esc(p.description) + '</p></div></div>').join("")
    + '</div></div></div></section>';
  const promises = () => '<section class="sec" id="s-promise"><div class="wrap">' + secHead(X.sections.promises) + '<div class="prom">'
    + X.promises.map((p, i) => '<div class="pr">' + ic(PROM_ICONS[i % PROM_ICONS.length]) + '<div><h3>' + esc(p.title) + '</h3><p>' + esc(p.description) + '</p></div></div>').join("")
    + '</div></div></section>';

  /* FAQ: when the questions carry a group, show one tab per group and only that group's questions (each one closed until tapped) */
  const FAQ_G = { ar: { book: "الحجز والخدمات", air: "المطار", cars: "السيارات والمدة", pay: "الأسعار والدفع" }, en: { book: "Booking", air: "Airport", cars: "Cars & hours", pay: "Prices & payment" }, fr: { book: "Réservation", air: "Aéroport", cars: "Voitures & durée", pay: "Prix & paiement" }, de: { book: "Buchung", air: "Flughafen", cars: "Autos & Dauer", pay: "Preise & Zahlung" }, it: { book: "Prenotazione", air: "Aeroporto", cars: "Auto e durata", pay: "Prezzi e pagamento" } }[lang];
  const faq = (head, list) => { const items = list || X.faq; const groups = [...new Set(items.map(f => f.group).filter(g => FAQ_G[g]))];
    const tabs = groups.length > 1 ? '<div class="faq-tabs" role="tablist">' + groups.map((g, i) => '<button type="button" role="tab" data-g="' + g + '" aria-selected="' + (i === 0) + '">' + esc(FAQ_G[g]) + '</button>').join("") + '</div>' : '';
    return '<section class="sec" id="s-faq" style="padding-top:0"><div class="wrap faq-grid">' + secHead(head || X.sections.faq) + '<div class="faq-box">' + tabs + '<div class="faq">'
    + items.map((f, i) => '<details' + (tabs ? ' data-g="' + esc(f.group || groups[0]) + '"' + ((f.group || groups[0]) !== groups[0] ? ' hidden' : '') : (i === 0 ? " open" : "")) + '><summary>' + esc(f.question) + '</summary><p>' + esc(f.answer) + '</p></details>').join("")
    + '</div></div></div></section>'; };

  const contact = () => {
    const C = L.contact, phone = prettyPhone(set.whatsapp);
    return '<section class="sec dark-band contact" id="s-contact"><div class="wrap">' + secHead(X.sections.contact) + '<div class="grid">'
      + '<div class="cbox"><span class="k">' + esc(C.wa) + '</span><span class="v">' + esc(phone) + '</span><div class="acts"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '">' + ic("chat") + esc(C.open) + '</a><button class="btn btn-ghost" type="button" data-copy="' + esc(phone) + '">' + ic("copy") + '<span>' + esc(C.copy) + '</span></button></div></div>'
      + '<div class="cbox"><span class="k">' + esc(C.email) + '</span><span class="v">' + esc(set.email) + '</span><div class="acts"><a class="btn btn-ghost" href="mailto:' + esc(set.email) + '">' + ic("mail") + esc(C.mail) + '</a><button class="btn btn-ghost" type="button" data-copy="' + esc(set.email) + '">' + ic("copy") + '<span>' + esc(C.copy) + '</span></button></div></div>'
      + '</div>' + (set.maps_url ? '<p class="map-row">' + mapLink(set, lang, "btn btn-ghost map-btn") + '</p>' : '') + '</div></section>';
  };

  const footer = () => '<footer class="foot"><div class="wrap">' + seal(lang) + '<span class="logo">' + rMark() + '<span class="l1">' + esc(ar ? set.brand_ar : set.brand_latin.toUpperCase()) + '</span></span><span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '. ' + esc(X.footer) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + '<a class="fab" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '" aria-label="WhatsApp">' + ic("chat") + '<span>' + esc(L.whatsapp) + '</span></a>';

  const ncPromo = () => { const P = N.promo; return '<section class="nc-promo" id="s-north-coast"><div class="wrap"><a class="nc-card" href="/' + lang + '/north-coast/"><div class="nc-pic">' + (NC.hero_image ? '<img src="' + esc(NC.hero_image) + '" alt="' + esc(N.nav) + '" loading="lazy">' : scene("sahel")) + '</div><div class="nc-tx"><p class="eyebrow">' + esc(P.eyebrow) + '</p><h2>' + md(P.title) + '</h2><p>' + esc(P.text) + '</p><div class="hero-pills">' + P.chips.map((t, i) => '<span>' + ic(["car", "clock", "fork", "music"][i % 4]) + esc(t) + '</span>').join("") + '</div><span class="btn btn-acc">' + ic("wave") + esc(P.button) + arrow + '</span></div></a></div></section>'; };
  /* ---------- North Coast page ---------- */
  const ZN = z => ar ? z.name_ar : z.name_en;
  const ncPlaces = Object.fromEntries(Object.entries(NC.places).map(([k, list]) => [k, list.filter(p => p.visible).map(p => ({ n: ar ? p.name_ar : p.name_en, a: ar ? "" : p.name_ar, area: ar ? p.area_ar : p.area_en, g: p.zone, t: "", img: p.image || "", d: p["desc_" + lang] || "" }))]));
  const sHero = () => '<section class="hero-lt hero-nc" id="top"><div class="scene">' + (NC.hero_image ? '<img src="' + esc(NC.hero_image) + '" alt="' + esc(N.hero.eyebrow) + '">' : scene("sahel")) + '</div><div class="veil"></div><div class="wrap"><div><p class="eyebrow">' + esc(N.hero.eyebrow) + '</p><h1>' + kinetic(md(N.hero.title)) + '</h1><p class="sub">' + esc(N.hero.subtitle) + '</p>'
    + '<div class="ctas"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(SAHEL_WA[lang].hello) + '">' + ic("chat") + esc(N.hero.button_1) + '</a><a class="btn btn-ghost" href="#s-calc">' + esc(N.hero.button_2) + '</a></div>'
    + '<div class="hero-pills">' + N.highlights.map((t, i) => '<span>' + ic(["car", "route", "pin", "tag"][i % 4]) + esc(t) + '</span>').join("") + '</div></div></div></section>';
  const SICON = { day: "wheel", transfer: "route", airport: "plane", family: "user", night: "music" };
  const sServices = () => '<section class="sec" id="s-services"><div class="wrap">' + secHead(N.services) + '<div class="svc-cards">'
    + N.services.items.map(s => '<article class="svc-card' + (s.id === "day" ? " feat" : "") + '"><div class="ic">' + ic(SICON[s.id] || "car") + '</div><h3>' + esc(s.title) + '</h3><p>' + esc(s.desc) + '</p><ul>' + s.points.map(p => '<li>' + esc(p) + '</li>').join("") + '</ul><a class="go" target="_blank" rel="noopener" href="' + wa(L.wa.service.replace("{t}", s.title)) + '">' + esc(L.serviceLink) + arrow + '</a></article>').join("")
    + '</div></div></section>';
  const sCalc = () => { const K = N.calc; return '<section class="sec dark-band" id="s-calc"><div class="wrap calc-wrap">' + secHead(K) + '<form class="calc" onsubmit="return false">'
    + '<div class="fld"><label for="calc-from">' + esc(K.from_) + '</label><select id="calc-from">' + Object.entries(K.origins).map(([k, v]) => '<option value="' + k + '">' + esc(v) + '</option>').join("") + '</select></div>'
    + '<div class="fld"><label for="calc-to">' + esc(K.to) + '</label><select id="calc-to">' + NC.zones.map(z => '<option value="' + z.id + '">' + esc(ZN(z)) + '</option>').join("") + '</select></div>'
    + '<p class="calc-out" id="calc-out" aria-live="polite"></p><a class="btn btn-acc" id="calc-send" target="_blank" rel="noopener" href="' + wa(SAHEL_WA[lang].hello) + '">' + ic("chat") + esc(K.send) + '</a></form></div></section>'; };
  const fmtH = h => { const H = Math.floor(h), M = Math.round((h - H) * 60); return (H ? (ar && H < 3 ? ["", "ساعة", "ساعتين"][H] : num(H) + " " + (H > 1 && H < 11 ? N.calc.hours : N.calc.hour)) : "") + (M ? (H ? CALC_AND[lang] : "") + num(M) + " " + CALC_MIN[lang] : ""); };
  const sCoast = () => '<section class="sec" id="s-coast"><div class="wrap">' + secHead(N.coast) + '<ol class="coast">'
    + NC.zones.map(z => '<li class="zone"><span class="dot" aria-hidden="true"></span><h3>' + esc(ZN(z)) + '</h3><p class="times"><span>' + ic("clock") + esc(N.coast.fromCairo) + CL(lang) + fmtH(z.hours.cairo) + '</span><span>' + ic("clock") + esc(N.coast.fromAlex) + CL(lang) + fmtH(z.hours.alex) + '</span></p><div class="chips">'
      + NC.places.villages.filter(v => v.visible && v.zone === z.id).map(v => '<button type="button" class="vchip" aria-expanded="false" aria-controls="vc-' + esc(v.name_en.replace(/\W+/g, "-")) + '">' + esc(ar ? v.name_ar : v.name_en) + '</button>').join("") + '</div>'
      + NC.places.villages.filter(v => v.visible && v.zone === z.id).map(v => '<div class="vcard" id="vc-' + esc(v.name_en.replace(/\W+/g, "-")) + '" hidden><p class="vc-name">' + esc(ar ? v.name_ar : v.name_en) + '</p><p class="vc-times">' + esc(N.coast.fromCairo) + CL(lang) + fmtH(z.hours.cairo) + ' · ' + esc(N.coast.fromAlex) + CL(lang) + fmtH(z.hours.alex) + '</p><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(L.wa.place.replace("{p}", ar ? v.name_ar : v.name_en)) + '">' + ic("car") + esc(N.coast.bookHere) + arrow + '</a></div>').join("") + '</li>').join("")
    + '</ol></div></section>';
  const sExplore = () => { const cnt = id => (ncPlaces[id] || []).length;
    const cats = N.categories.filter(k => cnt(k.id) > 0).map(k => '<button type="button" class="ex-cat" data-cat="' + k.id + '" aria-expanded="false" aria-pressed="false"><span class="ic">' + ic(CAT_ICONS[k.id] || "pin") + '</span><b>' + esc(k.name) + '</b><small>' + esc(arCount(cnt(k.id), lang, L.explore.count, AR_PLACES).replace("{n}", num(cnt(k.id)))) + '</small><i class="chev" aria-hidden="true"></i></button>').join("");
    return '<section class="sec" id="s-explore"><div class="wrap">' + secHead(N.explore) + '<div class="ex-cats" id="exCats" role="group">' + cats + '<div class="ex-panel" id="exPanel" hidden></div></div><div id="exTray"></div></div></section>'; };
  const sTips = () => '<section class="sec dark-band" id="s-tips"><div class="wrap">' + secHead(N.tips) + '<div class="prom tips">'
    + N.tips.items.map((p, i) => '<div class="pr">' + ic(["clock", "shield", "fork", "music", "wave"][i % 5]) + '<div><h3>' + esc(p.title) + '</h3><p>' + esc(p.description) + '</p></div></div>').join("") + '</div></div></section>';

  /* ---------- offers: cards sorted by date; the browser re-checks the date so ended offers move down by themselves ---------- */
  const today = cairoToday();
  const offers = (c.offers || []).filter(o => o.start && o.end && o["title_" + lang]).slice().sort((a, b) => b.end.localeCompare(a.end));
  const price = n => n || n === 0 ? (ar ? num(n) + "$" : lang === "en" ? "$" + n : n + " $") : "";
  const dayName = d => new Date(d + "T12:00:00Z").toLocaleDateString(OU.locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const offerCard = (o, i) => {
    const t = o["title_" + lang], pts = String(o["points_" + lang] || "").split("\n").map(x => x.trim()).filter(Boolean);
    /* an ended offer keeps its card but shows no price and no booking button: old prices must not look bookable */
    const gone = o.end < today;
    return '<article class="of-card" data-start="' + esc(o.start) + '" data-end="' + esc(o.end) + '">'
      + '<div class="of-pic">' + (o.image ? '<img src="' + esc(o.image) + '" alt="' + esc(t) + '"' + (i ? ' loading="lazy"' : '') + '>' : '') + (o.discount ? '<span class="of-badge">' + (ar ? OU.off + " " + num(o.discount) + "٪" : "-" + o.discount + "%") + '</span>' : '') + '<span class="of-ended">' + esc(OU.ended) + '</span></div>'
      + '<div class="of-body"><p class="of-when"><span class="of-left" data-left="' + esc(OU.left) + '" data-last="' + esc(OU.last) + '"></span><span class="of-date" data-now="' + esc(OU.ends.replace("{d}", dayName(o.end))) + '" data-ended="' + esc(OU.endedOn.replace("{d}", dayName(o.end))) + '">' + esc((o.end < today ? OU.endedOn : OU.ends).replace("{d}", dayName(o.end))) + '</span></p>'
      + '<h2>' + esc(t) + '</h2>' + (gone ? '' : '<div class="of-price"><b>' + price(o.price) + '</b>' + (o.old_price ? '<s>' + price(o.old_price) + '</s>' : '') + '</div>') + '<p class="of-gone">' + esc(OU.gone) + '</p>'
      + '<ul>' + pts.map(x => '<li>' + ic("check") + esc(x) + '</li>').join("") + '</ul>'
      + (gone ? '' : '<a class="btn of-book" target="_blank" rel="noopener" href="' + wa(OU.msg.replace("{t}", t)) + '">' + ic("chat") + esc(OU.book) + '</a>') + '</div></article>';
  };
  const offersPage = () => {
    const now = offers.filter(o => o.start <= today && o.end >= today), past = offers.filter(o => o.end < today), soon = offers.filter(o => o.start > today);
    return '<section class="of-head"><div class="wrap"><h1>' + esc(OU.title) + '</h1><p>' + esc(OU.intro) + '</p></div></section>'
      + '<section class="sec of-sec"><div class="wrap" id="offers">'
      + '<div class="of-now" id="ofNow">' + now.map(offerCard).join("") + '</div>'
      + '<div class="of-empty" id="ofEmpty"' + (now.length ? ' hidden' : '') + '><h2>' + esc(OU.emptyT) + '</h2><p>' + esc(OU.emptyP) + '</p><a class="btn of-book" target="_blank" rel="noopener" href="' + wa(L.wa.hello) + '">' + ic("chat") + esc(OU.emptyBtn) + '</a></div>'
      + '<div class="of-soon" hidden>' + soon.map(offerCard).join("") + '</div>'
      + '<div id="ofPastWrap"' + (past.length ? '' : ' hidden') + '><h2 class="of-past-h">' + esc(OU.past) + '</h2><div class="of-past" id="ofPast">' + past.map((o, i) => offerCard(o, i + 1)).join("") + '</div></div>'
      + '</div></section>';
  };
  /* small bar at the top of the home page while an offer is running (hidden by the browser once it ends) */
  /* the running offer, else the next one; the browser switches between them on their dates without a rebuild */
  const upcoming = offers.filter(o => o.end >= today).slice().sort((x, y) => x.start.localeCompare(y.start));
  const live = upcoming.find(o => o.start <= today) || upcoming[0];
  const stripText = o => OU.strip.replace("{t}", o["title_" + lang]).replace("{p}", price(o.price));
  const stripList = upcoming.filter((o, i, a) => a.findIndex(x => x.start === o.start && x.end === o.end) === i).map(o => ({ s: o.start, e: o.end, t: stripText(o) }));
  const loStrip = { h: "/" + lang + "/cairo-layover/", t: { ar: "✈ عندك ترانزيت في القاهرة؟ شوف الأهرامات قبل طيارتك · من $80", en: "✈ Layover in Cairo? See the Pyramids before your flight · from $80", fr: "✈ Escale au Caire ? Voyez les Pyramides avant votre vol · dès 80 $", de: "✈ Zwischenstopp in Kairo? Pyramiden vor dem Abflug · ab 80 $", it: "✈ Scalo al Cairo? Le Piramidi prima del volo · da 80 $" }[lang] };
  const offerStrip = live ? '<a class="of-strip" href="/' + lang + '/offers/" data-start="' + esc(live.start) + '" data-end="' + esc(live.end) + '" data-list="' + esc(JSON.stringify(stripList)) + '" data-lo="' + esc(JSON.stringify(loStrip)) + '"><span>' + esc(stripText(live)) + '</span><b>' + (ar ? "←" : "→") + '</b></a>'
    : '<a class="of-strip" href="' + loStrip.h + '" data-lo="' + esc(JSON.stringify(loStrip)) + '"><span>' + esc(loStrip.t) + '</span><b>' + (ar ? "←" : "→") + '</b></a>';

  /* data the browser script needs for the explorer and booking form */
  const clientData = offersPg ? { lang, brand, whatsapp: set.whatsapp, labels: L, categories: [], places: {}, tours: [] } : sahel ? {
    lang, brand, whatsapp: set.whatsapp,
    labels: Object.assign({}, L, { explore: Object.assign({}, L.explore, { gov: Object.fromEntries(NC.zones.map(z => [z.id, ZN(z)])) }) }),
    categories: N.categories, places: ncPlaces, tours: [], govs: NC.zones.map(z => z.id),
    calc: { zones: NC.zones.map(z => ({ id: z.id, hours: z.hours })), result: N.calc.result, hour: N.calc.hour, hours: N.calc.hours, and: CALC_AND[lang], min: CALC_MIN[lang], msg: SAHEL_WA[lang].calc }
  } : {
    lang, brand, whatsapp: set.whatsapp, labels: L,
    categories: X.categories,
    places: Object.fromEntries(Object.entries(c.places).map(([k, list]) => [k, list.filter(p => p.visible).map(p => { const pg = ppPageFor(c, p); return { n: pg ? pg[lang].name : ar ? p.name_ar : (p["name_" + lang] || p.name_en), a: ar ? "" : p.name_ar, area: pg ? pg[lang].area : ar ? p.area_ar : areaIn(lang, p.area_en), g: p.governorate, t: p.type || "", img: p.image || "", u: placeUrl(lang, c, p) }; })])),
    pages: guidePagesNotInPlaces(lang, c),
    whereU: heroWhereUrls(lang),
    tours: c.tours.filter(t => t.visible).map(t => ({ u: heroTourUrl(lang, t.id), n: t["title_" + lang], d: t["desc_" + lang], h: t.hours, ...(t.flat ? { w: { ar: "السفرية كلها، من غير حد ساعات", en: "Whole trip, no hour limit", fr: "Tout le trajet, sans limite d'heures", de: "Ganze Fahrt, ohne Stundenlimit", it: "Tutto il viaggio, senza limite di ore" }[lang] } : {}), price: t.price || "", city: (X.cities.find(x => x.id === t.city) || {}).name || "", img: t.image || "" }))
  };

  const base = (set.site_url || "").replace(/\/$/, "");
  const seo = hieroPg ? { title: String(HIERO_UI[lang].title).replace(/\*/g, "") + " | " + brand, description: HIERO_UI[lang].intro } : offersPg ? { title: OU.seoTitle, description: OU.seoDesc } : (sahel ? N.seo : X.seo) || {};
  const path = pagePath;
  const desc = seo.description || X.hero.subtitle;
  const title = seo.title || (ar ? set.brand_ar + " | " : set.brand_latin + " | ") + X.hero.eyebrow;
  const OG_LOCALE = { ar: "ar_EG", en: "en_US", fr: "fr_FR", de: "de_DE", it: "it_IT" };
  const ld = obj => '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, "\\u003c") + '</script>';
  const business = {
    "@context": "https://schema.org", "@type": "LocalBusiness", "@id": base + "/#business",
    name: set.brand_latin, alternateName: set.brand_ar, description: desc, url: base + "/" + lang + "/" + path,
    telephone: "+" + String(set.whatsapp).replace(/\D/g, ""), email: set.email,
    founder: { "@type": "Person", name: lang === "ar" ? set.founder_ar : set.founder_en },
    image: set.hero_image ? base + set.hero_image : undefined, logo: base + "/favicon.svg",
    address: { "@type": "PostalAddress", addressLocality: "Cairo", addressCountry: "EG" },
    hasMap: set.maps_url || undefined,
    areaServed: ["Cairo", "Giza", "Alexandria", "North Coast", "Egypt"].map(n => ({ "@type": "Place", name: n })),
    knowsLanguage: ["ar", "en", "fr", "de"], openingHours: "Mo-Su 00:00-23:59",
    makesOffer: services.map(s => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s["title_" + lang], description: s["desc_" + lang] } }))
  };
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lang,
    mainEntity: (sahel ? N.faq.items : X.faq).map(f => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) };
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head>'
    + '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + (set.google_verification ? '<meta name="google-site-verification" content="' + esc(set.google_verification) + '">' : '')
    + '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/' + path + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/' + path + '">'
    + '<link rel="canonical" href="' + base + '/' + lang + '/' + path + '">'
    + '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + base + '/' + lang + '/' + path + '"><meta property="og:site_name" content="' + esc(set.brand_latin) + '"><meta property="og:locale" content="' + OG_LOCALE[lang] + '">' + ((sahel ? NC.hero_image : set.hero_image) ? '<meta property="og:image" content="' + esc(base + (sahel ? NC.hero_image : set.hero_image)) + '"><meta name="twitter:card" content="summary_large_image">' : '')
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    
    + (!sahel && !offersPg && !hieroPg ? '<link rel="preload" as="image" href="/media/home/pyramids-card.webp" fetchpriority="high">' : '')
    + '<style>' + inlineCss() + '</style>'
    + ld(business) + ((page === "home" && weeklyNow) ? ld({ "@context": "https://schema.org", "@type": "VideoObject", name: weeklyNow.title, description: weeklyNow.description, inLanguage: lang, thumbnailUrl: base + weeklyNow.poster, contentUrl: base + weeklyNow.video, uploadDate: weeklyNow.start + "T00:00:00+02:00", duration: "PT" + (weeklyNow.seconds || 30) + "S", publisher: { "@id": base + "/#business" } }) : '') + (offersPg ? ld({ "@context": "https://schema.org", "@type": "OfferCatalog", name: OU.title, url: base + "/" + lang + "/offers/", itemListElement: offers.filter(o => o.end >= today && o.price != null).map(o => ({ "@type": "Offer", name: o["title_" + lang], description: String(o["points_" + lang] || "").split("\n").join(" · "), price: o.price, priceCurrency: "USD", validFrom: o.start, validThrough: o.end, availability: "https://schema.org/InStock", url: base + "/" + lang + "/offers/" })) }) : ld(faqLd)) + analytics(lang, c.settings).head
    + '</head><body>';

  const body = hieroPg ? hieroSec() + contact() : offersPg ? offersPage() + contact() : sahel
    ? sHero() + sServices() + sCalc() + sCoast() + sExplore() + sTips() + faq(N.faq, N.faq.items) + contact()
    : offerStrip + v2Hero() + v2Marquee() + artLine() + v2Places() + v2Book() + vipSec() + loCard() + founderCard(lang, set, clientsNow(set)) + servicesSec() + planSec() + weeklySec() + v2Fleet() + driversSec() + calcSection(lang, c, set, secHead) + v2TA() + hieroCard() + stepsAndPromises() + artLine("art-end") + '<div class="combo combo-end">' + faq() + contact() + '</div>' + explore() + ncPromo() + blogTeaser(lang, c);
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + (sahel ? " page-nc" : offersPg ? " page-of" : hieroPg ? " page-of page-hg" : " v2") + '">' + header() + body + libraryStrip(lang, c) + footer() + mobileBar(lang, set) + waChat(lang, set) + '</div>' + analytics(lang, c.settings).body
    + '<script type="application/json" id="data">' + JSON.stringify(clientData).replace(/</g, "\\u003c") + '</script>'
    + (!sahel && !offersPg && !hieroPg ? '<script src="/assets/site-search.js?v=' + c.version + '" defer></script>' : '') + '<script src="/assets/app.js?v=' + c.version + '" defer></script>' + (!sahel && !offersPg && !hieroPg ? '<script src="/assets/motion.js?v=' + c.version + '" defer></script>' : '') + clientsScript + '</body></html>';
}

/* ---------- one guide page: Cairo & Giza places, tips, services (no attraction prices) ---------- */
const GUIDE_UI = {
  ar: { seoDesc: "دليل أماكن القاهرة والجيزة: كيف توصل لكل مكان ونصايح، ولو محتاج سواق خاص احجز من واتساب.", title: "دليل القاهرة والجيزة", intro: "اختار المدينة، وبعدين القسم، وبعدين المكان. كل مكان فيه كيف توصله ونصايح، ولو محتاج عربية بسائق اضغط احجز.", places: "مكان", tips: "نصايح السائح", services: "خدماتنا", how: "كيف توصله", tip: "نصيحة", map: "الخريطة", official: "الموقع الرسمي", book: "احجز عربية بس", bookMsg: "مرحبًا {B}، عايز أحجز عربية بس لـ: {p}" },
  en: { seoDesc: "Cairo and Giza guide: how to reach each place, traveller tips, and a private driver booked on WhatsApp.", title: "Cairo & Giza guide", intro: "Pick a city, then a category, then a place. Each place shows how to get there and tips. Tap book if you need a car with a driver.", places: "places", tips: "Traveller tips", services: "Our services", how: "How to get there", tip: "Tip", map: "Map", official: "Official site", book: "Book a car only", bookMsg: "Hello {B}, I'd like to book a car only for: {p}" },
  it: { seoDesc: "Guida del Cairo e Giza: come raggiungere ogni luogo, consigli e autista privato prenotato su WhatsApp.", title: "Guida del Cairo e Giza", intro: "Scegli una città, poi una categoria, poi un luogo. Ogni luogo indica come arrivarci e qualche consiglio. Premi prenota se ti serve un'auto con autista.", places: "luoghi", tips: "Consigli per i viaggiatori", services: "I nostri servizi", how: "Come arrivarci", tip: "Consiglio", map: "Mappa", official: "Sito ufficiale", book: "Prenota solo l'auto", bookMsg: "Ciao {B}, vorrei prenotare solo un'auto per: {p}" },
  fr: { seoDesc: "Guide du Caire et de Gizeh : comment s'y rendre, conseils et chauffeur privé réservé sur WhatsApp.", title: "Guide du Caire et de Gizeh", intro: "Choisissez une ville, puis une catégorie, puis un lieu. Chaque lieu indique comment s'y rendre et des conseils. Appuyez sur réserver si vous voulez seulement une voiture avec chauffeur.", places: "lieux", tips: "Conseils voyageurs", services: "Nos services", how: "Comment s'y rendre", tip: "Conseil", map: "Carte", official: "Site officiel", book: "Réserver une voiture seule", bookMsg: "Bonjour {B}, je souhaite réserver une voiture seule pour : {p}" },
  de: { seoDesc: "Kairo- und Gizeh-Guide: Anfahrt zu jedem Ort, Reisetipps und Privatfahrer per WhatsApp buchen.", title: "Kairo & Gizeh Guide", intro: "Wählen Sie eine Stadt, dann eine Kategorie, dann einen Ort. Jeder Ort zeigt die Anfahrt und Tipps. Tippen Sie auf Buchen, wenn Sie nur ein Auto mit Fahrer möchten.", places: "Orte", tips: "Reisetipps", services: "Unsere Leistungen", how: "Anfahrt", tip: "Tipp", map: "Karte", official: "Offizielle Seite", book: "Nur Auto buchen", bookMsg: "Hallo {B}, ich möchte nur ein Auto buchen für: {p}" }
};
function renderGuide(lang, c) {
  const ar = lang === "ar", U = GUIDE_UI[lang], G = c.guide, set = c.settings;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const num = n => arDigits(n, lang);
  const wa = text => waLink(set.whatsapp, text.split("{B}").join(brand));
  const pick = o => (o && (o[lang] || o.en)) || "";
  const count = g => g.items.length;
  const place = (it, cityName) => '<details class="gplace"><summary><span class="gp-n">' + esc(pick(it.name)) + '</span><span class="gp-a">' + esc(pick(it.area)) + '</span></summary><div class="gp-b">'
    + '<p class="gp-h"><b>' + esc(U.how) + CL(lang).trimEnd() + '</b> ' + esc(pick(it.how)) + '</p>'
    + '<p class="gp-t"><b>' + esc(U.tip) + CL(lang).trimEnd() + '</b> ' + esc(pick(it.tip)) + '</p>'
    + '<div class="gp-l"><a target="_blank" rel="noopener" href="' + esc(it.map || ("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(pick(it.name) + " " + cityName))) + '">' + ic("pin") + esc(U.map) + '</a>'
    + (it.official ? '<a target="_blank" rel="noopener" href="' + esc(it.official) + '">' + ic("chat") + esc(U.official) + '</a>' : '') + '</div>'
    + (PP.placePageFor(lang, c, it.name && it.name.en) ? '<a class="gp-page" href="' + PP.placePageFor(lang, c, it.name.en).url + '">' + esc(PP.placePageFor(lang, c, it.name.en).label) + ' ›</a>' : '')
    + '<a class="btn btn-acc gp-book" target="_blank" rel="noopener" href="' + wa(U.bookMsg.replace("{p}", pick(it.name))) + '">' + ic("car") + esc(U.book) + '</a></div></details>';
  const city = (cat, cityName, first) => '<details class="gcity"' + (first ? " open" : "") + '><summary><span>' + esc(pick(cat.title)) + '</span></summary>'
    + cat.groups.map(g => '<details class="ggroup"><summary><span>' + esc(pick(g.title)) + '</span><small>' + (lang === "ar" ? esc(arCount(count(g), lang, "", AR_PLACES).replace("{n}", num(count(g)))) : num(count(g)) + ' ' + esc(U.places)) + '</small></summary><div class="gp-list">' + g.items.map(it => place(it, cityName)).join("") + '</div></details>').join("")
    + '</details>';
  const cities = [["Cairo", G.categories.cairo, true], ["Giza", G.categories.giza, false]];
  const tips = '<details class="gcity"><summary><span>' + esc(U.tips) + '</span></summary><ul class="gtips">' + G.tips.map(t => '<li><b>' + esc(pick(t.title)) + CL(lang).trimEnd() + '</b> ' + esc(pick(t.text)) + '</li>').join("") + '</ul></details>';
  const svc = '<details class="gcity"><summary><span>' + esc(U.services) + '</span></summary><div class="gp-list">' + c.services.filter(s => s.visible).map(s => '<div class="gplace gsvc"><div class="gp-b"><p class="gp-n">' + esc(s["title_" + lang]) + '</p><p class="gp-h">' + esc(s["desc_" + lang]) + '</p><a class="btn btn-acc gp-book" target="_blank" rel="noopener" href="' + wa(U.bookMsg.replace("{p}", s["title_" + lang])) + '">' + ic("car") + esc(U.book) + '</a></div></div>').join("") + '</div></details>';
  const base = (set.site_url || "").replace(/\/$/, "");
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(U.title + " | " + brand) + '</title><meta name="description" content="' + esc(U.seoDesc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/guide/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/guide/"><link rel="canonical" href="' + base + '/' + lang + '/guide/">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head + '</head><body>';
  const hdr = siteHeader(lang, c, "guide/");
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + hdr
    + '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(brand) + '</p><h1>' + esc(U.title) + '</h1><p class="sub">' + esc(U.intro) + '</p></div></section>'
    + '<section class="sec guide-list"><div class="wrap">' + cities.map(([cn, cat, first]) => city(cat, cn, first)).join("") + tips + svc + '</div></section>'
    + libraryStrip(lang, c)
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body
    + '<script type="application/json" id="data">' + JSON.stringify({ lang, brand, whatsapp: set.whatsapp, labels: c.labels[lang], categories: [], places: {}, tours: [] }).replace(/</g, "\\u003c") + '</script>'
    + '</body></html>';
}

const GAL_CATS = ["museums", "giza", "cairo", "new-capital", "alexandria", "north-coast", "malls", "cars"];
const GAL_X = {
  ar: { all: "الكل", filter: "تصفية الصور", place: "صفحة المزار ←", close: "إغلاق", prev: "السابقة", next: "التالية", stats: "{n} صورة حقيقية من رحلاتنا وزياراتنا، دوس على أي صورة تكبر", cats: { museums: "المتاحف", giza: "الجيزة وسقارة", cairo: "القاهرة", "new-capital": "العاصمة الإدارية", alexandria: "الإسكندرية", "north-coast": "الساحل الشمالي", malls: "المولات والتسوق", cars: "العربيات" } },
  en: { all: "All", filter: "Filter photos", place: "Place page →", close: "Close", prev: "Previous", next: "Next", stats: "{n} real photos from our trips and visits. Tap any photo to enlarge", cats: { museums: "Museums", giza: "Giza & Saqqara", cairo: "Cairo", "new-capital": "New Capital", alexandria: "Alexandria", "north-coast": "North Coast", malls: "Malls & shopping", cars: "Our cars" } },
  fr: { all: "Tout", filter: "Filtrer les photos", place: "", close: "Fermer", prev: "Précédente", next: "Suivante", stats: "{n} vraies photos de nos trajets et visites. Touchez une photo pour l'agrandir", cats: { museums: "Musées", giza: "Gizeh et Saqqarah", cairo: "Le Caire", "new-capital": "Nouvelle capitale", alexandria: "Alexandrie", "north-coast": "Côte Nord", malls: "Centres commerciaux", cars: "Nos voitures" } },
  de: { all: "Alle", filter: "Fotos filtern", place: "", close: "Schließen", prev: "Zurück", next: "Weiter", stats: "{n} echte Fotos von unseren Fahrten und Besuchen. Tippen Sie auf ein Foto zum Vergrößern", cats: { museums: "Museen", giza: "Gizeh & Sakkara", cairo: "Kairo", "new-capital": "Neue Hauptstadt", alexandria: "Alexandria", "north-coast": "Nordküste", malls: "Einkaufszentren", cars: "Unsere Autos" } },
  it: { all: "Tutte", filter: "Filtra le foto", place: "", close: "Chiudi", prev: "Precedente", next: "Successiva", stats: "{n} foto reali dei nostri viaggi e visite. Tocca una foto per ingrandirla", cats: { museums: "Musei", giza: "Giza e Saqqara", cairo: "Il Cairo", "new-capital": "Nuova capitale", alexandria: "Alessandria", "north-coast": "Costa Nord", malls: "Centri commerciali", cars: "Le nostre auto" } }
};
/* ---------- photo library page: every photo, with captions and structured data ---------- */
/* Gallery speed: without width/height every lazy photo starts 0px tall, so the browser thinks all 145 are on screen and downloads ~7 MB at once.
   Real sizes (read from the WebP header at build time) reserve the space, so only the photos near the screen load; phones also get the 360px copy when one exists. */
const webpSize = file => { try { const b = _fs.readFileSync(file); if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") return null;
  const t = b.toString("ascii", 12, 16);
  if (t === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (t === "VP8L") { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  if (t === "VP8X") return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
  return null; } catch (e) { return null; } };
const galDims = src => { const root = _path.join(__dirname, ".."), d = webpSize(_path.join(root, src)); if (!d) return "";
  const sm = src.replace(/\.webp$/, "-sm.webp"), ds = sm !== src ? webpSize(_path.join(root, sm)) : null;
  return ' width="' + d.w + '" height="' + d.h + '"' + (ds && ds.w < d.w ? ' srcset="' + sm + ' ' + ds.w + 'w, ' + src + ' ' + d.w + 'w" sizes="(min-width:1100px) 25vw, (min-width:760px) 33vw, 45vw"' : ""); };
function renderGallery(lang, c) {
  const ar = lang === "ar", G = GALLERY_UI[lang], set = c.settings;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const photos = c.library.filter(p => p.type !== "video"); /* videos live on the videos page */
  const imgOf = p => p.src || "/media/library/" + p.slug + ".webp", fullOf = p => p.full || imgOf(p);
  const placeLink = p => p.place && (c.placePages.places || []).some(x => x.slug === p.place)
    ? ' <a class="gal-place" href="/' + lang + '/guide/' + p.place + '/">' + esc(GAL_X[lang].place) + '</a>' : "";
  const cats = GAL_CATS.filter(k => photos.some(p => p.category === k));
  const chips = '<div class="gal-chips" role="group" aria-label="' + esc(GAL_X[lang].filter) + '"><button type="button" class="on" data-cat="">' + esc(GAL_X[lang].all) + ' <span>' + photos.length + '</span></button>'
    + cats.map(k => '<button type="button" data-cat="' + k + '">' + esc(GAL_X[lang].cats[k]) + ' <span>' + photos.filter(p => p.category === k).length + '</span></button>').join("") + '</div>';
  const figs = photos.map((p, i) => { const t = esc(photoCaption(p, lang));
    return '<figure class="gal-item" data-cat="' + esc(p.category || "") + '"><a class="gal-open" href="' + fullOf(p) + '" data-i="' + i + '"><img src="' + imgOf(p) + '"' + galDims(imgOf(p)) + ' alt="' + t + '"' + (i < 2 ? (i ? '' : ' fetchpriority="high"') : ' loading="lazy"') + ' decoding="async"></a><figcaption>' + t + placeLink(p) + '</figcaption></figure>'; }).join("");
  const nPlaces = new Set(photos.filter(p => p.place).map(p => p.place)).size;
  const stats = '<p class="gal-stats">' + esc(GAL_X[lang].stats.replace("{n}", photos.length).replace("{m}", nPlaces)) + '</p>';
  const lightbox = '<div class="lb" id="lb" hidden role="dialog" aria-modal="true" aria-label="' + esc(G.title) + '"><button type="button" class="lb-x" aria-label="' + esc(GAL_X[lang].close) + '">×</button><button type="button" class="lb-p" aria-label="' + esc(GAL_X[lang][ar ? "next" : "prev"]) + '">‹</button><figure><img alt=""><figcaption></figcaption></figure><button type="button" class="lb-n" aria-label="' + esc(GAL_X[lang][ar ? "prev" : "next"]) + '">›</button></div>'
    + '<script>(function(){var g=document.querySelector(".gal"),lb=document.getElementById("lb"),im=lb.querySelector("img"),cp=lb.querySelector("figcaption"),cur=0;'
    + 'function vis(){return [].slice.call(g.querySelectorAll(".gal-item")).filter(function(f){return !f.hidden})}'
    + 'function show(f){var a=f.querySelector(".gal-open"),i=f.querySelector("img");im.src=a.href;im.alt=i.alt;cp.innerHTML=f.querySelector("figcaption").innerHTML;cur=vis().indexOf(f);lb.hidden=false;document.body.style.overflow="hidden"}'
    + 'function step(d){var v=vis();if(v.length)show(v[(cur+d+v.length)%v.length])}'
    + 'function close(){lb.hidden=true;im.removeAttribute("src");document.body.style.overflow=""}'
    + 'g.addEventListener("click",function(e){var a=e.target.closest(".gal-open");if(!a)return;e.preventDefault();show(a.parentNode)});'
    + 'lb.addEventListener("click",function(e){if(e.target===lb||e.target.closest(".lb-x"))close();else if(e.target.closest(".lb-n"))step(' + (ar ? -1 : 1) + ');else if(e.target.closest(".lb-p"))step(' + (ar ? 1 : -1) + ')});'
    + 'document.addEventListener("keydown",function(e){if(lb.hidden)return;if(e.key==="Escape")close();if(e.key==="ArrowRight")step(' + (ar ? -1 : 1) + ');if(e.key==="ArrowLeft")step(' + (ar ? 1 : -1) + ')});'
    + 'var sx=0;lb.addEventListener("touchstart",function(e){sx=e.touches[0].clientX},{passive:true});lb.addEventListener("touchend",function(e){var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)step((dx<0?1:-1)*' + (ar ? -1 : 1) + ')});'
    + 'document.querySelector(".gal-chips").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;[].forEach.call(this.children,function(x){x.classList.toggle("on",x===b)});var k=b.getAttribute("data-cat");[].forEach.call(g.children,function(f){f.hidden=!!k&&f.getAttribute("data-cat")!==k})});'
    + '})();</script>';
  const ld = { "@context": "https://schema.org", "@type": "ImageGallery", name: G.title, inLanguage: lang, url: base + "/" + lang + "/gallery/",
    image: photos.filter(p => p.type !== "video").map(p => ({ "@type": "ImageObject", contentUrl: base + fullOf(p), thumbnailUrl: base + imgOf(p), name: photoCaption(p, lang), description: photoCaption(p, lang), creditText: brand, copyrightNotice: "© " + new Date().getFullYear() + " " + brand, creator: { "@type": "Organization", name: brand, url: base + "/" + lang + "/" }, license: base + "/" + lang + "/#contact", acquireLicensePage: "https://wa.me/" + set.whatsapp })) };
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(G.seoTitle) + '</title><meta name="description" content="' + esc(G.seoDesc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/gallery/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/gallery/"><link rel="canonical" href="' + base + '/' + lang + '/gallery/">'
    + '<meta property="og:title" content="' + esc(G.seoTitle) + '"><meta property="og:description" content="' + esc(G.seoDesc) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + base + '/' + lang + '/gallery/"><meta property="og:site_name" content="' + esc(set.brand_latin) + '"><meta property="og:locale" content="' + G.locale + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script></head><body>';
  const hdr = siteHeader(lang, c, "gallery/");
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + hdr
    + '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(brand) + '</p><h1>' + esc(G.title) + '</h1><p class="sub">' + esc(G.intro) + '</p><p class="sub">' + esc(G.more) + '</p></div></section>'
    + '<section class="sec gal-sec"><div class="wrap">' + stats + chips + '<div class="gal">' + figs + '</div></div></section>' + lightbox
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + '</body></html>';
}

const DRIVER_LINK = { ar: "شوف الأسعار", en: "See prices", fr: "Voir les prix", de: "Preise ansehen", it: "Vedi i prezzi" };
/* ---------- service page: private driver in Cairo, with a price table (prices include driver, fuel and taxes) ---------- */
/* longer explanatory copy under the prices, driver and reviews pages (text from content/longcopy.json) */
const LONG_COPY = require("../content/longcopy.json");
const longCopy = (lang, key) => { const blocks = (LONG_COPY[key] || {})[lang]; if (!blocks) return ""; return '<section class="sec longcopy"><div class="wrap lc-wrap">' + blocks.map(b => '<h2 class="svc-h">' + esc(b[0]) + '</h2><p class="lc-p">' + esc(b[1]) + '</p>').join("") + '</div></section>'; };
function renderDriverPage(lang, c) {
  const ar = lang === "ar", T = c.driverPage[lang], set = c.settings;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const wa = text => waLink(set.whatsapp, text.split("{B}").join(brand));
  const ld = { "@context": "https://schema.org", "@type": "Service", name: T.h1, serviceType: "Private driver", inLanguage: lang, url: base + "/" + lang + "/private-driver-cairo/", provider: { "@type": "LocalBusiness", name: brand, telephone: "+" + set.whatsapp },
    areaServed: ["Cairo", "Giza"], offers: T.rows.map(r => ({ "@type": "Offer", name: r[0], price: r[1].replace(/[^0-9]/g, ""), priceCurrency: /\$/.test(r[1]) ? "USD" : "EUR", description: r[2] })) };
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(T.title) + '</title><meta name="description" content="' + esc(T.description) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/private-driver-cairo/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/private-driver-cairo/"><link rel="canonical" href="' + base + '/' + lang + '/private-driver-cairo/">'
    + '<meta property="og:title" content="' + esc(T.title) + '"><meta property="og:description" content="' + esc(T.description) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + base + '/' + lang + '/private-driver-cairo/"><meta property="og:site_name" content="' + esc(set.brand_latin) + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script></head><body>';
  const hdr = siteHeader(lang, c, "private-driver-cairo/");
  // three columns in the table; the "what's included" list below carries the rest
  const table = '<div class="pt-wrap"><table class="pt"><thead><tr>' + T.headers.slice(0, 3).map(h => '<th scope="col">' + esc(h) + '</th>').join("") + '</tr></thead><tbody>'
    + T.rows.map(r => '<tr>' + r.slice(0, 3).map((v, i) => i === 1 ? '<td class="pt-price">' + esc(v) + '</td>' : '<td>' + esc(v) + '</td>').join("") + '</tr>').join("") + '</tbody></table></div><p class="pt-offer">' + esc(T.offer) + ' <a href="/' + lang + '/offers/">' + esc(T.offer_link) + '</a></p>'
    + (c.landingPG ? '<p class="pt-offer"><a href="/' + lang + '/' + c.landingPG.slug + '/">' + esc(c.landingPG[lang].nav) + (ar ? ' ←' : ' →') + '</a></p>' : '');
  const body = '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(brand) + '</p><h1>' + esc(T.h1) + '</h1><p class="sub">' + esc(T.intro) + '</p></div></section>'
    + '<section class="sec"><div class="wrap">' + table + '<h2 class="svc-h">' + esc(T.includes_title) + '</h2><ul class="svc-list">' + T.includes.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul>'
    + trustBox(lang, c)
    + '</div></section>' + founderCard(lang, set, clientsNow(set)) + '<section class="sec"><div class="wrap">'
    + '<p class="svc-cta"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(T.msg) + '">' + ic("chat") + esc(T.cta) + '</a></p></div></section>'
    + '<section class="sec"><div class="wrap"><h2 class="svc-h">' + esc(T.faq_title) + '</h2>' + T.faq.map(f => '<details class="gcity"><summary><span>' + esc(f[0]) + '</span></summary><p class="gp-h" style="padding:14px 18px">' + esc(f[1]) + '</p></details>').join("") + '</div></section>';
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + hdr + body
    + longCopy(lang, "driver")
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + '</body></html>';
}

/* ---------- landing page: Pyramids + Grand Egyptian Museum day with a private driver (owner 2026-12-10) ---------- */
function renderLanding(lang, c, LPx) {
  const ar = lang === "ar", LP = LPx || c.landingPG, T = LP[lang], set = c.settings, D = c.driverPage[lang];
  const brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const slug = LP.slug + "/", url = base + "/" + lang + "/" + slug;
  const waUrl = waLink(set.whatsapp, T.msg.split("{B}").join(brand));
  const ld = [
    { "@context": "https://schema.org", "@type": "Service", name: T.h1, description: T.description, serviceType: "Private driver day tour", inLanguage: lang, url, image: base + LP.image,
      provider: { "@type": "LocalBusiness", name: brand, telephone: "+" + set.whatsapp }, areaServed: ["Giza", "Cairo"],
      offers: D.rows.map(r => ({ "@type": "Offer", name: r[0], price: r[1].replace(/[^0-9]/g, ""), priceCurrency: "USD", description: D.headers[1] })) },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: T.faq.map(f => ({ "@type": "Question", name: f[0], acceptedAnswer: { "@type": "Answer", text: f[1] } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: brand, item: base + "/" + lang + "/" }, { "@type": "ListItem", position: 2, name: T.h1, item: url }] }
  ];
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(T.title) + '</title><meta name="description" content="' + esc(T.description) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/' + slug + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/' + slug + '"><link rel="canonical" href="' + url + '">'
    + '<meta property="og:title" content="' + esc(T.title) + '"><meta property="og:description" content="' + esc(T.description) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + base + LP.image + '"><meta property="og:site_name" content="' + esc(set.brand_latin) + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script></head><body>';
  const hdr = siteHeader(lang, c, slug);
  const table = '<div class="pt-wrap"><table class="pt"><thead><tr>' + D.headers.slice(0, LP.noSeats ? 2 : 3).map(h => '<th scope="col">' + esc(h) + '</th>').join("") + '</tr></thead><tbody>'
    + D.rows.map(r => '<tr>' + r.slice(0, LP.noSeats ? 2 : 3).map((v, i) => i === 1 ? '<td class="pt-price">' + esc(v) + '</td>' : '<td>' + esc(v) + '</td>').join("") + '</tr>').join("") + '</tbody></table></div><p class="pt-offer">' + esc(T.priceNote) + '</p>';
  const links = (LP.links || ["giza-pyramids", "grand-egyptian-museum"]).map(s => (c.placePages.places.find(p => p.slug === s) || null)).filter(Boolean)
    .map(p => '<a class="pp-card has-img" href="' + PP.ppUrl(lang, p.slug) + '">' + (p.card ? '<img src="' + esc(p.card) + '" alt="" width="400" height="300" loading="lazy" decoding="async">' : '') + '<b>' + esc(p[lang].name) + '</b><small>' + esc(p[lang].area) + '</small></a>').join("");
  const body = '<section class="sec guide-hero lp-hero"><div class="wrap"><p class="eyebrow">' + esc(brand) + '</p><h1>' + esc(T.h1) + '</h1><p class="sub">' + esc(T.intro) + '</p>'
    + '<p class="svc-cta"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + waUrl + '">' + ic("chat") + esc(T.cta) + '</a></p></div></section>'
    + '<section class="sec"><div class="wrap"><h2 class="svc-h">' + esc(T.planTitle) + '</h2><ol class="lp-plan">' + T.plan.map(s => '<li><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></li>').join("") + '</ol>'
    + '<h2 class="svc-h">' + esc(T.pricesTitle) + '</h2>' + table
    + '<h2 class="svc-h">' + esc(T.includesTitle) + '</h2><ul class="svc-list">' + T.includes.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul>'
    + trustBox(lang, c)
    + '</div></section>' + founderCard(lang, set, clientsNow(set)) + '<section class="sec"><div class="wrap">'
    + '<p class="svc-cta"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + waUrl + '">' + ic("chat") + esc(T.cta) + '</a></p></div></section>'
    + '<section class="sec"><div class="wrap"><h2 class="svc-h">' + esc(T.faqTitle) + '</h2>' + T.faq.map(f => '<details class="gcity"><summary><span>' + esc(f[0]) + '</span></summary><p class="gp-h" style="padding:14px 18px">' + esc(f[1]) + '</p></details>').join("")
    + (links ? '<h2 class="svc-h">' + esc(T.linksTitle) + '</h2><div class="pp-cards">' + links + '</div>' : '') + '</div></section>';
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + hdr + body
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + '</body></html>';
}

/* ---------- client reviews page: video reviews, each with name, city, trip and a short quote ---------- */
const REVIEWS_UI = {
  ar: { title: "آراء عملائنا", intro: "عملاؤنا اتكلموا عن رحلاتهم معانا. دي آرائهم بكلامهم.", empty: "قريبًا، فيديوهات آراء عملائنا.", cta: "احجز رحلتك على واتساب", seoTitle: "آراء العملاء بالفيديو | سواق خاص في القاهرة – رحلة القاهرة", seoDesc: "فيديوهات حقيقية لعملاء من البرازيل وفرنسا والمكسيك وأمريكا واليابان عن السواق الخاص في القاهرة وإسكندرية وتوصيل مطار القاهرة، مع ترجمة وشرح لكل فيديو.", locale: "ar_EG" },
  en: { title: "What our clients say", intro: "Our clients talk about their trips with us, in their own words.", empty: "Client video reviews are coming soon.", cta: "Book your trip on WhatsApp", seoTitle: "Video reviews | Private driver in Cairo – Cairo Voyage", seoDesc: "Real video reviews from clients from Brazil, France, Mexico, the US and Japan about our private drivers in Cairo and Alexandria and Cairo Airport transfers.", locale: "en_US" },
  fr: { title: "Ce que disent nos clients", intro: "Nos clients racontent leur voyage avec nous, avec leurs propres mots.", empty: "Les avis vidéo de nos clients arrivent bientôt.", cta: "Réservez votre voyage sur WhatsApp", seoTitle: "Avis vidéo | Chauffeur privé au Caire – Cairo Voyage", seoDesc: "De vrais avis vidéo de voyageurs de France, du Brésil, du Mexique, des États-Unis et du Japon sur nos chauffeurs privés au Caire et à Alexandrie.", locale: "fr_FR" },
  de: { title: "Was unsere Kunden sagen", intro: "Unsere Kunden erzählen von ihrer Reise mit uns, in ihren eigenen Worten.", empty: "Video-Bewertungen unserer Kunden folgen bald.", cta: "Reise per WhatsApp buchen", seoTitle: "Video-Bewertungen | Privatfahrer in Kairo – Cairo Voyage", seoDesc: "Echte Video-Bewertungen von Gästen aus Frankreich, Brasilien, Mexiko, den USA und Japan über unsere Privatfahrer in Kairo und Alexandria.", locale: "de_DE" },
  it: { title: "Cosa dicono i nostri clienti", intro: "I nostri clienti raccontano il loro viaggio con noi, con parole loro.", empty: "Le recensioni video dei nostri clienti arriveranno presto.", cta: "Prenota il tuo viaggio su WhatsApp", seoTitle: "Recensioni video | Autista privato al Cairo – Cairo Voyage", seoDesc: "Vere recensioni video di ospiti da Francia, Brasile, Messico, Stati Uniti e Giappone sui nostri autisti privati al Cairo e ad Alessandria.", locale: "it_IT" }
};
/* Google wants a full date-time with a time zone (Cairo, +02:00) for uploadDate */
const isoDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? d + "T12:00:00+02:00" : d;
/* the featured review: a framed video beside the guests' own words; the same block opens the review's own page */
const FEAT_UI = {
  ar: { k2: "رأي بالفيديو", k: "أحدث رأي بالفيديو", said: "كلام الضيف بالفرنساوي", more: "اقرأ الكلام كامل", tx: "كلام الضيوف كامل", txo: "النص الأصلي بالفرنساوي", cta: "احجز سواقك على واتساب", all: "كل آراء الضيوف", driver: "سواق خاص في القاهرة: التفاصيل", prices: "الأسعار", msg: "مرحبًا {B}، شفت فيديو الضيوف عن محمد وعايز أحجز سواق خاص في القاهرة." },
  en: { k2: "Video review", k: "Newest video review", said: "In the guest's own French", more: "Read the full transcript", tx: "Full transcript", txo: "Original in French", cta: "Book your driver on WhatsApp", all: "All guest reviews", driver: "Private driver in Cairo: how it works", prices: "Prices", msg: "Hello {B}, I saw the guest video about Mohamed and I'd like to book a private driver in Cairo." },
  fr: { k2: "Avis vidéo", k: "Dernier avis vidéo", said: "", more: "Lire le texte complet", tx: "Le texte complet", txo: "", cta: "Réserver votre chauffeur sur WhatsApp", all: "Tous les avis", driver: "Chauffeur privé au Caire : comment ça marche", prices: "Tarifs", msg: "Bonjour {B}, j'ai vu la vidéo sur Mohamed et je souhaite réserver un chauffeur privé au Caire." },
  de: { k2: "Video-Bewertung", k: "Neueste Video-Bewertung", said: "Im französischen Original", more: "Ganzes Transkript lesen", tx: "Vollständiges Transkript", txo: "Original auf Französisch", cta: "Fahrer per WhatsApp buchen", all: "Alle Bewertungen", driver: "Privatfahrer in Kairo: so geht es", prices: "Preise", msg: "Hallo {B}, ich habe das Video über Mohamed gesehen und möchte einen Privatfahrer in Kairo buchen." },
  it: { k2: "Recensione video", k: "Ultima recensione video", said: "Nel francese originale", more: "Leggi la trascrizione completa", tx: "Trascrizione completa", txo: "Originale in francese", cta: "Prenota il tuo autista su WhatsApp", all: "Tutte le recensioni", driver: "Autista privato al Cairo: come funziona", prices: "Prezzi", msg: "Ciao {B}, ho visto il video su Mohamed e vorrei prenotare un autista privato al Cairo." }
};
/* the language the guests speak in the video: French unless the review says src:"en" */
const SRC_UI = { en: {
  ar: { said: "كلام الضيف بالإنجليزي", txo: "النص الأصلي بالإنجليزي" }, en: { said: "", txo: "" },
  fr: { said: "En anglais dans la vidéo", txo: "Original en anglais" }, de: { said: "Im englischen Original", txo: "Original auf Englisch" }, it: { said: "Nell'inglese originale", txo: "Originale in inglese" } } };
const srcUi = (lang, r) => { const s = r.src || "fr"; return Object.assign({ src: s }, (SRC_UI[s] && SRC_UI[s][lang]) || { said: FEAT_UI[lang].said, txo: FEAT_UI[lang].txo }); };
/* a guest video with no spoken words written down: the link to its page says so instead of promising a transcript */
const NO_TX = { ar: "افتح صفحة الفيديو", en: "Open the video page", fr: "Voir la page de la vidéo", de: "Zur Videoseite", it: "Apri la pagina del video" };
function featuredReview(lang, r, wa, own, n) {
  const S = srcUi(lang, r.hsrc ? { src: r.hsrc } : r); /* hsrc: the language of a written quote when it differs from the film's */
  const U = FEAT_UI[lang], pick = o => (o && (o[lang] || o.en)) || "", H = own ? "h1" : "h2", src = "/media/reviews/" + r.video;
  return '<article class="rv-feat' + (own ? ' rv-own' : '') + (n % 2 ? ' rv-alt' : '') + '"><div class="rv-frame"><video controlsList="nodownload noplaybackrate" disablePictureInPicture src="' + esc(src) + '.mp4" poster="' + esc(src) + '-poster.webp" width="720" height="1280" controls playsinline preload="none" aria-label="' + esc(pick(r.title)) + '"></video></div>'
    + '<div class="rv-tx"><p class="rv-k">' + esc(pick(r.kicker) || (n ? U.k2 : U.k)) + '</p><' + H + ' class="rv-t">' + esc(pick(r.title)) + '</' + H + '>'
    + (r.highlight ? '<blockquote class="rv-q"><p>' + esc(pick(r.highlight)) + '</p>' + (S.said ? '<footer>' + esc(S.said) + ': <span lang="' + S.src + '" dir="ltr">' + esc(r.highlight[S.src]) + '</span></footer>' : '') + '</blockquote>' : '')
    + '<p class="rv-d">' + esc(pick(r.desc)) + '</p>'
    + '<div class="rv-act"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(pick(r.wa) || U.msg) + '">' + ic("chat") + esc(U.cta) + '</a>'
    + (own ? '' : '<a class="rv-more" href="/' + lang + '/reviews/' + esc(r.page) + '/">' + esc(r.transcript ? U.more : NO_TX[lang]) + '</a>') + '</div></div></article>';
}
/* a review with its own address: the video is the main content of the page, which is what Google needs to index a video */
function renderReviewVideo(lang, c, r) {
  const ar = lang === "ar", U = FEAT_UI[lang], R = REVIEWS_UI[lang], set = c.settings, brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, ""), pg = "reviews/" + r.page + "/", url = base + "/" + lang + "/" + pg, src = base + "/media/reviews/" + r.video;
  const wa = text => waLink(set.whatsapp, text.split("{B}").join(brand)), seo = r.seo[lang], tx = r.transcript && r.transcript[lang];
  const ld = [
    { "@context": "https://schema.org", "@type": "VideoObject", "@id": url + "#video", name: r.title[lang], description: r.desc[lang], thumbnailUrl: [src + "-poster.webp"], contentUrl: src + ".mp4", url, uploadDate: isoDate(r.date), duration: r.duration, inLanguage: r.src || "fr", transcript: r.transcript ? r.transcript[r.src || "fr"] : undefined, publisher: { "@type": "Organization", name: set.brand_latin, url: base + "/" } },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [[brand, base + "/" + lang + "/"], [R.title, base + "/" + lang + "/reviews/"], [r.title[lang], url]].map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x[0], item: x[1] })) }
  ];
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(seo[0]) + '</title><meta name="description" content="' + esc(seo[1]) + '"><meta name="robots" content="max-image-preview:large,max-video-preview:-1">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/' + pg + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/' + pg + '"><link rel="canonical" href="' + url + '">'
    + '<meta property="og:title" content="' + esc(seo[0]) + '"><meta property="og:description" content="' + esc(seo[1]) + '"><meta property="og:type" content="video.other"><meta property="og:url" content="' + url + '"><meta property="og:site_name" content="' + esc(set.brand_latin) + '"><meta property="og:locale" content="' + R.locale + '"><meta property="og:image" content="' + src + '-poster.webp"><meta property="og:video" content="' + src + '.mp4"><meta property="og:video:type" content="video/mp4"><meta property="og:video:width" content="720"><meta property="og:video:height" content="1280">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49"><link rel="preload" as="image" href="/media/reviews/' + r.video + '-poster.webp">'
    + '<link rel="stylesheet" href="/media/fonts/fonts.css"><link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">'
    + ld.map(x => '<script type="application/ld+json">' + JSON.stringify(x).replace(/</g, "\\u003c") + '</script>').join("") + analytics(lang, set).head + '</head><body>';
  const links = [["reviews/", U.all], ["private-driver-cairo/", U.driver], ["prices/", U.prices]].map(x => '<a href="/' + lang + '/' + x[0] + '">' + esc(x[1]) + '</a>').join("");
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + siteHeader(lang, c, pg)
    + '<section class="sec rv-sec"><div class="wrap"><nav class="rv-bc"><a href="/' + lang + '/">' + esc(brand) + '</a> <span aria-hidden="true">/</span> <a href="/' + lang + '/reviews/">' + esc(R.title) + '</a></nav>' + featuredReview(lang, r, wa, true)
    + (tx ? '<div class="rv-full"><h2>' + esc(U.tx) + '</h2><p>' + esc(tx) + '</p>' + (srcUi(lang, r).txo ? '<h3>' + esc(srcUi(lang, r).txo) + '</h3><p lang="' + (r.src || "fr") + '" dir="ltr">' + esc(r.transcript[r.src || "fr"]) + '</p>' : '') + '</div>' : '') + '<nav class="rv-links">' + links + '</nav></div></section>'
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + '</body></html>';
}
function renderReviews(lang, c) {
  const ar = lang === "ar", R = REVIEWS_UI[lang], set = c.settings;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const wa = text => waLink(set.whatsapp, text.split("{B}").join(brand));
  const pick = o => (o && (o[lang] || o.en)) || "";
  const TR = { ar: "نص الفيديو بالعربي", en: "Video transcript (English)", fr: "Transcription (anglais)", de: "Transkript (Englisch)", it: "Trascrizione (inglese)" }[lang];
  const feat = c.reviews.filter(r => r.featured);
  const cards = c.reviews.filter(r => !feat.includes(r)).map((r, i) => {
    const who = (r.name ? esc(r.name) : esc({ ar: "عميل", en: "Client", fr: "Client", de: "Kunde", it: "Cliente" }[lang])) + (r.city ? " · " + esc(r.city) : "");
    const ttl = pick(r.title), tx = r.transcript && (r.transcript[lang] || r.transcript.en);
    /* each video sits in a gold picture frame with its number on the corner, like the two framed reviews above */
    return '<figure class="rev-card"><div class="rev-fr"><span class="rev-no" aria-hidden="true">' + arDigits(String(i + 1).padStart(2, "0"), lang) + '</span><video controlsList="nodownload noplaybackrate" disablePictureInPicture src="/media/reviews/' + esc(r.video) + '.mp4" poster="/media/reviews/' + esc(r.video) + '-poster.webp" controls playsinline preload="none" aria-label="' + (ttl ? esc(ttl) : who) + '"></video></div>'
      + '<figcaption>' + (ttl ? '<h2 class="rev-h">' + esc(ttl) + '</h2>' : '<strong>' + who + '</strong>') + (pick(r.desc) ? '<p class="rev-d">' + esc(pick(r.desc)) + '</p>' : '') + (r.trip ? '<span class="rev-trip">' + esc(pick(r.trip)) + '</span>' : '') + (pick(r.quote) ? '<q dir="auto">' + esc(pick(r.quote)) + '</q>' : '')
      + (tx ? '<details class="rev-tx"><summary>' + esc(TR) + '</summary><p>' + esc(tx) + '</p></details>' : '') + '</figcaption></figure>';
  }).join("");
  /* each video as a schema.org VideoObject so Google can show it in video results */
  const vidLd = c.reviews.length ? '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", itemListElement: c.reviews.map((r, i) => ({ "@type": "ListItem", position: i + 1, item: Object.assign({ "@type": "VideoObject", name: pick(r.title) || R.title, description: pick(r.desc) || R.seoDesc, thumbnailUrl: base + "/media/reviews/" + r.video + "-poster.webp", contentUrl: base + "/media/reviews/" + r.video + ".mp4", uploadDate: isoDate(r.date || "2026-11-14"), inLanguage: lang, publisher: { "@type": "Organization", name: set.brand_latin, url: base + "/" } }, r.page ? { url: base + "/" + lang + "/reviews/" + r.page + "/" } : {}, r.duration ? { duration: r.duration } : {}, r.transcript && (r.transcript[lang] || r.transcript.en) ? { transcript: r.transcript[lang] || r.transcript.en } : {}) })) }).replace(/</g, "\\u003c") + '</script>' : '';
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(R.seoTitle) + '</title><meta name="description" content="' + esc(R.seoDesc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/reviews/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/reviews/"><link rel="canonical" href="' + base + '/' + lang + '/reviews/">'
    + '<meta property="og:title" content="' + esc(R.seoTitle) + '"><meta property="og:description" content="' + esc(R.seoDesc) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + base + '/' + lang + '/reviews/"><meta property="og:site_name" content="' + esc(set.brand_latin) + '"><meta property="og:locale" content="' + R.locale + '">' + (feat ? '<meta property="og:image" content="' + base + '/media/reviews/' + feat.video + '-poster.webp">' : '')
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + vidLd + analytics(lang, set).head + '</head><body>';
  const hdr = siteHeader(lang, c, "reviews/");
  const WALL = { ar: "كل فيديوهات ضيوفنا", en: "All our guest videos", fr: "Toutes les vidéos de nos voyageurs", de: "Alle Videos unserer Gäste", it: "Tutti i video dei nostri ospiti" }[lang];
  /* guest messages: words a guest wrote to us on WhatsApp, shared with their OK, shown as a framed card with the text beside it */
  const MSG = { ar: ["رسائل من ضيوفنا", "رسالة على واتساب أثناء الرحلة", "الترجمة", "رسالة من ضيفنا"], en: ["Messages from our guests", "WhatsApp message, sent during the trip", "", "A message from our guest"], fr: ["Messages de nos voyageurs", "Message WhatsApp, envoyé pendant le voyage", "Traduction", "Message de notre voyageur"], de: ["Nachrichten unserer Gäste", "WhatsApp-Nachricht, während der Reise geschickt", "Übersetzung", "Nachricht unseres Gastes"], it: ["Messaggi dei nostri ospiti", "Messaggio WhatsApp, inviato durante il viaggio", "Traduzione", "Messaggio del nostro ospite"] }[lang];
  const msgs = (c.reviews_messages || []).map(m => {
    const tr = m.lang !== lang && m.tr && m.tr[lang];
    const when = new Date(m.date + "T12:00:00Z").toLocaleDateString(HTML_LANG[lang], { month: "long", year: "numeric", timeZone: "UTC" });
    return '<figure class="rev-msg"><div class="rev-fr"><img src="/media/reviews/' + esc(m.image) + '.webp" srcset="/media/reviews/' + esc(m.image) + '-sm.webp 540w, /media/reviews/' + esc(m.image) + '.webp 1080w" sizes="(max-width:700px) 86vw, 360px" width="1080" height="1350" loading="lazy" alt="' + esc(MSG[3] + " " + m.name + ": " + m.text) + '"></div>'
      + '<figcaption><blockquote lang="' + esc(m.lang) + '" dir="auto">' + esc(m.text) + '</blockquote>' + (tr ? '<p class="rev-msg-tr"><b>' + esc(MSG[2]) + '</b> ' + esc(tr) + '</p>' : '')
      + '<p class="rev-msg-who"><strong>' + esc(m.name) + '</strong><span>' + esc(MSG[1]) + ' · ' + esc(when) + '</span></p></figcaption></figure>';
  }).join("");
  const msgBox = msgs ? '<div class="rev-msgs"><p class="rev-wall-t"><span>' + esc(MSG[0]) + '</span></p>' + msgs + '</div>' : '';
  const list = cards ? '<div class="rev-wall"><p class="rev-wall-t"><span>' + esc(WALL) + '</span></p><div class="rev-grid">' + cards + '</div></div>' : '<p class="rev-empty">' + esc(R.empty) + '</p>';
  /* TripAdvisor: a navy card at the top of the page, linking to the Abu Khalid reviews (no third-party script, no review text copied) */
  const TA_URL = set.tripadvisor_url || "https://www.tripadvisor.com.eg/Attraction_Review-g294201-d33028807-Reviews-Abu_Khalid_Tourist_Transport_in_Cairo-Cairo_Cairo_Governorate.html";
  const TA_UI = {
    ar: ["شوف تقييمات العملاء على TripAdvisor", "تقييمات حقيقية من عملاء زاروا القاهرة مع أبو خالد.", "اقرأ التقييمات"],
    en: ["See client reviews on TripAdvisor", "Real reviews from clients who visited Cairo with Abu Khalid.", "Read reviews"],
    fr: ["Voir les avis clients sur TripAdvisor", "Des avis réels de clients venus au Caire avec Abu Khalid.", "Lire les avis"],
    de: ["Kundenbewertungen auf TripAdvisor ansehen", "Echte Bewertungen von Gästen, die mit Abu Khalid in Kairo unterwegs waren.", "Bewertungen lesen"],
    it: ["Guarda le recensioni dei clienti su TripAdvisor", "Recensioni reali di clienti che hanno visitato il Cairo con Abu Khalid.", "Leggi le recensioni"]
  }[lang];
  const TA = '<div class="ta-card"><span class="ta-stars" aria-hidden="true">★★★★★</span><p class="ta-t">' + esc(TA_UI[0]) + '</p>' + (set.tripadvisor_rating ? '<p class="ta-t">' + arDigits(set.tripadvisor_rating, lang) + ' / ' + arDigits(5, lang) + ' · ' + arDigits(set.tripadvisor_count, lang) + '</p>' : '') + '<p class="ta-d">' + esc(TA_UI[1]) + '</p><a class="ta-btn" target="_blank" rel="noopener" href="' + TA_URL + '">' + esc(TA_UI[2]) + '</a></div>';
  /* Instagram: the highlight with real client videos, same card style as the TripAdvisor one */
  const IG_URL = "https://www.instagram.com/s/aGlnaGxpZ2h0OjE3OTY1MzE5ODc5NDQ2NTg1?story_media_id=3159125926405558390&cnvx=bjJlYm0wZXFuejE2";
  const IG_UI = {
    ar: ["شوف لحظات حقيقية من رحلاتنا", "فيديوهات من جولاتنا في القاهرة وتوصيل المطار والسواق الخاص مع مسافرين من كل مكان.", "شوف الفيديوهات على Instagram"],
    en: ["Watch real moments from our trips", "Videos from our Cairo tours, airport transfers and private drivers with travelers from around the world.", "Watch on Instagram"],
    fr: ["Découvrez de vrais moments de nos voyages", "Des vidéos de nos circuits au Caire, transferts aéroport et chauffeurs privés.", "Voir sur Instagram"],
    de: ["Echte Momente aus unseren Reisen", "Videos von unseren Touren in Kairo, Flughafentransfers und Privatfahrern.", "Auf Instagram ansehen"],
    it: ["Guarda momenti reali dei nostri viaggi", "Video dei nostri tour al Cairo, transfer aeroportuali e autisti privati.", "Guarda su Instagram"]
  }[lang];
  const IG = '<div class="ig-card"><span class="ig-ic" aria-hidden="true">&#9654;</span><p class="ig-t">' + esc(IG_UI[0]) + '</p><p class="ig-d">' + esc(IG_UI[1]) + '</p><a class="ig-btn" target="_blank" rel="noopener" href="' + IG_URL + '">' + esc(IG_UI[2]) + '</a></div>';

  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + hdr
    + '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(brand) + '</p><h1>' + esc(R.title) + '</h1><p class="sub">' + esc(R.intro) + '</p></div></section>'
    + '<section class="sec"><div class="wrap">' + feat.map((r, i) => featuredReview(lang, r, wa, false, i)).join("") + '<div class="ta-row">' + TA + IG + '</div>' + msgBox + list + '<p class="svc-cta"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(L_HELLO(lang)) + '">' + ic("chat") + esc(R.cta) + '</a></p></div></section>'
    + longCopy(lang, "reviews")
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + '</body></html>';
}
const L_HELLO = lang => ({ ar: "مرحبًا {B}، عايز أحجز رحلة.", en: "Hello {B}, I'd like to book a trip.", fr: "Bonjour {B}, je souhaite réserver un voyage.", de: "Hallo {B}, ich möchte eine Reise buchen.", it: "Ciao {B}, vorrei prenotare un viaggio." })[lang];

/* ---------- about page: the founder, with his own story and figures ---------- */
function renderAbout(lang, c) {
  const ar = lang === "ar", A = c.about[lang], set = c.settings;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const wa = text => waLink(set.whatsapp, text.split("{B}").join(brand));
  const ld = { "@context": "https://schema.org", "@type": "AboutPage", name: A.seoTitle, inLanguage: lang, url: base + "/" + lang + "/about/",
    mainEntity: { "@type": "Person", name: A.name.split(" – ")[0], alternateName: "Abu Khaled", jobTitle: A.role, worksFor: { "@type": "Organization", name: brand, url: base + "/" + lang + "/" }, image: base + "/media/about-ramadan.webp" } };
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(A.seoTitle) + '</title><meta name="description" content="' + esc(A.seoDesc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/about/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/about/"><link rel="canonical" href="' + base + '/' + lang + '/about/">'
    + '<meta property="og:title" content="' + esc(A.seoTitle) + '"><meta property="og:description" content="' + esc(A.seoDesc) + '"><meta property="og:type" content="profile"><meta property="og:url" content="' + base + '/' + lang + '/about/"><meta property="og:site_name" content="' + esc(set.brand_latin) + '"><meta property="og:image" content="' + esc(base + '/media/about-ramadan.webp') + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script></head><body>';
  const hdr = siteHeader(lang, c, "about/");
  const stats = '<div class="ab-stats">' + A.stats.map(x => '<div class="ab-stat"><b' + (x[0] === clientsNow(set) + "+" ? clientsAttrs(set) + ' data-plus' : '') + '>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>').join("") + '</div>';
  const body = '<section class="sec ab-sec"><div class="wrap ab-grid"><figure class="ab-photo"><img src="/media/about-ramadan.webp" alt="' + esc(A.photo_alt) + '" width="800" height="1000" loading="eager" fetchpriority="high"></figure>'
    + '<div class="ab-text"><p class="eyebrow">' + esc(A.eyebrow) + '</p><h1>' + esc(A.title) + '</h1><p class="ab-name">' + esc(A.name) + ' · ' + esc(A.role) + '</p>' + stats
    + A.paras.map(p => '<p class="ab-p">' + esc(p) + '</p>').join("")
    + '<blockquote class="ab-quote">' + esc(A.quote) + '</blockquote>'
    + '<p class="svc-cta"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(L_HELLO(lang)) + '">' + ic("chat") + esc(A.cta) + '</a></p></div></div></section>';
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + hdr + body
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + '' + clientsScript + '</body></html>';
}

/* home page: the latest articles, linking the blog to the home page (and the blog index) */
const TEASER_UI = { ar: { eyebrow: "من المدونة", title: "آخر مقالات من قلب القاهرة", all: "كل المقالات" }, en: { eyebrow: "From the blog", title: "Latest from the blog", all: "All articles" }, fr: { eyebrow: "Du blog", title: "Derniers articles", all: "Tous les articles" }, de: { eyebrow: "Aus dem Blog", title: "Neueste Artikel", all: "Alle Artikel" }, it: { eyebrow: "Dal blog", title: "Ultimi articoli", all: "Tutti gli articoli" } };
function blogTeaser(lang, c) {
  const posts = blogPosts(c, lang).slice(0, 2);
  if (!posts.length) return "";
  const T = TEASER_UI[lang];
  const cards = posts.map(p => '<a class="bl-card" href="/' + lang + '/blog/' + esc(p.slug) + '/"><figure><img src="' + esc(p.cover) + '" alt="' + esc(p.cover_alt[lang]) + '" width="720" height="480" loading="lazy"></figure><div class="bl-meta"><time>' + esc(p.date) + '</time></div><h3>' + esc(p.title[lang]) + '</h3><p>' + esc(p.excerpt[lang]) + '</p></a>').join("");
  return '<section class="sec bl-teaser" id="s-blog"><div class="wrap">' + '<p class="eyebrow">' + esc(T.eyebrow) + '</p><div class="bl-head"><h2>' + esc(T.title) + '</h2><a class="svc-more" href="/' + lang + '/blog/">' + esc(T.all) + '</a></div><div class="bl-grid">' + cards + '</div></div></section>';
}

/* ---------- blog: an index and one page per article. Drafts only appear when PREVIEW=1 (for review, never on the live site) ---------- */
const BLOG_UI = {
  ar: { name: "من قلب القاهرة", intro: "نصايح عملية لزيارة القاهرة والجيزة والساحل، من حد بيعرف الطرق كويس.", more: "اقرأ المقال", soon: "قريبًا مقالات بالعربي.", back: "كل المقالات", min: "دقايق قراءة", cta: "احجز سواق خاص على واتساب", seoTitle: "من قلب القاهرة | مدونة رحلة القاهرة", seoDesc: "نصايح عملية لزيارة القاهرة والجيزة والساحل الشمالي، من سواقين بيعرفوا الطرق.", locale: "ar_EG" },
  en: { name: "From Cairo", intro: "Practical advice for visiting Cairo, Giza and the coast, from drivers who know the roads.", more: "Read the article", soon: "Articles in English are coming soon.", back: "All articles", min: "min read", cta: "Book a private driver on WhatsApp", seoTitle: "From Cairo | Cairo Voyage blog", seoDesc: "Practical advice for visiting Cairo, Giza and the North Coast, from drivers who know the roads.", locale: "en_US" },
  fr: { name: "Depuis Le Caire", soon: "Les articles en français arrivent bientôt.", more: "Lire l'article", back: "Tous les articles", min: "min de lecture", cta: "Réserver un chauffeur sur WhatsApp", seoTitle: "Depuis Le Caire | Blog Cairo Voyage", seoDesc: "Conseils pratiques pour visiter Le Caire, Gizeh et la Côte Nord avec un chauffeur privé : itinéraires, horaires et astuces locales.", locale: "fr_FR", intro: "Conseils pratiques pour visiter Le Caire, Gizeh et la Côte Nord." },
  de: { name: "Aus Kairo", soon: "Artikel auf Deutsch folgen bald.", more: "Artikel lesen", back: "Alle Artikel", min: "Min. Lesezeit", cta: "Privatfahrer per WhatsApp buchen", seoTitle: "Aus Kairo | Cairo Voyage Blog", seoDesc: "Praktische Tipps für Kairo, Gizeh und die Nordküste mit privatem Fahrer: Routen, Zeiten und lokale Hinweise für Ihre Reise.", locale: "de_DE", intro: "Praktische Tipps für Kairo, Gizeh und die Nordküste." },
  it: { name: "Dal Cairo", soon: "Gli articoli in italiano arrivano presto.", more: "Leggi l'articolo", back: "Tutti gli articoli", min: "min di lettura", cta: "Prenota un autista su WhatsApp", seoTitle: "Dal Cairo | Blog Cairo Voyage", seoDesc: "Consigli pratici per visitare il Cairo, Giza e la Costa Nord con un autista privato: itinerari, orari e suggerimenti locali.", locale: "it_IT", intro: "Consigli pratici per visitare il Cairo, Giza e la Costa Nord." }
};
const blogPosts = (c, lang) => (c.blog || []).filter(p => p.body && p.body[lang] && ((!p.draft && !(c.today && p.date > c.today)) || c.previewDrafts)).slice().sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
function blogHead(lang, c, title, desc, path, extra) {
  const set = c.settings, base = (set.site_url || "").replace(/\/$/, "");
  return '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (lang === "ar" ? "rtl" : "ltr") + '" data-site="' + (lang === "ar" ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(title) + '</title><meta name="description" content="' + esc(desc) + '"><link rel="canonical" href="' + base + '/' + lang + '/' + path + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/' + path + '">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/' + path + '">'
    + '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '"><meta property="og:site_name" content="' + esc(set.brand_latin) + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head + (extra || '') + '</head><body>';
}
function blogHeader(lang, c, section) {
  const set = c.settings, ar = lang === "ar";
  return siteHeader(lang, c, "blog/");
}
function blogFoot(lang, c) {
  const set = c.settings, ar = lang === "ar", brand = ar ? set.brand_ar : set.brand_latin;
  return '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>';
}
function renderBlog(lang, c) {
  const B = BLOG_UI[lang], set = c.settings, base = (set.site_url || "").replace(/\/$/, "");
  const posts = blogPosts(c, lang);
  const cards = posts.map((p, i) => {
    const t = p.title[lang], ex = p.excerpt[lang], sm = coverSm(p.cover), wd = /^\/media\/blog\//.test(p.cover) ? [480, 720] : [360, 800];
    const mins = Math.max(2, Math.round(postWords(p.body[lang]) / 220));
    return '<a class="bl-card' + (i === 0 ? ' bl-feat' : '') + '" href="/' + lang + '/blog/' + esc(p.slug) + '/"><figure><img src="' + esc(i === 0 || !sm ? p.cover : sm) + '"' + (sm ? ' srcset="' + esc(sm) + ' ' + wd[0] + 'w, ' + esc(p.cover) + ' ' + wd[1] + 'w" sizes="' + (i === 0 ? '(max-width: 820px) 100vw, 640px' : '(max-width: 640px) 100vw, 380px') + '"' : '') + ' alt="' + esc(p.cover_alt[lang]) + '" width="720" height="480"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"></figure><div class="bl-txt"><div class="bl-meta"><time datetime="' + esc(p.date) + '">' + esc(p.date) + '</time> · ' + (lang === "ar" ? esc(arCount(mins, lang, "", ["دقيقة قراءة", "دقيقتين قراءة", "{n} دقايق قراءة", "{n} دقيقة قراءة"]).replace("{n}", mins)) : mins + ' ' + esc(B.min)) + '</div><h2>' + esc(t) + '</h2><p>' + esc(ex) + '</p><span class="bl-more">' + esc(B.more) + (lang === "ar" ? ' ←' : ' →') + '</span></div></a>';
  }).join("");
  const title = B.seoTitle, desc = B.seoDesc;
  const head = blogHead(lang, c, title, desc, "blog/", '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@type": "Blog", name: B.name, inLanguage: lang, url: base + "/" + lang + "/blog/" }).replace(/</g, "\\u003c") + '</script>');
  return head + '<div id="site" class="' + (lang === "ar" ? "ar" : "lt") + ' page-guide">' + blogHeader(lang, c)
    + '<header class="bl-top bl-ix"><div class="wrap"><p class="eyebrow">' + esc(set.brand_latin) + '</p><h1>' + esc(B.name) + '</h1><p class="sub">' + esc(B.intro) + '</p></div></header>'
    + '<section class="sec"><div class="wrap">' + (cards ? '<div class="bl-grid">' + cards + '</div>' : '<p class="rev-empty">' + esc(B.soon) + '</p>') + '<p class="svc-cta"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + waLink(set.whatsapp, B.cta) + '">' + ic("chat") + esc(B.cta) + '</a></p></div></section>'
    + blogFoot(lang, c) + waKit(lang, c) + '</div>' + analytics(lang, set).body + '</body></html>';
}
/* internal links at the end of every article: the services and prices that the article is about */
const RELATED_UI = {
  ar: { title: "محتاج تكمل؟", links: [["private-driver-cairo/", "سواق خاص باليوم في القاهرة"], ["prices/", "كل الأسعار"], ["north-coast/", "الساحل الشمالي"], ["gallery/", "مكتبة الصور"]] },
  en: { title: "Read next", links: [["private-driver-cairo/", "Private driver in Cairo, by the day"], ["prices/", "All prices"], ["north-coast/", "The North Coast"], ["gallery/", "Photo library"]] },
  fr: { title: "À lire ensuite", links: [["private-driver-cairo/", "Chauffeur privé au Caire"], ["prices/", "Tous les tarifs"], ["north-coast/", "La Côte Nord"], ["gallery/", "Photothèque"]] },
  de: { title: "Als Nächstes lesen", links: [["private-driver-cairo/", "Privatfahrer in Kairo"], ["prices/", "Alle Preise"], ["north-coast/", "Die Nordküste"], ["gallery/", "Fotogalerie"]] },
  it: { title: "Continua a leggere", links: [["private-driver-cairo/", "Autista privato al Cairo"], ["prices/", "Tutti i prezzi"], ["north-coast/", "La Costa Nord"], ["gallery/", "Galleria"]] }
};
/* article extras: short answer box, key facts, comparison table, tip, list, FAQ (all plain HTML + CSS, no script) */
const POST_UI = {
  ar: { answer: "الإجابة المختصرة", toc: "في المقال ده", faq: "أسئلة بتتسأل كتير", tip: "نصيحة" },
  en: { answer: "Short answer", toc: "In this article", faq: "Questions people ask", tip: "Tip" },
  fr: { answer: "En bref", toc: "Dans cet article", faq: "Questions fréquentes", tip: "Conseil" },
  de: { answer: "Kurz gesagt", toc: "In diesem Artikel", faq: "Häufige Fragen", tip: "Tipp" },
  it: { answer: "In breve", toc: "In questo articolo", faq: "Domande frequenti", tip: "Consiglio" }
};
const postWords = body => body.reduce((n, b) => n + JSON.stringify(b.slice(1)).split(/\s+/).length, 0);
/* the small cover (-sm.webp, 360 px wide) is served to phones when it exists */
const coverSm = cover => { try { const p = require("path"), f = p.join(__dirname, "..", cover.replace(/\.webp$/, "-sm.webp")); return /\.webp$/.test(cover) && require("fs").existsSync(f) ? cover.replace(/\.webp$/, "-sm.webp") : ""; } catch (e) { return ""; } };
/* tap to play: the poster is a link to the file, and the player is created only when it is tapped */
const TAP_PLAY = '<script>document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest(".wv-play");if(!a)return;e.preventDefault();var v=document.createElement("video");v.setAttribute("controlsList","nodownload noplaybackrate");v.setAttribute("disablePictureInPicture","");v.src=a.getAttribute("href");v.poster=a.querySelector("img").src;v.controls=true;v.autoplay=true;v.playsInline=true;v.setAttribute("playsinline","");v.width=540;v.height=960;a.parentNode.replaceChild(v,a);var p=v.play();if(p&&p.catch)p.catch(function(){});});</script>';
function renderPost(lang, c, post) {
  const B = BLOG_UI[lang], U = POST_UI[lang], set = c.settings, base = (set.site_url || "").replace(/\/$/, "");
  const t = post.title[lang], ex = post.excerpt[lang], body = post.body[lang];
  const h2s = body.filter(b => b[0] === "h2");
  let hi = 0, faqLd = null, clipLd = null;
  const blocks = body.map(b => {
    if (b[0] === "h2") return (hi === 0 ? '<!--TOC-->' : '') + '<h2 id="s' + (++hi) + '">' + esc(b[1]) + '</h2>';
    if (b[0] === "p") return '<p>' + esc(b[1]) + '</p>';
    if (b[0] === "answer") return '<div class="bl-answer"><p class="bl-k">' + esc(U.answer) + '</p><p>' + esc(b[1]) + '</p></div>';
    if (b[0] === "facts") return '<dl class="bl-facts">' + b[1].map(f => '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>').join("") + '</dl>';
    if (b[0] === "table") return '<div class="bl-tw"><table class="bl-table"><thead><tr>' + b[1].map(h => '<th scope="col">' + esc(h) + '</th>').join("") + '</tr></thead><tbody>' + b[2].map(row => '<tr>' + row.map((v, i) => i === 0 ? '<th scope="row">' + esc(v) + '</th>' : '<td data-l="' + esc(b[1][i]) + '">' + esc(v) + '</td>').join("") + '</tr>').join("") + '</tbody></table></div>';
    if (b[0] === "tip") return '<aside class="bl-tip"><p class="bl-k">' + esc(U.tip) + '</p><p>' + esc(b[1]) + '</p></aside>';
    if (b[0] === "list") return '<ul class="bl-list">' + b[1].map(i => '<li>' + esc(i) + '</li>').join("") + '</ul>';
    if (b[0] === "steps") return '<ol class="bl-steps">' + b[1].map(i => '<li>' + esc(i) + '</li>').join("") + '</ol>';
    if (b[0] === "faq") { faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: b[1].map(q => ({ "@type": "Question", name: q[0], acceptedAnswer: { "@type": "Answer", text: q[1] } })) };
      return '<h2 id="s-faq">' + esc(U.faq) + '</h2><div class="bl-faq">' + b[1].map(q => '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>').join("") + '</div>'; }
    if (b[0] === "duo") return '<div class="bl-duo">' + b[1].map(g => '<figure><img src="' + esc(g[0]) + '" alt="' + esc(g[1]) + '" loading="lazy" decoding="async" width="640" height="800"><figcaption>' + esc(g[1]) + '</figcaption></figure>').join("") + '</div>';
    if (b[0] === "times") return '<ol class="bl-times">' + b[1].map(r => '<li><time>' + esc(r[0]) + '</time><span>' + esc(r[1]) + '</span></li>').join("") + '</ol>';
    if (b[0] === "map") return fayoumMap(b[1]);
    if (b[0] === "clip") { clipLd = { "@context": "https://schema.org", "@type": "VideoObject", name: b[3], description: b[4], inLanguage: b[6], thumbnailUrl: base + b[2], contentUrl: base + b[1], uploadDate: post.date + "T00:00:00+02:00", duration: "PT" + b[5] + "S" };
      return '<figure class="bl-clip"><div class="wv-media"><a class="wv-play" href="' + esc(b[1]) + '" aria-label="' + esc(WEEKLY_UI[lang].play + CL(lang) + b[3]) + '"><img src="' + esc(b[2]) + '" alt="' + esc(b[3]) + '" width="540" height="960" loading="lazy" decoding="async"><span class="wv-btn" aria-hidden="true"></span></a></div><figcaption><b>' + esc(b[3]) + '</b><span>' + esc(b[4]) + '</span></figcaption></figure>'; }
    if (b[0] === "video") return '<figure class="bl-video"><video controlsList="nodownload noplaybackrate" disablePictureInPicture src="' + esc(b[1]) + '" controls playsinline preload="metadata"' + (post.video && post.video.poster ? ' poster="' + esc(post.video.poster) + '"' : '') + '></video></figure>';
    if (b[0] === "img") { const w = b[3] || 900, h = b[4] || 1200; return '<figure class="bl-img"><img src="' + esc(b[1]) + '" alt="' + esc(b[2]) + '" loading="lazy" decoding="async" width="' + w + '" height="' + h + '"><figcaption>' + esc(b[2]) + '</figcaption></figure>'; }
    if (b[0] === "link") { const m = /\/blog\/([^/]+)\/$/.exec(b[2]); if (m && !blogPosts(c, lang).some(p => p.slug === m[1])) return ''; /* link to an article that is not out yet: hidden until its date */ }
    if (b[0] === "link") return '<p class="bl-link"><a href="' + esc(b[2]) + '">' + esc(b[1]) + '</a></p>';
    if (b[0] === "cta") return '<p class="bl-cta"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + waLink(set.whatsapp, B.cta) + '">' + ic("chat") + esc(b[1]) + '</a></p>';
    return '';
  }).join("");
  /* a table of contents when the article has 4 sections or more (jump links, no script) */
  const hasFaq = body.some(b => b[0] === "faq");
  const toc = h2s.length >= 4 ? '<nav class="bl-toc" aria-label="' + esc(U.toc) + '"><p class="bl-k">' + esc(U.toc) + '</p><ol>' + h2s.map((h, i) => '<li><a href="#s' + (i + 1) + '">' + esc(h[1]) + '</a></li>').join("") + (hasFaq ? '<li><a href="#s-faq">' + esc(U.faq) + '</a></li>' : '') + '</ol></nav>' : '';
  const mins = Math.max(2, Math.round(postWords(body) / 220));
  const sm = coverSm(post.cover);
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: t, description: ex, inLanguage: lang, datePublished: post.date, dateModified: post.updated || post.date, image: base + post.cover, author: { "@type": "Person", name: "Ramadan Mamdouh Younis", alternateName: "Abu Khaled" }, publisher: { "@type": "Organization", name: set.brand_latin, url: base + "/" + lang + "/" }, mainEntityOfPage: base + "/" + lang + "/blog/" + post.slug + "/" };
  const ldTags = '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script>' + (faqLd ? '<script type="application/ld+json">' + JSON.stringify(faqLd).replace(/</g, "\\u003c") + '</script>' : '') + (clipLd ? '<script type="application/ld+json">' + JSON.stringify(clipLd).replace(/</g, "\\u003c") + '</script>' : '');
  const wd = /^\/media\/blog\//.test(post.cover) ? [480, 720] : [360, 800]; /* blog covers are 3:2 crops made for the article (480 and 720 px wide) */
  const srcset = sm ? esc(sm) + ' ' + wd[0] + 'w, ' + esc(post.cover) + ' ' + wd[1] + 'w' : '';
  const preload = sm ? '<link rel="preload" as="image" href="' + esc(post.cover) + '" imagesrcset="' + srcset + '" imagesizes="(max-width: 600px) 100vw, 920px" fetchpriority="high">' : '';
  const head = blogHead(lang, c, (post.seo_title && post.seo_title[lang] || t) + " | " + set.brand_latin, ex, "blog/" + post.slug + "/", '<meta property="og:type" content="article"><meta property="og:image" content="' + esc(base + post.cover) + '">' + preload + ldTags);
  const img = '<img src="' + esc(post.cover) + '"' + (sm ? ' srcset="' + srcset + '" sizes="(max-width: 600px) 100vw, 920px"' : '') + ' alt="' + esc(post.cover_alt[lang]) + '" width="720" height="480" fetchpriority="high" decoding="async">';
  return head + '<div id="site" class="' + (lang === "ar" ? "ar" : "lt") + ' page-guide">' + blogHeader(lang, c)
    + '<article class="bl-post"><header class="bl-top"><div class="wrap"><p class="bl-back"><a href="/' + lang + '/blog/">← ' + esc(B.back) + '</a></p><p class="eyebrow">' + esc(B.name) + ' · <time datetime="' + esc(post.date) + '">' + esc(post.date) + '</time> · ' + (lang === "ar" ? esc(arCount(mins, lang, "", ["دقيقة قراءة", "دقيقتين قراءة", "{n} دقايق قراءة", "{n} دقيقة قراءة"]).replace("{n}", mins)) : mins + ' ' + esc(B.min)) + '</p><h1>' + esc(t) + '</h1><p class="sub">' + esc(ex) + '</p></div></header>'
    + '<figure class="bl-cover">' + img + '</figure>'
    + '<div class="wrap bl-body">' + blocks.replace('<!--TOC-->', toc) + '</div>'
    + '<div class="wrap bl-related"><h2 class="svc-h">' + esc(RELATED_UI[lang].title) + '</h2><ul>' + RELATED_UI[lang].links.map(l => '<li><a href="/' + lang + '/' + l[0] + '">' + esc(l[1]) + '</a></li>').join("") + '</ul></div></article>'
    + blogFoot(lang, c) + waKit(lang, c) + '</div>' + analytics(lang, set).body + (clipLd ? TAP_PLAY : '') + '</body></html>';
}

/* ---------- prices page: hourly and airport tables, notes (all prices in US dollars) ---------- */
const PRICE_LINK = { ar: "الأسعار", en: "Prices", fr: "Tarifs", de: "Preise", it: "Prezzi" };
function renderPrices(lang, c) {
  const ar = lang === "ar", P = c.prices[lang], set = c.settings;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const wa = text => waLink(set.whatsapp, text.split("{B}").join(brand));
  const table = (head, rows) => '<div class="pt-wrap"><table class="pt"><thead><tr>' + head.map(h => '<th scope="col">' + esc(h) + '</th>').join("") + '</tr></thead><tbody>'
    + rows.map(r => '<tr>' + r.map((v, i) => i === 1 ? '<td class="pt-price">' + esc(v) + '</td>' : '<td>' + esc(v) + '</td>').join("") + '</tr>').join("") + '</tbody></table></div>';
  const ld = { "@context": "https://schema.org", "@type": "PriceSpecification", name: P.title, url: base + "/" + lang + "/prices/" };
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(P.seo_title) + '</title><meta name="description" content="' + esc(P.seo_desc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/prices/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/prices/"><link rel="canonical" href="' + base + '/' + lang + '/prices/">'
    + '<meta property="og:title" content="' + esc(P.seo_title) + '"><meta property="og:description" content="' + esc(P.seo_desc) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + base + '/' + lang + '/prices/"><meta property="og:site_name" content="' + esc(set.brand_latin) + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script></head><body>';
  const hdr = siteHeader(lang, c, "prices/");
  const body = '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(brand) + '</p><h1>' + esc(P.title) + '</h1><p class="sub">' + esc(P.intro) + '</p></div></section>'
    + calcSection(lang, c, set, s => '<div class="sec-head"><p class="eyebrow">' + esc(s.eyebrow) + '</p><h2>' + md(s.title) + '</h2>' + (s.intro ? '<p>' + esc(s.intro) + '</p>' : '') + '</div>')
    + '<section class="sec"><div class="wrap"><h2 class="svc-h">' + esc(P.h_hourly) + '</h2>' + table(P.headers_hourly, P.rows_hourly)
    + '<h2 class="svc-h">' + esc(P.h_air) + '</h2>' + table(P.headers_air, P.rows_air)
    + '<ul class="svc-list">' + P.notes.map(n => '<li>' + esc(n) + '</li>').join("") + '</ul>'
    + trustBox(lang, c)
    + '<p class="svc-cta"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa("Hello {B}") + '">' + ic("chat") + esc(P.cta) + '</a> <a class="btn btn-ghost pr-book" href="/' + lang + '/book/">' + esc(BOOK_BTN[lang]) + '</a> <a class="svc-more" href="/' + lang + '/offers/">' + esc(P.offer_link) + '</a></p></div></section>';
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + hdr + body
    + longCopy(lang, "prices")
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + '</body></html>';
}



/* the places, tips and services of the existing guide, kept under the encyclopedia (Arabic) */
function guideListOnly(lang, c) {
  const full = renderGuide(lang, c);
  const start = full.indexOf('<section class="sec guide-list">');
  if (start < 0) return "";
  const end = full.indexOf('</section>', start) + '</section>'.length;
  return '<section class="sec enc-places" id="places"><div class="wrap"><h2 class="enc-places-h">' + esc(ENC_UI[lang] ? ENC_UI[lang].places : "") + '</h2></div>' + full.slice(start + '<section class="sec guide-list">'.length, end - '</section>'.length) + '</section>';
}
/* ---------- Cairo & Giza encyclopedia: one page per language (text in content/encyclopedia/<lang>.txt) ---------- */
const ENC_UI = {
  ar: { title: "دليل القاهرة والجيزة", toc: "الفهرس", intro: "مقدمة ومنهج إعداد الموسوعة", cta: "عايز تزور أي مكان من دول بسواق خاص؟", btn: "احجز عبر واتساب", wa: "واتساب", msg: "مرحبًا {B}، عايز أحجز سواق لزيارة: موسوعة القاهرة والجيزة", search: "ابحث في الدليل", searchPh: "اكتب كلمة أو جملة، مثلاً: خان الخليلي", none: "مافيش نتايج، جرب كلمة تانية", count: "عدد النتائج", places: "الأماكن وإزاي توصلها", desc: "موسوعة سياحية عن القاهرة والجيزة: الأهرامات والمتاحف والقاهرة الإسلامية والأسواق والطعام ورحلات قريبة." },
  de: { title: "Kairo- und Gizeh-Führer", toc: "Inhalt", intro: "Einleitung und Methode", cta: "Möchten Sie einen dieser Orte mit einem Privatfahrer besuchen?", btn: "Auf WhatsApp buchen", wa: "WhatsApp", msg: "Hallo {B}, ich möchte einen Fahrer für die Enzyklopädie Kairo und Gizeh buchen", search: "Im Führer suchen", searchPh: "Wort oder Satz eingeben, z. B. Khan el-Khalili", none: "Keine Treffer, versuchen Sie ein anderes Wort", count: "Treffer", places: "Orte und Anfahrt", desc: "Touristische Enzyklopädie von Kairo und Giza: Pyramiden, Museen, islamisches Kairo, Märkte, Essen und Ausflüge in die Umgebung." },
  it: { title: "Guida del Cairo e di Giza", toc: "Indice", intro: "Introduzione e metodo", cta: "Vuoi visitare uno di questi luoghi con un autista privato?", btn: "Prenota su WhatsApp", wa: "WhatsApp", msg: "Ciao {B}, vorrei prenotare un autista per l'enciclopedia del Cairo e di Giza", search: "Cerca nella guida", searchPh: "Scrivi una parola o una frase, es. Khan el-Khalili", none: "Nessun risultato, prova un'altra parola", count: "Risultati", places: "Luoghi e come arrivarci", desc: "Enciclopedia turistica del Cairo e di Giza: piramidi, musei, Cairo islamica, mercati, cucina ed escursioni nei dintorni." },
  fr: { title: "Guide du Caire et de Gizeh", toc: "Sommaire", intro: "Introduction et méthode", cta: "Vous voulez visiter l'un de ces lieux avec un chauffeur privé ?", btn: "Réserver sur WhatsApp", wa: "WhatsApp", msg: "Bonjour {B}, je souhaite réserver un chauffeur pour l'encyclopédie du Caire et de Gizeh", search: "Rechercher dans le guide", searchPh: "Tapez un mot ou une phrase, ex. Khan el-Khalili", none: "Aucun résultat, essayez un autre mot", count: "Résultats", places: "Lieux et comment s'y rendre", desc: "Encyclopédie touristique du Caire et de Gizeh : les pyramides, les musées, le Caire islamique, les marchés, la gastronomie et les excursions proches." },
  en: { title: "Cairo & Giza guide", toc: "Contents", intro: "Introduction and method", cta: "Want to visit any of these places with a private driver?", btn: "Book on WhatsApp", wa: "WhatsApp", msg: "Hello {B}, I'd like to book a private driver for the Cairo & Giza encyclopedia", search: "Search the guide", searchPh: "Type a word or phrase, e.g. Khan el-Khalili", none: "No results, try another word", count: "Results", places: "Places and how to get there", desc: "A tourism encyclopedia of Cairo and Giza: the pyramids, museums, Islamic Cairo, markets, food and nearby trips." }
};
function renderEncyclopedia(lang, c) {
  const ar = lang === "ar", U = ENC_UI[lang] || ENC_UI.en, set = c.settings;
  const E = c.encyclopedia[lang] || c.encyclopedia.en;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const wa = text => waLink(set.whatsapp, text.split("{B}").join(brand));
  const paras = (arr, h) => arr.map(t => t.charAt(0) === "\u0001" ? '<' + (h || "h4") + ' class="enc-h">' + esc(t.slice(1)) + '</' + (h || "h4") + '>' : '<p>' + esc(t) + '</p>').join("");
  const chapters = E.chapters;
  const toc = '<nav class="enc-toc" aria-label="' + esc(U.toc) + '"><h2>' + esc(U.toc) + '</h2><ol>' + chapters.map(ch => '<li><a href="#ch-' + ch.num + '"><span class="n">' + ch.num + '</span>' + esc(ch.title) + '</a></li>').join("") + '</ol></nav>';
  /* every heading gets an id (t-<chapter>-<k>, same order as encTopics) so search results can link straight to it */
  const parasK = (arr, h, ch, kk) => arr.map(t => t.charAt(0) === "\u0001" ? '<' + (h || "h4") + ' class="enc-h" id="t-' + ch.num + '-' + (++kk.k) + '">' + esc(t.slice(1)) + '</' + (h || "h4") + '>' : '<p>' + esc(t) + '</p>').join("");
  const body = chapters.map(ch => { const kk = { k: 0 }; return '<details class="enc-ch" id="ch-' + ch.num + '"><summary><span class="n">' + ch.num + '</span><h2 class="t">' + esc(ch.title) + '</h2></summary><div class="enc-body">'
    + parasK(ch.blocks, "h3", ch, kk)
    + ch.sections.map(s => '<h3 id="t-' + ch.num + '-' + (++kk.k) + '"><span class="sn">' + esc(s.num) + '</span> ' + esc(s.title) + '</h3>' + parasK(s.blocks, null, ch, kk)).join("")
    + '</div></details>'; }).join("");
  const front = '<details class="enc-ch enc-front"><summary><h2 class="t">' + esc(U.intro) + '</h2></summary><div class="enc-body">' + paras(E.front, "h3") + '</div></details>';
  const cta = '<div class="enc-cta"><p>' + esc(U.cta) + '</p><a class="btn btn-acc" target="_blank" rel="noopener" href="' + wa(U.msg) + '">' + ic("chat") + esc(U.btn) + '</a></div>';
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(U.title + " | " + brand) + '</title><meta name="description" content="' + esc(U.desc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/guide/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/guide/"><link rel="canonical" href="' + base + '/' + lang + '/guide/">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/media/pwa/apple-touch-icon.png"><meta name="theme-color" content="#103F49">'
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head + '</head><body>';
  const hdr = siteHeader(lang, c, "guide/", '<a class="btn btn-acc btn-wa-h" target="_blank" rel="noopener" href="' + wa(U.msg) + '">' + ic("chat") + esc(U.wa) + '</a>');
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide enc-page">' + hdr
    + '<section class="sec guide-hero enc-hero"><div class="wrap"><p class="eyebrow">' + esc(brand) + '</p><h1>' + esc(U.title) + '</h1><p class="sub">' + esc(E.subtitle) + '</p></div></section>'
    + '<section class="sec enc-sec enc-qsec"><div class="wrap"><div class="enc-search" role="search"><label class="enc-search-l" for="encQ">' + esc(U.search) + '</label><input id="encQ" type="search" autocomplete="off" placeholder="' + esc(U.searchPh) + '" data-none="' + esc(U.none) + '" data-count="' + esc(U.count) + '"><p id="encCount" class="enc-count" aria-live="polite"></p><div id="encRes" class="ss-res" hidden></div></div></div></section>'
    + PP.topPlacesSection(lang, c)
    + '<section class="sec enc-sec enc-main"><div class="wrap">' + toc + front + body + cta + '</div></section>'
    + guideListOnly(lang, c)
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + '<script src="/assets/site-search.js?v=' + c.version + '" defer></script><script src="/assets/guide-search.js?v=' + c.version + '" defer></script>' + (PP.PP_LANGS.includes(lang) ? PP.PP_SCRIPT : '') + '</body></html>';
}

/* ---------- booking & cancellation terms (content/terms.json): only facts the owner gave ---------- */
function renderTerms(lang, c) {
  const ar = lang === "ar", T = c.terms[lang], set = c.settings;
  const brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const url = base + "/" + lang + "/terms/";
  const ld = { "@context": "https://schema.org", "@type": "WebPage", name: T.title, description: T.seo_desc, url, inLanguage: lang, publisher: { "@type": "Organization", name: set.brand_latin, url: base + "/" } };
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(T.seo_title) + '</title><meta name="description" content="' + esc(T.seo_desc) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/terms/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/terms/"><link rel="canonical" href="' + url + '">'
    + '<meta property="og:title" content="' + esc(T.seo_title) + '"><meta property="og:description" content="' + esc(T.seo_desc) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + url + '"><meta property="og:site_name" content="' + esc(set.brand_latin) + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script></head><body>';
  const hdr = siteHeader(lang, c, "terms/");
  const chk = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
  const ask = { ar: "مرحبًا، عندي سؤال عن شروط الحجز.", en: "Hello, I have a question about the booking terms.", fr: "Bonjour, j'ai une question sur les conditions de réservation.", de: "Hallo, ich habe eine Frage zu den Buchungsbedingungen.", it: "Ciao, ho una domanda sulle condizioni di prenotazione." }[lang];
  const body = '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(brand) + '</p><h1>' + esc(T.title) + '</h1><p class="sub">' + esc(T.intro) + '</p>' + (T.updated ? '<p class="tm-upd">' + esc(T.updated) + '</p>' : '') + '</div></section>'
    + '<section class="sec"><div class="wrap"><ul class="v2-terms tm-hl">' + T.highlights.map(h => '<li>' + chk + esc(h) + '</li>').join("") + '</ul>'
    + '<div class="tm-grid">' + T.sections.map((s, i) => '<div class="tm-card"><h2><span>' + arDigits(i + 1, lang) + '</span>' + esc(s.h) + '</h2><ul>' + s.items.map(t => '<li>' + esc(t) + '</li>').join("") + '</ul></div>').join("") + '</div>'
    + '<p class="svc-cta"><a class="btn btn-acc" target="_blank" rel="noopener" href="' + waLink(set.whatsapp, ask) + '">' + ic("chat") + esc(T.cta) + '</a></p></div></section>';
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + hdr + body
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + '</body></html>';
}

/* ---------- booking page /ar/book/ + /en/book/: car, dates, extras -> total -> WhatsApp. Body, css and js are in src/book/ ---------- */
const BOOK_BTN = { ar: "احجز وشوف السعر", en: "Book & see the price", fr: "Réserver et voir le prix", de: "Buchen & Preis sehen", it: "Prenota e vedi il prezzo" };
const BOOK_META = {
  ar: { t: "احجز سواق خاص في القاهرة | رحلة القاهرة", d: "اختار العربية واليوم وشوف السعر النهائي، وابعت الحجز على واتساب. يوم كامل من 80$، توصيل المطار من 40$، مفيش عربون." },
  en: { t: "Book a private driver in Cairo | Cairo Voyage", d: "Pick your car and dates, see the final price and send your booking on WhatsApp. Full day from $80, airport transfer from $40, no deposit." },
  fr: { t: "Réserver un chauffeur privé au Caire | Cairo Voyage", d: "Choisissez la voiture et les dates, voyez le prix final et envoyez la réservation sur WhatsApp. Journée dès 80 $, transfert aéroport dès 40 $, sans acompte." },
  de: { t: "Privatfahrer in Kairo buchen | Cairo Voyage", d: "Auto und Termine wählen, Endpreis sehen und die Buchung per WhatsApp senden. Ganzer Tag ab 80 $, Flughafentransfer ab 40 $, keine Anzahlung." },
  it: { t: "Prenota un autista privato al Cairo | Cairo Voyage", d: "Scegli auto e date, vedi il prezzo finale e invia la prenotazione su WhatsApp. Giornata da 80 $, transfer aeroporto da 40 $, nessun acconto." }
};
function renderBook(lang, c) {
  const ar = lang === "ar", set = c.settings, M = BOOK_META[lang];
  const base = (set.site_url || "").replace(/\/$/, ""), url = base + "/" + lang + "/book/";
  const B = p => require("fs").readFileSync(require("path").join(__dirname, "book", p), "utf8");
  const ld = { "@context": "https://schema.org", "@type": "WebPage", name: M.t, description: M.d, url, inLanguage: lang, publisher: { "@type": "Organization", name: set.brand_latin, url: base + "/" } };
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(M.t) + '</title><meta name="description" content="' + esc(M.d) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/book/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/book/"><link rel="canonical" href="' + url + '">'
    + '<meta property="og:title" content="' + esc(M.t) + '"><meta property="og:description" content="' + esc(M.d) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + url + '"><meta property="og:image" content="' + base + '/media/library/jetour-cars-airport-driver.webp"><meta property="og:site_name" content="' + esc(set.brand_latin) + '">'
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    + '<link rel="preload" as="image" href="/media/library/jetour-cars-airport-driver-sm.webp" imagesrcset="/media/library/jetour-cars-airport-driver-sm.webp 360w, /media/library/jetour-cars-airport-driver.webp 720w" imagesizes="(min-width:880px) 480px, 92vw">'
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '"><style>' + B("book.css") + '</style>' + analytics(lang, set).head
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script></head><body>';
  const brand = ar ? set.brand_ar : set.brand_latin;
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide page-book">' + siteHeader(lang, c, "book/") + B("body-" + lang + ".html")
    + '<footer class="foot"><div class="wrap"><span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + '</div><script>' + B("book.js") + '</script>' + analytics(lang, set).body + '</body></html>';
}

/* ---------- videos page (ar + en only): every video of that language, newest first; nothing loads until play ---------- */
function renderVideos(lang, c) {
  const ar = lang === "ar", set = c.settings, W = WEEKLY_UI[lang], vlang = (lang === "ar" || lang === "en") ? lang : "en";
  const brand = ar ? set.brand_ar : set.brand_latin;
  const base = (set.site_url || "").replace(/\/$/, "");
  const wa = text => waLink(set.whatsapp, text.split("{B}").join(brand));
  const today = cairoToday();
  /* every video of this language shows here from day one; the newest of those already featured on the home page comes first */
  const all = ((c.weekly || {}).videos || []).filter(v => v.visible !== false && v.start && v.video && (v.added || v.start) <= today)
    .map(v => v.lang !== lang && v.tr && v.tr[lang] ? Object.assign({}, v, v.tr[lang], { trd: true }) : v); /* title and text in the page's language; the film keeps its own */
  const own = v => v.lang === vlang ? 0 : 1;
  const vids = all.filter(v => v.start <= today).sort((a, b) => a.start === b.start ? 0 : a.start < b.start ? 1 : -1).concat(all.filter(v => v.start > today).sort((a, b) => a.start < b.start ? -1 : 1)).sort((a, b) => own(a) - own(b))
    .filter((v, i, arr) => { const k = v.article || v.pair; return own(v) === 0 || !k || v.solo || !arr.some(x => own(x) === 0 && (x.article || x.pair) === k); }); /* the same film in the other language is not repeated */
  /* car and place clips from the photo library: shown after the weekly videos, same tap-to-play card, nothing loads until play */
  const pickL = o => (o && (o[lang] || o.en)) || "";
  const libV = (c.library || []).filter(p => p.type === "video").map(p => ({ lang, lib: true, start: p.date, title: pickL(p.title) || pickL(p.caption), description: pickL(p.desc), video: "/media/" + p.slug + ".mp4", poster: "/media/" + p.slug + "-poster.webp", seconds: p.seconds }));
  /* guest review videos that have their own page: newest first, same tap-to-play card, each links to its review page */
  const revV = (c.reviews || []).filter(r => r.page && r.date).sort((x, y) => x.date < y.date ? 1 : x.date > y.date ? -1 : 0).map(r => ({ lang: r.src || "fr", trd: true, start: r.date, title: pickL(r.title), description: pickL(r.highlight) || pickL(r.desc), notx: !r.transcript, video: "/media/reviews/" + r.video + ".mp4", poster: "/media/reviews/" + r.video + "-poster.webp", seconds: parseInt(String(r.duration || "").replace(/\D/g, ""), 10) || 30, rev: r.page }));
  const RV = { ar: ["ضيوفنا بيتكلموا", "اقرأ كلامهم كامل", "كل آراء الضيوف"], en: ["Our guests, in their own words", "Read the full transcript", "All guest reviews"], fr: ["Nos voyageurs en parlent", "Lire le texte complet", "Tous les avis"], de: ["Unsere Gäste erzählen", "Ganzes Transkript lesen", "Alle Bewertungen"], it: ["La parola ai nostri ospiti", "Leggi la trascrizione completa", "Tutte le recensioni"] }[lang];
  const vo = v => ({ "@type": "VideoObject", name: v.title, description: v.description, inLanguage: v.lang, thumbnailUrl: base + v.poster, contentUrl: base + v.video, uploadDate: (v.start <= today ? v.start : (v.added || today)) + "T00:00:00+02:00", duration: "PT" + (v.seconds || 30) + "S" });
  const ld = { "@context": "https://schema.org", "@type": "ItemList", name: W.pageTitle, url: base + "/" + lang + "/videos/", itemListElement: vids.concat(revV, libV).map((v, i) => ({ "@type": "ListItem", position: i + 1, item: vo(v) })) };
  const date = d => new Intl.DateTimeFormat(ar ? "ar-EG" : lang === "en" ? "en-GB" : lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
  const head = '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '" data-site="' + (ar ? "ar" : "lt") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<title>' + esc(W.seoTitle) + '</title><meta name="description" content="' + esc(W.pageIntro) + '">'
    + LANGS.map(k => '<link rel="alternate" hreflang="' + k + '" href="' + base + '/' + k + '/videos/">').join("") + '<link rel="alternate" hreflang="x-default" href="' + base + '/en/videos/"><link rel="canonical" href="' + base + '/' + lang + '/videos/">'
    + '<meta property="og:title" content="' + esc(W.seoTitle) + '"><meta property="og:description" content="' + esc(W.pageIntro) + '"><meta property="og:type" content="website"><meta property="og:url" content="' + base + '/' + lang + '/videos/">' + (vids[0] ? '<meta property="og:image" content="' + esc(base + vids[0].poster) + '">' : '')
    + '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    + '<link rel="stylesheet" href="/media/fonts/fonts.css">'
    + '<link rel="stylesheet" href="/assets/style.css?v=' + c.version + '">' + analytics(lang, set).head
    + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + '</script></head><body>';
  const hdr = siteHeader(lang, c, "videos/");
  /* layout: the newest video large on top, then our trip videos, then the short clips (two per row on phones) */
  const S = { ar: ["أحدث فيديو", "فيديوهات رحلاتنا", "لقطات قصيرة من الأماكن والعربيات", "اقرأ المقال كامل"], en: ["Newest video", "Videos from our trips", "Short clips: places and cars", "Read the full article"], fr: ["Dernière vidéo", "Vidéos de nos voyages", "Courts extraits : lieux et voitures", "Lire l'article complet"], de: ["Neuestes Video", "Videos von unseren Fahrten", "Kurze Clips: Orte und Autos", "Den ganzen Artikel lesen"], it: ["Ultimo video", "Video dei nostri viaggi", "Brevi clip: luoghi e auto", "Leggi l'articolo completo"] }[lang];
  const card = (v, feat) => '<article class="vp-card' + (feat ? ' vp-feat' : '') + (v.rev ? ' vp-rvc' : '') + '"><div class="wv-media"><a class="wv-play" href="' + esc(v.video) + '" aria-label="' + esc(W.play + CL(lang) + v.title) + '"><img src="' + esc(v.poster) + '" alt="' + esc(v.title) + '" width="540" height="960" ' + (feat ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async"><span class="wv-btn" aria-hidden="true"></span></a></div>'
    + '<div class="vp-tx">' + (feat ? '<p class="eyebrow">' + esc(S[0]) + '</p>' : '') + (v.start <= today ? '<time datetime="' + esc(v.start) + '">' + esc(date(v.start)) + '</time>' : '') + '<div' + (v.lang !== lang && !v.trd ? ' lang="' + esc(v.lang) + '" dir="' + (v.lang === "ar" ? "rtl" : "ltr") + '"' : '') + '><h3>' + esc(v.title) + '</h3><p>' + esc(v.description) + '</p></div>' + (v.rev ? '<p class="vp-rev"><a href="/' + lang + '/reviews/' + esc(v.rev) + '/">' + esc(v.notx ? NO_TX[lang] : RV[1]) + '</a></p>' : '')
    + (feat && v.article && blogPosts(c, lang).some(p => p.slug === v.article) ? '<p class="vp-more"><a class="btn btn-acc" href="/' + lang + '/blog/' + esc(v.article) + '/">' + esc(S[3]) + '</a></p>' : '') + '</div></article>';
  const body = '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(brand) + '</p><h1>' + esc(W.pageTitle) + '</h1><p class="sub">' + esc(W.pageIntro) + '</p></div></section>'
    + '<section class="sec vp-sec"><div class="wrap">' + (vids[0] ? card(vids[0], true) : '')
    + (vids.length > 1 ? '<h2 class="vp-h">' + esc(S[1]) + '</h2><div class="vp-grid">' + vids.slice(1).map(v => card(v)).join("") + '</div>' : '')
    + (revV.length ? '<h2 class="vp-h">' + esc(RV[0]) + '</h2><div class="vp-grid">' + revV.map(v => card(v)).join("") + '</div><p class="vp-revall"><a href="/' + lang + '/reviews/">' + esc(RV[2]) + (ar ? ' &larr;' : ' &rarr;') + '</a></p>' : '')
    + (libV.length ? '<h2 class="vp-h">' + esc(S[2]) + '</h2><div class="vp-grid vp-mini">' + libV.map(v => card(v)).join("") + '</div>' : '')
    + '<p class="svc-cta"><a class="v2-btn gold" target="_blank" rel="noopener" href="' + wa(W.msg) + '">' + ic("chat") + esc(W.cta) + '</a></p></div></section>';
  const play = TAP_PLAY;
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide">' + hdr + body
    + '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>'
    + waKit(lang, c) + '</div>' + analytics(lang, set).body + play + '</body></html>';
}

/* ---------- guide phase 1: place pages + my day (ar + en), see src/place-pages.js ---------- */
function ppHelpers(lang, c) {
  const set = c.settings, brand = lang === "ar" ? set.brand_ar : set.brand_latin;
  return { header: p => siteHeader(lang, c, p), waKit: waKit(lang, c), analytics: analytics(lang, set),
    footer: '<footer class="foot"><div class="wrap">' + seal(lang) + '<span>© ' + new Date().getFullYear() + ' ' + esc(brand) + '</span>' + founderLine(set, lang) + '<span>' + phoneLinks(set) + '</span><span>' + emailLink(set) + '</span>' + (set.maps_url ? '<span>' + mapLink(set, lang) + '</span>' : '') + revLink(lang) + socials(set, lang) + '</div></footer>' };
}
const renderPlace = (lang, c, p) => PP.renderPlacePage(lang, c, p, ppHelpers(lang, c));
const renderMyDay = (lang, c) => PP.renderMyDayPage(lang, c, ppHelpers(lang, c));
const renderGuideMap = (lang, c) => PP.renderMapPage(lang, c, ppHelpers(lang, c));


/* "Rate your trip" page: the QR on the drivers' cards opens /review/, which sends the visitor to their language.
   Two big buttons (TripAdvisor, Google). Not indexed. Links live in settings, so cards never need reprinting. */
const REVIEW_UI = {
  ar: { t: "شكرًا لأنك سافرت معنا", s: "رأيك يفرق معنا كثيرًا ويساعد مسافرين غيرك على الاختيار بثقة. التقييم يأخذ دقيقة واحدة.", ta: "قيّمنا على TripAdvisor", g: "قيّمنا على Google", n: "اختر المنصة التي تفضّلها، وشكرًا من القلب.", wa: "عندك ملاحظة؟ راسلنا على واتساب" },
  en: { t: "Thank you for travelling with us", s: "Your review means a lot to us and helps other travellers choose with confidence. It takes just one minute.", ta: "Review us on TripAdvisor", g: "Review us on Google", n: "Pick whichever you prefer. Thank you from the heart.", wa: "Something to tell us? Message us on WhatsApp" },
  fr: { t: "Merci d'avoir voyagé avec nous", s: "Votre avis compte beaucoup pour nous et aide d'autres voyageurs à choisir en confiance. Cela prend une minute.", ta: "Donner un avis sur TripAdvisor", g: "Donner un avis sur Google", n: "Choisissez la plateforme que vous préférez. Merci du fond du cœur.", wa: "Une remarque ? Écrivez-nous sur WhatsApp" },
  de: { t: "Danke, dass Sie mit uns gereist sind", s: "Ihre Bewertung bedeutet uns viel und hilft anderen Reisenden bei der Wahl. Es dauert nur eine Minute.", ta: "Auf TripAdvisor bewerten", g: "Auf Google bewerten", n: "Wählen Sie, was Ihnen lieber ist. Herzlichen Dank.", wa: "Eine Anmerkung? Schreiben Sie uns per WhatsApp" },
  it: { t: "Grazie per aver viaggiato con noi", s: "La tua recensione conta molto per noi e aiuta altri viaggiatori a scegliere con fiducia. Ci vuole un minuto.", ta: "Recensiscici su TripAdvisor", g: "Recensiscici su Google", n: "Scegli quello che preferisci. Grazie di cuore.", wa: "Hai un suggerimento? Scrivici su WhatsApp" }
};
const reviewLinks = set => {
  const m = String(set.tripadvisor_url || "").match(/-g(\d+)-d(\d+)-/);
  return { ta: set.tripadvisor_review_url || (m ? "https://www.tripadvisor.com/UserReviewEdit-g" + m[1] + "-d" + m[2] : set.tripadvisor_url), g: set.google_review_url || set.maps_url };
};
function renderReview(lang, c) {
  const ar = lang === "ar", U = REVIEW_UI[lang], set = c.settings, R = reviewLinks(set);
  const brand = ar ? set.brand_ar : set.brand_latin;
  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 16.6l-5.3 2.9 1.1-5.9L3.4 9.5l6-.8z"/></svg>';
  return '<!doctype html><html lang="' + HTML_LANG[lang] + '" dir="' + (ar ? "rtl" : "ltr") + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + esc(U.t + " | " + brand) + '</title><meta name="robots" content="noindex"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#103F49">'
    + '<link rel="stylesheet" href="/media/fonts/fonts.css"><style>'
    + '*{box-sizing:border-box;margin:0;padding:0}body{min-height:100vh;display:grid;place-items:center;padding:28px 18px;background:radial-gradient(circle at 50% 0,#FBF6EC,#F1E9DA);font-family:"IBM Plex Sans Arabic",Manrope,sans-serif;color:#24343A}'
    + '.rv{width:min(460px,100%);background:#fff;border:1.5px solid #DCCBB2;border-radius:30px;padding:34px 26px 26px;text-align:center;box-shadow:0 2px 6px rgba(154,122,74,.12),0 30px 60px -30px rgba(16,63,73,.45)}'
    + '.rv-b{font-weight:800;color:#103F49;letter-spacing:.02em}.rv-st{display:flex;justify-content:center;gap:6px;margin:18px 0 10px}.rv-st svg{width:30px;height:30px;fill:#E8B04A}'
    + 'h1{font:700 1.75rem/1.35 Amiri,"Cormorant Garamond",serif;color:#103F49;margin-bottom:10px}p{line-height:1.75;color:#4A5560}'
    + '.rv a.bt{display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;margin-top:14px;border-radius:999px;font-weight:700;font-size:1.05rem;text-decoration:none}'
    + '.ta{background:#103F49;color:#fff}.go{background:#fff;color:#103F49;border:1.5px solid #DCCBB2}.bt i{width:12px;height:12px;border-radius:50%;background:#34E0A1}.go i{background:conic-gradient(#4285F4 0 25%,#34A853 0 50%,#FBBC05 0 75%,#EA4335 0)}'
    + '.rv small{display:block;margin-top:16px;color:#6B7590}.rv .wa{display:inline-block;margin-top:14px;color:#42766F;font-weight:600}.lg{display:flex;justify-content:center;gap:12px;margin-top:20px;font-size:.85rem}.lg a{color:#6B7590;text-decoration:none}.lg a[aria-current]{color:#103F49;font-weight:800}'
    + '</style></head><body><main class="rv"><div class="rv-b">' + esc(brand) + '</div><div class="rv-st">' + star.repeat(5) + '</div><h1>' + esc(U.t) + '</h1><p>' + esc(U.s) + '</p>'
    + (R.ta ? '<a class="bt ta" href="' + esc(R.ta) + '" target="_blank" rel="noopener"><i></i>' + esc(U.ta) + '</a>' : '')
    + (R.g ? '<a class="bt go" href="' + esc(R.g) + '" target="_blank" rel="noopener"><i></i>' + esc(U.g) + '</a>' : '')
    + '<small>' + esc(U.n) + '</small><a class="wa" href="' + waLink(set.whatsapp, U.wa) + '" target="_blank" rel="noopener">' + esc(U.wa) + '</a>'
    + '<nav class="lg">' + LANGS.map(k => '<a href="/' + k + '/review/"' + (k === lang ? ' aria-current="page"' : '') + '>' + { ar: "ع", en: "EN", fr: "FR", de: "DE", it: "IT" }[k] + '</a>').join("") + '</nav></main></body></html>';
}
const renderReviewRedirect = () => '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Review</title>'
  + '<script>(function(){var L=["ar","en","fr","de","it"],w=(navigator.languages||[navigator.language||"en"]).map(function(x){return String(x).slice(0,2).toLowerCase()}),k="en";for(var i=0;i<w.length;i++){if(L.indexOf(w[i])>-1){k=w[i];break}}location.replace("/"+k+"/review/")})()</script></head>'
  + '<body><p><a href="/ar/review/">العربية</a> · <a href="/en/review/">English</a> · <a href="/fr/review/">Français</a> · <a href="/de/review/">Deutsch</a> · <a href="/it/review/">Italiano</a></p></body></html>';
module.exports = { renderBook, analytics, renderReview, renderReviewRedirect, renderLanding, renderPlace, renderMyDay, renderGuideMap, renderVideos, clientsNow, renderPage, renderGuide, renderEncyclopedia, renderGallery, renderDriverPage, renderReviews, renderReviewVideo, renderAbout, renderBlog, renderPost, blogPosts, renderPrices, renderTerms, LANGS };
