import { eq, sql } from 'drizzle-orm';
import type { DrizzleDB } from '../database.constants.js';
import { conditionsAttributes } from '../schema/conditions-attributes.schema.js';
import { conditionsAttributesOperator } from '../schema/conditions-attributes-operator.schema.js';
import { conditionsOperator } from '../schema/conditions-operator.schema.js';
import {
  CONDITION_OPERATORS_BY_ATTRIBUTE,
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
  associationsCount: number;
  attributeOperatorMappings: Record<string, string[]>;
  attributes: string[];
  operators: string[];
  insertedAttributes: number;
  insertedOperators: number;
  insertedAssociations: number;
}

/** Ensures the current conditions tables exist without recreating existing data. */
export async function ensureConditionsTablesExist(db: DrizzleDB): Promise<void> {
  await db.execute(sql.raw(`
    DO $$ BEGIN
      CREATE TYPE "conditions_attribute_data_type" AS ENUM ('NUM', 'FK', 'VAR', 'BOOL');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    CREATE TABLE IF NOT EXISTS "conditions_attributes" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "attribute_name" varchar(255) NOT NULL,
      "label" varchar(100) NOT NULL UNIQUE,
      "data_type" "conditions_attribute_data_type",
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    );
    ALTER TABLE "conditions_attributes"
      ADD COLUMN IF NOT EXISTS "data_type" "conditions_attribute_data_type";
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

    CREATE TABLE IF NOT EXISTS "conditions_attributes_operator" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "conditions_operator_id" uuid NOT NULL REFERENCES "conditions_operator"("id") ON DELETE CASCADE,
      "conditions_attributes_id" uuid NOT NULL REFERENCES "conditions_attributes"("id") ON DELETE CASCADE,
      CONSTRAINT "conditions_attributes_operator_unique"
        UNIQUE ("conditions_operator_id", "conditions_attributes_id")
    );
    CREATE INDEX IF NOT EXISTS "conditions_attributes_operator_operator_idx"
      ON "conditions_attributes_operator" ("conditions_operator_id");
    CREATE INDEX IF NOT EXISTS "conditions_attributes_operator_attribute_idx"
      ON "conditions_attributes_operator" ("conditions_attributes_id");
  `));
}

/** Idempotently synchronizes the supported collection attributes and their operators. */
export async function seedConditionsAttributesAndOperators(
  db: DrizzleDB,
  options: SeedConditionsOptions = {},
): Promise<SeedConditionsResult> {
  const logger = options.logger ?? console;

  if (options.ensureTables ?? true) {
    logger.log('Ensuring condition attributes, operators, and mappings exist...');
    await ensureConditionsTablesExist(db);
  }

  const existingAttributes = await db.select().from(conditionsAttributes);
  const attributesByLabel = new Map(
    existingAttributes.map((attribute) => [attribute.label.toUpperCase(), attribute]),
  );
  let insertedAttributes = 0;

  for (const attribute of DEFAULT_CONDITIONS_ATTRIBUTES) {
    const existing = attributesByLabel.get(attribute.label);
    if (existing) {
      if (
        existing.attributeName !== attribute.attributeName ||
        existing.dataType !== attribute.dataType
      ) {
        await db
          .update(conditionsAttributes)
          .set({
            attributeName: attribute.attributeName,
            dataType: attribute.dataType,
          })
          .where(eq(conditionsAttributes.id, existing.id));
      }
      continue;
    }

    const [inserted] = await db
      .insert(conditionsAttributes)
      .values(attribute)
      .onConflictDoNothing()
      .returning();
    if (inserted) {
      attributesByLabel.set(attribute.label, inserted);
      insertedAttributes++;
    }
  }

  const existingOperators = await db.select().from(conditionsOperator);
  const operatorsByCode = new Map<string, (typeof existingOperators)[number]>();
  for (const operator of existingOperators) {
    const code = operator.operator.toUpperCase();
    if (!operatorsByCode.has(code)) operatorsByCode.set(code, operator);
  }
  let insertedOperators = 0;

  for (const operator of DEFAULT_CONDITIONS_OPERATORS) {
    const existing = operatorsByCode.get(operator.operator);
    if (existing) {
      if (existing.title !== operator.title || existing.value !== operator.value) {
        await db
          .update(conditionsOperator)
          .set({ title: operator.title, value: operator.value })
          .where(eq(conditionsOperator.id, existing.id));
      }
      continue;
    }
    const [inserted] = await db
      .insert(conditionsOperator)
      .values(operator)
      .onConflictDoNothing()
      .returning();
    if (inserted) {
      operatorsByCode.set(operator.operator, inserted);
      insertedOperators++;
    }
  }

  const requiredPairs = new Set<string>();
  for (const [label, operatorCodes] of Object.entries(CONDITION_OPERATORS_BY_ATTRIBUTE)) {
    const attribute = attributesByLabel.get(label);
    if (!attribute) continue;
    for (const code of operatorCodes) {
      const operator = operatorsByCode.get(code);
      if (operator) requiredPairs.add(`${attribute.id}:${operator.id}`);
    }
  }

  const currentAssociations = await db.select().from(conditionsAttributesOperator);
  for (const association of currentAssociations) {
    if (!requiredPairs.has(`${association.conditionsAttributesId}:${association.conditionsOperatorId}`)) {
      await db
        .delete(conditionsAttributesOperator)
        .where(eq(conditionsAttributesOperator.id, association.id));
    } else {
      requiredPairs.delete(`${association.conditionsAttributesId}:${association.conditionsOperatorId}`);
    }
  }

  let insertedAssociations = 0;
  for (const pair of requiredPairs) {
    const [attributeId, operatorId] = pair.split(':');
    const [inserted] = await db
      .insert(conditionsAttributesOperator)
      .values({
        conditionsAttributesId: attributeId,
        conditionsOperatorId: operatorId,
      })
      .onConflictDoNothing()
      .returning();
    if (inserted) insertedAssociations++;
  }

  const finalAttributes = await db.select().from(conditionsAttributes);
  const finalOperators = await db.select().from(conditionsOperator);
  const finalAssociations = await db.select().from(conditionsAttributesOperator);
  const activeLabels = new Set(Object.keys(CONDITION_OPERATORS_BY_ATTRIBUTE));
  const attributes = finalAttributes
    .filter((attribute) => activeLabels.has(attribute.label.toUpperCase()))
    .map((attribute) => attribute.label);
  const labelById = new Map(finalAttributes.map((attribute) => [attribute.id, attribute.label]));
  const codeById = new Map(finalOperators.map((operator) => [operator.id, operator.operator]));
  const attributeOperatorMappings: Record<string, string[]> = {};
  for (const association of finalAssociations) {
    const label = labelById.get(association.conditionsAttributesId);
    const code = codeById.get(association.conditionsOperatorId);
    if (!label || !code || !activeLabels.has(label.toUpperCase())) continue;
    (attributeOperatorMappings[label] ??= []).push(code);
  }
  for (const codes of Object.values(attributeOperatorMappings)) codes.sort();

  logger.log(
    `Conditions synchronized: ${attributes.length} supported attributes, ${finalOperators.length} operators, ${finalAssociations.length} attribute/operator mappings.`,
  );

  return {
    attributesCount: attributes.length,
    operatorsCount: finalOperators.length,
    associationsCount: finalAssociations.length,
    attributeOperatorMappings,
    attributes,
    operators: finalOperators.map((operator) => operator.operator),
    insertedAttributes,
    insertedOperators,
    insertedAssociations,
  };
}
