/* Static site build: reads content/*.json and writes the finished site to dist/.
   No dependencies. Run with:  node build.js */
"use strict";
const fs = require("fs");
const path = require("path");
const { renderLayover } = require("./src/layover.js");
const { renderTripsHub, renderTrip, publishedTrips } = require("./src/trips.js");
const { renderRamadan } = require("./src/ramadan.js");
const { renderGulf } = require("./src/gulf.js");
const { renderPage, renderGuide, renderEncyclopedia, renderGallery, renderDriverPage, renderLanding, renderReviews, renderReviewVideo, renderAbout, renderBlog, renderPost, blogPosts, renderPrices, renderTerms, renderReview, renderReviewRedirect, analytics, renderVideos, renderPlace, renderMyDay, renderGuideMap, LANGS } = require("./src/render.js");

const { parseEncyclopedia, encTopics } = require("./src/encyclopedia.js");
const ROOT = __dirname;
const OUT = path.join(ROOT, "dist");
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));

const content = {
  version: Date.now().toString(36),
  settings: read("content/settings.json"),
  places: read("content/places.json"),
  tours: read("content/tours.json").tours,
  fleet: read("content/fleet.json").cars,
  services: read("content/services.json").services,
  northcoast: read("content/northcoast.json"),
  guide: read("content/guide.json"),
  placePages: read("content/place-pages.json"),
  encyclopedia: { ar: parseEncyclopedia(fs.readFileSync(path.join(ROOT, "content/encyclopedia/ar.txt"), "utf8")), en: parseEncyclopedia(fs.readFileSync(path.join(ROOT, "content/encyclopedia/en.txt"), "utf8")), fr: parseEncyclopedia(fs.readFileSync(path.join(ROOT, "content/encyclopedia/fr.txt"), "utf8")), de: parseEncyclopedia(fs.readFileSync(path.join(ROOT, "content/encyclopedia/de.txt"), "utf8")), it: parseEncyclopedia(fs.readFileSync(path.join(ROOT, "content/encyclopedia/it.txt"), "utf8")) },
  library: read("content/library.json").photos,
  driverPage: read("content/service-driver.json"),
  landingPG: read("content/landing-pyramids-gem.json"),
  landingRamadan: read("content/landing-ramadan.json"),
  landingFamilies: read("content/landing-families.json"),
  reviews: read("content/reviews.json").reviews,
  tripadvisor: read("content/tripadvisor.json"),
  /* {clients} in the About text is filled from settings.clients_count (one number for the whole site) */
  about: JSON.parse(fs.readFileSync(path.join(ROOT, "content/about.json"), "utf8").split("{clients}").join(String(require("./src/render.js").clientsNow(read("content/settings.json"))))).about,
  blog: read("content/blog.json").posts,
  prices: read("content/prices.json"),
  terms: read("content/terms.json"),
  /* drafts and articles scheduled for a later date show on preview branches only, never on main (the live site) */
  previewDrafts: process.env.PREVIEW === "1" || !!(process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== "main"),
  /* today's date in Cairo: an article goes live on the first build on or after its date (the daily rebuild workflow makes that build) */
  today: process.env.SITE_DATE || new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10),
  offers: fs.existsSync(path.join(ROOT, "content/offers.json")) ? read("content/offers.json").offers : [],
  weekly: fs.existsSync(path.join(ROOT, "content/weekly-video.json")) ? read("content/weekly-video.json") : { videos: [] },
  text: Object.fromEntries(LANGS.map(l => [l, read("content/text/" + l + ".json")])),
  labels: Object.fromEntries(LANGS.map(l => [l, read("src/labels/" + l + ".json")]))
};

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });

