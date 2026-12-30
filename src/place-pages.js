/* Guide phase 1: one page per top place (all five site languages), a "My day" planner page, and the PWA files.
   Owner rule 2026-12-09: no ticket prices and no opening hours here; every page links to the official website instead. */
"use strict";
const { esc, ic, waLink, areaIn } = require("./shared.js");
const { fayoumMap } = require("./fayoum-map.js");

const PP_LANGS = ["ar", "en", "fr", "de", "it"];
const PP_UI = {
  ar: {
    planSend: "ابعت على واتساب", planN: "في يومك: {n}", planRule: "يوم كامل بسعر ثابت: 10 ساعات أو 120 كم", zoneL: "المنطقة", zones: {"giza": "الجيزة والأهرامات", "downtown": "وسط البلد والزمالك والمنيل", "islamic": "القاهرة الإسلامية والقلعة", "oldcairo": "مصر القديمة", "east": "مصر الجديدة ومدينة نصر", "newcairo": "التجمع والقاهرة الجديدة", "west": "الشيخ زايد و6 أكتوبر", "capital": "العاصمة الإدارية", "outside": "برا القاهرة"},
    popBook: "احجز مشوار لهنا على واتساب",
    reviewed: "آخر مراجعة للمعلومات", locale: "ar-EG-u-nu-latn",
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
    nearDenied: "المتصفح مش مسموحله يعرف مكانك. افتح إعدادات الموقع في المتصفح (علامة القفل جنب العنوان) واسمح بـ«الموقع الجغرافي»، وبعدين دوس تاني.", nearOff: "مقدرناش نحدد مكانك. اتأكد إن خدمة الموقع (GPS) شغالة على الموبايل، ولو فاتح اللينك من جوه تطبيق، افتحه في كروم أو سفاري ودوس تاني.",
    daysH: "أيام جاهزة", daysSub: "اختار يوم، تشوف مشواره على الخريطة بالترتيب، وتحجزه بضغطة واحدة.", dayFull: "يوم كامل مع سواق خاص: 10 ساعات أو 120 كم", dayBook: "احجز اليوم ده على واتساب", dayAdd: "حطه في يومي", dayAdded: "اتحط في يومي ✓", dayLine: "الخط بيبيّن ترتيب الأماكن، مش الطريق بالظبط.", dayMsg: "مرحبًا {B}، عايز أحجز اليوم ده مع سواق خاص: {d}", showAll: "كل الأماكن", nearBtn: "أقرب الأماكن ليا", nearBusy: "بنحدد مكانك…", nearErr: "مقدرناش نعرف مكانك. اسمح للمتصفح بالموقع وجرّب تاني.", nearH: "أقرب الأماكن لمكانك", nearKm: "حوالي {k} كم (خط مستقيم)", nearYou: "إنت هنا", mydayMap: "يومي على الخريطة", mydayNone: "لسه مضفتش أماكن ليومك. دوس «حطه في يومي» على أي يوم جاهز، أو «ضيف ليومي» في صفحة أي مزار.", mdOnMap: "شوف يومي على الخريطة", stops: "{n} أماكن",
    moreH: "أماكن ممكن تعجبك", moreSub: "أماكن تانية حلوة، مقسمة حسب نوعها. اختار القسم اللي يهمك.", all: "الكل",
    groups: {"pharaonic": "آثار فرعونية", "islamic": "القاهرة الإسلامية", "coptic": "قبطي ومجمع الأديان", "museum": "قصور ومتاحف", "market": "أسواق", "landmark": "معالم ومناظر", "daytrip": "رحلات يوم برا القاهرة", "airport": "المطارات", "shopping": "أماكن تسوق ومولات"},
    types: { pharaonic: "آثار فرعونية", islamic: "القاهرة الإسلامية", coptic: "قبطي ومجمع الأديان", museum: "متحف", market: "سوق", airport: "مطار", landmark: "معلم", daytrip: "رحلة يوم", shopping: "تسوق", park: "حدائق وتنزه" }, allH: "كل أماكن الدليل ({n})", allSub: "أماكن تانية كتير في القاهرة والجيزة. دوس «على الخريطة» تشوف مكانها، أو افتحها في خرائط جوجل.", onMap: "على الخريطة", gmaps: "خرائط جوجل"
  },
  en: {
    planSend: "Send on WhatsApp", planN: "In your day: {n}", planRule: "Full day at a fixed price: 10 hours or 120 km", zoneL: "Area", zones: {"giza": "Giza & Pyramids", "downtown": "Downtown, Zamalek & Manial", "islamic": "Islamic Cairo & Citadel", "oldcairo": "Old Cairo", "east": "Heliopolis & Nasr City", "newcairo": "New Cairo", "west": "Sheikh Zayed & 6th of October", "capital": "New Capital", "outside": "Outside Cairo"},
    popBook: "Book a ride here on WhatsApp",
    reviewed: "Information last reviewed", locale: "en-GB",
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
    nearDenied: "Your browser is not allowed to know your location. Open the site settings (the lock next to the address), allow “Location”, then tap again.", nearOff: "We couldn't find your location. Make sure location (GPS) is on, and if you opened this link inside an app, open it in Chrome or Safari and tap again.",
    daysH: "Ready-made days", daysSub: "Pick a day, see its route on the map in order, and book it in one tap.", dayFull: "A full day with a private driver: 10 hours or 120 km", dayBook: "Book this day on WhatsApp", dayAdd: "Use as my day", dayAdded: "Set as my day ✓", dayLine: "The line shows the order of the places, not the exact road.", dayMsg: "Hello {B}, I'd like to book this day with a private driver: {d}", showAll: "All places", nearBtn: "Places near me", nearBusy: "Finding your location…", nearErr: "We couldn't get your location. Allow location in your browser and try again.", nearH: "Closest places to you", nearKm: "About {k} km (straight line)", nearYou: "You are here", mydayMap: "My day on the map", mydayNone: "You have not added places to your day yet. Tap “Use as my day” on a ready-made day, or “Add to my day” on any place page.", mdOnMap: "See my day on the map", stops: "{n} places",
    moreH: "More places you may like", moreSub: "Other great places, sorted by kind. Pick the section that interests you.", all: "All",
    groups: {"pharaonic": "Ancient Egypt", "islamic": "Islamic Cairo", "coptic": "Coptic & Religions Complex", "museum": "Palaces & museums", "market": "Bazaars", "landmark": "Landmarks & views", "daytrip": "Day trips from Cairo", "airport": "Airports", "shopping": "Shopping & malls"},
    types: { pharaonic: "Ancient Egypt", islamic: "Islamic Cairo", coptic: "Coptic & Religions Complex", museum: "Museum", market: "Bazaar", airport: "Airport", landmark: "Landmark", daytrip: "Day trip", shopping: "Shopping", park: "Gardens & outings" }, allH: "Every place in the guide ({n})", allSub: "Many more places across Cairo and Giza. Tap “On the map” to see where it is, or open it in Google Maps.", onMap: "On the map", gmaps: "Google Maps"
  },
  fr: {
    planSend: "Envoyer sur WhatsApp", planN: "Dans votre journée : {n}", planRule: "Journée complète à prix fixe : 10 heures ou 120 km", zoneL: "Quartier", zones: {"giza": "Gizeh et pyramides", "downtown": "Centre-ville, Zamalek et Manial", "islamic": "Le Caire islamique et Citadelle", "oldcairo": "Vieux Caire", "east": "Héliopolis et Nasr City", "newcairo": "Nouveau Caire", "west": "Cheikh Zayed et 6-Octobre", "capital": "Nouvelle Capitale", "outside": "Hors du Caire"},
    popBook: "Réserver un trajet ici sur WhatsApp",
    reviewed: "Informations vérifiées en", locale: "fr-FR",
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
    nearDenied: "Votre navigateur n'a pas le droit de connaître votre position. Ouvrez les paramètres du site (le cadenas à côté de l'adresse), autorisez « Position », puis touchez à nouveau.", nearOff: "Impossible de trouver votre position. Vérifiez que la localisation (GPS) est activée, et si vous avez ouvert ce lien dans une application, ouvrez-le dans Chrome ou Safari et touchez à nouveau.",
    daysH: "Journées toutes prêtes", daysSub: "Choisissez une journée, voyez son itinéraire dans l'ordre sur la carte et réservez-la en un geste.", dayFull: "Une journée complète avec chauffeur privé : 10 heures ou 120 km", dayBook: "Réserver cette journée sur WhatsApp", dayAdd: "En faire ma journée", dayAdded: "C'est ma journée ✓", dayLine: "La ligne montre l'ordre des lieux, pas la route exacte.", dayMsg: "Bonjour {B}, je souhaite réserver cette journée avec un chauffeur privé : {d}", showAll: "Tous les lieux", nearBtn: "Lieux près de moi", nearBusy: "Recherche de votre position…", nearErr: "Impossible d'obtenir votre position. Autorisez la localisation dans le navigateur et réessayez.", nearH: "Les lieux les plus proches de vous", nearKm: "Environ {k} km (à vol d'oiseau)", nearYou: "Vous êtes ici", mydayMap: "Ma journée sur la carte", mydayNone: "Vous n'avez pas encore ajouté de lieux. Touchez « En faire ma journée » sur une journée toute prête, ou « Ajouter à ma journée » sur la page d'un lieu.", mdOnMap: "Voir ma journée sur la carte", stops: "{n} lieux",
    moreH: "D'autres lieux qui pourraient vous plaire", moreSub: "D'autres beaux endroits, classés par type. Choisissez la rubrique qui vous intéresse.", all: "Tous",
    groups: {"pharaonic": "Égypte ancienne", "islamic": "Le Caire islamique", "coptic": "Copte et complexe des religions", "museum": "Palais et musées", "market": "Bazars", "landmark": "Monuments et points de vue", "daytrip": "Excursions d'une journée", "airport": "Aéroports", "shopping": "Shopping et centres commerciaux"},
    types: { pharaonic: "Égypte ancienne", islamic: "Le Caire islamique", coptic: "Copte et complexe des religions", museum: "Musée", market: "Bazar", airport: "Aéroport", landmark: "Point de vue", daytrip: "Excursion", shopping: "Shopping", park: "Jardins et sorties" }, allH: "Tous les lieux du guide ({n})", allSub: "Beaucoup d’autres lieux au Caire et à Gizeh. Touchez « Sur la carte » pour le situer, ou ouvrez-le dans Google Maps.", onMap: "Sur la carte", gmaps: "Google Maps"
  },
  de: {
    planSend: "Per WhatsApp senden", planN: "In Ihrem Tag: {n}", planRule: "Ganzer Tag zum Festpreis: 10 Stunden oder 120 km", zoneL: "Gegend", zones: {"giza": "Gizeh & Pyramiden", "downtown": "Innenstadt, Zamalek & Manial", "islamic": "Islamisches Kairo & Zitadelle", "oldcairo": "Alt-Kairo", "east": "Heliopolis & Nasr City", "newcairo": "Neu-Kairo", "west": "Scheich Zayed & 6. Oktober", "capital": "Neue Hauptstadt", "outside": "Außerhalb Kairos"},
    popBook: "Fahrt hierher per WhatsApp buchen",
    reviewed: "Angaben zuletzt geprüft", locale: "de-DE",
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
    nearDenied: "Ihr Browser darf Ihren Standort nicht abrufen. Öffnen Sie die Website-Einstellungen (das Schloss neben der Adresse), erlauben Sie „Standort“ und tippen Sie erneut.", nearOff: "Ihr Standort wurde nicht gefunden. Prüfen Sie, ob die Standortermittlung (GPS) eingeschaltet ist. Wenn Sie den Link in einer App geöffnet haben, öffnen Sie ihn in Chrome oder Safari und tippen Sie erneut.",
    daysH: "Fertige Tagestouren", daysSub: "Wählen Sie einen Tag, sehen Sie die Route der Reihe nach auf der Karte und buchen Sie ihn mit einem Tipp.", dayFull: "Ein ganzer Tag mit privatem Fahrer: 10 Stunden oder 120 km", dayBook: "Diesen Tag per WhatsApp buchen", dayAdd: "Als meinen Tag nehmen", dayAdded: "Ist mein Tag ✓", dayLine: "Die Linie zeigt die Reihenfolge der Orte, nicht die genaue Straße.", dayMsg: "Hallo {B}, ich möchte diesen Tag mit einem privaten Fahrer buchen: {d}", showAll: "Alle Orte", nearBtn: "Orte in meiner Nähe", nearBusy: "Standort wird gesucht…", nearErr: "Ihr Standort konnte nicht ermittelt werden. Erlauben Sie den Standort im Browser und versuchen Sie es erneut.", nearH: "Die nächsten Orte zu Ihnen", nearKm: "Etwa {k} km (Luftlinie)", nearYou: "Sie sind hier", mydayMap: "Mein Tag auf der Karte", mydayNone: "Sie haben Ihrem Tag noch keine Orte hinzugefügt. Tippen Sie bei einer fertigen Tagestour auf „Als meinen Tag nehmen“ oder auf einer Ortsseite auf „Zu meinem Tag“.", mdOnMap: "Meinen Tag auf der Karte ansehen", stops: "{n} Orte",
    moreH: "Weitere Orte, die Ihnen gefallen könnten", moreSub: "Weitere schöne Orte, nach Art sortiert. Wählen Sie den Bereich, der Sie interessiert.", all: "Alle",
    groups: {"pharaonic": "Altes Ägypten", "islamic": "Islamisches Kairo", "coptic": "Koptisch & Religionskomplex", "museum": "Paläste & Museen", "market": "Basare", "landmark": "Wahrzeichen & Aussicht", "daytrip": "Tagesausflüge ab Kairo", "airport": "Flughäfen", "shopping": "Shopping & Einkaufszentren"},
    types: { pharaonic: "Altes Ägypten", islamic: "Islamisches Kairo", coptic: "Koptisch & Religionskomplex", museum: "Museum", market: "Basar", airport: "Flughafen", landmark: "Wahrzeichen", daytrip: "Tagesausflug", shopping: "Shopping", park: "Gärten & Ausflüge" }, allH: "Alle Orte im Reiseführer ({n})", allSub: "Viele weitere Orte in Kairo und Gizeh. Tippen Sie auf „Auf der Karte“, um den Ort zu sehen, oder öffnen Sie ihn in Google Maps.", onMap: "Auf der Karte", gmaps: "Google Maps"
  },
  it: {
    planSend: "Invia su WhatsApp", planN: "Nella tua giornata: {n}", planRule: "Giornata intera a prezzo fisso: 10 ore o 120 km", zoneL: "Zona", zones: {"giza": "Giza e piramidi", "downtown": "Centro, Zamalek e Manial", "islamic": "Cairo islamica e Cittadella", "oldcairo": "Cairo vecchia", "east": "Eliopoli e Nasr City", "newcairo": "Nuovo Cairo", "west": "Sheikh Zayed e 6 Ottobre", "capital": "Nuova Capitale", "outside": "Fuori dal Cairo"},
    popBook: "Prenota una corsa qui su WhatsApp",
    reviewed: "Informazioni verificate a", locale: "it-IT",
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
    nearDenied: "Il browser non ha il permesso di conoscere la tua posizione. Apri le impostazioni del sito (il lucchetto accanto all'indirizzo), consenti «Posizione» e tocca di nuovo.", nearOff: "Non siamo riusciti a trovare la tua posizione. Controlla che la localizzazione (GPS) sia attiva e, se hai aperto il link dentro un'app, aprilo in Chrome o Safari e tocca di nuovo.",
    daysH: "Giornate pronte", daysSub: "Scegli una giornata, vedi il percorso in ordine sulla mappa e prenotala con un tocco.", dayFull: "Una giornata intera con autista privato: 10 ore o 120 km", dayBook: "Prenota questa giornata su WhatsApp", dayAdd: "Usala come mia giornata", dayAdded: "È la mia giornata ✓", dayLine: "La linea mostra l'ordine dei luoghi, non la strada esatta.", dayMsg: "Buongiorno {B}, vorrei prenotare questa giornata con un autista privato: {d}", showAll: "Tutti i luoghi", nearBtn: "Luoghi vicino a me", nearBusy: "Ricerca della tua posizione…", nearErr: "Non siamo riusciti a trovare la tua posizione. Consenti la posizione nel browser e riprova.", nearH: "I luoghi più vicini a te", nearKm: "Circa {k} km (in linea d'aria)", nearYou: "Sei qui", mydayMap: "La mia giornata sulla mappa", mydayNone: "Non hai ancora aggiunto luoghi alla tua giornata. Tocca «Usala come mia giornata» su una giornata pronta, o «Aggiungi alla mia giornata» nella pagina di un luogo.", mdOnMap: "Vedi la mia giornata sulla mappa", stops: "{n} luoghi",
    moreH: "Altri luoghi che potrebbero piacerti", moreSub: "Altri bei posti, divisi per tipo. Scegli la sezione che ti interessa.", all: "Tutti",
    groups: {"pharaonic": "Antico Egitto", "islamic": "Cairo islamica", "coptic": "Copto e Complesso delle religioni", "museum": "Palazzi e musei", "market": "Bazar", "landmark": "Simboli e panorami", "daytrip": "Gite di un giorno dal Cairo", "airport": "Aeroporti", "shopping": "Shopping e centri commerciali"},
    types: { pharaonic: "Antico Egitto", islamic: "Cairo islamica", coptic: "Copto e Complesso delle religioni", museum: "Museo", market: "Bazar", airport: "Aeroporto", landmark: "Simbolo", daytrip: "Gita", shopping: "Shopping", park: "Giardini e svago" }, allH: "Tutti i luoghi della guida ({n})", allSub: "Molti altri luoghi al Cairo e a Giza. Tocca «Sulla mappa» per vedere dove si trova, oppure aprilo in Google Maps.", onMap: "Sulla mappa", gmaps: "Google Maps"
  }
};

