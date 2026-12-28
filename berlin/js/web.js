// The website around the city: start screen, menu, thumb sticks. Loaded before the city; js/main.js calls Web.step, Web.ready and Web.failed.
const PAD = { f: 0, s: 0, u: 0, t: 0 } // what the thumbs want: forward, right, up, turn left. js/main.js adds it to the keys

const Web = (() => {
  const el = id => document.getElementById(id), root = document.documentElement.classList, fly = el('fly'), clear = () => { for (const k in keys) keys[k] = false }
  const id = (PLACES.find(p => p.id === new URLSearchParams(location.search).get('place')) || PLACES[0]).id, extra = TOUCH && /[?&]touch=1/.test(location.search) ? '&touch=1' : ''
  let open = true, done = false, flown = false

  // ---------- the start screen
  for (const a of el('go').children) { const here = new URL(a.href).searchParams.get('place') === id; a.toggleAttribute('aria-current', here); if (here) a.setAttribute('aria-current', 'page'); a.href += extra }
  el('go').addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hasAttribute('aria-current')) { e.preventDefault(); shut() } }) // the place that is already there: just fly

  function menu() { if (open) return; open = true; clear(); rest(); root.add('menu'); el('start').inert = false; fly.textContent = 'Keep flying'; fly.focus({ preventScroll: true }) }
  // from the tour to the first metre of the flight, with a short fade in between
  function begin() { el('veil').className = 'on'; setTimeout(() => { const [x, y, z, a] = PLACE.begin; endTour(); blend = 1; D.p = [x, y, z]; D.v = [0, 0, 0]; D.w = [0, 0, 0]; D.yaw = a * D2; D.pitch = D.roll = 0; el('fade').style.opacity = 0; setTimeout(() => el('veil').className = '', 80) }, 300) }
  function shut() { if (!open || !done) return; open = false; root.remove('menu'); el('start').inert = true; document.activeElement?.blur(); if (mode === 'tour') begin(); if (!flown) { flown = true; root.add('new'); setTimeout(() => root.remove('new'), 9000) } }
  fly.addEventListener('click', shut); el('open').addEventListener('click', menu)
  el('day').addEventListener('click', () => { el('day').blur(); Day.key({ code: 'KeyL', preventDefault() {} }) })

  // Keys while the start screen is open: a key that flies starts the flight, everything else belongs to the page (Tab, Enter on a link)
  addEventListener('keydown', e => {
    if (!open) { if (e.code === 'Escape' && mode === 'fly' && !Route.listing) { e.stopImmediatePropagation(); menu() } return }
    const go = /^(Key[WASDL]|Arrow(Up|Down|Left|Right))$/.test(e.code) && !e.metaKey && !e.ctrlKey && !e.altKey
    if (go && done) return shut()
    e.stopImmediatePropagation(); if (e.code === 'Escape' && flown) shut(); else if (/^(Enter|Space)$/.test(e.code) && !e.repeat && !document.activeElement?.closest('a,button')) { e.preventDefault(); shut() } }, true)

  // ---------- two thumb sticks. The left half of the screen moves, the right half turns and climbs, the same hands as W A S D and the arrows.
  // A stick jumps to where the thumb lands and follows it when it goes further than its edge.
  const R = 54, pad = el('pad'), sticks = [...pad.children].map(e => ({ e, knob: e.querySelector('i'), finger: null, x: 0, y: 0, ox: 0, oy: 0 }))
  const soft = (v, dead) => { const a = Math.min(1, Math.max(0, (Math.abs(v) - dead) / (1 - dead))); return Math.sign(v) * a ** 1.6 }
  function steer() { const [l, r] = sticks, m = Math.hypot(l.x, l.y), k = m ? soft(m, .08) * 1.35 / m : 0; PAD.s = l.x * k; PAD.f = -l.y * k
    const tilted = Math.abs(r.x) > 2 * Math.abs(r.y) ? 0 : r.y; PAD.t = -soft(r.x, .1); PAD.u = -soft(tilted, .16) * 1.3 } // a turn that is only a little crooked does not climb
  function drag(s, e) { let x = e.clientX - s.ox, y = e.clientY - s.oy, d = Math.hypot(x, y); if (d > R) { s.ox += x * (1 - R / d); s.oy += y * (1 - R / d); x *= R / d; y *= R / d }
    s.x = x / R; s.y = y / R; s.e.style.transform = `translate(${s.ox - s.hx}px,${s.oy - s.hy}px)`; s.knob.style.transform = `translate(${x}px,${y}px)`; steer() }
  function drop(s) { if (s.finger !== null) { s.finger = null; s.e.classList.remove('on') } s.x = s.y = 0; s.e.style.transform = s.knob.style.transform = ''; steer() }
  const rest = () => sticks.forEach(drop), of = e => sticks.find(s => s.finger === e.pointerId)
  pad.addEventListener('pointerdown', e => { const s = sticks[e.clientX < innerWidth / 2 ? 0 : 1]; if (s.finger !== null || mode !== 'fly') return; s.finger = e.pointerId; try { pad.setPointerCapture(e.pointerId) } catch {}
    s.e.style.transform = ''; const b = s.e.getBoundingClientRect(); s.hx = b.left + b.width / 2; s.hy = b.top + b.height / 2; s.ox = e.clientX; s.oy = e.clientY; s.e.classList.add('on', 'known'); drag(s, e) })
  pad.addEventListener('pointermove', e => { const s = of(e); if (s) drag(s, e) })
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => { const s = of(e); if (s) drop(s) })
  addEventListener('blur', rest); document.addEventListener('visibilitychange', rest)
  if (!TOUCH) addEventListener('pointerdown', e => { if (e.pointerType === 'touch') root.add('touch') }, true) // a computer with a touch screen
  for (const n of ['orientationchange', 'pageshow']) addEventListener(n, () => setTimeout(() => done && mode !== 'play' && resize(), 400)) // iPhones tell the new size late
  document.addEventListener('touchmove', e => { if (!open && !Route.listing) e.preventDefault() }, { passive: false }) // the page itself stays where it is
  for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => { if (!open && root.contains('touch')) e.preventDefault() })

  // ---------- while the city is built, and when it cannot be
  const lead = document.querySelector('.lead'), LEAD = lead.textContent, ours = f => /\/(js|places)\/.+\.js/.test(f || '') // some browsers put their own scripts into every page, and those may fail without any harm
  const step = s => { fly.textContent = `Building ${s}` }
  function ready() { done = true; if (root.contains('broken')) { root.remove('broken'); lead.textContent = LEAD } fly.disabled = false; fly.textContent = 'Start flying'; root.remove('loading'); setTimeout(() => { try { delete sessionStorage.berlinLoading } catch {} }, 4000) }
  function failed(words, again) { if (root.contains('broken')) return; root.add('broken'); if (!open) { open = true; root.add('menu'); el('start').inert = false } lead.textContent = words; done = false; fly.disabled = !again; fly.textContent = again ? 'Load it again' : 'Not on this device'; if (again) fly.onclick = () => location.reload() }
  addEventListener('error', e => { if (!done && e.message && ours(e.filename)) failed('The city could not be built in this browser. Try it on a computer, or with a newer browser.') })
  addEventListener('unhandledrejection', e => { if (!done && ours(e.reason && e.reason.stack)) failed('The city could not be built in this browser. Try it on a computer, or with a newer browser.') })
  return { step, ready, failed, menu, get open() { return open } }
})()

// the files of the city, one after the other
{ const w = new URLSearchParams(location.search).get('place'), id = (PLACES.find(p => p.id === w) || PLACES[0]).id
  for (const f of [`places/${id}/place`, 'js/flight', 'js/sun', `places/${id}/map`, 'js/shaders', 'js/world', 'js/sky', 'js/parts', `places/${id}/landmarks`, `places/${id}/routes`, 'js/life', 'js/trees', 'js/route', 'js/day', 'js/main']) { const s = document.createElement('script'); s.src = f + '.js'; s.async = false; document.body.append(s) } }
