const path = require("node:path");
const fs = require("node:fs");
const { config } = require("dotenv");

config({ path: path.join(__dirname, "..", ".env.local") });
config({ path: path.join(__dirname, "..", ".env") });

const PRODUCTS = [
  {
    id: 1,
    name: "Pochampally Ikat Jacket",
    slug: "naade-jacket-001",
    category: "jacket",
    description: "A tailored single-breasted jacket cut from handwoven Pochampally Ikat, built for the contemporary wardrobe.",
    price: 6499,
    product_code: "NJ001",
    cloth_name: "Pochampally Ikat Cotton",
    weave_type: "Single Ikat, Hand-dyed & Handwoven",
    colour_story: "Maroon and Ivory",
    craft_story: "Woven by master artisans in Pochampally, Telangana, using resist-dyed yarns so the pattern emerges from the structure of the cloth.",
    main_image_url: "/images/product-jacket-001.jpg",
    gallery_images: JSON.stringify(["/images/product-jacket-001.jpg", "/images/weave-texture.jpg"]),
    images: JSON.stringify(["/images/product-jacket-001.jpg", "/images/weave-texture.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL", "XXL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 25,
    is_active: true,
    is_featured: true,
    is_new_arrival: true,
    sort_order: 1,
  },
  {
    id: 2,
    name: "Heritage Ikat Jacket",
    slug: "naade-jacket-002",
    category: "jacket",
    description: "An unstructured Nehru jacket in deep maroon and indigo Ikat, designed for evening wear with a modern silhouette.",
    price: 7299,
    product_code: "NJ002",
    cloth_name: "Pochampally Ikat Silk Blend",
    weave_type: "Double Ikat, Hand-dyed & Handwoven",
    colour_story: "Indigo and Ivory",
    craft_story: "Each length of cloth takes weeks to dye and weave, with patterns aligned by hand before the loom.",
    main_image_url: "/images/product-jacket-002.jpg",
    gallery_images: JSON.stringify(["/images/product-jacket-002.jpg", "/images/weave-texture.jpg"]),
    images: JSON.stringify(["/images/product-jacket-002.jpg", "/images/weave-texture.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL", "XXL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 20,
    is_active: true,
    is_featured: true,
    is_new_arrival: false,
    sort_order: 2,
  },
  {
    id: 3,
    name: "Classic Mandarin Jacket",
    slug: "naade-jacket-003",
    category: "jacket",
    description: "Refined mandarin collar jacket cut from fine handloom cotton Ikat in muted earth tones.",
    price: 5499,
    product_code: "NJ003",
    cloth_name: "Pochampally Cotton",
    weave_type: "Handwoven Ikat",
    colour_story: "Brown and Cream",
    craft_story: "Clean mandarin collar crafted from heritage weave with minimal brass fastenings.",
    main_image_url: "/images/category-jackets.jpg",
    gallery_images: JSON.stringify(["/images/category-jackets.jpg", "/images/weave-texture.jpg"]),
    images: JSON.stringify(["/images/category-jackets.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 18,
    is_active: true,
    is_featured: true,
    is_new_arrival: false,
    sort_order: 3,
  },
  {
    id: 4,
    name: "Indigo Ikat Bandi",
    slug: "naade-jacket-004",
    category: "jacket",
    description: "Sleeveless waistcoat tailored from rich indigo resist-dyed cotton Ikat.",
    price: 4999,
    product_code: "NJ004",
    cloth_name: "Handspun Cotton",
    weave_type: "Single Ikat",
    colour_story: "Wine and Ivory",
    craft_story: "Sleeveless Nehru bandi jacket ideal for layering over kurtas and linen shirts.",
    main_image_url: "/images/product-jacket-001.jpg",
    gallery_images: JSON.stringify(["/images/product-jacket-001.jpg"]),
    images: JSON.stringify(["/images/product-jacket-001.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 15,
    is_active: true,
    is_featured: false,
    is_new_arrival: false,
    sort_order: 4,
  },
  {
    id: 5,
    name: "Gold Border Heritage Jacket",
    slug: "naade-jacket-005",
    category: "jacket",
    description: "An exquisite heritage piece with woven zari highlights along the placket and cuffs.",
    price: 8199,
    product_code: "NJ005",
    cloth_name: "Pochampally Silk Cotton",
    weave_type: "Double Ikat with Zari",
    colour_story: "Forest Green and Gold",
    craft_story: "Elevated evening piece with handwoven zari borders by master weavers.",
    main_image_url: "/images/product-jacket-002.jpg",
    gallery_images: JSON.stringify(["/images/product-jacket-002.jpg"]),
    images: JSON.stringify(["/images/product-jacket-002.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL", "XXL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 12,
    is_active: true,
    is_featured: true,
    is_new_arrival: false,
    sort_order: 5,
  },
  {
    id: 6,
    name: "Madder Ikat Overshirt",
    slug: "naade-jacket-006",
    category: "jacket",
    description: "Relaxed layering piece naturally dyed using wild madder roots and hand-spun yarn.",
    price: 4599,
    product_code: "NJ006",
    cloth_name: "Organic Cotton",
    weave_type: "Natural Dye Ikat",
    colour_story: "Rust and Ivory",
    craft_story: "Casual overshirt dyed using madder roots, featuring roomy patch pockets.",
    main_image_url: "/images/product-shirt-001.jpg",
    gallery_images: JSON.stringify(["/images/product-shirt-001.jpg"]),
    images: JSON.stringify(["/images/product-shirt-001.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 22,
    is_active: true,
    is_featured: false,
    is_new_arrival: true,
    sort_order: 6,
  },
  {
    id: 7,
    name: "Ivory Classic Jacket",
    slug: "naade-jacket-007",
    category: "jacket",
    description: "Lightweight unstructured summer jacket in raw ivory and charcoal geometric motifs.",
    price: 5199,
    product_code: "NJ007",
    cloth_name: "Fine Pochampally Cotton",
    weave_type: "Muted Geometric Ikat",
    colour_story: "Ivory and Charcoal",
    craft_story: "Tailored unstructured jacket in light unbleached ivory cotton.",
    main_image_url: "/images/category-jackets.jpg",
    gallery_images: JSON.stringify(["/images/category-jackets.jpg"]),
    images: JSON.stringify(["/images/category-jackets.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 16,
    is_active: true,
    is_featured: false,
    is_new_arrival: true,
    sort_order: 7,
  },
  {
    id: 8,
    name: "Loom Heritage Bandhgala",
    slug: "naade-jacket-008",
    category: "jacket",
    description: "Architectural Bandhgala tailored from our most complex double-Ikat weave.",
    price: 9499,
    product_code: "NJ008",
    cloth_name: "Pure Handloom Silk Ikat",
    weave_type: "Complex Double Ikat",
    colour_story: "Charcoal and Gold",
    craft_story: "Statement evening Bandhgala taking over four weeks on the pit-loom.",
    main_image_url: "/images/hero copy.jpg",
    gallery_images: JSON.stringify(["/images/hero copy.jpg", "/images/weave-texture.jpg"]),
    images: JSON.stringify(["/images/hero copy.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL", "XXL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 10,
    is_active: true,
    is_featured: true,
    is_new_arrival: false,
    sort_order: 8,
  },
  {
    id: 9,
    name: "Pochampally Ikat Shirt",
    slug: "naade-shirt-001",
    category: "shirt",
    description: "A relaxed-fit shirt in soft Ikat cotton, cut for warm-weather layering with a clean point collar.",
    price: 4999,
    product_code: "NS001",
    cloth_name: "Pochampally Ikat Cotton",
    weave_type: "Single Ikat, Hand-dyed & Handwoven",
    colour_story: "Charcoal ground with muted indigo",
    craft_story: "Breathable lightweight summer shirt with mother-of-pearl buttons.",
    main_image_url: "/images/product-shirt-001.jpg",
    gallery_images: JSON.stringify(["/images/product-shirt-001.jpg", "/images/weave-texture.jpg"]),
    images: JSON.stringify(["/images/product-shirt-001.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL", "XXL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 30,
    is_active: true,
    is_featured: true,
    is_new_arrival: true,
    sort_order: 9,
  },
  {
    id: 10,
    name: "Indigo Ikat Relaxed Shirt",
    slug: "naade-shirt-002",
    category: "shirt",
    description: "A breezy cuban-collar shirt handwoven in Pochampally with natural fermented indigo dye.",
    price: 5499,
    product_code: "NS002",
    cloth_name: "Pochampally Slub Cotton",
    weave_type: "Resist-dyed Indigo",
    colour_story: "Deep Indigo with Ivory",
    craft_story: "Relaxed silhouette with camp collar woven from natural-dyed yarns.",
    main_image_url: "/images/product-shirt-002.jpg",
    gallery_images: JSON.stringify(["/images/product-shirt-002.jpg"]),
    images: JSON.stringify(["/images/product-shirt-002.jpg"]),
    available_sizes: JSON.stringify(["S", "M", "L", "XL"]),
    custom_measurements_enabled: true,
    inventory_quantity: 25,
    is_active: true,
    is_featured: false,
    is_new_arrival: true,
    sort_order: 10,
  },
];

async function seed() {
  console.log("Seeding products...");

  if (process.env.LOCAL_PGLITE === "1" || !process.env.DATABASE_URL) {
    const { PGlite } = require("@electric-sql/pglite");
    const dataDirectory = path.resolve(
      process.cwd(),
      process.env.PGLITE_DATA_DIR || ".data/postgres"
    );
    const client = new PGlite(dataDirectory);
    try {
      await client.query("DELETE FROM products;");
      for (const p of PRODUCTS) {
        await client.query(`
          INSERT INTO products (
            id, name, slug, category, description, price, product_code,
            cloth_name, weave_type, colour_story, craft_story,
            main_image_url, gallery_images, images, available_sizes,
            custom_measurements_enabled, inventory_quantity, is_active,
            is_featured, is_new_arrival, sort_order, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7,
            $8, $9, $10, $11,
            $12, $13, $14, $15,
            $16, $17, $18,
            $19, $20, $21, NOW()
          )
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            price = EXCLUDED.price,
            category = EXCLUDED.category,
            inventory_quantity = EXCLUDED.inventory_quantity,
            is_active = EXCLUDED.is_active,
            updated_at = NOW();
        `, [
          p.id, p.name, p.slug, p.category, p.description, p.price, p.product_code,
          p.cloth_name, p.weave_type, p.colour_story, p.craft_story,
          p.main_image_url, p.gallery_images, p.images, p.available_sizes,
          p.custom_measurements_enabled, p.inventory_quantity, p.is_active,
          p.is_featured, p.is_new_arrival, p.sort_order,
        ]);
      }
      // Update serial sequence
      await client.query(`SELECT setval('products_id_seq', (SELECT MAX(id) FROM products));`);
      const res = await client.query(`SELECT COUNT(*) FROM products;`);
      console.log(`PGlite successfully seeded with ${res.rows[0].count} products.`);
    } finally {
      await client.close();
    }
  }

  if (process.env.DATABASE_URL) {
    const { Pool } = require("pg");
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
    try {
      const client = await pool.connect();
      console.log("Connected to PostgreSQL / Supabase for seeding...");
      for (const p of PRODUCTS) {
        await client.query(`
          INSERT INTO products (
            id, name, slug, category, description, price, product_code,
            cloth_name, weave_type, colour_story, craft_story,
            main_image_url, gallery_images, images, available_sizes,
            custom_measurements_enabled, inventory_quantity, is_active,
            is_featured, is_new_arrival, sort_order, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7,
            $8, $9, $10, $11,
            $12, $13, $14, $15,
            $16, $17, $18,
            $19, $20, $21, NOW()
          )
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            price = EXCLUDED.price,
            category = EXCLUDED.category,
            inventory_quantity = EXCLUDED.inventory_quantity,
            is_active = EXCLUDED.is_active,
            updated_at = NOW();
        `, [
          p.id, p.name, p.slug, p.category, p.description, p.price, p.product_code,
          p.cloth_name, p.weave_type, p.colour_story, p.craft_story,
          p.main_image_url, p.gallery_images, p.images, p.available_sizes,
          p.custom_measurements_enabled, p.inventory_quantity, p.is_active,
          p.is_featured, p.is_new_arrival, p.sort_order,
        ]);
      }
      await client.query(`SELECT setval('products_id_seq', (SELECT MAX(id) FROM products));`);
      const res = await client.query(`SELECT COUNT(*) FROM products;`);
      console.log(`PostgreSQL / Supabase seeded with ${res.rows[0].count} products.`);
      client.release();
    } catch (e) {
      console.warn("Remote PostgreSQL seeding warning (can be applied during deploy):", e.message);
    } finally {
      await pool.end();
    }
  }

  console.log("All products seeded successfully!");
}

seed().catch(console.error);
