require("dotenv").config({ path: "../../../.env" });
const express=require("express");
const db=require("./db");
const {requireAuth,requireRole}=require("../../../../backend/shared/auth");
const {validateBody}=require("../../../../backend/shared/validation");
const {notFound,errorHandler}=require("../../../../backend/shared/errors");

const app=express();
app.use(express.json({limit:"2mb"}));
app.get("/health",async(req,res,next)=>{try{await db.query("SELECT 1");res.json({service:"product",status:"healthy"});}catch(e){next(e);}});

app.get("/api/categories",async(req,res,next)=>{try{const r=await db.query("SELECT id,name,slug,description FROM categories WHERE is_active=true ORDER BY name");res.json(r.rows);}catch(e){next(e);}});
app.post("/api/categories",requireAuth,requireRole("admin"),validateBody({name:{required:true},slug:{required:true}}),async(req,res,next)=>{
  try{const r=await db.query("INSERT INTO categories(name,slug,description) VALUES($1,$2,$3) RETURNING *",[req.body.name.trim(),req.body.slug.trim(),req.body.description||null]);res.status(201).json(r.rows[0]);}catch(e){next(e);}
});

app.get("/api/products",async(req,res,next)=>{
  try{
    const {search,category,min_price,max_price,sort}=req.query;
    const clauses=["p.is_active=true"]; const params=[];
    if(search){params.push(`%${search}%`);clauses.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);}
    if(category){params.push(category);clauses.push(`c.slug=$${params.length}`);}
    if(min_price){params.push(Number(min_price));clauses.push(`p.base_price>= $${params.length}`);}
    if(max_price){params.push(Number(max_price));clauses.push(`p.base_price<= $${params.length}`);}
    let order="p.created_at DESC";
    if(sort==="price-asc")order="p.base_price ASC";
    if(sort==="price-desc")order="p.base_price DESC";
    if(sort==="name")order="p.name ASC";
    const r=await db.query(`SELECT p.id,p.name,p.model,p.slug,p.description,p.short_description,p.base_price,p.image_url,p.specifications,
      c.name category,c.slug category_slug,
      COALESCE(SUM(i.quantity-i.reserved_quantity),0)::int available_quantity
      FROM products p LEFT JOIN categories c ON c.id=p.category_id
      LEFT JOIN product_variants v ON v.product_id=p.id AND v.is_active=true
      LEFT JOIN inventory i ON i.variant_id=v.id
      WHERE ${clauses.join(" AND")} GROUP BY p.id,c.name,c.slug
      ORDER BY ${order}`,params);
    res.json(r.rows);
  }catch(e){next(e);}
});
app.get("/api/products/:slug",async(req,res,next)=>{
  try{
    const r=await db.query(`SELECT p.*,c.name category,c.slug category_slug,
      COALESCE(json_agg(json_build_object('id',v.id,'name',v.name,'sku',v.sku,'price',v.price,'attributes',v.attributes,'quantity',i.quantity-i.reserved_quantity))
      FILTER (WHERE v.id IS NOT NULL),'[]') variants
      FROM products p LEFT JOIN categories c ON c.id=p.category_id
      LEFT JOIN product_variants v ON v.product_id=p.id AND v.is_active=true
      LEFT JOIN inventory i ON i.variant_id=v.id
      WHERE p.slug=$1 AND p.is_active=true GROUP BY p.id,c.name,c.slug`,[req.params.slug]);
    if(!r.rows[0]) return res.status(404).json({error:"Product not found"});
    res.json(r.rows[0]);
  }catch(e){next(e);}
});

const productBody=validateBody({name:{required:true},slug:{required:true},base_price:{required:true,validate:v=>Number(v)>=0}});
app.post("/api/admin/products",requireAuth,requireRole("admin"),productBody,async(req,res,next)=>{
  try{
    const b=req.body;
    const r=await db.query(`INSERT INTO products(category_id,name,slug,description,short_description,base_price,image_url)
      VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [b.category_id||null,b.name.trim(),b.slug.trim(),b.description||null,b.short_description||null,Number(b.base_price),b.image_url||null]);
    res.status(201).json(r.rows[0]);
  }catch(e){next(e);}
});
app.patch("/api/admin/products/:id",requireAuth,requireRole("admin"),async(req,res,next)=>{
  try{
    const b=req.body;
    const r=await db.query(`UPDATE products SET name=COALESCE($1,name),slug=COALESCE($2,slug),description=COALESCE($3,description),
      base_price=COALESCE($4,base_price),image_url=COALESCE($5,image_url),is_active=COALESCE($6,is_active),updated_at=NOW()
      WHERE id=$7 RETURNING *`,
      [b.name||null,b.slug||null,b.description||null,b.base_price!==undefined?Number(b.base_price):null,b.image_url||null,typeof b.is_active==="boolean"?b.is_active:null,req.params.id]);
    if(!r.rows[0]) return res.status(404).json({error:"Product not found"});
    res.json(r.rows[0]);
  }catch(e){next(e);}
});
app.delete("/api/admin/products/:id",requireAuth,requireRole("admin"),async(req,res,next)=>{
  try{const r=await db.query("UPDATE products SET is_active=false,updated_at=NOW() WHERE id=$1 RETURNING id",[req.params.id]);if(!r.rows[0])return res.status(404).json({error:"Product not found"});res.status(204).send();}catch(e){next(e);}
});

app.post("/api/admin/variants",requireAuth,requireRole("admin"),validateBody({product_id:{required:true},name:{required:true},sku:{required:true},price:{required:true}}),async(req,res,next)=>{
  const client=await db.pool.connect();
  try{
    await client.query("BEGIN");
    const b=req.body;
    const v=await client.query("INSERT INTO product_variants(product_id,name,sku,price,attributes) VALUES($1,$2,$3,$4,$5) RETURNING *",[b.product_id,b.name,b.sku,Number(b.price),b.attributes||{}]);
    await client.query("INSERT INTO inventory(variant_id,quantity,low_stock_threshold) VALUES($1,$2,$3)",[v.rows[0].id,Number(b.quantity||0),Number(b.low_stock_threshold||5)]);
    await client.query("COMMIT");res.status(201).json(v.rows[0]);
  }catch(e){await client.query("ROLLBACK");next(e);}finally{client.release();}
});

app.get("/api/admin/dashboard",requireAuth,requireRole("admin"),async(req,res,next)=>{
  try{
    const [products,users,orders,revenue,low] = await Promise.all([
      db.query("SELECT COUNT(*) count FROM products WHERE is_active=true"),
      db.query("SELECT COUNT(*) count FROM users"),
      db.query("SELECT COUNT(*) count FROM orders"),
      db.query("SELECT COALESCE(SUM(total),0) total FROM orders WHERE status!='cancelled'"),
      db.query(`SELECT p.name,v.sku,i.quantity-i.reserved_quantity available FROM inventory i
        JOIN product_variants v ON v.id=i.variant_id JOIN products p ON p.id=v.product_id
        WHERE i.quantity-i.reserved_quantity<=i.low_stock_threshold LIMIT 20`)
    ]);
    res.json({products:Number(products.rows[0].count),users:Number(users.rows[0].count),orders:Number(orders.rows[0].count),revenue:revenue.rows[0].total,low_stock:low.rows});
  }catch(e){next(e);}
});

app.use(notFound);app.use(errorHandler);
if(require.main===module)app.listen(Number(process.env.PORT||3003),"0.0.0.0",()=>console.log("Product service listening"));
module.exports=app;
