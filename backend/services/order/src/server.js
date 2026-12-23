require("dotenv").config({ path: "../../../.env" });
const express=require("express");
const db=require("./db");
const {requireAuth,requireRole}=require("../../../../backend/shared/auth");
const {validateBody}=require("../../../../backend/shared/validation");
const {notFound,errorHandler}=require("../../../../backend/shared/errors");

const app=express();
app.use(express.json({limit:"2mb"}));
app.get("/health",async(req,res,next)=>{try{await db.query("SELECT 1");res.json({service:"order",status:"healthy"});}catch(e){next(e);}});

async function getCart(userId,sessionId,create=false){
  let r=await db.query("SELECT * FROM carts WHERE (user_id=$1 OR session_id=$2) AND status='active' ORDER BY created_at DESC LIMIT 1",[userId||null,sessionId||null]);
  if(!r.rows[0]&&create){
    r=await db.query("INSERT INTO carts(user_id,session_id) VALUES($1,$2) RETURNING *",[userId||null,sessionId||null]);
  }
  return r.rows[0];
}

app.get("/api/cart",requireAuth,async(req,res,next)=>{
  try{
    const cart=await getCart(req.user.sub,null,false);
    if(!cart)return res.json({items:[],subtotal:0});
    const r=await db.query(`SELECT ci.id,ci.quantity,v.id variant_id,v.name variant_name,v.price,p.name product_name,p.image_url,
      (ci.quantity*v.price) line_total FROM cart_items ci JOIN product_variants v ON v.id=ci.variant_id
      JOIN products p ON p.id=v.product_id WHERE ci.cart_id=$1`,[cart.id]);
    const subtotal=r.rows.reduce((sum,i)=>sum+Number(i.line_total),0);
    res.json({id:cart.id,items:r.rows,subtotal});
  }catch(e){next(e);}
});
app.post("/api/cart",requireAuth,validateBody({variant_id:{required:true},quantity:{required:true,validate:v=>Number(v)>0}}),async(req,res,next)=>{
  const client=await db.pool.connect();
  try{
    await client.query("BEGIN");
    let cart=await client.query("SELECT * FROM carts WHERE user_id=$1 AND status='active' LIMIT 1",[req.user.sub]);
    if(!cart.rows[0])cart=await client.query("INSERT INTO carts(user_id) VALUES($1) RETURNING *",[req.user.sub]);
    const r=await client.query(`INSERT INTO cart_items(cart_id,variant_id,quantity) VALUES($1,$2,$3)
      ON CONFLICT(cart_id,variant_id) DO UPDATE SET quantity=cart_items.quantity+EXCLUDED.quantity RETURNING *`,
      [cart.rows[0].id,req.body.variant_id,Number(req.body.quantity)]);
    await client.query("COMMIT");res.status(201).json(r.rows[0]);
  }catch(e){await client.query("ROLLBACK");next(e);}finally{client.release();}
});
app.delete("/api/cart/:itemId",requireAuth,async(req,res,next)=>{
  try{await db.query(`DELETE FROM cart_items ci USING carts c WHERE ci.id=$1 AND ci.cart_id=c.id AND c.user_id=$2`,[req.params.itemId,req.user.sub]);res.status(204).send();}catch(e){next(e);}
});
app.patch("/api/cart/:itemId",requireAuth,validateBody({quantity:{required:true,validate:v=>Number(v)>0}}),async(req,res,next)=>{
  try{
    const r=await db.query(`UPDATE cart_items ci SET quantity=$1
      FROM carts c WHERE ci.id=$2 AND ci.cart_id=c.id AND c.user_id=$3
      RETURNING ci.*`,[Number(req.body.quantity),req.params.itemId,req.user.sub]);
    if(!r.rows[0]) return res.status(404).json({error:"Cart item not found"});
    res.json(r.rows[0]);
  }catch(e){next(e);}
});

