import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const utils = require('../js/utils.js');
const orbital = require('../js/orbital-math.js');
const am = require('../js/am-scope.js');
const tekken = require('../js/tekken-scope.js');
const relai = require('../js/relai-sim.js');

test('utils.fmtSigned avoids +- and negative zero', () => {
  assert.equal(utils.fmtSigned(3.456, 2), '+3.46');
  assert.equal(utils.fmtSigned(-1.234, 2), '-1.23');
  assert.equal(utils.fmtSigned(-0.0001, 2), '+0.00');
  assert.equal(utils.fmtSigned(0, 1), '+0.0');
});

test('orbital model obeys circular LEO bounds and period', () => {
  assert.ok(Math.abs(orbital.wrapPi(Math.PI * 3) + Math.PI) < 1e-9 || Math.abs(orbital.wrapPi(Math.PI * 3) - Math.PI) < 1e-9);
  const res = orbital.computeManilaLeoPass(Date.UTC(2026, 11, 20, 2, 0, 0));
  assert.ok(res.periodMin > 92 && res.periodMin < 93.2, `unexpected periodMin=${res.periodMin}`);
  assert.ok(res.current.elDeg >= -90 && res.current.elDeg <= 90);
  assert.ok(res.current.azDeg >= 0 && res.current.azDeg < 360);
  assert.ok(res.current.rangeKm >= 400 && res.current.rangeKm <= 13500);
  if (res.aos && res.tca && res.los) {
    assert.ok(res.aos.tSec <= res.tca.tSec);
    assert.ok(res.tca.tSec <= res.los.tSec);
    assert.ok(res.tca.elDeg >= res.aos.elDeg - 1e-6);
    assert.ok(Math.abs(res.aos.dopplerKhz) < 12 && Math.abs(res.los.dopplerKhz) < 12);
  }
  assert.match(orbital.fmtUtc(Date.UTC(2026, 0, 1, 0, 0, 0) / 1000), /^2026-01-01 00:00:00Z$/);
  assert.equal(orbital.fmtLatLon(14.5995, 121.0107), '14.60°N, 121.01°E');
  assert.equal(orbital.fmtLatLon(-33.8688, -70.6693), '33.87°S, 70.67°W');
});

test('AM receiver LC resonance and diode clipping physics hold', () => {
  const exactC = 1 / (Math.pow(2 * Math.PI * 1e6, 2) * (am.L_UH * 1e-6)) * 1e12;
  const resonant = am.computeAmSignalParams(exactC, 0.65, '1N34A');
  assert.ok(Math.abs(resonant.f0Khz - 1000) < 0.2);
  assert.ok(Math.abs(resonant.tankGain - 1) < 1e-3);
  assert.equal(resonant.locked, true);

  const ge = am.computeAmSignalParams(106, 0.65, '1N34A');
  const si = am.computeAmSignalParams(106, 0.65, '1N4148');
  assert.ok(ge.clipPct <= si.clipPct, 'germanium diode must clip less than or equal to silicon');
  assert.ok(ge.rippleMv >= 0 && si.rippleMv >= 0);

  const detuned = am.computeAmSignalParams(360, 0.65, '1N34A');
  assert.equal(detuned.locked, false);
  assert.ok(detuned.attenDb < -10);
});

test('Tekken bit-packing, menu chord, unique bit labels, and XOR checksum', () => {
  const names = tekken.TEKKEN_BITS.map((b) => b.name);
  assert.equal(new Set(names).size, 16, 'bit names must be unique across all 16 bits');

  assert.equal(tekken.packStateWord([0, 1, 2, 3]), (1 << 0) | (1 << 2), 'opposing stick axes must cancel');
  assert.equal(tekken.packStateWord([10, 11]), (1 << 10) | (1 << 11) | (1 << 12), 'START+SELECT must set EMU_MENU bit 12');

  const sq = tekken.computeTekkenPacket(tekken.packStateWord([4, 8]));
  assert.equal(sq.bytes[0], 0xaa);
  assert.equal(sq.hi, 0x01);
  assert.equal(sq.lo, 0x10);
  assert.equal(sq.crc, sq.hi ^ sq.lo);
  assert.equal(sq.pullupRaw, (~sq.word) & 0x0fff);
});

test('RelAI cosine deduplication normalizes, clusters monotonically, and drops zero alerts', () => {
  const zero = relai.normalizeVec([0, 0, 0]);
  assert.deepEqual(zero, [0, 0, 0]);

  const u = relai.normalizeVec([3, 4]);
  assert.ok(Math.abs(relai.cosineSim(u, u) - 1) < 1e-9);

  const loose = relai.clusterAlerts(0.55);
  const tight = relai.clusterAlerts(0.95);
  assert.ok(loose.length <= tight.length);
  assert.equal(tight.length, relai.RELAI_ALERTS.length);

  const flattened = relai.clusterAlerts(0.78).flat().sort((a, b) => a - b);
  assert.deepEqual(flattened, [0, 1, 2, 3, 4, 5, 6]);
});