const ppUrl = (lang, slug) => "/" + lang + "/guide/" + slug + "/";
/* place pages exist in all five site languages, so the header language buttons keep the same page */
const otherLangs = html => html;
const mapsUrl = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q + ", Egypt");

/* small shared script: "add to my day" (localStorage), service worker registration */
/* owner 2026-12-10: GA4 event when a day plan is sent on WhatsApp (bar, my-day page, ready-made days) */
const GA_PLAN = 'document.addEventListener("click",function(e){var w=e.target.closest&&e.target.closest("[data-ga-plan]");if(w&&window.gtag)gtag("event","whatsapp_day_plan_click",{source:w.getAttribute("data-ga-plan"),places_count:+w.getAttribute("data-count")||0,places:(w.getAttribute("data-names")||"").slice(0,100),tour_name:w.getAttribute("data-tour")||undefined})},true);';
const PP_SCRIPT = '<script>(function(){var K="cv-myday";function g(){try{return JSON.parse(localStorage.getItem(K)||"[]")}catch(e){return[]}}function s(a){try{localStorage.setItem(K,JSON.stringify(a))}catch(e){}}'
  + 'function paint(){var a=g();document.querySelectorAll("[data-myday]").forEach(function(b){var on=a.indexOf(b.getAttribute("data-myday"))>-1;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);var t=b.querySelector(".t");if(t)t.textContent=on?b.getAttribute("data-on"):b.getAttribute("data-off")});document.querySelectorAll("[data-myday-count]").forEach(function(c){c.textContent=a.length?"("+a.length+")":""});'
  + 'var pb=document.getElementById("cvPlan");if(pb){var N=JSON.parse(pb.getAttribute("data-n")),b=a.filter(function(k){return N[k]}),w=pb.querySelector(".cv-plan-wa"),nm=b.map(function(k){return N[k]});pb.hidden=!b.length;document.body.classList.toggle("has-plan",b.length>0);'
  + 'pb.querySelector("b").textContent=pb.getAttribute("data-t").replace("{n}",b.length);w.href=pb.getAttribute("data-w")+encodeURIComponent(pb.getAttribute("data-m")+"\\n"+nm.map(function(x,i){return (i+1)+". "+x}).join("\\n")+"\\n\\n"+pb.getAttribute("data-r"));w.setAttribute("data-count",b.length);w.setAttribute("data-names",nm.join(" | "))}}'
  + 'document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-myday]");if(!b)return;var a=g(),k=b.getAttribute("data-myday"),i=a.indexOf(k);if(i>-1)a.splice(i,1);else a.push(k);s(a);paint()});paint();' + GA_PLAN
  + 'if("serviceWorker" in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})})();</script>';

