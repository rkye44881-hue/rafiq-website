/* Fayoum day map: a 3D-style picture with the route (SVG) and the place names (HTML) on top, so one picture serves all 5 languages.
   n = [Cairo, Tunis village, Wadi Al-Hitan, waterfalls, Al-Mudawara, Magic Lake, Lake Qarun, our car, local 4x4, caption]
   Two pictures: a wide one (1500 x 996 grid) and a tall one for phones (1000 x 1506 grid). */
const esc = s => String(s).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
const MAPS = {
  wide: { w: 1500, h: 996, r: 17,
    /* pins: x, y of the dot on the ground; the label stands above it (below it when there is a 3rd value; 2 = below and to the left) */
    pins: [[1128, 178], [640, 452], [352, 648, 1], [1105, 662], [800, 742, 1], [505, 838, 1]], lake: [420, 150],
    car: "M1128 178C1090 262 1010 250 930 318S770 440 640 452",
    jeep: ["M640 452C610 540 500 640 352 648", "M352 648C480 700 560 560 720 552S960 600 1105 662", "M1105 662C1050 740 1010 760 950 762S850 775 800 742", "M800 742C720 800 620 850 505 838"],
    back: "M505 838C600 780 560 700 590 640S660 520 640 452", icons: [[985, 268], [545, 560]] },
  tall: { w: 1000, h: 1506, r: 21,
    pins: [[590, 172], [420, 632], [440, 930, 2], [740, 962], [740, 1240, 1], [425, 1290, 2]], lake: [330, 300],
    car: "M590 172C520 235 640 290 720 370S700 500 600 540S500 620 420 632",
    jeep: ["M420 632C480 700 560 850 440 930", "M440 930C520 1010 640 995 740 962", "M740 962C880 960 985 1040 965 1140S860 1275 740 1240", "M740 1240C660 1330 540 1340 425 1290"],
    back: "M425 1290C570 1200 650 1080 620 940S540 700 420 632", icons: [[708, 440], [498, 740]] }
};
const CAR = '<path d="M-27 6V-3Q-27-6-23-7L-15-8L-8-17Q-6-19-2-19H17Q21-19 22-15L25-6Q27-5 27-2V6Z"/><path class="g" d="M-11-8L-5-15H2V-8ZM5-8V-15H16L19-8Z"/><circle class="w" cx="-15" cy="7" r="6"/><circle class="w" cx="15" cy="7" r="6"/>';
const JEEP = '<path d="M-26 6V-7H-13V-19H25V6Z"/><path d="M-10-23H22" stroke-width="3"/><path class="g" d="M-9-8V-15H3V-8ZM7-8V-15H20V-8Z"/><circle class="w" cx="-14" cy="7" r="7"/><circle class="w" cx="14" cy="7" r="7"/>';
function layer(kind, n) {
  const m = MAPS[kind], line = (d, c) => '<path class="fm-e" d="' + d + '"/><path class="' + c + '" d="' + d + '"/>';
  const icon = (p, c, g) => '<g class="' + c + '" transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + (kind === "tall" ? 1.35 : 1.1) + ')">' + g + '</g>';
  const svg = '<svg viewBox="0 0 ' + m.w + ' ' + m.h + '" aria-hidden="true">' + line(m.back, "fm-b") + m.jeep.map(d => line(d, "fm-j")).join("") + line(m.car, "fm-c")
    + icon(m.icons[0], "fm-car", CAR) + icon(m.icons[1], "fm-4x4", JEEP)
    + m.pins.map(p => '<circle class="fm-d" cx="' + p[0] + '" cy="' + p[1] + '" r="' + m.r * .62 + '"/>').join("") + '</svg>';
  const at = p => 'left:' + (p[0] / m.w * 100).toFixed(2) + '%;top:' + (p[1] / m.h * 100).toFixed(2) + '%';
  return '<div class="fm-l fm-' + kind + '">' + svg + '<span class="fm-q" style="' + at(m.lake) + '">' + esc(n[6]) + '</span>'
    + m.pins.map((p, i) => '<span class="fm-n' + (p[2] ? ' dn' : '') + (p[2] === 2 ? ' lf' : '') + '" style="' + at(p) + '"><i>' + (i + 1) + '</i><b>' + esc(n[i]) + '</b></span>').join("") + '</div>';
}
function fayoumMap(n) {
  const alt = n[9] + " " + n.slice(0, 6).map((x, i) => (i + 1) + ". " + x).join(", ");
  return '<figure class="fm"><div class="fm-v"><picture><source media="(max-width:640px)" srcset="/media/fayoum/map-tall-720.webp 720w, /media/fayoum/map-tall-1080.webp 1080w" sizes="100vw" width="1080" height="1626">'
    + '<img src="/media/fayoum/map-wide-1000.webp" srcset="/media/fayoum/map-wide-1000.webp 1000w, /media/fayoum/map-wide-1600.webp 1600w" sizes="(max-width:1160px) 94vw, 1080px" width="1600" height="1062" alt="' + esc(alt) + '" loading="lazy" decoding="async"></picture>'
    + '<div aria-hidden="true">' + layer("wide", n) + layer("tall", n) + '</div></div>'
    + '<figcaption><span class="fm-k"><i class="c"></i>' + esc(n[7]) + '</span><span class="fm-k"><i class="j"></i>' + esc(n[8]) + '</span><small>' + esc(n[9]) + '</small></figcaption></figure>';
}
module.exports = { fayoumMap };
