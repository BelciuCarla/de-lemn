/**
 * Builds public/models/inele.glb: a ring stacking set made of real turned shapes instead of an
 * AI-generated mesh. The AI version kept painting rings in two colours (top one wood, side another);
 * here every ring is one solid species with grain running around it, so that cannot happen.
 *
 * Layout: five rings stacked on a walnut peg, four loose rings next to it.
 * Woods: oak (light honey), cherry (warm reddish-orange), walnut (dark brown).
 *
 * Usage:  node scripts/build-rings.mjs [out.glb]       (default public/models/inele.glb)
 * Needs `sharp` (installed with Next.js) to encode the wood textures as JPEG.
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const OUT = process.argv[2] ?? "public/models/inele.glb";

// ---------- wood textures ----------
const SPECIES = {
  oak: { base: [201, 156, 102], line: [150, 106, 62], lines: 9 },
  cherry: { base: [186, 100, 58], line: [138, 64, 34], lines: 11 },
  walnut: { base: [96, 61, 40], line: [58, 36, 24], lines: 10 },
};

/** Grain lines run along u (around the ring) and are stacked along v. Tiles seamlessly in u. */
async function woodTexture({ base, line, lines }, seed) {
  const W = 512, H = 256;
  const px = Buffer.alloc(W * H * 3);
  const r = (k) => Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453 % 1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H;
      // wobble of the grain lines: periodic in u so the seam around the ring is invisible
      const wob = 0.035 * Math.sin(2 * Math.PI * (2 * u + r(1))) + 0.02 * Math.sin(2 * Math.PI * (5 * u + r(2)));
      const g = (v + wob) * lines;
      const ring = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * g), 6); // thin dark lines
      const fine = 0.5 + 0.5 * Math.sin(2 * Math.PI * (v * 70 + 0.3 * Math.sin(2 * Math.PI * 3 * u)));
      const t = Math.min(1, 0.55 * ring + 0.08 * fine);
      const shade = 1 + 0.04 * Math.sin(2 * Math.PI * (u * 3 + r(3)));
      for (let c = 0; c < 3; c++) {
        const val = (base[c] * (1 - t) + line[c] * t) * shade;
        px[(y * W + x) * 3 + c] = Math.max(0, Math.min(255, Math.round(val)));
      }
    }
  }
  return sharp(px, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 86 }).toBuffer();
}

// ---------- geometry ----------
/** Revolves a closed/open profile [{r, y, nr, ny}] around Y. Returns positions, normals, uvs, indices. */
function lathe(profile, segments = 72) {
  const pos = [], nor = [], uv = [], idx = [];
  const P = profile.length;
  for (let j = 0; j <= segments; j++) {
    const a = (j / segments) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    profile.forEach((p, i) => {
      pos.push(p.r * c, p.y, -p.r * s);
      nor.push(p.nr * c, p.ny, -p.nr * s);
      uv.push(j / segments, i / (P - 1));
    });
  }
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < P - 1; i++) {
      const a = j * P + i, b = (j + 1) * P + i;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  // make the winding agree with the normals (glTF front faces are counter-clockwise)
  const v = (k) => pos.slice(k * 3, k * 3 + 3);
  for (let t = 0; t < idx.length; t += 3) {
    const [A, B, C] = [v(idx[t]), v(idx[t + 1]), v(idx[t + 2])];
    const e1 = B.map((x, k) => x - A[k]), e2 = C.map((x, k) => x - A[k]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const vn = nor.slice(idx[t] * 3, idx[t] * 3 + 3);
    if (n[0] * vn[0] + n[1] * vn[1] + n[2] * vn[2] < 0) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]];
  }
  return { pos, nor, uv, idx };
}

/** Ring cross-section: a rounded rectangle, walked around once. */
function ringProfile(ri, ro, h, c, steps = 8) {
  const rc = (ri + ro) / 2, a = (ro - ri) / 2, b = h / 2;
  const corners = [
    [rc + a - c, b + b - c, 0],
    [rc - a + c, b + b - c, Math.PI / 2],
    [rc - a + c, c, Math.PI],
    [rc + a - c, c, (3 * Math.PI) / 2],
  ];
  const pts = [];
  for (const [cr, cy, start] of corners) {
    for (let k = 0; k <= steps; k++) {
      const t = start + (k / steps) * (Math.PI / 2);
      pts.push({ r: cr + c * Math.cos(t), y: cy + c * Math.sin(t), nr: Math.cos(t), ny: Math.sin(t) });
    }
  }
  pts.push({ ...pts[0] });
  return pts;
}

/** Peg: flat bottom, straight shaft, rounded top. */
function pegProfile(r, H, steps = 10) {
  const pts = [{ r: 0, y: 0, nr: 0, ny: -1 }, { r, y: 0, nr: 0, ny: -1 }, { r, y: 0, nr: 1, ny: 0 }];
  for (let k = 0; k <= steps; k++) {
    const t = (k / steps) * (Math.PI / 2);
    pts.push({ r: r * Math.cos(t), y: H - r + r * Math.sin(t), nr: Math.cos(t), ny: Math.sin(t) });
  }
  return pts;
}

