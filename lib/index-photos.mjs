import sharp from "sharp";
import { descriptor } from "./visual.ts";
import { writeFileSync } from "node:fs";
const entries = {};
for (let i = 20; i <= 175; i++)
  entries[i] = descriptor(
    await sharp("public/" + i + ".webp")
      .resize(12, 12)
      .removeAlpha()
      .raw()
      .toBuffer(),
  );
writeFileSync("public/catalog-photos.json", JSON.stringify(entries));
