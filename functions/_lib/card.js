// Booking card for the owner: a private Arabic page built from what Omar handed over on WhatsApp.
// The link holds a long random key; the page is never indexed or cached.
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ICONS = [
  [/خدمة|طلب/, "🚗"], [/تاريخ|يوم/, "📅"], [/ميعاد|ساعة|وقت/, "🕐"], [/استلام|من فين/, "📍"], [/توصيل|إلى|الى/, "🏁"],
  [/أفراد|افراد|عدد|شنط/, "👥"], [/سعر|حساب/, "💵"], [/رحلة|طيران|تذكرة/, "✈️"], [/عربية|سيارة/, "🚙"], [/ملاحظ|مستني/, "📝"]
];
const icon = label => (ICONS.find(([re]) => re.test(label)) || [0, "•"])[1];

// "label: value" lines become rows; anything else is kept as a note, so nothing Omar wrote is lost.
export function parseRequest(request) {
  const rows = [], notes = [];
  let confirmed = false;
  for (const raw of String(request || "").split(/\n|(?<=\S)\s*[؛;]\s*/)) {
    const line = raw.trim().replace(/^[-•*]\s*/, "");
    if (!line) continue;
    if (/^حجز مؤكد/.test(line)) { confirmed = true; const rest = line.replace(/^حجز مؤكد\s*(100\s*%|١٠٠\s*٪)?\s*[:،,.\-]*\s*/, ""); if (rest) notes.push(rest); continue; }
    if (/^طلب حجز لسه ما اتأكدش/.test(line)) { const rest = line.replace(/^طلب حجز لسه ما اتأكدش\s*[:،,.\-]*\s*/, ""); if (rest) notes.push(rest); continue; }
    const m = line.match(/^([^:：]{2,28})[:：]\s*(.+)$/);
    if (m && !/^https?$/i.test(m[1])) rows.push({ label: m[1].trim(), value: m[2].trim() });
    else notes.push(line);
  }
  return { confirmed, rows, notes };
}

// Text for the driver: the booking details without the guest's number (owner's rule).
export function driverText(card) {
  const p = parseRequest(card.request);
  const out = ["شغل جديد 🚗", "الضيف: " + (card.name || "-")];
  for (const r of p.rows) if (!/رقم الزبون|واتس|تليفون|موبايل/.test(r.label)) out.push(r.label + ": " + r.value);
  for (const n of p.notes) out.push(n);
  return out.join("\n").replace(/\+?\d[\d\s-]{9,}\d/g, "").trim();   // drop anything that looks like a phone number
}

