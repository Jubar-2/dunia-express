CREATE TYPE "price_type" AS ENUM ('PRODUCT', 'VARIANT');--> statement-breakpoint
CREATE TABLE "price" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"regular_price" numeric(12,2) NOT NULL,
	"compare_at_price" numeric(12,2),
	"type" "price_type" DEFAULT 'PRODUCT' NOT NULL
);--> statement-breakpoint
CREATE TABLE "unit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" varchar(50) NOT NULL UNIQUE
);--> statement-breakpoint
CREATE TABLE "sub_unit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"unit_id" uuid NOT NULL REFERENCES "unit"("id") ON DELETE CASCADE,
	"name" varchar(50) NOT NULL,
	CONSTRAINT "sub_unit_unit_id_name_unique" UNIQUE("unit_id", "name")
);--> statement-breakpoint
CREATE INDEX "sub_unit_unit_id_idx" ON "sub_unit" ("unit_id");--> statement-breakpoint
CREATE TABLE "unit_price" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"price_id" uuid NOT NULL UNIQUE REFERENCES "price"("id") ON DELETE CASCADE,
	"total_amount" numeric(12,4) NOT NULL,
	"base_measure_amount" numeric(12,4) NOT NULL,
	"unit_id" uuid NOT NULL REFERENCES "unit"("id") ON DELETE RESTRICT,
	"sub_unit_id" uuid NOT NULL REFERENCES "sub_unit"("id") ON DELETE RESTRICT
);--> statement-breakpoint
CREATE INDEX "unit_price_price_id_idx" ON "unit_price" ("price_id");--> statement-breakpoint
CREATE INDEX "unit_price_unit_id_idx" ON "unit_price" ("unit_id");--> statement-breakpoint
CREATE INDEX "unit_price_sub_unit_id_idx" ON "unit_price" ("sub_unit_id");--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "price_id" uuid;--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "buy_amount" numeric(12,2) DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE TEMP TABLE "variant_price_backfill" AS
SELECT "id" AS "variant_id", gen_random_uuid() AS "price_id",
	"price"::numeric(12,2) AS "regular_price"
FROM "product_variants";--> statement-breakpoint
INSERT INTO "price" ("id", "regular_price", "type")
SELECT "price_id", "regular_price", 'VARIANT' FROM "variant_price_backfill";--> statement-breakpoint
UPDATE "product_variants" pv SET "price_id" = b."price_id"
FROM "variant_price_backfill" b WHERE b."variant_id" = pv."id";--> statement-breakpoint
DROP TABLE "variant_price_backfill";--> statement-breakpoint
ALTER TABLE "product_variants" ALTER COLUMN "price_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_price_id_price_id_fkey" FOREIGN KEY ("price_id") REFERENCES "price"("id") ON DELETE RESTRICT;--> statement-breakpoint
CREATE INDEX "product_variants_price_id_idx" ON "product_variants" ("price_id");--> statement-breakpoint
ALTER TABLE "product_variants" DROP COLUMN "price";--> statement-breakpoint
CREATE TABLE "product_costing" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"price_id" uuid NOT NULL REFERENCES "price"("id") ON DELETE RESTRICT,
	"tax_amount" numeric(12,2) DEFAULT 0 NOT NULL,
	"product_variant_id" uuid NOT NULL REFERENCES "product_variants"("id") ON DELETE CASCADE,
	CONSTRAINT "product_costing_product_variant_id_unique" UNIQUE("product_variant_id")
);--> statement-breakpoint
CREATE INDEX "product_costing_price_id_idx" ON "product_costing" ("price_id");--> statement-breakpoint
CREATE TABLE "product_variant_image" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"variant_id" uuid NOT NULL UNIQUE REFERENCES "product_variants"("id") ON DELETE CASCADE,
	"image" text NOT NULL,
	"alt_text" varchar(255)
);
