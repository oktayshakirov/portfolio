// Copies of filmed flights: ?place=ID&flight=NAME opens one, &play=1 flies it in the time of the clip, &play=2.5 is frozen at that second.
// They live in places/<id>/flights.js. A flight is { seconds, lens, path, light, trees }: path = controls of a uniform cubic B-spline over the clip,
// each [x, y, z, yaw, pitch, roll] in metres and degrees; lens = vertical angle; light, trees = what differs from PLACE.light, PLACE.trees.
// The picture depends on the second alone, never on the frame rate. Loaded before the shaders, because the light goes into them.
const Flight = (() => {
  const ask = new URLSearchParams(location.search), name = ask.get('flight'), PLAY = ask.get('play')
  const F = name !== null && typeof FLIGHTS !== 'undefined' && Object.hasOwn(FLIGHTS, name) ? FLIGHTS[name] : null
  if (!F) return { on: false }
  if (F.light) Object.assign(PLACE.light, F.light); if (F.trees) Object.assign(PLACE.trees, F.trees)
  const D = Math.PI / 180, end = F.seconds, at = parseFloat(PLAY), live = PLAY === '1'
  let t0 = null, T = live || !(at >= 0) ? 0 : Math.min(at, end)
  const pose = t => { const P = F.path, n = P.length - 3, u = Math.min(n - 1e-9, Math.max(0, t / end * n)), i = Math.floor(u), s = u - i, a = 1 - s
    const b = [a * a * a / 6, (3 * s * s * s - 6 * s * s + 4) / 6, (-3 * s * s * s + 3 * s * s + 3 * s + 1) / 6, s * s * s / 6]
    return [0, 1, 2, 3, 4, 5].map(k => b[0] * P[i][k] + b[1] * P[i + 1][k] + b[2] * P[i + 2][k] + b[3] * P[i + 3][k]) }
  // the order YZX has no dead point when the camera looks straight down
  const look = (camera, t) => { const p = pose(t); camera.position.set(p[0], p[1], p[2]); camera.rotation.set(p[4] * D, p[3] * D, p[5] * D, 'YZX'); if (camera.fov !== F.lens) { camera.fov = F.lens; camera.updateProjectionMatrix() } }
  // the clock starts with the first finished picture; the last picture stays
  const now = ms => { if (!live) return T; if (t0 === null) t0 = ms; return T = Math.min(end, (ms - t0) / 1000) }
  return { on: true, name, live, end, def: F, pose, look, now, restart: () => { t0 = null }, get T() { return T } }
})()
