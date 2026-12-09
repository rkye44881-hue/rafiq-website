/* Reads a translated encyclopedia file (content/encyclopedia/<lang>.txt) into the structure the page renders.
   One line per item:  SUB|text   (subtitle)   FRONT|text   (intro line)   CH|n|title   (chapter)   SEC|n.m|title   (section)   P|text   (paragraph) */
"use strict";
function parseEncyclopedia(text) {
  const out = { subtitle: "", front: [], chapters: [] };
  let ch = null, sec = null;
  text.split("\n").forEach(raw => {
    const line = raw.replace(/\r$/, "");
    if (!line.trim()) return;
    const cut = line.indexOf("|");
    const tag = line.slice(0, cut), rest = line.slice(cut + 1);
    if (tag === "SUB") out.subtitle = rest;
    else if (tag === "FRONT") out.front.push(rest);
    else if (tag === "CH") { const [n, ...t] = rest.split("|"); ch = { num: Number(n), title: t.join("|"), blocks: [], sections: [] }; out.chapters.push(ch); sec = null; }
    else if (tag === "SEC") { const [n, ...t] = rest.split("|"); sec = { num: n, title: t.join("|"), blocks: [] }; if (ch) ch.sections.push(sec); }
    else if (tag === "P" || tag === "H") { const v = tag === "H" ? "\u0001" + rest : rest; if (sec) sec.blocks.push(v); else if (ch) ch.blocks.push(v); }
  });
  return out;
}
/* topics for search: every heading (chapter, section, sub-heading) with the paragraphs under it; ids match the page (t-<chapter>-<k>) */
function encTopics(E) {
  const out = [];
  E.chapters.forEach(ch => {
    let k = 0, cur = { id: "ch-" + ch.num, title: ch.title, ch: ch.title, text: [] }; out.push(cur);
    const walk = blocks => blocks.forEach(b => { if (b.charAt(0) === "\u0001") { k++; cur = { id: "t-" + ch.num + "-" + k, title: b.slice(1), ch: ch.title, text: [] }; out.push(cur); } else cur.text.push(b); });
    walk(ch.blocks);
    ch.sections.forEach(sec => { k++; cur = { id: "t-" + ch.num + "-" + k, title: sec.title, ch: ch.title, text: [] }; out.push(cur); walk(sec.blocks); });
  });
  return out;
}
module.exports = { parseEncyclopedia, encTopics };
