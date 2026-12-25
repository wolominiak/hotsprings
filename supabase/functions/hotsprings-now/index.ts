// Iceland Hot Springs: pogoda (MET Norway), drogi (Vegagerdin) i Kp (NOAA) dla jednego miejsca, z pamiecia podreczna.
// Klucz publiczny z aplikacji; funkcja oddaje tylko publiczne dane i niczego nie zapisuje o uzytkowniku.
const KEY = "sb_publishable_HQJHJ_70ZzsMJWwq5Efe1w_ii5-E54a";
const DB = Deno.env.get("SUPABASE_URL") + "/rest/v1/hotsprings_cache", SK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const UA = "IcelandHotSprings/1.0 https://github.com/wolominiak/hotsprings";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "apikey, content-type", "access-control-allow-methods": "GET, OPTIONS" };
const dbh = { apikey: SK, authorization: "Bearer " + SK, "content-type": "application/json" };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json", "cache-control": "no-store" } });
type Row = { data: any; modified: string | null; expires: string; updated_at: string };

async function get(url: string, extra: Record<string, string> = {}) {
  return await fetch(url, { headers: { "user-agent": UA, ...extra }, signal: AbortSignal.timeout(12000) });
}
/** Zwraca dane z pamieci, a po terminie odswieza je; gdy zrodlo nie odpowiada, oddaje stare, nie starsze niz stale min. */
async function cached(key: string, stale: number, load: (mod: string | null) => Promise<{ data?: any; modified?: string | null; expires: Date }>) {
  const q = await fetch(DB + "?key=eq." + encodeURIComponent(key), { headers: dbh });
  const row: Row | undefined = q.ok ? (await q.json())[0] : undefined;
  if (row && new Date(row.expires) > new Date()) return { data: row.data, at: row.updated_at };
  try {
    const c = await fetch(DB + "?select=key&limit=1&updated_at=gte." + new Date(Date.now() - 36e5).toISOString(), { headers: { ...dbh, prefer: "count=exact" } });
    await c.body?.cancel();
    if (+(c.headers.get("content-range")?.split("/")[1] ?? 0) > 1200) throw new Error("limit");
    const n = await load(row?.modified ?? null), at = new Date().toISOString(), data = n.data ?? row!.data;
    const w = await fetch(DB, { method: "POST", headers: { ...dbh, prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ key, data, modified: n.modified ?? row?.modified ?? null, expires: n.expires.toISOString(), updated_at: at }) });
    if (!w.ok) console.error("zapis", key, w.status, await w.text());
    return { data, at };
  } catch (e) {
    console.error(key, String(e));
    return row && Date.now() - +new Date(row.updated_at) < stale * 6e4 ? { data: row.data, at: row.updated_at } : null;
  }
}
const inMin = (m: number) => new Date(Date.now() + m * 6e4);

