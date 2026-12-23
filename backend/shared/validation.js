function stringField(value, options = {}) {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  if (clean.length < (options.min || 1) || clean.length > (options.max || 500)) return null;
  return clean;
}
function positiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}
function validateBody(schema) {
  return (req, res, next) => {
    const errors = {};
    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body?.[field];
      if (rules.required && (value === undefined || value === null || value === "")) {
        errors[field] = "is required";
        continue;
      }
      if (value !== undefined && rules.validate && !rules.validate(value)) errors[field] = rules.message || "is invalid";
    }
    if (Object.keys(errors).length) return res.status(400).json({ error: "Validation failed", details: errors });
    next();
  };
}
module.exports = { stringField, positiveInteger, validateBody };
