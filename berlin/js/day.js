// The real light: &when=2027-05-26T20:40 (Berlin time), &lapse, the key L. js/sun.js says where the sun stands, this file makes the light of that moment.
// Every material has a second version of itself (#define REAL in js/shaders.js). It is used only while the real sun is on, so the places keep their own light.
// Light depends on the sun's height alone: KEYS below, one row per height. Sky colours are colours on the screen.
const DAY_U = { uSun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Vector3() }, ambU: { value: new THREE.Vector3() }, ambD: { value: new THREE.Vector3() }, glowC: { value: new THREE.Vector3() }, cloudS: { value: new THREE.Vector3() }, cloudO: { value: new THREE.Vector3() }, discC: { value: new THREE.Vector4() }, lampP: { value: new THREE.Vector4() }, dayP: { value: new THREE.Vector4() }, skyVol: { value: null }, shTex: { value: null } }
Object.assign(U, DAY_U)
const Day = (() => {
  const [LAT, LON] = PLACE.origin, ask = new URLSearchParams(location.search), D = Math.PI / 180
  const WHEN = Sun.parse(ask.get('when')), LAPSE = ask.get('lapse'), LONG = 15 // seconds from the afternoon to the night
  if (ask.get('when') && WHEN === null) console.warn('when= needs a date and a time like 2027-05-26T20:40')
  const today = () => { const t = Sun.parse(ask.get('today')); return t === null ? Date.now() : t }
  // ---------- the light by the sun's height in degrees.
  // sky: towards the sun | 90 degrees beside it | opposite, each at 0, 5, 15, 40 degrees up; then straight up
  // sun, up, down = light from the sun, from the sky, from below; glow = light from the bright horizon; cs, co = clouds near the sun, opposite
  const KEYS = [
    [-14, '3a3444 2a2e48 182240 0c1632 | 2b2c42 1e2542 121c38 0a132c | 272a40 1b223e 111a34 09122a | 080f25', [0, 0, 0], [.076, .088, .142], [.044, .040, .052], [0, 0, 0], [.05, .045, .07], [.045, .045, .07]],
    [-9, '8a5550 755c66 464c74 1c3062 | 2f365a 2c3a64 1e3062 11234c | 202b50 1f2f58 192a54 0f2048 | 0c1b40', [0, 0, 0], [.105, .132, .245], [.046, .046, .070], [.03, .013, .016], [.20, .10, .13], [.05, .055, .10]],
    [-6, 'd8704a cc8a70 86799a 3a5290 | 565680 56608f 3d5389 203a70 | 34406e 3a4a7c 2e447c 1b3466 | 172d60', [0, 0, 0], [.155, .205, .41], [.052, .054, .088], [.12, .055, .055], [.72, .26, .20], [.10, .10, .19]],
    [-3.5, 'f08446 f0a468 bd9c9c 5a70a2 | 7f7090 847ea2 6076a6 38568e | 505e8c 606c9e 4c6699 304e86 | 284680', [0, 0, 0], [.25, .31, .54], [.082, .080, .120], [.26, .125, .105], [1.7, .62, .34], [.26, .23, .36]],
    [-1.5, 'fa9048 fcae5c dcae94 7a8cb2 | a07c90 a68ca4 7f8fb4 4f6e9e | 66709c 8582ac 6a7eae 40609a | 345790', [0, 0, 0], [.34, .37, .56], [.110, .104, .140], [.36, .17, .125], [2.5, 1.05, .46], [.52, .42, .54]],
    [.3, 'ff9c48 ffb858 eec28e 919fbe | bd9090 c4a2a2 97a2c0 5c7cac | 827fa2 a090b2 8290ba 4d6fa4 | 40669c', [.75, .27, .09], [.41, .41, .56], [.150, .134, .152], [.34, .16, .10], [2.7, 1.45, .62], [.85, .62, .66]],
    [2.5, 'ffb254 ffca66 f3d8a0 a0b0c6 | ce a694 ccb2a4 a6b2c4 678cb8 | 9690aa ac9eb6 909fc2 587cb0 | 4a73aa'.replace('ce a694', 'cea694'), [1.75, .84, .32], [.46, .46, .58], [.19, .168, .168], [.22, .11, .06], [2.7, 1.75, .85], [1.15, .86, .80]],
    [6, 'ffd490 fee0a4 e2d6c2 94b0ce | dfcab8 cacac8 9db6d2 628fc2 | bab6c6 b8b8cc 8ea8cc 5683b8 | 4a7ab2', [2.3, 1.38, .66], [.50, .51, .63], [.225, .205, .20], [.09, .05, .03], [2.4, 1.95, 1.35], [1.5, 1.25, 1.15]],
    [14, 'f8e6c4 eee4ce c8d4de 80a9d4 | dedcd8 c2cfdc 8fb4da 5c8dc6 | cdd2dc b6c6dc 86abd6 5484be | 4a7cb8', [2.5, 1.86, 1.14], [.52, .58, .74], [.265, .25, .235], [0, 0, 0], [2.3, 2.15, 1.9], [1.75, 1.65, 1.6]],
    [28, 'ece8dc dde4e6 acc9e4 70a1d6 | d8e2e8 b9d1e6 85afdc 5589c8 | cedae6 aac8e4 7aa7da 4c80c2 | 4578ba', [2.5, 2.06, 1.46], [.54, .64, .84], [.29, .275, .25], [0, 0, 0], [2.3, 2.25, 2.1], [1.9, 1.88, 1.86]],
    [60, 'e2eaee cadeec 98c0e4 639ad4 | d2e1eb afcde8 7aaade 4c84c8 | cbdcea a3c6e6 70a3da 457dc2 | 3e74b8', [2.5, 2.16, 1.66], [.54, .66, .90], [.30, .29, .265], [0, 0, 0], [2.3, 2.3, 2.25], [2., 2., 2.]]]
  const N = KEYS.length
  // back through the film curve (ACES as in three.js), so that the screen shows these very colours
  const inv = m => { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, q = a * A + b * B + c * C; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / q) }
  const mul = (m, v) => [0, 1, 2].map(k => m[k * 3] * v[0] + m[k * 3 + 1] * v[1] + m[k * 3 + 2] * v[2])
  const IN = inv([.59719, .35458, .04823, .076, .90834, .01566, .0284, .13383, .83777]), OUT = inv([1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602])
  const film = c => mul(IN, mul(OUT, c.map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).map(y => { y = clamp(y, .0002, .955); const a = 1 - .983729 * y, b = .0245786 - .432951 * y, c = -.000090537 - .238081 * y; return (-b + Math.sqrt(b * b - 4 * a * c)) / 2 / a })).map(v => clamp(v * .6, .0003, 6))
  function skyVolume() { const W = 48, H = 48, C = KEYS.map(k => k[1].replace(/\|/g, ' ').trim().split(/\s+/).map(h => hex('#' + h))), EL = [0, 5, 15, 40, 90], data = new Uint16Array(W * H * N * 4), sm = t => t * t * (3 - 2 * t); let o = 0
    for (let k = 0; k < N; k++) for (let j = 0; j < H; j++) { const el = ((j + .5) / H) ** 2 * 90; let i = 0; while (i < 3 && el > EL[i + 1]) i++; const t = clamp((el - EL[i]) / (EL[i + 1] - EL[i]), 0, 1), col = s => C[k][i > 2 ? 12 : s * 4 + i + 1].map((v, q) => lerp(C[k][s * 4 + i][q], v, i > 2 ? 1 - (1 - t) ** 1.6 : t))
      const [S, B, A] = [0, 1, 2].map(col); for (let x = 0; x < W; x++) { const az = (x + .5) / W * Math.PI, ws = (.5 + .5 * Math.cos(az)) ** 4, wb = sm(clamp((Math.PI - az) / Math.PI * 1.7, 0, 1)), c = film([0, 1, 2].map(q => lerp(lerp(A[q], B[q], wb), S[q], ws))); for (const v of c) data[o++] = THREE.DataUtils.toHalfFloat(v); data[o++] = 15360 } }
    const t = new THREE.Data3DTexture(data, W, H, N); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.skyVol.value = t }

  // ---------- shadows. One picture of the city from above holds the height of everything. From it comes, for every square metre, the height up to
  // which it lies in the shade: h(p) = max over s of (height(p + s) - s * tan(sun)). Doubling the step finds 2 km in 11 small passes.
  const QV = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }'
  let hTex, pp, quad, still = null, qs, qc
  function heights() { const k = Math.min(1, 2048 / RW), w = Math.round(RW * k), h = Math.round(RH * k), rt = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false })
    pp = [rt(), rt()]; hTex = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RedFormat })
    const over = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { r: { value: new THREE.Vector4(RX, RZ, RW, RH) } }, vertexShader: `uniform vec4 r; varying float y; void main(){ mat4 m=modelMatrix;
#ifdef USE_INSTANCING
 m=m*instanceMatrix;
#endif
 vec4 w=m*vec4(position,1.); y=w.y; vec2 p=(w.xz-r.xy)/r.zw*2.-1.; gl_Position=vec4(p,-w.y/600.,1.); }`, fragmentShader: 'varying float y; void main(){ gl_FragColor=vec4(y,0.,0.,1.); }' })
    const all = new THREE.OrthographicCamera(-9e3, 9e3, 9e3, -9e3, 0, 2e4); all.position.y = 9e3; all.rotation.x = -Math.PI / 2; all.updateMatrixWorld()
    const seen = scene.children.map(c => c.visible); for (const c of scene.children) c.visible = !!c.userData.casts; pass(() => { scene.overrideMaterial = over; renderer.setClearColor(0, 0); renderer.setRenderTarget(hTex); renderer.clear(); renderer.render(scene, all); scene.overrideMaterial = null }); scene.children.forEach((c, i) => c.visible = seen[i])
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, o: { value: new THREE.Vector2() }, drop: { value: 0 }, first: { value: 0 } }, vertexShader: QV, fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform vec2 o; uniform float drop,first; void main(){ vec2 q=u+o; float b=q.x<0.||q.y<0.||q.x>1.||q.y>1.?-90.:texture2D(t,q).r-drop; gl_FragColor=vec4(first>.5?b:max(texture2D(t,u).r,b),0.,0.,1.); }' })); quad.frustumCulled = false; qs = new THREE.Scene(); qs.add(quad); qc = new THREE.Camera() }
  function pass(f) { const t = renderer.getRenderTarget(), a = renderer.autoClear, c = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), tm = renderer.toneMapping; renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping; f(); renderer.toneMapping = tm; renderer.setRenderTarget(t); renderer.setClearColor(c, al); renderer.autoClear = a }
  function shadows() { if (now.alt < -1) return; const k = now.az.toFixed(3) + now.alt.toFixed(3); if (k === still) return; still = k; if (!hTex) heights(); const x = Math.sin(now.az * D), z = -Math.cos(now.az * D), tan = Math.tan(Math.max(now.alt, .15) * D), u = quad.material.uniforms; let src = hTex, a = 0
    pass(() => { for (let i = 0, s = 1.6; i < 12; i++) { u.first.value = i ? 0 : 1; u.t.value = src.texture; u.o.value.set(x * s / RW, z * s / RH); u.drop.value = s * tan; renderer.setRenderTarget(pp[a]); renderer.render(qs, qc); src = pp[a]; a = 1 - a; s = i ? s * 2 : 1 } }); U.shTex.value = src.texture }

  // ---------- one moment
  let on = false, ms = 0, now = null, bloomed = null; const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
  function set(t) { ms = t; now = Sun.at(t, LAT, LON); const h = now.alt, ca = Math.cos(h * D); let i = 0; while (i < N - 2 && h > KEYS[i + 1][0]) i++; const f = clamp((h - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]), 0, 1), v3 = (u, q, m = 1) => U[u].value.fromArray(KEYS[i][q].map((v, n) => lerp(v, KEYS[i + 1][q][n], f) * m))
    U.uSun.value.set(Math.sin(now.az * D) * ca, Math.sin(h * D), -Math.cos(now.az * D) * ca); v3('sunC', 2, ss(-.45, .5, h)); v3('ambU', 3); v3('ambD', 4); v3('glowC', 5); v3('cloudS', 6); v3('cloudO', 7)
    const low = 1 - ss(3, 22, h), p = Sun.parts(t), late = p.h * 60 + p.min, sleep = p.h < 12 ? .45 : 1 - .35 * ss(1290, 1430, late) // after half past nine the first windows go dark
    U.discC.value.set(30, lerp(26, 17.5, low), lerp(21, 5, low), low); const lamp = ss(-1.2, -4.6, h) // the lamps come on a few minutes after sunset
    U.lampP.value.set(lamp, lerp(.05, .92, ss(3, -7, h)) * sleep, lerp(.93, .34, ss(2, -5, h)), lerp(.30, 1, ss(6, -6, h)))
    U.dayP.value.set(ss(1.5, -4, h), lerp(.66, .84, ss(-6, 12, h)), ss(-7.5, -12.5, h), (i + f + .5) / N); bloomed = [lerp(.07, .40, ss(3, -7, h)), .5, lerp(3, .95, ss(2, -7, h))] }
  const gain = d => { const s = Math.max(0, d.x * U.uSun.value.x + d.z * U.uSun.value.z); return 1 - .30 * s * s * ss(-5, 0, now.alt) * (1 - ss(6, 20, now.alt)) } // the camera closes a little towards a low sun

  // ---------- two versions of every material
  const twins = new Map(); let bloom0
  const twin = m => { if (!twins.has(m)) { const t = new THREE.ShaderMaterial({ uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, side: m.side, transparent: m.transparent, depthWrite: m.depthWrite, blending: m.blending, alphaToCoverage: m.alphaToCoverage, defines: { ...m.defines, REAL: 1 } }); twins.set(m, t); twins.set(t, m) } return twins.get(m) }
  const each = f => scene.traverse(o => { if (o.material && /REAL/.test(o.material.fragmentShader || '')) f(o) })
  function light(yes) { if (yes === on) return; if (yes) { if (!U.skyVol.value) skyVolume(); bloom0 = bloom0 || [bloom.strength, bloom.radius, bloom.threshold] } else [bloom.strength, bloom.radius, bloom.threshold] = bloom0; on = yes; each(o => o.material = twin(o.material)); if (nightLamps) nightLamps.visible = yes }
  // get the second version ready in quiet, so that the first L does not make the picture stop
  function warm() { if (on) return; const back = []; each(o => { back.push([o, o.material]); o.material = twin(o.material) }); const v = nightLamps && nightLamps.visible; if (nightLamps) nightLamps.visible = true; const t = renderer.getRenderTarget(); renderer.setRenderTarget(composer.renderTarget1); renderer.compileAsync(scene, camera).catch(() => {}); renderer.setRenderTarget(t); for (const [o, m] of back) o.material = m; if (nightLamps) nightLamps.visible = v }

  // ---------- the lapse: the clock runs slower while the light changes most, and starts and stops softly
  let plan = null, run = null, clockOn = false
  const noonish = t => { const s = Sun.sinks(t, -.27, LAT, LON); return s === null ? t : Math.round((s - 3.5 * 36e5) / 6e5) * 6e5 }
  const night = t => Sun.sinks(t, -12.5, LAT, LON) || Sun.midnight(Sun.dayNo(t) + 1) + 72e5
  function makePlan(t) { const end = night(t); if (!(t < end - 9e5) || Sun.at(t, LAT, LON).alt < -1) t = noonish(t); const dusk = Sun.sinks(t, -2, LAT, LON) || end, n = 240, c = [0]; for (let i = 0; i < n; i++) { const m = t + (i + .5) / n * (end - t); c.push(c.at(-1) + 1 + 1.6 * Math.exp(-(((m - dusk) / 36e5) ** 2))) }
    return s => { let x = clamp(s / LONG, 0, 1); const e = .07; x = x < e ? x * x / 2 / e : x > 1 - e ? 1 - e - (1 - x) ** 2 / 2 / e : x - e / 2; x = x / (1 - e) * c[n]; let i = 0; while (i < n - 1 && c[i + 1] < x) i++; return t + (i + clamp((x - c[i]) / (c[i + 1] - c[i]), 0, 1)) / n * (end - t) } }
  const cover = document.createElement('canvas'); cover.id = 'cover'
  function melt(change) { draw(); const c = renderer.domElement; cover.width = c.width; cover.height = c.height; cover.getContext('2d').drawImage(c, 0, 0); cover.className = 'on'; change(); void cover.offsetWidth; cover.className = 'off' } // the old light melts into the new one
  function start() { const again = on && plan && run && run.s < LONG - .05; clockOn = true
    if (again) run = { s: run.s, t0: null }; else { const from = on ? ms : WHEN ?? noonish(today()), p = makePlan(from), go = () => { plan = p; run = { s: 0, t0: null }; light(true); set(p(0)) }; if (on && Math.abs(p(0) - ms) < 6e4) go(); else melt(go) } running = true }
  let running = false
  function key(e) { if (e.code !== 'KeyL' || Flight.on || CAM || TOUR !== null || !started || Route.listing || Route.frozen !== null) return false; e.preventDefault(); if (e.repeat) return true; if (mode === 'tour') endTour(); if (running) running = false; else start(); return true }
  // called once, when the scene is complete and before the first picture
  // sky and shadow map are made while loading, so that the first L does not make the picture stop
  function begin() { renderer.domElement.after(cover); cover.getContext('2d'); skyVolume(); set(noonish(today())); shadows(); const L = LAPSE === null ? null : LAPSE === '1' ? 0 : clamp(parseFloat(LAPSE) || 0, 0, LONG); if (WHEN === null && L === null) return; light(true); if (L === null) { clockOn = !CAM && TOUR === null; return set(WHEN) }
    plan = makePlan(WHEN ?? noonish(today())); run = { s: L, t0: null }; clockOn = true; running = LAPSE === '1'; set(plan(L)) }
  const el = document.getElementById('clock'); let shown = ''
  function frame(t) { if (running) { if (run.t0 === null) run.t0 = t - run.s * 1000; run.s = Math.min(LONG, (t - run.t0) / 1000); set(plan(run.s)); if (run.s >= LONG) running = false } const s = clockOn && on ? Sun.clock(ms) + '|' + Sun.date(ms) : ''; if (s !== shown) { shown = s; const [a, b] = s.split('|'); el.firstChild.textContent = a; el.lastChild.textContent = b || ''; el.className = s ? 'on' : '' } }
  // just before a picture is drawn
  function apply(dir) { if (!on) return null; shadows(); [bloom.strength, bloom.radius, bloom.threshold] = bloomed; return gain(dir) }
  return { begin, frame, apply, key, warm, today, set: t => { light(true); running = false; clockOn = true; set(t) }, get on() { return on }, get ms() { return ms }, get sun() { return now }, get running() { return running }, get stamp() { return on ? ms : 0 } }
})()
