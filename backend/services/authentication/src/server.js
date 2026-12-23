require("dotenv").config({ path: "../../../.env" });
const express = require("express");
const bcrypt = require("bcrypt");
const db = require("./db");
const { signToken } = require("../../../../backend/shared/auth");
const { validateBody, stringField } = require("../../../../backend/shared/validation");
const { notFound, errorHandler } = require("../../../../backend/shared/errors");

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/health", async (req, res, next) => {
  try { await db.query("SELECT 1"); res.json({ service: "authentication", status: "healthy" }); }
  catch (error) { next(error); }
});

const credentials = validateBody({
  email: { required: true, validate: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), message: "must be a valid email" },
  password: { required: true, validate: (v) => typeof v === "string" && v.length >= 8, message: "must contain at least 8 characters" }
});

app.post("/api/auth/register", credentials, validateBody({
  first_name: { required: true, validate: (v) => !!stringField(v, { min: 1, max: 100 }) },
  last_name: { required: true, validate: (v) => !!stringField(v, { min: 1, max: 100 }) }
}), async (req, res, next) => {
  try {
    const firstName = stringField(req.body.first_name);
    const lastName = stringField(req.body.last_name);
    const email = req.body.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const result = await db.query(
      `INSERT INTO users (email,password_hash,first_name,last_name)
       VALUES ($1,$2,$3,$4)
       RETURNING id,email,first_name,last_name,role`,
      [email, passwordHash, firstName, lastName]
    );
    const user = result.rows[0];
    res.status(201).json({ token: signToken({ sub: user.id, email: user.email, role: user.role }), user });
  } catch (error) { next(error); }
});

app.post("/api/auth/login", credentials, async (req, res, next) => {
  try {
    const result = await db.query(
      "SELECT id,email,password_hash,first_name,last_name,role,is_active FROM users WHERE email=$1",
      [req.body.email.trim().toLowerCase()]
    );
    const user = result.rows[0];
    if (!user || !user.is_active || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const safeUser = { id: user.id, email: user.email, first_name: user.first_name, last_name: user.last_name, role: user.role };
    res.json({ token: signToken({ sub: user.id, email: user.email, role: user.role }), user: safeUser });
  } catch (error) { next(error); }
});

app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  app.listen(Number(process.env.PORT || 3001), "0.0.0.0", () => console.log("Authentication service listening"));
}
module.exports = app;