for (const lang of LANGS) {
  fs.mkdirSync(path.join(OUT, lang), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "index.html"), renderPage(lang, content));
  fs.mkdirSync(path.join(OUT, lang, "north-coast"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "north-coast", "index.html"), renderPage(lang, content, "sahel"));
  fs.mkdirSync(path.join(OUT, lang, "hieroglyphs"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "hieroglyphs", "index.html"), renderPage(lang, content, "hieroglyphs"));   /* name-in-hieroglyphs tool, moved off the home page */
  fs.mkdirSync(path.join(OUT, lang, "offers"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "offers", "index.html"), renderPage(lang, content, "offers"));
  fs.mkdirSync(path.join(OUT, lang, "guide"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "guide", "index.html"), (lang === "ar" || lang === "en" || lang === "fr" || lang === "de" || lang === "it") ? renderEncyclopedia(lang, content) : renderGuide(lang, content));
  fs.mkdirSync(path.join(OUT, lang, "gallery"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "gallery", "index.html"), renderGallery(lang, content));
  fs.mkdirSync(path.join(OUT, lang, "private-driver-cairo"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "private-driver-cairo", "index.html"), renderDriverPage(lang, content));
  fs.mkdirSync(path.join(OUT, lang, content.landingPG.slug), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, content.landingPG.slug, "index.html"), renderLanding(lang, content));
  fs.mkdirSync(path.join(OUT, lang, content.landingRamadan.slug), { recursive: true });   /* Ramadan 2027: its own page design */
  fs.writeFileSync(path.join(OUT, lang, content.landingRamadan.slug, "index.html"), renderRamadan(lang, content, analytics(lang, content.settings)));
  fs.mkdirSync(path.join(OUT, lang, content.landingFamilies.slug), { recursive: true });   /* Gulf and Arab families: its own page design */
  fs.writeFileSync(path.join(OUT, lang, content.landingFamilies.slug, "index.html"), renderGulf(lang, content, analytics(lang, content.settings)));
  fs.mkdirSync(path.join(OUT, lang, "reviews"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "reviews", "index.html"), renderReviews(lang, content));
  for (const r of content.reviews.filter(x => x.page)) {   /* reviews with their own page */
    fs.mkdirSync(path.join(OUT, lang, "reviews", r.page), { recursive: true });
    fs.writeFileSync(path.join(OUT, lang, "reviews", r.page, "index.html"), renderReviewVideo(lang, content, r));
  }
  fs.mkdirSync(path.join(OUT, lang, "about"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "about", "index.html"), renderAbout(lang, content));
  fs.mkdirSync(path.join(OUT, lang, "blog"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "blog", "index.html"), renderBlog(lang, content));
  fs.mkdirSync(path.join(OUT, lang, "prices"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "prices", "index.html"), renderPrices(lang, content));
  fs.mkdirSync(path.join(OUT, lang, "terms"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "terms", "index.html"), renderTerms(lang, content));
  fs.mkdirSync(path.join(OUT, lang, "cairo-layover"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "cairo-layover", "index.html"), renderLayover(lang, content, analytics(lang, content.settings)));   /* layover / transit landing page */
  /* "Today's Trip" cartoon series: a hub page and one page per trip */
  fs.mkdirSync(path.join(OUT, lang, "trips"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "trips", "index.html"), renderTripsHub(lang, content, analytics(lang, content.settings)));
  for (const t of publishedTrips(content)) { fs.mkdirSync(path.join(OUT, lang, "trips", t.slug), { recursive: true }); fs.writeFileSync(path.join(OUT, lang, "trips", t.slug, "index.html"), renderTrip(lang, content, t, analytics(lang, content.settings))); }
  fs.mkdirSync(path.join(OUT, lang, "review"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "review", "index.html"), renderReview(lang, content));   /* QR target on the drivers' "rate your trip" cards */
  for (const post of blogPosts(content, lang)) {
    fs.mkdirSync(path.join(OUT, lang, "blog", post.slug), { recursive: true });
    fs.writeFileSync(path.join(OUT, lang, "blog", post.slug, "index.html"), renderPost(lang, content, post));
  }
}

/* page explainer videos (media/pv): inject a tap-to-play section into the main pages */
{
  const { PV, injectPageVideo } = require("./src/page-video.js");
  const pvBase = (content.settings.site_url || "https://cairovoyage.com").replace(/\/$/, "");
  for (const lang of LANGS) for (const key of Object.keys(PV)) {
    const f = path.join(OUT, lang, PV[key].dir, "index.html");
    if (fs.existsSync(f) && fs.existsSync(path.join(ROOT, "media", "pv", key + "-" + (lang === "ar" ? "ar" : "en") + ".mp4"))) fs.writeFileSync(f, injectPageVideo(fs.readFileSync(f, "utf8"), lang, key, pvBase));
  }
}