app.post("/api/orders",requireAuth,validateBody({address_id:{required:true}}),async(req,res,next)=>{
  const client=await db.pool.connect();
  try{
    await client.query("BEGIN");
    const cart=await client.query("SELECT * FROM carts WHERE user_id=$1 AND status='active' LIMIT 1",[req.user.sub]);
    if(!cart.rows[0])throw Object.assign(new Error("Cart is empty"),{status:400});
    const items=await client.query(`SELECT ci.quantity,v.id variant_id,v.price,p.name product_name,v.name variant_name,i.quantity-i.reserved_quantity available
      FROM cart_items ci JOIN product_variants v ON v.id=ci.variant_id JOIN products p ON p.id=v.product_id
      JOIN inventory i ON i.variant_id=v.id WHERE ci.cart_id=$1 FOR UPDATE`,[cart.rows[0].id]);
    if(!items.rows.length)throw Object.assign(new Error("Cart is empty"),{status:400});
    for(const item of items.rows){if(item.available<item.quantity)throw Object.assign(new Error(`Insufficient stock for ${item.product_name}`),{status:409});}
    const address=await client.query("SELECT * FROM user_addresses WHERE id=$1 AND user_id=$2",[req.body.address_id,req.user.sub]);
    if(!address.rows[0])throw Object.assign(new Error("Address not found"),{status:404});
    const subtotal=items.rows.reduce((sum,i)=>sum+Number(i.price)*i.quantity,0);
    const tax=Number((subtotal*0.0825).toFixed(2));const shipping=subtotal>=100?0:9.95;const total=Number((subtotal+tax+shipping).toFixed(2));
    const orderNumber=`TS-${Date.now()}`;
    const order=await client.query(`INSERT INTO orders(order_number,user_id,address_id,status,subtotal,tax,shipping,total,shipping_address)
      VALUES($1,$2,$3,'pending',$4,$5,$6,$7,$8) RETURNING *`,
      [orderNumber,req.user.sub,req.body.address_id,subtotal,tax,shipping,total,address.rows[0]]);
    for(const item of items.rows){
      await client.query("INSERT INTO order_items(order_id,variant_id,product_name,variant_name,unit_price,quantity) VALUES($1,$2,$3,$4,$5,$6)",
        [order.rows[0].id,item.variant_id,item.product_name,item.variant_name,Number(item.price),item.quantity]);
      await client.query("UPDATE inventory SET quantity=quantity-$1,updated_at=NOW() WHERE variant_id=$2",[item.quantity,item.variant_id]);
      await client.query("INSERT INTO stock_movements(variant_id,quantity_change,movement_type,reference,created_by) VALUES($1,$2,'sale',$3,$4)",
        [item.variant_id,-item.quantity,orderNumber,req.user.sub]);
    }
    await client.query("UPDATE carts SET status='converted',updated_at=NOW() WHERE id=$1",[cart.rows[0].id]);
    await client.query("COMMIT");
    res.status(201).json(order.rows[0]);
  }catch(e){await client.query("ROLLBACK");next(e);}finally{client.release();}
});
app.get("/api/orders",requireAuth,async(req,res,next)=>{
  try{const r=await db.query("SELECT * FROM orders WHERE user_id=$1 ORDER BY created_at DESC",[req.user.sub]);res.json(r.rows);}catch(e){next(e);}
});
app.get("/api/orders/:id",requireAuth,async(req,res,next)=>{
  try{
    const order=await db.query("SELECT * FROM orders WHERE id=$1 AND (user_id=$2 OR $3='admin')",[req.params.id,req.user.sub,req.user.role]);
    if(!order.rows[0])return res.status(404).json({error:"Order not found"});
    const items=await db.query("SELECT * FROM order_items WHERE order_id=$1",[req.params.id]);
    res.json({...order.rows[0],items:items.rows});
  }catch(e){next(e);}
});

app.get("/api/admin/orders",requireAuth,requireRole("admin"),async(req,res,next)=>{
  try{const r=await db.query(`SELECT o.*,u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC`);res.json(r.rows);}catch(e){next(e);}
});
app.patch("/api/admin/orders/:id",requireAuth,requireRole("admin"),async(req,res,next)=>{
  try{const r=await db.query("UPDATE orders SET status=$1,updated_at=NOW() WHERE id=$2 RETURNING *",[req.body.status,req.params.id]);if(!r.rows[0])return res.status(404).json({error:"Order not found"});res.json(r.rows[0]);}catch(e){next(e);}
});

app.use(notFound);app.use(errorHandler);
if(require.main===module)app.listen(Number(process.env.PORT||3004),"0.0.0.0",()=>console.log("Order service listening"));
module.exports=app;
