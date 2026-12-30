/* 25-second explainer video for the main pages: Arabic reel on /ar/, English reel on the other languages.
   Tap to play (only a small poster loads with the page). Injected after the page's first section. */
const PV = {
  home: { dir: "", ar: "رحلة القاهرة", en: "Cairo Voyage", fr: "Cairo Voyage", de: "Cairo Voyage", it: "Cairo Voyage" },
  offers: { dir: "offers", ar: "العروض", en: "Our offers", fr: "Nos offres", de: "Unsere Angebote", it: "Le nostre offerte" },
  prices: { dir: "prices", ar: "الأسعار", en: "Our prices", fr: "Nos prix", de: "Unsere Preise", it: "I nostri prezzi" },
  pd: { dir: "private-driver-cairo", ar: "سواق خاص في القاهرة", en: "Private driver in Cairo", fr: "Chauffeur privé au Caire", de: "Privatfahrer in Kairo", it: "Autista privato al Cairo" },
  pg: { dir: "pyramids-gem-private-driver", ar: "يوم الأهرامات والمتحف الكبير", en: "Pyramids & GEM day", fr: "Journée Pyramides et GEM", de: "Pyramiden- & GEM-Tag", it: "Giornata Piramidi e GEM" },
  nc: { dir: "north-coast", ar: "الساحل الشمالي", en: "The North Coast", fr: "La côte nord", de: "Die Nordküste", it: "La costa nord" },
  about: { dir: "about", ar: "قصة أبو خالد", en: "Abu Khaled's story", fr: "L'histoire d'Abu Khaled", de: "Abu Khaleds Geschichte", it: "La storia di Abu Khaled" },
  reviews: { dir: "reviews", ar: "آراء ضيوفنا", en: "Our guests' reviews", fr: "Les avis de nos voyageurs", de: "Stimmen unserer Gäste", it: "Le recensioni dei nostri ospiti" },
  gallery: { dir: "gallery", ar: "معرض الصور", en: "Our photo gallery", fr: "Notre galerie photo", de: "Unsere Fotogalerie", it: "La nostra galleria foto" }
};
const UI = {
  ar: { k: "شوف في ٢٥ ثانية", t: n => n + " في ٢٥ ثانية", p: "تشغيل الفيديو", s: "فيديو قصير بصور وفيديوهات حقيقية من رحلاتنا وعربياتنا." },
  en: { k: "Watch in 25 seconds", t: n => n + " in 25 seconds", p: "Play video", s: "A short video with real photos and clips from our trips and cars." },
  fr: { k: "En 25 secondes", t: n => n + " en 25 secondes", p: "Lire la vidéo", s: "Une courte vidéo avec de vraies photos et vidéos de nos trajets et voitures (en anglais)." },
  de: { k: "In 25 Sekunden", t: n => n + " in 25 Sekunden", p: "Video abspielen", s: "Ein kurzes Video mit echten Fotos und Clips unserer Fahrten und Autos (auf Englisch)." },
  it: { k: "In 25 secondi", t: n => n + " in 25 secondi", p: "Guarda il video", s: "Un breve video con foto e clip reali dei nostri viaggi e delle nostre auto (in inglese)." }
};
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const CSS = '<style>.pv-sec{padding:56px 0}.pv-wrap{max-width:1100px;margin:0 auto;padding:0 20px;display:grid;grid-template-columns:1fr 320px;gap:48px;align-items:center}.pv-k{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:rgba(200,102,47,.12);color:#9A4C26;font-weight:800;font-size:.85rem}.pv-k::before{content:"";width:8px;height:8px;border-radius:50%;background:#C8662F}.pv-tx h2{margin:14px 0 10px;font-size:clamp(1.5rem,3vw,2.2rem);line-height:1.2}.pv-tx p{margin:0;opacity:.8;max-width:46ch}.pv-ph{justify-self:center;width:300px;max-width:78vw;aspect-ratio:9/16;border-radius:36px;padding:9px;background:linear-gradient(160deg,#16525F,#0B2F37);box-shadow:0 30px 60px -28px rgba(11,47,55,.7),0 0 0 1px rgba(16,63,73,.25)}.pv-b,.pv-ph video{display:block;width:100%;height:100%;border:0;padding:0;border-radius:28px;overflow:hidden;background:#000;cursor:pointer;position:relative}.pv-b img{width:100%;height:100%;object-fit:cover;display:block}.pv-pl{position:absolute;left:50%;top:50%;width:78px;height:78px;margin:-39px 0 0 -39px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.28);backdrop-filter:blur(14px) saturate(180%);-webkit-backdrop-filter:blur(14px) saturate(180%);border:1.5px solid rgba(255,255,255,.6);box-shadow:inset 0 2px 2px rgba(255,255,255,.6),0 12px 30px -10px rgba(0,0,0,.6)}.pv-pl svg{width:34px;height:34px;fill:#fff;margin-inline-start:4px}.pv-lb{position:absolute;bottom:16px;left:50%;transform:translateX(-50%);padding:7px 14px;border-radius:999px;background:rgba(11,47,55,.75);color:#fff;font-weight:700;font-size:.82rem;white-space:nowrap}@media (max-width:820px){.pv-wrap{grid-template-columns:1fr;gap:26px;text-align:center}.pv-tx p{margin:0 auto}}</style>';
const JS = '<script>(function(){document.querySelectorAll(".pv-b").forEach(function(b){b.addEventListener("click",function(){var v=document.createElement("video");v.src=b.getAttribute("data-src");v.controls=true;v.autoplay=true;v.playsInline=true;v.setAttribute("playsinline","");var i=b.querySelector("img");v.poster=i.currentSrc||i.src;b.replaceWith(v);var p=v.play();if(p&&p.catch)p.catch(function(){})})})})();</script>';
function injectPageVideo(html, lang, key, base) {
  const P = PV[key], U = UI[lang] || UI.en, vl = lang === "ar" ? "ar" : "en";
  const src = "/media/pv/" + key + "-" + vl + ".mp4", post = "/media/pv/" + key + "-" + vl + "-poster.webp", sm = "/media/pv/" + key + "-" + vl + "-poster-sm.webp", md = "/media/pv/" + key + "-" + vl + "-poster-m.webp";
  const title = U.t(P[lang] || P.en);
  const ld = { "@context": "https://schema.org", "@type": "VideoObject", name: title + " | Cairo Voyage", description: U.s, thumbnailUrl: [base + post], uploadDate: "2026-12-14T00:00:00+02:00", duration: "PT24S", contentUrl: base + src, inLanguage: vl };
  const sec = '<section class="pv-sec"><div class="pv-wrap"><div class="pv-tx"><span class="pv-k">' + esc(U.k) + '</span><h2>' + esc(title) + '</h2><p>' + esc(U.s) + '</p></div><div class="pv-ph"><button class="pv-b" type="button" data-src="' + src + '" aria-label="' + esc(U.p) + '"><img src="' + md + '" srcset="' + sm + ' 360w, ' + md + ' 540w" sizes="300px" width="540" height="960" alt="' + esc(title) + '" loading="lazy" decoding="async"><span class="pv-pl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span><span class="pv-lb">' + esc(U.p) + ' · 0:24</span></button></div></div></section>' + JS;
  let i = html.indexOf("</section>");
  if (i < 0) return html;
  if (key !== "home") { const j = html.indexOf("</section>", i + 10); if (j > 0) i = j; }
  html = html.slice(0, i + 10) + sec + html.slice(i + 10);
  return html.replace("</head>", '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, "\\u003c") + "</script></head>");
}
module.exports = { PV, injectPageVideo };
