// Victory Column and Tiergarten, an evening in April, the sun touching the horizon: everything only this place needs.
const PLACE = { id: 'victory-column', title: 'Victory Column, the sun on the horizon', area: 'Tiergarten', origin: [52.5145, 13.3501],
  grid: [-1000, -850, 3020, 1500], limits: [[-960, 1980], [-5, 300], [-810, 610]], waterY: -1.6, waterAreas: true, woods: true, traffic: 230,
  sunAt: [282.5, .4], // where the sun of this place stands in the pictures: bearing and height in degrees. The shot list looks for the days with the real sun there
  light: { sun: 'vec3(-0.976, 0.0, -0.216)', nightClouds: false, lamps: false, beams: .25, windows: '.22', shops: '.86', sheen: '.16', bloom: [.13, .4, 3.0],
    haze: 'hs*.035+vec3(.050,.058,.105)*(.45+.55*min(1.,ev*2.2))', farGround: 'vec3(.045,.042,.045)',
    skyTable: { az: [0, 12, 35, 65, 102, 142, 180], el: [0, 2, 5, 10, 16, 26, 90], rows: [
      ['ff9a3c', 'ffb050', 'ffcf86', 'fbdcc0', 'eed8dc', 'c4cfe6', '7b9dd4'],
      ['fb8238', 'fda04e', 'fdc58a', 'f6d6c0', 'e6d3dc', 'becbe5', '7b9dd4'],
      ['ee7444', 'f6925a', 'f6b586', 'e4c8c4', 'cbc9dc', 'aac0e2', '7a9cd4'],
      ['eab08e', 'eab49c', 'd8b4bc', 'b0b2d8', '94abde', '7f9fdc', '7096d4'],
      ['c096ae', 'dc98b8', 'c4a2ce', '9cabdc', '84a6de', '7aa2de', '6a92d2'],
      ['6e7ea6', '848cb8', '8e9ccc', '80a0d6', '749edc', '6c98da', '628cd0'],
      ['6472a0', '7e80b4', '9a90be', '8498cc', '6f92d0', '638ccc', '5a84c8']] },
    ambient: 'vec3 ambient(vec3 n){ vec3 a=mix(vec3(.34,.29,.32),vec3(.92,.86,1.12),.5+.5*n.y); float w=max(0.,dot(n,normalize(SUN+vec3(0.,.15,0.)))); return a+vec3(1.0,.46,.22)*w*w; }',
    // sun disc, its glow, and the evening's few clouds: bearing, height, half width, half height (degrees), strength
    skyExtra: `float cl(float b,float e,vec4 q,float n){ vec2 p=vec2(mod(b-q.x+180.,360.)-180.,e-q.y)/q.zw; return smoothstep(.30,.72,n+.42-.62*dot(p,p)); }
vec3 skyExtra(vec3 c,vec3 d){ float b=degrees(atan(d.x,-d.z)), e=degrees(asin(clamp(d.y,-1.,1.))); if(e<-.2) return c; b=mod(b+360.,360.); float n=fbm(vec2(b*.32+time*.004,e*1.5+b*.16)); float bb=b+(n-.5)*3.;
  float m=.85*cl(bb,e,vec4(265.7,5.,6.,1.5),n)+.7*cl(bb,e,vec4(300.,5.4,9.,1.5),n)+.75*cl(bb,e,vec4(317.,10.6,10.,1.5),n)+.6*cl(bb,e,vec4(311.,7.6,13.,1.1),n)+.55*cl(bb,e,vec4(240.,6.7,8.,.7),n)+.35*cl(bb,e,vec4(6.,14.,22.,1.3),n)+.35*cl(bb,e,vec4(343.,23.,12.,1.6),n)+.3*cl(bb,e,vec4(120.,12.,26.,1.2),n);
  c=mix(c,c*vec3(.80,.42,.50)+vec3(.03,.01,.03),clamp(m,0.,.9)); float y=cl(bb,e,vec4(283.,4.2,9.,1.6),n); c*=1.+vec3(.9,.7,.1)*y*.25;
  vec2 s=vec2((b-282.5)*.9,e-.75); s.y+=.35; float r=length(s*vec2(1.,1.15)); c+=vec3(7.,3.6,.55)*exp(-r*r*.42)*.36+vec3(3.,1.5,.12)*exp(-r*.34)*.17; c=mix(c,vec3(26.,17.,4.5),1.-smoothstep(.62,.95,r)); return c; }`,
    // like the camera of the drone: darker towards the sun, brighter straight down
    gain: (x, y, z, h) => { const s = Math.max(0, x * -.976 + z * -.216), d = clamp((-y - .3) / .55, 0, 1); return lerp(.40 * (1 - .66 * s ** 1.5), .80, d) * (1 + 1.1 * clamp((26 - h) / 20, 0, 1)) } },
  trees: { park: 58, wood: 56, wide: 1.25, height: [13, 22], not: (x, z) => Math.hypot(x, z) < 112 || vnoise(x / 80 + 5, z / 80) > .83,
    // most trees are still bare, some stand in their first yellow green
    colour: (x, z) => { const v = rnd(), g = vnoise(x / 70, z / 70); return v < .06 + .30 * g * g ? [.150 + v * .22, .142 + v * .21, .022] : [.108 + v * .035, .076 + v * .024, .060 + v * .018] } },
  noLamp: (x, z) => Math.hypot(x, z) < 101,
  // light on the ground of the star when the real night comes (js/day.js): x, z, radius, strength. The column in the middle, the lanterns around the roundabout
  nightPools: [[.8, -1, 46, .85], ...Array.from({ length: 20 }, (_, i) => [Math.sin((i + .5) * .31416) * 88, Math.cos((i + .5) * .31416) * 88, 25, .62])],
  // the land beyond the last houses: height of its edge in degrees by bearing b
  horizon: '-.19+.09*vn(vec2(b*.30+40.,3.))+.05*vn(vec2(b*1.9+90.,9.))',
  fill: { roofs: ['#625c60', '#7a5a52', '#56555e', '#8a8488', '#6e666a'], gx: [-52, 58], gz: [-52, 52], x: 0, r: 5600, not: (x, z) => (x > -980 && x < 2080 && z > -790 && z < 590) || (x < -4200 && z > 700), // placed by bearing and height in the frames: City West, Ernst-Reuter-Platz, Moabit, Charité
    towers: [[-1084, 975, 124, 34, '#a8b0ba'], [-1130, 915, 120, 24, '#4c525c'], [-1817, 122, 82, 32, '#6e6a70'], [-1560, 190, 52, 40, '#565a66'], [622, -2363, 85, 30, '#7c5a50'], [1433, -1596, 92, 22, '#8a8c94'], [1250, -1690, 74, 34, '#9a948e'], [939, -964, 52, 38, '#b4b2b0'], [1890, -1290, 90, 60, '#c8c8cc'], [2900, 120, 88], [4400, -400, 120]] },
  detail: [-130, -130, 260, 260],
  landmarks() { prepare(); victoryColumn(); grosserStern(); bellevue(); gate(); reichstag(); memorials() },
  paint(g) { paintStern(g) },
  hit(x, y, z, r) { const d = Math.hypot(x - .8, z + 1); return y < 72.5 && d < r + (y < 18.2 ? 9.6 : y < 24 ? 4.6 : y < 53 ? 2.9 : y < 56.5 ? 3.9 : y < 59 ? 2.2 : 3.6) },
  nameAt: (x, z) => Math.hypot(x, z) < 57 ? 'Siegessäule' : Math.hypot(x, z) < 108 ? 'Großer Stern' : null,
  waterName: w => riverPolys[w].name || (riverPolys[w].ring.length > 200 ? 'Spree' : 'Tiergarten'),
  // slow circle around Victoria, long glide into the sun, straight look down on the star
  begin: [110, 62, -60, 118], // where a flight starts: x, y, z in metres, direction in degrees
  tour: [
    { t: 9, p: Array.from({ length: 9 }, (_, i) => { const a = (205 - i * 17) * Math.PI / 180; return [.8 + Math.sin(a) * 47, 57 + i * .9, -1 - Math.cos(a) * 47] }), l: [[.8, 59, -1], [.8, 60, -1]] },
    { t: 9, p: [[640, 74, 36], [440, 84, 60], [236, 91, 62]], l: [[-900, 74, -150], [-764, 82, -122]] },
    { t: 7, p: [[2.2, 128, 1.4], [1.6, 114, .2], [1.4, 101, -.2]], l: [[.8, 0, -1], [.8, 0, -1]] }] }
