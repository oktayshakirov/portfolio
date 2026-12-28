// Berlin-Mitte, just after sunset: everything only this place needs.
const PLACE = { id: 'berlin-mitte', title: 'Berlin, just after sunset', area: 'Berlin-Mitte', origin: [52.5195, 13.4030],
  grid: [-800, -700, 1880, 1340], limits: [[-770, 1050], [-5, 420], [-670, 610]], boats: true,
  light: { sun: 'vec3(-0.93, 0.0, 0.367)', nightClouds: true, lamps: true, beams: 1, windows: '1.0', shops: '.30', sheen: '1.0', haze: 'hs*.72', farGround: 'vec3(.055,.056,.06)',
    sky: `vec3 skyCol(vec3 d){
  float e=max(d.y,0.); float s=.5+.5*dot(normalize(d.xz+1e-5),SUN.xz);
  vec3 hor=mix(vec3(.20,.20,.33),vec3(1.30,.50,.17),pow(s,3.2)); hor=mix(hor,vec3(.50,.27,.34),.55*smoothstep(.15,.6,s)*(1.-smoothstep(.6,.95,s)));
  vec3 mid=mix(vec3(.105,.15,.32),vec3(.44,.31,.40),pow(s,2.2));
  vec3 zen=vec3(.030,.062,.175);
  vec3 c=mix(hor,mid,1.-exp(-e*9.)); c=mix(c,zen,1.-exp(-e*2.1));
  return c;
}
`, ambient: `vec3 ambient(vec3 n){ vec3 a=mix(vec3(.050,.052,.075),vec3(.17,.23,.42),.5+.5*n.y); float w=max(0.,dot(n,normalize(SUN+vec3(0.,.22,0.)))); return a+vec3(.62,.30,.17)*w*w*.85+vec3(.10,.05,.05)*(.5+.5*dot(n,SUN)); }` },
  landmarks() { tvTower(); dom(); rathaus(); museums(); schloss(); others() },
  hit(x, y, z, r) { const d = Math.hypot(x - 434.6, z + 147); return d < 1.5 + Math.max(y > 196 && y < 256 ? (Math.abs(y - 216.5) < 18 ? Math.sqrt(Math.max(0, 18 * 18 - (y - 216.5) ** 2)) : 6.5) : 0, y < 200 ? lerp(15, 5.5, Math.min(1, Math.sqrt(y / 100))) : y < 370 ? 2.2 : 0) },
  nameAt: (x, z) => Math.hypot(x - 434, z + 147) < 45 ? 'Berliner Fernsehturm' : Math.hypot(x - 660, z + 250) < 62 ? 'Alexanderplatz' : null,
  waterName: w => w === riverPolys.length - 1 ? 'Spreekanal' : 'Spree',
  stately: (x, z) => (x > -615 && x < -467 && z > -292 && z < -187) || (x > -530 && x < -355 && z > -245 && z < -68),
  trees: { park: 120, height: [8, 14], colour: () => { const v = rnd(); return [.075 + v * .085, .125 + v * .045, .04] }, not: (x, z) => Math.hypot(x - 434, z + 147) < 58 || (x > 100 && x < 420 && z < 0 && z > -200) || (Math.abs(x + 225) < 60 && Math.abs(z - 100) < 60) },
  fill: { gx: [-34, 36], gz: [-32, 32], x: 100, r: 3500, not: (x, z) => (x > -770 && x < 1060 && z > -650 && z < 610) || (x < -900 && Math.abs(z - 330 - (x + 900) * -.12) < 40) || (x < -1750 && z > 200 && z < 1200),
    towers: [[-2050, 1080, 103], [-2010, 1130, 101], [-2090, 1150, 88], [-1700, -1350, 82], [-1520, 960, 70], [1650, 900, 86], [2100, 1650, 125], [1300, -700, 60]] },
  begin: [-250, 30, 165, -62], // where a flight starts: x, y, z in metres, direction in degrees
  tour: [
  { t: 5.5, p: [[-58, 4, 22], [-92, 8, -36], [-142, 17, -98]].reverse(), l: [[-110, 34, 45], [20, 34, 90]] },
  { t: 5, p: [[-330, 9, 185], [-265, 22, 120], [-228, 46, 78]], l: [[-140, 34, 40], [-120, 58, 38]] },
  { t: 4.5, p: [[210, 26, 30], [262, 34, 32], [318, 50, 8]], l: [[356, 44, 112], [360, 56, 118]] },
  { t: 5, p: [[600, 150, -40], [540, 215, -60], [470, 236, -75]], l: [[434, 170, -147], [330, 196, -120]] },
  { t: 5, p: [[655, 168, -318], [612, 178, -312], [572, 188, -300]], l: [[-40, 60, 10], [-90, 66, 20]] }] }
