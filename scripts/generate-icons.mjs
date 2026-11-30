/**
 * Rasterises public/icon.svg into the PNG sizes iOS and the manifest need.
 * Run with `npm run icons` after editing the source SVG.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(root, "public");

const source = await readFile(join(publicDir, "icon.svg"));

// Maskable icons get cropped to a circle on some launchers, so the mark is
// inset to the 80% safe zone and the background is extended to the edges.
const maskable = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
     <rect width="512" height="512" fill="#09090d"/>
     <g transform="translate(51.2 51.2) scale(0.8)">
       ${source.toString().replace(/<\?xml.*?\?>/, "").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")}
     </g>
   </svg>`,
);

const targets = [
  { name: "icon-192.png", size: 192, input: source },
  { name: "icon-512.png", size: 512, input: source },
  { name: "apple-touch-icon.png", size: 180, input: source },
  { name: "icon-maskable-512.png", size: 512, input: maskable },
];

await mkdir(publicDir, { recursive: true });

for (const { name, size, input } of targets) {
  const png = await sharp(input, { density: 512 })
    .resize(size, size)
    .flatten({ background: "#09090d" })
    .png()
    .toBuffer();
  await writeFile(join(publicDir, name), png);
  console.log(`wrote public/${name} (${size}x${size})`);
}

// Launch screens. Without one, an installed web app opens on a white flash
// before the first paint; iOS only uses an image whose pixel size matches the
// device exactly, so there is one per current iPhone size (portrait).
const SPLASH = [
  { name: "splash-1170x2532.png", width: 1170, height: 2532 }, // 390×844 @3x — iPhone 12–14
  { name: "splash-1179x2556.png", width: 1179, height: 2556 }, // 393×852 @3x — 14 Pro, 15, 15 Pro, 16
  { name: "splash-1290x2796.png", width: 1290, height: 2796 }, // 430×932 @3x — 14 Pro Max, 15 Plus/Pro Max, 16 Plus
  { name: "splash-1206x2622.png", width: 1206, height: 2622 }, // 402×874 @3x — 16 Pro
  { name: "splash-1320x2868.png", width: 1320, height: 2868 }, // 440×956 @3x — 16 Pro Max
];

for (const { name, width, height } of SPLASH) {
  const mark = Math.round(width * 0.34);
  const icon = await sharp(source, { density: 512 }).resize(mark, mark).png().toBuffer();
  const out = await sharp({
    create: { width, height, channels: 4, background: "#09090d" },
  })
    .composite([{ input: icon, gravity: "centre" }])
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(join(publicDir, name), out);
  console.log(`wrote public/${name} (${width}x${height})`);
}
