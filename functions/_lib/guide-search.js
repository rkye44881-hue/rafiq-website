// Finds the parts of the site's own Cairo guide that match a guest's question (simple keyword search, no extra cost),
// so the assistant answers about places from our guide only. The word index is built ahead, at deploy time.
import { docs, postings } from "./guide-data.js";
import { words } from "./words.mjs";

const N = docs.length;
// returns guide excerpts as text (at most `budget` characters), best matches first, page language preferred
export function guideExcerpts(query, lang, budget = 7000) {
  const q = [...new Set(words(query))].filter(w => Object.prototype.hasOwnProperty.call(postings, w));
  if (!q.length) return "";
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
