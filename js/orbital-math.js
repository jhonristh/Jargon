/* Deterministic circular LEO pass & Doppler model (h=400km, i=51.6deg, PUP Manila). */
(function (root) {
  'use strict';

  function wrapPi(rad) {
    let a = (rad + Math.PI) % (2 * Math.PI);
    if (a < 0) a += 2 * Math.PI;
    return a - Math.PI;
  }

  function computeManilaLeoPass(nowMs) {
    const RE = 6371.0; // km
    const ALT = 400.0; // km
    const R_ORB = RE + ALT; // 6771.0 km
    const MU = 398600.4418; // km^3 / s^2
    const INC = (51.6 * Math.PI) / 180;
    const OMEGA_E = 7.2921159e-5; // rad/s
    const MEAN_MOTION = Math.sqrt(MU / Math.pow(R_ORB, 3)); // rad/s
    const PERIOD_SEC = (2 * Math.PI) / MEAN_MOTION;
    const C_KMS = 299792.458; // km/s
    const F0_MHZ = 437.8; // Amateur satellite band (MHz)

    const OBS_LAT = (14.5995 * Math.PI) / 180;
    const OBS_LON = (121.0107 * Math.PI) / 180;
    const cosOLat = Math.cos(OBS_LAT);
    const sinOLat = Math.sin(OBS_LAT);
    const cosOLon = Math.cos(OBS_LON);
    const sinOLon = Math.sin(OBS_LON);

    const obsPos = [RE * cosOLat * cosOLon, RE * cosOLat * sinOLon, RE * sinOLat];
    const upVec = [cosOLat * cosOLon, cosOLat * sinOLon, sinOLat];
    const eastVec = [-sinOLon, cosOLon, 0];
    const northVec = [-sinOLat * cosOLon, -sinOLat * sinOLon, cosOLat];

    const EPOCH0 = Date.UTC(2026, 0, 1, 0, 0, 0) / 1000;
    const RAAN0 = (121.0107 * Math.PI) / 180;
    const U0 = (18.0 * Math.PI) / 180;

    function satPositionEcef(tSec) {
      const dt = tSec - EPOCH0;
      const u = U0 + MEAN_MOTION * dt;
      const raan = RAAN0 - OMEGA_E * dt;
      const sinU = Math.sin(u);
      const cosU = Math.cos(u);
      const lat = Math.asin(Math.sin(INC) * sinU);
      const lon = wrapPi(raan + Math.atan2(Math.cos(INC) * sinU, cosU));
      const cLat = Math.cos(lat);
      return {
        latDeg: (lat * 180) / Math.PI,
        lonDeg: (lon * 180) / Math.PI,
        pos: [R_ORB * cLat * Math.cos(lon), R_ORB * cLat * Math.sin(lon), R_ORB * Math.sin(lat)],
      };
    }

    function lookAt(tSec) {
      const s = satPositionEcef(tSec);
      const rx = s.pos[0] - obsPos[0];
      const ry = s.pos[1] - obsPos[1];
      const rz = s.pos[2] - obsPos[2];
      const rangeKm = Math.sqrt(rx * rx + ry * ry + rz * rz);
      const upDot = rx * upVec[0] + ry * upVec[1] + rz * upVec[2];
      const eastDot = rx * eastVec[0] + ry * eastVec[1] + rz * eastVec[2];
      const northDot = rx * northVec[0] + ry * northVec[1] + rz * northVec[2];
      const elDeg = (Math.asin(Math.max(-1, Math.min(1, upDot / rangeKm))) * 180) / Math.PI;
      const azDeg = ((Math.atan2(eastDot, northDot) * 180) / Math.PI + 360) % 360;

      const h = 0.5;
      const sPlus = satPositionEcef(tSec + h).pos;
      const sMinus = satPositionEcef(tSec - h).pos;
      const rPlus = Math.hypot(sPlus[0] - obsPos[0], sPlus[1] - obsPos[1], sPlus[2] - obsPos[2]);
      const rMinus = Math.hypot(sMinus[0] - obsPos[0], sMinus[1] - obsPos[1], sMinus[2] - obsPos[2]);
      const vrKmS = (rPlus - rMinus) / (2 * h);
      const dopplerKhz = -(F0_MHZ * 1000) * (vrKmS / C_KMS);

      return { tSec, latDeg: s.latDeg, lonDeg: s.lonDeg, rangeKm, elDeg, azDeg, vrKmS, dopplerKhz };
    }

    const nowSec = nowMs / 1000;
    const current = lookAt(nowSec);

    let aos = null;
    let tca = null;
    let los = null;
    let prev = lookAt(nowSec - 10);
    let inPass = prev.elDeg >= 0;
    if (inPass) {
      for (let bt = nowSec - 10; bt >= nowSec - 900; bt -= 10) {
        const sample = lookAt(bt);
        if (sample.elDeg < 0) {
          aos = lookAt(bt + 5);
          break;
        }
        aos = sample;
      }
      tca = current;
    }

    for (let dt = 0; dt <= 86400; dt += 10) {
      const sample = lookAt(nowSec + dt);
      if (!inPass && sample.elDeg >= 0) {
        inPass = true;
        aos = sample;
        tca = sample;
      } else if (inPass && sample.elDeg >= 0) {
        if (!tca || sample.elDeg > tca.elDeg) tca = sample;
      } else if (inPass && sample.elDeg < 0) {
        los = prev;
        break;
      }
      prev = sample;
    }

    return { periodMin: PERIOD_SEC / 60, current, aos, tca, los };
  }

  function fmtUtc(tSec) {
    return new Date(tSec * 1000).toISOString().replace('T', ' ').slice(0, 19) + 'Z';
  }

  function fmtLatLon(lat, lon) {
    const ns = lat >= 0 ? 'N' : 'S';
    const ew = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`;
  }

  const api = { wrapPi, computeManilaLeoPass, fmtUtc, fmtLatLon };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.JargonOrbital = api;
})(typeof window !== 'undefined' ? window : globalThis);
