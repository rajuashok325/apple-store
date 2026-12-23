const test = require("node:test");
const assert = require("node:assert/strict");
const { stringField, positiveInteger, validateBody } = require("../backend/shared/validation");

test("stringField trims and validates text", () => {
  assert.equal(stringField("  iPhone  ", { max: 100 }), "iPhone");
  assert.equal(stringField("x".repeat(501), { max: 500 }), null);
  assert.equal(stringField(123), null);
});

test("positiveInteger accepts only positive integer values", () => {
  assert.equal(positiveInteger("12"), 12);
  assert.equal(positiveInteger(0), null);
  assert.equal(positiveInteger("12.5"), null);
});

test("validateBody rejects missing and invalid fields", () => {
  const middleware = validateBody({
    email: { required: true, validate: v => v.includes("@"), message: "must contain @" }
  });
  const req = { body: { email: "invalid" } };
  let status;
  const res = { status(code) { status = code; return this; }, json(body) { assert.equal(status, 400); assert.equal(body.details.email, "must contain @"); } };
  let called = false;
  middleware(req, res, () => { called = true; });
  assert.equal(called, false);
});
