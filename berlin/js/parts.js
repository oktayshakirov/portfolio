// The buildings everybody knows, by hand, on their real spots. a = along the long side, b = towards the front.
const STONE = '#cdb894', GREEN = '#7fae9a', GOLD = '#ffc65a'
const stone = (h, fh = 6, cw = 4.2, c = STONE) => M(8, c, [fh, cw, rnd(), h]), lit = (c, f) => M(0, c, [f, 0, 0, 0])
const frame = (x, z, th) => (a, b) => [x + a * Math.cos(th) + b * Math.sin(th), z - a * Math.sin(th) + b * Math.cos(th)]
const colm = (x, z, r, y0, y1, m) => { lathe(x, z, [[r * 1.35, y0], [r * 1.35, y0 + .5], [r, y0 + .7], [r * .86, y1 - 1], [r * 1.4, y1 - .2], [r * 1.4, y1]], m, 8) }
const temple = (P, th, a, b, w, d, y0, y1, rise, m, rm) => { const [x, z] = P(a, b); profileRoof(rect(x, z, w, d, th), y0, y1, rise, GABLE, m, rm) } // ridge along the longer of w, d
const cross = (x, z, y, s, th) => { const m = M(5, GOLD, Z4); lathe(x, z, [[0, y - s * .5], [s * .28, y - s * .25], [0, y]], m, 10); beam([x, y, z], [x, y + s, z], s * .05, m); const c = Math.cos(th) * s * .3, q = -Math.sin(th) * s * .3; beam([x - c, y + s * .65, z - q], [x + c, y + s * .65, z + q], s * .05, m) }
