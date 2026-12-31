// ملف مولّد من app.js عن طريق i18n/make_en.py، لا تعدله بيدك
function track(ev){try{const p=location.pathname.includes("amaq-beta")?"tayar-beta-":"tayar-";const go=()=>window.goatcounter&&window.goatcounter.count&&window.goatcounter.count({path:p+ev,title:ev,event:true});window.goatcounter&&window.goatcounter.count?go():setTimeout(go,2500);}catch(e){}}
/* تيار — حالة البحر للصياد
   البيانات: Open-Meteo (Marine + Forecast) — الحسابات الفلكية داخل التطبيق */
(function () {
"use strict";

// ---------- أدوات ----------
const $ = (s, el = document) => el.querySelector(s);
const LOC = "en-US", N = window.TAYAR_N;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const r1 = x => Math.round(x * 10) / 10;
// وحدة السرعة: عقدة أو كم/س
const KMH = () => { try { return JSON.parse(localStorage.getItem("tayar_spd")) === "kmh"; } catch (e) { return false; } };
const SU = () => KMH() ? "km/h" : "kn";
const SV = v => v == null ? null : (KMH() ? v * 1.852 : v);
const SR = v => v == null ? "-" : Math.round(SV(v));
const SC = v => v == null ? "-" : r1(SV(v));
window.toggleSpd = function () { localStorage.setItem("tayar_spd", JSON.stringify(KMH() ? "kn" : "kmh")); track("unit-" + (KMH() ? "kmh" : "kn")); if (S.data && S.loc) S.data.days.forEach(d => { d.verdict = verdictOf(d, S.loc); }); render(); toast("Unit: " + SU()); };
window.setLang = l => { try { localStorage.setItem("tayar_lang", l); } catch (e) {} track("lang-" + l); setTimeout(() => location.reload(), 250); };
const HOUR = 3600e3, DAY = 864e5;
const store = {
  get(k, d) { try { const v = localStorage.getItem("tayar_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("tayar_" + k, JSON.stringify(v)); } catch (e) {} }
};
const fmtT = t => new Date(t).toLocaleTimeString(LOC, { hour: "numeric", minute: "2-digit" });
const fmtH = t => new Date(t).toLocaleTimeString(LOC, { hour: "numeric" });
const fmtDay = t => new Date(t).toLocaleDateString(LOC, { weekday: "long" });
const fmtDate = t => new Date(t).toLocaleDateString(LOC, { day: "numeric", month: "long" });
const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const DIRS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
const dirName = d => d == null ? "" : DIRS[Math.round(((d % 360) + 360) % 360 / 45) % 8];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function toast(msg, ms = 2600) {
  const el = document.createElement("div"); el.className = "toast fade"; el.textContent = msg;
  document.body.appendChild(el); setTimeout(() => el.remove(), ms);
}

// ---------- فلك (مبني على خوارزميات SunCalc) ----------
const PI = Math.PI, rad = PI / 180, J1970 = 2440588, J2000 = 2451545, OBL = rad * 23.4397;
const toDays = t => t / DAY - 0.5 + J1970 - J2000;
const ra = (l, b) => Math.atan2(Math.sin(l) * Math.cos(OBL) - Math.tan(b) * Math.sin(OBL), Math.cos(l));
const decl = (l, b) => Math.asin(Math.sin(b) * Math.cos(OBL) + Math.cos(b) * Math.sin(OBL) * Math.sin(l));
const alt = (H, phi, dec) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
const sidereal = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;
function sunCoords(d) {
  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + PI;
  return { dec: decl(L, 0), ra: ra(L, 0) };
}
function moonCoords(d) {
  const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.229350 * d);
  const l = L + rad * 6.289 * Math.sin(M), b = rad * 5.128 * Math.sin(F), dist = 385001 - 20905 * Math.cos(M);
  return { ra: ra(l, b), dec: decl(l, b), dist };
}
function sunAlt(t, lat, lng) { const d = toDays(t), c = sunCoords(d); return alt(sidereal(d, rad * -lng) - c.ra, rad * lat, c.dec) / rad; }
function moonAlt(t, lat, lng) { const d = toDays(t), c = moonCoords(d); return alt(sidereal(d, rad * -lng) - c.ra, rad * lat, c.dec) / rad; }
function moonIllum(t) {
  const d = toDays(t), s = sunCoords(d), m = moonCoords(d), sd = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sd * Math.sin(phi), m.dist - sd * Math.cos(phi));
  const ang = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  return { fraction: (1 + Math.cos(inc)) / 2, phase: 0.5 + 0.5 * inc * (ang < 0 ? -1 : 1) / PI };
}
function moonPhaseInfo(phase) {
  const p = ((phase % 1) + 1) % 1;
  const names = [["New moon", "🌑"], ["Waxing crescent", "🌒"], ["First quarter", "🌓"], ["Waxing gibbous", "🌔"], ["Full moon", "🌕"], ["Waning gibbous", "🌖"], ["Last quarter", "🌗"], ["Waning crescent", "🌘"]];
  const i = Math.round(p * 8) % 8;
  const strength = (i === 0 || i === 4) ? "strong" : (i === 2 || i === 6) ? "weak" : "medium";
  const bonus = (i === 0 || i === 4) ? 0.8 : (i === 2 || i === 6) ? 0 : 0.4;
  return { name: names[i][0], emoji: names[i][1], strength, bonus };
}
// أحداث يوم: شروق/غروب، شروق/غروب القمر، عبور القمر العلوي والسفلي
function astroDay(t0, lat, lng) {
  const from = t0 - 3 * HOUR, to = t0 + DAY + 3 * HOUR, step = 6 * 60e3;
  const ev = { sunrise: null, sunset: null, moonrise: null, moonset: null, transits: [], underfoot: [] };
  let ps = sunAlt(from, lat, lng), pm = moonAlt(from, lat, lng), ppm = null, pt = from;
  for (let t = from + step; t <= to; t += step) {
    const s = sunAlt(t, lat, lng), m = moonAlt(t, lat, lng);
    const inDay = t >= t0 && t < t0 + DAY;
    const cross = (a, b, h) => pt + step * (h - a) / (b - a);
    if (ps < -0.833 && s >= -0.833 && inDay && !ev.sunrise) ev.sunrise = cross(ps, s, -0.833);
    if (ps >= -0.833 && s < -0.833 && inDay && !ev.sunset) ev.sunset = cross(ps, s, -0.833);
    if (pm < 0.133 && m >= 0.133 && inDay && !ev.moonrise) ev.moonrise = cross(pm, m, 0.133);
    if (pm >= 0.133 && m < 0.133 && inDay && !ev.moonset) ev.moonset = cross(pm, m, 0.133);
    if (ppm != null) {
      if (pm > ppm && pm >= m) ev.transits.push(pt);
      if (pm < ppm && pm <= m) ev.underfoot.push(pt);
    }
    ppm = pm; ps = s; pm = m; pt = t;
  }
  const majors = ev.transits.concat(ev.underfoot);
  const minors = [ev.moonrise, ev.moonset].filter(Boolean);
  const mid = moonIllum(t0 + DAY / 2);
  return Object.assign(ev, { majors, minors, moon: Object.assign(moonPhaseInfo(mid.phase), { illum: mid.fraction }) });
}

// ---------- الحالة ----------
const S = {
  loc: store.get("loc", null),
  favs: store.get("favs", []),
  tab: "today", dayIdx: 0,
  data: null, loading: false, error: null, offline: false,
  installEvt: null
};

// ---------- جلب البيانات ----------
const MARINE_VARS = "wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,sea_level_height_msl,sea_surface_temperature,ocean_current_velocity,ocean_current_direction";
const WX_VARS = "weather_code,visibility,relative_humidity_2m,apparent_temperature,temperature_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,cloud_cover,precipitation_probability";
async function getJSON(url, tries = 2) {
  for (let k = 0; k < tries; k++) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
    try {
      const r = await fetch(url, { signal: ac.signal });
      clearTimeout(to);
      if (r.status === 400) throw Object.assign(new Error("bad request"), { fatal: true });
      if (r.status === 429) throw Object.assign(new Error("limit"), { fatal: true, limit: true });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.json();
    } catch (e) {
      clearTimeout(to);
      if (e.fatal || k === tries - 1) throw e;
      await new Promise(res => setTimeout(res, 1200));
    }
  }
}
async function fetchMarine(lats, lngs) {
  for (const days of [16, 10, 8, 7]) {
    const u = `https://marine-api.open-meteo.com/v1/marine?latitude=${lats.join(",")}&longitude=${lngs.join(",")}&hourly=${MARINE_VARS}&timeformat=unixtime&timezone=auto&forecast_days=${days}&past_days=1`;
    try { const j = await getJSON(u); return Array.isArray(j) ? j : [j]; } catch (e) { if (days === 7 || e.limit) throw e; }
  }
}
const hasWaves = m => m && m.hourly && (m.hourly.wave_height || []).some(v => v != null);
// المصدر الاحتياطي للطقس: هيئة الأرصاد النرويجية MET Norway (CC BY 4.0). يستخدم فقط لما يرفض المصدر الأول
// ما يعطي الهبّات ولا الرؤية لمنطقتنا، وبعد أول يومين ونص يعطي قراءة كل 6 ساعات فنحسب اللي بينها
const MET_WMO = [["thunder", 95], ["fog", 45], ["heavyrainshowers", 82], ["lightrainshowers", 80], ["rainshowers", 81], ["heavyrain", 65], ["lightrain", 61], ["rain", 63], ["heavys", 75], ["snow", 73], ["sleet", 67], ["partlycloudy", 2], ["fair", 1], ["clearsky", 0], ["cloudy", 3]];
const metCode = c => { const m = c && MET_WMO.find(x => c.includes(x[0])); return m ? m[1] : null; };
async function fetchMet(loc) {
  const j = await getJSON(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${(+loc.lat).toFixed(3)}&lon=${(+loc.lng).toFixed(3)}`, 1);
  const T = j.properties.timeseries.map(x => {
    const d = x.data.instant.details, n = x.data.next_1_hours || x.data.next_6_hours || x.data.next_12_hours, kn = d.wind_speed * 1.943844, a = d.wind_from_direction * PI / 180;
    return { t: Date.parse(x.time) / 1000, kn, u: Math.sin(a), v: Math.cos(a), p: d.air_pressure_at_sea_level, T: d.air_temperature, f: d.apparent_air_temperature, c: d.cloud_area_fraction, h: d.relative_humidity, w: metCode(n && n.summary && n.summary.symbol_code) };
  }).filter(x => isFinite(x.kn));
  if (T.length < 24) throw new Error("met short");
  const H = { time: [], weather_code: [], visibility: [], relative_humidity_2m: [], apparent_temperature: [], temperature_2m: [], wind_speed_10m: [], wind_direction_10m: [], wind_gusts_10m: [], pressure_msl: [], cloud_cover: [], precipitation_probability: [] };
  let i = 0;
  for (let t = T[0].t; t <= T[T.length - 1].t; t += 3600) {
    while (i < T.length - 2 && T[i + 1].t <= t) i++;
    const A = T[i], B = T[i + 1], k = clamp((t - A.t) / (B.t - A.t), 0, 1), L = q => A[q] == null ? null : B[q] == null ? A[q] : A[q] + (B[q] - A[q]) * k;
    const kn = L("kn");
    H.time.push(t); H.weather_code.push(A.w); H.visibility.push(null); H.relative_humidity_2m.push(L("h")); H.apparent_temperature.push(L("f")); H.temperature_2m.push(L("T"));
    H.wind_speed_10m.push(kn); H.wind_direction_10m.push((Math.atan2(L("u"), L("v")) * 180 / PI + 360) % 360);
    H.wind_gusts_10m.push(kn * 1.6); // تقدير متحفظ لأن المصدر ما يعطي الهبّات
    H.pressure_msl.push(L("p")); H.cloud_cover.push(L("c")); H.precipitation_probability.push(null);
  }
  return { hourly: H, met: true };
}
async function fetchAll(loc) {
  let marine = (await fetchMarine([loc.lat], [loc.lng]))[0];
  let snapped = null;
  if (!hasWaves(marine)) {
    // الموقع على اليابسة أو قريب جداً من الشاطئ — نبحث عن أقرب نقطة بحرية
    const cands = [];
    for (const d of [0.06, 0.12, 0.25]) for (let k = 0; k < 8; k++) {
      const a = k * PI / 4; cands.push([loc.lat + d * Math.cos(a), loc.lng + d * Math.sin(a)]);
    }
    const arr = await fetchMarine(cands.map(c => c[0].toFixed(3)), cands.map(c => c[1].toFixed(3)));
    const i = arr.findIndex(hasWaves);
    if (i >= 0) { marine = arr[i]; snapped = cands[i]; }
  }
  let wx = null;
  const cp = snapped ? await Promise.race([coastPoint(loc.lat, loc.lng), new Promise(r => setTimeout(r, 4000, null))]) : null, wl = cp || loc; // ريح الساحل مب ريح البيت
  for (const days of [16, 14, 10, 7]) {
    try {
      wx = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${wl.lat}&longitude=${wl.lng}&hourly=${WX_VARS}&wind_speed_unit=kn&timeformat=unixtime&timezone=auto&forecast_days=${days}&past_days=1`);
      break;
    } catch (e) {
      if (days !== 7 && !e.limit) continue;
      wx = await fetchMet(wl).catch(() => { throw e; }); // المصدر الأول رفض أو تعطل: نستخدم الاحتياطي
      track("wx-backup"); break;
    }
  }
  return { marine, wx, snapped, ts: Date.now() };
}

