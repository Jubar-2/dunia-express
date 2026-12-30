import {
  bigint,
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { users } from './users.schema.js';
import { brands } from './brand.schema.js';
import { productTypes } from './product-types.schema.js';
import { setCategory } from './set-category.schema.js';
import { productVariants } from './product-variants.schema.js';
import { productImages } from './product-images.schema.js';
import { collectionProducts } from './collection-products.schema.js';
import { tag } from './tag.schema.js';
import { review } from './review.schema.js';

export const productStatusEnum = pgEnum('product_status', [
  'ACTIVE',
  'DRAFT',
  'ARCHIVED',
]);

export const productTypeEnum = pgEnum('product_type', ['DIGITAL', 'PHYSICAL']);

export const products = pgTable(
  'products',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
    userId: uuid('user_id')
      .references(() => users.id, {
        onDelete: 'set null',
      })
      .notNull(),
    productTypeId: integer('product_type_id').references(
      () => productTypes.id,
      { onDelete: 'set null' },
    ),
    title: varchar('title', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    description: text('description'),
    featured: boolean('featured').default(false).notNull(),
    status: productStatusEnum('status').default('DRAFT').notNull(),
    productType: productTypeEnum('product_type').default('PHYSICAL').notNull(),
    brandId: uuid('brand_id').references(() => brands.id, {
      onDelete: 'set null',
    }),

    // SEO Fields
    metaTitle: varchar('meta_title', { length: 255 }),
    metaDescription: text('meta_description'),
    metaKeywords: text('meta_keywords'),
    canonicalUrl: text('canonical_url'),

    // Open Graph
    ogTitle: varchar('og_title', { length: 255 }),
    ogDescription: text('og_description'),
    ogImage: text('og_image'),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index('products_user_id_idx').on(t.userId),
    index('products_slug_idx').on(t.slug),
    index('products_brand_id_idx').on(t.brandId),
    index('products_status_idx').on(t.status),
    index('products_product_type_idx').on(t.productType),
    index('products_product_type_id_idx').on(t.productTypeId),
  ],
);

export const productsRelations = relations(products, ({ one, many }) => ({
  user: one(users, {
    fields: [products.userId],
    references: [users.id],
  }),
  brand: one(brands, {
    fields: [products.brandId],
    references: [brands.id],
  }),
  productTypeRef: one(productTypes, {
    fields: [products.productTypeId],
    references: [productTypes.id],
  }),
  setCategories: many(setCategory),
  variants: many(productVariants),
  images: many(productImages),
  collectionProducts: many(collectionProducts),
  tags: many(tag),
  reviews: many(review),
}));

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type ProductStatus = (typeof productStatusEnum.enumValues)[number];
export type ProductType = (typeof productTypeEnum.enumValues)[number];
