// The renderer follows the selected carriageway, including its own curvature
// through the Times Square fork. Integrate that same table once per route.
const headingsByRoute = new WeakMap();

function routeHeadings(route) {
  let headings = headingsByRoute.get(route);
  if (!headings) {
    headings = new Float64Array(route.sampleCount + 1);
    for (let i = 0; i < route.sampleCount; i++) {
      headings[i + 1] = headings[i] + Math.atan(route.pairs[i * 2] / 256);
    }
    headingsByRoute.set(route, headings);
  }
  return headings;
}

function headingAt(headings, station) {
  station = Math.max(0, Math.min(station, headings.length - 1));
  const i = Math.floor(station);
  return headings[i] + (station - i) * ((headings[i + 1] ?? headings[i]) - headings[i]);
}

export function pursuitFlightAttitude(track, riderProgress, aircraftProgress) {
  const headings = routeHeadings(track.variant);
  const metres = (track.custom??track.edo).metresPerSample;
  const aircraft = aircraftProgress / 256;
  const cameraHeading = headingAt(headings, riderProgress / 256);
  // Average the course just behind and ahead of the rotor mast. This starts
  // yawing before a sharp corner without snapping to the next road sample.
  const entryHeading = headingAt(headings, aircraft - 8 / metres);
  const exitHeading = headingAt(headings, aircraft + 22 / metres);
  const yaw = (entryHeading + exitHeading) / 2 - cameraHeading;
  // Roll into the approaching curvature, then level on the outgoing street.
  // Unwrapped headings also keep north-crossing turns continuous.
  const bankLimit = 19 * Math.PI / 180;
  const bank = bankLimit * Math.tanh((exitHeading - entryHeading) / .48);
  return {yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), bank};
}
