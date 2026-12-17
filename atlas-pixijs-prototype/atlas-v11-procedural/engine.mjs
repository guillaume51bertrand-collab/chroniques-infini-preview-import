/**
 * Atlas V11 — procedural world core
 * Pure deterministic data generator. No rendering, assets, corridors or app state.
 * A graph edge is exclusively a paired teleportation between two autonomous rooms.
 */

const MAX_PORTALS_PER_ROOM = 5;

function makeRandom(seed) {
  let state = Number(seed) >>> 0;
  return function random() {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function integer(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

function validateConfig(config) {
  if (!config || typeof config !== 'object') throw new TypeError('Configuration du monde absente.');
  if (!Number.isInteger(config.roomCount) || config.roomCount < 2 || config.roomCount > 500) {
    throw new RangeError('roomCount doit être un entier compris entre 2 et 500.');
  }
  if (!Number.isInteger(config.seed)) throw new TypeError('Une graine entière est obligatoire.');
  if (!Array.isArray(config.biomes) || config.biomes.length === 0 ||
      config.biomes.some(x => typeof x !== 'string' || !x.trim()) ||
      new Set(config.biomes).size !== config.biomes.length) {
    throw new TypeError('biomes doit être une liste non vide de noms uniques.');
  }
  const d = config.dimensionRange;
  if (!d || !Number.isFinite(d.min) || !Number.isFinite(d.max) ||
      d.min <= 0 || d.max < d.min) {
    throw new RangeError('dimensionRange.min/max doivent être des dimensions positives cohérentes.');
  }
  const extra = config.extraPortalPairs ?? 0;
  if (!Number.isInteger(extra) || extra < 0) {
    throw new RangeError('extraPortalPairs doit être un entier positif ou nul.');
  }
  return { extraPortalPairs: extra };
}

function roomDimensions(random, range) {
  const width = integer(random, range.min, range.max);
  const height = integer(random, range.min, range.max);
  return {
    width,
    height,
    shape: width === height ? 'square' : 'rectangle'
  };
}

function placeRooms(rooms, random, range, gap = 30) {
  if (!Number.isFinite(gap) || gap < 0) throw new RangeError('mapGap doit être un nombre positif ou nul.');
  const placed = [];
  const bounds = () => placed.reduce((b, r) => ({
    minX: Math.min(b.minX, r.position.x),
    minY: Math.min(b.minY, r.position.y),
    maxX: Math.max(b.maxX, r.position.x + r.dimensions.width),
    maxY: Math.max(b.maxY, r.position.y + r.dimensions.height)
  }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
  rooms.forEach((room, index) => {
    if (index === 0) {
      room.position = { x: 0, y: 0 };
      placed.push(room);
      return;
    }
    let best = null;
    let bestScore = Infinity;
    const attempts = Math.min(160, Math.max(64, placed.length * 3));
    for (let attempt = 0; attempt < attempts; attempt++) {
      const anchor = placed[integer(random, 0, placed.length - 1)];
      const angle = random() * Math.PI * 2;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const halfX = (anchor.dimensions.width + room.dimensions.width) / 2 + gap;
      const halfY = (anchor.dimensions.height + room.dimensions.height) / 2 + gap;
      const distance = Math.max(halfX / Math.max(Math.abs(dx), 0.0001), halfY / Math.max(Math.abs(dy), 0.0001));
      const anchorX = anchor.position.x + anchor.dimensions.width / 2;
      const anchorY = anchor.position.y + anchor.dimensions.height / 2;
      const cx = anchorX + dx * distance;
      const cy = anchorY + dy * distance;
      const candidate = {
        x: Math.max(0, cx - room.dimensions.width / 2),
        y: Math.max(0, cy - room.dimensions.height / 2)
      };
      let overlaps = false;
      for (const other of placed) {
        const separated = candidate.x + room.dimensions.width + gap <= other.position.x ||
          other.position.x + other.dimensions.width + gap <= candidate.x ||
          candidate.y + room.dimensions.height + gap <= other.position.y ||
          other.position.y + other.dimensions.height + gap <= candidate.y;
        if (!separated) { overlaps = true; break; }
      }
      if (overlaps) continue;
      const current = bounds();
      const minX = Math.min(current.minX, candidate.x);
      const minY = Math.min(current.minY, candidate.y);
      const maxX = Math.max(current.maxX, candidate.x + room.dimensions.width);
      const maxY = Math.max(current.maxY, candidate.y + room.dimensions.height);
      const width = maxX - minX, height = maxY - minY;
      const aspectPenalty = Math.abs(Math.log(width / height)) * width * height * 0.12;
      const score = width * height + aspectPenalty + random() * width * height * 0.015;
      if (score < bestScore) { bestScore = score; best = candidate; }
    }
    if (!best) throw new Error('Impossible de placer sans chevauchement la pièce ' + room.id + '.');
    room.position = best;
    placed.push(room);
  });
  const b = bounds();
  for (const room of rooms) {
    room.position.x -= b.minX;
    room.position.y -= b.minY;
  }
  return {
    columns: null,
    rows: null,
    width: b.maxX - b.minX,
    height: b.maxY - b.minY,
    gap,
    arrangement: 'organic-non-overlapping-regions'
  };
}

function pairKey(a, b) {
  return a < b ? a + '|' + b : b + '|' + a;
}

/**
 * Generate one connected world.
 * Required config:
 *   { roomCount, seed, biomes: string[], dimensionRange: {min,max} }
 * Optional:
 *   { extraPortalPairs: number } — additional teleport pairs beyond the spanning tree.
 */
export function generateWorld(config) {
  const { extraPortalPairs } = validateConfig(config);
  const random = makeRandom(config.seed);
  const rooms = [];
  const degree = [];
  const pairs = [];
  const pairSet = new Set();

  for (let i = 0; i < config.roomCount; i++) {
    const dims = roomDimensions(random, config.dimensionRange);
    rooms.push({
      id: 'ROOM-' + String(i + 1).padStart(4, '0'),
      biome: config.biomes[integer(random, 0, config.biomes.length - 1)],
      dimensions: dims,
      boundary: { closed: true, openings: [] },
      portalIds: []
    });
    degree.push(0);
  }

  function addPair(a, b) {
    if (a === b) throw new Error('Un portail ne peut pas renvoyer vers la même pièce.');
    const key = pairKey(a, b);
    if (pairSet.has(key)) return false;
    if (degree[a] >= MAX_PORTALS_PER_ROOM || degree[b] >= MAX_PORTALS_PER_ROOM) return false;

    const pairId = 'TP-' + String(pairs.length + 1).padStart(4, '0');
    const portalA = pairId + '-A';
    const portalB = pairId + '-B';
    pairs.push({
      id: pairId,
      type: 'teleport',
      endpoints: [
        { id: portalA, roomId: rooms[a].id, destinationPortalId: portalB, destinationRoomId: rooms[b].id },
        { id: portalB, roomId: rooms[b].id, destinationPortalId: portalA, destinationRoomId: rooms[a].id }
      ]
    });
    rooms[a].portalIds.push(portalA);
    rooms[b].portalIds.push(portalB);
    rooms[a].boundary.openings.push({ portalId: portalA, type: 'teleportation' });
    rooms[b].boundary.openings.push({ portalId: portalB, type: 'teleportation' });
    degree[a]++;
    degree[b]++;
    pairSet.add(key);
    return true;
  }

  // Connected spanning tree: each new room receives one paired portal to an
  // already connected room. Parent capacity is capped at five portal endpoints.
  for (let child = 1; child < rooms.length; child++) {
    const candidates = [];
    for (let parent = 0; parent < child; parent++) {
      if (degree[parent] < MAX_PORTALS_PER_ROOM) candidates.push(parent);
    }
    if (!candidates.length) throw new Error('Impossible de construire un réseau connecté avec la limite de cinq portails.');
    const parent = candidates[integer(random, 0, candidates.length - 1)];
    addPair(parent, child);
  }

  // Optional extra paired portals create alternate logical routes, never corridors.
  let added = 0;
  let attempts = 0;
  const maxAttempts = Math.max(100, config.roomCount * config.roomCount * 4);
  while (added < extraPortalPairs && attempts < maxAttempts) {
    attempts++;
    const a = integer(random, 0, rooms.length - 1);
    const b = integer(random, 0, rooms.length - 1);
    if (a !== b && addPair(a, b)) added++;
  }
  if (added !== extraPortalPairs) {
    throw new RangeError('Impossible de créer le nombre demandé de portails supplémentaires sans dépasser cinq par pièce.');
  }

  const mapLayout = placeRooms(rooms, random, config.dimensionRange, config.mapGap ?? 30);

  const world = {
    schema: 'atlas-v11-world/1',
    seed: config.seed >>> 0,
    roomCount: rooms.length,
    roomDimensionRange: { ...config.dimensionRange },
    mapLayout,
    biomeCatalog: [...config.biomes],
    rooms,
    teleportPairs: pairs,
    rules: {
      roomPerimeters: 'closed',
      physicalPassages: false,
      corridors: false,
      travel: 'paired-portal-teleportation-only',
      maxPortalEndpointsPerRoom: MAX_PORTALS_PER_ROOM
    }
  };

  const report = validateWorld(world);
  if (!report.valid) throw new Error('Le générateur a produit un monde invalide : ' + report.errors.join(' '));
  return world;
}

export function validateWorld(world) {
  const errors = [];
  if (!world || world.schema !== 'atlas-v11-world/1') errors.push('Schéma de monde invalide.');
  if (!Array.isArray(world?.rooms) || world.rooms.length < 2) errors.push('Le monde doit contenir au moins deux pièces.');
  if (!Array.isArray(world?.teleportPairs)) errors.push('Liste des paires de téléportation absente.');
  if (errors.length) return { valid: false, errors };

  const roomById = new Map(world.rooms.map(room => [room.id, room]));
  const endpointOwners = new Map();
  const adjacency = new Map(world.rooms.map(room => [room.id, []]));

  for (const room of world.rooms) {
    if (!room.boundary?.closed) errors.push(room.id + ' : périmètre non fermé.');
    if (room.boundary?.openings?.length !== room.portalIds?.length) errors.push(room.id + ' : incohérence entre ouvertures et portails.');
    if (!Array.isArray(room.portalIds) || room.portalIds.length < 1 || room.portalIds.length > MAX_PORTALS_PER_ROOM) {
      errors.push(room.id + ' : nombre de portails hors limites (1–5).');
    }
    if (!['square', 'rectangle'].includes(room.dimensions?.shape)) errors.push(room.id + ' : forme de pièce invalide.');
    if (!(room.dimensions?.width > 0) || !(room.dimensions?.height > 0)) errors.push(room.id + ' : dimensions invalides.');
  }

  for (const room of world.rooms) {
    if (!Number.isFinite(room.position?.x) || !Number.isFinite(room.position?.y) ||
        room.position.x < 0 || room.position.y < 0) {
      errors.push(room.id + ' : position de carte invalide.');
    }
  }
  for (let i = 0; i < world.rooms.length; i++) {
    const a = world.rooms[i];
    for (let j = i + 1; j < world.rooms.length; j++) {
      const b = world.rooms[j];
      if (!a.position || !b.position) continue;
      const separated =
        a.position.x + a.dimensions.width <= b.position.x ||
        b.position.x + b.dimensions.width <= a.position.x ||
        a.position.y + a.dimensions.height <= b.position.y ||
        b.position.y + b.dimensions.height <= a.position.y;
      if (!separated) errors.push(a.id + ' et ' + b.id + ' : chevauchement sur la carte monde.');
    }
  }

  const seenPairs = new Set();
  for (const pair of world.teleportPairs) {
    if (pair.type !== 'teleport' || !Array.isArray(pair.endpoints) || pair.endpoints.length !== 2) {
      errors.push(pair.id + ' : paire de téléportation mal formée.');
      continue;
    }
    const [a, b] = pair.endpoints;
    if (a.roomId === b.roomId) errors.push(pair.id + ' : auto-destination interdite.');
    if (!roomById.has(a.roomId) || !roomById.has(b.roomId)) errors.push(pair.id + ' : pièce de destination inconnue.');
    if (a.destinationRoomId !== b.roomId || b.destinationRoomId !== a.roomId ||
        a.destinationPortalId !== b.id || b.destinationPortalId !== a.id) {
      errors.push(pair.id + ' : appariement des destinations incohérent.');
    }
    for (const endpoint of [a, b]) {
      if (endpointOwners.has(endpoint.id)) errors.push(endpoint.id + ' : identifiant de portail dupliqué.');
      endpointOwners.set(endpoint.id, endpoint.roomId);
    }
    const key = pairKey(a.roomId, b.roomId);
    if (seenPairs.has(key)) errors.push(pair.id + ' : paire de pièces dupliquée.');
    seenPairs.add(key);
    if (adjacency.has(a.roomId) && adjacency.has(b.roomId)) {
      adjacency.get(a.roomId).push(b.roomId);
      adjacency.get(b.roomId).push(a.roomId);
    }
  }

  for (const room of world.rooms) {
    for (const portalId of room.portalIds || []) {
      if (endpointOwners.get(portalId) !== room.id) errors.push(room.id + ' : portail absent ou affecté à une autre pièce (' + portalId + ').');
    }
  }

  const visited = new Set();
  const queue = [world.rooms[0].id];
  while (queue.length) {
    const id = queue.shift();
    if (visited.has(id)) continue;
    visited.add(id);
    for (const next of adjacency.get(id) || []) if (!visited.has(next)) queue.push(next);
  }
  if (visited.size !== world.rooms.length) errors.push('Le réseau de téléportation ne relie pas toutes les pièces.');

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      rooms: world.rooms.length,
      teleportPairs: world.teleportPairs.length,
      portalEndpoints: endpointOwners.size,
      connectedRooms: visited.size,
      maxDegree: Math.max(...world.rooms.map(room => room.portalIds.length))
    }
  };
}
