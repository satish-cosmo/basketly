import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { descriptor, nearest } from "../lib/visual.ts";
const catalog = JSON.parse(readFileSync("public/catalog-photos.json", "utf8"));
test("gallery and camera similarity search after JPEG compression", async () => {
  assert.equal(Object.keys(catalog).length, 156);
  for (const id of [20, 24, 25, 28, 33, 54, 88, 99, 123, 140]) {
    const jpeg = await sharp("public/" + id + ".webp")
      .resize(500)
      .jpeg({ quality: 78 })
      .toBuffer();
    const data = await sharp(jpeg).resize(12, 12).raw().toBuffer();
    assert.equal(nearest(descriptor(data), catalog)[0].image, id);
  }
});
