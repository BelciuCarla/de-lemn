/**
 * Makes .glb models much lighter for the web by shrinking their textures.
 *
 * In the AI-generated models, 80–90% of the file is one big PNG texture (~1 MB). This script
 * re-encodes every texture: longest side at most --max px (default 1024), JPEG for opaque
 * images, PNG only when the image really uses transparency. The geometry is not touched, and no
 * decoder is needed in the browser (unlike Draco / Meshopt).
 *
 * With --quantize it also stores the geometry in fewer bytes (KHR_mesh_quantization), which
 * roughly halves the mesh; browsers read it natively.
 *
 * Usage:  node scripts/compress-glb.mjs public/models/*.glb                  (overwrites in place)
 *         node scripts/compress-glb.mjs --quantize --out dir in.glb          (writes to dir/)
 *         node scripts/compress-glb.mjs --max 2048 --quality 90 in.glb
 *
 * Needs `sharp`, which Next.js installs for image optimisation.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import sharp from "sharp";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const MAX = Number(opt("--max", 1024));
const OUT = opt("--out", null);
const QUALITY = Number(opt("--quality", 82));

const QUANTIZE = args.includes("--quantize") && !!args.splice(args.indexOf("--quantize"), 1);

const pad4 = (n) => (n + 3) & ~3;

/**
 * KHR_mesh_quantization: stores positions as int16, normals as int8 and UVs as uint16 instead of
 * float32, roughly halving the geometry. Three.js / model-viewer read it natively (no decoder).
 * Positions are mapped to [-1, 1] and the mesh node gets a uniform scale + translation back, so
 * the model keeps its size. Only simple files are handled (one node per mesh, one view per
 * attribute); anything else is left as it is.
 */