// sizes in meters: ring Ø 7 cm, 2 cm tall, hole Ø 3.2 cm; peg Ø 2.6 cm, 14 cm tall
const RING_H = 0.02;
const ring = lathe(ringProfile(0.016, 0.035, RING_H, 0.0065));
const peg = lathe(pegProfile(0.013, 0.14));

// ---------- scene ----------
const stack = ["cherry", "oak", "walnut", "cherry", "walnut"];
const loose = [
  { wood: "oak", x: -0.115, z: 0.02 },
  { wood: "walnut", x: -0.07, z: -0.07 },
  { wood: "cherry", x: -0.155, z: -0.06 },
  { wood: "oak", x: -0.09, z: 0.1 },
];
const instances = [
  { mesh: "peg", wood: "walnut", t: [0, 0, 0] },
  ...stack.map((wood, i) => ({ mesh: "ring", wood, t: [0, i * RING_H, 0] })),
  ...loose.map(({ wood, x, z }) => ({ mesh: "ring", wood, t: [x, 0, z] })),
];

// ---------- GLB writer ----------
const chunks = [];
let byteLength = 0;
const bufferViews = [], accessors = [];
function addView(buf, target) {
  const pad = (4 - (byteLength % 4)) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); byteLength += pad; }
  bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: buf.length, ...(target ? { target } : {}) });
  chunks.push(buf); byteLength += buf.length;
  return bufferViews.length - 1;
}
function addAccessor(arr, type, componentType, target, withBounds) {
  const Typed = componentType === 5126 ? Float32Array : Uint32Array;
  const view = addView(Buffer.from(new Typed(arr).buffer), target);
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type];
  const acc = { bufferView: view, componentType, count: arr.length / n, type };
  if (withBounds) {
    acc.min = [0, 1, 2].map((k) => Math.min(...arr.filter((_, i) => i % 3 === k)));
    acc.max = [0, 1, 2].map((k) => Math.max(...arr.filter((_, i) => i % 3 === k)));
  }
  accessors.push(acc);
  return accessors.length - 1;
}
function addMesh(g, material) {
  return {
    primitives: [{
      attributes: {
        POSITION: addAccessor(g.pos, "VEC3", 5126, 34962, true),
        NORMAL: addAccessor(g.nor, "VEC3", 5126, 34962),
        TEXCOORD_0: addAccessor(g.uv, "VEC2", 5126, 34962),
      },
      indices: addAccessor(g.idx, "SCALAR", 5125, 34963),
      material,
    }],
  };
}

const woods = Object.keys(SPECIES);
const images = [], textures = [], materials = [];
for (const [i, name] of woods.entries()) {
  const jpg = await woodTexture(SPECIES[name], i + 1);
  images.push({ bufferView: addView(jpg), mimeType: "image/jpeg" });
  textures.push({ sampler: 0, source: i });
  materials.push({
    name,
    pbrMetallicRoughness: { baseColorTexture: { index: i }, metallicFactor: 0, roughnessFactor: 0.52 },
  });
}

const meshes = [], meshIndex = {};
for (const inst of instances) {
  const key = `${inst.mesh}:${inst.wood}`;
  if (meshIndex[key] == null) {
    meshIndex[key] = meshes.length;
    meshes.push({ name: key, ...addMesh(inst.mesh === "peg" ? peg : ring, woods.indexOf(inst.wood)) });
  }
}
const nodes = instances.map((inst, i) => ({ name: `${inst.mesh}-${i}-${inst.wood}`, mesh: meshIndex[`${inst.mesh}:${inst.wood}`], translation: inst.t }));

const gltf = {
  asset: { version: "2.0", generator: "de.lemn scripts/build-rings.mjs" },
  scene: 0,
  scenes: [{ nodes: nodes.map((_, i) => i) }],
  nodes, meshes, materials, textures, images,
  samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }],
  accessors, bufferViews,
  buffers: [{ byteLength }],
};

const bin = Buffer.concat(chunks);
const binPadded = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
const json = Buffer.from(JSON.stringify(gltf));
const jsonPadded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + jsonPadded.length + 8 + binPadded.length, 8);
const chunk = (buf, type) => { const h = Buffer.alloc(8); h.writeUInt32LE(buf.length, 0); h.writeUInt32LE(type, 4); return Buffer.concat([h, buf]); };
const glb = Buffer.concat([header, chunk(jsonPadded, 0x4e4f534a), chunk(binPadded, 0x004e4942)]);
writeFileSync(OUT, glb);
console.log(`${OUT}: ${Math.round(glb.length / 1024)} KB, ${instances.length} parts`);