/* floating "my day" bar: count, the fixed-price rule, send on WhatsApp, open my day. Painted by PP_SCRIPT from localStorage. */
function planBar(lang, c, rule) {
  const U = PP_UI[lang], set = c.settings, brand = lang === "ar" ? set.brand_ar : set.brand_latin;
  const names = Object.fromEntries(c.placePages.places.map(p => [p.slug, p[lang].name]));
  return '<div class="cv-plan" id="cvPlan" hidden data-n="' + esc(JSON.stringify(names)) + '" data-t="' + esc(U.planN) + '" data-r="' + esc(rule || U.planRule) + '" data-m="' + esc(U.mdMsg.split("{B}").join(brand)) + '" data-w="' + esc("https://wa.me/" + String(set.whatsapp).replace(/\D/g, "") + "?text=") + '">'
    + '<div class="cv-plan-tx"><b></b><small>' + esc(rule || U.planRule) + '</small></div>'
    + '<a class="cv-plan-wa" data-ga-plan="plan_bar" target="_blank" rel="noopener" href="#">' + ic("chat") + esc(U.planSend) + '</a>'
    + '<a class="cv-plan-open" href="/' + lang + '/guide/my-day/">' + esc(U.myday) + '</a></div>';
}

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
  const rev = p.reviewed || c.placePages.reviewed || ""; /* owner 2026-12-10: show when the facts were last checked */
  /* SEO 12-14: a page can set its own search title/description (seoTitle/seoDesc) to match what people search for */
  const title = (T.seoTitle || T.name + " | " + U.titleSfx) + " | " + brand;
  const desc = T.seoDesc || U.descTpl.split("{p}").join(T.name).split("{a}").join(T.area).split("{B}").join(brand);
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
    /* SEO 12-30: on phones the booking box sits far below the article, so repeat a short one right after the intro */
    + '<div class="pp-book-in"><b>' + esc(U.ctaT.split("{p}").join(T.name)) + '</b><a class="v2-btn gold" target="_blank" rel="noopener" href="' + esc(wa) + '">' + ic("chat") + esc(U.ctaB) + '</a></div>'
    + (p.sites && p.sites.length ? '<h2>' + esc(U.sitesH + " (" + p.sites.length + ")") + '</h2><p class="pp-sites-sub">' + esc(U.sitesSub) + '</p><ol class="pp-sites">' + p.sites.map(x => '<li><b>' + esc(x[lang][0]) + '</b><span>' + esc(x[lang][1]) + '</span></li>').join("") + '</ol>' : '')
    + '<h2>' + esc(U.highlights) + '</h2><ul class="pp-list">' + T.highlights.map(t => '<li>' + esc(t) + '</li>').join("") + '</ul>'
    + (p.dayMap ? '<h2>' + esc(p.dayMap[lang].title) + '</h2>' + fayoumMap(p.dayMap[lang].names) + '<p class="bl-link"><a href="/' + lang + '/blog/' + esc(p.dayMap.article) + '/">' + esc(p.dayMap[lang].link) + '</a></p>' : '')
    + (p.gallery && p.gallery.length ? '<h2>' + esc(U.galH) + '</h2><div class="pp-gal">' + p.gallery.map(g => '<a href="' + esc(g.src.replace(".webp", "-lg.webp")) + '" target="_blank" rel="noopener"><img src="' + esc(g.src) + '" alt="' + esc(g[lang]) + '" width="420" height="560" loading="lazy" decoding="async"><span>' + esc(g[lang]) + '</span></a>').join("") + '</div>' : '')
    + (p.videos && p.videos.length ? '<h2>' + esc(U.vidH) + '</h2><div class="pp-vids">' + p.videos.map(v => '<video controls controlsList="nodownload noplaybackrate" disablePictureInPicture playsinline muted preload="none" width="360" height="640" poster="/media/' + esc(v) + '-poster-sm.webp" src="/media/' + esc(v) + '.mp4"></video>').join("") + '</div>' : '')
    + '<h2>' + esc(U.tips) + '</h2><ul class="pp-list pp-tips">' + T.tips.map(t => '<li>' + esc(t) + '</li>').join("") + '</ul>'
    + (rev ? '<p class="pp-rev">' + esc(U.reviewed) + (lang === "fr" ? "\u00a0: " : ": ") + '<time datetime="' + rev + '">' + esc(new Date(rev + "T12:00:00Z").toLocaleDateString(U.locale, { month: "long", year: "numeric", timeZone: "UTC" })) + '</time></p>' : '')
    + '<p class="pp-note">' + esc(p.official ? U.note : U.noteNoOfficial) + (p.official ? ' <a target="_blank" rel="noopener" href="' + esc(p.official) + '">' + esc(U.official) + '</a>' : '') + '</p>'
    + '<h2>' + esc(U.faq) + '</h2>' + T.faq.map(q => '<details class="pp-faq"><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>').join("")
    + '</article><aside class="pp-side"><div class="pp-cta"><h2>' + esc(U.ctaT.split("{p}").join(T.name)) + '</h2><p>' + esc(U.ctaP) + '</p><a class="v2-btn gold" target="_blank" rel="noopener" href="' + esc(wa) + '">' + ic("chat") + esc(U.ctaB) + '</a>' + (p.landing && c.landingPG ? '<a class="pp-landing" href="/' + lang + '/' + c.landingPG.slug + '/">' + esc(c.landingPG[lang].nav) + (ar ? ' ←' : ' →') + '</a>' : '') + '</div></aside></div></section>'
    + (nearCards ? '<section class="sec pp-near"><div class="wrap"><h2>' + esc(U.near) + '</h2><div class="pp-cards">' + nearCards + '</div></div></section>' : '') + planBar(lang, c, T.planRule);
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide pp-page">' + otherLangs(h.header(path.slice(4))) + body + h.footer + h.waKit + '</div>' + h.analytics.body + PP_SCRIPT + '</body></html>';
}

