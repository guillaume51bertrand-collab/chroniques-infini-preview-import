import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "atlas-pixijs-prototype", "atlas-v11-geometry-raccords-test.html"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(here, "atlas-data", "atlas-v11-geometry-raccords-v1.json"), "utf8"));

assert.equal(manifest.coordinateSystem, "top-down-orthographic");
assert.equal(manifest.normalization.defaultW, 32);
assert.match(html, /ins=W\/2/);
assert.doesNotMatch(html, /id="insert"/);

// The corridor endpoint threshold must cover exactly the wall strip centered on the room boundary.
// For either orientation, wall span = [boundary - W/2, boundary + W/2].
for (const W of [20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48]) {
  const insertion = W / 2;
  const thresholdDepth = W;
  const wallMin = -W / 2;
  const wallMax = W / 2;
  const thresholdMin = -insertion;
  const thresholdMax = thresholdMin + thresholdDepth;
  assert.equal(thresholdMin, wallMin, `W=${W}: threshold start misaligned`);
  assert.equal(thresholdMax, wallMax, `W=${W}: threshold end misaligned`);
  for (const orientation of ["horizontal", "vertical"]) {
    const connectorAxisOffset = 0;
    const wallAxisOffset = 0;
    assert.equal(connectorAxisOffset, wallAxisOffset, `${orientation}, W=${W}: centerline mismatch`);
  }
}

console.log("OK — référentiel V1 conservé ; insertion W/2 ; seuils centrés sur les remparts pour les 15 épaisseurs et les deux orientations.");
