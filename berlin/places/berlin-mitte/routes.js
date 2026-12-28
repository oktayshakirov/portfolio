// Example routes of this place: index.html?place=berlin-mitte&route=dom (add &play=1 to fly it).
// p = x, y, z in metres, yaw as in ?cam= (0 north, 90 west, -90 east), tilt 0 = horizon, 90 = straight down.
// from = where the drone waits when the route is opened: x, y, z, yaw, tilt.
const ROUTES = { 'dom': { from: [-300, 110, -215, -142.5, 13], points: [
  { p: [-209, 4, -179], yaw: -156.1, tilt: 0 }, // low over the Spree, the cathedral in the water
  { p: [-95, 55, -75], yaw: 171.6, tilt: 2 }, // up to its domes
  { p: [-12, 76, 55], yaw: 81.5, tilt: 10 }, // the last light behind them
  { p: [-105, 88, 150], yaw: 3.6, tilt: 13 }, // around them
  { p: [-270, 84, 70], yaw: -79.2, tilt: 8 } // out, until the television tower stands behind the dome
] } }
