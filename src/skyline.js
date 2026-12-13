"use strict";
/* Glowing Cairo skyline for the layover hero: pyramids, Muhammad Ali mosque, Bab Zuweila (Al-Muizz gate),
   the Hanging Church, Cairo Tower, Al-Azhar and Sultan Hassan. Amber outlines and lit windows on dark navy.
   One inline SVG, no images. The four main landmarks sit in the middle (x 340-860) so a phone shows them all.
   Under the city: "nile" = the river with a soft reflection and moving light, "lanterns" = a string of fanous. */

const r = (x, y, w, h) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>';
const p = d => '<path d="' + d + '"/>';
/* a pencil minaret: shaft, balconies, cone */
const pencil = (x, top, ground, balc) => r(x - 3, top, 6, ground - top) + balc.map(b => r(x - 6, b, 12, 3)).join("") + p("M" + (x - 3) + " " + top + "L" + x + " " + (top - 22) + "L" + (x + 3) + " " + top + "Z");
/* a Mamluk minaret: shaft, balcony, pavilion and bulb */
const mamluk = (x, top, ground) => r(x - 4, top, 8, ground - top) + r(x - 7, top + 18, 14, 3) + r(x - 3, top - 12, 6, 12) + '<circle cx="' + x + '" cy="' + (top - 16) + '" r="4.5"/>' + p("M" + x + " " + (top - 20) + "V" + (top - 28));
const cross = (x, y) => p("M" + x + " " + y + "v-14M" + (x - 5) + " " + (y - 9) + "h10");

const CITY = [
  /* ground line of low houses */
  p("M0 206V196h40v-6h30v6h50v-8h36v8h44v-5h40v5h60v10z"), p("M880 206v-9h30v-6h40v6h60v-7h40v7h50v-5h40v5h60v9z"),
  /* far left: a small pyramid */
  p("M20 206L66 166L112 206Z"),
  /* Cairo Tower */
  p("M142 206L146 62H154L158 206Z"), p("M136 62L132 42H168L164 62Z"), p("M150 42V14"),
  /* Al-Azhar: building, dome and twin-headed minaret */
  r(196, 180, 104, 26), p("M244 180A16 16 0 0 1 276 180Z"), r(214, 118, 10, 62), r(210, 136, 18, 3), r(213, 104, 4, 14), r(221, 104, 4, 14), '<circle cx="215" cy="100" r="3.5"/>', '<circle cx="223" cy="100" r="3.5"/>',
  /* Giza: Khafre behind, Khufu in front */
  p("M430 206L466 160L502 206Z"), p("M338 206L405 122L472 206Z"),
  /* Muhammad Ali mosque */
  r(512, 172, 106, 34), p("M516 172A15 15 0 0 1 546 172Z"), p("M584 172A15 15 0 0 1 614 172Z"), r(541, 150, 48, 22), p("M540 150A25 25 0 0 1 590 150Z"), p("M565 125V112"),
  pencil(504, 80, 206, [106, 134]), pencil(626, 80, 206, [106, 134]),
  /* Bab Zuweila: two towers, the gate and two minarets */
  r(672, 156, 36, 50), r(642, 146, 30, 60), r(708, 146, 30, 60), mamluk(657, 104, 146), mamluk(723, 104, 146),
  /* the Hanging Church: twin bell towers, gable, crosses */
  r(772, 164, 66, 42), p("M772 164L805 146L838 164Z"), cross(805, 146),
  r(752, 132, 20, 74), p("M752 132A10 10 0 0 1 772 132Z"), cross(762, 122),
  r(838, 132, 20, 74), p("M838 132A10 10 0 0 1 858 132Z"), cross(848, 122),
  /* Sultan Hassan: big block, dome and tall minaret */
  r(946, 150, 96, 56), r(1004, 132, 36, 18), p("M1002 132A20 20 0 0 1 1042 132Z"), mamluk(960, 70, 150),
  /* a Mamluk dome and minaret */
  r(1088, 170, 38, 36), p("M1088 170Q1107 116 1126 170Z"), p("M1107 132V122"), mamluk(1156, 92, 206)
].join("");

