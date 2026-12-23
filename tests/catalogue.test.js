const test = require("node:test");
const assert = require("node:assert/strict");
const catalogue = require("../database/catalogue");

test("catalogue covers every required category and has real product records", () => {
  const categories = new Set(catalogue.map(item => item.category[1]));
  assert.deepEqual([...categories].sort(), [
    "airpods", "airtag", "apple-vision", "appletv", "displays",
    "homepod", "ipad", "iphone", "mac", "accessories", "watch"
  ].sort());
  assert.ok(catalogue.length >= 20);
  for (const item of catalogue) {
    assert.ok(item.name);
    assert.ok(item.description);
    assert.ok(item.image.startsWith("https://"));
    assert.ok(item.price > 0);
    assert.ok(item.variants.length > 0);
  }
});
