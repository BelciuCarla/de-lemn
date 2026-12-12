/**
 * Puts several .glb models side by side in one file, e.g. a set of climbing holds, so the
 * customer turns the whole set at once in the 3D viewer.
 *
 * Every model is scaled to the same size (its longest side = 1), sat on the ground and placed on
 * a grid. The placement is written into the vertices themselves (no node transforms), so the
 * result can still be compressed with:  node scripts/compress-glb.mjs --quantize out.glb
 *
 * Usage:  node scripts/merge-glb.mjs --out public/models/prize.glb --cols 3 a.glb b.glb c.glb ...
 *
 * Handles the simple files image-to-3D tools produce (float positions, one buffer each).
 */
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const take = (name, fallback) => {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const OUT = take("--out", null);
const COLS = Number(take("--cols", 3));
const GAP = Number(take("--gap", 0.25));
if (!OUT || !args.length) {
  console.error("Usage: node scripts/merge-glb.mjs --out out.glb [--cols 3] [--gap 0.25] a.glb b.glb ...");
  process.exit(1);
}

const pad4 = (n) => (n + 3) & ~3;

function read(file) {
  const glb = readFileSync(file);
  const jsonLen = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString("utf8"));
  const binStart = 20 + jsonLen + 8;
  const bin = Buffer.from(glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLen)));
  return { json, bin };
}

const out = { asset: { version: "2.0", generator: "de.lemn merge-glb" }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] };
const chunks = [];
let binLength = 0;

args.forEach((file, n) => {
  const { json, bin } = read(file);
  if ((json.nodes ?? []).some((nd) => nd.matrix || nd.rotation || nd.scale || nd.translation)) throw new Error(`${file}: node transforms are not supported`);

  // Bounds of all positions → uniform scale to size 1, centred on x/z, sitting on y = 0.
  const posIds = json.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION));
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const id of posIds) for (let c = 0; c < 3; c++) {
    lo[c] = Math.min(lo[c], json.accessors[id].min[c]);
    hi[c] = Math.max(hi[c], json.accessors[id].max[c]);
  }
  const size = Math.max(...hi.map((v, c) => v - lo[c])) || 1;
  const k = 1 / size;
  const col = n % COLS;
  const row = Math.floor(n / COLS);
  const offset = [col * (1 + GAP) - ((Math.min(COLS, args.length) - 1) * (1 + GAP)) / 2, 0, row * (1 + GAP)];
  const centre = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];

  for (const id of new Set(posIds)) {
    const acc = json.accessors[id];
    const view = json.bufferViews[acc.bufferView];
    const start = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const stride = view.byteStride ?? 12;
    for (let i = 0; i < acc.count; i++) for (let c = 0; c < 3; c++) {
      const at = start + i * stride + c * 4;
      bin.writeFloatLE((bin.readFloatLE(at) - centre[c]) * k + offset[c], at);
    }
    acc.min = acc.min.map((v, c) => (v - centre[c]) * k + offset[c]);
    acc.max = acc.max.map((v, c) => (v - centre[c]) * k + offset[c]);
  }

  // Append this file's arrays with shifted indices.
  const base = {
    bufferViews: out.bufferViews.length, accessors: out.accessors.length, images: out.images.length,
    samplers: out.samplers.length, textures: out.textures.length, materials: out.materials.length, meshes: out.meshes.length,
  };
  const binBase = pad4(binLength);
  if (binBase > binLength) chunks.push(Buffer.alloc(binBase - binLength));
  chunks.push(bin);
  binLength = binBase + bin.length;

  for (const v of json.bufferViews) out.bufferViews.push({ ...v, buffer: 0, byteOffset: binBase + (v.byteOffset ?? 0) });
  for (const a of json.accessors) out.accessors.push({ ...a, bufferView: a.bufferView + base.bufferViews });
  for (const im of json.images ?? []) out.images.push({ ...im, bufferView: im.bufferView + base.bufferViews });
  for (const s of json.samplers ?? []) out.samplers.push(s);
  for (const t of json.textures ?? []) out.textures.push({ ...t, source: t.source + base.images, ...(t.sampler != null ? { sampler: t.sampler + base.samplers } : {}) });
  const tex = (ref) => (ref ? { ...ref, index: ref.index + base.textures } : undefined);
  for (const m of json.materials ?? []) {
    const pbr = m.pbrMetallicRoughness ?? {};
    out.materials.push({
      ...m,
      pbrMetallicRoughness: { ...pbr, baseColorTexture: tex(pbr.baseColorTexture), metallicRoughnessTexture: tex(pbr.metallicRoughnessTexture) },
      normalTexture: tex(m.normalTexture), occlusionTexture: tex(m.occlusionTexture), emissiveTexture: tex(m.emissiveTexture),
    });
  }
  for (const m of json.meshes) {
    out.meshes.push({
      ...m,
      primitives: m.primitives.map((p) => ({
        ...p,
        attributes: Object.fromEntries(Object.entries(p.attributes).map(([key, v]) => [key, v + base.accessors])),
        ...(p.indices != null ? { indices: p.indices + base.accessors } : {}),
        ...(p.material != null ? { material: p.material + base.materials } : {}),
      })),
    });
    out.scenes[0].nodes.push(out.nodes.length);
    out.nodes.push({ mesh: out.meshes.length - 1, name: `${file.split(/[\\/]/).pop()}` });
  }
});

const strip = (o) => JSON.parse(JSON.stringify(o)); // drops undefined texture refs
const json = strip(out);
for (const key of ["samplers", "textures", "images"]) if (!json[key].length) delete json[key];
const binOut = Buffer.concat([...chunks, Buffer.alloc(pad4(binLength) - binLength)]);
json.buffers[0].byteLength = binOut.length;
let jsonBuf = Buffer.from(JSON.stringify(json), "utf8");
jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(pad4(jsonBuf.length) - jsonBuf.length, 0x20)]);
const head = Buffer.alloc(12);
head.writeUInt32LE(0x46546c67, 0);
head.writeUInt32LE(2, 4);
head.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binOut.length, 8);
const chunk = (len, type) => {
  const b = Buffer.alloc(8);
  b.writeUInt32LE(len, 0);
  b.writeUInt32LE(type, 4);
  return b;
};
writeFileSync(OUT, Buffer.concat([head, chunk(jsonBuf.length, 0x4e4f534a), jsonBuf, chunk(binOut.length, 0x004e4942), binOut]));
console.log(`${OUT}: ${args.length} models, ${Math.round((12 + 16 + jsonBuf.length + binOut.length) / 1024)} KB`);
