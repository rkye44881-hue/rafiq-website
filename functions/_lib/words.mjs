// Normalises text into search words (shared by make-guide.js at build time and guide-search.js at run time).
const AR_PREFIX = /^(وال|بال|كال|فال|لل|ال|و)(?=..)/;
export function words(s) {
  return String(s).toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")          // accents (é -> e)
    .replace(/[ً-ٰٟـ]/g, "")                 // Arabic marks and tatweel
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .split(/[^\p{L}\p{N}]+/u)
    .map(w => w.replace(AR_PREFIX, ""))
    .filter(w => w.length > 2);
}