/* lit windows; class tw twinkles */
const W = [
  [146, 48, 3, 6], [151, 48, 3, 6, 1], [156, 48, 3, 6], [148, 100, 4, 4, 1], [149, 150, 3, 3],
  [206, 188, 5, 8], [222, 188, 5, 8, 1], [282, 188, 5, 8], [258, 188, 5, 8],
  [524, 182, 5, 9], [538, 182, 5, 9, 1], [552, 182, 5, 9], [574, 182, 5, 9], [588, 182, 5, 9, 1], [602, 182, 5, 9], [552, 158, 4, 7], [563, 158, 4, 7, 1], [574, 158, 4, 7],
  [654, 160, 6, 9], [720, 160, 6, 9, 1], [655, 124, 4, 6], [721, 124, 4, 6],
  [759, 146, 6, 10], [845, 146, 6, 10, 1], [759, 172, 6, 10], [845, 172, 6, 10],
  [958, 166, 6, 10], [976, 166, 6, 10, 1], [994, 166, 6, 10], [1012, 166, 6, 10], [1030, 166, 6, 10, 1], [958, 186, 6, 10], [1030, 186, 6, 10], [1104, 184, 6, 10, 1], [1154, 130, 4, 6],
  [50, 199, 4, 4], [96, 199, 4, 4, 1], [330, 199, 4, 4], [900, 200, 4, 4, 1], [1180, 200, 4, 4]
];
const WINS = W.map(w => '<rect' + (w[4] ? ' class="tw"' : "") + ' x="' + w[0] + '" y="' + w[1] + '" width="' + w[2] + '" height="' + w[3] + '" rx="1"/>').join("")
  /* arched openings: Bab Zuweila gate, church door and rose window */
  + p("M680 206V184A10 10 0 0 1 700 184V206Z") + p("M798 206V192A7 7 0 0 1 812 192V206Z") + '<circle cx="805" cy="176" r="5"/>';
/* faint courses on the Great Pyramid */
const COURSES = '<path class="sk-course" d="M392 138H418M376 158H434M360 178H450M346 196H464"/>';

function lanterns() {
  const out = [], cols = ["#FFC24B", "#FF6FA3", "#5AA9FF", "#3BE8A8"];
  let i = 0;
  for (let x = 37.5; x < 1200; x += 75) {
    const t = (x % 300) / 300, y = 214 + 48 * t * (1 - t);
    out.push('<g class="sk-lan" style="animation-delay:-' + (i * 0.7 % 4).toFixed(1) + 's"><path class="sk-str" d="M' + x + ' ' + y.toFixed(1) + 'v8"/><use href="#lskFan" x="' + x + '" y="' + (y + 8).toFixed(1) + '" fill="' + cols[i % 4] + '"/></g>');
    i++;
  }
  return '<path class="sk-wire" d="M0 214Q150 238 300 214T600 214T900 214T1200 214"/>' + out.join("");
}

function skyline(variant) {
  const lan = variant === "lanterns";
  const defs = '<defs><filter id="lskGlow" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    + '<linearGradient id="lskSil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#11264a"/><stop offset="1" stop-color="#07111f"/></linearGradient>'
    + (lan
      ? '<g id="lskFan"><path d="M-3 0h6l4 5v14l-4 5h-6l-4-5V5z" opacity=".9"/><path d="M-3 24h6l-3 5z"/><path d="M-1 0v-3h2v3z"/><path d="M-4 9h8M-4 15h8" stroke="#0b1728" stroke-width="1" opacity=".5"/></g>'
      : '<linearGradient id="lskFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="lskMask"><rect x="0" y="206" width="1200" height="54" fill="url(#lskFade)"/></mask>'
        + '<linearGradient id="lskWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2140"/><stop offset="1" stop-color="#050c17"/></linearGradient>')
    + '</defs>';
  const city = '<g id="lskCity"><g class="sk-body" filter="url(#lskGlow)">' + CITY + '</g>' + COURSES + '<g class="sk-win" filter="url(#lskGlow)">' + WINS + '</g></g>';
  const under = lan
    ? '<rect x="0" y="206" width="1200" height="54" fill="#060f1c"/><path class="sk-shore" d="M0 206.5H1200"/><g class="sk-lans" filter="url(#lskGlow)">' + lanterns() + '</g>'
    : '<rect x="0" y="206" width="1200" height="54" fill="url(#lskWater)"/><use href="#lskCity" transform="matrix(1 0 0 -1 0 412)" mask="url(#lskMask)" opacity=".7"/><path class="sk-shore" d="M0 206.5H1200"/>'
      + '<g class="sk-ripple">' + [[380, 216, 60], [560, 222, 90], [700, 214, 50], [820, 230, 70], [180, 226, 80], [1000, 220, 90], [480, 240, 40], [640, 246, 60], [1120, 238, 50], [260, 244, 50]].map((q, k) => '<path class="rp' + (k % 3) + '" d="M' + q[0] + ' ' + q[1] + 'h' + q[2] + '"/>').join("") + '</g>';
  return '<svg class="lo-skyline' + (lan ? " lan" : " nile") + '" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + defs + city + under + '</svg>';
}

module.exports = { skyline };