function renderMyDayPage(lang, c, h) {
  const U = PP_UI[lang], set = c.settings, ar = lang === "ar", brand = ar ? set.brand_ar : set.brand_latin;
  const path = "/" + lang + "/guide/my-day/";
  const data = c.placePages.places.map(p => ({ s: p.slug, n: p[lang].name, a: p[lang].area, d: p[lang].duration, u: ppUrl(lang, p.slug) }));
  const head = ppHead(lang, c, { title: U.mdTitle + " | " + brand, desc: U.mdIntro, path, noindex: true, alt: k => "/" + k + "/guide/my-day/", analyticsHead: h.analytics.head });
  const body = '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(U.guide) + '</p><h1>' + esc(U.mdTitle) + '</h1><p class="sub">' + esc(U.mdIntro) + '</p><p class="md-rule">' + ic("clock") + esc(U.planRule) + '</p><p class="pp-saved">' + esc(U.mdSaved) + '</p></div></section>'
    + '<section class="sec md-sec"><div class="wrap"><ol class="md-list" id="mdList"></ol><div class="md-empty" id="mdEmpty" hidden><p>' + esc(U.mdEmpty) + '</p><a class="v2-btn gold" href="/' + lang + '/guide/#top-places">' + esc(U.mdBrowse) + '</a></div>'
    + '<div class="md-actions" id="mdActions" hidden><a class="v2-btn gold" id="mdSend" data-ga-plan="my_day" target="_blank" rel="noopener" href="#">' + ic("chat") + esc(U.mdSend) + '</a><a class="pp-btn" href="/' + lang + '/guide/map/#myday">' + ic("pin") + esc(U.mdOnMap) + '</a><button type="button" class="pp-btn" id="mdClear">' + esc(U.mdClear) + '</button></div>'
    + '<div class="md-install"><b>' + esc(U.install) + '</b><p>' + esc(U.installHow) + '</p></div></div></section>';
  const js = '<script>(function(){var P=' + JSON.stringify(data).replace(/</g, "\\u003c") + ',K="cv-myday",W=' + JSON.stringify("https://wa.me/" + String(set.whatsapp).replace(/\D/g, "") + "?text=") + ',M=' + JSON.stringify(U.mdMsg.split("{B}").join(brand)) + ',R=' + JSON.stringify(U.planRule)
    + ',L=' + JSON.stringify({ up: U.mdUp, down: U.mdDown, rm: U.mdRemove }) + ';var by={};P.forEach(function(p){by[p.s]=p});'
    + 'function g(){try{return JSON.parse(localStorage.getItem(K)||"[]").filter(function(k){return by[k]})}catch(e){return[]}}function s(a){try{localStorage.setItem(K,JSON.stringify(a))}catch(e){}}'
    + 'function e(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]})}'
    + 'function draw(){var a=g(),ol=document.getElementById("mdList");ol.innerHTML=a.map(function(k,i){var p=by[k];return "<li class=\\"md-item\\"><div><a href=\\""+p.u+"\\"><b>"+e(p.n)+"</b></a><small>"+e(p.a)+" · "+e(p.d)+"</small></div><div class=\\"md-btns\\"><button type=\\"button\\" data-i=\\""+i+"\\" data-m=\\"-1\\" aria-label=\\""+L.up+"\\">↑</button><button type=\\"button\\" data-i=\\""+i+"\\" data-m=\\"1\\" aria-label=\\""+L.down+"\\">↓</button><button type=\\"button\\" data-i=\\""+i+"\\" data-m=\\"0\\" aria-label=\\""+L.rm+"\\">✕</button></div></li>"}).join("");'
    + 'document.getElementById("mdEmpty").hidden=a.length>0;document.getElementById("mdActions").hidden=a.length===0;'
    + 'var sd=document.getElementById("mdSend");sd.href=W+encodeURIComponent(M+"\\n"+a.map(function(k,i){return (i+1)+". "+by[k].n}).join("\\n")+"\\n\\n"+R);sd.setAttribute("data-count",a.length);sd.setAttribute("data-names",a.map(function(k){return by[k].n}).join(" | "))}'
    + 'document.addEventListener("click",function(ev){var b=ev.target.closest&&ev.target.closest("[data-m]");if(b){var a=g(),i=+b.getAttribute("data-i"),m=+b.getAttribute("data-m");if(m===0)a.splice(i,1);else{var j=i+m;if(j<0||j>=a.length)return;var t=a[i];a[i]=a[j];a[j]=t}s(a);draw();return}if(ev.target.id==="mdClear"){s([]);draw()}});draw();'
    + GA_PLAN + 'if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch(function(){})})();</script>';
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide md-page">' + otherLangs(h.header("guide/my-day/")) + body + h.footer + h.waKit + '</div>' + h.analytics.body + js + '</body></html>';
}

