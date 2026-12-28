// Example routes of this place: index.html?place=treptower-park&route=molecule-man (add &play=1 to fly it).
// p = x, y, z in metres, yaw as in ?cam= (0 north, 90 west, -90 east), tilt 0 = horizon, 90 = straight down.
// from = where the drone waits when the route is opened: x, y, z, yaw, tilt.
const ROUTES = { 'molecule-man': { from: [285, 70, 170, 58, 11], sun: { point: 2, words: 'between the three figures' }, points: [
  { p: [247, 4, 113], yaw: 65.9, tilt: 0 }, // low over the Spree into the sun
  { p: [62, 7, 40], yaw: 58.6, tilt: 0 }, // the sun between the three figures
  { p: [10, 24, -42], yaw: 171, tilt: 10 }, // up and around them
  { p: [-44, 32, 14], yaw: -78, tilt: 16 }, // from the sun's side
  { p: [70, 40, 62], yaw: 49, tilt: 14 } // back out, the river full of light
] } }