// ---------- معالجة ----------
function build(raw, loc) {
  const map = new Map();
  const put = (t, k, v) => { if (!map.has(t)) map.set(t, { t }); map.get(t)[k] = v; };
  const W = raw.wx.hourly;
  W.time.forEach((s, i) => {
    const t = s * 1000;
    put(t, "wind", W.wind_speed_10m[i]); put(t, "wdir", W.wind_direction_10m[i]); put(t, "gust", W.wind_gusts_10m[i]);
    put(t, "press", W.pressure_msl[i]); put(t, "temp", W.temperature_2m[i]); put(t, "cloud", W.cloud_cover[i]);
    put(t, "rain", W.precipitation_probability ? W.precipitation_probability[i] : null);
    put(t, "code", W.weather_code ? W.weather_code[i] : null); put(t, "vis", W.visibility ? W.visibility[i] : null);
    put(t, "hum", W.relative_humidity_2m ? W.relative_humidity_2m[i] : null); put(t, "feels", W.apparent_temperature ? W.apparent_temperature[i] : null);
  });
  const M = raw.marine && raw.marine.hourly;
  if (M) M.time.forEach((s, i) => {
    const t = s * 1000, g = k => (M[k] ? M[k][i] : null);
    put(t, "wave", g("wave_height")); put(t, "wavedir", g("wave_direction")); put(t, "waveper", g("wave_period"));
    put(t, "swell", g("swell_wave_height")); put(t, "swelldir", g("swell_wave_direction")); put(t, "swellper", g("swell_wave_period"));
    put(t, "sl", g("sea_level_height_msl")); put(t, "sst", g("sea_surface_temperature"));
    const c = g("ocean_current_velocity"); put(t, "cur", c == null ? null : c / 1.852); put(t, "cdir", g("ocean_current_direction"));
  });
  let hours = [...map.values()].sort((a, b) => a.t - b.t);
  // الاحتياطي أقصر من بيانات الموج: نوقف عند آخر يوم كامل فيه ريح، عشان ما يطلع حكم بدون ريح
  if (raw.wx.met) { const end = dayStart(W.time[W.time.length - 1] * 1000 + HOUR); hours = hours.filter(h => h.t < end); }
  hours.forEach((h, i) => {
    const p = hours[i - 1], n = hours[i + 1];
    h.rate = (p && n && p.sl != null && n.sl != null && h.sl != null) ? Math.abs(n.sl - p.sl) / 2 : null;
    const p3 = hours[i - 3];
    h.dp3 = (p3 && p3.press != null && h.press != null) ? h.press - p3.press : null;
  });
  // المد والجزر
  const tides = [];
  for (let i = 1; i < hours.length - 1; i++) {
    const a = hours[i - 1].sl, b = hours[i].sl, c = hours[i + 1].sl;
    if (a == null || b == null || c == null) continue;
    const hi = b > a && b >= c, lo = b < a && b <= c;
    if (!hi && !lo) continue;
    const den = a - 2 * b + c, off = den ? clamp(0.5 * (a - c) / den, -0.5, 0.5) : 0;
    const t = hours[i].t + off * HOUR, v = b - 0.25 * (a - c) * off;
    if (tides.length && Math.abs(tides[tides.length - 1].v - v) < 0.03) continue;
    // قيمة كل ساعة في المصدر تمثل متوسطها، فوقت القمة في نص الساعة (مقارنة بجداول مسقط والبحرين والكويت)
    tides.push({ t: t + HOUR / 2, v, hi });
  }
  // الأيام
  const today = dayStart(Date.now());
  const days = [];
  for (let i = 0; i < 16; i++) {
    const t0 = dayStart(today + i * DAY + 2 * HOUR);
    const hs = hours.filter(h => h.t >= t0 && h.t < t0 + DAY);
    if (!hs.length) break;
    const astro = astroDay(t0, loc.lat, loc.lng);
    const rates = hs.map(h => h.rate).filter(v => v != null);
    const maxRate = rates.length ? Math.max(...rates) : 0;
    hs.forEach(h => h.score = scoreHour(h, astro, maxRate));
    const dayTides = tides.filter(x => x.t >= t0 && x.t < t0 + DAY);
    const d = { i, t0, hours: hs, astro, tides: dayTides, tier: tierOf(i) };
    if (i === 0) d.all = hours;
    d.verdict = verdictOf(d, loc);
    d.best = bestWindows(hs);
    d.maxScore = Math.max(...hs.map(h => h.score));
    days.push(d);
  }
  return { hours, tides, days, ts: raw.ts, snapped: raw.snapped, met: !!raw.wx.met };
}
function scoreHour(h, a, maxRate) {
  let s = 3;
  if (h.rate != null && maxRate > 0) s += 2.5 * (h.rate / maxRate);
  for (const m of a.majors) { const d = Math.abs(h.t + HOUR / 2 - m) / 60e3; if (d <= 75) s += 2.5 * (1 - d / 110); }
  for (const m of a.minors) { const d = Math.abs(h.t + HOUR / 2 - m) / 60e3; if (d <= 45) s += 1.2 * (1 - d / 70); }
  for (const x of [a.sunrise, a.sunset]) if (x) { const d = Math.abs(h.t + HOUR / 2 - x) / 60e3; if (d <= 80) s += 1.5 * (1 - d / 110); }
  s += a.moon.bonus;
  if (h.dp3 != null) { if (h.dp3 <= -0.5 && h.dp3 >= -3) s += 0.8; else if (h.dp3 < -3) s -= 0.3; else if (h.dp3 > 1.5) s -= 0.5; }
  if (h.cur != null) { if (h.cur >= 0.3 && h.cur <= 1.2) s += 1; else if (h.cur < 0.15) s -= 0.5; else if (h.cur > 1.8) s -= 1; }
  if (h.wind != null && h.wind > 20) s -= 1.5;
  return r1(clamp(s, 0, 10));
}
function tierOf(i) {
  if (i <= 2) return { c: "g", label: "Near forecast" };
  if (i <= 4) return { c: "y", label: "Medium range" };
  if (i <= 9) return { c: "o", label: "Long range" };
  return { c: "x", label: "General outlook" };
}
const regionOf = loc => loc.region || "";
function seasonalNote(loc, t) {
  const m = new Date(t).getMonth() + 1, reg = regionOf(loc);
  if (loc.country === "OM" && ["ظفار", "الوسطى", "جنوب الشرقية"].includes(reg) && m >= 6 && m <= 8)
    return "Khareef (monsoon) season: the Arabian Sea is open and its waves are high. Most fishermen stop going out in small boats.";
  if ((["OM", "AE", "QA", "BH", "KW", "IQ", "IR"].includes(loc.country) || (loc.country === "SA" && reg === "الخليج العربي")) && (m >= 11 || m <= 3) && reg !== "ظفار" && reg !== "الوسطى")
    return "Shamal wind season: watch the gusts. The shamal can start suddenly and raise the sea quickly.";
  if (["SA", "EG", "YE", "SD"].includes(loc.country) && reg === "البحر الأحمر")
    return "Red Sea: the tide is weak here, so current and wind matter most in your decision.";
  if (loc.country === "TR" && (reg === "بحر مرمرة" || /إسطنبول|شيلة/.test(loc.name + (loc.sub || ""))))
    return "The tide here is only centimetres; wind and waves matter most. Warning: the current in the Bosphorus and Dardanelles is much stronger than the numbers shown here, so do not rely on them inside the straits.";
  if (loc.country === "TR" && reg !== "البحر المتوسط")
    return N(reg) + ": the tide is only centimetres here, so wind and waves matter most in your decision.";
  if (reg === "البحر المتوسط" || ["DZ", "TN"].includes(loc.country))
    return "Mediterranean: the tide is only centimetres here, so wind and waves matter most in your decision.";
  return "";
}
// حدود الحكم للقارب الصغير: ريح وهبّات بالعقدة، وموج بالمتر (wx: الموج المتلاحق، أقل من 5 ثواني). جدول «كيف يحكم تيار؟» يقرا منها
const LIM = { g: { w: 10, g: 15, s: 0.6 }, y: { w: 15, g: 20, s: 1.0, wx: 0.8 } };
const waveOK = h => h.wave == null || h.wave <= (h.waveper != null && h.waveper < 5 ? LIM.y.wx : LIM.y.s);
function verdictOf(d, loc) {
  const day = d.hours.filter(h => { const hh = new Date(h.t).getHours(); return hh >= 5 && hh <= 19; });
  // اليوم: الحكم من الساعة الحالية وقدام (لين 7 المساء، أو 8 ساعات قدام إذا قرب الليل)، مب من الصبح اللي راح
  const nowT = Math.floor(Date.now() / HOUR) * HOUR, endT = Math.max(d.t0 + 19 * HOUR, nowT + 8 * HOUR);
  const next = d.i === 0 && d.all && new Date(nowT).getHours() >= 5 ? d.all.filter(h => h.t >= nowT && h.t <= endT) : [];
  const live = next.length >= 3, hs = live ? next : day.length ? day : d.hours;
  const span = live ? `From now until ${fmtH(hs[hs.length - 1].t)}` : "";
  const mx = k => { const v = hs.map(h => h[k]).filter(x => x != null); return v.length ? Math.max(...v) : null; };
  const wind = mx("wind"), gust = mx("gust"), wave = mx("wave");
  const note = seasonalNote(loc, d.t0);
  // الحدود محسوبة لقارب صغير لين 27 قدم (أغلب قوارب الصيد عندنا). الموج القصير الفترة (أقل من 5 ثواني) حاد ومتلاحق، فحده أقل
  const ok = h => (h.wind == null || h.wind <= LIM.g.w) && (h.gust == null || h.gust <= LIM.g.g) && (h.wave == null || h.wave <= LIM.g.s);
  const fair = h => (h.wind == null || h.wind <= LIM.y.w) && (h.gust == null || h.gust <= LIM.y.g) && waveOK(h);
  let level = hs.every(ok) ? "g" : hs.every(fair) ? "y" : "r";
  const storm = hs.find(h => h.code != null && h.code >= 95);
  const fog = hs.find(h => h.vis != null && h.vis < 1000);
  if (storm && d.tier.c !== "o" && d.tier.c !== "x") return { level: "r", ans: d.tier.c === "y" ? "Don't go out ⛔ (early view)" : "Don't go out ⛔", why: `Thunderstorms expected at ${fmtH(storm.t)} — lightning at sea is dangerous. Postpone your trip.`, note };
  const extra = fog ? ` 🌫️ Very poor visibility at ${fmtH(fog.t)} (fog or dust) — take care when navigating.` : "";
  if (wave == null && wind == null) return { level: "x", ans: "No data", why: "", note };
  const fw = v => SR(v);
  const worst = hs.reduce((a, h) => ((h.wind || 0) / 12 + (h.wave || 0) / 1 > (a.wind || 0) / 12 + (a.wave || 0) / 1 ? h : a), hs[0]);
  const factor = (worst.wave || 0) / 1.0 > (worst.wind || 0) / 12 ? `Waves reach ${r1(worst.wave)} m` : `Wind from the ${dirName(worst.wdir)} ${fw(worst.wind)} ${SU()}, gusts ${fw(worst.gust)}`;
  let why;
  if (d.tier.c === "o" || d.tier.c === "x") {
    const trend = level === "g" ? "likely calm" : level === "y" ? "moderate, changeable" : "likely rough";
    return { level, ans: "Sea " + trend, why: `Highest expected wind ${fw(wind)} ${SU()}${wave != null ? `, waves around ${r1(wave)} m` : ""}. This is a general outlook for planning and may change.`, note, trend: true };
  }
  let ansOverride = null;
  if (level === "g") why = `Calm sea ${live ? span.replace("From", "from") : "all day"} — wind no more than ${fw(wind)} ${SU()}${wave != null ? `, waves up to ${r1(wave)} m` : ""}.`;
  else {
    const firstBad = hs.find(h => !ok(h));
    const goodH = live ? Math.round((firstBad.t - nowT) / HOUR) : 0;
    const morningOk = !live && hs.filter(h => new Date(h.t).getHours() < 11).every(ok);
    const later = hs.filter(h => h.t >= firstBad.t);
    const w2 = later.reduce((a, h) => ((h.wind || 0) / 12 + (h.wave || 0) > (a.wind || 0) / 12 + (a.wave || 0) ? h : a), later[0]);
    const f2 = (w2.wave || 0) / 1.0 > (w2.wind || 0) / 12 ? `waves rise to ${r1(w2.wave)} m` : `the ${dirName(w2.wdir)} wind rises to ${fw(w2.wind)} ${SU()} with gusts of ${fw(w2.gust)}`;
    if (morningOk && new Date(firstBad.t).getHours() >= 9) {
      why = `Good in the morning, then ${f2} from ${fmtH(firstBad.t)} — be back before that.`;
      ansOverride = "Morning only ⚠️"; level = "y";
    } else if (goodH >= 4) {
      why = `Good now, then ${f2} from ${fmtH(firstBad.t)} — be back before that.`;
      ansOverride = `Be back before ${fmtH(firstBad.t)} ⚠️`; level = "y";
    } else why = `${factor}. ${level === "r" ? `Going out in a small boat is risky ${live ? "right now" : "today"}.` : "Go with caution and stay close to the coast."}`;
  }
  // ناقص موج أو ريح: ما نعطي «اطلع»، لأن واحد منهم لحاله ما يكفي
  if (wave == null || wind == null) {
    if (level === "g") { level = "y"; why = wave == null ? `The wind is light (up to ${fw(wind)} ${SU()}).` : `The waves are low (up to ${r1(wave)} m).`; }
    ansOverride = null;
    why += wave == null ? " But we have no wave data for this place, so look at the sea yourself before you go." : " But we have no wind data for this time, so check tomorrow's verdict or try again later.";
  }
  let ans = ansOverride || { g: "Good to go ✅", y: "Go with caution ⚠️", r: "Don't go out ⛔" }[level];
  // المرفأ ولا الشاطئ: الموج الداخل على الساحل مباشرة يكبر عند الشاطئ، فإنزال القارب من الشاطئ يصير خطر حتى لو البحر نفسه هادي
  let launch = null;
  if (loc && loc.sea != null && wave != null && wind != null) {
    const on = hs.filter(h => h.wave != null && h.wavedir != null && Math.abs(((h.wavedir - loc.sea) % 360 + 540) % 360 - 180) <= 50);
    const top = on.length ? on.reduce((a, h) => h.wave > a.wave ? h : a, on[0]) : null;
    let bl = !top ? "g" : top.wave >= 0.5 ? "r" : top.wave >= 0.3 ? "y" : "g";
    // ريح من البر للبحر: الشاطئ يبان هادي بس تسحب القارب الصغير والكاياك للداخل
    const land = hs.filter(h => h.wind != null && h.wind >= 12 && h.wdir != null && Math.abs(((h.wdir - (loc.sea + 180)) % 360 + 540) % 360 - 180) <= 60);
    const landTop = land.length ? land.reduce((a, h) => h.wind > a.wind ? h : a, land[0]) : null;
    if (landTop && bl === "g") bl = "y";
    const rank = { g: 0, y: 1, r: 2 }, hl = level, beach = rank[bl] > rank[hl] ? bl : hl;
    const T = { g: "Good to go ✅", y: "Caution ⚠️", r: "Don't go ⛔" };
    launch = { harbor: { l: hl, t: ansOverride || T[hl] }, beach: { l: beach, t: T[beach] } };
    if (beach !== hl) {
      const sw = top ? `waves come straight onto the coast from the ${dirName(top.wavedir)} and get bigger at the beach: the highest reach about ${r1(top.wave * 1.6)} m` : "";
      if (beach === "r") {
        ans = hl === "g" ? "Go from the harbour only ⚓" : "Harbour with caution, no beach launch ⚠️"; level = "y";
        why = (hl === "g" ? `The sea itself is calm, so going out from the harbour is fine. But ${sw}. Launching a boat from the beach is dangerous, and shore fishing is difficult.` : `${why} Do not launch from the beach: ${sw}.`);
      } else {
        ans = "Good to go ✅ beach: caution";
        why += top && top.wave >= 0.3 ? ` Note: ${sw}. Take care when launching from the beach and when coming back in.` : "";
      }
    }
    // الموج زين والمنع سببه ريح البر بس: نقولها من أول كلمة، لأن البحر يبان صافي من الشاطئ
    if (landTop && level === "r" && hs.every(waveOK) && hs.filter(h => !fair(h)).every(h => land.includes(h)))
      why = `Strong land wind (${SR(landTop.wind)} ${SU()}${landTop.gust != null ? `, gusts ${SR(landTop.gust)}` : ""}). The sea looks calm from the beach.`;
    else if (landTop) why += ` ⚠️ The wind blows from land to sea (${SR(landTop.wind)} ${SU()} at ${fmtH(landTop.t)}): the beach looks calm, but it pushes small boats and kayaks out to sea and makes it hard to return.`;
  }
  return { level, ans: d.tier.c === "y" ? ans + " (early view)" : ans, why: why + extra, note, launch, span };
}
// الكاستنج من الشاطئ: الريح بالنسبة للي واقف على الساحل، والموج الواصل للشاطئ، والوقت حول المد العالي (ساعتين قبله وبعده)
const angDiff = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
function castHour(h, sea) {
  if (h.wind == null || h.wdir == null || h.wave == null) return null;
  const a = angDiff(h.wdir, sea), side = a <= 50 ? "head" : a >= 130 ? "tail" : "cross";
  const [g, y] = { head: [10, 15], cross: [12, 18], tail: [15, 20] }[side];
  const w = h.wavedir != null && angDiff(h.wavedir, sea) > 90 ? h.wave * 0.5 : h.wave;
  const wy = h.waveper != null && h.waveper >= 9 ? 0.8 : 1.0; // السويل الطويل يوصل أبعد على الشاطئ
  let l = "g";
  if (h.wind > g || w >= 0.5 || (h.gust || 0) > 20) l = "y";
  if (h.wind > y || w >= wy || (h.gust || 0) > 25 || (h.code != null && h.code >= 95)) l = "r";
  return { l, side, w };
}
function castOf(D, loc, tides) {
  if (loc.sea == null || !loc.coast) return null;
  const from = D.i === 0 ? Date.now() - HOUR : D.t0;
  const hs = D.hours.filter(h => h.t > from).map(h => ({ h, c: castHour(h, loc.sea) })).filter(x => x.c);
  if (!hs.length) return null;
  const his = tides.filter(t => t.hi);
  hs.forEach(x => { x.hi = his.find(t => Math.abs(t.t - x.h.t) <= 2 * HOUR); x.s = x.h.score + (x.hi ? 1.5 : 0); });
  // ساعتين قبل العاصفة الرعدية وبعدها خطر على الشاطئ بعد، وما نقول «زين» في يوم فيه برق
  const st = hs.filter(x => x.h.code != null && x.h.code >= 95);
  hs.forEach(x => { if (st.some(z => Math.abs(z.h.t - x.h.t) <= 2 * HOUR)) x.c.l = "r"; });
  const gs = hs.filter(x => x.c.l === "g"), ys = hs.filter(x => x.c.l === "y"), pool = gs.length ? gs : ys;
  const al = alertsOn(loc.country, Math.max(D.t0, Date.now()), D.t0 + DAY).some(x => x.sea);
  const level = gs.length >= hs.length * 0.6 && !st.length && !al ? "g" : pool.length ? "y" : "r";
  const ans = level === "g" ? "Good ✅" : level === "r" ? "Don't go ⛔" : gs.length && !st.length && !al ? "Good at certain times ⚠️" : "Caution ⚠️";
  const wins = [], ok = new Set(pool.map(x => x.h.t));
  [...pool].sort((a, b) => b.s - a.s).forEach(x => {
    if (wins.length >= 2 || wins.some(w => x.h.t > w.from - 3 * HOUR && x.h.t < w.to + 2 * HOUR)) return;
    let a = x.h.t, b = x.h.t + HOUR;
    if (ok.has(a - HOUR)) a -= HOUR;
    if (ok.has(b)) b += HOUR;
    wins.push({ from: a, to: b, hi: x.hi });
  });
  const ref = pool.length ? [...pool].sort((a, b) => b.s - a.s)[0] : hs.reduce((a, x) => x.h.wind / 15 + x.c.w > a.h.wind / 15 + a.c.w ? x : a, hs[0]);
  const H = ref.h, sd = H.wind < 8 ? "light, no effect on your cast" : { head: "in your face, shortens the cast", cross: "from the side, pulls the line", tail: "from behind, helps the cast" }[ref.c.side];
  const wmax = Math.max(...hs.map(x => x.c.w));
  let warn = "";
  if (hs.some(x => x.h.code != null && x.h.code >= 95)) warn = "Thunderstorms expected: never hold up a rod when lightning is near.";
  else if (wmax >= 0.5) warn = "Waves hit the shore hard. Stay away from rocks and the edge of the seawall, and never turn your back to the sea.";
  return { level, ans, wins: wins.sort((a, b) => a.from - b.from), t: H.t, wind: H.wind, wdir: H.wdir, sd, wave: H.wave, warn };
}
// «شاطئ ولا قارب؟»: اختيار الصياد يرتب شاشة اليوم وقائمة الأيام وصورة المشاركة
const MODE = () => store.get("mode", null);
window.setMode = m => { if (MODE() !== m) track("mode-" + m); store.set("mode", m); render(); window.scrollTo(0, 0); };
const isFar = D => D.tier.c === "o" || D.tier.c === "x";
const shoreOf = D => MODE() === "shore" && !isFar(D) ? castOf(D, S.loc, S.data.tides) : null;
const shoreWhy = C => `Wind at ${fmtH(C.t)}: ${SR(C.wind)} ${SU()} ${C.sd}. Waves ${r1(C.wave)} m.`;
function modeBar() {
  const m = MODE(), b = (k, t) => `<button class="${m === k ? "on" : ""}" onclick="setMode('${k}')">${t}</button>`;
  const bar = `<div class="modes">${b("shore", "🏖️ From shore")}${b("boat", "🚤 By boat")}</div>`;
  return m ? bar : `<div class="card fade" id="modeAsk"><b style="font-size:17px">Where do you fish most?</b><p class="note" style="margin:4px 0 10px">We arrange the screen for your fishing. You can change it any time.</p>${bar}</div>`;
}
function bestWindows(hs) {
  const top = hs.filter(h => h.score >= 7);
  const pick = top.length ? top : [...hs].sort((a, b) => b.score - a.score).slice(0, 3).sort((a, b) => a.t - b.t);
  const out = [];
  pick.forEach(h => {
    const last = out[out.length - 1];
    if (last && h.t - last.to <= 0) { last.to = h.t + HOUR; last.max = Math.max(last.max, h.score); }
    else out.push({ from: h.t, to: h.t + HOUR, max: h.score });
  });
  return out.sort((a, b) => b.max - a.max).slice(0, 3).sort((a, b) => a.from - b.from);
}
function wxInfo(code, t) {
  const night = (() => { const h = new Date(t).getHours(); return h < 6 || h >= 18; })();
  if (code == null) return { i: "", d: "" };
  if (code === 0) return { i: night ? "🌙" : "☀️", d: "Clear" };
  if (code === 1) return { i: night ? "🌙" : "🌤️", d: "Mostly clear" };
  if (code === 2) return { i: "⛅", d: "Partly cloudy" };
  if (code === 3) return { i: "☁️", d: "Cloudy" };
  if (code === 45 || code === 48) return { i: "🌫️", d: "Fog" };
  if (code >= 51 && code <= 57) return { i: "🌦️", d: "Drizzle" };
  if (code >= 61 && code <= 67) return { i: "🌧️", d: code >= 65 ? "Heavy rain" : "Rain" };
  if (code >= 71 && code <= 77) return { i: "❄️", d: "Snow" };
  if (code >= 80 && code <= 82) return { i: "🌦️", d: "Rain showers" };
  if (code >= 95) return { i: "⛈️", d: "Thunderstorms" };
  return { i: "🌤️", d: "" };
}
const visDesc = v => v == null ? "" : v < 1000 ? "very poor" : v < 4000 ? "poor" : v < 10000 ? "moderate" : "excellent";
const curDesc = c => c == null ? "" : c < 0.2 ? "almost still" : c < 0.5 ? "gentle" : c < 1.0 ? "moderate" : c < 1.6 ? "strong" : "very strong";

