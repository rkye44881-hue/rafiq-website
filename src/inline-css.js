/* Landing pages (Gulf families, Ramadan, layover): their stylesheet and the font rules go inside the page itself,
   so the design still shows when a phone on a weak connection gets the page but loses the separate .css download. */
const fs = require("fs");
const path = require("path");
const cache = {};
const min = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").replace(/\n+/g, "\n").trim();
module.exports = function inlineStyle(name) {
  if (!cache[name]) cache[name] = "<style>" + min(fs.readFileSync(path.join(__dirname, "..", "media/fonts/fonts.css"), "utf8")) + "\n"
    + min(fs.readFileSync(path.join(__dirname, name + ".css"), "utf8")).replace(/<\/style/gi, "<\\/style") + "</style>";
  return cache[name];
};
