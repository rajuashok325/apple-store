const test = require("node:test");
const assert = require("node:assert/strict");
const config = require("../ecosystem.config");

test("ecosystem defines exactly the four active services", () => {
  assert.deepEqual(config.apps.map(app => app.env.PORT), [3001, 3002, 3003, 3004]);
  assert.ok(config.apps.every(app => app.max_memory_restart));
});
