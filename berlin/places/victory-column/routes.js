// Example routes of this place: index.html?place=victory-column&route=victoria (add &play=1 to fly it).
// p = x, y, z in metres, yaw as in ?cam= (0 north, 90 west, -90 east), tilt 0 = horizon, 90 = straight down.
// from = where the drone waits when the route is opened: x, y, z, yaw, tilt.
const ROUTES = { 'victoria': { from: [150, 78, 62, 65, 14], points: [
  { p: [250, 11, -29], yaw: 96.4, tilt: 0 }, // low over the avenue
  { p: [80, 9, -9], yaw: 95.8, tilt: 0 }, // at the foot of the column
  { p: [-4, 61, 33], yaw: -8, tilt: 0 }, // up along it, beside her
  { p: [-18.2, 66, -31], yaw: -147.7, tilt: 5 }, // around the golden Victoria
  { p: [93, 63.5, 19.5], yaw: 77.5, tilt: 1 } // out, the sun behind her
] } }