const TYPE_COLORS = { pharaonic: "#9A4C26", islamic: "#103F49", coptic: "#7A5C99", museum: "#42766F", market: "#C9A04A", airport: "#3F6C8C", landmark: "#B0662E", daytrip: "#5E7D3A", shopping: "#8C3B5E", park: "#2F8F5B" };
/* owner 2026-12-12: more places on the map. Places from content/places.json that have coordinates but no page of their own
   show as extra pins and cards; they link to their pin on the map and to Google Maps. */
const CAT_TYPE = { museums: "museum", mosques: "islamic", landmarks: "landmark", malls: "shopping", parks: "park", markets: "market" };
const gmapsUrl = g => "https://www.google.com/maps/search/?api=1&query=" + g[0] + "," + g[1];
function extraPlaces(lang, c) {
  const pages = new Set(), arN = new Set(), norm = s => String(s || "").replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();
  ((c.placePages && c.placePages.places) || []).forEach(p => { pages.add(p.match); pages.add(p.en.name); if (p.ar) arN.add(norm(p.ar.name)); });
  // Same places listed under another English name in places.json
  ["Gayer-Anderson Museum", "Nilometer of Roda", "Downtown Mall Katameya", "Church of St. Sergius & Bacchus"].forEach(n => pages.add(n));
  const out = [];
  Object.keys(c.places || {}).forEach(cat => (c.places[cat] || []).forEach(p => {
    if (!p.visible || !Array.isArray(p.geo) || p.geo.length !== 2 || pages.has(p.name_en) || arN.has(norm(p.name_ar))) return;
    const t = cat === "sites" ? (p.type === "jewish" ? "coptic" : (p.type || "landmark")) : (CAT_TYPE[cat] || "landmark");
    out.push({ s: "x-" + p.name_en.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), cat, t, n: lang === "ar" ? p.name_ar : (p["name_" + lang] || p.name_en), en: p.name_en, a: lang === "ar" ? p.area_ar : areaIn(lang, p.area_en), g: p.geo });
  }));
  return out;
}
function renderMapPage(lang, c, h) {
  const U = PP_UI[lang], set = c.settings, ar = lang === "ar", brand = ar ? set.brand_ar : set.brand_latin;
  const path = "/" + lang + "/guide/map/", places = c.placePages.places.filter(p => p.geo), extras = extraPlaces(lang, c);
  const base = (set.site_url || "").replace(/\/$/, "");
  const bySlug = Object.fromEntries(places.map(p => [p.slug, p]));
  const days = (c.placePages.days || []).map(d => ({ ...d, stops: d.stops.filter(s => bySlug[s]) })).filter(d => d.stops.length > 1);
  const ld = { "@context": "https://schema.org", "@type": "ItemList", name: U.mapTitle, itemListElement: places.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "TouristAttraction", name: p[lang].name, url: base + ppUrl(lang, p.slug), geo: { "@type": "GeoCoordinates", latitude: p.geo[0], longitude: p.geo[1] } } })).concat(extras.map((x, i) => ({ "@type": "ListItem", position: places.length + i + 1, item: { "@type": "TouristAttraction", name: x.n, url: base + path + "#" + x.s, geo: { "@type": "GeoCoordinates", latitude: x.g[0], longitude: x.g[1] } } }))) };
  const tripLd = days.map(d => ({ "@context": "https://schema.org", "@type": "TouristTrip", name: d[lang][0], description: d[lang][1], url: base + path + "#day-" + d.id, inLanguage: lang,
    itinerary: { "@type": "ItemList", itemListElement: d.stops.map((s, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "TouristAttraction", name: bySlug[s][lang].name, url: base + ppUrl(lang, s) } })) } }));
  const head = ppHead(lang, c, { title: U.mapTitle + " | " + brand, desc: U.mapDesc.replace("{n}", places.filter(p => p.type !== "airport" && p.type !== "shopping").length + extras.filter(x => x.t !== "shopping").length), path, alt: k => "/" + k + "/guide/map/", ld: [ld].concat(tripLd), analyticsHead: h.analytics.head })
    .replace("</head>", '<link rel="stylesheet" href="/vendor/leaflet/leaflet.css"></head>');
  const types = Object.keys(U.types).filter(t => places.some(p => p.type === t) || extras.some(x => x.t === t)), nT = t => places.filter(p => p.type === t).length + extras.filter(x => x.t === t).length;
  const data = places.map(p => ({ s: p.slug, t: p.type, n: p[lang].name, a: p[lang].area, d: p[lang].duration, u: ppUrl(lang, p.slug), i: p.card || "", g: p.geo, w: waLink(set.whatsapp, U.msg.split("{B}").join(brand).split("{p}").join(p[lang].name)) }))
    .concat(extras.map(x => ({ s: x.s, t: x.t, n: x.n, a: x.a, d: "", u: gmapsUrl(x.g), i: "", g: x.g, x: 1, w: waLink(set.whatsapp, U.msg.split("{B}").join(brand).split("{p}").join(x.n)) })));
  const dayWa = d => waLink(set.whatsapp, U.dayMsg.split("{B}").join(brand).split("{d}").join(d[lang][0]) + "\n" + d.stops.map((s, i) => (i + 1) + ". " + bySlug[s][lang].name).join("\n") + "\n\n" + U.planRule);
  const dayCards = days.map(d => '<article class="day-card" id="day-' + d.id + '"><h3>' + esc(d[lang][0]) + '</h3><p>' + esc(d[lang][1]) + '</p>'
    + '<ol class="day-stops">' + d.stops.map(s => '<li><a href="' + ppUrl(lang, s) + '">' + esc(bySlug[s][lang].name) + '</a></li>').join("") + '</ol>'
    + '<p class="day-full">' + ic("clock") + esc(U.dayFull) + '</p>'
    + '<div class="day-btns"><button type="button" class="pp-btn day-show" data-day="' + d.id + '">' + ic("pin") + esc(U.mapOn) + '</button>'
    + '<a class="v2-btn gold" target="_blank" rel="noopener" data-ga-plan="ready_day" data-tour="' + esc(d.en[0]) + '" data-count="' + d.stops.length + '" data-names="' + esc(d.stops.map(s => bySlug[s].en.name).join(" | ")) + '" href="' + esc(dayWa(d)) + '">' + ic("chat") + esc(U.dayBook) + '</a>'
    + '<button type="button" class="pp-btn day-use" data-day="' + d.id + '" data-done="' + esc(U.dayAdded) + '">' + ic("check") + '<span>' + esc(U.dayAdd) + '</span></button></div></article>').join("");
  const body = '<section class="sec guide-hero"><div class="wrap"><p class="eyebrow">' + esc(U.guide) + '</p><h1>' + esc(U.mapTitle) + '</h1><p class="sub">' + esc(U.mapIntro) + '</p></div></section>'
    + (days.length ? '<section class="sec days-sec" id="days"><div class="wrap"><h2>' + esc(U.daysH) + '</h2><p class="sub">' + esc(U.daysSub) + '</p><div class="day-cards">' + dayCards + '</div></div></section>' : '')
    + '<section class="sec map-sec" id="map"><div class="wrap"><div class="gal-chips map-chips"><button type="button" class="on" data-t="">' + esc(U.mapAll) + ' <span>' + (places.length + extras.length) + '</span></button>'
    + types.map(t => '<button type="button" data-t="' + t + '"><i style="background:' + TYPE_COLORS[t] + '"></i>' + esc(U.types[t]) + ' <span>' + nT(t) + '</span></button>').join("") + '</div>'
    + '<div class="map-tools"><button type="button" class="pp-btn" id="mapNear">' + ic("pin") + '<span>' + esc(U.nearBtn) + '</span></button><button type="button" class="pp-btn" id="mapMyDay">' + ic("check") + esc(U.mydayMap) + ' <span data-myday-count></span></button></div>'
    + '<div class="map-status" id="mapStatus" hidden><p><b id="mapStatusT"></b> <small id="mapStatusN"></small></p><button type="button" class="pp-btn" id="mapAll">' + esc(U.showAll) + '</button></div>'
    + '<div class="map-near" id="mapNearBox" hidden><h2>' + esc(U.nearH) + '</h2><ol id="mapNearList"></ol></div>'
    + '<div id="cvmap" class="cv-map" dir="ltr" role="region" aria-label="' + esc(U.mapTitle) + '"></div>'
        + '<h2 class="map-list-h">' + esc(U.mapList) + '</h2><ol class="map-list">' + places.map(p => '<li data-t="' + p.type + '"><a href="' + ppUrl(lang, p.slug) + '"><i style="background:' + TYPE_COLORS[p.type] + '"></i><b>' + esc(p[lang].name) + '</b><small>' + esc(p[lang].area) + '</small></a></li>').join("")
        + extras.map(x => '<li data-t="' + x.t + '" id="li-' + x.s + '"><a href="' + gmapsUrl(x.g) + '" target="_blank" rel="noopener"><i style="background:' + TYPE_COLORS[x.t] + '"></i><b>' + esc(x.n) + '</b><small>' + esc(x.a) + ' · ' + esc(U.gmaps) + '</small></a></li>').join("") + '</ol></div></section>' + planBar(lang, c);
  const S = { gm: U.gmaps, open: U.mapOpen, book: U.popBook, types: U.types, line: U.dayLine, stops: U.stops, near: U.nearBtn, busy: U.nearBusy, err: U.nearErr, denied: U.nearDenied, off: U.nearOff, km: U.nearKm, you: U.nearYou, myday: U.mydayMap, none: U.mydayNone, mdUrl: "/" + lang + "/guide/my-day/", mdLink: U.myday,
    days: Object.fromEntries(days.map(d => [d.id, { n: d[lang][0], s: d.stops }])) };
  const js = '<script src="/vendor/leaflet/leaflet.js"></script><script>(function(){var P=' + JSON.stringify(data).replace(/</g, "\\u003c") + ',C=' + JSON.stringify(TYPE_COLORS) + ',S=' + JSON.stringify(S).replace(/</g, "\\u003c") + ',TY=S.types,K="cv-myday";'
    + 'var map=L.map("cvmap",{scrollWheelZoom:false,tap:true});L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"&copy; <a href=\\"https://www.openstreetmap.org/copyright\\">OpenStreetMap</a>"}).addTo(map);'
    + 'function esc(x){return String(x).replace(/[&<>"]/g,function(ch){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[ch]})}'
    + 'function pop(p){if(p.x)return "<div class=\\"cv-pop\\"><small>"+esc(TY[p.t]||"")+"</small><b>"+esc(p.n)+"</b><span>"+esc(p.a)+"</span><a class=\\"cv-popgm\\" href=\\""+p.u+"\\" target=\\"_blank\\" rel=\\"noopener\\">"+esc(S.gm)+"</a></div><a class=\\"cv-popwa\\" href=\\""+p.w+"\\" target=\\"_blank\\" rel=\\"noopener\\">"+esc(S.book)+"</a>";return "<a class=\\"cv-pop\\" href=\\""+p.u+"\\">"+(p.i?"<img src=\\""+p.i+"\\" alt=\\"\\" width=\\"240\\" height=\\"180\\">":"")+"<small>"+esc(TY[p.t]||"")+"</small><b>"+esc(p.n)+"</b><span>"+esc(p.a)+" · "+esc(p.d)+"</span><em>"+esc(S.open)+"</em></a><a class=\\"cv-popwa\\" href=\\""+p.w+"\\" target=\\"_blank\\" rel=\\"noopener\\">"+esc(S.book)+"</a>"}'
    + 'var M={},by={},all=[];P.forEach(function(p){by[p.s]=p;var ic=p.x?L.divIcon({className:"cv-pin cv-pin-x",html:"<span style=\\"background:"+C[p.t]+"\\"></span>",iconSize:[20,20],iconAnchor:[10,20],popupAnchor:[0,-18]}):L.divIcon({className:"cv-pin",html:"<span style=\\"background:"+C[p.t]+"\\"></span>",iconSize:[26,26],iconAnchor:[13,26],popupAnchor:[0,-24]});'
    + 'var m=L.marker(p.g,{icon:ic,title:p.n,alt:p.n}).bindPopup(pop(p),{maxWidth:260,minWidth:220});m.addTo(map);m._t=p.t;M[p.s]=m;all.push(m)});'
    + 'var core=all.filter(function(m){return m.getLatLng().lng<31.5});function fit(list){if(list.length)map.fitBounds(L.featureGroup(list).getBounds().pad(0.08),{maxZoom:16})}'
    + 'var route=L.layerGroup().addTo(map),me=L.layerGroup().addTo(map),st=document.getElementById("mapStatus"),chips=document.querySelector(".map-chips");'
    + 'function setChip(b){[].forEach.call(chips.children,function(x){x.classList.toggle("on",x===b)})}'
    + 'function showAll(){route.clearLayers();st.hidden=true;setChip(chips.children[0]);all.forEach(function(m){m.addTo(map)});document.querySelectorAll(".map-list li").forEach(function(li){li.hidden=false});fit(core)}'
    + 'function toMap(){var el=document.getElementById("cvmap"),r=el.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)el.scrollIntoView({behavior:"smooth",block:"center"})}'
    + 'function draw(title,slugs,extra){slugs=slugs.filter(function(s){return by[s]});route.clearLayers();all.forEach(function(m){map.removeLayer(m)});setChip(null);var pts=[],mk=[];'
    + 'slugs.forEach(function(s,i){var p=by[s];pts.push(p.g);var m=L.marker(p.g,{icon:L.divIcon({className:"cv-num",html:"<span style=\\"background:"+C[p.t]+"\\">"+(i+1)+"</span>",iconSize:[30,30],iconAnchor:[15,15],popupAnchor:[0,-14]}),title:p.n,alt:(i+1)+". "+p.n}).bindPopup(pop(p),{maxWidth:260,minWidth:220});route.addLayer(m);mk.push(m)});'
    + 'if(pts.length>1)route.addLayer(L.polyline(pts,{color:"#103F49",weight:3,opacity:.8,dashArray:"6 8"}));'
    + 'document.getElementById("mapStatusT").textContent=title;document.getElementById("mapStatusN").innerHTML=esc(S.stops.replace("{n}",slugs.length))+(pts.length>1?" · "+esc(S.line):"")+(extra||"");st.hidden=false;fit(mk);toMap()}'
    + 'function showDay(id){var d=S.days[id];if(d)draw(d.n,d.s)}'
    + 'function myday(){var a=[];try{a=JSON.parse(localStorage.getItem(K)||"[]")}catch(e){}a=a.filter(function(s){return by[s]});var link=" · <a href=\\""+S.mdUrl+"\\">"+esc(S.mdLink)+"</a>";'
    + 'if(!a.length){route.clearLayers();document.getElementById("mapStatusT").textContent=S.myday;document.getElementById("mapStatusN").innerHTML=esc(S.none);st.hidden=false;return}draw(S.myday,a,link)}'
    + 'fit(core);setTimeout(function(){map.invalidateSize();if(!route.getLayers().length&&!M[decodeURIComponent(location.hash.slice(1))])fit(core)},300);'
    + 'var h=decodeURIComponent(location.hash.slice(1));if(M[h]){map.setView(M[h].getLatLng(),15);M[h].openPopup();toMap()}else if(h==="myday")myday();else if(h.indexOf("day-")===0)showDay(h.slice(4));'
    + 'chips.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;route.clearLayers();st.hidden=true;setChip(b);var t=b.getAttribute("data-t"),vis=[];all.forEach(function(m){var on=!t||m._t===t;if(on){m.addTo(map);vis.push(m)}else map.removeLayer(m)});document.querySelectorAll(".map-list li").forEach(function(li){li.hidden=!!t&&li.getAttribute("data-t")!==t});fit(t?vis:core)});'
    + 'document.getElementById("mapAll").addEventListener("click",showAll);document.getElementById("mapMyDay").addEventListener("click",myday);'
    + 'document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".day-show");if(b){showDay(b.getAttribute("data-day"));return}b=e.target.closest&&e.target.closest(".day-use");if(b){var d=S.days[b.getAttribute("data-day")];try{localStorage.setItem(K,JSON.stringify(d.s))}catch(x){}b.querySelector("span").textContent=b.getAttribute("data-done");b.classList.add("on");document.querySelectorAll("[data-myday-count]").forEach(function(c){c.textContent="("+d.s.length+")"})}});'
    + 'var nb=document.getElementById("mapNear"),nbx=document.getElementById("mapNearBox"),nl=document.getElementById("mapNearList"),busy=0;'
    + 'function msg(t,cls){nl.innerHTML="<li class=\\""+(cls||"err")+"\\">"+esc(t)+"</li>";nbx.hidden=false;nbx.scrollIntoView({behavior:"smooth",block:"nearest"})}'
    + 'function done(){busy=0;nb.disabled=false;nb.querySelector("span").textContent=S.near}'
    + 'nb.addEventListener("click",function(){if(busy)return;if(!navigator.geolocation||!window.isSecureContext){msg(S.off);return}busy=1;nb.disabled=true;nb.querySelector("span").textContent=S.busy;msg(S.busy,"wait");'
    + 'var dog=setTimeout(function(){if(busy){done();msg(S.off)}},20000);'
    + 'navigator.geolocation.getCurrentPosition(function(pos){clearTimeout(dog);if(!busy)return;done();var la=pos.coords.latitude,lo=pos.coords.longitude,R=6371,rad=Math.PI/180;'
    + 'function km(g){var dl=(g[0]-la)*rad,dn=(g[1]-lo)*rad,x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(la*rad)*Math.cos(g[0]*rad)*Math.sin(dn/2)*Math.sin(dn/2);return 2*R*Math.asin(Math.sqrt(x))}'
    + 'var list=P.map(function(p){return{p:p,k:km(p.g)}}).sort(function(a,b){return a.k-b.k}).slice(0,5);showAll();me.clearLayers();var you=L.circleMarker([la,lo],{radius:9,color:"#fff",weight:3,fillColor:"#1a73e8",fillOpacity:1}).bindPopup(esc(S.you));me.addLayer(you);'
    + 'nl.innerHTML=list.map(function(x){var k=x.k<10?x.k.toFixed(1):Math.round(x.k);return "<li><a href=\\""+x.p.u+"\\"><b>"+esc(x.p.n)+"</b><small>"+esc(S.km.replace("{k}",k))+"</small></a></li>"}).join("");nbx.hidden=false;'
    + 'fit([you].concat(list.map(function(x){return M[x.p.s]})));nbx.scrollIntoView({behavior:"smooth",block:"start"})},'
    + 'function(e){clearTimeout(dog);if(!busy)return;done();msg(e&&e.code===1?S.denied:S.off)},{enableHighAccuracy:false,timeout:15000,maximumAge:300000})});'
    + '})();</script>';
  return head + '<div id="site" class="' + (ar ? "ar" : "lt") + ' page-guide map-page">' + otherLangs(h.header("guide/map/")) + body + h.footer + h.waKit + '</div>' + h.analytics.body + PP_SCRIPT + js + '</body></html>';
}

