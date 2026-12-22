import 'dotenv/config';
import pg from 'pg';
import net from 'node:net';
import bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { seedRolesAndPermissions } from './roll-permission.seed.js';
import { seedConditionsAttributesAndOperators } from './conditions-attributes-operators.seed.js';
import { users } from '../schema/users.schema.js';
import { roll } from '../schema/roll.schema.js';
import { DEFAULT_LOCATION_ID, locations } from '../schema/locations.schema.js';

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

async function runSeed() {
  const connectionString =
    process.env.DATABASE_URL ||
    'postgresql://neondb_owner:npg_WrkVG0UNPa3J@ep-wild-wave-b4xrdi38-pooler.c-6.us-east-2.aws.neon.tech/neondb?sslmode=verify-full&channel_binding=require';

  if (!connectionString) {
    console.error(
      '❌ Error: DATABASE_URL is not set in environment variables.',
    );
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
    console.log('🌱 Starting database seed (roles & permissions)...');
    const result = await seedRolesAndPermissions(db);

    console.log('\n✅ Roles & Permissions seed completed:');
    console.log(
      `   - Roles seeded: ${result.rolesCount} (${result.roles.join(', ')})`,
    );
    console.log(
      `   - Permissions seeded: ${result.permissionsCount} (${result.permissions.join(', ')})`,
    );
    console.log(`   - Role-Permission mappings: ${result.junctionsCount}`);

    console.log(
      '\n🌱 Starting database seed (collection attributes & operators)...',
    );
    const condResult = await seedConditionsAttributesAndOperators(db);

    console.log('\n✅ Conditions Attributes & Operators seed completed:');
    console.log(
      `   - Attributes: ${condResult.attributesCount} total (${condResult.insertedAttributes} newly added)`,
    );
    console.log(`     Labels: ${condResult.attributes.join(', ')}`);
    console.log(
      `   - Operators: ${condResult.operatorsCount} total (${condResult.insertedOperators} newly added)`,
    );
    console.log(`     Operators: ${condResult.operators.join(', ')}`);
    console.log('     Attribute/operator mappings:');
    for (const [attribute, operators] of Object.entries(
      condResult.attributeOperatorMappings,
    )) {
      console.log(`       ${attribute}: ${operators.join(', ')}`);
    }

    console.log('\n🌱 Seeding default admin user...');
    const defaultEmail =
      process.env.DEFAULT_ADMIN_EMAIL || 'admin@duniaexpress.com';
    const defaultPassword =
      process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@123456';

    const existingUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, defaultEmail))
      .limit(1);

    if (existingUsers.length === 0) {
      const [adminRole] = await db
        .select({ id: roll.id })
        .from(roll)
        .where(eq(roll.name, 'admin'))
        .limit(1);

      const saltRounds = Number(process.env.SALT_ROUNDS) || 10;
      const hashedPassword = await bcrypt.hash(defaultPassword, saltRounds);

      await db.insert(users).values({
        email: defaultEmail,
        password: hashedPassword,
        fullName: 'Dunia Express Admin',
        status: 'active',
        roll: adminRole?.id ?? null,
      });
      console.log(`✅ Default user created: ${defaultEmail}`);
    } else {
      console.log(`ℹ️ Default user already exists: ${defaultEmail}`);
    }

    console.log('\n🌱 Seeding default inventory location...');
    const [existingLocation] = await db.select().from(locations).limit(1);
    if (!existingLocation) {
      await db
        .insert(locations)
        .values({
          id: DEFAULT_LOCATION_ID,
          locationName: DEFAULT_LOCATION_ID,
        })
        .onConflictDoNothing();
      console.log(`✅ Default inventory location created: ${DEFAULT_LOCATION_ID}`);
    } else {
      console.log(`ℹ️ Inventory location already exists: ${existingLocation.id}`);
    }
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

void runSeed();