function quantize(json, bin, replaced) {
  const FLOAT = 5126;
  const meshNodes = (json.nodes ?? []).filter((n) => n.mesh != null);
  const simple =
    meshNodes.length === (json.meshes ?? []).length &&
    meshNodes.every((n) => !n.matrix && !n.rotation && !n.scale && !n.translation && !n.children?.length && !n.skin) &&
    !json.animations?.length;
  if (!simple) return console.log("  (quantize skipped: scene is not a plain list of meshes)");

  const views = new Map(); // bufferView -> number of accessors using it
  for (const a of json.accessors) if (a.bufferView != null) views.set(a.bufferView, (views.get(a.bufferView) ?? 0) + 1);
  const readFloats = (acc) => {
    const view = json.bufferViews[acc.bufferView];
    const start = (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const comps = { VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type];
    const stride = view.byteStride ?? comps * 4;
    const out = new Float32Array(acc.count * comps);
    for (let i = 0; i < acc.count; i++) for (let c = 0; c < comps; c++) out[i * comps + c] = bin.readFloatLE(start + i * stride + c * 4);
    return { out, comps };
  };
  const usable = (id) => {
    const a = json.accessors[id];
    return a && a.componentType === FLOAT && !a.sparse && views.get(a.bufferView) === 1 && !replaced.has(a.bufferView);
  };

  for (const node of meshNodes) {
    const prims = json.meshes[node.mesh].primitives;
    // One transform per node: take the bounds of all its positions.
    const posIds = prims.map((p) => p.attributes.POSITION).filter(usable);
    if (posIds.length !== prims.length) continue;
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (const id of posIds) for (let c = 0; c < 3; c++) {
      lo[c] = Math.min(lo[c], json.accessors[id].min[c]);
      hi[c] = Math.max(hi[c], json.accessors[id].max[c]);
    }
    const centre = lo.map((v, c) => (v + hi[c]) / 2);
    const half = Math.max(...hi.map((v, c) => (v - lo[c]) / 2)) || 1;

    for (const p of prims) {
      // positions: int16 normalized, 4-byte aligned (stride 8)
      const pa = json.accessors[p.attributes.POSITION];
      const { out } = readFloats(pa);
      const buf = Buffer.alloc(pa.count * 8);
      const min = [32767, 32767, 32767];
      const max = [-32767, -32767, -32767];
      for (let i = 0; i < pa.count; i++) for (let c = 0; c < 3; c++) {
        const q = Math.max(-32767, Math.min(32767, Math.round(((out[i * 3 + c] - centre[c]) / half) * 32767)));
        buf.writeInt16LE(q, i * 8 + c * 2);
        min[c] = Math.min(min[c], q);
        max[c] = Math.max(max[c], q);
      }
      replaced.set(pa.bufferView, buf);
      json.bufferViews[pa.bufferView].byteStride = 8;
      Object.assign(pa, { componentType: 5122, normalized: true, byteOffset: 0, min: min.map((v) => v / 32767), max: max.map((v) => v / 32767) });

      // normals: int8 normalized (stride 4)
      if (usable(p.attributes.NORMAL)) {
        const na = json.accessors[p.attributes.NORMAL];
        const { out: n } = readFloats(na);
        const nb = Buffer.alloc(na.count * 4);
        for (let i = 0; i < na.count * 3; i++) nb.writeInt8(Math.max(-127, Math.min(127, Math.round(n[i] * 127))), Math.floor(i / 3) * 4 + (i % 3));
        replaced.set(na.bufferView, nb);
        json.bufferViews[na.bufferView].byteStride = 4;
        Object.assign(na, { componentType: 5120, normalized: true, byteOffset: 0 });
        delete na.min;
        delete na.max;
      }

      // UVs: uint16 normalized, only when they stay inside 0..1
      if (usable(p.attributes.TEXCOORD_0)) {
        const ua = json.accessors[p.attributes.TEXCOORD_0];
        const { out: uv } = readFloats(ua);
        if (uv.every((v) => v >= 0 && v <= 1)) {
          const ub = Buffer.alloc(ua.count * 4);
          for (let i = 0; i < uv.length; i++) ub.writeUInt16LE(Math.round(uv[i] * 65535), i * 2);
          replaced.set(ua.bufferView, ub);
          json.bufferViews[ua.bufferView].byteStride = 4;
          Object.assign(ua, { componentType: 5123, normalized: true, byteOffset: 0 });
          delete ua.min;
          delete ua.max;
        }
      }
    }
    node.translation = centre;
    node.scale = [half, half, half];
  }
  json.extensionsUsed = [...new Set([...(json.extensionsUsed ?? []), "KHR_mesh_quantization"])];
  json.extensionsRequired = [...new Set([...(json.extensionsRequired ?? []), "KHR_mesh_quantization"])];
}

async function compress(file) {
  const glb = readFileSync(file);
  if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error(`${file}: not a .glb file`);
  const jsonLen = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString("utf8"));
  const binStart = 20 + jsonLen + 8;
  const bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLen));
  if ((json.buffers ?? []).length !== 1) throw new Error(`${file}: expected exactly one buffer`);

  // New bytes for the buffer views that hold images.
  const replaced = new Map();
  for (const img of json.images ?? []) {
    if (img.bufferView == null) continue;
    const view = json.bufferViews[img.bufferView];
    const src = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
    const meta = await sharp(src).metadata();
    const stats = meta.hasAlpha ? await sharp(src).stats() : null;
    const transparent = !!stats && !stats.isOpaque;
    let pipeline = sharp(src).resize({ width: MAX, height: MAX, fit: "inside", withoutEnlargement: true });
    pipeline = transparent ? pipeline.png({ compressionLevel: 9, palette: false }) : pipeline.flatten({ background: "#ffffff" }).jpeg({ quality: QUALITY, mozjpeg: true });
    const out = await pipeline.toBuffer();
    if (out.length < src.length) {
      replaced.set(img.bufferView, out);
      img.mimeType = transparent ? "image/png" : "image/jpeg";
    }
  }

  if (QUANTIZE) quantize(json, bin, replaced);

  // Rebuild the binary chunk, keeping every view 4-byte aligned.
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

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + jsonBuf.length + 8 + binOut.length, 8);
  const chunk = (len, type) => {
    const b = Buffer.alloc(8);
    b.writeUInt32LE(len, 0);
    b.writeUInt32LE(type, 4);
    return b;
  };
  const result = Buffer.concat([header, chunk(jsonBuf.length, 0x4e4f534a), jsonBuf, chunk(binOut.length, 0x004e4942), binOut]);

  const target = OUT ? join(OUT, basename(file)) : file;
  if (OUT) mkdirSync(OUT, { recursive: true });
  writeFileSync(target, result);
  console.log(`${basename(file)}: ${Math.round(glb.length / 1024)} KB → ${Math.round(result.length / 1024)} KB`);
}

if (!args.length) {
  console.error("Usage: node scripts/compress-glb.mjs [--max 1024] [--quality 82] [--out dir] file.glb ...");
  process.exit(1);
}
for (const f of args) await compress(f);
