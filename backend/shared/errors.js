function notFound(req, res) {
  res.status(404).json({ error: "Route not found" });
}
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.code === "23505") return res.status(409).json({ error: "A record with that value already exists" });
  if (err.code === "23503") return res.status(409).json({ error: "The referenced record does not exist" });
  if (err.code === "23514") return res.status(400).json({ error: "Invalid data provided" });
  const status = err.status || 500;
  res.status(status).json({ error: status === 500 ? "Internal server error" : err.message });
}
module.exports = { notFound, errorHandler };
