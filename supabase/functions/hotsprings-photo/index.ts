// Iceland Hot Springs: zdjecia od uzytkownikow. Opis tabel i koszykow: db/hotsprings_photos.sql
// Kazde zdjecie czeka na decyzje telefonu z hotsprings_trusted; zdjecia z tego telefonu sa przyjete od razu.
const KEY = "sb_publishable_HQJHJ_70ZzsMJWwq5Efe1w_ii5-E54a";
const URL0 = Deno.env.get("SUPABASE_URL")!, SK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "apikey, content-type, x-meta", "access-control-allow-methods": "POST, OPTIONS", "access-control-max-age": "86400" };
const H = { apikey: SK, authorization: "Bearer " + SK };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "content-type": "application/json", "cache-control": "no-store" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
class Bad extends Error { constructor(m: string, public code = 400) { super(m); } }

async function db(path: string, method = "GET", body?: unknown, prefer = "return=representation") {
  const r = await fetch(URL0 + "/rest/v1/" + path, { method, headers: { ...H, "content-type": "application/json", prefer }, body: body === undefined ? undefined : JSON.stringify(body) });
  const x = await r.text();
  if (!r.ok) throw new Error(`db ${path.split("?")[0]} ${r.status} ${x}`);
  return x ? JSON.parse(x) : [];
}
async function count(path: string) {
  const r = await fetch(URL0 + "/rest/v1/" + path + "&limit=1", { headers: { ...H, prefer: "count=exact" } });
  await r.body?.cancel();
  if (!r.ok) throw new Error("count " + r.status);
  return +(r.headers.get("content-range")?.split("/")[1] ?? 0);
}
const ago = (h: number) => encodeURIComponent(new Date(Date.now() - h * 36e5).toISOString());
const bucket = (ok: boolean) => ok ? "hotsprings-photos" : "hotsprings-wait";
async function put(ok: boolean, id: string, b: Uint8Array) {
  const r = await fetch(`${URL0}/storage/v1/object/${bucket(ok)}/${id}.jpg`, { method: "POST", headers: { ...H, "content-type": "image/jpeg", "cache-control": "max-age=31536000", "x-upsert": "true" }, body: b });
  if (!r.ok) throw new Error("plik " + r.status + " " + await r.text());
  await r.body?.cancel();
}
async function drop(ok: boolean, id: string) {
  const r = await fetch(`${URL0}/storage/v1/object/${bucket(ok)}`, { method: "DELETE", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ prefixes: [id + ".jpg"] }) });
  if (!r.ok) throw new Error("usuwanie " + r.status + " " + await r.text());
  await r.body?.cancel();
}
const trusted = async (d: string) => (await db(`hotsprings_trusted?device=eq.${d}&select=device`)).length > 0;

/** Sprawdza, ze to JPEG, i wyrzuca bloki z ukrytymi danymi (EXIF, XMP, IPTC, komentarze oraz dane za koncem obrazu). */
function clean(b: Uint8Array) {
  if (b.length < 1000 || b[0] !== 0xff || b[1] !== 0xd8) throw new Bad("jpeg");
  const parts = [b.subarray(0, 2)];
  let i = 2, w = 0, h = 0;
  for (;;) {
    if (i + 4 > b.length || b[i] !== 0xff) throw new Bad("jpeg");
    const m = b[i + 1], n = (b[i + 2] << 8) + b[i + 3];
    if (m === 0xff) { i++; continue; }
    if (n < 2 || i + 2 + n > b.length) throw new Bad("jpeg");
    if (m === 0xda) break;
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { h = (b[i + 5] << 8) + b[i + 6]; w = (b[i + 7] << 8) + b[i + 8]; }
    if (!((m >= 0xe1 && m <= 0xed) || m === 0xef || m === 0xfe)) parts.push(b.subarray(i, i + 2 + n));
    i += 2 + n;
  }
  if (w < 200 || h < 200 || w > 2400 || h > 2400) throw new Bad("size");
  let e = b.length - 2;
  while (e > i && !(b[e] === 0xff && b[e + 1] === 0xd9)) e--;
  if (e <= i) throw new Bad("jpeg");
  parts.push(b.subarray(i, e + 2));
  const o = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let k = 0;
  for (const p of parts) { o.set(p, k); k += p.length; }
  return o;
}

