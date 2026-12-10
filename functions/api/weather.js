// GET /api/weather: Cairo weather now, for the clock card in the header (no key needed; cached 30 minutes)
import { cairoWeatherData } from "../_lib/live.js";
export async function onRequestGet() {
  const w = await cairoWeatherData();
  return new Response(JSON.stringify(w || {}), {
    status: w ? 200 : 503,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": w ? "public, max-age=900" : "no-store" }
  });
}
