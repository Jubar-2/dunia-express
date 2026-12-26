import 'dotenv/config';
import pg from 'pg';
import net from 'node:net';
import { eq, like } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { users } from '../schema/users.schema.js';
import { DEFAULT_LOCATION_ID, locations } from '../schema/locations.schema.js';
import { products } from '../schema/products.schema.js';
import { productImages } from '../schema/product-images.schema.js';
import { price } from '../schema/price.schema.js';
import { productVariants } from '../schema/product-variants.schema.js';
import { productCosting } from '../schema/product-costing.schema.js';
import { inventory } from '../schema/inventory.schema.js';
import { productVariantImage } from '../schema/product-variant-image.schema.js';

// Fix Node 20+ Happy Eyeballs / IPv6 ETIMEDOUT bug on dual-stack endpoints (Neon)
const origConnect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args: any[]) {
  if (typeof args[0] === 'object' && args[0] !== null) {
    args[0].autoSelectFamily = false;
    args[0].family = 4;
  } else if (typeof args[0] === 'number' && typeof args[1] === 'string') {
    return (origConnect as any).call(this, {
      port: args[0],
      host: args[1],
      autoSelectFamily: false,
      family: 4,
    });
  }
  return (origConnect as any).apply(this, args);
};

const { Pool } = pg;