/* the stylesheet ships without comments and line breaks (smaller download, same rules) */
fs.writeFileSync(path.join(OUT, "assets/style.css"), fs.readFileSync(path.join(ROOT, "src/style.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").replace(/\n+/g, "\n").trim());
fs.copyFileSync(path.join(ROOT, "src/guide-search.js"), path.join(OUT, "assets/guide-search.js"));
fs.copyFileSync(path.join(ROOT, "src/site-search.js"), path.join(OUT, "assets/site-search.js"));
/* site search index per language (guide place pages + every encyclopedia topic), loaded by the home search only when the visitor starts typing */
for (const lang of LANGS) {
  const items = content.placePages.places.map(p => ({ t: p[lang].name, c: p[lang].area, x: [].concat(p[lang].intro, p[lang].highlights, p[lang].tips, p[lang].faq.map(q => q.join(" "))).join(" "), u: "/" + lang + "/guide/" + p.slug + "/", k: "p" }))
    .concat(encTopics(content.encyclopedia[lang]).filter(t => t.text.length || t.id.indexOf("ch-") === 0).map(t => ({ t: t.title, c: t.ch, x: t.text.join(" "), u: "/" + lang + "/guide/#" + t.id, k: "e" })));
  fs.writeFileSync(path.join(OUT, "assets", "search-" + lang + ".json"), JSON.stringify(items));
}
const clockCard = "\n" + fs.readFileSync(path.join(ROOT, "src/clock-card.js"), "utf8");   /* tap the Cairo clock: time + weather card (all pages) */
const calcJs = fs.readFileSync(path.join(ROOT, "src/calc.js"), "utf8") + fs.readFileSync(path.join(ROOT, "src/touches.js"), "utf8");   /* + scroll road and seasonal celebration on every page */   /* price calculator (home + prices pages) */
fs.writeFileSync(path.join(OUT, "assets/nav.js"), fs.readFileSync(path.join(ROOT, "src/nav.js"), "utf8") + clockCard + calcJs);
fs.writeFileSync(path.join(OUT, "assets/app.js"),
  fs.readFileSync(path.join(ROOT, "src/shared.js"), "utf8") + "\n" + fs.readFileSync(path.join(ROOT, "src/client.js"), "utf8") + clockCard + calcJs);
fs.cpSync(path.join(ROOT, "public"), OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "assets", "gulf.css"), fs.readFileSync(path.join(ROOT, "src/gulf.css"), "utf8")); fs.writeFileSync(path.join(OUT, "assets", "gulf.js"), fs.readFileSync(path.join(ROOT, "src/gulf-client.js"), "utf8"));
fs.writeFileSync(path.join(OUT, "assets", "ramadan.css"), fs.readFileSync(path.join(ROOT, "src/ramadan.css"), "utf8")); fs.writeFileSync(path.join(OUT, "assets", "ramadan.js"), fs.readFileSync(path.join(ROOT, "src/ramadan-client.js"), "utf8"));
fs.writeFileSync(path.join(OUT, "assets", "motion.js"), fs.readFileSync(path.join(ROOT, "src/motion.js"), "utf8"));   /* home page motion (GSAP + Lenis, loaded after the page) */
fs.writeFileSync(path.join(OUT, "assets", "layover.css"), fs.readFileSync(path.join(ROOT, "src/layover.css"), "utf8")); fs.writeFileSync(path.join(OUT, "assets", "layover.js"), fs.readFileSync(path.join(ROOT, "src/layover-client.js"), "utf8"));
fs.mkdirSync(path.join(OUT, "review"), { recursive: true }); fs.writeFileSync(path.join(OUT, "review", "index.html"), renderReviewRedirect());
// Drivers control panel (fleet/README.md): served at /fleet/, not linked from the site
fs.cpSync(path.join(ROOT, "fleet/dashboard"), path.join(OUT, "fleet"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "fleet/firebase-config.json"), path.join(OUT, "fleet/firebase-config.json"));
{
  // A new address on every build, so a phone (or the home-screen app) never keeps an old copy of the panel
  const v = "?v=" + content.version;
  const page = path.join(OUT, "fleet/index.html");
  fs.writeFileSync(page, fs.readFileSync(page, "utf8").replace('href="style.css"', 'href="style.css' + v + '"').replace('src="app.js"', 'src="app.js' + v + '"'));
  const app = path.join(OUT, "fleet/app.js");
  fs.writeFileSync(app, fs.readFileSync(app, "utf8").replace('from "./maps.js"', 'from "./maps.js' + v + '"'));
}
const pixelId = (content.settings.tiktok_pixel_id || "").replace(/[^A-Za-z0-9]/g, "");
if (pixelId) fs.writeFileSync(path.join(OUT, "tiktok-pixel.js"), fs.readFileSync(path.join(ROOT, "src/tiktok-pixel.js"), "utf8").replace("__PIXEL_ID__", pixelId));
if (fs.existsSync(path.join(ROOT, "media"))) fs.cpSync(path.join(ROOT, "media"), path.join(OUT, "media"), { recursive: true });
// videos page: every language (French, German and Italian show the English videos)
for (const lang of LANGS) {
  fs.mkdirSync(path.join(OUT, lang, "videos"), { recursive: true });
  fs.writeFileSync(path.join(OUT, lang, "videos", "index.html"), renderVideos(lang, content));
  {
    for (const p of content.placePages.places) { fs.mkdirSync(path.join(OUT, lang, "guide", p.slug), { recursive: true }); fs.writeFileSync(path.join(OUT, lang, "guide", p.slug, "index.html"), renderPlace(lang, content, p)); }
    fs.mkdirSync(path.join(OUT, lang, "guide", "my-day"), { recursive: true }); fs.writeFileSync(path.join(OUT, lang, "guide", "my-day", "index.html"), renderMyDay(lang, content));
    fs.mkdirSync(path.join(OUT, lang, "guide", "map"), { recursive: true }); fs.writeFileSync(path.join(OUT, lang, "guide", "map", "index.html"), renderGuideMap(lang, content));
  }
}
// The root address shows the Arabic home page itself (no redirect), with its canonical set to /ar/
fs.writeFileSync(path.join(OUT, "index.html"), renderPage("ar", content));

