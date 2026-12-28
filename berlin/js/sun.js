// Where the sun really stands, Berlin's clock, and the days on which it stands at a wanted spot. No pictures in here, only numbers.
// Formula: Jean Meeus, Astronomical Algorithms, chapter 25 (about 0.01 degrees), with the refraction of the air near the horizon.
const Sun = (() => {
  const R = Math.PI / 180, DAY = 864e5, mod = (v, m) => ((v % m) + m) % m, sin = a => Math.sin(a * R), cos = a => Math.cos(a * R)
  // ms (UTC), latitude, longitude -> az (0 north, 90 east), alt = height as the eye sees it, true = height without air, dec
  function at(ms, lat, lon) {
    const d = ms / DAY + 2440587.5 - 2451545, T = (d + 71 / 86400) / 36525 // 71 s: difference between the clock and the even time of astronomy
    const M = 357.52911 + T * (35999.05029 - .0001537 * T), O = 125.04 - 1934.136 * T
    const L = 280.46646 + T * (36000.76983 + .0003032 * T) + (1.914602 - T * (.004817 + .000014 * T)) * sin(M) + (.019993 - .000101 * T) * sin(2 * M) + .000289 * sin(3 * M) - .00569 - .00478 * sin(O)
    const e = 23.4392911 - .0130042 * T + .00256 * cos(O), ra = Math.atan2(cos(e) * sin(L), cos(L)) / R, dec = Math.asin(sin(e) * sin(L)) / R
    const H = 280.46061837 + 360.98564736629 * d - .00478 * sin(O) * cos(e) + lon - ra
    const h = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H)) / R - .0024, az = mod(Math.atan2(-cos(dec) * sin(H), sin(dec) * cos(lat) - cos(dec) * cos(H) * sin(lat)) / R, 360)
    const air = h > -1 ? 1.02 / Math.tan((h + 10.3 / (h + 5.11)) * R) / 60 : .6466 * Math.exp((h + 1) * 1.2)
    return { az, alt: h + Math.max(0, air), true: h, dec, ra: mod(ra, 360) } }
  // ---------- Berlin's clock: one hour ahead of UTC, two from the last Sunday in March to the last Sunday in October, 01:00 UTC
  const last = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0, 1)); return d.getTime() - d.getUTCDay() * DAY }
  const shift = ms => { const y = new Date(ms).getUTCFullYear(); return ms >= last(y, 2) && ms < last(y, 9) ? 72e5 : 36e5 }
  const toMs = (y, m, d, h = 0, min = 0, s = 0) => { const w = Date.UTC(y, m - 1, d, h, min, s); return w - shift(w - 36e5) }
  const parts = ms => { const d = new Date(ms + shift(ms)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes(), wd: d.getUTCDay() } }
  function parse(s) { const m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?)?$/.exec(s || ''); if (!m) return null; const v = m.slice(1).map(x => +(x || 0)), d = new Date(Date.UTC(v[0], v[1] - 1, v[2])); return d.getUTCMonth() !== v[1] - 1 || v[3] > 23 || v[4] > 59 || v[5] > 59 ? null : toMs(...v) }
  const two = v => String(v).padStart(2, '0'), clock = ms => { const p = parts(ms); return two(p.h) + ':' + two(p.min) }
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const date = ms => { const p = parts(ms); return `${p.d} ${MON[p.m - 1]}` }, full = ms => { const p = parts(ms); return `${WD[p.wd]}, ${date(ms)} ${p.y}` }
  const dayNo = ms => { const p = parts(ms); return Math.round(Date.UTC(p.y, p.m - 1, p.d) / DAY) }, midnight = n => { const d = new Date(n * DAY); return toMs(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()) }
  // the moment after noon when the sun sinks through a height; null if it does not on that day
  function sinks(ms, alt, lat, lon) { let a = midnight(dayNo(ms)) + 12 * 36e5, b = a; while (at(b, lat, lon).alt > alt) if ((b += 6e5) > a + 14 * 36e5) return null
    if (b === a) return null; a = b - 6e5; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (at(m, lat, lon).alt > alt) a = m; else b = m } return b }
  // ---------- the next days on which the sun stands at { az, alt }. Neighbouring days within `tol` degrees are one season.
  const apart = (p, q) => { const x = Math.sin((p.alt - q.alt) * R / 2), y = Math.sin((p.az - q.az) * R / 2); return 2 * Math.asin(Math.sqrt(x * x + cos(p.alt) * cos(q.alt) * y * y)) / R }
  function seasons(spot, from, lat, lon, tol = .6, days = 400) { const out = [], n0 = dayNo(from); let run = null
    for (let i = 0; i < days; i++) { const m0 = midnight(n0 + i), end = midnight(n0 + i + 1); let t = m0, b = 1e9; const test = x => { const d = apart(at(x, lat, lon), spot); if (d < b) { b = d; t = x } }
      for (let x = m0; x < end; x += 3e5) test(x)
      if (b < tol + 1.5) for (let x = t - 3e5, e = t + 3e5; x <= e; x += 6e4) if (x >= m0 && x < end) test(x)
      if (b < tol && t >= from) { if (!run) out.push(run = { first: t, last: t, best: t, off: b }); run.last = t; if (b < run.off) { run.off = b; run.best = t } } else run = null }
    return out }
  return { at, toMs, parts, parse, clock, date, full, dayNo, midnight, sinks, seasons, apart } })()
