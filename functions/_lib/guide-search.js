// Finds the parts of the site's own Cairo guide that match a guest's question (simple keyword search, no extra cost),
// so the assistant answers about places from our guide only. The word index is built ahead, at deploy time.
import { docs, postings } from "./guide-data.js";
import { words } from "./words.mjs";

const N = docs.length;
const TITLE_MAX = Math.max(8, Math.round(N * 0.05));          // in more titles than this = a common word, not a place name
const titleCounts = new Map();
const titleCount = w => {
  if (!titleCounts.has(w)) titleCounts.set(w, postings[w].reduce((n, v) => n + (v & 1), 0));
  return titleCounts.get(w);
};
// everyday words that happen to be in a page title; they do not make a message a question about a place
const COMMON = new Set(("how with for day days where near about visiting visit outside egyptian egypt airport hotel what when which who why can could " +
  "from into over under after before today tomorrow tonight morning evening night time hour hours price prices cost car cars driver trip trips tour tours " +
  "best good new old big small one two three four five first last next open close closed free family kids people guide practical " +
  "سعر يوم ايام اسعار مطار فندق سياره سواق رحله رحلات عايله افضل احسن").split(" "));
// the guest asks what there is to see or do, without naming a place
const SIGHTS = /\b(what (can|to|should) (i|we) (see|do|visit)|things to (do|see)|places? to (see|visit|go)|sightseeing|itinerary|recommend|suggest|worth (it|seeing|visiting)|must[- ]see)\b|que (voir|faire)|اماكن|أماكن|مزارات|نزور|نشوف|برنامج|تنصح|ترشح/i;
export const guideStats = () => ({ N, TITLE_MAX });
// returns guide excerpts as text (at most `budget` characters), best matches first, page language preferred
export function guideExcerpts(query, lang, budget = 7000) {
  const q = [...new Set(words(query))].filter(w => Object.prototype.hasOwnProperty.call(postings, w));
  if (!q.length) return "";
  // Only when the guest names a place (owner, 27 Dec, cost): a word that is in the title of a few guide
  // pages. Before this, "ok thank you" or "yes 9 am is fine" also matched body text somewhere and every
  // message carried about 6,000 characters of guide pages that had nothing to do with it.
  if (!SIGHTS.test(String(query)) && !q.some(w => { if (COMMON.has(w)) return false; const t = titleCount(w); return t > 0 && t <= TITLE_MAX; })) return "";
  const score = new Map();
  for (const w of q) {
    const list = postings[w];                       // numbers: doc * 2 + (1 if the word is in the title)
    const idf = Math.log(1 + N / list.length);
    for (const v of list) {
      const i = v >> 1;
      score.set(i, (score.get(i) || 0) + idf * (v & 1 ? 3 : 1));
    }
  }
  const scored = [];
  for (const [i, s0] of score) {
    const d = docs[i];
    let s = s0 * (d.l === lang ? 1.15 : d.l === "en" || d.l === "ar" ? 1 : 0.8);
    if (d.k === "p") s *= 1.2;
    scored.push([s, d]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  const out = [], seen = new Set();
  let used = 0;
  for (const [, d] of scored) {
    const key = d.u.replace(/^\/\w\w\//, "");          // same topic in another language: keep only the best one
    if (seen.has(key)) continue;
    seen.add(key);
    const text = d.x.length > 2500 ? d.x.slice(0, 2500) + " ..." : d.x;
    const block = `### ${d.t}\nLink: ${d.u.replace(/^\/\w\w\//, "/" + lang + "/")}\n${text}`;
    if (used + block.length > budget) { if (out.length >= 2) break; else continue; }
    out.push(block); used += block.length;
    if (out.length >= 6) break;
  }
  return out.join("\n\n");
}