export function cardPage(card) {
  const p = parseRequest(card.request);
  const when = new Date(card.ts || Date.now()).toLocaleString("ar-EG", { timeZone: "Africa/Cairo", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const hidden = /^[A-Z]{2}\./.test(String(card.from || ""));   // a username guest: no phone number came
  const num = hidden ? "" : String(card.from || "").replace(/\D/g, "");
  const rows = p.rows.map(r => `<div class="row"><span class="ic">${icon(r.label)}</span><div><small>${esc(r.label)}</small><b dir="auto">${esc(r.value)}</b></div></div>`).join("");
  const notes = p.notes.length ? `<div class="notes"><small>ملاحظات</small>${p.notes.map(n => `<p dir="auto">${esc(n)}</p>`).join("")}</div>` : "";
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>كارت حجز · ${esc(card.name || "ضيف")}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#F7F5EF;color:#24343A;font-family:-apple-system,"Segoe UI","IBM Plex Sans Arabic",Tahoma,sans-serif;line-height:1.6}
.card{max-width:520px;margin:0 auto;min-height:100vh;background:#fff;border-inline:1px solid #DCCBB2}
header{background:#103F49;color:#F7F5EF;padding:20px 18px 18px}
header .brand{font-size:13px;color:#DCCBB2;letter-spacing:.3px}
header h1{margin:6px 0 2px;font-size:24px;line-height:1.3}
header .num{font-size:16px;direction:ltr;text-align:right;color:#F7F5EF}
.pill{display:inline-block;margin-top:10px;padding:5px 14px;border-radius:999px;font-weight:700;font-size:15px}
.ok{background:#15803D;color:#fff}.wait{background:#9A4C26;color:#fff}
main{padding:8px 18px 18px}
.row{display:flex;gap:12px;align-items:flex-start;padding:13px 0;border-bottom:1px solid #EFE7DA}
.ic{font-size:22px;width:30px;text-align:center;flex:none}
small{display:block;color:#42766F;font-size:13px;font-weight:600}
b{font-size:18px;font-weight:700;word-break:break-word}
.notes{margin-top:14px;background:#F7F5EF;border:1px solid #DCCBB2;border-radius:12px;padding:10px 14px}
.notes p{margin:4px 0;font-size:16px}
.btns{display:grid;gap:10px;margin-top:18px}
a.btn,button.btn{display:block;width:100%;text-align:center;padding:14px;border-radius:12px;border:0;font:inherit;font-size:17px;font-weight:700;text-decoration:none;cursor:pointer}
.wa{background:#15803D;color:#fff}.copy{background:#103F49;color:#F7F5EF}.copy2{background:#fff;color:#103F49;border:2px solid #103F49!important}
footer{padding:14px 18px 26px;color:#5b6b70;font-size:13px;text-align:center}
</style></head><body><div class="card">
<header><div class="brand">Go2Cairo · Cairo Voyage · كارت حجز من عمر</div>
<h1 dir="auto">${esc(card.name || "ضيف")}</h1><div class="num">${hidden ? "الرقم مش ظاهر (اسم مستخدم)" : "+" + esc(num)}</div>
<span class="pill ${p.confirmed ? "ok" : "wait"}">${p.confirmed ? "✅ حجز مؤكد" : "⏳ طلب مستني ردك"}</span></header>
<main>${rows || ""}${notes}
<div class="btns">
<a class="btn wa" href="https://wa.me/${esc(num)}"${hidden ? " hidden" : ""}>افتح شات الزبون على الواتساب</a>
<button class="btn copy" id="cd" type="button">نسخ للسواق (من غير رقم الزبون)</button>
<button class="btn copy2" id="cn" type="button">نسخ رقم الزبون</button>
</div></main>
<footer>وصل ${esc(when)} · الكارت ده ليك إنت بس، ماتبعتش اللينك لحد.</footer></div>
<script>
var D=${JSON.stringify(driverText(card)).replace(/</g, "\\u003c")},N=${JSON.stringify("+" + num)};
function cp(b,t){var d=function(){var o=b.textContent;b.textContent="تم النسخ ✓";setTimeout(function(){b.textContent=o},1600)};
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(d,function(){fb(t);d()})}else{fb(t);d()}}
function fb(t){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy")}catch(e){}a.remove()}
document.getElementById("cd").addEventListener("click",function(){cp(this,D)});
document.getElementById("cn").addEventListener("click",function(){cp(this,N)});
</script></body></html>`;
}

// One page with every booking Omar confirmed (and, below, the requests still waiting): name, number,
// what the guest asked for, and a WhatsApp button each. Same privacy as a single card.
export function listPage(leads) {
  const seen = new Set(), ok = [], wait = [];
  for (const l of leads.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0))) {   // newest first; one entry per guest and state
    const p = parseRequest(l.request), key = (p.confirmed ? "ok:" : "w:") + l.from;
    if (seen.has(key)) continue;
    seen.add(key);
    (p.confirmed ? ok : wait).push({ l, p });
  }
  const okGuests = new Set(ok.map(x => x.l.from));
  const waiting = wait.filter(x => !okGuests.has(x.l.from));   // a request that was confirmed later is not "waiting" any more
  const one = ({ l, p }) => {
    const hidden = /^[A-Z]{2}\./.test(String(l.from || "")), num = hidden ? "" : String(l.from || "").replace(/\D/g, "");
    const when = new Date(l.ts || Date.now()).toLocaleString("ar-EG", { timeZone: "Africa/Cairo", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
    return `<section class="b"><h2 dir="auto">${esc(l.name || "ضيف")}</h2>
<div class="num">${hidden ? "الرقم مش ظاهر (اسم مستخدم)" : "+" + esc(num)}</div>
${p.rows.map(r => `<div class="row"><span class="ic">${icon(r.label)}</span><div><small>${esc(r.label)}</small><b dir="auto">${esc(r.value)}</b></div></div>`).join("")}
${p.notes.map(n => `<p class="n" dir="auto">${esc(n)}</p>`).join("")}
<div class="btns">${hidden ? "" : `<a class="btn wa" href="https://wa.me/${esc(num)}">افتح شات الزبون</a><button class="btn copy2" type="button" data-n="+${esc(num)}">نسخ الرقم</button>`}${l.card ? `<a class="btn copy" href="/api/card?k=${esc(l.card)}">الكارت الكامل</a>` : ""}</div>
<div class="t">وصل ${esc(when)}</div></section>`;
  };
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>الحجوزات المؤكدة</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#F7F5EF;color:#24343A;font-family:-apple-system,"Segoe UI","IBM Plex Sans Arabic",Tahoma,sans-serif;line-height:1.6}
.wrap{max-width:520px;margin:0 auto;padding-bottom:30px}
header{background:#103F49;color:#F7F5EF;padding:20px 18px 18px}
header .brand{font-size:13px;color:#DCCBB2}header h1{margin:6px 0 2px;font-size:24px}
h3{margin:20px 18px 4px;font-size:18px}h3.ok{color:#15803D}h3.wt{color:#9A4C26}
.b{background:#fff;border:1px solid #DCCBB2;border-radius:14px;margin:10px 12px;padding:14px 16px}
.b h2{margin:0;font-size:21px;line-height:1.3}.num{direction:ltr;text-align:right;font-size:17px;font-weight:700;color:#103F49;margin-bottom:6px}
.row{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid #EFE7DA}
.ic{font-size:19px;width:26px;text-align:center;flex:none}
small{display:block;color:#42766F;font-size:12.5px;font-weight:600}b{font-size:16.5px;font-weight:700;word-break:break-word}
.n{margin:8px 0 0;font-size:16px}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.btn{flex:1 1 130px;text-align:center;padding:11px 8px;border-radius:10px;border:0;font:inherit;font-size:15.5px;font-weight:700;text-decoration:none;cursor:pointer}
.wa{background:#15803D;color:#fff}.copy{background:#103F49;color:#F7F5EF}.copy2{background:#fff;color:#103F49;border:2px solid #103F49}
.t{margin-top:8px;color:#5b6b70;font-size:12.5px}.empty{margin:10px 18px;color:#5b6b70}
footer{padding:16px 18px;color:#5b6b70;font-size:13px;text-align:center}
</style></head><body><div class="wrap">
<header><div class="brand">Go2Cairo · Cairo Voyage · من عمر</div><h1>الحجوزات المؤكدة</h1><div>آخر شهرين · ${ok.length} حجز مؤكد</div></header>
<h3 class="ok">✅ مؤكدين (${ok.length})</h3>
${ok.map(one).join("") || '<p class="empty">مفيش حجز مؤكد من عمر لسه.</p>'}
${waiting.length ? `<h3 class="wt">⏳ طلبات لسه مستنية ردك (${waiting.length})</h3>` + waiting.map(one).join("") : ""}
<footer>هنا الحجوزات اللي عمر أكدها بنفسه (الزبون بعت رقم الرحلة أو التذكرة). اللي أكدته إنت بإيدك من الموبايل مش بيظهر هنا.<br>الصفحة دي ليك إنت بس، ماتبعتش اللينك لحد. اللينك بيقفل بعد أسبوع.</footer></div>
<script>
function fb(t){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy")}catch(e){}a.remove()}
document.addEventListener("click",function(e){var b=e.target.closest("[data-n]");if(!b)return;var t=b.getAttribute("data-n"),o=b.textContent,d=function(){b.textContent="تم النسخ ✓";setTimeout(function(){b.textContent=o},1600)};
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(d,function(){fb(t);d()})}else{fb(t);d()}});
</script></body></html>`;
}

export const newCardKey = () => (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, "").slice(0, 40);