// ---------- المواسم ----------
function seasonStatus(s, t = Date.now()) {
  const y = new Date(t).getFullYear();
  const win = yy => { const [m1, d1] = s.start.split("-").map(Number), [m2, d2] = s.end.split("-").map(Number);
    const st = new Date(yy, m1 - 1, d1).getTime(); let en = new Date(yy, m2 - 1, d2, 23, 59).getTime();
    if (en < st) en = new Date(yy + 1, m2 - 1, d2, 23, 59).getTime(); return [st, en]; };
  let [st, en] = win(y - 1);
  if (t > en) [st, en] = win(y);
  if (t > en) [st, en] = win(y + 1);
  const active = t >= st && t <= en;
  return { active, st, en, daysTo: Math.ceil((st - t) / DAY), daysLeft: Math.ceil((en - t) / DAY) };
}
const seasonsFor = c => (window.TAYAR_SEASONS[c] || []);

// ---------- الواجهة ----------
const view = $("#view");
function setTab(tab) {
  S.tab = tab; track("tab-"+tab);
  document.querySelectorAll("nav.tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  render(); window.scrollTo({ top: 0 });
}
function renderHeader() {
  const L = S.loc;
  $("#locName").textContent = L ? N(L.name) : "Choose your location";
  $("#locSub").textContent = L ? N(L.sub || "") + (S.data && S.data.snapped ? " • nearest sea point" : "") : "Tap to choose a location";
  const fav = L && S.favs.some(f => f.lat === L.lat && f.lng === L.lng);
  const st = $("#btnStar"); st.textContent = fav ? "★" : "☆"; st.classList.toggle("on", !!fav);
}
function render() {
  capAlerts();
  renderHeader();
  if (S.tab === "seasons") return renderSeasons();
  if (S.tab === "depth") return renderDepth();
  if (!S.loc) return renderEmpty();
  if (S.tab === "plan") return renderPlan();
  if (S.loading && !S.data) return view.innerHTML = `<div class="loading"><div class="spin"></div>Getting sea conditions…</div>`;
  if (!S.data) return view.innerHTML = `<div class="card fade"><h3>We couldn't get the data</h3><p class="note">Check your internet connection and try again.</p><button class="btn" id="retry">Try again</button></div>`, $("#retry").onclick = load;
  if (S.tab === "today") renderDay();
  else if (S.tab === "days") renderDays();
  else if (S.tab === "jig") renderJig();
  else if (S.tab === "depth") renderDepth();
}
function renderEmpty() {
  view.innerHTML = `<div class="card fade" style="text-align:center;padding:28px 16px">
    <div style="font-size:56px">🌊</div><h2 style="margin:8px 0">Where are you fishing?</h2>
    <p class="note">Choose your location to see the sea conditions, current, tide and best fishing times.</p>
    <button class="btn" id="e1" style="margin-top:10px">📍 Use my current location</button>
    <button class="btn ghost" id="e2" style="margin-top:8px">Choose from the list or map</button></div>`;
  $("#e1").onclick = useGPS; $("#e2").onclick = openLocSheet;
}
function iosHint() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  if (!ios || standalone || store.get("hintOff", false)) return "";
  return `<div class="ios-hint fade" id="iosHint"><span style="font-size:22px">📲</span><div style="flex:1">Add <b>Tayyar</b> to your screen: tap the share button <b>⬆️</b> in Safari, then <b>“Add to Home Screen”</b>.</div><button id="hintX">✕</button></div>`;
}
// اللي يستخدم تيار بالعربي وجواله بلغة ثانية: نعرض عليه الإنجليزي مرة وحدة
function langHint() {
  return "";
  return `<div class="ios-hint fade" id="langHint" dir="ltr"><span style="font-size:22px">🌐</span><div style="flex:1;text-align:left">Tayyar is now available in <b>English</b>.</div><button class="btn" id="langGo" style="width:auto;padding:8px 14px;font-size:14px">English</button><button id="langX">✕</button></div>`;
}
// التحذيرات الرسمية: ملف واحد على موقع تيار نحدثه لما تصدر الجهة تحذير (بنصها)، ويختفي لحاله بعد وقته
const ALERTS_URL = location.hostname === "alsubhiismail.github.io" || /^(localhost|127\.)/.test(location.hostname) && !window.Capacitor ? "alerts.json" : "https://alsubhiismail.github.io/tayar/alerts.json";
const alertsOn = (country, a, b) => (S.alerts || []).filter(x => (x.countries || []).includes(country) && Date.parse(x.from) < b && Date.parse(x.until) > a);
async function loadAlerts() {
  try {
    const r = await fetch(ALERTS_URL, { cache: "no-store" }), j = await r.json();
    if (!Array.isArray(j)) return;
    const old = JSON.stringify(S.alerts || []); S.alerts = j; store.set("alerts", j);
    if (JSON.stringify(j) !== old && S.data && (S.tab === "today" || S.tab === "days")) render();
  } catch (e) {}
}
// يوم فيه تحذير رسمي للبحر: الحكم ما يطلع «اطلع ✅» حتى لو التوقع هادي
function capAlerts() {
  if (!S.data || !S.loc) return;
  S.data.days.forEach(d => {
    // إذا انحسب الحكم من جديد (اتجاه الساحل أو تغيير الوحدة) ناخذ الجديد
    const v = d.verdict === d.capped ? d.verdict0 : d.verdict, put = x => { d.verdict0 = v; d.verdict = d.capped = x; };
    const on = alertsOn(S.loc.country, Math.max(d.t0, Date.now()), d.t0 + DAY).some(x => x.sea);
    if (!on || v.trend || v.level === "x") return put(v);
    const why = "An official warning is in force on this day, so take care. Our forecast: " + v.why;
    if (v.level === "r") return put({ ...v, why });
    const cap = o => o && o.l === "g" ? { ...o, l: "y", t: "Caution ⚠️" } : o;
    put({ ...v, why, level: "y", ans: v.level === "g" || /✅/.test(v.ans) ? "Go with caution ⚠️" + (/early view/.test(v.ans) ? " (early view)" : "") : v.ans, launch: v.launch ? { ...v.launch, harbor: cap(v.launch.harbor), beach: cap(v.launch.beach) } : v.launch });
  });
}
function alertsNow(country) {
  const D = S.data.days[S.dayIdx] || S.data.days[0], a = D.i === 0 ? Date.now() : D.t0;
  return alertsOn(country, a, D.i === 0 ? a + 3 * DAY : D.t0 + DAY);
}
function alertBanner(country) {
  return alertsNow(country).map(x => `<div class="ban on alert" role="alert">⚠️ <b>Official warning: ${esc((x.en || x).source)}</b><br><b>${esc((x.en || x).title)}</b><br>${esc((x.en || x).text)}<br><span class="note">Issued ${fmtDate(Date.parse(x.issued + "T12:00:00+04:00"))}. Follow the official bulletin for updates.</span></div>`).join("");
}
function banBanner(country) {
  const out = [];
  seasonsFor(country).forEach(s => {
    const st = seasonStatus(s);
    if (s.type === "ban" && st.active) out.push(`<div class="ban on">⛔ <b>${esc(s.fish)}: ban in force now</b> — ends in ${st.daysLeft} days (${fmtDate(st.en)}).<br><span class="note">${esc(s.rule)}</span></div>`);
    else if (s.type === "ban" && st.daysTo > 0 && st.daysTo <= 30) out.push(`<div class="ban soon">⏳ <b>${st.daysTo} days</b> until the ban on ${esc(s.fish)} (starts ${fmtDate(st.st)}).</div>`);
    else if (s.type === "open" && st.active) out.push(`<div class="ban soon">✅ ${esc(s.fish)} season is open — ${st.daysLeft} days left.</div>`);
  });
  return out.join("");
}
function nowHour(d) {
  if (d.i === 0) { const n = Date.now(); return d.hours.find(h => n >= h.t && n < h.t + HOUR) || d.hours[0]; }
  return d.hours.find(h => new Date(h.t).getHours() === 7) || d.hours[0];
}
function arrow(deg, from) { // from=true: اتجاه الريح (من) — السهم يشير لوين رايح
  if (deg == null) return "";
  const r = from ? deg + 180 : deg;
  return `<span class="arrow" style="transform:rotate(${r}deg)">⬆</span>`;
}
// الأيام الخمسة الجاية تحت حكم اليوم، عشان اللي سفرته أيام ما يضيع عنها
window.openDays = () => setTab("days");
window.openDay = i => { S.dayIdx = i; track("strip-day"); setTab("today"); window.scrollTo(0, 0); };
function nextDays() {
  const ds = S.data.days.slice(1, 6); if (ds.length < 2) return "";
  const mx = (d, k) => { const v = d.hours.map(h => h[k]).filter(x => x != null); return v.length ? Math.max(...v) : null; };
  return `<div class="card fade" id="nextDays"><h3>Coming days <button class="unitbtn" onclick="openDays()">All 16 days</button></h3><div class="nd">${ds.map(d => {
    const sh = shoreOf(d), lv = sh ? sh.level : d.verdict.level;
    const w = mx(d, "wind"), v = mx(d, "wave");
    return `<button onclick="openDay(${d.i})"><b>${new Date(d.t0).toLocaleDateString(LOC, { weekday: "short" })}</b><i style="background:${{ g: "var(--green)", y: "var(--yellow)", r: "var(--red)", x: "var(--grey)" }[lv]}"></i><span>${w == null ? "—" : SR(w)}<small> ${SU()}</small></span><span>${v == null ? "—" : r1(v)}<small> m</small></span></button>`; }).join("")}</div>
    <div class="note" style="font-size:12px;margin-top:8px">Highest wind and waves of the day. Tap a day for details.</div></div>`;
}
// الوقت بين موجات السويل، وما له معنى إذا السويل شبه معدوم
const swT = h => h.swellper != null && h.swell >= 0.1 ? Math.round(h.swellper) : null;
function renderDay() {
  const D = S.data.days[S.dayIdx] || S.data.days[0];
  const h = nowHour(D), V = D.verdict, A = D.astro, far = D.tier.c === "o" || D.tier.c === "x";
  const title = D.i === 0 ? "Today" : D.i === 1 ? "Tomorrow" : fmtDay(D.t0);
  const vt = { g: "g", y: "y", r: "r", x: "x" }[V.level];
  const nextT = S.data.tides.filter(x => x.t > (D.i === 0 ? Date.now() : D.t0)).slice(0, 2);
  const tileVal = (v, u, dig = 0) => v == null ? `<span class="note">—</span>` : `${dig ? r1(v) : Math.round(v)}<small>${u}</small>`;
  const dmax = k => { const v = D.hours.map(x => x[k]).filter(x => x != null); return v.length ? Math.max(...v) : null; };
  const davg = k => { const v = D.hours.map(x => x[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const lbl = D.i === 0 ? "Now" : far ? "Day maximum" : "At 7 AM";
  let html = alertBanner(S.loc.country) + langHint() + iosHint() + banBanner(S.loc.country) + modeBar();
  if (S.data.met) html += `<div class="card fade" id="metNote" style="font-size:13px;line-height:1.6">ℹ️ Weather is now from the backup source (<a href="https://api.met.no/" target="_blank" rel="noopener" style="color:var(--teal)">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" style="color:var(--teal)">CC BY 4.0</a>, processed). Gusts are estimated, and the forecast covers up to ${S.data.days.length} days.</div>`;
  if (S.dayIdx > 0) html += `<button class="btn ghost" id="backToday" style="margin-bottom:10px">← Back to today</button>`;
  const C = far ? null : castOf(D, S.loc, S.data.tides), shore = MODE() === "shore" && C;
  if (MODE() === "shore" && !C) html += `<div class="card fade" id="noShore" style="font-size:14px;line-height:1.6">🏖️ The shore verdict ${far ? "is only for the first 5 days" : "does not cover this place or time"}, so this is the general sea verdict.</div>`;
  if (shore) html += `<div class="verdict ${C.level} fade" id="shoreCard"><span class="tier">${D.tier.label}</span>
    <div class="q">${title} • ${fmtDate(D.t0)} — Fishing from shore</div>
    <div class="ans">${C.ans}</div>
    ${C.wins.length ? `<div class="wins"><span>Best times:</span>${C.wins.map(b => `<b>${fmtT(b.from)} – ${fmtT(b.to)}${b.hi ? " • around high tide" : ""}</b>`).join("")}</div>` : ""}
    <div class="why">${shoreWhy(C)}</div>
    ${D.i === 0 && nextT.length ? `<div class="why" style="margin-top:4px">${nextT[0].hi ? "⬆️ Water is rising now (flood)" : "⬇️ Water is falling now (ebb)"} — ${nextT[0].hi ? "high tide" : "low tide"} at ${fmtT(nextT[0].t)}</div>` : ""}
    ${C.warn ? `<div class="why" style="margin-top:8px">⚠️ ${C.warn}</div>` : ""}
    ${V.note ? `<div class="why" style="margin-top:8px;font-size:13px;opacity:.9">💡 ${esc(V.note)}</div>` : ""}</div>`;
  else html += `<div class="verdict ${vt} fade"><span class="tier">${D.tier.label}</span>
    <div class="q">${title} • ${fmtDate(D.t0)} — ${far ? "General trend" : "Should I go out?"}${V.span ? `<br><b style="font-size:13px">⏱️ ${V.span}</b>` : ""}</div>
    <div class="ans">${V.ans}</div>${V.launch ? `<div class="launch"><span class="${V.launch.harbor.l}">⚓ By boat from the harbour: <b>${V.launch.harbor.t}</b></span><span class="${V.launch.beach.l}">🏖️ Launching from the beach: <b>${V.launch.beach.t}</b></span></div>` : ""}<div class="why">${esc(V.why)}</div>
    ${V.note ? `<div class="why" style="margin-top:8px;font-size:13px;opacity:.9">💡 ${esc(V.note)}</div>` : ""}${V.launch || V.level !== "x" ? `<div class="why" style="margin-top:6px;font-size:12px;opacity:.7">The verdict is for small boats up to 27 ft. Bigger boats can handle more.</div><button class="btn ghost" id="rulesBtn" style="margin-top:10px;padding:9px;font-size:14px">📏 How does Tayyar decide?</button>` : ""}</div>`;
  if (!far) {
    if (D.i === 0) html += nextDays();
  html += `<div class="card fade" id="actCard"><h3>Fish activity index <span class="note">${lbl}</span></h3><div class="gauge">
      <div class="ring" style="--p:${h.score * 10}"><div>${h.score}<small>of 10</small></div></div>
      <div><div class="note" style="margin-bottom:4px">${shore ? "Fish most active" : D.i === 0 ? "Best times today" : "Best times this day"}:</div>
      ${D.best.map(b => `<span class="pill">${fmtT(b.from)} – ${fmtT(b.to)} • ${b.max}</span>`).join("")}</div></div></div>`;
  }
  if (C && !shore) html += `<div class="card fade" id="castCard"><h3>🎣 Shore casting <span class="castv ${C.level}">${C.ans}</span></h3>
    ${C.wins.length ? `<div class="note" style="margin-bottom:4px">Best times:</div>${C.wins.map(b => `<span class="pill">${fmtT(b.from)} – ${fmtT(b.to)}${b.hi ? " • around high tide" : ""}</span>`).join("")}` : ""}
    <div class="row"><span>💨 Wind at ${fmtH(C.t)}</span><span>${SR(C.wind)} ${SU()} <span class="m">${C.sd}</span></span></div>
    <div class="row"><span>🌊 Waves</span><span>${r1(C.wave)} m</span></div>
    ${C.warn ? `<div style="margin-top:8px;font-size:14px;line-height:1.6">⚠️ ${C.warn}</div>` : ""}</div>`;
  const tmax = dmax("temp"), tmin = (() => { const v = D.hours.map(x => x.temp).filter(x => x != null); return v.length ? Math.min(...v) : null; })();
  const dayCode = (() => { const v = D.hours.filter(x => { const hh = new Date(x.t).getHours(); return hh >= 8 && hh <= 17; }).map(x => x.code).filter(x => x != null); return v.length ? Math.max(...v.filter(c => c < 95).concat(v.some(c => c >= 95) ? [95] : [])) : null; })();
  const W0 = far ? wxInfo(dayCode, D.t0 + 12 * HOUR) : wxInfo(h.code, h.t), rainMax = dmax("rain");
  html += `<div class="card fade" style="display:flex;align-items:center;gap:14px">
    <div style="font-size:52px;line-height:1">${W0.i}</div>
    <div style="flex:1"><div class="note">Weather • ${far ? "whole day" : lbl}</div>
      <div style="font-size:30px;font-weight:800">${far ? (tmax != null ? Math.round(tmax) + "°" : "-") : (h.temp != null ? Math.round(h.temp) + "°" : "-")} <span style="font-size:16px;font-weight:500">${W0.d}</span></div>
      <div class="note">${tmax != null ? `High ${Math.round(tmax)}° • Low ${Math.round(tmin)}°` : ""}${!far && h.feels != null ? ` • Feels like ${Math.round(h.feels)}°` : ""}</div>
      <div class="note">${!far && h.hum != null ? `💧 Humidity ${Math.round(h.hum)}%` : ""}${rainMax != null && rainMax >= 20 ? ` • 🌧️ Chance of rain ${Math.round(rainMax)}%` : ""}${!far && h.vis != null ? ` • 👁️ Visibility ${h.vis >= 10000 ? "10+" : r1(h.vis / 1000)} km (${visDesc(h.vis)})` : ""}</div></div></div>`;
  const H = far ? { wind: dmax("wind"), gust: dmax("gust"), wave: dmax("wave"), swell: dmax("swell"), cur: davg("cur"), sst: davg("sst"), press: davg("press"), wdir: h.wdir, cdir: h.cdir } : h;
  html += `<div class="card fade"><h3>Readings <span class="note">${far ? "approximate for the day" : lbl}</span><button class="unitbtn" onclick="toggleSpd()">${KMH() ? "km/h ⇄ kn" : "kn ⇄ km/h"}</button></h3><div class="grid">
    <div class="tile"><div class="k">💨 Wind</div><div class="v">${tileVal(SV(H.wind), SU())}</div><div class="d">${H.wdir != null ? arrow(H.wdir, true) + " from the " + dirName(H.wdir) : ""}</div></div>
    <div class="tile"><div class="k">🌬️ Gusts</div><div class="v">${tileVal(SV(H.gust), SU())}</div><div class="d">${H.gust > 22 ? "Strong — be careful" : S.data.met && H.gust != null ? "Estimated" : ""}</div></div>
    <div class="tile"><div class="k">🌊 Waves</div><div class="v">${tileVal(H.wave, "m", 1)}</div><div class="d">${!far && h.waveper ? "every " + Math.round(h.waveper) + " seconds" : ""}</div></div>
    <div class="tile"><div class="k">〰️ Swell</div><div class="v">${tileVal(H.swell, "m", 1)}</div><div class="d">${!far && h.swelldir != null ? "from the " + dirName(h.swelldir) : ""}${!far && swT(h) ? "<br>every " + swT(h) + " seconds" : ""}</div></div>
    <div class="tile" style="grid-column:span 2;background:linear-gradient(135deg,#0f4a5c,#123a60)"><div class="k">🧭 Current</div>
      <div class="v">${H.cur == null ? `<span class="note">Not available for this day</span>` : `${SC(H.cur)}<small>${SU()}</small> <span style="font-size:15px;margin-left:8px">${curDesc(H.cur)}</span>`}</div>
      <div class="d">${H.cdir != null && H.cur != null ? arrow(H.cdir, false) + " towards the " + dirName(H.cdir) : ""}${!far && h.cur != null && h.wind != null && h.cur > 0.8 && h.wind > 14 ? " • ⚠️ The boat will drift fast and the line will slant" : ""}</div>${H.cur != null ? `<div class="note" style="font-size:12px;margin-top:4px">An estimate. It can be stronger near the coast.</div>` : ""}</div>
    <div class="tile"><div class="k">🌡️ Water temp.</div><div class="v">${tileVal(H.sst, "°C", 1)}</div></div>
    <div class="tile"><div class="k">📉 Pressure</div><div class="v">${tileVal(H.press, "hPa")}</div><div class="d">${!far && h.dp3 != null ? (h.dp3 < -0.5 ? "falling ↓" : h.dp3 > 0.5 ? "rising ↑" : "steady") : ""}</div></div>
  </div></div>`;
  if (!far) {
    html += `<div class="card fade" id="tideCard"><h3>Tide and current <span class="note">${D.tides.length ? "" : "not available"}</span></h3>${chartSVG(D)}
      <div class="legend"><span style="--c:var(--teal)">Sea level</span><span style="--c:var(--sand)">Current speed</span></div>
      ${D.tides.map(x => `<div class="row"><span>${x.hi ? "⬆️ High tide" : "⬇️ Low tide"}</span><span>${fmtT(x.t)} <span class="m">(${x.v >= 0 ? "+" : ""}${x.v.toFixed(2)} m vs average)</span></span></div>`).join("")}
      ${D.i === 0 && nextT.length ? `<p class="note" style="margin:8px 0 0"><b style="color:var(--teal)">${nextT[0].hi ? "⬆️ Water is rising now (flood)" : "⬇️ Water is falling now (ebb)"}</b> — ${nextT[0].hi ? "high tide" : "low tide"} at ${fmtT(nextT[0].t)}</p>` : ""}
      <p class="note" style="margin:6px 0 0">The number is the sea height compared with its average level: positive is high water, negative is low water. Fishing is best at mid-flood and mid-ebb, when the water is moving.</p></div>`;
    if (shore) html += `<div class="card fade" id="boatCard"><h3>🚤 If you go by boat <span class="castv ${vt}">${V.ans}</span></h3>${V.launch ? `<div class="row"><span>⚓ From the harbour</span><b>${V.launch.harbor.t}</b></div><div class="row"><span>🏖️ Launching from the beach</span><b>${V.launch.beach.t}</b></div>` : ""}<div style="font-size:14px;line-height:1.6;margin-top:6px">${esc(V.why)}</div></div>`;
    html += `<div class="card fade"><h3>Hour by hour</h3><div class="hours" id="hours">${D.hours.map(x => {
      const isNow = D.i === 0 && Date.now() >= x.t && Date.now() < x.t + HOUR;
      return `<div class="hr ${isNow ? "now" : ""}"><span>${fmtH(x.t)}</span><div class="bar"><i style="height:${Math.max(4, x.score * 4.6)}px"></i></div><b>${x.score}</b><span>${wxInfo(x.code, x.t).i} ${x.temp != null ? Math.round(x.temp) + "°" : ""}</span><br><span class="note">${x.wind != null ? SR(x.wind) + (KMH() ? "km/h" : "kn") : ""}</span><br><span class="note">${x.wave != null ? r1(x.wave) + "m" : ""}</span>${swT(x) ? `<br><span class="note">〰️${swT(x)}s</span>` : ""}</div>`;
    }).join("")}</div>${D.hours.some(swT) ? `<div class="note" style="font-size:12px;margin-top:8px">〰️ Time between swell waves, in seconds.</div>` : ""}</div>`;
  }
  html += astroCard(A);
  html += `<a href="https://instagram.com/alsubhi_ismail" target="_blank" rel="noopener" class="card fade" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;background:linear-gradient(135deg,#3b1f5c,#7a1f4f 55%,#b8571f)"><span style="font-size:34px">🎣</span><span style="flex:1"><b style="font-size:17px">Ismail Al Subhi</b> <span style="font-size:13px;opacity:.9"><bdi dir="ltr">@alsubhi_ismail</bdi></span><br><span style="font-size:13px;opacity:.95">Learn fishing from zero to pro — follow me on Instagram</span></span><span style="font-size:20px">›</span></a>
    <a href="https://youtube.com/@ismaialsubhi" target="_blank" rel="noopener" class="card fade" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;background:linear-gradient(135deg,#5c0f14,#b3141f)"><span style="font-size:32px">▶️</span><span style="flex:1"><b style="font-size:16px">Subscribe on YouTube</b><br><span style="font-size:13px;opacity:.92">Full “From Zero to Pro” episodes (Arabic)</span></span><span style="font-size:20px">›</span></a>
    <a href="https://alsubhiismail.github.io/samak/" target="_blank" rel="noopener" class="card fade" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span style="font-size:30px">📸</span><span style="flex:1"><b>“Saydati” app</b><br><span class="note">Photograph your catch to get its name and details (Arabic)</span></span><span style="font-size:20px">›</span></a>`;
  html += `<p class="note" style="text-align:center">Last update: ${fmtDate(S.data.ts)} ${fmtT(S.data.ts)}${S.offline ? " • 📴 Offline — last saved data" : ""}<br>Tayyar app — by Ismail Al Subhi<br>Source: Open-Meteo / Copernicus • Readings are for guidance and do not replace official bulletins</p>`;
  view.innerHTML = html;
  if (shore && $("#tideCard") && $("#actCard")) $("#actCard").after($("#tideCard"));
  const hx = $("#iosHint button"); if (hx) hx.onclick = () => { store.set("hintOff", true); $("#iosHint").remove(); };
  if ($("#langHint")) { $("#langGo").onclick = () => setLang("en"); $("#langX").onclick = () => { store.set("langHint", true); $("#langHint").remove(); }; }
  const rb = $("#rulesBtn"); if (rb) rb.onclick = rulesSheet;
  const bt = $("#backToday"); if (bt) bt.onclick = () => { S.dayIdx = 0; render(); };
  const hr = $("#hours .now"), hc = $("#hours"); if (hr && hc) hc.scrollLeft = hr.offsetLeft - hc.clientWidth / 2 + hr.clientWidth / 2;
}
function astroCard(A) {
  const win = (t, m) => `${fmtT(t - m * 60e3)} – ${fmtT(t + m * 60e3)}`;
  return `<div class="card fade"><h3>Moon and solunar <span class="note">${A.moon.emoji} ${A.moon.name}</span></h3>
    <div class="row"><span>Moon illumination</span><span>${Math.round(A.moon.illum * 100)}% <span class="m">• effect: ${A.moon.strength}</span></span></div>
    <div class="row"><span>🌅 Sunrise / 🌇 Sunset</span><span>${A.sunrise ? fmtT(A.sunrise) : "-"} / ${A.sunset ? fmtT(A.sunset) : "-"}</span></div>
    <div class="row"><span>🌙 Moonrise / moonset</span><span>${A.moonrise ? fmtT(A.moonrise) : "-"} / ${A.moonset ? fmtT(A.moonset) : "-"}</span></div>
    ${A.majors.filter(t => t >= 0).sort((a, b) => a - b).filter(t => true).map(t => `<div class="row"><span>⭐ Major period</span><span>${win(t, 60)}</span></div>`).join("")}
    ${A.minors.sort((a, b) => a - b).map(t => `<div class="row"><span>✨ Minor period</span><span>${win(t, 30)}</span></div>`).join("")}
    <p class="note" style="margin:8px 0 0">Major periods are when the moon is directly above or below us; minor periods are at moonrise and moonset. Fish are more active then.</p></div>`;
}
function chartSVG(D) {
  const W = 600, Hh = 150, P = 18;
  const hs = D.hours;
  const sl = hs.map(h => h.sl).filter(v => v != null), cu = hs.map(h => h.cur).filter(v => v != null);
  if (!sl.length && !cu.length) return `<p class="note">No tide data for this day.</p>`;
  const x = t => P + (W - 2 * P) * (t - D.t0) / DAY;
  const mk = (k, lo, hi) => hs.filter(h => h[k] != null).map((h, i) => `${i ? "L" : "M"}${x(h.t + HOUR / 2).toFixed(1)},${(Hh - P - (Hh - 2 * P) * ((h[k] - lo) / ((hi - lo) || 1))).toFixed(1)}`).join(" ");
  const smin = Math.min(...sl), smax = Math.max(...sl), cmax = Math.max(1, ...cu);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none">`;
  [0, 6, 12, 18, 24].forEach(hh => { const xx = x(D.t0 + hh * HOUR); s += `<line x1="${xx}" x2="${xx}" y1="${P}" y2="${Hh - P}" stroke="rgba(143,176,207,.15)"/><text x="${xx}" y="${Hh - 3}" fill="#8fb0cf" font-size="11" text-anchor="middle">${hh}</text>`; });
  if (cu.length) s += `<path d="${mk("cur", 0, cmax)}" fill="none" stroke="#f4d58d" stroke-width="2" stroke-dasharray="5 4"/>`;
  if (sl.length) s += `<path d="${mk("sl", smin, smax)}" fill="none" stroke="#19d3c5" stroke-width="3" stroke-linecap="round"/>`;
  D.tides.forEach(t => { const yy = Hh - P - (Hh - 2 * P) * ((t.v - smin) / ((smax - smin) || 1)); s += `<circle cx="${x(t.t)}" cy="${yy}" r="5" fill="${t.hi ? "#19d3c5" : "#05182b"}" stroke="#19d3c5" stroke-width="2"/>`; });
  if (D.i === 0) { const xx = x(Date.now()); s += `<line x1="${xx}" x2="${xx}" y1="${P - 6}" y2="${Hh - P}" stroke="#ff4d5e" stroke-width="2"/>`; }
  return s + `</svg>`;
}
function renderDays() {
  view.innerHTML = `<p class="note" style="margin:0 0 10px">Tap any day for details. The badge shows how reliable the forecast is.</p>` +
    S.data.days.map(d => {
      const sh = shoreOf(d), col = { g: "var(--green)", y: "var(--yellow)", r: "var(--red)", x: "var(--grey)" }[sh ? sh.level : d.verdict.level];
      const far = d.tier.c === "o" || d.tier.c === "x";
      const ws = d.hours.map(h => h.wind).filter(v => v != null), wv = d.hours.map(h => h.wave).filter(v => v != null);
      return `<button class="day fade" data-i="${d.i}"><div class="dt"><b>${d.i === 0 ? "Today" : d.i === 1 ? "Tomorrow" : fmtDay(d.t0)}</b><span>${fmtDate(d.t0)}</span></div>
        <span class="dot" style="background:${col}"></span>
        <div class="mid"><b>${sh ? "🏖️ " + sh.ans : esc(d.verdict.ans)}</b><br>${(() => { const tt = d.hours.map(h => h.temp).filter(v => v != null); const cc = d.hours.filter(h => { const hh = new Date(h.t).getHours(); return hh >= 8 && hh <= 17; }).map(h => h.code).filter(v => v != null); return (cc.length ? wxInfo(Math.max(...cc), d.t0 + 12 * HOUR).i + " " : "") + (tt.length ? Math.round(Math.max(...tt)) + "°/" + Math.round(Math.min(...tt)) + "° • " : ""); })()}wind up to ${ws.length ? SR(Math.max(...ws)) : "-"} ${SU()}${wv.length ? ` • waves ${r1(Math.max(...wv))} m` : ""} • ${d.astro.moon.emoji}
        ${!far && d.best[0] ? `<br>Best time ${fmtT(sh && sh.wins[0] ? sh.wins[0].from : d.best[0].from)}` : ""}</div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px">${far ? "" : `<span class="score">${d.maxScore}</span>`}<span class="badge b-${d.tier.c}">${d.tier.label}</span></div></button>`;
    }).join("") + `<p class="note" style="text-align:center;margin-top:12px">Beyond 16 days: use <b>Plan 🌙</b> for moon data and the best days on any date.</p>`;
  view.querySelectorAll(".day").forEach(b => b.onclick = () => { S.dayIdx = +b.dataset.i; setTab("today"); });
}
// ---------- حاسبة الجيج ----------
const JIGS = [20, 30, 40, 60, 80, 100, 120, 150, 180, 200, 250, 300, 350, 400];
function jigCalc(depth, cur, wind) {
  const drift = (cur || 0) + 0.03 * (wind || 0);
  const g = depth * (0.8 + 0.6 * drift);
  const w = JIGS.reduce((a, b) => Math.abs(b - g) < Math.abs(a - g) ? b : a);
  let style, shape;
  if (drift < 0.6) { style = "Slow jigging"; shape = "Wide, short jig that flutters as it falls"; }
  else if (drift < 1.2) { style = "Medium — between slow and fast"; shape = "Medium-length jig"; }
  else { style = "Fast jigging"; shape = "Long, slim jig that cuts the current and sinks fast"; }
  return { w, drift, style, shape };
}
function renderJig() {
  const opts = S.data.hours.filter(h => h.t >= Date.now() - HOUR && h.t < Date.now() + 2 * DAY);
  const depth = store.get("depth", 80);
  view.innerHTML = `<div class="card fade"><h3>Which jig weight?</h3>
    <label class="field"><span>Depth (metres) ${store.get("depthFromMap", false) ? "• 🗺️ from the depth map" : ""}</span><input id="jd" type="number" inputmode="numeric" min="5" max="500" value="${depth}"></label>
    <label class="field"><span>Time</span><select id="jt">${opts.map((h, i) => `<option value="${h.t}">${i === 0 ? "Now" : fmtDay(h.t) + " " + fmtT(h.t)}</option>`).join("")}</select></label>
    <div id="jr"></div></div>
    <p class="note">The calculation combines depth, current speed and boat drift from the wind. Numbers are approximate — go one step lighter or heavier depending on how well you feel the bottom.</p>`;
  const calc = () => {
    const d = +$("#jd").value || 0; store.set("depth", d); store.set("depthFromMap", false);
    const h = S.data.hours.find(x => x.t === +$("#jt").value) || opts[0];
    if (!d) return $("#jr").innerHTML = "";
    const r = jigCalc(d, h.cur, h.wind);
    $("#jr").innerHTML = `<div class="big">${r.w} g</div>
      <div class="row"><span>Style</span><span>${r.style}</span></div>
      <div class="row"><span>Jig shape</span><span style="max-width:60%;text-align:right">${r.shape}</span></div>
      <div class="row"><span>Current</span><span>${h.cur == null ? "not available" : SC(h.cur) + " " + SU() + " • " + curDesc(h.cur)}</span></div>
      <div class="row"><span>Wind</span><span>${h.wind == null ? "-" : SR(h.wind) + " " + SU() + " from the " + dirName(h.wdir)}</span></div>
      ${r.drift > 1.5 ? `<div class="ban soon" style="margin-top:10px">⚠️ Strong drift — the line will slant a lot. Go one step heavier, or use the engine gently against the drift to bring the line back to vertical.</div>` : ""}`;
  };
  $("#jd").oninput = calc; $("#jt").onchange = calc; calc();
}
// ---------- المواسم ----------
let seasonCountry = null;
function renderSeasons() {
  const C = window.TAYAR_COUNTRIES;
  seasonCountry = seasonCountry || (S.loc && S.loc.country) || "OM";
  const list = seasonsFor(seasonCountry);
  view.innerHTML = `<div class="cty">${C.map(c => `<button data-c="${c.code}" class="${c.code === seasonCountry ? "on" : ""}">${c.flag} ${N(c.name)}</button>`).join("")}</div>` +
    (list.length ? list.map(s => {
      const st = seasonStatus(s);
      const badge = s.type === "ban" ? (st.active ? `<span class="badge" style="background:rgba(255,77,94,.2);color:var(--red)">⛔ In force now • ${st.daysLeft} days left</span>` : `<span class="badge b-y">Starts in ${st.daysTo} days</span>`)
        : (st.active ? `<span class="badge b-g">✅ Open now • ${st.daysLeft} days left</span>` : `<span class="badge b-x">Opens in ${st.daysTo} days</span>`);
      return `<div class="card fade"><h3><span style="color:var(--txt);font-size:17px">${s.type === "ban" ? "⛔ Ban:" : "🎣 Season:"} ${esc(s.fish)}</span></h3>${badge}
        <div class="row"><span>From</span><span>${fmtDate(st.st)}</span></div><div class="row"><span>To</span><span>${fmtDate(st.en)}</span></div>
        <p style="margin:8px 0;line-height:1.7">${esc(s.rule)}</p>${s.min ? `<p class="note" style="margin:0 0 6px">📏 ${esc(s.min)}</p>` : ""}
        <p class="note" style="margin:0">${s.verified ? "📜" : "⚠️"} ${esc(s.source)}</p></div>`;
    }).join("") : `<div class="card"><p class="note">No rules added for this country yet. Check with the local authority.</p></div>`) +
    `<p class="note" style="text-align:center">Season data last updated: ${window.TAYAR_SEASONS.updated}<br>Rules change — check with the official authority in your country before fishing.</p>`;
  view.querySelectorAll(".cty button").forEach(b => b.onclick = () => { seasonCountry = b.dataset.c; renderSeasons(); });
}
// ---------- التخطيط (فلكي لأي تاريخ) ----------
function renderPlan() {
  const def = store.get("planDate", null) || new Date(Date.now() + 20 * DAY).toISOString().slice(0, 10);
  view.innerHTML = `<div class="card fade"><h3>Plan your trip for any date</h3>
    <label class="field"><span>Date</span><input id="pd" type="date" value="${def}"></label><div id="pr"></div></div>
    <p class="note">Moon and sun data are accurate for any date, even a year ahead. Wind and wave forecasts appear when the day is within 16 days.</p>`;
  const go = () => {
    const v = $("#pd").value; if (!v) return; store.set("planDate", v);
    const [y, m, d] = v.split("-").map(Number), t0 = new Date(y, m - 1, d).getTime();
    const A = astroDay(t0, S.loc.lat, S.loc.lng);
    const idx = S.data ? S.data.days.findIndex(x => x.t0 === t0) : -1;
    const bans = seasonsFor(S.loc.country).filter(s => seasonStatus(s, t0 + DAY / 2).active);
    $("#pr").innerHTML = `<div style="text-align:center;font-size:60px">${A.moon.emoji}</div>
      <div style="text-align:center;font-size:20px;font-weight:800">${fmtDay(t0)} ${fmtDate(t0)}</div>
      <div style="text-align:center" class="note">${A.moon.name} • moon effect: ${A.moon.strength}</div>
      ${bans.map(s => `<div class="ban ${s.type === "ban" ? "on" : "soon"}" style="margin-top:10px">${s.type === "ban" ? "⛔ Ban on this date:" : "✅ Open season on this date:"} ${esc(s.fish)}</div>`).join("")}
      ${idx >= 0 ? `<button class="btn" id="gofc" style="margin-top:10px">See the wind and wave forecast for this day</button>` : ""}
      ${astroCard(A)}`;
    const g = $("#gofc"); if (g) g.onclick = () => { S.dayIdx = idx; setTab("today"); };
  };
  $("#pd").onchange = go; go();
}


// ---------- خريطة الأعماق ----------
const NOAA = "https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_global_mosaic/ImageServer";
const GEBCO = "https://wms.gebco.net/2026/mapserv";
const CONTOURS = [10, 20, 50, 100, 200, 500, 1000];
let DM = null, DG = null, dTimer = null, dReq = 0, dMarker = null, dFB = null;
function depthFallback(on) {
  if (!DM) return;
  if (on && !dFB) { dFB = L.tileLayer.wms(GEBCO, { layers: "GEBCO_2026", format: "image/png", version: "1.3.0", transparent: false, maxZoom: 14 }).addTo(DM); dFB.bringToBack(); }
  if (!on && dFB) { DM.removeLayer(dFB); dFB = null; }
}
function depthClass(d) {
  if (d == null) return "";
  if (d < 0) return "Land";
  if (d < 15) return "Shallow — good for casting from shore or boat";
  if (d < 40) return "Medium — good for casting and light jigging";
  if (d < 160) return "🎣 Jigging depth — excellent for jigging";
  if (d < 400) return "Deep — heavy jigs";
  return "Very deep";
}
function renderDepth() {
  const hdr = document.querySelector("header.top").getBoundingClientRect().height;
  document.documentElement.style.setProperty("--hdr", hdr + "px");
  const rng = store.get("dRange", [60, 150]);
  view.innerHTML = `<div id="dmap"></div>
    <div class="dpanel dtop"><div class="drow"><b style="white-space:nowrap">🎣 Fishing depth</b><span id="dlab" style="color:var(--sand);font-weight:800;white-space:nowrap">${rng[0]}–${rng[1]} m</span></div>
      <div class="drow"><span class="note">from</span><input type="range" id="dmin" min="5" max="400" step="5" value="${rng[0]}"><span class="note">to</span><input type="range" id="dmax" min="10" max="600" step="5" value="${rng[1]}"></div>
      <div class="dlegend"><span><i style="background:#2fc4a3"></i>Your depth</span><span><i style="background:#ff7a00"></i>Its limits</span><span><i style="background:linear-gradient(90deg,#cdeeff,#55a4e4,#183f74)"></i>shallow → deep</span><span id="dstat"></span></div></div>
    <button class="dfab" id="dsr" style="bottom:calc(206px + var(--safe-b));background:#fff;color:#05182b;font-size:20px">🔍</button>
    <button class="dfab" id="dwp" style="bottom:calc(146px + var(--safe-b));background:#f4d58d">⭐</button>
    <button class="dfab" id="dme" style="bottom:calc(86px + var(--safe-b))">📍</button>
    <div class="dpanel dbot hidden" id="dinfo"></div>`;
  $("#dmin").oninput = $("#dmax").oninput = e => {
    let a = +$("#dmin").value, b = +$("#dmax").value; if (a >= b) { if (e.target.id === "dmin") { a = b - 5; $("#dmin").value = a; } else { b = a + 5; $("#dmax").value = b; } }
    store.set("dRange", [a, b]); $("#dlab").textContent = `${a}–${b} m`; paintDepth();
  };
  $("#dsr").onclick = () => {
    const sb = searchBox("dq", o => { closeSheet(); track("coords-go"); DM.setView([o.lat, o.lng], Math.max(DM.getZoom(), 11)); depthAt(o.lat, o.lng); }, null, () => DM);
    openSheet(`<h2>🔍 Go to a place</h2>${sb.html}<p class="note">All formats from a GPS or fishfinder are accepted, such as:<br><bdi dir="ltr">23.8512, 57.9534</bdi><br><bdi dir="ltr">23°51.07'N 57°57.20'E</bdi><br><bdi dir="ltr">23°51'04"N 57°57'12"E</bdi></p>`);
    sb.bind(); setTimeout(() => $("#dq") && $("#dq").focus(), 300);
  };
  $("#dme").onclick = () => {
    if (!navigator.geolocation) return toast("This device does not support location");
    navigator.geolocation.getCurrentPosition(p => { DM.setView([p.coords.latitude, p.coords.longitude], 11); depthAt(p.coords.latitude, p.coords.longitude); },
      () => toast("Please allow the app to use your location"), { enableHighAccuracy: true, timeout: 12000 });
  };
  const go = () => {
    if (!window.L) return setTimeout(go, 300);
    if (DM) { DM.remove(); DM = null; } dFB = null; DG = null;
    const c = S.loc ? [S.loc.lat, S.loc.lng] : [23.6, 58.6];
    DM = L.map("dmap", { zoomControl: false, attributionControl: true, minZoom: 5, maxZoom: 14 }).setView(c, 9);
    DM.attributionControl.setPrefix(false); DM.attributionControl.addAttribution("Depth data: GEBCO / SRTM15+");
    // أسماء الأماكن بالعربي من قائمة المواقع
    window.TAYAR_COUNTRIES.forEach(cn => cn.regions.forEach(r => r.spots.forEach(sp => {
      L.marker([sp[1], sp[2]], { interactive: false, keyboard: false, icon: L.divIcon({ className: "dplace", html: `<span>${N(sp[0])}</span>`, iconSize: null }) }).addTo(DM);
    })));
    DM.on("moveend", () => { clearTimeout(dTimer); dTimer = setTimeout(loadDepthGrid, 350); });
    DM.on("click", e => depthAt(e.latlng.lat, e.latlng.lng));
    drawWpts(); $("#dwp").onclick = openWpts;
    loadDepthGrid();
  };
  go();
}
function dLoader(msg, retry) {
  let el = document.getElementById("dload");
  if (!msg) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("div"); el.id = "dload"; document.getElementById("view").appendChild(el); }
  el.innerHTML = `<div class="spin" style="${retry ? "display:none" : ""}"></div><div>${msg}</div>${retry ? `<button class="btn" id="dretry" style="margin-top:10px;width:auto;padding:10px 18px">Try again</button>` : ""}`;
  if (retry) $("#dretry").onclick = () => { dLoader(null); loadDepthGrid(); };
}
const DBASE = /\/t24\//.test(location.pathname) ? "../d/" : "d/";
// ---------- بيانات الأعماق المحلية (GEBCO / SRTM15+ — مربعات 1° محفوظة مع التطبيق) ----------
const DT = {}; let DIDX = null;
function dIndex() { if (!DIDX) DIDX = fetch(DBASE + "index.json").then(r => { if (!r.ok) throw 0; return r.json(); }).then(x => new Set(x)).catch(() => { DIDX = null; return null; }); return DIDX; }
function dTile(la, lo) {
  const k = la + "_" + lo;
  if (!(k in DT)) DT[k] = (async () => {
    const idx = await dIndex(); if (!idx) throw new Error("noidx");
    if (!idx.has(k)) return null; // يابسة بالكامل
    const r = await fetch(DBASE + k + ".bin.gz"); if (!r.ok) throw new Error(r.status);
    const buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    return new Int16Array(buf);
  })().catch(e => { delete DT[k]; throw e; });
  return DT[k];
}
const DIN = (la, lo) => la >= 12 && la < 30 && lo >= 32 && lo < 62;
function dSampler(T) {
  const px = (i, j) => { const la = 89 - Math.floor(i / 240), lo = Math.floor(j / 240) - 180, t = T[la + "_" + lo]; if (t === undefined) return NaN; if (t === null) return 50; return t[(i % 240) * 240 + (j % 240)]; };
  return (lat, lng) => {
    const gi = (90 - lat) * 240 - 0.5, gj = (lng + 180) * 240 - 0.5, i = Math.floor(gi), j = Math.floor(gj), fi = gi - i, fj = gj - j;
    const a = px(i, j), b = px(i, j + 1), c = px(i + 1, j), d = px(i + 1, j + 1);
    if ([a, b, c, d].some(isNaN)) return isNaN(a) ? NaN : a;
    return (a * (1 - fj) + b * fj) * (1 - fi) + (c * (1 - fj) + d * fj) * fi;
  };
}
async function dTiles(la0, la1, lo0, lo1) {
  if (!("DecompressionStream" in window)) throw new Error("nods");
  const T = {}, jobs = [];
  for (let la = la0; la <= la1; la++) for (let lo = lo0; lo <= lo1; lo++) { if (!DIN(la, lo)) continue; jobs.push(dTile(la, lo).then(t => { T[la + "_" + lo] = t; })); }
  if (!jobs.length || jobs.length > 40) throw new Error("out");
  await Promise.all(jobs); return T;
}
async function localGrid(p1, p2, W, H) {
  const R = 6378137, lat = y => (2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) * 180 / Math.PI, lng = x => x / R * 180 / Math.PI;
  const T = await dTiles(Math.floor(lat(p1.y - 2000)), Math.floor(lat(p2.y + 2000)), Math.floor(lng(p1.x - 2000)), Math.floor(lng(p2.x + 2000)));
  const S = dSampler(T), v = new Float32Array(W * H), lngs = new Float64Array(W);
  for (let x = 0; x < W; x++) lngs[x] = lng(p1.x + (x + 0.5) / W * (p2.x - p1.x));
  for (let y = 0; y < H; y++) { const la = lat(p2.y - (y + 0.5) / H * (p2.y - p1.y)); for (let x = 0; x < W; x++) { const z = S(la, lngs[x]); v[y * W + x] = isNaN(z) ? 50 : z; } }
  return { v, W, H };
}
async function localDepth(lat, lng) {
  const T = await dTiles(Math.floor(lat - 0.01), Math.floor(lat + 0.01), Math.floor(lng - 0.01), Math.floor(lng + 0.01));
  const z = dSampler(T)(lat, lng); if (isNaN(z)) throw new Error("nan"); return -z;
}
// اتجاه البحر من الساحل (من خريطة الأعماق): نقيس العمق حول النقطة على بعد 4 كم في 24 اتجاه، والأعمق يحدد وين البحر
const SEA = {}, COAST = {}; // COAST: فيه بر على بعد 4 إلى 8 كم
function seaward(lat, lng) {
  const k = lat.toFixed(3) + "_" + lng.toFixed(3);
  if (!(k in SEA)) SEA[k] = (async () => {
    if (!DIN(lat, lng)) return null;
    const T = await dTiles(Math.floor(lat - 0.1), Math.floor(lat + 0.1), Math.floor(lng - 0.1), Math.floor(lng + 0.1));
    const Z = dSampler(T);
    // 4 كم أول، وإذا الماي ضحل حول النقطة وما بان الاتجاه (مصيرة، الخبر، البحرين) نوسع لـ 8 كم
    for (const R of [4000, 8000]) {
      if (R === 8000 && !(Z(lat, lng) < 0)) break;
      let sx = 0, sy = 0, land = 0;
      for (let b = 0; b < 360; b += 15) {
        const r = b * Math.PI / 180, la = lat + R * Math.cos(r) / 111320, lo = lng + R * Math.sin(r) / (111320 * Math.cos(lat * Math.PI / 180));
        const d = -Z(la, lo); if (d <= 0 || (R === 4000 && Z(2 * la - lat, 2 * lo - lng) >= 0)) land++; if (d > 0) { sx += d * Math.sin(r); sy += d * Math.cos(r); }
      }
      COAST[k] = COAST[k] || land >= 2;
      if (Math.hypot(sx, sy) >= 20) return (Math.atan2(sx, sy) * 180 / Math.PI + 360) % 360;
    }
    return null;
  })().catch(() => null);
  return SEA[k];
}
// اللي موقعه في البر (البيت مثلاً): أقرب ساحل له لحد 30 كم، عشان اتجاه البحر والريح يكونون من الساحل نفسه
const COASTPT = {};
function coastPoint(lat, lng) {
  const k = lat.toFixed(3) + "_" + lng.toFixed(3);
  if (!(k in COASTPT)) COASTPT[k] = (async () => {
    if (!DIN(lat, lng)) return null;
    const T = await dTiles(Math.floor(lat - 0.3), Math.floor(lat + 0.3), Math.floor(lng - 0.33), Math.floor(lng + 0.33)), Z = dSampler(T);
    if (Z(lat, lng) < 0) return null; // النقطة نفسها في البحر
    for (let km = 1; km <= 30; km++) for (let b = 0; b < 360; b += 10) {
      const r = b * Math.PI / 180, at = d => [lat + d * Math.cos(r) / 111.32, lng + d * Math.sin(r) / (111.32 * Math.cos(lat * Math.PI / 180))];
      const p = at(km), q = at(km + 2);
      if (!(Z(p[0], p[1]) <= -1) || !(Z(q[0], q[1]) <= -2)) continue;
      const s = await seaward(p[0], p[1]);
      if (s != null && COAST[p[0].toFixed(3) + "_" + p[1].toFixed(3)]) return { lat: +p[0].toFixed(3), lng: +p[1].toFixed(3), sea: s, km };
    }
    return null;
  })().catch(() => { delete COASTPT[k]; return null; });
  return COASTPT[k];
}
async function applySea() {
  const loc = S.loc; if (!loc || !S.data) return;
  let b = await seaward(loc.lat, loc.lng), c = !!COAST[loc.lat.toFixed(3) + "_" + loc.lng.toFixed(3)];
  if (b == null) { const p = await coastPoint(loc.lat, loc.lng); if (p) { b = p.sea; c = true; } }
  if (b == null || S.loc !== loc || !S.data) return;
  loc.sea = b; loc.coast = c; S.data.days.forEach(d => { d.verdict = verdictOf(d, loc); }); render();
}
async function fetchGrid(p1, p2, W, H, id) {
  try { return await localGrid(p1, p2, W, H); } catch (e) { if (id !== dReq) return null; }
  return fetchGridNOAA(p1, p2, W, H, id);
}
async function fetchGridNOAA(p1, p2, W, H, id) {
  const u = `${NOAA}/exportImage?bbox=${p1.x},${p1.y},${p2.x},${p2.y}&bboxSR=3857&imageSR=3857&size=${W},${H}&format=tiff&pixelType=F32&compression=None&interpolation=RSP_BilinearInterpolation&f=image`;
  const tries = DG ? 2 : 1;
  for (let k = 0; k < tries; k++) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), DG ? 20000 : 12000);
    try {
      const r = await fetch(u, { signal: ac.signal }); clearTimeout(to); if (!r.ok) throw new Error(r.status);
      if (!window.GeoTIFF) throw new Error("nogeotiff");
      const tiff = await GeoTIFF.fromArrayBuffer(await r.arrayBuffer());
      const img = await tiff.getImage(), ras = await img.readRasters({ interleave: true });
      return { v: ras, W: img.getWidth(), H: img.getHeight() };
    } catch (e) { clearTimeout(to); if (id !== dReq) return null; if (k === tries - 1) throw e; await new Promise(r => setTimeout(r, 1000)); }
  }
}
async function loadDepthGrid() {
  if (!DM || !document.getElementById("dmap")) return;

  const z = DM.getZoom(), st = $("#dstat");
  if (z < 6) { if (st) st.textContent = "• Zoom in"; return; }
  const b = DM.getBounds().pad(0.3), sz = DM.getSize().multiplyBy(1.6), p1 = L.CRS.EPSG3857.project(b.getSouthWest()), p2 = L.CRS.EPSG3857.project(b.getNorthEast());
  const id = ++dReq, first = !DG;
  if (first) { depthFallback(true); if (st) st.textContent = "• Loading depth contours…"; }
  try {
    // مرحلة 1: سريعة وخفيفة
    const s1 = Math.min(1, 260 / Math.max(sz.x, sz.y));
    const g1 = await fetchGrid(p1, p2, Math.round(sz.x * s1), Math.round(sz.y * s1), id);
    if (!g1 || id !== dReq) return;
    if (DG && DG.ov) DM.removeLayer(DG.ov);
    depthFallback(false);
    DG = Object.assign(g1, { p1, p2, bounds: b, ov: null }); paintDepth(); dLoader(null);
    if (st) st.textContent = "• Refining details…";
    // مرحلة 2: تفاصيل أدق
    const s2 = Math.min(1, 480 / Math.max(sz.x, sz.y));
    const g2 = await fetchGrid(p1, p2, Math.round(sz.x * s2), Math.round(sz.y * s2), id);
    if (!g2 || id !== dReq) return;
    const old = DG.ov; DG = Object.assign(g2, { p1, p2, bounds: b, ov: old }); paintDepth();
    if (st) st.textContent = "";
  } catch (e) {
    console.error(e); if (id !== dReq) return;
    if (st) st.textContent = "";
    dLoader(null); depthFallback(true); if (!DG) track("depth-fallback");
    if (st) st.textContent = "• Backup map — depth contours will return when the data server is back";
  }
}
const BANDS = [[0, "#cdeeff"], [10, "#b3e3ff"], [20, "#97d4fb"], [50, "#76bff2"], [100, "#55a4e4"], [200, "#3b88d0"], [500, "#2a6cb5"], [1000, "#1f5596"], [2000, "#183f74"]];
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BANDRGB = BANDS.map(b => [b[0], hex(b[1])]);
const LAND = hex("#efe4cc");
function paintDepth() {
  if (!DG || !DM || !document.getElementById("dmap")) return;
  const [lo, hi] = store.get("dRange", [60, 150]), { v, W, H } = DG, K = W < 400 ? 3 : 2;
  const PX = (W * K) / (DM.getSize().x * 1.6 * 1.0);  // بكسل الرسم لكل بكسل شاشة
  const cv = document.createElement("canvas"); cv.width = W * K; cv.height = H * K;
  const x = cv.getContext("2d");
  const Z = new Float32Array(W * H); for (let i = 0; i < W * H; i++) Z[i] = -v[i];
  // ألوان الأعماق (خريطة رسومية)
  const sm = document.createElement("canvas"); sm.width = W; sm.height = H;
  const sx = sm.getContext("2d"), im = sx.createImageData(W, H), d = im.data;
  for (let i = 0; i < W * H; i++) {
    const z = Z[i], o = i * 4; let c = LAND;
    if (z > 0) { c = BANDRGB[0][1]; for (const [lv, col] of BANDRGB) if (z >= lv) c = col; }
    let r = c[0], g = c[1], bb = c[2];
    if (z > 0 && z >= lo && z <= hi) { r = r * .45 + 0 * .55; g = g * .45 + 210 * .55; bb = bb * .45 + 165 * .55; }
    d[o] = r; d[o + 1] = g; d[o + 2] = bb; d[o + 3] = 255;
  }
  sx.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(sm, 0, 0, W * K, H * K);
  const iso = (lv) => {
    const pts = []; x.beginPath();
    for (let yy = 0; yy < H - 1; yy++) for (let xx = 0; xx < W - 1; xx++) {
      const a = Z[yy * W + xx], b = Z[yy * W + xx + 1], c = Z[(yy + 1) * W + xx + 1], e = Z[(yy + 1) * W + xx];
      const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (e > lv ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const t = (p, q) => (lv - p) / ((q - p) || 1e-6);
      const T = [(xx + t(a, b)) * K, yy * K], R = [(xx + 1) * K, (yy + t(b, c)) * K], B = [(xx + t(e, c)) * K, (yy + 1) * K], Lf = [xx * K, (yy + t(a, e)) * K];
      const seg = (P, Q) => { x.moveTo(P[0], P[1]); x.lineTo(Q[0], Q[1]); pts.push(P); };
      switch (idx) {
        case 1: case 14: seg(Lf, B); break; case 2: case 13: seg(B, R); break; case 3: case 12: seg(Lf, R); break;
        case 4: case 11: seg(T, R); break; case 6: case 9: seg(T, B); break; case 7: case 8: seg(Lf, T); break;
        case 5: seg(Lf, T); seg(B, R); break; case 10: seg(T, R); seg(Lf, B); break;
      }
    }
    return pts;
  };
  x.lineCap = "round"; x.lineJoin = "round";
  const LBL = [];
  for (const lv of CONTOURS) {
    const major = lv === 100 || lv === 500 || lv === 1000;
    const pts = iso(lv);
    x.strokeStyle = lv >= 200 ? "rgba(255,255,255,.85)" : "rgba(10,60,110,.75)"; x.lineWidth = (major ? 1.4 : 0.8) * PX; x.stroke();
    for (let k = 0; k < pts.length; k += 7) { const p = pts[k]; if (p[0] < 20 * PX || p[1] < 20 * PX || p[0] > W * K - 20 * PX || p[1] > H * K - 20 * PX) continue; if (LBL.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > (q[2] === lv ? 150 * PX : 45 * PX))) LBL.push([p[0], p[1], lv]); }
  }
  // خط الساحل
  iso(0.5); x.strokeStyle = "#5b4a2e"; x.lineWidth = 1.3 * PX; x.stroke();
  // حدود عمق الصيد
  x.setLineDash([5 * PX, 3.5 * PX]); iso(lo); iso(hi); x.strokeStyle = "#ff7a00"; x.lineWidth = 1.6 * PX; x.stroke(); x.setLineDash([]);
  x.font = `800 ${Math.round(12 * PX)}px Tajawal, sans-serif`; x.direction = "ltr"; x.textAlign = "center"; x.textBaseline = "middle";
  LBL.forEach(([px, py, lv]) => {
    const t = lv + " m", w = x.measureText(t).width + 8 * PX, h = 17 * PX;
    x.fillStyle = lv >= 200 ? "#163f6e" : "#ffffff"; x.beginPath(); if (x.roundRect) x.roundRect(px - w / 2, py - h / 2, w, h, h / 2); else x.rect(px - w / 2, py - h / 2, w, h); x.fill();
    x.fillStyle = lv >= 200 ? "#ffffff" : "#0b3d66"; x.fillText(t, px, py + 1);
  });
  if (DG.ov) DM.removeLayer(DG.ov);
  DG.ov = L.imageOverlay(cv.toDataURL("image/png"), DG.bounds, { opacity: 1, interactive: false }).addTo(DM);
}
async function depthAt(lat, lng) {
  if (dMarker) DM.removeLayer(dMarker);
  dMarker = L.circleMarker([lat, lng], { radius: 9, color: "#f4d58d", weight: 3, fillColor: "#05182b", fillOpacity: .9 }).addTo(DM);
  const box = $("#dinfo"); box.classList.remove("hidden"); $("#dme").classList.add("hidden"); $("#dwp").classList.add("hidden"); $("#dsr").classList.add("hidden"); box.innerHTML = `<div class="note">Measuring depth…</div>`;
  let z = null;
  try { z = await localDepth(lat, lng); } catch (e) { z = null; }
  if (z == null) try {
    const g = encodeURIComponent(JSON.stringify({ x: lng, y: lat, spatialReference: { wkid: 4326 } }));
    const ac = new AbortController(); setTimeout(() => ac.abort(), 8000);
    const r = await fetch(`${NOAA}/identify?geometry=${g}&geometryType=esriGeometryPoint&returnGeometry=false&returnCatalogItems=false&f=json`, { signal: ac.signal });
    const j = await r.json(); z = -parseFloat(j.value);
  } catch (e) {}
  const noZ = z == null || isNaN(z); if (noZ) z = 1;
  const land = !noZ && z <= 0, dd = noZ ? null : Math.round(z);
  const jig = !land ? jigCalc(dd, null, null) : null;
  box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center">
      <div><div class="note">Approximate depth here</div><div class="dbig">${land ? "Land" : noZ ? "—" : "≈ " + dd + " m"}</div></div>
      <button id="dx" style="font-size:20px;color:var(--mute)">✕</button></div>
    ${land ? "" : `<div style="font-size:14px;margin-top:2px">${noZ ? "Depth reading is temporarily unavailable — navigation and saving still work" : depthClass(dd)}</div>`}
    ${land ? "" : `<button class="btn" id="dnav" style="margin-top:8px;background:linear-gradient(135deg,#ff9a3c,#ff7a00);color:#fff">🧭 Take me to this point</button>
      <div class="dbtns">${noZ ? "" : `<button class="btn ghost" id="dj">🎣 Jig for ${dd} m</button>`}<button class="btn ghost" id="dsave">⭐ Save</button><button class="btn ghost" id="df">🌊 Sea</button></div>`}
    <div class="note" style="margin-top:6px;font-size:11px;display:flex;align-items:center;gap:8px;flex-wrap:wrap"><bdi dir="ltr" style="user-select:all;-webkit-user-select:all">${lat.toFixed(5)}, ${lng.toFixed(5)}</bdi><button class="unitbtn" id="dcp" style="margin:0">📋 Copy coordinates</button><span>Approximate, from GEBCO — for fishing, not for navigation</span></div>`;
  if ($("#dcp")) $("#dcp").onclick = () => copyCoords(lat, lng);
  $("#dx").onclick = () => { box.classList.add("hidden"); $("#dme").classList.remove("hidden"); $("#dwp").classList.remove("hidden"); $("#dsr").classList.remove("hidden"); if (dMarker) DM.removeLayer(dMarker); };
  if (!land) {
    if (!noZ) $("#dj").onclick = () => { store.set("depth", dd); store.set("depthFromMap", true); if (!S.loc || !S.data) { setLocFromPoint(lat, lng, "jig"); } else setTab("jig"); };
    $("#df").onclick = () => setLocFromPoint(lat, lng, "today");
    $("#dnav").onclick = () => startNav({ lat, lng, depth: noZ ? null : dd, name: "Selected point" });
    $("#dsave").onclick = () => { const nm = prompt("Name this point (for example: tuna spot)", "Point " + (wpts().length + 1)); if (!nm) return; const w = wpts(); w.push({ lat, lng, depth: dd, name: nm }); store.set("wpts", w); track("save-point"); toast("⭐ Point saved — find it in “My points”"); drawWpts(); };
  }
}
function setLocFromPoint(lat, lng, tab) {
  const n = nearestCountry(lat, lng);
  S.tab = tab; document.querySelectorAll("nav.tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  setLoc({ name: n ? "قرب " + n.near : "نقطة من الخريطة", sub: `${lat.toFixed(3)}, ${lng.toFixed(3)}`, lat: +lat.toFixed(3), lng: +lng.toFixed(3), country: n ? n.country : "OM", region: n ? n.region : "" });
}


// ---------- الملاحة (GPS بدون إنترنت) ----------
const wpts = () => store.get("wpts", []);
let wLayer = null;
function drawWpts() {
  if (!DM) return; if (wLayer) DM.removeLayer(wLayer); wLayer = L.layerGroup().addTo(DM);
  wpts().forEach(w => L.marker([w.lat, w.lng], { icon: L.divIcon({ className: "dwpt", html: `<b>⭐</b><span>${esc(w.name)}</span>`, iconSize: null }) })
    .on("click", ev => { L.DomEvent.stopPropagation(ev); depthAt(w.lat, w.lng); }).addTo(wLayer));
}
function openWpts() {
  const w = wpts();
  openSheet(`<h2>⭐ My points</h2>${w.length ? `<div class="list">${w.map((p, i) => `<button data-n="${i}"><span>${esc(p.name)} <span class="note">${p.depth ? "≈ " + p.depth + " m" : ""}</span></span><span><span data-go="${i}" style="color:var(--sand);font-weight:800">🧭 Go</span> &nbsp; <span class="note" data-rm="${i}">✕</span></span></button>`).join("")}</div>` : `<p class="note">You have no saved points. Tap anywhere in the sea, then “⭐ Save”.</p>`}
    <p class="note">Points are saved on your phone, and navigation to them works without internet.</p>`);
  $("#sheetBody").querySelectorAll("[data-n]").forEach(b => b.onclick = e => {
    const i = +b.dataset.n, p = wpts()[i];
    if (e.target.dataset.rm != null) { const a = wpts(); a.splice(i, 1); store.set("wpts", a); drawWpts(); return openWpts(); }
    closeSheet();
    if (e.target.dataset.go != null) return startNav(p);
    DM.setView([p.lat, p.lng], Math.max(DM.getZoom(), 11)); depthAt(p.lat, p.lng);
  });
}
const R_E = 6371000;
function distM(a, b, c, d) { const p1 = a * rad, p2 = c * rad, dp = (c - a) * rad, dl = (d - b) * rad; const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * R_E * Math.asin(Math.sqrt(h)); }
function brg(a, b, c, d) { const p1 = a * rad, p2 = c * rad, dl = (d - b) * rad; const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl); return (Math.atan2(y, x) / rad + 360) % 360; }
const NAV = { tgt: null, watch: null, heading: null, pos: null, track: [], wake: null, arrived: false, line: null, me: null };
async function startNav(t) {
  track("nav-start");
  if (!navigator.geolocation) return toast("This device does not support GPS");
  NAV.tgt = t; NAV.arrived = false; NAV.track = [];
  const ov = document.createElement("div"); ov.id = "navov"; ov.innerHTML = `
    <div class="navtop"><button id="navx">✕ End</button><div><div class="note">Heading to</div><b>${esc(t.name)}${t.depth ? " • ≈ " + t.depth + " m" : ""}</b></div></div>
    <div class="navarrow"><div id="narr">➤</div></div>
    <div class="navdist"><span id="ndist">—</span><small id="nunit"></small></div>
    <div class="navgrid">
      <div><span class="note">Bearing</span><b id="nbrg">—</b></div>
      <div><span class="note">Speed</span><b id="nspd">—</b></div>
      <div><span class="note">Arrive in</span><b id="neta">—</b></div>
      <div><span class="note">GPS accuracy</span><b id="nacc">—</b></div>
    </div>
    <div id="nhint" class="note" style="text-align:center;margin-top:10px">Waiting for GPS signal…</div>
    <button class="btn ghost" id="ncomp" style="margin-top:10px">🧭 Turn on the compass</button>
    <div class="note" style="text-align:center;margin-top:10px;font-size:11px">Navigation uses GPS without internet • Keep the screen on • For assistance only, it does not replace navigation equipment</div>`;
  document.body.appendChild(ov);
  $("#navx").onclick = stopNav;
  const enableCompass = async () => {
    try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") return toast("Compass permission was not given"); } } catch (e) {}
    window.addEventListener("deviceorientation", onOri, true); $("#ncomp").classList.add("hidden");
  };
  $("#ncomp").onclick = enableCompass;
  if (!(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission)) enableCompass();
  try { if (navigator.wakeLock) NAV.wake = await navigator.wakeLock.request("screen"); } catch (e) {}
  NAV.watch = navigator.geolocation.watchPosition(onPos, e => { $("#nhint").textContent = "No GPS signal — allow location and make sure you are in the open"; }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 30000 });
  if (DM) { NAV.line = L.polyline([], { color: "#ff7a00", weight: 4, dashArray: "8 8" }).addTo(DM); }
}
function onOri(e) {
  let h = null;
  if (e.webkitCompassHeading != null) h = e.webkitCompassHeading;
  else if (e.absolute && e.alpha != null) h = (360 - e.alpha) % 360;
  if (h != null) { NAV.heading = h; updArrow(); }
}
function onPos(p) {
  const c = p.coords, t = NAV.tgt; NAV.pos = c;
  const d = distM(c.latitude, c.longitude, t.lat, t.lng), b = brg(c.latitude, c.longitude, t.lat, t.lng);
  NAV.brg = b;
  const nm = d / 1852;
  if (d < 1000) { $("#ndist").textContent = Math.round(d); $("#nunit").textContent = " metres"; }
  else { $("#ndist").textContent = (d / 1000).toFixed(d < 10000 ? 2 : 1); $("#nunit").textContent = ` km • ${nm.toFixed(1)} nautical miles`; }
  $("#nbrg").textContent = Math.round(b) + "° " + ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(b / 45) % 8];
  const kn = c.speed != null && c.speed >= 0 ? c.speed * 1.94384 : null;
  $("#nspd").textContent = kn != null ? (KMH() ? (kn * 1.852).toFixed(0) : kn.toFixed(1)) + " " + SU() : "—";
  $("#neta").textContent = kn && kn > 0.8 ? (() => { const m = Math.round(d / (c.speed * 60)); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min"; })() : "—";
  $("#nacc").textContent = "±" + Math.round(c.accuracy) + " m";
  if (c.heading != null && !isNaN(c.heading) && kn > 1.5 && NAV.heading == null) NAV.cog = c.heading;
  $("#nhint").textContent = NAV.heading != null ? "The arrow points to your target — turn until it points up" : (NAV.cog != null ? "The arrow follows the boat's direction of travel" : "Turn on the compass, or move a little so we know your direction");
  updArrow();
  if (d < Math.max(30, c.accuracy) && !NAV.arrived) { NAV.arrived = true; if (navigator.vibrate) navigator.vibrate([300, 150, 300]); toast("🎯 You have arrived!", 4000); $("#nhint").textContent = "🎯 You have arrived"; }
  if (DM && NAV.line) {
    NAV.line.setLatLngs([[c.latitude, c.longitude], [t.lat, t.lng]]);
    if (!NAV.me) NAV.me = L.circleMarker([c.latitude, c.longitude], { radius: 8, color: "#fff", weight: 3, fillColor: "#19d3c5", fillOpacity: 1 }).addTo(DM);
    else NAV.me.setLatLng([c.latitude, c.longitude]);
  }
}
function updArrow() {
  const el = $("#narr"); if (!el || NAV.brg == null) return;
  const ref = NAV.heading != null ? NAV.heading : (NAV.cog != null ? NAV.cog : 0);
  const a = (NAV.brg - ref + 360) % 360;
  el.style.transform = `rotate(${a - 90}deg)`;
  el.style.color = (a < 12 || a > 348) ? "#2ecc71" : "#ff9a3c";
}
function stopNav() {
  if (NAV.watch != null) navigator.geolocation.clearWatch(NAV.watch); NAV.watch = null;
  window.removeEventListener("deviceorientation", onOri, true);
  try { NAV.wake && NAV.wake.release(); } catch (e) {} NAV.wake = null;
  if (DM && NAV.line) DM.removeLayer(NAV.line); if (DM && NAV.me) DM.removeLayer(NAV.me); NAV.line = NAV.me = null; NAV.heading = NAV.cog = NAV.brg = null;
  const ov = $("#navov"); if (ov) ov.remove();
}

// ---------- اختيار الموقع ----------
function dmm(v, pos, neg) { const a = Math.abs(v), d = Math.floor(a), m = (a - d) * 60; return `${d}°${m.toFixed(3).padStart(6, "0")}'${v >= 0 ? pos : neg}`; }
function copyCoords(lat, lng) {
  const txt = `${lat.toFixed(5)}, ${lng.toFixed(5)}\n${dmm(lat, "N", "S")} ${dmm(lng, "E", "W")}`;
  const done = () => { toast("Coordinates copied"); track("coords-copy"); };
  const fb = () => { const t = document.createElement("textarea"); t.value = txt; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;opacity:0"; document.body.appendChild(t); t.select(); t.setSelectionRange(0, 99999); try { document.execCommand("copy"); done(); } catch (e) { toast(txt); } t.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fb); else fb();
}
// ---------- إدخال الإحداثيات والبحث بالاسم ----------
function parseCoords(s) {
  if (!s) return null;
  let t = s.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫]/g, ".").replace(/[،]/g, ",").replace(/[ºˆ]/g, "°").replace(/[’′]/g, "'").replace(/[”″]/g, '"').trim().toUpperCase();
  t = t.replace(/شمال|ش\b/g, "N").replace(/جنوب|ج\b/g, "S").replace(/شرق/g, "E").replace(/غرب/g, "W");
  if (!/[°'"NSEW:]/.test(t)) {
    const n = (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    const dm = (d, m = 0, s = 0) => (d < 0 ? -1 : 1) * (Math.abs(d) + m / 60 + s / 3600);
    let lat, lng;
    if (n.length === 2) [lat, lng] = n;
    else if (n.length === 4) { lat = dm(n[0], n[1]); lng = dm(n[2], n[3]); }
    else if (n.length === 6) { lat = dm(n[0], n[1], n[2]); lng = dm(n[3], n[4], n[5]); }
    else return null;
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
    return { lat: +lat.toFixed(5), lng: +lng.toFixed(5) };
  }
  const parts = t.match(/[NSEW]?\s*-?\d+(?:\.\d+)?(?:\s*[°:\s]\s*\d+(?:\.\d+)?)?(?:\s*['\s:]\s*\d+(?:\.\d+)?)?\s*["']*\s*[NSEW]?/g);
  if (!parts) return null;
  const vals = parts.map(x => x.trim()).filter(x => /\d/.test(x)).map(x => {
    const hem = (x.match(/[NSEW]/) || [""])[0];
    const nums = x.replace(/[NSEW]/g, "").match(/-?\d+(?:\.\d+)?/g).map(Number);
    let v = Math.abs(nums[0]) + (nums[1] || 0) / 60 + (nums[2] || 0) / 3600;
    if (nums[0] < 0 || hem === "S" || hem === "W") v = -v;
    return { v, hem };
  });
  if (vals.length !== 2) return null;
  let [x, y] = vals;
  if ((x.hem === "E" || x.hem === "W") || (y.hem === "N" || y.hem === "S")) [x, y] = [y, x];
  const lat = x.v, lng = y.v;
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
  return { lat: +lat.toFixed(5), lng: +lng.toFixed(5) };
}
// أسماء الأماكن في قائمة تيار أول، لأن أسماء بعضها على الخريطة العامة تختلف (مثل مصيرة)
const normAr = t => t.replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/(^|\s)(جزيره|جزر|شاطئ|شاطي|ميناء|ولايه|مدينه|نيابه)\s+/g, " ").replace(/(^|\s)ال/g, "$1").replace(/\s+/g, " ").trim();
function spotSearch(q) {
  const n = normAr(q); if (n.length < 2) return [];
  const out = [];
  window.TAYAR_COUNTRIES.forEach(c => c.regions.forEach(r => r.spots.forEach(s => {
    const en = N(s[0]).toLowerCase(), qe = q.trim().toLowerCase(), m = normAr(s[0]), k = m === n || en === qe ? 0 : m.startsWith(n) || en.startsWith(qe) ? 1 : m.includes(n) || en.includes(qe) || (m.length > 3 && n.includes(m)) ? 2 : 9;
    if (k < 9) out.push({ k, lat: s[1], lng: s[2], name: `${N(s[0])}, ${N(c.name)}` });
  })));
  return out.sort((a, b) => a.k - b.k).slice(0, 4);
}
async function geoSearch(q, vb) {
  const c = parseCoords(q);
  if (c) return [{ ...c, name: `${c.lat}, ${c.lng}` }];
  const own = spotSearch(q);
  try {
  const ac = new AbortController(); setTimeout(() => ac.abort(), 10000);
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=en${vb ? "&viewbox=" + vb : ""}&q=${encodeURIComponent(q)}`, { signal: ac.signal });
  if (!r.ok) throw new Error(r.status);
  const j = await r.json();
  return own.concat(j.map(x => ({ lat: +(+x.lat).toFixed(4), lng: +(+x.lon).toFixed(4), name: x.display_name.split(",").slice(0, 3).join(",") })));
  } catch (e) { if (own.length) return own; throw e; }
}
function searchBox(id, onPick, ph, getMap) {
  return {
    html: `<div class="srch"><input id="${id}" type="search" dir="auto" enterkeyhint="search" placeholder="${ph || "Search a place or type coordinates"}"><button class="btn" id="${id}Go">Search</button></div><div id="${id}Res" class="list" style="margin-bottom:8px"></div>`,
    bind() {
      const inp = $("#" + id), res = $("#" + id + "Res");
      const go = async () => {
        const q = inp.value.trim(); if (!q) return;
        res.innerHTML = `<p class="note">Searching…</p>`; track("search");
        try {
          const m = getMap && getMap(), bb = m && m.getBounds && m.getBounds().pad(2); const out = await geoSearch(q, bb ? [bb.getWest(), bb.getNorth(), bb.getEast(), bb.getSouth()].map(v => v.toFixed(2)).join(",") : "");
          if (!out.length) { res.innerHTML = `<p class="note">Nothing found. Try another name, or type coordinates such as 23.85, 57.95</p>`; return; }
          if (out.length === 1 && parseCoords(q)) { res.innerHTML = ""; return onPick(out[0]); }
          res.innerHTML = out.map((o, i) => `<button data-i="${i}"><span>${esc(o.name)}</span><span class="note" dir="ltr">${o.lat}, ${o.lng}</span></button>`).join("");
          res.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { res.innerHTML = ""; onPick(out[+b.dataset.i]); });
        } catch (e) { res.innerHTML = `<p class="note">Search needs internet. You can type coordinates directly.</p>`; }
      };
      $("#" + id + "Go").onclick = go;
      inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); go(); } };
    }
  };
}
function nearestCountry(lat, lng) {
  let best = null, bd = 1e9;
  window.TAYAR_COUNTRIES.forEach(c => c.regions.forEach(r => r.spots.forEach(s => {
    const d = (s[1] - lat) ** 2 + (s[2] - lng) ** 2; if (d < bd) { bd = d; best = { country: c.code, region: r.name, near: s[0] }; }
  })));
  return best;
}
function setLoc(loc) {
  const known = loc && (loc.name === "موقعي الحالي" || window.TAYAR_COUNTRIES.some(c => c.regions.some(g => g.spots.some(s => s[0] === loc.name))));
  track("loc-" + (known ? loc.name : "custom"));
  S.loc = loc; store.set("loc", loc); S.data = null; S.dayIdx = 0; closeSheet(); load();
}
function useGPS() {
  if (!navigator.geolocation) return toast("This device does not support location");
  toast("Finding your location…");
  navigator.geolocation.getCurrentPosition(p => {
    const lat = r1(p.coords.latitude * 10) / 10, lng = r1(p.coords.longitude * 10) / 10;
    const n = nearestCountry(lat, lng);
    setLoc({ name: "موقعي الحالي", sub: n ? "قرب " + n.near : "", lat, lng, country: n ? n.country : "OM", region: n ? n.region : "" });
  }, () => toast("We couldn't find your location — allow location for the app in Settings"), { enableHighAccuracy: true, timeout: 12000 });
}
let sheetCountry = null;
function openSheet(html, back) {
  $("#sheetBody").innerHTML = `<div style="position:sticky;top:-18px;z-index:5;display:flex;justify-content:space-between;align-items:center;background:var(--bg2);margin:-18px -16px 10px;padding:12px 16px;border-bottom:1px solid var(--line)">
    ${back ? `<button id="sheetBack" style="font-size:16px;color:var(--teal);font-weight:700">← Back</button>` : `<span></span>`}
    <button id="sheetClose" class="iconbtn" style="width:auto;padding:0 14px;font-size:15px;font-weight:700">✕ Close</button></div>` + html;
  $("#sheet").classList.remove("hidden");
  $("#sheetClose").onclick = closeSheet;
  if (back) $("#sheetBack").onclick = back;
}
function rulesSheet() {
  const row = (c, t, w) => `<div class="verdict ${c}" style="padding:12px;margin-bottom:10px"><div class="ans" style="font-size:20px;margin:0 0 8px">${t}</div><div class="rl">${[["💨 Wind", w[0] + " " + SU()], ["🌬️ Gusts", w[1] + " " + SU()], ["🌊 Waves", w[2] + " m"]].map(x => `<div><small>${x[0]}</small><b>${x[1]}</b></div>`).join("")}</div></div>`;
  const up = L => ["≤ " + SR(L.w), "≤ " + SR(L.g), "≤ " + L.s], ov = L => ["> " + SR(L.w), "> " + SR(L.g), "> " + L.s];
  openSheet(`<h2>📏 How does Tayyar decide?</h2><p class="note" style="margin-top:0">The verdict for small boats, up to 27 ft.</p>
    ${row("g", "Good to go ✅", up(LIM.g))}${row("y", "Go with caution ⚠️", up(LIM.y))}${row("r", "Don't go out ⛔", ov(LIM.y))}
    <div class="card" style="font-size:14px;line-height:1.8;margin:0">• One value over its limit is enough to change the verdict.<br>• Short, choppy waves (under 5 seconds apart) have a limit of ${LIM.y.wx} m instead of ${LIM.y.s} m.<br>• Thunderstorms: don't go out.<br>• During an official sea warning you won't see "Good to go ✅".<br>• Land wind makes the sea look calm at the beach, but it pushes the boat out to sea.<br>• Fishing from shore has its own verdict.</div>
    <p class="note">These are forecasts and estimates. The final decision is yours.</p>`);
}
function closeSheet() { $("#sheet").classList.add("hidden"); }
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });
function openLocSheet() {
  const C = window.TAYAR_COUNTRIES;
  sheetCountry = sheetCountry || (S.loc && S.loc.country) || "OM";
  const c = C.find(x => x.code === sheetCountry);
  openSheet(`<h2>Choose a location</h2>
    <div style="display:flex;gap:8px;margin-bottom:12px"><button class="btn" id="sGPS">📍 My location</button><button class="btn ghost" id="sMap">🗺️ From the map</button></div>
    ${S.favs.length ? `<div class="reg">⭐ Favourites</div><div class="list">${S.favs.map((f, i) => `<button data-f="${i}"><span>${esc(N(f.name))} <span class="note">${esc(N(f.sub || ""))}</span></span><span class="note" data-rm="${i}">✕</span></button>`).join("")}</div>` : `<p class="note">💡 Tap ☆ next to the location name to add it to your favourites.</p>`}
    <div class="cty" style="margin-top:8px">${C.map(x => `<button data-c="${x.code}" class="${x.code === sheetCountry ? "on" : ""}">${x.flag} ${N(x.name)}</button>`).join("")}</div>
    ${c.regions.map((r, ri) => `<div class="reg">${N(r.name)}</div><div class="list">${r.spots.map((s, si) => `<button data-r="${ri}" data-s="${si}"><span>${N(s[0])}</span><span class="note">›</span></button>`).join("")}</div>`).join("")}`);
  $("#sGPS").onclick = useGPS; $("#sMap").onclick = openMap;
  $("#sheetBody").querySelectorAll("[data-c]").forEach(b => b.onclick = () => { sheetCountry = b.dataset.c; openLocSheet(); });
  $("#sheetBody").querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
    const r = c.regions[+b.dataset.r], s = r.spots[+b.dataset.s];
    setLoc({ name: s[0], sub: r.name + " • " + c.name, lat: s[1], lng: s[2], country: c.code, region: r.name });
  });
  $("#sheetBody").querySelectorAll("[data-f]").forEach(b => b.onclick = e => {
    const i = +b.dataset.f;
    if (e.target.dataset.rm != null) { S.favs.splice(i, 1); store.set("favs", S.favs); renderHeader(); return openLocSheet(); }
    setLoc(S.favs[i]);
  });
}
function openMap() {
  if (!window.L) return toast("The map needs internet");
  const c = window.TAYAR_COUNTRIES.find(x => x.code === sheetCountry) || window.TAYAR_COUNTRIES[0];
  const sb = searchBox("mq", o => { map.setView([o.lat, o.lng], parseCoords($("#mq").value) ? 11 : 10); pickAt(L.latLng(o.lat, o.lng)); }, null, () => map);
  openSheet(`<h2>Choose from the map</h2>${sb.html}<div id="map"></div><p class="note" id="mapInfo">Search a place, type coordinates, or tap any point in the sea.</p><button class="btn hidden" id="mapOk">Use this point</button>`, openLocSheet);
  const map = L.map("map", { zoomControl: true }).setView(S.loc ? [S.loc.lat, S.loc.lng] : c.center, S.loc ? 9 : c.zoom);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 14, attribution: "© OpenStreetMap" }).addTo(map);
  let mk = null, pick = null;
  const pickAt = ll => {
    pick = { lat: +ll.lat.toFixed(3), lng: +ll.lng.toFixed(3) };
    if (mk) mk.setLatLng(ll); else mk = L.marker(ll).addTo(map);
    const n = nearestCountry(pick.lat, pick.lng);
    $("#mapInfo").textContent = `Point: ${pick.lat}, ${pick.lng}${n ? " — near " + N(n.near) : ""}`;
    $("#mapOk").classList.remove("hidden");
  };
  map.on("click", e => pickAt(e.latlng));
  sb.bind();
  $("#mapOk").onclick = () => {
    const n = nearestCountry(pick.lat, pick.lng);
    setLoc({ name: n ? "قرب " + n.near : "نقطة مختارة", sub: `${pick.lat}, ${pick.lng}`, lat: pick.lat, lng: pick.lng, country: n ? n.country : "OM", region: n ? n.region : "" });
  };
  setTimeout(() => map.invalidateSize(), 250);
}
$("#btnLoc").onclick = openLocSheet;
$("#btnStar").onclick = () => {
  if (!S.loc) return openLocSheet();
  const i = S.favs.findIndex(f => f.lat === S.loc.lat && f.lng === S.loc.lng);
  if (i >= 0) { S.favs.splice(i, 1); toast("Removed from favourites"); }
  else {
    let loc = Object.assign({}, S.loc);
    if (loc.name === "موقعي الحالي" || loc.name === "نقطة مختارة") {
      const nm = prompt("Name this location (for example: my fishing spot)", N(loc.sub || "")); if (nm) loc.name = nm;
    }
    S.favs.push(loc); toast("⭐ Added to favourites");
  }
  store.set("favs", S.favs); renderHeader();
};

// ---------- التحميل ----------
async function load() {
  if (!S.alerts) S.alerts = store.get("alerts", []);
  if (!S.loc) return render();
  loadAlerts();
  const key = "cache_" + S.loc.lat + "_" + S.loc.lng;
  const cached = store.get(key, null);
  S.loading = true; S.offline = false;
  if (cached) { try { S.data = build(cached, S.loc); } catch (e) {} }
  render();
  if (cached && Date.now() - cached.ts < (cached.wx && cached.wx.met ? 3 : 2) * HOUR) { S.loading = false; applySea(); return; }
  try {
    const raw = await fetchAll(S.loc);
    store.set(key, raw); S.data = build(raw, S.loc);
  } catch (e) {
    console.error(e);
    if (cached) { S.offline = true; toast("📴 No internet — showing the last saved data"); }
  }
  S.loading = false; render(); applySea();
}

// ---------- المشاركة (بطاقة واتساب) ----------
async function shareCard() {
  track("share");
  if (!S.data || !S.loc) return toast("Choose a location first");
  const D = S.data.days[S.dayIdx] || S.data.days[0], h = nowHour(D), C = shoreOf(D);
  const V = C ? { ans: "From shore: " + C.ans, why: shoreWhy(C) + (C.warn ? " ⚠️ " + C.warn : ""), level: C.level } : D.verdict;
  // اللي توصله الصورة ما يعرف وين «موقعي الحالي»، فنكتب أقرب مكان معروف
  const place = N(S.loc.name === "موقعي الحالي" && S.loc.sub ? S.loc.sub.split(" • ")[0] : S.loc.name);
  const cv = document.createElement("canvas"); cv.width = 1080;
  const x = cv.getContext("2d"), F = (w, s) => `${w} ${s}px Tajawal, sans-serif`;
  await (document.fonts ? Promise.all([500, 700, 800].map(w => document.fonts.load(F(w, 32), "Tayyar"))).catch(() => {}) : Promise.resolve());
  // مربع الحكم يكبر على قد الكلام، والباقي ينزل تحته
  const ans = V.ans.replace(" (early view)", ""); let ansPx = 70;
  x.font = F(800, ansPx); while (ansPx > 40 && x.measureText(ans).width > 840) x.font = F(800, --ansPx);
  x.font = F(500, 32); const why = wrapLines(x, V.why, 840), dy = Math.max(0, (why.length - 2) * 44 + 6), H0 = 1350 + dy;
  // التحذير الرسمي يطلع في الصورة بعد، فوق الحكم
  const AL = alertsNow(S.loc.country).map(a => { x.font = F(500, 32); const e = a.en || a; return { h: "⚠️ Official warning: " + e.source, l: wrapLines(x, e.title + ". " + e.text, 840), d: "Issued " + fmtDate(Date.parse(a.issued + "T12:00:00+04:00")) }; });
  const alH = a => 146 + a.l.length * 44, ah = AL.reduce((n, a) => n + alH(a) + 24, 0), H = H0 + ah;
  cv.height = H; x.direction = "ltr";
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0f4a73"); g.addColorStop(1, "#04121f"); x.fillStyle = g; x.fillRect(0, 0, 1080, H);
  x.textAlign = "left"; x.fillStyle = "#eaf4ff";
  x.font = F(800, 64); x.fillText("Tayyar", 80, 120); x.font = F(500, 32); x.fillStyle = "#8fb0cf"; x.fillText("Sea conditions for anglers", 80, 168);
  x.font = F(700, 46); x.fillStyle = "#eaf4ff"; x.fillText("📍 " + place, 80, 270);
  x.font = F(500, 34); x.fillStyle = "#8fb0cf"; x.fillText(`${fmtDay(D.t0)} ${fmtDate(D.t0)}${V.span ? " • " + V.span : ""}`, 80, 322);
  let ay = 370;
  AL.forEach(a => {
    x.fillStyle = "#4a1420"; roundRect(x, 80, ay, 920, alH(a), 36); x.fill(); x.strokeStyle = "#ff4d5e"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#fff"; x.font = F(800, 40); x.fillText(a.h, 120, ay + 64, 840);
    x.font = F(500, 32); a.l.forEach((l, i) => x.fillText(l, 120, ay + 116 + i * 44));
    x.fillStyle = "#d9a9b1"; x.font = F(500, 28); x.fillText(a.d, 120, ay + 116 + a.l.length * 44);
    ay += alH(a) + 24;
  });
  x.translate(0, ah);
  const col = { g: "#0f6b45", y: "#7a5c0c", r: "#7d1626", x: "#2c3e55" }[V.level];
  x.fillStyle = col; roundRect(x, 80, 370, 920, 230 + dy, 36); x.fill();
  x.fillStyle = "#fff"; x.font = F(800, ansPx); x.fillText(ans, 120, 465);
  x.font = F(500, 32); why.forEach((l, i) => x.fillText(l, 120, 526 + i * 44));
  x.save(); x.translate(0, dy);
  const tiles = [["💨 Wind", h.wind != null ? SR(h.wind) + " " + SU() : "-"], ["🌊 Waves", h.wave != null ? r1(h.wave) + " m" : "-"], ["🧭 Current", h.cur != null ? SC(h.cur) + " " + SU() : "-"], [(wxInfo(h.code, h.t).i || "🌡️") + " Weather", h.temp != null ? Math.round(h.temp) + "°" + (h.sst != null ? " • sea " + Math.round(h.sst) + "°" : "") : "-"]];
  tiles.forEach((t, i) => {
    const cx = 80 + (i % 2) * 460, cy = 650 + Math.floor(i / 2) * 170;
    x.fillStyle = "#123a60"; roundRect(x, cx, cy, 440, 150, 26); x.fill();
    x.fillStyle = "#8fb0cf"; x.font = F(500, 30); x.fillText(t[0], cx + 30, cy + 50);
    x.fillStyle = "#eaf4ff"; x.font = F(800, 54); x.fillText(t[1], cx + 30, cy + 120);
  });
  x.fillStyle = "#f4d58d"; x.font = F(700, 36); x.fillText("🎣 Best times:", 80, 1060);
  x.fillStyle = "#eaf4ff"; x.font = F(500, 34);
  x.fillText((C && C.wins.length ? C.wins : D.best).map(b => `${fmtT(b.from)}–${fmtT(b.to)}`).join("   •   "), 80, 1115);
  const tt = D.tides.slice(0, 4).map(t => `${t.hi ? "High" : "Low"} ${fmtT(t.t)}`).join("  •  ");
  if (tt) { x.fillStyle = "#8fb0cf"; x.font = F(500, 30); x.fillText("🌊 " + tt, 80, 1170); }
  x.fillStyle = "#19d3c5"; x.font = F(700, 30); x.textAlign = "center"; x.fillText("Tayyar — sea conditions, current and fish activity", 540, 1262); x.fillStyle = "#f4d58d"; x.font = F(700, 32); x.fillText("Ismail Al Subhi", 400, 1312); x.direction = "ltr"; x.fillStyle = "#19d3c5"; x.font = F(700, 30); x.fillText("@alsubhi_ismail", 680, 1312); x.restore();
  const blob = await new Promise(r => cv.toBlob(r, "image/png"));
  const file = new File([blob], "tayar.png", { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `Sea conditions ${place.startsWith("Near ") ? place.replace("Near", "near") : place === "My location" ? "here" : "in " + place} — from the Tayyar app 🌊` }); } catch (e) {}
  } else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "tayar.png"; a.click(); }
}
function roundRect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function wrapLines(x, text, maxW) {
  const out = []; let line = "";
  for (const w of String(text).split(" ")) { const t = line ? line + " " + w : w; if (line && x.measureText(t).width > maxW) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line);
  return out;
}
$("#btnShare").onclick = shareCard;

// ---------- الشرح أول مرة ----------
const SLIDES = [
  { art: "🌊", t: "Welcome to Tayyar", p: "Sea conditions, current, tides and fish activity for the coasts of Oman, the Gulf and the region, all on one screen.", after: `<p style="margin-top:16px;font-size:15px">By <b style="color:#f4d58d">Ismail Al Subhi</b> <a href="https://instagram.com/alsubhi_ismail" target="_blank" rel="noopener" style="color:#19d3c5;font-weight:800"><bdi dir="ltr">@alsubhi_ismail</bdi></a></p>` },
  { art: "📍", t: "Choose your location", p: "Tap the location name at the top, then choose:", steps: "• <b>📍 My location</b> — your current GPS position<br>• <b>🗺️ Map</b> — tap any point in the sea<br>• Or pick a country, then an area<br>• Tap <b>☆</b> next to the name to save it in <b>Favourites ⭐</b> and find it quickly next time" },
  { art: "✅", t: "Should I go out today?", p: "The first thing you see is a clear verdict with the reason:", steps: "• <b style='color:#2ecc71'>Green</b> good to go • <b style='color:#f5c542'>Yellow</b> caution • <b style='color:#ff4d5e'>Red</b> don't go<br>• <b>Activity index</b> out of 10 and the best fishing times<br>• Weather and temperature, wind, waves, <b>current</b> and tides, hour by hour" },
  { art: "📅", t: "16 days ahead", p: "Each day has a badge showing how reliable it is:", steps: "• <b style='color:#2ecc71'>Near forecast</b> — first 3 days<br>• <b style='color:#f5c542'>Medium range</b> — days 4 and 5<br>• <b style='color:#ff8c42'>Long range</b> — 6 to 10<br>• <b style='color:#8a9bb0'>General outlook</b> — 11 to 16<br>• After that, <b>Plan 🌙</b> gives moon data for any date" },
  { art: "🗺️", t: "Depth map and navigation", p: "In the <b>Depth</b> tab:", steps: "• Depth contours with numbers, and the depth <b>you want to fish</b> in colour<br>• Tap any point in the sea → its <b>depth</b> and jig weight<br>• <b>🧭 Take me to this point</b> → GPS navigation, even without internet<br>• <b>⭐ Save</b> your fishing spots and return any time" },
  { art: "🎣", t: "Which jig weight?", p: "In the <b>Jig</b> tab: enter the depth, and the app reads the current and wind and suggests the weight and jigging style. In <b>Seasons 🐟</b> you can see fishing bans and seasons by country." },
  { art: "📲", t: "Add Tayyar to your screen", p: "So it opens like any app with one tap:", install: true, after: `<p style="margin-top:14px;font-size:14px">🎣 Learn fishing from zero to pro with Ismail Al Subhi <a href="https://instagram.com/alsubhi_ismail" target="_blank" rel="noopener" style="color:#f4d58d;font-weight:800"><bdi dir="ltr">@alsubhi_ismail</bdi></a></p>` }
];
function showOnboarding() {
  const ob = $("#onboard"); let i = 0;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const installHTML = which => which === "ios"
    ? `<b>iPhone (Safari):</b><br>1. Tap the share button <b>⬆️</b> at the bottom<br>2. Scroll down and choose <b>“Add to Home Screen”</b><br>3. Tap <b>“Add”</b> — Tayyar will appear on your screen 🎉<br><span style="font-size:13px;opacity:.8">Open the link in Safari, not inside WhatsApp. If you opened it from WhatsApp, tap ⋯ then “Open in Safari”.</span>`
    : `<b>Android (Chrome):</b><br>1. Tap <b>⋮</b> at the top of the screen<br>2. Choose <b>“Add to Home screen”</b> or <b>“Install app”</b><br>3. Tap <b>“Install”</b> 🎉${S.installEvt ? `<br><button class="btn" id="obInstall" style="margin-top:10px">Install now</button>` : ""}`;
  ob.innerHTML = `<button class="skip" id="obSkip">Skip</button><button class="oblang" onclick="setLang('ar')">🌐 العربية</button><div class="slides" id="obS">${SLIDES.map(s => `<div class="slide"><div class="art">${s.art}</div><h2>${s.t}</h2><p>${s.p}</p>
      ${s.steps ? `<div class="steps">${s.steps}</div>` : ""}
      ${s.install ? `<div class="tabsw"><button data-w="ios" class="${ios ? "on" : ""}">iPhone</button><button data-w="and" class="${ios ? "" : "on"}">Android</button></div><div class="steps" id="obInst">${installHTML(ios ? "ios" : "and")}</div>` : ""}${s.after || ""}</div>`).join("")}</div>
    <div class="dots">${SLIDES.map(() => "<i></i>").join("")}</div><button class="btn" id="obNext">Next</button>`;
  ob.classList.remove("hidden");
  const go = n => {
    i = clamp(n, 0, SLIDES.length - 1);
    ob.querySelectorAll(".slide").forEach(s => s.style.transform = `translateX(${-i * 100}%)`);
    ob.querySelectorAll(".dots i").forEach((d, k) => d.classList.toggle("on", k === i));
    $("#obNext").textContent = i === SLIDES.length - 1 ? "Let's start 🎣" : "Next";
  };
  const done = () => { track("new-user"); store.set("onboarded", true); ob.classList.add("hidden"); if (!S.loc) openLocSheet(); };
  const bindInst = () => { const b = $("#obInstall"); if (b) b.onclick = async () => { S.installEvt.prompt(); S.installEvt = null; }; };
  ob.querySelectorAll(".tabsw button").forEach(b => b.onclick = () => {
    ob.querySelectorAll(".tabsw button").forEach(x => x.classList.toggle("on", x === b));
    $("#obInst").innerHTML = installHTML(b.dataset.w); bindInst();
  });
  bindInst();
  $("#obNext").onclick = () => i === SLIDES.length - 1 ? done() : go(i + 1);
  $("#obSkip").onclick = done;
  let sx = null; const sl = $("#obS");
  sl.addEventListener("touchstart", e => sx = e.touches[0].clientX, { passive: true });
  sl.addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(i + (dx > 0 ? -1 : 1)); sx = null; });
  go(0);
}
$("#btnHelp").onclick = showOnboarding;
document.querySelector(".logo").onclick = () => { closeSheet(); S.dayIdx = 0; setTab("today"); };
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); S.installEvt = e; });

// ---------- تشغيل ----------
document.querySelectorAll("nav.tabs button").forEach(b => b.onclick = () => { if (b.dataset.tab !== "today") S.dayIdx = S.dayIdx; setTab(b.dataset.tab); });

render();
if (!store.get("onboarded", false)) showOnboarding();
load();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.loc && !S.loading && S.data && Date.now() - (S.seen || 0) > 10 * 60e3) { S.seen = Date.now(); load(); } });
setInterval(() => { if (S.loc && document.visibilityState === "visible") load(); }, 30 * 60e3);
window.TAYAR_TEST = { build, astroDay, jigCalc, seasonStatus, S, render };
})();
// نطلب من المتصفح يحفظ بيانات التطبيق (النقاط المحفوظة) بشكل دائم وما يمسحها لما تمتلي الذاكرة
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {}); } catch (e) {}
if ("serviceWorker" in navigator && location.protocol.startsWith("http") && !/\/t24\//.test(location.pathname)) navigator.serviceWorker.register("sw.js").catch(() => {});

try{if(window.navigator.standalone||matchMedia("(display-mode: standalone)").matches)track("open-installed");}catch(e){}