const base = (content.settings.site_url || "").replace(/\/$/, "");
const TODAY = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, "sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
  + ["", "cairo-layover/", "ramadan-private-driver-cairo/", "family-private-driver-cairo/", "offers/", "hieroglyphs/", "north-coast/", "guide/", "gallery/", "private-driver-cairo/", "pyramids-gem-private-driver/", "reviews/", "about/", "blog/", "prices/", "terms/"].map(pg => LANGS.map(l => "  <url><loc>" + base + "/" + l + "/" + pg + "</loc><lastmod>" + TODAY + "</lastmod>" + LANGS.map(k => '<xhtml:link rel="alternate" hreflang="' + k + '" href="' + base + "/" + k + "/" + pg + '"/>').join("") + "</url>").join("\n")).join("\n")
  + "\n" + LANGS.map(l => "  <url><loc>" + base + "/" + l + "/videos/</loc><lastmod>" + TODAY + "</lastmod>" + LANGS.map(k => '<xhtml:link rel="alternate" hreflang="' + k + '" href="' + base + "/" + k + '/videos/"/>').join("") + "</url>").join("\n")
  + "\n</urlset>\n");
{ const pwa = require("./src/place-pages.js").pwaFiles(content); fs.writeFileSync(path.join(OUT, "manifest.webmanifest"), pwa.manifest); fs.writeFileSync(path.join(OUT, "sw.js"), pwa.sw); }
{ const ppLocs = content.placePages.places.concat([{ slug: "map" }]).map(p => LANGS.map(l => "  <url><loc>" + base + "/" + l + "/guide/" + p.slug + "/</loc><lastmod>" + TODAY + "</lastmod>" + LANGS.map(k => '<xhtml:link rel="alternate" hreflang="' + k + '" href="' + base + "/" + k + "/guide/" + p.slug + '/"/>').join("") + '<xhtml:link rel="alternate" hreflang="x-default" href="' + base + "/en/guide/" + p.slug + '/"/></url>').join("\n")).join("\n");
  fs.writeFileSync(path.join(OUT, "sitemap.xml"), fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8").replace("\n</urlset>", "\n" + ppLocs + "\n</urlset>")); }
// review pages with a video: listed with the video sitemap tags
{ const x = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), sec = d => { const m = /PT(?:(\d+)M)?(?:(\d+)S)?/.exec(d || "") || []; return (+m[1] || 0) * 60 + (+m[2] || 0); };
  const rvLocs = content.reviews.filter(r => r.page).map(r => LANGS.map(l => { const u = k => base + "/" + k + "/reviews/" + r.page + "/", v = base + "/media/reviews/" + r.video;
    return "  <url><loc>" + u(l) + "</loc><lastmod>" + r.date + "</lastmod>" + LANGS.map(k => '<xhtml:link rel="alternate" hreflang="' + k + '" href="' + u(k) + '"/>').join("") + '<xhtml:link rel="alternate" hreflang="x-default" href="' + u("en") + '"/>'
      + "<video:video><video:thumbnail_loc>" + v + "-poster.webp</video:thumbnail_loc><video:title>" + x(r.title[l]) + "</video:title><video:description>" + x(r.desc[l]) + "</video:description><video:content_loc>" + v + ".mp4</video:content_loc><video:duration>" + sec(r.duration) + "</video:duration><video:publication_date>" + r.date + "T12:00:00+02:00</video:publication_date></video:video></url>"; }).join("\n")).join("\n");
  if (rvLocs) { const f = path.join(OUT, "sitemap.xml"); fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace('xmlns:xhtml="http://www.w3.org/1999/xhtml">', 'xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">').replace("\n</urlset>", "\n" + rvLocs + "\n</urlset>")); } }
