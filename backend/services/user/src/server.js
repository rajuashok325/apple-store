require("dotenv").config({ path: "../../../.env" });
const express = require("express");
const db = require("./db");
const { requireAuth, requireRole } = require("../../../../backend/shared/auth");
const { validateBody, positiveInteger } = require("../../../../backend/shared/validation");
const { notFound, errorHandler } = require("../../../../backend/shared/errors");

const app = express();
app.use(express.json({ limit: "1mb" }));
app.get("/health", async (req,res,next) => { try { await db.query("SELECT 1"); res.json({service:"user",status:"healthy"}); } catch(e){next(e);} });

app.get("/api/users/me", requireAuth, async (req,res,next) => {
  try {
    const result = await db.query("SELECT id,email,first_name,last_name,phone,role,created_at FROM users WHERE id=$1", [req.user.sub]);
    if (!result.rows[0]) return res.status(404).json({error:"User not found"});
    res.json(result.rows[0]);
  } catch(e){next(e);}
});
app.patch("/api/users/me", requireAuth, async (req,res,next) => {
  const { first_name, last_name, phone } = req.body;
  try {
    const result = await db.query(
      `UPDATE users SET first_name=COALESCE($1,first_name),last_name=COALESCE($2,last_name),
       phone=COALESCE($3,phone),updated_at=NOW() WHERE id=$4
       RETURNING id,email,first_name,last_name,phone,role`,
      [first_name || null,last_name || null,phone || null,req.user.sub]
    );
    res.json(result.rows[0]);
  } catch(e){next(e);}
});

const addressSchema = validateBody({
  recipient_name:{required:true}, line1:{required:true}, city:{required:true}, state:{required:true},
  postal_code:{required:true}
});
app.get("/api/users/me/addresses", requireAuth, async (req,res,next) => {
  try { const r=await db.query("SELECT * FROM user_addresses WHERE user_id=$1 ORDER BY is_default DESC,created_at DESC",[req.user.sub]); res.json(r.rows); } catch(e){next(e);}
});
app.post("/api/users/me/addresses", requireAuth, addressSchema, async (req,res,next) => {
  try {
    const b=req.body;
    if (b.is_default) await db.query("UPDATE user_addresses SET is_default=false WHERE user_id=$1",[req.user.sub]);
    const r=await db.query(
      `INSERT INTO user_addresses (user_id,label,recipient_name,line1,line2,city,state,postal_code,country,is_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [req.user.sub,b.label||"Home",b.recipient_name,b.line1,b.line2||null,b.city,b.state,b.postal_code,b.country||"USA",!!b.is_default]
    );
    res.status(201).json(r.rows[0]);
  } catch(e){next(e);}
});

app.get("/api/admin/users", requireAuth, requireRole("admin"), async (req,res,next) => {
  try {
    const r=await db.query("SELECT id,email,first_name,last_name,phone,role,is_active,created_at FROM users ORDER BY created_at DESC");
    res.json(r.rows);
  } catch(e){next(e);}
});
app.patch("/api/admin/users/:id", requireAuth, requireRole("admin"), async (req,res,next) => {
  const id=positiveInteger(req.params.id) || req.params.id;
  try {
    const r=await db.query("UPDATE users SET role=COALESCE($1,role),is_active=COALESCE($2,is_active),updated_at=NOW() WHERE id=$3 RETURNING id,email,role,is_active",[req.body.role||null,typeof req.body.is_active==="boolean"?req.body.is_active:null,id]);
    if(!r.rows[0]) return res.status(404).json({error:"User not found"});
    res.json(r.rows[0]);
  } catch(e){next(e);}
});

app.use(notFound); app.use(errorHandler);
if(require.main===module) app.listen(Number(process.env.PORT||3002),"0.0.0.0",()=>console.log("User service listening"));
module.exports=app;