/* the top-places grid shown at the top of /ar/guide/ and /en/guide/ */
function topPlacesSection(lang, c) {
  if (!PP_LANGS.includes(lang) || !c.placePages) return "";
  const U = PP_UI[lang], all = c.placePages.places;
  /* owner 2026-12-10: every card has its own "+ add to my day" button (outside the link, so the card still opens the page) */
  const card = p => '<div class="pp-item" data-z="' + (p.zone || "") + '"><a class="pp-card' + (p.card ? ' has-img' : '') + '" data-g="' + p.type + '" href="' + ppUrl(lang, p.slug) + '">' + (p.card ? '<img src="' + esc(p.card) + '" alt="" width="400" height="300" loading="lazy" decoding="async">' : '') + '<small class="pp-type">' + esc(U.types[p.type] || "") + '</small><b>' + esc(p[lang].name) + '</b><small>' + esc(p[lang].area) + ' · ' + esc(p[lang].duration) + '</small></a>'
    + '<button type="button" class="pp-add pp-add-sm" data-myday="' + esc(p.slug) + '" data-on="' + esc(U.added) + '" data-off="+ ' + esc(U.add) + '" aria-pressed="false" aria-label="' + esc(U.add + (lang === "fr" ? "\u00a0: " : ": ") + p[lang].name) + '"><span class="t">+ ' + esc(U.add) + '</span></button></div>';
  const top = all.filter(p => p.top), more = all.filter(p => !p.top);
  /* owner 2026-12-10: the 20 must-sees first, then "more places you may like" grouped by kind (tabs); airports last */
  const groups = Object.keys(U.groups).filter(g => more.some(p => p.type === g)).sort((a, b) => (a === "airport") - (b === "airport"));
  const zones = Object.keys(U.zones).filter(z => all.some(p => p.zone === z));
  const zoneSec = '<div class="wrap pp-zones" id="ppZones"><span>' + esc(U.zoneL) + (lang === "fr" ? "\u00a0:" : ":") + '</span><button type="button" class="on" data-z="">' + esc(U.all) + '</button>'
    + zones.map(z => '<button type="button" data-z="' + z + '">' + esc(U.zones[z]) + ' <span>' + all.filter(p => p.zone === z).length + '</span></button>').join("") + '</div>';
  const moreSec = more.length ? '<section class="sec pp-top pp-more" id="more-places"><div class="wrap"><h2>' + esc(U.moreH) + '</h2><p class="sub">' + esc(U.moreSub) + '</p>'
    + '<div class="pp-tabs"><button type="button" class="on" data-g="">' + esc(U.all) + ' <span>' + more.length + '</span></button>'
    + groups.map(g => '<button type="button" data-g="' + g + '"><i style="background:' + TYPE_COLORS[g] + '"></i>' + esc(U.groups[g]) + ' <span>' + more.filter(p => p.type === g).length + '</span></button>').join("") + '</div>'
    + groups.map(g => '<div class="pp-group" data-g="' + g + '"><h3>' + esc(U.groups[g]) + '</h3><div class="pp-cards">' + more.filter(p => p.type === g).map(card).join("") + '</div></div>').join("")
    + '</div></section>' : '';
  /* owner 2026-12-12: every other place in the guide (content/places.json with coordinates, no page yet) as cards, grouped by section */
  const xs = extraPlaces(lang, c), cats = [...new Set(xs.map(x => x.cat))];
  const catName = id => { const k = ((c.text && c.text[lang] && c.text[lang].categories) || []).find(q => q.id === id); return k ? k.name : id; };
  const xcard = x => '<div class="pa-item"><div class="pp-card pa-card" style="border-top-color:' + TYPE_COLORS[x.t] + '"><small class="pp-type">' + esc(U.types[x.t] || "") + '</small><b>' + esc(x.n) + '</b><small>' + esc(x.a) + '</small>'
    + '<span class="pa-links"><a href="/' + lang + '/guide/map/#' + x.s + '">' + ic("pin") + esc(U.onMap) + '</a><a href="' + gmapsUrl(x.g) + '" target="_blank" rel="noopener">' + esc(U.gmaps) + '</a></span></div></div>';
  const allSec = xs.length ? '<section class="sec pa-all" id="all-places"><div class="wrap"><h2>' + esc(U.allH.replace("{n}", xs.length)) + '</h2><p class="sub">' + esc(U.allSub) + '</p>'
    + '<div class="pp-tabs pa-tabs"><button type="button" class="on" data-c="">' + esc(U.all) + ' <span>' + xs.length + '</span></button>'
    + cats.map(k => '<button type="button" data-c="' + k + '">' + esc(catName(k)) + ' <span>' + xs.filter(x => x.cat === k).length + '</span></button>').join("") + '</div>'
    + cats.map(k => '<div class="pa-group" data-c="' + k + '"><h3>' + esc(catName(k)) + '</h3><div class="pp-cards">' + xs.filter(x => x.cat === k).map(xcard).join("") + '</div></div>').join("")
    + '</div></section>'
    + '<script>(function(){var b=document.querySelectorAll(".pa-tabs button"),g=document.querySelectorAll(".pa-group");[].forEach.call(b,function(x){x.addEventListener("click",function(){var k=x.getAttribute("data-c");[].forEach.call(b,function(y){y.classList.toggle("on",y===x)});[].forEach.call(g,function(y){y.classList.toggle("off",!!k&&y.getAttribute("data-c")!==k)})})})})();</script>' : '';
  /* tabs + area filter. ppSecs(): a section, group or tab with no visible card (search or area) steps aside */
  const js = '<script>(function(){var s=document.getElementById("more-places"),bs=s?s.querySelectorAll(".pp-tabs button"):[],gs=s?s.querySelectorAll(".pp-group"):[];'
    + 'function tab(b){var g=b.getAttribute("data-g");for(var j=0;j<bs.length;j++)bs[j].classList.toggle("on",bs[j]===b);for(var k=0;k<gs.length;k++)gs[k].classList.toggle("off",!!g&&gs[k].getAttribute("data-g")!==g)}'
    + 'for(var i=0;i<bs.length;i++)bs[i].addEventListener("click",function(){tab(this)});'
    + 'window.ppSecs=function(){[].forEach.call(document.querySelectorAll(".pp-top,.pp-group"),function(x){x.hidden=!x.querySelector(".pp-item:not([hidden]):not(.zoff)")});'
    + '[].forEach.call(bs,function(b){var g=b.getAttribute("data-g"),el=g&&s.querySelector(".pp-group[data-g=\\""+g+"\\"]");b.hidden=!!el&&el.hidden})};'
    + 'var zb=document.querySelectorAll("#ppZones button");[].forEach.call(zb,function(b){b.addEventListener("click",function(){var z=b.getAttribute("data-z");[].forEach.call(zb,function(x){x.classList.toggle("on",x===b)});'
    + '[].forEach.call(document.querySelectorAll(".pp-item"),function(it){it.classList.toggle("zoff",!!z&&it.getAttribute("data-z")!==z)});if(bs[0])tab(bs[0]);ppSecs()})})})();</script>';
  return zoneSec + '<section class="sec pp-top" id="top-places"><div class="wrap"><h2>' + esc(U.top.replace("{n}", top.length)) + '</h2><p class="sub">' + esc(U.topSub) + ' <a href="/' + lang + '/guide/my-day/">' + esc(U.myday) + ' <span data-myday-count></span></a></p><p><a class="pp-btn pp-maplink" href="/' + lang + '/guide/map/">' + esc(U.mapLink) + '</a></p><div class="pp-cards">'
    + top.map(card).join("")
    + '</div></div></section>' + moreSec + allSec + js + planBar(lang, c);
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
