// Small live facts the assistant may need: Cairo date/time, and the current Cairo weather
// (from MET Norway's free public forecast API, only when the guest asks about weather, cached 30 minutes).
const WEATHER_WORDS = /(طقس|الجو|جو |حرار|مطر|امطار|أمطار|برد|برودة|حر |حراره|شتا|شتاء|صيف|weather|temperat|rain|cold|hot|warm|forecast|météo|meteo|pluie|chaud|froid|wetter|regen|kalt|warm|pioggia|caldo|freddo|tempo)/i;

export function cairoNow() {
  const d = new Date();
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  return f.format(d);
}

export const asksWeather = text => WEATHER_WORDS.test(text);

export async function cairoWeatherData() {
  try {
    const r = await fetch("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=30.04&lon=31.24", {
      headers: { "user-agent": "CairoVoyageAssistant/1.0 https://cairovoyage.com", accept: "application/json" },
      cf: { cacheTtl: 1800, cacheEverything: true }
    });
    if (!r.ok) return null;
    const j = await r.json();
    const ts = (j.properties && j.properties.timeseries) || [];
    if (!ts.length) return null;
    const now = ts[0].data;
    const temp = now.instant.details.air_temperature;
    const sky = (now.next_1_hours && now.next_1_hours.summary.symbol_code) || (now.next_6_hours && now.next_6_hours.summary.symbol_code) || "";
    const next24 = ts.slice(0, 24).map(t => t.data.instant.details.air_temperature);
    let rain = 0;
    ts.slice(0, 24).forEach(t => { const n = t.data.next_1_hours; if (n && n.details) rain += n.details.precipitation_amount || 0; });
    return { temp: Math.round(temp), sky, low: Math.round(Math.min(...next24)), high: Math.round(Math.max(...next24)), rain: Math.round(rain * 10) / 10 };
  } catch (e) { return null; }
}

export async function cairoWeather() {
  const w = await cairoWeatherData();
  if (!w) return "";
  return `Cairo weather now (live forecast, MET Norway): ${w.temp}°C, sky: ${w.sky.replace(/_/g, " ")}. Next 24 hours: low ${w.low}°C, high ${w.high}°C, expected rain ${w.rain} mm.`;
}

// Today's US dollar rate in Egyptian pounds (open.er-api.com, free, updated daily, cached 1 hour).
// Used only when a guest asks about paying in pounds. Returns a number or 0.
export const asksPounds = text => /(egp|e\.g\.p|pound|livre|pfund|sterlin|lire egiz|جنيه|جنية|بالمصري|مصرى|مصري|exchange rate|سعر الصرف|local currency|monnaie locale)/i.test(text);

export async function usdToEgp() {
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/USD", { headers: { accept: "application/json" }, cf: { cacheTtl: 3600, cacheEverything: true } });
    if (!r.ok) return 0;
    const j = await r.json();
    const v = Number(j && j.rates && j.rates.EGP);
    return v > 10 && v < 500 ? Math.round(v * 100) / 100 : 0;
  } catch (e) { return 0; }
}