// "Today's Trip": the hub and each trip, with the video sitemap tags (each language has its own video file)
{ const x = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), TD = require("./content/trips.json");
  const alt = p => LANGS.map(k => '<xhtml:link rel="alternate" hreflang="' + k + '" href="' + base + "/" + k + "/trips/" + p + '"/>').join("") + '<xhtml:link rel="alternate" hreflang="x-default" href="' + base + "/en/trips/" + p + '"/>';
  const tpLocs = LANGS.map(l => "  <url><loc>" + base + "/" + l + "/trips/</loc><lastmod>" + TODAY + "</lastmod>" + alt("") + "</url>").concat(publishedTrips(content).flatMap(t => LANGS.map(l => { const v = base + "/media/trips/" + t.slug + "-" + l;
    return "  <url><loc>" + base + "/" + l + "/trips/" + t.slug + "/</loc><lastmod>" + t.date + "</lastmod>" + alt(t.slug + "/") + "<video:video><video:thumbnail_loc>" + v + "-poster.webp</video:thumbnail_loc><video:title>" + x(t[l].seo_title.split("|")[0].trim()) + "</video:title><video:description>" + x(t[l].seo_desc) + "</video:description><video:content_loc>" + v + ".mp4</video:content_loc><video:duration>" + t.seconds[l] + "</video:duration><video:publication_date>" + t.date + "T09:00:00+02:00</video:publication_date></video:video></url>"; }))).join("\n");
  const f = path.join(OUT, "sitemap.xml"); let sm = fs.readFileSync(f, "utf8"); if (!/xmlns:video=/.test(sm)) sm = sm.replace('xmlns:xhtml="http://www.w3.org/1999/xhtml">', 'xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">');
  fs.writeFileSync(f, sm.replace("\n</urlset>", "\n" + tpLocs + "\n</urlset>")); }
fs.writeFileSync(path.join(OUT, "robots.txt"), "User-agent: *\nAllow: /\nDisallow: /fleet/\nSitemap: " + base + "/sitemap.xml\n");

