// The route planner: saved points, the line of light, the small map, the flight through all points, the shot list.
// A point is { p: [x, y, z], yaw, tilt }: metres and degrees, yaw as in ?cam= (0 north, 90 west), tilt 0 = horizon, 90 = straight down.
const Route = (() => {
  const TITLE = document.title, LENS = 45.7 // vertical angle of a 24 mm drone lens at 16:9; pictures and flights look through it
  const el = id => document.getElementById(id), body = document.body.classList, V3 = (...a) => new THREE.Vector3(...a)
  const ask = new URLSearchParams(location.search), NAME = ask.get('route'), PLAY = ask.get('play'), KEY = 'berlin-flight:route:' + PLACE.id
  const EX = NAME !== null && typeof ROUTES !== 'undefined' && Object.hasOwn(ROUTES, NAME) ? ROUTES[NAME] : null
  let points = [], plan = null, listing = false, T = 0, frozen = null, veil = 0

  // ---------- saved in the browser. An example opened by its address never overwrites the own route of the place
  const store = EX ? KEY + ':' + NAME : KEY, stamp = EX ? JSON.stringify(EX.points) : ''
  const good = a => Array.isArray(a) && a.every(q => q && Array.isArray(q.p) && q.p.length === 3 && [...q.p, q.yaw, q.tilt].every(Number.isFinite))
  function load() { if (EX) points = structuredClone(EX.points); if (EX && PLAY !== null) return
    try { const s = JSON.parse(localStorage.getItem(store)); if (s && good(s.points) && (s.stamp || '') === stamp) points = s.points } catch {} }
  function save() { try { if (points.length) localStorage.setItem(store, JSON.stringify({ points, stamp })); else localStorage.removeItem(store) } catch {} }

  // ---------- what is in the way: walls and ground from the collision grid, crowns and trunks of the trees
  let forest = null
  const inTree = (x, y, z) => { if (!forest) { forest = new Map(); for (const s of window.TREE_LIST || []) { const k = Math.floor(s[0] / 12) * 4096 + Math.floor(s[1] / 12); forest.has(k) ? forest.get(k).push(s) : forest.set(k, [s]) } }
    if (y > 32) return false; const a = Math.floor(x / 12), b = Math.floor(z / 12)
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of forest.get((a + i) * 4096 + b + j) || []) if (y < s.h + .6 && Math.hypot(s[0] - x, s[1] - z) < (y < s.h * .28 ? 1 : s.h * s.w * .3 + .6)) return true
    return false }
  const wall = (x, y, z, r) => hit(x, y, z, 1.1) || (r > 1.1 && hit(x, Math.max(y, .25 + r * .6), z, r))
  // room for the drone: r metres, less close to the two saved points, which may be near a wall
  const clear = (q, a, b, r, trees) => { const e = Math.min(Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]), Math.hypot(q[0] - b[0], q[1] - b[1], q[2] - b[2])); if (e < .3) return true
    return !wall(...q, Math.min(r, 1.1 + e * .2)) && !(trees && e > 6 && inTree(...q)) }
  const seg = (p, q, a, b, r, trees, s = 1.2) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / s); for (let i = 1; i <= n; i++) if (!clear([0, 1, 2].map(k => lerp(p[k], q[k], i / n)), a, b, r, trees)) return false; return true }

  // the shortest free way around or over whatever stands between two points (A* in a coarse 3D grid)
  function search(a, b, r, trees) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), c = clamp(L / 45, 2.5, 8), m = 35 + L * .25, lim = PLACE.limits
    const lo = [0, 1, 2].map(k => Math.max(k === 1 ? 1 : lim[k][0], Math.min(a[k], b[k]) - (k === 1 ? 25 : m))), up = [0, 1, 2].map(k => Math.min(lim[k][1], Math.max(a[k], b[k]) + (k === 1 ? 90 : m)))
    const o = [0, 1, 2].map(k => a[k] - Math.max(0, Math.floor((a[k] - lo[k]) / c)) * c), N = [0, 1, 2].map(k => Math.floor((up[k] - o[k]) / c) + 1), id = q => (q[1] * N[2] + q[2]) * N[0] + q[0]
    const cell = p => p.map((v, k) => clamp(Math.round((v - o[k]) / c), 0, N[k] - 1)), at = q => q.map((v, k) => o[k] + v * c), un = i => { const x = i % N[0], t = (i - x) / N[0], z = t % N[2]; return [x, (t - z) / N[2], z] }
    const size = N[0] * N[1] * N[2], cost = new Float32Array(size).fill(1e9), prev = new Int32Array(size).fill(-1), shut = new Uint8Array(size), heap = [], S = id(cell(a)), E = cell(b), end = id(E), ep = at(E)
    const push = (f, i) => { let k = heap.push([f, i]) - 1; while (k) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u } }
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let s = k; for (const q of [2 * k + 1, 2 * k + 2]) if (q < heap.length && heap[q][0] < heap[s][0]) s = q; if (s === k) break; [heap[s], heap[k]] = [heap[k], heap[s]]; k = s } } return t }
    const far = p => Math.hypot(p[0] - ep[0], (p[1] - ep[1]) * 1.3, p[2] - ep[2]) * 1.15; cost[S] = 0; push(0, S); let n = 0
    while (heap.length && n++ < 45000) { const i = pop()[1]; if (i === end) break; if (shut[i]) continue; shut[i] = 1; const q = un(i), p = at(q)
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const w = [q[0] + x, q[1] + y, q[2] + z]; if (w.some((v, k) => v < 0 || v >= N[k])) continue
        const j = id(w); if (shut[j]) continue; const g = cost[i] + c * Math.hypot(x, y * 1.3, z); if (g >= cost[j] - 1e-3) continue; const t = at(w); if (!seg(p, t, a, b, r, trees, 2.4)) continue; cost[j] = g; prev[j] = i; push(g + far(t), j) } }
    if (prev[end] < 0) return null
    const P = [b]; for (let i = end; i !== S; i = prev[i]) P.push(at(un(i))); P.push(a); P.reverse()
    const out = [a]; for (let i = 0; i < P.length - 1;) { let j = P.length - 1; while (j > i + 1 && !seg(P[i], P[j], a, b, r, trees)) j--; out.push(P[j]); i = j } return out }
  // n knots along that way, pulled as round as the walls allow
  function round(P, n, a, b, r, trees) { const l = [0]; for (let i = 1; i < P.length; i++) l.push(l[i - 1] + Math.hypot(...[0, 1, 2].map(k => P[i][k] - P[i - 1][k])))
    const W = Array.from({ length: n + 1 }, (_, i) => { const d = l.at(-1) * i / n; let j = 1; while (j < P.length - 1 && l[j] < d) j++; const f = (d - l[j - 1]) / (l[j] - l[j - 1] || 1); return [0, 1, 2].map(k => lerp(P[j - 1][k], P[j][k], f)) })
    for (let t = 0; t < 80; t++) for (let i = 1; i < n; i++) { const q = [0, 1, 2].map(k => lerp(W[i][k], (W[i - 1][k] + W[i + 1][k]) / 2, .6)); if (seg(W[i - 1], q, a, b, r, trees) && seg(q, W[i + 1], a, b, r, trees)) W[i] = q }
    return W.slice(1, -1) }
  const known = new Map()
  function detour(a, b, n) { const k = [a, b].join(); if (!known.has(k)) { let w = null; for (const [r, t] of [[4, true], [2.4, true], [2.4, false], [1.3, false]]) { const P = search(a, b, r, t); if (P) { w = { P, r, t, W: {} }; break } } known.set(k, w) } const w = known.get(k); return w && { t: w.t, r: w.r, W: w.W[n] ||= round(w.P, n, a, b, w.r, w.t) } }

  // ---------- curves. Slopes for a curve through values y at t that never swings past them
  const slopes = (t, y) => { const n = t.length, d = [], m = Array(n).fill(0); for (let i = 0; i + 1 < n; i++) d.push((y[i + 1] - y[i]) / (t[i + 1] - t[i])); if (n < 3) return m.fill(d[0] || 0)
    for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const h = t[i] - t[i - 1], g = t[i + 1] - t[i], u = 2 * g + h, v = g + 2 * h; m[i] = (u + v) / (u / d[i - 1] + v / d[i]) }
    const e = (d0, m1) => { const v = 1.5 * d0 - .5 * m1; return v * d0 <= 0 ? 0 : v }; m[0] = e(d[0], m[1]); m[n - 1] = e(d[n - 2], m[n - 2]); return m }
  const herm = (a, b, ma, mb, h, u) => { const v = u * u, w = v * u; return (2 * w - 3 * v + 1) * a + (w - 2 * v + u) * h * ma + (3 * v - 2 * w) * b + (w - v) * h * mb }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
  function curve(knots) { // knots: { p, leg }, leg = the saved point it follows
    const n = knots.length, t = [0], P = knots.map(k => k.p); for (let i = 1; i < n; i++) t.push(t[i - 1] + Math.max(.02, Math.sqrt(Math.hypot(...[0, 1, 2].map(k => P[i][k] - P[i - 1][k])))))
    const M = [0, 1, 2].map(k => { const y = P.map(p => p[k]); if (k === 1) return slopes(t, y); const m = Array(n).fill(0); for (let i = 1; i < n - 1; i++) m[i] = (y[i] - y[i - 1]) / (t[i] - t[i - 1]) - (y[i + 1] - y[i - 1]) / (t[i + 1] - t[i - 1]) + (y[i + 1] - y[i]) / (t[i + 1] - t[i]); m[0] = 1.5 * (y[1] - y[0]) / (t[1] - t[0]) - .5 * m[1]; m[n - 1] = 1.5 * (y[n - 1] - y[n - 2]) / (t[n - 1] - t[n - 2]) - .5 * m[n - 2]; return m })
    const out = [{ p: P[0], leg: 0 }]; for (let i = 0; i + 1 < n; i++) { const h = t[i + 1] - t[i], c = Math.max(24, Math.ceil(h * h * 1.3)); for (let j = 1; j <= c; j++) out.push({ p: [0, 1, 2].map(k => herm(P[i][k], P[i + 1][k], M[k][i], M[k][i + 1], h, j / c)), leg: knots[i].leg }) } return out }

  // ---------- the flight: position, look and time for every 1/60 second
  function make() {
    const n = points.length; if (n < 2) return null
    const A = points.map(q => q.p), way = Array(n - 1).fill(null), tries = Array(n - 1).fill(0), shut = new Set(); let C
    for (let round = 0; round < 7; round++) { const kn = []; for (let i = 0; i < n; i++) { kn.push({ p: A[i], leg: i }); if (way[i]) for (const p of way[i].W) kn.push({ p, leg: i }) } C = curve(kn)
      const bad = new Set(); for (const s of C) if (!bad.has(s.leg) && !shut.has(s.leg) && !clear(s.p, A[s.leg], A[s.leg + 1], way[s.leg] ? Math.min(2.2, way[s.leg].r * .8) : 2.2, !way[s.leg] || way[s.leg].t)) bad.add(s.leg)
      if (!bad.size) break; for (const l of bad) { way[l] = detour(A[l], A[l + 1], 6 * 2 ** Math.min(3, tries[l]++)); if (!way[l]) shut.add(l) } }
    // where to look: if two neighbouring points look at the same thing, stay on it all the way; else turn evenly
    const yaw = [points[0].yaw * D2], tilt = points.map(q => q.tilt * D2), legs = Array.from({ length: n - 1 }, () => []); C.forEach((s, i) => { if (i) { if (s.leg !== C[i - 1].leg) legs[s.leg].push(C[i - 1]); legs[s.leg].push(s) } else legs[0].push(s) })
    const S = [], K = 22, poi = []; for (let i = 0; i < n - 1; i++) { const l = legs[i], a = A[i], b = A[i + 1], ya = yaw[i], yb = points[i + 1].yaw * D2, da = [-Math.sin(ya), -Math.cos(ya)], db = [-Math.sin(yb), -Math.cos(yb)], det = db[0] * da[1] - da[0] * db[1], ex = b[0] - a[0], ez = b[2] - a[2]
      let to = ya + wrap(yb - ya); poi[i] = null; l.u = [0]; for (let j = 1; j < l.length; j++) l.u.push(l.u[j - 1] + Math.hypot(...[0, 1, 2].map(k => l[j].p[k] - l[j - 1].p[k]))); l.len = l.u.at(-1); l.u = l.u.map((v, j) => l.len > .05 ? v / l.len : j / (l.length - 1))
      if (Math.abs(det) > .05) { const s = (db[0] * ez - ex * db[1]) / det, t = (da[0] * ez - ex * da[1]) / det, c = [a[0] + da[0] * s, a[2] + da[1] * s]; let near = 1e9; for (const q of l) near = Math.min(near, Math.hypot(q.p[0] - c[0], q.p[2] - c[1]))
        if (s > 3 && t > 3 && s < 900 && near > .4 * Math.min(s, t)) { const ha = a[1] - Math.tan(Math.min(tilt[i], 1.45)) * s, hb = b[1] - Math.tan(Math.min(tilt[i + 1], 1.45)) * t; let y = ya; l.look = l.map((q, j) => { const x = c[0] - q.p[0], z = c[1] - q.p[2]; y += wrap(Math.atan2(-x, -z) - y); return [y, clamp(Math.atan2(q.p[1] - lerp(ha, hb, l.u[j]), Math.hypot(x, z)), 0, Math.PI / 2)] }); if (Math.max(tilt[i], tilt[i + 1]) > 1.4) l.look = null; else { to = l.look.at(-1)[0]; poi[i] = c } } }
      yaw.push(to) }
    const q0 = [0]; for (let i = 0; i < n - 1; i++) q0.push(q0[i] + Math.max(.5, Math.hypot(legs[i].len, K * (yaw[i + 1] - yaw[i]), K * (tilt[i + 1] - tilt[i]))))
    const my = slopes(q0, yaw), mt = slopes(q0, tilt); legs.forEach((l, i) => l.forEach((s, j) => { if (i && !j) return; const h = q0[i + 1] - q0[i], k = l.look ? l.look[j] : [herm(yaw[i], yaw[i + 1], my[i], my[i + 1], h, l.u[j]), herm(tilt[i], tilt[i + 1], mt[i], mt[i + 1], h, l.u[j])]; S.push([...s.p, ...k, i]) }))
    // speed: calm on short legs, slower in bends, turns and climbs, gentle on the throttle
    const N = S.length, q = [0], v = [], d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mark = [0]
    for (let i = 1; i < N; i++) { q.push(q[i - 1] + Math.max(1e-4, Math.hypot(d3(S[i], S[i - 1]), K * (S[i][3] - S[i - 1][3]), K * (S[i][4] - S[i - 1][4])))); if (i === N - 1 || S[i + 1][5] !== S[i][5]) mark.push(i) }
    for (let i = 0; i < N; i++) { const a = S[Math.max(0, i - 3)], b = S[Math.min(N - 1, i + 3)], dq = q[Math.min(N - 1, i + 3)] - q[Math.max(0, i - 3)], ds = d3(a, b), turn = Math.hypot(b[3] - a[3], b[4] - a[4]); let c = clamp(4 + .6 * Math.sqrt(legs[S[i][5]].len), 5, 14)
      c = Math.min(c, .24 * dq / (turn + 1e-6), 4.5 * dq / (Math.abs(b[1] - a[1]) + 1e-6)); if (ds > .3) { const m = S[i], u = d3(a, m), w = d3(m, b); if (u > .1 && w > .1) { const cs = [0, 1, 2].reduce((t, k) => t + (m[k] - a[k]) * (b[k] - m[k]), 0) / u / w, bend = Math.acos(clamp(cs, -1, 1)) / ((u + w) / 2); c = Math.min(c, Math.sqrt(2.2 / (bend + 1e-4)) * dq / ds) } } v.push(Math.max(.4, c)) }
    v[0] = v[N - 1] = 0; for (let i = 1; i < N; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2.2 * (q[i] - q[i - 1]))); for (let i = N - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2.2 * (q[i + 1] - q[i])))
    const tm = [0]; for (let i = 1; i < N; i++) tm.push(tm[i - 1] + 2 * (q[i] - q[i - 1]) / (v[i] + v[i - 1] + 1e-6))
    const R = 60, blur = (f, s, edge) => { const w = Math.ceil(s * 2.6), g = []; let z = 0; for (let i = -w; i <= w; i++) { g.push(Math.exp(-i * i / 2 / s / s)); z += g.at(-1) } return f.map((_, i) => { let r = 0; for (let j = -w; j <= w; j++) { const k = i + j; r += g[j + w] * (k < 0 ? edge ? f[0] : 0 : k >= f.length ? edge ? f.at(-1) : 0 : f[k]) } return r / z }) }
    const look = (xs, ys, x, j) => { while (j < xs.length - 1 && xs[j] < x) j++; j = Math.max(1, j); return [ys(j - 1, j, clamp((x - xs[j - 1]) / (xs[j] - xs[j - 1] || 1), 0, 1)), j] }
    const pad = Math.ceil(.7 * R * 2.6), F = Math.ceil(tm.at(-1) * R), qt = []; let j = 1, r; for (let i = 0; i <= F; i++) { [r, j] = look(tm, (a, b, f) => lerp(q[a], q[b], f), i / R, j); qt.push(r) }
    let sp = Array(pad).fill(0); for (let i = 1; i <= F; i++) sp.push(qt[i] - qt[i - 1]); sp = blur(sp.concat(Array(pad).fill(0)), .7 * R, false); const Qs = [0]; for (const x of sp) Qs.push(Qs.at(-1) + x); const sc = q.at(-1) / Qs.at(-1); j = 1
    const raw = Qs.map(x => { [r, j] = look(q, (a, b, f) => [0, 1, 2, 3, 4].map(k => lerp(S[a][k], S[b][k], f)), x * sc, j); return r })
    const at = mark.map((m, i) => i === 0 ? 0 : i === n - 1 ? raw.length - 1 : Qs.findIndex(x => x * sc >= q[m])), want = points.map((o, i) => [...o.p, yaw[i], tilt[i]])
    // take the last corners out of the movement, and still pass exactly through every saved point
    let film, touch = -1; for (const s of [.45, .2, 0]) { const ch = [0, 1, 2, 3, 4].map(k => { let f = raw.map(o => o[k]); if (s) f = blur(f, s * R, true); const e = at.map((a, i) => want[i][k] - f[a]), m = slopes(at, e); let g = 0; return f.map((x, i) => { while (g < n - 2 && i > at[g + 1]) g++; return x + herm(e[g], e[g + 1], m[g], m[g + 1], at[g + 1] - at[g], (i - at[g]) / (at[g + 1] - at[g])) }) })
      film = raw.map((_, i) => [ch[0][i], ch[1][i], ch[2][i], ch[3][i], clamp(ch[4][i], 0, Math.PI / 2)]); touch = film.findIndex(f => hit(f[0], f[1], f[2], .9)); if (touch < 0) break }
    const dist = Array(n - 1).fill(0); for (let i = 1, g = 0; i < film.length; i++) { while (g < n - 2 && i > at[g + 1]) g++; dist[g] += d3(film[i], film[i - 1]) }
    let blocked = touch < 0 ? -1 : Math.max(0, at.findIndex(a => a >= touch) - 1)
    return { film, R, time: at.map(a => a / R), dist, length: (film.length - 1) / R, blocked, poi, detours: way.map(w => !!w) } }
  function pose(t) { const f = plan.film, x = clamp(t * plan.R, 0, f.length - 1), i = Math.min(f.length - 2, Math.floor(x)), c = f[i].map((v, k) => lerp(v, f[i + 1][k], x - i)); return { p: c.slice(0, 3), yaw: c[3], pitch: -c[4], roll: 0 } }

  // ---------- the line of light and its points
  const SOFT = Math.min(1, .13 / (PLACE.light.bloom || [.42])[0]) ** .5 // less bright where the place blooms more, so that the line stays thin
  const NEAR = 'smoothstep(2.5,9.,dist)*mix(1.,.6,smoothstep(150.,1100.,dist))'
  const LINE = [`attribute vec3 dir; attribute vec2 sd; uniform float px; varying vec2 s; varying float dist; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); vec3 t=mat3(modelViewMatrix)*dir; dist=length(v.xyz); v.xyz+=normalize(cross(t,v.xyz)+vec3(1e-6))*sd.x*7.*max(-v.z,.4)/px; s=sd; gl_Position=projectionMatrix*v; }`,
    `uniform float dim,end,total,time; varying vec2 s; varying float dist; void main(){ float d=abs(s.x)*7.; float run=mod(time*38.,total+260.)-60.; float g=exp(-pow((s.y-run)/22.,2.)); float core=1.-smoothstep(.55,1.55,d), halo=exp(-d*.62)*.30*(1.-smoothstep(5.,7.,d)); float a=(core*.92+halo*(1.+g))*dim*${NEAR}*(1.-smoothstep(end-2.,end,s.y)); gl_FragColor=vec4(mix(vec3(1.5,.74,.26),vec3(2.7,2.05,1.25)*(1.+1.4*g),core)*${SOFT.toFixed(3)}*a,a); }`]
  const DOTS = [`uniform float px,ratio; varying float dist; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); dist=length(v.xyz); gl_PointSize=20.*ratio; gl_Position=projectionMatrix*v; }`,
    `uniform float dim; varying float dist; void main(){ float d=length(gl_PointCoord-.5)*20.; float a=((1.-smoothstep(2.1,3.1,d))+exp(-d*.5)*.34*(1.-smoothstep(7.,10.,d)))*dim*${NEAR}; a=min(a,1.); gl_FragColor=vec4(mix(vec3(1.6,.8,.3),vec3(3.2,2.7,1.9),1.-smoothstep(2.1,3.4,d))*${SOFT.toFixed(3)}*a,a); }`]
  const uni = { px: { value: 600 }, ratio: { value: 1 }, end: { value: 0 }, total: { value: 1 }, time: { value: 0 } }; let group, lines = [], dots = [], tags = [], seen = [], turn = 0, thin = []
  function lights() { group = new THREE.Group(); scene.add(group); const mat = (s, dim, f) => new THREE.ShaderMaterial({ vertexShader: s[0], fragmentShader: s[1], uniforms: { ...uni, dim: { value: dim } }, transparent: true, depthWrite: false, depthFunc: f, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })
    for (const [dim, f] of [[1, THREE.LessEqualDepth], [.2, THREE.GreaterDepth]]) { lines.push(new THREE.Mesh(new THREE.BufferGeometry(), mat(LINE, dim, f))); dots.push(new THREE.Points(new THREE.BufferGeometry(), mat(DOTS, dim, f))) }
    for (const m of [...lines, ...dots]) { m.frustumCulled = false; m.renderOrder = 10; m.layers.set(1); group.add(m) } }
  function rebuild(grow) { plan = make(); const old = uni.end.value; for (const m of [...lines, ...dots]) m.geometry.dispose()
    const g = new THREE.BufferGeometry(); thin = []; let len = 0; if (plan) { let l = null; plan.film.forEach((f, i) => { const d = l ? Math.hypot(f[0] - l[0], f[1] - l[1], f[2] - l[2]) : 9; if (d > 1.2 || (i === plan.film.length - 1 && d > .05)) { if (l) len += d; l = f; thin.push([f[0], f[1], f[2], len]) } }) }
    const P = [], T = [], s = [], ix = []; thin.forEach((p, i) => { const a = thin[Math.max(0, i - 1)], b = thin[Math.min(thin.length - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; for (const e of [-1, 1]) { P.push(p[0], p[1], p[2]); T.push((b[0] - a[0]) / h, (b[1] - a[1]) / h, (b[2] - a[2]) / h); s.push(e, p[3]) } if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i) })
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('dir', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('sd', new THREE.Float32BufferAttribute(s, 2)); g.setIndex(ix); for (const m of lines) { m.geometry = g; m.visible = thin.length > 1 }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(q => q.p), 3)); for (const m of dots) { m.geometry = pg; m.visible = points.length > 0 }
    uni.total.value = len; uni.end.value = grow ? Math.min(old, len + 3) : len + 3
    const box = el('nums'); while (tags.length > points.length) tags.pop().remove(); while (tags.length < points.length) { const t = document.createElement('i'); t.textContent = tags.length + 1; box.append(t); tags.push(t) } seen = points.map(() => 1); base || paintBase() }
  const v = { a: null }
  function label() { v.a = v.a || V3(); if (points.length) { const i = turn++ % points.length, a = camera.position, p = points[i].p, d = Math.hypot(p[0] - a.x, p[1] - a.y, p[2] - a.z), n = Math.min(300, Math.ceil(d / 2)); let ok = 1; for (let k = 1; k < n - 1; k++) if (hit(lerp(a.x, p[0], k / n), lerp(a.y, p[1], k / n), lerp(a.z, p[2], k / n), .2)) { ok = 0; break } seen[i] = ok }
    camera.updateMatrixWorld(); points.forEach((q, i) => { const a = v.a.set(...q.p).project(camera), s = tags[i].style, out = a.z > 1 || Math.abs(a.x) > 1.05 || Math.abs(a.y) > 1.05 || ((1 - a.x) / 2 * innerWidth < 205 && (1 - a.y) / 2 * innerHeight < 205); s.opacity = out ? 0 : seen[i] ? .95 : .3; if (!out) s.transform = `translate(${((a.x + 1) / 2 * innerWidth + 8).toFixed(1)}px,${((1 - a.y) / 2 * innerHeight - 21).toFixed(1)}px)` }) }

  // ---------- the small map: houses, water and streets of the place, faint; north is up
  let base = null, mv = null, odd = 0
  function paintBase() { base = document.createElement('canvas'); base.width = RW; base.height = RH; const g = base.getContext('2d'), im = g.createImageData(RW, RH), d = new Uint32Array(im.data.buffer); for (let i = 0; i < d.length; i++) d[i] = river[i] === 1 ? 0x80f0c896 : topG[i] > 3 ? 0x66e6f0fa : 0; g.putImageData(im, 0, 0)
    g.translate(-RX, -RZ); g.lineCap = g.lineJoin = 'round'; for (const e of roads) { if (e.t.area) continue; const big = /primary|secondary|tertiary/.test(e.t.highway); if (!big && !/residential|living|unclassified|pedestrian/.test(e.t.highway)) continue; g.strokeStyle = big ? '#fff6e045' : '#fff6e026'; g.lineWidth = big ? 9 : 5; g.beginPath(); line(e).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke() } }
  function map(dt) { const c = el('mini'), S = c.clientWidth, r = Math.min(2, devicePixelRatio); if (!S) return; if (c.width !== Math.round(S * r)) c.width = c.height = Math.round(S * r)
    const all = [D.p, ...points.map(q => q.p)], x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0])), z0 = Math.min(...all.map(p => p[2])), z1 = Math.max(...all.map(p => p[2])), to = [(x0 + x1) / 2, (z0 + z1) / 2, Math.max(150, Math.hypot(x1 - x0, z1 - z0) * .5 * 1.35)]
    mv = mv ? mv.map((q, i) => q + (to[i] - q) * (1 - Math.exp(-dt * 3))) : to; if (odd++ % 2) return
    const g = c.getContext('2d'), k = S / 2 / mv[2], X = x => (x - mv[0]) * k + S / 2, Y = z => (z - mv[1]) * k + S / 2; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, S, S); const sh = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); sh.addColorStop(0, '#0a0f1e80'); sh.addColorStop(.6, '#0a0f1e59'); sh.addColorStop(1, '#0a0f1e00'); g.fillStyle = sh; g.fillRect(0, 0, S, S)
    if (base) g.drawImage(base, X(RX), Y(RZ), RW * k, RH * k); g.globalCompositeOperation = 'destination-in'; const mk = g.createRadialGradient(S / 2, S / 2, S * .3, S / 2, S / 2, S / 2); mk.addColorStop(0, '#000'); mk.addColorStop(1, '#0000'); g.fillStyle = mk; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over'
    g.lineCap = g.lineJoin = 'round'; if (thin.length > 1) { g.strokeStyle = '#ffdf9e'; g.lineWidth = 1.3; g.beginPath(); thin.forEach((p, i) => { if (i % 4 === 0 || i === thin.length - 1) g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[2])) }); g.stroke() }
    g.font = '500 10px "Avenir Next","Segoe UI",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; points.forEach((q, i) => { const x = X(q.p[0]), y = Y(q.p[2]), a = q.yaw * D2, sx = -Math.sin(a), sy = -Math.cos(a), l = 4 + 7 * Math.cos(q.tilt * D2); g.strokeStyle = '#ffdf9e99'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + sx * l, y + sy * l); g.stroke(); g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); g.fillText(i + 1, x - sx * 9, y - sy * 9) })
    g.save(); g.translate(X(D.p[0]), Y(D.p[2])); g.rotate(-D.yaw); g.fillStyle = '#fff'; g.shadowColor = '#000a'; g.shadowBlur = 4; g.beginPath(); g.moveTo(0, -6.5); g.lineTo(4.2, 4.5); g.lineTo(0, 2.4); g.lineTo(-4.2, 4.5); g.fill(); g.restore() }

  // ---------- words, only when they help
  let hush = 0; const say = s => { body.add('quiet'); el('say').textContent = s; el('say').className = 'on'; clearTimeout(hush); hush = setTimeout(() => el('say').className = '', 4200) }
  const WIND = ['North', 'North-northeast', 'Northeast', 'East-northeast', 'East', 'East-southeast', 'Southeast', 'South-southeast', 'South', 'South-southwest', 'Southwest', 'West-southwest', 'West', 'West-northwest', 'Northwest', 'North-northwest']
  const span = s => { s = Math.round(s); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s' }
  function facts(q, i) { const b = Math.round(((-q.yaw % 360) + 360) % 360) % 360, t = Math.round(q.tilt); return { height: Math.max(0, Math.round(q.p[1])) + ' m above the ground', direction: `${WIND[Math.round(b / 22.5) % 16]}, ${b}°`, tilt: t === 0 ? '0°, at the horizon' : t === 90 ? '90°, straight down' : t + '° down', next: plan && i < points.length - 1 ? `${Math.round(plan.dist[i])} m, ${span(plan.time[i + 1] - plan.time[i])}` : '', pos: `${(PLACE.origin[0] - q.p[2] / 111132).toFixed(6)}, ${(PLACE.origin[1] + q.p[0] / 67759.6).toFixed(6)}` } }
  const place1 = () => PLACES.find(p => p.id === PLACE.id).title, sum = () => `${points.length} point${points.length > 1 ? 's' : ''}` + (plan ? `, ${Math.round(plan.dist.reduce((a, b) => a + b, 0))} m, ${span(plan.length)}` : '')
  // ---------- when to go: the days on which the real sun stands where the picture needs it
  // The spot is the sun of the picture: the one of the place (PLACE.sunAt), or the real one while &when or L is on. The point is the one that has it nearest to the middle.
  function sunPoint(spot) { const R = Math.PI / 180, ty = Math.tan(LENS / 2 * R), dir = (az, alt) => [Math.sin(az * R) * Math.cos(alt * R), Math.sin(alt * R), -Math.cos(az * R) * Math.cos(alt * R)], s = dir(spot.az, spot.alt); let best = null
    points.forEach((q, i) => { const b = -q.yaw, f = dir(b, -q.tilt), r = dir(b + 90, 0), u = dir(b, 90 - q.tilt), dot = v => v[0] * s[0] + v[1] * s[1] + v[2] * s[2], z = dot(f); if (z <= 0) return; const x = dot(r) / z / ty / (16 / 9), y = dot(u) / z / ty; if (Math.abs(x) > .97 || Math.abs(y) > .97) return
      // houses hide it: then it does not belong in this picture. A figure in front of it is meant to be there, so it is enough that it is free a little beside
      const open = [0, -3.5, 3.5].some(o => { const v = dir(spot.az + o, Math.max(spot.alt, 1)); for (let t = 3; t < 900; t += t < 250 ? 1.5 : 4) { const p = q.p.map((w, k) => w + v[k] * t); if (gi(p[0], p[2]) < 0) break; if (hit(p[0], p[1], p[2], .2)) return false } return true })
      const off = Math.hypot(x * 16 / 9, y); if (open && (!best || off < best.off)) best = { i, off } }); return best }
  function whenToGo() { const [la, lo] = PLACE.origin, from = Day.today(), n0 = Sun.dayNo(from), marked = EX && EX.sun && points[EX.sun.point - 1] && JSON.stringify(points[EX.sun.point - 1]) === JSON.stringify(EX.points[EX.sun.point - 1]) ? EX.sun : null, fixed = PLACE.sunAt && { az: PLACE.sunAt[0], alt: PLACE.sunAt[1] }, real = Day.on && Day.sun.alt > -.3 ? Day.sun : null
    let spot = null, at = null, words = ''; if (marked && fixed) { spot = fixed; at = marked.point - 1; words = marked.words } else for (const s of [real, fixed]) if (s && !spot) { const b = sunPoint(s); if (b) { spot = s; at = b.i; words = `where picture ${b.i + 1} needs it` } }
    const left = ms => { const n = Sun.dayNo(ms) - n0; return n === 0 ? 'That is today' : n === 1 ? 'That is tomorrow, 1 day left' : `${n} days left from today` }
    if (!spot) { let t = Sun.sinks(from, -.27, la, lo); if (t < from) t = Sun.sinks(from + 864e5, -.27, la, lo); return ['Go on any day', `The sun is in none of these pictures. The next sunset is ${Sun.dayNo(t) === n0 ? 'today' : 'tomorrow'} at ${Sun.clock(t)}, and the blue hour lasts until ${Sun.clock(Sun.sinks(t, -6, la, lo))}.`] }
    const S = Sun.seasons(spot, from, la, lo); if (!S.length) return ['The sun never stands there', `In Berlin the real sun does not come to the spot it has in picture ${at + 1}, on no day of the year.`]
    const a = S[0], b = S[1], days = r => r.first === r.last ? Sun.date(r.first) : `${Sun.date(r.first)} to ${Sun.date(r.last)}`
    return [`Go on ${Sun.full(a.best)}, at ${Sun.clock(a.best)}`, `${left(a.best)}. Seen from point ${at + 1}, the sun then stands ${words}.`, a.first === a.last && !b ? '' : `Nearly as good: ${a.first === a.last ? `${days(b)} at about ${Sun.clock(b.best)}` : days(a) + (b ? `, and again ${days(b)} at about ${Sun.clock(b.best)}` : '')}.`].filter(Boolean) }
  const text = () => [`${place1()}: shot list`, sum(), '', ...whenToGo(), '', ...points.flatMap((q, i) => { const f = facts(q, i); return [`${i + 1}. ${f.pos}`, `   Height: ${f.height}`, `   Direction: ${f.direction}`, `   Camera tilt: ${f.tilt}`, ...(f.next ? [`   To point ${i + 2}: ${f.next}`] : []), ''] }), 'Map data © OpenStreetMap contributors'].join('\n')
  async function copy() { const b = el('copy'), s = text(); let ok = false; try { await navigator.clipboard.writeText(s); ok = true } catch { const t = document.createElement('textarea'); t.value = s; el('list').append(t); t.select(); ok = document.execCommand('copy'); t.remove() } b.textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(() => b.textContent = 'Copy', 1800) }

  // ---------- the shot list
  const pics = new Map()
  function picture(q) { const k = JSON.stringify(q) + Day.stamp; if (pics.has(k)) return pics.get(k); const fov = camera.fov, vis = [drone.visible, group.visible], p = camera.position.clone(), r = camera.rotation.clone(); drone.visible = group.visible = false
    renderer.setPixelRatio(1); renderer.setSize(1280, 720, false); composer.setPixelRatio(1); composer.setSize(1280, 720); camera.aspect = 16 / 9; camera.fov = LENS; camera.updateProjectionMatrix(); glowMat.uniforms.px.value = 360 / Math.tan(LENS * D2 / 2)
    setCam({ p: q.p, yaw: q.yaw * D2, pitch: -q.tilt * D2 }); draw(); const s = renderer.domElement.toDataURL('image/jpeg', .9); pics.set(k, s); camera.fov = fov; camera.position.copy(p); camera.rotation.copy(r); [drone.visible, group.visible] = vis; resize(); return s }
  async function open() { if (!points.length) return say('No points yet. P saves one'); still(); listing = true; body.add('listing'); el('say').className = ''; const L = el('list'), mk = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e }
    const bar = mk('nav'); for (const [id, s, f] of [['print', 'Print', () => print()], ['copy', 'Copy', copy], ['shut', 'Back to the flight', close]]) { const b = mk('button', '', s); b.id = id; b.type = 'button'; b.onclick = f; bar.append(b) }
    const head = mk('header'); head.append(mk('h1', '', place1()), mk('p', '', 'Shot list: ' + sum()), bar); const go = mk('section'); whenToGo().forEach((s, i) => go.append(mk(i ? 'p' : 'h2', '', s))); const ol = mk('ol'), im = points.map((q, i) => { const li = mk('li'), f = facts(q, i), fig = mk('div', 'pic'), img = mk('img'), dl = mk('dl'); img.alt = `View from point ${i + 1}`; fig.append(img); for (const [a, b] of [['Height', f.height], ['Direction', f.direction], ['Camera tilt', f.tilt], ...(f.next ? [['To point ' + (i + 2), f.next]] : []), ['Position', f.pos]]) dl.append(mk('dt', '', a), mk('dd', '', b)); const t = mk('div', 'txt'); t.append(mk('h2', '', i + 1), dl); li.append(fig, t); ol.append(li); return img })
    L.replaceChildren(head, go, ol, mk('footer', '', 'Pictures: 24 mm lens. Map data © OpenStreetMap contributors')); L.hidden = false; L.scrollTop = 0; L.focus(); document.title = place1() + ', shot list'
    const mine = points.slice(); for (let i = 0; i < mine.length && listing; i++) { await new Promise(d => setTimeout(d, 0)); if (listing) im[i].src = picture(mine[i]) } }
  function close() { listing = false; body.remove('listing'); el('list').hidden = true; document.title = TITLE; renderer.domElement.focus?.(); if (document.activeElement) document.activeElement.blur() }

  // ---------- flying the route
  const look = f => { lens = f; resize() }
  const still = () => { for (const k in keys) keys[k] = false; D.v = [0, 0, 0]; D.w = [0, 0, 0]; D.yv = D.tv = 0 }
  function play(at = null) { if (!plan) return say(points.length ? 'One more point, then Enter flies the route' : 'P saves a point. Two or more make a route'); if (plan.blocked >= 0) return say(`No free way from point ${plan.blocked + 1} to ${plan.blocked + 2}`)
    still(); frozen = at; T = at ?? -.7; mode = 'play'; blend = 1; body.add('playing'); el('say').className = ''; drone.visible = group.visible = false; look(LENS) }
  function stop() { mode = 'fly'; body.remove('playing'); body.add('fly', 'quiet'); drone.visible = group.visible = true; look(58); veil = 1; still() }
  function step(dt) { if (frozen === null) T += dt; const e = plan.length; setCam(pose(T)); el('fade').style.opacity = frozen !== null ? 0 : T < 0 ? clamp(-T / .6, 0, 1) : clamp((T - e - 1) / .6, 0, 1); if (frozen === null && T > e + 1.65) stop() }

  // ---------- keys. true = the key was for the planner
  function key(e) { const c = e.code
    if (listing) { if (!e.repeat && (c === 'KeyC' || c === 'Escape')) { e.preventDefault(); close() } return true }
    if (mode === 'play') { if (frozen !== null) return true; e.preventDefault(); if (!e.repeat) stop(); return true }
    if (!started || CAM || TOUR !== null) return false
    const tour = mode === 'tour'; if (!/^(KeyP|KeyC|Backspace|Enter|NumpadEnter)$/.test(c) || (tour && (!points.length || !/Enter|KeyC/.test(c)))) return false
    e.preventDefault(); if (e.repeat) return true; if (tour) { endTour(); blend = 1; el('fade').style.opacity = 0 }
    if (c === 'KeyP') { const f = v => Math.round(v * 100) / 100, q = { p: D.p.map(f), yaw: f(wrap(D.yaw) / D2), tilt: f((D.tilt || 0) / D2) }, l = points.at(-1); if (l && Math.hypot(...q.p.map((v, i) => v - l.p[i])) < .5 && Math.abs(wrap((q.yaw - l.yaw) * D2)) + Math.abs(q.tilt - l.tilt) * D2 < .03) { say('This point is already saved'); return true }
      points.push(q); save(); rebuild(true); const n = points.length; say(plan && plan.blocked >= 0 ? `No free way from point ${plan.blocked + 1} to ${plan.blocked + 2}. Backspace removes the last point` : n === 1 ? 'Point 1 saved. Backspace removes it' : `Point ${n} saved. Enter flies the route, C opens the shot list`) }
    else if (c === 'Backspace') { if (points.length) { points.pop(); save(); rebuild(); say(`Point ${points.length + 1} removed`) } } else if (c === 'KeyC') open(); else play()
    return true }
  addEventListener('pointerdown', () => { if (mode === 'play' && frozen === null) stop() })

  function begin() { load(); lights(); if (CAM || TOUR !== null) { group.visible = false; return } rebuild(); const at = PLAY === null ? NaN : parseFloat(PLAY)
    if (NAME !== null && !EX) console.warn(`No route "${NAME}" in places/${PLACE.id}/routes.js`)
    if (EX || (plan && at >= 0)) { const q = points[0], a = q.yaw * D2, s = EX && EX.from; D.p = s ? s.slice(0, 3) : [q.p[0] + Math.sin(a) * 24, q.p[1] + 9, q.p[2] + Math.cos(a) * 24]; D.yaw = (s ? s[3] : q.yaw) * D2; D.tilt = (s ? s[4] : 8) * D2; while (hit(...D.p) && D.p[1] < 290) D.p[1] += 2; still(); mode = 'fly'; blend = 1; document.body.className = 'fly direct'; setTimeout(() => body.add('quiet'), 9000)
      if (at >= 0 && plan) { play(PLAY === '1' ? null : at); if (frozen !== null) body.add('frozen') } } }
  function frame(dt) { const on = mode === 'fly'; group.visible = on; if (!on) return; if (veil > 0) { veil = Math.max(0, veil - dt / .5); el('fade').style.opacity = veil }
    uni.px.value = innerHeight * ratio / 2 / Math.tan(camera.fov * D2 / 2) / Math.max(1, ratio); uni.ratio.value = Math.max(1, ratio); uni.time.value = U.time.value; const end = uni.total.value + 3; uni.end.value = Math.min(end, uni.end.value + dt * Math.max(25, (end - uni.end.value) * 3.5)); label(); map(dt) }
  return { key, begin, frame, step, play, pose, text, get listing() { return listing }, get frozen() { return frozen }, get points() { return points }, get plan() { return plan }, get T() { return T } }
})()