const DEMO_TITLES: string[] = [
  'Wireless ANC Over-Ear Headphones',
  'True Wireless Bluetooth Earbuds Pro',
  'USB-C GaN Fast Charger 65W',
  'Magnetic Wireless Power Bank 10000mAh',
  'High-Capacity Power Bank 20000mAh',
  'Braided USB-C to USB-C Cable 2m',
  'Thunderbolt 4 Multi-Port Hub',
  'Portable Bluetooth Speaker IPX7',
  'Soundbar Mini Home Theater Speaker',
  'Smartwatch AMOLED Fitness Tracker',
  'GPS Sports Smart Band',
  'Mechanical Gaming Keyboard 75%',
  'Wireless Low-Profile Keyboard',
  'Ergonomic Wireless Optical Mouse',
  'Vertical Bluetooth Comfort Mouse',
  'Gaming Mouse with RGB Lighting',
  '4K Ultra HD Streaming Webcam',
  'USB Condenser Podcast Microphone',
  'Clip-On Wireless Lavalier Mic',
  'Dual-Band Wi-Fi 6 Mesh Router',
  'Aluminum Adjustable Laptop Stand',
  'RGB LED Monitor Light Bar',
  'LED Desk Lamp with Wireless Charging',
  'Portable SSD External Drive 1TB',
  'USB 3.2 High-Speed Flash Drive 128GB',
  'MicroSDXC Memory Card 256GB',
  'HDMI 2.1 Ultra High-Speed Cable 2m',
  '4-Port USB 3.0 Aluminum Hub',
  'Universal Travel Power Adapter',
  'Smart Wi-Fi Plug Energy Monitor',
  'Smart RGB LED Light Strip 5m',
  'Mini Portable Photo Printer',
  'Compact 1080p Mini Projector',
  'Magnetic Car Phone Mount Charger',
  '3-in-1 Foldable Wireless Charging Pad',
  'Bluetooth Audio Transmitter Receiver',
  'Noise-Isolating Studio Monitor Headphones',
  'USB-C to HDMI 4K Display Adapter',
  'Tablet Stylus Active Capacitive Pen',
  'Foldable Aluminum Phone & Tablet Stand',
  'Ring Light Kit with Tripod Stand',
  'Action Camera 4K Waterproof',
  '3-Axis Handheld Phone Gimbal Stabilizer',
  'Digital Laser Distance Measure',
  'Smart Indoor Wi-Fi Security Camera',
  'Smart Doorbell Video Camera',
  'Portable Neck Fan USB Rechargeable',
  'Digital Alarm Clock with LED Mirror',
  'Electronic Air Duster Rechargeable',
  'Smart Digital Luggage Weight Scale',
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function seedDemoProducts() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('❌ Error: DATABASE_URL is not set in environment variables.');
    process.exit(1);
  }

  const url = new URL(connectionString);
  const pool = new Pool({
    host: url.hostname,
    port: Number(url.port) || 5432,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    ssl: {
      servername: url.hostname,
      rejectUnauthorized: false,
    },
    connectionTimeoutMillis: 15000,
  });

  const db = drizzle({ client: pool });

  try {
    console.log('🌱 Starting 50 electronics & gadgets demo products seed...');

    if (process.argv.includes('--replace')) {
      const deleted = await db
        .delete(products)
        .where(like(products.slug, 'demo-%'))
        .returning({ id: products.id });
      console.log(`🧹 Removed ${deleted.length} previous demo products.`);
    }

    const [user] = await db.select({ id: users.id }).from(users).limit(1);
    if (!user) {
      throw new Error(
        'No user found in users table. Run `npm run db:seed` first.',
      );
    }

    let [location] = await db.select({ id: locations.id }).from(locations).limit(1);
    if (!location) {
      await db
        .insert(locations)
        .values({
          id: DEFAULT_LOCATION_ID,
          locationName: DEFAULT_LOCATION_ID,
        })
        .onConflictDoNothing();
      location = { id: DEFAULT_LOCATION_ID };
    }

    let insertedCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < DEMO_TITLES.length; i++) {
      const title = DEMO_TITLES[i];
      const num = String(i + 1).padStart(2, '0');
      const slug = `demo-${num}-${slugify(title)}`;

      const [existing] = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, slug))
        .limit(1);

      if (existing) {
        skippedCount++;
        continue;
      }

      const regularPrice = (199 + ((i * 73) % 4500)).toFixed(2);
      const compareAtPrice = (Number(regularPrice) + 150 + (i % 5) * 50).toFixed(2);
      const qty = 10 + ((i * 17) % 190);
      const status = i % 5 === 4 ? 'DRAFT' : 'ACTIVE';
      const sku = `DEMO-SKU-${num}`;
      const barcode = `880100000${num}`;
      const imageUrl = `https://picsum.photos/seed/dunia-gadget-${num}/600/600`;

      await db.transaction(async (tx) => {
        const [createdProduct] = await tx
          .insert(products)
          .values({
            userId: user.id,
            title,
            slug,
            description: `Demo product #${i + 1}: ${title}. Seeded for Dunia Express testing.`,
            status,
            productType: 'PHYSICAL',
          })
          .returning({ id: products.id });

        await tx.insert(productImages).values({
          productId: createdProduct.id,
          url: imageUrl,
          altText: title,
          isThumbnail: true,
          position: 0,
        });

        const [createdPrice] = await tx
          .insert(price)
          .values({
            regularPrice,
            compareAtPrice,
            type: 'VARIANT',
          })
          .returning({ id: price.id });

        const [createdVariant] = await tx
          .insert(productVariants)
          .values({
            productId: createdProduct.id,
            sku,
            barcode,
            priceId: createdPrice.id,
            quantity: qty,
          })
          .returning({ id: productVariants.id });

        await tx.insert(productCosting).values({
          priceId: createdPrice.id,
          taxAmount: '0.00',
          productVariantId: createdVariant.id,
        });

        await tx.insert(inventory).values({
          variantId: createdVariant.id,
          locationId: location.id,
          available: qty,
          onHand: qty,
          committed: 0,
          unavailable: 0,
        });

        await tx.insert(productVariantImage).values({
          variantId: createdVariant.id,
          image: imageUrl,
          altText: title,
        });
      });

      insertedCount++;
    }

    console.log(
      `✅ Demo products seed finished: ${insertedCount} inserted, ${skippedCount} already existed (total target: ${DEMO_TITLES.length}).`,
    );
  } catch (error) {
    console.error('❌ Demo products seeding failed:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

void seedDemoProducts();
