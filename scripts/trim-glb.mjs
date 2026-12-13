/**
 * Cuts away the part of a model above (or below) a height, e.g. a lamp and books that an
 * image-to-3D tool copied from the photo onto a nightstand. Triangles entirely past the cut are
 * removed and unused vertices are dropped, so the viewer frames only what is left.
 *
 * Usage:  node scripts/trim-glb.mjs --above 0.005 in.glb out.glb     (keeps y <= 0.005)
 *         node scripts/trim-glb.mjs --below -0.9 in.glb out.glb      (keeps y >= -0.9)
 *
 * Works on unquantized files (float positions, indexed triangles, one buffer): run it before
 * compress-glb.mjs.
 */
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const take = (name) => {
  const i = args.indexOf(name);
  if (i < 0) return null;
  const v = Number(args[i + 1]);
  args.splice(i, 2);
  return v;
};
const ABOVE = take("--above");
const BELOW = take("--below");
const [input, output] = args;
if (!input || !output || (ABOVE == null && BELOW == null)) {
  console.error("Usage: node scripts/trim-glb.mjs (--above Y | --below Y) in.glb out.glb");
  process.exit(1);
}

const pad4 = (n) => (n + 3) & ~3;
const glb = readFileSync(input);
const jsonLen = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString("utf8"));
const binStart = 20 + jsonLen + 8;
const bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLen));

const SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const replaced = new Map();

for (const mesh of json.meshes) for (const prim of mesh.primitives) {
  const pos = json.accessors[prim.attributes.POSITION];
  const pv = json.bufferViews[pos.bufferView];
  const pStart = (pv.byteOffset ?? 0) + (pos.byteOffset ?? 0);
  const pStride = pv.byteStride ?? 12;
  const y = (i) => bin.readFloatLE(pStart + i * pStride + 4);

  const ia = json.accessors[prim.indices];
  const iv = json.bufferViews[ia.bufferView];
  const iStart = (iv.byteOffset ?? 0) + (ia.byteOffset ?? 0);
  const iSize = SIZE[ia.componentType];
  const readIdx = (k) => (iSize === 2 ? bin.readUInt16LE(iStart + k * 2) : bin.readUInt32LE(iStart + k * 4));

  const cut = (v) => (ABOVE != null && v > ABOVE) || (BELOW != null && v < BELOW);
  const kept = [];
  for (let t = 0; t < ia.count; t += 3) {
    const tri = [readIdx(t), readIdx(t + 1), readIdx(t + 2)];
    if (!tri.every((i) => cut(y(i)))) kept.push(...tri);
  }

  // Compact the vertices: only those still used, in a new order.
  const remap = new Map();
  for (const i of kept) if (!remap.has(i)) remap.set(i, remap.size);
  const order = [...remap.keys()];

  for (const [name, accId] of Object.entries(prim.attributes)) {
    const acc = json.accessors[accId];
    const view = json.bufferViews[acc.bufferView];
    const elem = SIZE[acc.componentType] * COMPS[acc.type];
    const stride = view.byteStride ?? elem;
    const start = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const out = Buffer.alloc(order.length * elem);
    order.forEach((src, dst) => bin.copy(out, dst * elem, start + src * stride, start + src * stride + elem));
    replaced.set(acc.bufferView, out);
    delete json.bufferViews[acc.bufferView].byteStride;
    acc.byteOffset = 0;
    acc.count = order.length;
    if (name === "POSITION") {
      const lo = [Infinity, Infinity, Infinity];
      const hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < order.length; i++) for (let c = 0; c < 3; c++) {
        const v = out.readFloatLE(i * 12 + c * 4);
        lo[c] = Math.min(lo[c], v);
        hi[c] = Math.max(hi[c], v);
      }
      acc.min = lo;
      acc.max = hi;
    }
  }
  const big = order.length > 65535;
  const ib = Buffer.alloc(kept.length * (big ? 4 : 2));
  kept.forEach((i, k) => (big ? ib.writeUInt32LE(remap.get(i), k * 4) : ib.writeUInt16LE(remap.get(i), k * 2)));
  replaced.set(ia.bufferView, ib);
  Object.assign(ia, { componentType: big ? 5125 : 5123, count: kept.length, byteOffset: 0 });
  console.log(`  kept ${kept.length / 3} triangles, ${order.length} vertices`);
}

const parts = [];
let offset = 0;
json.bufferViews.forEach((view, i) => {
  const data = replaced.get(i) ?? bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  const aligned = pad4(offset);
  if (aligned > offset) parts.push(Buffer.alloc(aligned - offset));
  view.byteOffset = aligned;
  view.byteLength = data.length;
  parts.push(data);
  offset = aligned + data.length;
});
const binOut = Buffer.concat([...parts, Buffer.alloc(pad4(offset) - offset)]);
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
writeFileSync(output, Buffer.concat([head, chunk(jsonBuf.length, 0x4e4f534a), jsonBuf, chunk(binOut.length, 0x004e4942), binOut]));
console.log(`${output}: written`);