/** Podpis: jedna krotka linia, bez znakow sterujacych i zmieniajacych kierunek pisma. */
function name(x: unknown) {
  if (typeof x !== "string") return null;
  const s = [...x.replace(/[\p{Cc}\p{Cf}\p{Co}\p{Zl}\p{Zp}]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, 40).join("").trim();
  return s && s.length <= 40 ? s : null;
}
function site(x: unknown) {
  try {
    const u = new URL(String(x ?? ""));
    if (u.protocol !== "https:" || u.username || u.password || u.port || !/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(u.hostname)) return null;
    u.hash = "";
    return u.href.length <= 150 ? u.href : null;
  } catch { return null; }
}

async function add(req: Request) {
  const m = JSON.parse(req.headers.get("x-meta") ?? "{}");
  if (!UUID.test(m.id) || !UUID.test(m.device) || !/^[a-z0-9-]{1,60}$/.test(m.place)) throw new Bad("meta");
  if (+(req.headers.get("content-length") ?? 0) > 1e6) throw new Bad("size", 413);
  const had = (await db(`hotsprings_photos?id=eq.${m.id}&select=device,status`))[0];
  if (had) { if (had.device !== m.device) throw new Bad("id", 409); return { status: had.status }; }
  const own = await trusted(m.device);
  if (!own && (await count(`hotsprings_photos?device=eq.${m.device}&created_at=gte.${ago(24)}&select=id`) >= 12
    || await count(`hotsprings_photos?created_at=gte.${ago(1)}&select=id`) >= 100 || await count("hotsprings_photos?status=eq.wait&select=id") >= 300)) throw new Bad("limit", 429);
  const raw = new Uint8Array(await req.arrayBuffer());
  if (raw.length > 1e6) throw new Bad("size", 413);
  const b = clean(raw), num = (x: unknown) => typeof x === "number" && isFinite(x) ? x : null;
  const km = num(m.km), la = num(m.lat), lo = num(m.lon), near = km !== null && km >= 0 && km <= 2 && la !== null && lo !== null && la >= 63 && la <= 67 && lo >= -25 && lo <= -13;
  const credit = name(m.credit), link = credit ? site(m.link) : null;
  const day = /^20\d\d-[01]\d-[0-3]\d$/.test(m.taken ?? "") && !isNaN(+new Date(m.taken)) ? m.taken : null;
  await put(own, m.id, b);
  try {
    await db("hotsprings_photos", "POST", { id: m.id, place: m.place, device: m.device, status: own ? "ok" : "wait", own, cam: m.cam === true, taken: day, credit, link, km: km !== null && km >= 0 ? km : null, lat: near ? la : null, lon: near ? lo : null, decided_at: own ? new Date().toISOString() : null });
  } catch (e) { await drop(own, m.id).catch(() => {}); throw e; }
  return { status: own ? "ok" : "wait" };
}

const flagged = async () => (await db("hotsprings_photo_flags?select=photo,hotsprings_photos!inner(id,place,cam,taken,km,lat,lon,credit,link,created_at,status)&hotsprings_photos.status=eq.ok&limit=500")) as any[];
async function list() {
  const w = await db("hotsprings_photos?status=eq.wait&select=id,place,cam,taken,km,lat,lon,credit,link,created_at&order=created_at.asc&limit=40") as any[];
  let sig: any[] = [];
  if (w.length) {
    const r = await fetch(`${URL0}/storage/v1/object/sign/hotsprings-wait`, { method: "POST", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ expiresIn: 3600, paths: w.map((x) => x.id + ".jpg") }) });
    if (!r.ok) throw new Error("podpis " + r.status);
    sig = await r.json();
  }
  const f = new Map<string, any>();
  for (const x of await flagged()) { const p = x.hotsprings_photos; f.set(p.id, { ...p, flags: (f.get(p.id)?.flags ?? 0) + 1 }); }
  return { admin: true, l: [...[...f.values()].map((x) => ({ ...x, url: `${URL0}/storage/v1/object/public/hotsprings-photos/${x.id}.jpg` })), ...w.map((x) => ({ ...x, url: URL0 + "/storage/v1" + sig.find((s) => s.path === x.id + ".jpg")?.signedURL }))] };
}
async function decide(id: string, ok: boolean, bare: boolean) {
  const p = (await db(`hotsprings_photos?id=eq.${id}&select=status`))[0];
  if (!p || p.status === "no") return;
  if (!ok) {
    await drop(p.status === "ok", id);
    await db(`hotsprings_photos?id=eq.${id}`, "PATCH", { status: "no", km: null, lat: null, lon: null, credit: null, link: null, decided_at: new Date().toISOString() });
    return;
  }
  if (bare) await db(`hotsprings_photos?id=eq.${id}`, "PATCH", { credit: null, link: null });
  if (p.status === "wait") {
    const r = await fetch(`${URL0}/storage/v1/object/authenticated/hotsprings-wait/${id}.jpg`, { headers: H });
    if (!r.ok) throw new Error("odczyt " + r.status);
    await put(true, id, new Uint8Array(await r.arrayBuffer()));
    await db(`hotsprings_photos?id=eq.${id}`, "PATCH", { status: "ok", decided_at: new Date().toISOString() });
    await drop(false, id);
  } else await db(`hotsprings_photo_flags?photo=eq.${id}`, "DELETE");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (req.method !== "POST") throw new Bad("method", 405);
    if (req.headers.get("apikey") !== KEY) throw new Bad("key", 401);
    if (req.headers.get("x-meta")) return out(await add(req));
    const x = JSON.parse((await req.text()).slice(0, 4000));
    if (!UUID.test(x.device)) throw new Bad("device");
    if (x.a === "mine") return out(await db(`hotsprings_photos?device=eq.${x.device}&select=id,place,status&order=created_at.desc&limit=100`));
    if (x.a === "n" || x.a === "list") {
      if (!await trusted(x.device)) return out({ admin: false });
      if (x.a === "list") return out(await list());
      const w = await db("hotsprings_photos?status=eq.wait&select=created_at&order=created_at.desc&limit=300") as any[], f = await flagged();
      return out({ admin: true, n: w.length + new Set(f.map((y) => y.photo)).size, last: [w[0]?.created_at, ...(f.length ? (await db("hotsprings_photo_flags?select=created_at&order=created_at.desc&limit=1")).map((y: any) => y.created_at) : [])].filter(Boolean).sort().pop() ?? "" });
    }
    if (!UUID.test(x.id)) throw new Bad("id");
    if (x.a === "flag") {
      if (await count(`hotsprings_photo_flags?device=eq.${x.device}&created_at=gte.${ago(24)}&select=photo`) >= 20) throw new Bad("limit", 429);
      if (!(await db(`hotsprings_photos?id=eq.${x.id}&status=eq.ok&select=id`)).length) return out({ ok: true });
      await db("hotsprings_photo_flags?on_conflict=photo,device", "POST", { photo: x.id, device: x.device }, "resolution=ignore-duplicates,return=minimal");
      return out({ ok: true });
    }
    if (x.a === "set") {
      if (!await trusted(x.device)) throw new Bad("admin", 403);
      await decide(x.id, x.ok === true, x.bare === true);
      return out({ ok: true });
    }
    if (x.a === "del") {
      const p = (await db(`hotsprings_photos?id=eq.${x.id}&device=eq.${x.device}&select=status`))[0];
      if (p) { if (p.status !== "no") await drop(p.status === "ok", x.id); await db(`hotsprings_photos?id=eq.${x.id}`, "DELETE"); }
      return out({ ok: true });
    }
    if (x.a === "unsign") {
      await db(`hotsprings_photos?id=eq.${x.id}&device=eq.${x.device}`, "PATCH", { credit: null, link: null });
      return out({ ok: true });
    }
    throw new Bad("a");
  } catch (e) {
    if (e instanceof Bad) return out({ error: e.message }, e.code);
    console.error(String(e));
    return out({ error: "server" }, 500);
  }
});
