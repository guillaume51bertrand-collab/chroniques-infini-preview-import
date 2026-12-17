import assert from 'node:assert/strict';
import { generateWorld, validateWorld } from './engine.mjs';

const biomes = ['Forêt ancestrale', 'Grand Désert', 'Plaines ancestrales', 'Terres gelées', 'Marais et tourbières', 'Océan et archipels', 'Terres volcaniques'];
const config = { roomCount: 48, seed: 20261217, biomes, dimensionRange: { min: 12, max: 36 }, extraPortalPairs: 24 };
const first = generateWorld(config);
const second = generateWorld(config);
assert.deepEqual(first, second, 'Une même graine doit produire un monde strictement identique.');
assert.equal(first.rooms.length, config.roomCount);
assert.ok(first.rooms.every(room => Number.isFinite(room.position.x) && Number.isFinite(room.position.y)));
assert.ok(first.mapLayout.width > 0 && first.mapLayout.height > 0);
for (let i = 0; i < first.rooms.length; i++) {
  for (let j = i + 1; j < first.rooms.length; j++) {
    const a = first.rooms[i], b = first.rooms[j];
    const separated =
      a.position.x + a.dimensions.width <= b.position.x ||
      b.position.x + b.dimensions.width <= a.position.x ||
      a.position.y + a.dimensions.height <= b.position.y ||
      b.position.y + b.dimensions.height <= a.position.y;
    assert.ok(separated, a.id + ' chevauche ' + b.id);
  }
}
assert.equal(validateWorld(first).valid, true);
assert.equal(validateWorld(first).stats.connectedRooms, config.roomCount);
assert.ok(first.rooms.every(room => room.boundary.closed));
assert.ok(first.rooms.every(room => room.portalIds.length >= 1 && room.portalIds.length <= 5));
assert.ok(first.teleportPairs.every(pair => pair.type === 'teleport' && pair.endpoints.length === 2));
assert.ok(first.rooms.every(room => ['square', 'rectangle'].includes(room.dimensions.shape)));
assert.equal(first.rules.physicalPassages, false);
assert.equal(first.rules.corridors, false);

// Stress-test a range of seeds and graph sizes.
for (let seed = 1; seed <= 250; seed++) {
  const count = 2 + (seed % 99);
  const world = generateWorld({
    roomCount: count,
    seed,
    biomes,
    dimensionRange: { min: 8, max: 42 },
    extraPortalPairs: seed % 30
  });
  const result = validateWorld(world);
  assert.equal(result.valid, true, 'Monde invalide pour la graine ' + seed + ': ' + result.errors.join('; '));
  assert.equal(result.stats.connectedRooms, count);
  assert.ok(result.stats.maxDegree <= 5);
}

console.log(JSON.stringify({
  status: 'PASS',
  deterministic: true,
  mainWorld: validateWorld(first).stats,
  stressSeeds: 250,
  rules: first.rules
}, null, 2));