const weather = (la: string, lo: string) => cached(`w:${la},${lo}`, 360, async (mod) => {
  const r = await get(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${la}&lon=${lo}`, mod ? { "if-modified-since": mod } : {});
  const exp = new Date(r.headers.get("expires") ?? 0), expires = exp > inMin(10) ? exp : inMin(10);
  if (r.status === 304) return { expires };
  if (!r.ok) throw new Error("met " + r.status);
  const s = (await r.json()).properties.timeseries.slice(0, 36);
  return { expires, modified: r.headers.get("last-modified"), data: s.filter((x: any) => x.data.next_1_hours).map((x: any) => {
    const d = x.data.instant.details, n = x.data.next_1_hours;
    return [x.time, d.air_temperature, d.wind_speed, Math.round(d.wind_from_direction), n.summary.symbol_code, n.details.precipitation_amount, Math.round(d.cloud_area_fraction)];
  }) };
});
const kp = () => cached("kp", 720, async () => {
  const r = await get("https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json");
  if (!r.ok) throw new Error("kp " + r.status);
  return { expires: inMin(60), data: (await r.json()).filter((x: any) => x.observed !== "observed").map((x: any) => [x.time_tag + "Z", +x.kp]) };
});
/** Najblizsze odcinki: [id, opis, numer drogi, km] */
const near = (la: string, lo: string) => cached(`g:${la},${lo}`, 1e6, async () => {
  const y = +la, x = +lo, b = [x - 0.25, y - 0.1, x + 0.25, y + 0.1].map((n) => n.toFixed(3)).join(",");
  const r = await get(`https://gagnaveita.vegagerdin.is/geoserver/gis/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=gis:faerdferlar2017_1&srsName=EPSG:4326&outputFormat=application/json&bbox=${b},EPSG:4326`);
  if (!r.ok) throw new Error("wfs " + r.status);
  const c = 111.3 * Math.cos(y * Math.PI / 180), best = new Map<number, any[]>();
  for (const f of (await r.json()).features) {
    const g = f.geometry, L = g.type === "LineString" ? [g.coordinates] : g.coordinates;
    let m = 1e9;
    for (const l of L) for (let i = 1; i < l.length; i++) {
      const ax = (l[i - 1][0] - x) * c, ay = (l[i - 1][1] - y) * 111.3, dx = (l[i][0] - x) * c - ax, dy = (l[i][1] - y) * 111.3 - ay;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      m = Math.min(m, Math.hypot(ax + t * dx, ay + t * dy));
    }
    const p = f.properties, o = best.get(p.IDBUTUR);
    if (!o || m < o[3]) best.set(p.IDBUTUR, [p.IDBUTUR, p.STADARLYSING, p.VEGNR, Math.round(m * 10) / 10]);
  }
  return { expires: inMin(60 * 24 * 14), data: [...best.values()].sort((a, b) => a[3] - b[3]).filter((s) => s[3] <= 10).slice(0, 12) };
});
/** Stan wszystkich odcinkow: id -> [nawierzchnia, dodatkowo, dostepnosc] */
const state = () => cached("faerd", 180, async () => {
  const r = await get("https://gagnaveita.vegagerdin.is/api/faerd2017_1");
  if (!r.ok) throw new Error("faerd " + r.status);
  const j = await r.json(), o: Record<string, any[]> = {};
  for (const s of Array.isArray(j) ? j : Object.values(j)[0] as any[]) o[s.IdButur] = [s.AstandYfirbord ?? null, s.AstandVidbotaruppl ?? null, s.FrkvAudkenni ?? null];
  if (Object.keys(o).length < 50) throw new Error("faerd puste");
  return { expires: inMin(15), data: o };
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const u = new URL(req.url).searchParams;
  if ((req.headers.get("apikey") ?? u.get("apikey")) !== KEY) return out({ error: "key" }, 401);
  const y = +(u.get("lat") ?? NaN), x = +(u.get("lon") ?? NaN);
  if (!(y >= 63 && y <= 67 && x >= -25 && x <= -13)) return out({ error: "place" }, 400);
  const la = y.toFixed(2), lo = x.toFixed(2);
  const [w, k, g, s] = await Promise.all([weather(la, lo), kp(), near(la, lo), state()]);
  let r: any[] = [];
  if (g && s) {
    const all = g.data.map((n: any[]) => ({ name: n[1], nr: n[2], km: n[3], s: s.data[n[0]]?.[0] ?? null, x: s.data[n[0]]?.[1] ?? null, f: s.data[n[0]]?.[2] ?? null }));
    const real = all.find((a: any) => a.s && !["EKKI_I_THJONUSTU", "OTHEKKT"].includes(a.s));
    r = [...new Set([all.find((a: any) => a.s), real])].filter(Boolean);
  }
  const from = Date.now() - 36e5;
  return out({ w: w && { at: w.at, h: w.data.filter((h: any[]) => +new Date(h[0]) > from).slice(0, 27) }, kp: k && k.data.filter((h: any[]) => +new Date(h[0]) > from - 72e5).slice(0, 11), r: g && s ? { at: s.at, l: r } : null });
});
