import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { getProduct, MATERIAL_CONCEPTS, PRODUCTS } from "../lib/catalog.ts";

const allowedSlugs = new Set(["photo-prints", "photo-boards", "photo-albums"]);

test("the editable draft catalog covers the three confirmed MVP product categories", () => {
  assert.deepEqual(new Set(PRODUCTS.map(({ slug }) => slug)), allowedSlugs);
  assert.equal(PRODUCTS.length, 3);
  assert.equal(getProduct("photo-prints").name, "چاپ عکس");
  assert.equal(getProduct("not-a-product"), undefined);
});

test("catalog copy and imagery avoid invented pricing and product specifications", async () => {
  for (const product of PRODUCTS) {
    assert.equal("price" in product, false);
    assert.ok(product.longDescription.length > 20);
    assert.ok(product.requestFields.length > 0);
    assert.ok(product.image.startsWith("/images/generated/"));
    await access(new URL(`../public${product.image}`, import.meta.url));
  }
});

test("sample album material choices are explicitly conceptual", () => {
  assert.deepEqual(MATERIAL_CONCEPTS.map(({ name }) => name), ["کتان", "مخمل", "چرم", "جیر"]);
});
