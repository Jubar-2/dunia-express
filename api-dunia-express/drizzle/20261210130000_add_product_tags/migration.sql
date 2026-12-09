CREATE TABLE IF NOT EXISTS "tag_list" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "value" varchar(255) NOT NULL,
  CONSTRAINT "tag_list_value_unique" UNIQUE("value")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "tag" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "product_id" uuid NOT NULL,
  "tag_list_id" uuid NOT NULL,
  CONSTRAINT "tag_product_id_tag_list_id_unique" UNIQUE("product_id","tag_list_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "tag" ADD CONSTRAINT "tag_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "tag" ADD CONSTRAINT "tag_tag_list_id_tag_list_id_fk" FOREIGN KEY ("tag_list_id") REFERENCES "public"."tag_list"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "tag_product_id_idx" ON "tag" USING btree ("product_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "tag_tag_list_id_idx" ON "tag" USING btree ("tag_list_id");
