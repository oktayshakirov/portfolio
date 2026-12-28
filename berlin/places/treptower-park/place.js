// Treptower Park on the Spree, an August evening, the sun three degrees above the horizon: everything only this place needs.
// Origin 52.4970 N, 13.4590 E. Molecule Man x=3 z=4, Treptower x=176 z=175, harbour x=440 z=390, memorial x=780 z=1130, Oberbaum Bridge x=-905 z=-527.
const AXIS = (x, z) => { const u = x - 554, v = z - 969; return [u * .805 + v * .593, -u * .593 + v * .805] } // along and across the war memorial
const PLACE = { id: 'treptower-park', title: 'Treptower Park, the sun on the horizon', area: 'Treptow', origin: [52.4970, 13.4590],
  grid: [-1460, -980, 3060, 2320], limits: [[-1130, 1570], [-5, 300], [-775, 1310]], waterY: -1.6, waterAreas: true, woods: true, traffic: 230,
  sunAt: [302.4, 3.1], // where the sun of this place stands in the pictures: bearing and height in degrees. The shot list looks for the days with the real sun there
  light: { sun: 'vec3(-0.846, 0.054, -0.530)', nightClouds: false, lamps: false, beams: .25, windows: '.035', mirror: '.026+.974*pow(1.-max(dot(N,V),0.),2.1)', waterGain: '*(.80/max(ev,.12))', shops: '.88', sheen: '.16', bloom: [.12, .4, 3.0],
    haze: 'hs*vec3(1.,.50,.42)*(.035+.20*pow(max(0.,dot(normalize(dir.xz),normalize(SUN.xz))),26.))+vec3(.050,.045,.062)', farGround: 'vec3(.040,.040,.040)',
    // read off the pictures with tools/read-sky.mjs, clouds and the glow left out
    skyTable: { az: [0, 12, 25, 40, 65, 110, 180], el: [0, 1.5, 3, 5, 8, 12, 16, 20, 28, 90], rows: [
      ['ff9a4a', 'ffa84c', 'ffc054', 'ffd66c', 'ffdf90', 'f0dba8', 'd8d2b8', 'bcc6c8', '9cbad2', '5c88c4'],
      ['fb9250', 'ffa450', 'ffbc56', 'ffd270', 'fadc90', 'e9d8ac', 'd0ccb8', 'b4c1c8', '96b6d2', '5c88c4'],
      ['ee885a', 'fb9c58', 'ffb558', 'fcc96c', 'f0d292', 'ddceac', 'c2c6bc', 'a6b8c8', '8bb0d2', '5c88c4'],
      ['d07c60', 'e08c60', 'eaa664', 'e6ba78', 'd8c698', 'c4c2ae', 'a9b5be', '94acc6', '80a6d0', '5c88c4'],
      ['a47a74', 'bc8a74', 'cc9e7a', 'ccac8c', 'bcb4a4', 'a6aeb4', '92a6c0', '829fc8', '749bce', '5a86c4'],
      ['8a7f98', 'a88c9c', 'b898a2', 'b8a0aa', 'a8a4b8', '96a2c0', '869cc6', '7a98ca', '6c92cc', '5882c2'],
      ['7c80a0', '9a8cac', 'b09ab2', 'b0a0b8', '9fa2c0', '8e9ec6', '809ac8', '7596ca', '688ec8', '5680c0']] },
    ambient: 'vec3 ambient(vec3 n){ vec3 a=mix(vec3(.32,.28,.32),vec3(.92,.88,1.08),.5+.5*n.y); float w=max(0.,dot(n,normalize(SUN+vec3(0.,.12,0.)))); return a+vec3(1.25,.55,.24)*w*w; }',
    // cirrus where the pictures have it (bearing from the sun, height), a low bank on the right, the disc and its glow
    skyExtra: `float el(vec2 p,vec4 q){ vec2 d=(p-q.xy)/q.zw; return exp(-dot(d,d)); }
vec3 skyExtra(vec3 c,vec3 d){ float b=degrees(atan(d.x,-d.z))-302.4, e=degrees(asin(clamp(d.y,-1.,1.))); if(e<-.32) return haze(vec3(.05),cameraPosition+d*9000.); b=mod(b+540.,360.)-180.; vec2 p=vec2(b,e);
  vec2 q=vec2(b*.075+time*.0015,(e-b*.10)*.30); q+=.55*vec2(fbm(q*1.3+3.),fbm(q*1.3+9.)); float n=fbm(q*vec2(1.,1.5)+1.7), f=fbm(vec2(q.x*2.2-q.y*1.5,q.y*7.)+5.);
  float t=e-17.0-b*.085; float mask=el(p,vec4(-15.,19.,22.,7.5))+.75*el(p,vec4(-2.,14.3,10.,1.9))+.55*el(p,vec4(-26.,13.,12.,2.5))+.9*exp(-t*t*.5)*smoothstep(-6.,8.,b)*(1.-smoothstep(28.,46.,b))+.6*el(p,vec4(-60.,22.,26.,7.))+.45*el(p,vec4(150.,17.,50.,6.));
  float m=smoothstep(.41,.84,(n*.62+f*.50)*(.44+.75*min(mask,1.15)))*min(1.,mask*1.6); vec3 lit=mix(vec3(2.4,1.42,.40),vec3(2.1,1.45,.66),smoothstep(9.,23.,e))*mix(1.,.55,smoothstep(40.,120.,abs(b))); c=mix(c,lit,clamp(m,0.,.88));
  float g=.8*el(p+vec2(0.,(f-.5)*2.),vec4(41.,3.9,5.,1.5))+.55*el(p+vec2(0.,(f-.5)),vec4(-13.,2.6,9.,.5)); c=mix(c,c*vec3(.95,.62,.60),clamp(g,0.,.8));
  float r=length(vec2(b*cos(radians(e)),e-3.1)); c+=vec3(3.4,2.3,.10)*exp(-r*r*.11)*.42+vec3(1.6,.95,.05)*exp(-r*.24)*.34; c=mix(c,vec3(26.,20.,8.),1.-smoothstep(.66,1.0,r)); return c; }`,
    // like the camera of the drone: darker towards the sun, brighter straight down
    gain: (x, y, z, h) => { const s = Math.max(0, x * -.846 + z * -.53), d = clamp((-y - .3) / .55, 0, 1); return lerp(.42 * (1 - .52 * s ** 1.5), 1.5, d) * (1 + .9 * clamp((26 - h) / 20, 0, 1) * (1 - d)) } },
  trees: { park: 62, wood: 64, wide: 1.2, height: [12, 22], size: (x, z) => onQuay(x, z) ? .52 : 1, not: (x, z) => { const [a, b] = AXIS(x, z); return (a > -22 && a < 455 && Math.abs(b) < (a > 100 ? 52 : 26)) || vnoise(x / 70 + 5, z / 70) > .80 },
    colour: (x, z) => { const v = rnd(), g = vnoise(x / 60, z / 60); return [.075 + v * .06 + g * .03, .125 + v * .055 + g * .02, .022 + v * .012] } },
  noLamp: (x, z) => { const [a, b] = AXIS(x, z); return a > -10 && a < 450 && Math.abs(b) < 50 },
  fill: { roofs: ['#5a4640', '#6e4a40', '#4c4a50', '#6c676b', '#5c5052'], gx: [-60, 46], gz: [-52, 46], x: -700, r: 5600, not: (x, z) => (x > -1185 && x < 1840 && z > -830 && z < 1500) || Math.hypot(x + 3361, z + 2647) < 120,
    // seen in the pictures: Mercedes-Platz, Alexanderplatz with two unfinished towers, the high-rises in the west
    towers: [[-950, -900, 100], [-1117, -927, 94], [-2950, -2760, 135, 22, '#5c5a64'], [-2670, -2505, 142, 18, '#54525c'], [-2740, -2390, 122, 20, '#5c5a64'], [-2560, -2620, 118, 22, '#5c5a64'], [-3300, -2050, 90], [-3700, -1500, 80], [-3900, -900, 74], [-2500, -1500, 66], [-4200, -300, 70], [900, -2300, 66], [1700, -1500, 60], [2600, 300, 64]] },
  horizon: '-.19+.07*vn(vec2(b*.30+40.,3.))+.05*vn(vec2(b*1.9+90.,9.))', // the land beyond the last houses, degrees
  forestFloor: '#39452a', ownBridge: (x, z) => x > 1440 && x < 1500 && z > 1130 && z < 1230,
  detail: [325, 285, 240, 240],
  boats: { path: [[-1125, -660], [-1010, -600], [-905, -527], [-700, -440], [-470, -335], [-247, -228], [-60, -130], [120, -10], [265, 100], [390, 225], [560, 345], [760, 440], [960, 560], [1130, 650], [1260, 760]], n: 6, off: 6 },
  landmarks() { prepare(); treptower(); offices(); moleculeMan(); woodenPiers(); oberbaum(); ringbahn(); harbour(); insel(); memorial(); horizon() },
  paint(g) { paintHarbour(g) },
  hit: (x, y, z, r) => hitBars(x, y, z, r),
  nameAt: (x, z) => { const [a, b] = AXIS(x, z); return Math.hypot(x - 3, z - 4) < 26 ? 'Molecule Man' : a > -10 && a < 450 && Math.abs(b) < 45 ? 'Sowjetisches Ehrenmal' : x > 1420 && x < 1560 && z > 1040 && z < 1150 ? 'Insel der Jugend' : null },
  waterName: w => riverPolys[w].name || (riverPolys[w].ring.length > 200 ? 'Spree' : 'Treptower Park'),
  // slow circle around the Molecule Man, long glide with the sun ahead, straight look down on the excursion boats
  begin: [110, 30, 62, 61], // where a flight starts: x, y, z in metres, direction in degrees
  tour: [
    { t: 9, p: Array.from({ length: 9 }, (_, i) => { const a = (62 + i * 13) * Math.PI / 180; return [3 + Math.sin(a) * 47, 27 + i * .7, 4 - Math.cos(a) * 47] }), l: [[3, 17, 4], [3, 19, 4]] },
    { t: 9, p: [[590, 97, 268], [420, 103, 168], [253, 109, 79]], l: [[-900, 104, -780], [-900, 104, -590]] },
    { t: 7, p: [[446.2, 124, 395.8], [446.2, 112, 395.8], [446.2, 101, 395.8]], l: [[445.4, 0, 397], [445.4, 0, 397]] }] }
