CREATE TYPE "product_type" AS ENUM('DIGITAL', 'PHYSICAL');--> statement-breakpoint
CREATE TYPE "collection_rule_target_type" AS ENUM('PRODUCT', 'VARIANT', 'COLLECTION');--> statement-breakpoint
CREATE TABLE "conditions_attributes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"attribute_name" varchar(255) NOT NULL,
	"label" varchar(100) NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conditions_operator" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"operator" varchar(100) NOT NULL,
	"title" varchar(255) NOT NULL,
	"value" varchar(100) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "user_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "product_type" "product_type" DEFAULT 'PHYSICAL'::"product_type" NOT NULL;--> statement-breakpoint
ALTER TABLE "conditions" ADD COLUMN "attribute_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "conditions" ADD COLUMN "operator_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "conditions" DROP COLUMN "field";--> statement-breakpoint
ALTER TABLE "conditions" DROP COLUMN "operator";--> statement-breakpoint
ALTER TABLE "collection_rules" ALTER COLUMN "target_type" SET DATA TYPE "collection_rule_target_type" USING "target_type"::"collection_rule_target_type";--> statement-breakpoint
ALTER TABLE "collection_rules" ALTER COLUMN "target_type" SET DEFAULT 'PRODUCT'::"collection_rule_target_type";--> statement-breakpoint
CREATE INDEX "products_user_id_idx" ON "products" ("user_id");--> statement-breakpoint
CREATE INDEX "products_product_type_idx" ON "products" ("product_type");--> statement-breakpoint
CREATE INDEX "conditions_attribute_id_idx" ON "conditions" ("attribute_id");--> statement-breakpoint
CREATE INDEX "conditions_operator_id_idx" ON "conditions" ("operator_id");--> statement-breakpoint
CREATE INDEX "conditions_attributes_name_idx" ON "conditions_attributes" ("attribute_name");--> statement-breakpoint
CREATE INDEX "conditions_attributes_label_idx" ON "conditions_attributes" ("label");--> statement-breakpoint
CREATE INDEX "conditions_operator_operator_idx" ON "conditions_operator" ("operator");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "conditions" ADD CONSTRAINT "conditions_attribute_id_conditions_attributes_id_fkey" FOREIGN KEY ("attribute_id") REFERENCES "conditions_attributes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "conditions" ADD CONSTRAINT "conditions_operator_id_conditions_operator_id_fkey" FOREIGN KEY ("operator_id") REFERENCES "conditions_operator"("id") ON DELETE CASCADE;