import {pursuitFlightAttitude} from './nyc-pursuit-flight.js';

export function createWantedHud(root) {
  const escape = root.querySelector('.wanted-escape');
  const progress = escape.querySelector('progress');
  let lastLanguage;
  return wanted => {
    const stars = wanted?.stars ?? 0;
    if (root.hidden !== !stars) root.hidden = !stars;
    if (!stars) return;
    const language = root.ownerDocument.documentElement?.lang;
    if (root.dataset.stars !== String(stars) || language !== lastLanguage) {
      root.dataset.stars = String(stars);
      lastLanguage = language;
      const english = language === 'en';
      root.setAttribute('aria-label', english ? `Wanted: ${stars} of 3 stars` : `通缉 ${stars} 星，共 3 星`);
      escape.querySelector('span').textContent = english ? 'Losing pursuit' : '脱离追捕';
      progress.setAttribute('aria-label', english ? 'Pursuit escape progress' : '脱离追捕进度');
    }
    const escaping = wanted.escapeTicks > 0 && wanted.escapeRequiredTicks > 0;
    if (escape.hidden === escaping) escape.hidden = !escaping;
    if (escaping) {
      const percent = Math.min(100, Math.round(100 * wanted.escapeTicks / wanted.escapeRequiredTicks));
      if (progress.value !== percent) progress.value = percent;
    }
  };
}

// The sprite atlas separates the airframe from the four blades. Spin the rotor
// in its inclined plane about the photographed mast; bank both together.
// Seven airframes share a mast and skid anchor. The eighth tile holds the rotor.
function tileUV(tile, x, y, width, height) {
  const u = ((tile % 4) * 512 + x) / 2048;
  const v = (Math.floor(tile / 4) * 256 + y) / 512;
  const right = u + width / 2048, bottom = v + height / 512;
  return [[u, v], [right, v], [right, bottom], [u, bottom]];
}
const views = Array.from({length: 7}, (_, i) => tileUV(i, 0, 0, 512, 256));
const rotorUV = tileUV(7, 64, 16, 346, 75);

function airframeUV(yaw) {
  const degrees = Math.abs(yaw) * 180 / Math.PI;
  const step = degrees < 11 ? 0 : degrees < 37 ? 1 : degrees < 66 ? 2 : 3;
  return views[3 + Math.sign(yaw) * step];
}
export function drawPursuitHelicopter(scene, track, state, image, emit) {
  const distance = state.wanted?.aircraftDistanceM;
  if (state.wanted?.stars !== 3 || !Number.isFinite(distance) || !image) return;
  const metresPerSample = (track.custom??track.edo).metresPerSample;
  const tick = state.motionTick ?? state.tick;
  const seconds = tick / 60;
  // Fly a forward observation pattern over the road. As contact opens, the
  // search area and the aircraft recede together in the world projection.
  const ahead = 38 + distance;
  const station = Math.round(state.rawProgress + ahead / metresPerSample * 256);
  const lateral = (Math.sin(seconds * .46) * 1.5 - 3) * (256 / metresPerSample) * 256;
  const altitude = (19 + Math.sin(seconds * .86) * .65) * 40 * 256;
  const skid = scene.architecture(station, lateral, altitude, track.variant);
  const roof = scene.architecture(station, lateral, altitude + 5.2 * 40 * 256, track.variant);
  if (!skid || !roof || skid.depth < 320) return;
  const scaleY = (skid.y - roof.y) / 158;
  if (scaleY <= 0) return;
  const scaleX = scaleY * scene.sx / scene.sy;
  const attitude = pursuitFlightAttitude(track, state.rawProgress, station);
  const bank = attitude.bank + Math.cos(seconds * .46) * .012;
  const cos = Math.cos(bank), sin = Math.sin(bank);
  const point = (x, y) => {
    x -= 256;
    y -= 222;
    return [skid.x + (x * cos - y * sin) * scaleX, skid.y + (x * sin + y * cos) * scaleY];
  };
  emit([point(0, 0), point(512, 0), point(512, 256), point(0, 256)], airframeUV(attitude.yaw), skid.depth);

  const turn = seconds * 30;
  const rotorCos = Math.cos(turn), rotorSin = Math.sin(turn);
  const tilt = .19;
  const rotorPoint = (x, y) => {
    x -= 256;
    y = (y - 64) / tilt;
    return point(256 + rotorCos * x - rotorSin * y, 64 + (rotorSin * x + rotorCos * y) * tilt);
  };
  emit([rotorPoint(64, 16), rotorPoint(410, 16), rotorPoint(410, 91), rotorPoint(64, 91)], rotorUV, skid.depth);
}
