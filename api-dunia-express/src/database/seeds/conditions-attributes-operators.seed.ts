import { sql } from 'drizzle-orm';
import type { DrizzleDB } from '../database.constants.js';
import { conditionsAttributes } from '../schema/conditions-attributes.schema.js';
import { conditionsOperator } from '../schema/conditions-operator.schema.js';
import {
  DEFAULT_CONDITIONS_ATTRIBUTES,
  DEFAULT_CONDITIONS_OPERATORS,
} from './conditions-attributes-operators.data.js';

export interface SeedConditionsOptions {
  ensureTables?: boolean;
  logger?: {
    log: (msg: string) => void;
    error: (msg: string, ...args: any[]) => void;
  };
}

export interface SeedConditionsResult {
  attributesCount: number;
  operatorsCount: number;
  attributes: string[];
  operators: string[];
  insertedAttributes: number;
  insertedOperators: number;
}

/**
 * Ensures conditions_attributes and conditions_operator tables exist without recreating them.
 */
export async function ensureConditionsTablesExist(
  db: DrizzleDB,
): Promise<void> {
  await db.execute(
    sql.raw(`
    CREATE TABLE IF NOT EXISTS "conditions_attributes" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "attribute_name" varchar(255) NOT NULL,
      "label" varchar(100) NOT NULL UNIQUE,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    );
    CREATE INDEX IF NOT EXISTS "conditions_attributes_name_idx" ON "conditions_attributes" ("attribute_name");
    CREATE INDEX IF NOT EXISTS "conditions_attributes_label_idx" ON "conditions_attributes" ("label");

    CREATE TABLE IF NOT EXISTS "conditions_operator" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "operator" varchar(100) NOT NULL,
      "title" varchar(255) NOT NULL,
      "value" varchar(100) NOT NULL,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    );
    CREATE INDEX IF NOT EXISTS "conditions_operator_operator_idx" ON "conditions_operator" ("operator");
  `),
  );
}

/**
 * Idempotently seeds the 11 collection condition attributes and 4 condition operators.
 * Re-running this function will never create duplicates or overwrite existing records.
 */
export async function seedConditionsAttributesAndOperators(
  db: DrizzleDB,
  options: SeedConditionsOptions = {},
): Promise<SeedConditionsResult> {
  const logger = options.logger ?? console;

  if (options.ensureTables ?? true) {
    logger.log(
      'Ensuring tables "conditions_attributes" and "conditions_operator" exist...',
    );
    await ensureConditionsTablesExist(db);
  }

  logger.log('Seeding conditions attributes...');
  const existingAttributes = await db.select().from(conditionsAttributes);
  const existingLabels = new Set(
    existingAttributes.map((a) => a.label.toUpperCase()),
  );

  let insertedAttributes = 0;
  for (const attr of DEFAULT_CONDITIONS_ATTRIBUTES) {
    if (!existingLabels.has(attr.label.toUpperCase())) {
      await db
        .insert(conditionsAttributes)
        .values({
          attributeName: attr.attributeName,
          label: attr.label,
        })
        .onConflictDoNothing();
      insertedAttributes++;
    }
  }

  logger.log('Seeding conditions operators...');
  const existingOperators = await db.select().from(conditionsOperator);
  const existingOpCodes = new Set(
    existingOperators.map((o) => o.operator.toUpperCase()),
  );

  let insertedOperators = 0;
  for (const op of DEFAULT_CONDITIONS_OPERATORS) {
    if (!existingOpCodes.has(op.operator.toUpperCase())) {
      await db
        .insert(conditionsOperator)
        .values({
          operator: op.operator,
          title: op.title,
          value: op.value,
        })
        .onConflictDoNothing();
      insertedOperators++;
    }
  }

  const allAttributes = await db.select().from(conditionsAttributes);
  const allOperators = await db.select().from(conditionsOperator);

  logger.log(
    `Seeding complete: ${allAttributes.length} attributes (${insertedAttributes} newly added), ${allOperators.length} operators (${insertedOperators} newly added).`,
  );

  return {
    attributesCount: allAttributes.length,
    operatorsCount: allOperators.length,
    attributes: allAttributes.map((a) => a.label),
    operators: allOperators.map((o) => o.operator),
    insertedAttributes,
    insertedOperators,
  };
}
