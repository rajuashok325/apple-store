require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("../backend/shared/db");
const catalogue = require("./catalogue");

async function seed() {
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) throw new Error("SEED_ADMIN_PASSWORD is required");
  const hash = await bcrypt.hash(password, 12);
  const admin = await db.query(
    `INSERT INTO users (email,password_hash,first_name,last_name,role)
     VALUES ('admin@techstore.local',$1,'Tech','Admin','admin')
     ON CONFLICT (email) DO UPDATE SET password_hash=EXCLUDED.password_hash
     RETURNING id`,
    [hash]
  );
  await db.query(`INSERT INTO admins (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`, [admin.rows[0].id]);

  const categoryIds = new Map();
  const categories = [...new Map(catalogue.map(item => [item.category[1], item.category])).values()];
  for (const [name, slug] of categories) {
    const result = await db.query(
      `INSERT INTO categories(name,slug,description,is_active)
       VALUES ($1,$2,$3,true)
       ON CONFLICT(slug) DO UPDATE SET name=EXCLUDED.name,is_active=true
       RETURNING id`,
      [name, slug, `Shop ${name} products and compare sample catalogue options.`]
    );
    categoryIds.set(slug, result.rows[0].id);
  }

  for (const item of catalogue) {
    const categoryId = categoryIds.get(item.category[1]);
    const product = await db.query(
      `INSERT INTO products(category_id,name,slug,description,short_description,base_price,image_url,model,specifications,is_active)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,true)
       ON CONFLICT(slug) DO UPDATE SET
         category_id=EXCLUDED.category_id,name=EXCLUDED.name,description=EXCLUDED.description,
         short_description=EXCLUDED.short_description,base_price=EXCLUDED.base_price,
         image_url=EXCLUDED.image_url,model=EXCLUDED.model,specifications=EXCLUDED.specifications,
         is_active=true
       RETURNING id`,
      [categoryId, item.name, item.slug, item.description, item.description.slice(0, 500),
       item.price, item.image, item.model, JSON.stringify(item.specifications)]
    );
    const productId = product.rows[0].id;
    for (let index = 0; index < item.variants.length; index += 1) {
      const [name, skuSuffix, price, colour] = item.variants[index];
      const sku = `${item.model}-${skuSuffix}`.replace(/\s+/g, "-").replace(/[^A-Za-z0-9-]/g, "").toUpperCase();
      const variant = await db.query(
        `INSERT INTO product_variants(product_id,name,sku,price,attributes,is_active)
         VALUES($1,$2,$3,$4,$5,true)
         ON CONFLICT(sku) DO UPDATE SET
           name=EXCLUDED.name,price=EXCLUDED.price,attributes=EXCLUDED.attributes,is_active=true
         RETURNING id`,
        [productId, name, sku, price, JSON.stringify({ colour, storage: skuSuffix })]
      );
      await db.query(
        `INSERT INTO inventory(variant_id,quantity,reserved_quantity,low_stock_threshold)
         VALUES($1,$2,0,5)
         ON CONFLICT(variant_id) DO UPDATE SET quantity=GREATEST(inventory.quantity,EXCLUDED.quantity),reserved_quantity=0,low_stock_threshold=5`,
        [variant.rows[0].id, item.stock - (index * 5)]
      );
    }
  }
  await db.pool.end();
  console.log(`Seeded ${catalogue.length} real Apple product records and variants.`);
}

seed().catch(error => {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
});