// published articles go into the sitemap too (one entry per language that has the article)
const postUrls = content.blog.filter(p => !p.draft && !(p.date > content.today)).flatMap(p => LANGS.filter(l => p.body && p.body[l]).map(l => ({ l, slug: p.slug })));
const postLocs = postUrls.map(u => "  <url><loc>" + base + "/" + u.l + "/blog/" + u.slug + "/</loc><lastmod>" + TODAY + "</lastmod></url>").join("\n");
if (postLocs) {
  const sm = fs.readFileSync(path.join(OUT, "sitemap.xml"), "utf8").replace("\n</urlset>", "\n" + postLocs + "\n</urlset>");
  fs.writeFileSync(path.join(OUT, "sitemap.xml"), sm);
}
// Accessibility: every page gets one <main> landmark around its content (between the site header and footer)
const walkHtml = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walkHtml(path.join(dir, e.name)) : e.name === "index.html" ? [path.join(dir, e.name)] : []);
for (const f of walkHtml(OUT)) {
  const h = fs.readFileSync(f, "utf8");
  if (h.includes("<main")) continue;
  const headerEnd = h.indexOf("</header>");
  const footerAt = h.indexOf('<footer class="foot">');
  if (headerEnd < 0 || footerAt < headerEnd) continue;
  const cut = headerEnd + "</header>".length;
  fs.writeFileSync(f, h.slice(0, cut) + '<main id="main">' + h.slice(cut, footerAt) + "</main>" + h.slice(footerAt));
}
// Live chat (Tidio): the standard async snippet on every page. async does not block rendering, so pages stay as fast.
if (content.settings.tidio_script && content.settings.tidio_enabled !== false) {
  for (const f of walkHtml(OUT)) {
    const h = fs.readFileSync(f, "utf8");
    if (h.includes(content.settings.tidio_script) || !h.includes("</body>")) continue;
    // the home pages (/ and /<lang>/) stay without the chat
    const rel = path.relative(OUT, f).split(path.sep).join("/");
    if (rel === "index.html" || /^[a-z]{2}\/index\.html$/.test(rel)) continue;
    fs.writeFileSync(f, h.replace("</body>", '<script src="' + content.settings.tidio_script + '" async></script></body>'));
  }
}
// SEO: Google cuts titles after ~60 characters and descriptions after ~160. When a title is too long, drop the
// trailing brand name (Google shows the site name anyway); when a description is too long, end it at the last
// full sentence (or word) that fits. Only the <title> / meta description tags change, never the page text.
{
  const unesc = t => t.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  const reesc = t => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&#39;");
  const BRAND = /\s*[|–-]\s*(Cairo Voyage|رحلة القاهرة)\s*$/;
  const fitDesc = d => {
    if (d.length <= 160) return d;
    const cut = d.slice(0, 160);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("، "), cut.lastIndexOf("! "), cut.lastIndexOf("؟ "));
    if (end >= 90) return cut.slice(0, end + 1).trim();
    const sp = cut.lastIndexOf(" ");
    return cut.slice(0, sp).replace(/[,،:;–-]+$/, "").trim() + "…";
  };
  for (const f of walkHtml(OUT)) {
    let h = fs.readFileSync(f, "utf8"), o = h;
    h = h.replace(/<title>([^<]*)<\/title>/, (m, t) => { const u = unesc(t); return u.length > 65 && BRAND.test(u) ? "<title>" + reesc(u.replace(BRAND, "")) + "</title>" : m; });
    h = h.replace(/(<meta (?:name="description"|property="og:description") content=")([^"]*)(")/g, (m, a, d, b) => { const u = unesc(d); return u.length > 160 ? a + reesc(fitDesc(u)) + b : m; });
    // Sharing preview (WhatsApp, Facebook, X): a page that has no picture of its own gets the site's main photo,
    // and a page with no sharing tags at all gets its own title, description and address.
    if (h.includes("</head>") && !/<meta name="robots" content="[^"]*noindex/.test(h)) {
      const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1], desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1], canon = (h.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
      let add = "";
      if (title && !h.includes('property="og:title"')) add += '<meta property="og:title" content="' + title + '">';
      if (desc && !h.includes('property="og:description"')) add += '<meta property="og:description" content="' + desc + '">';
      if (canon && !h.includes('property="og:url"')) add += '<meta property="og:url" content="' + canon + '">';
      if (!h.includes('property="og:image"')) add += '<meta property="og:image" content="' + base + '/media/hero-jetour-black.webp">';
      if (!h.includes('name="twitter:card"')) add += '<meta name="twitter:card" content="summary_large_image">';
      if (add) h = h.replace("</head>", add + "</head>");
    }
    if (h !== o) fs.writeFileSync(f, h);
  }
}
console.log("Built " + LANGS.length + " pages into dist/");
/* the website assistant reads the guide from functions/_lib/guide-data.js; rebuild it from the same content */
require("./functions/_lib/make-guide.js").make().then(n => console.log("Assistant guide index: " + n + " items"));
