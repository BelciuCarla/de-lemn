/**
 * Prepares the wood background textures in public/img/textures/ from source photos.
 *
 *   node scripts/make-textures.mjs <slice.png> <pine.png> <walnut.png>
 *
 * - slice: square end-grain photo → slice.{avif,jpg} 1600 px and slice-sm.{avif,jpg} (phones, 1000 px)
 * - pine, walnut: long-grain photos → cropped to 2:1 and made SEAMLESS left↔right (the last columns
 *   fade into the start of the image), → <name>.{avif,jpg} 2400 × 1200 and <name>-sm.{avif,jpg} 1200 × 600 (phones)
 *
 * When Markus photographs real wood in the workshop, run this again with those photos.
 * Needs `sharp` (installed with Next.js).
 */
import { mkdirSync, statSync } from "node:fs";
import sharp from "sharp";

const OUT = "public/img/textures";
const [slice, pine, walnut] = process.argv.slice(2);
if (!slice || !pine || !walnut) {
  console.error("usage: node scripts/make-textures.mjs <slice> <pine> <walnut>");
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

/** The textures are shown faintly (10–35 % opacity), so a strong compression is invisible on the page. */
async function save(img, name, q = { avif: 44, jpg: 64 }) {
  await img.clone().avif({ quality: q.avif, effort: 6 }).toFile(`${OUT}/${name}.avif`);
  await img.clone().jpeg({ quality: q.jpg, mozjpeg: true, progressive: true }).toFile(`${OUT}/${name}.jpg`);
  for (const ext of ["avif", "jpg"]) console.log(`${name}.${ext}: ${Math.round(statSync(`${OUT}/${name}.${ext}`).size / 1024)} KB`);
}

/** Crop to 2:1 and blend the right edge into the left so the image tiles horizontally. */
async function seamless(src, width, height) {
  const blend = Math.round(width * 0.09);
  const { data, info } = await sharp(src)
    .resize(width + blend, height, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const W = info.width, C = info.channels;
  const out = Buffer.alloc(width * height * C);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // the first `blend` columns fade from the columns that follow the right edge, so out[width-1] → out[0] is continuous
      const t = x < blend ? x / blend : 1;
      for (let c = 0; c < C; c++) {
        const a = data[(y * W + x) * C + c];
        const b = x < blend ? data[(y * W + x + width) * C + c] : a;
        out[(y * width + x) * C + c] = Math.round(b * (1 - t) + a * t);
      }
    }
  }
  return sharp(out, { raw: { width, height, channels: C } });
}

// end grain is very busy: a light blur removes noise nobody sees at low opacity and halves the file
await save(sharp(slice).resize(1600, 1600, { fit: "cover" }).blur(0.6), "slice", { avif: 36, jpg: 50 });
await save(sharp(slice).resize(1000, 1000, { fit: "cover" }).blur(0.5), "slice-sm", { avif: 36, jpg: 50 });

for (const [name, src] of [["pine", pine], ["walnut", walnut]]) {
  const big = await seamless(src, 2400, 1200);
  const buf = await big.png().toBuffer();
  await save(sharp(buf), name);
  await save(sharp(buf).resize(1200, 600), `${name}-sm`);
}
