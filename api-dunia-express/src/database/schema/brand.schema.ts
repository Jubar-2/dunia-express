import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm/_relations';
import { products } from './products.schema.js';

export const brandStatusEnum = pgEnum('brand_status', ['active', 'inactive']);
export const brandFeaturedEnum = pgEnum('brand_featured', [
  'featured',
  'standard',
]);

export const brands = pgTable(
  'brands',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 255 }).notNull().unique(),
    logo: text('logo'),
    siteUrl: text('site_url'),
    status: brandStatusEnum('status').default('active').notNull(),
    featured: brandFeaturedEnum('featured').default('standard').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [
    index('brands_name_idx').on(t.name),
    index('brands_status_idx').on(t.status),
    index('brands_featured_idx').on(t.featured),
  ],
);

export const brandsRelations = relations(brands, ({ many }) => ({
  products: many(products),
}));

export type Brand = typeof brands.$inferSelect;
export type NewBrand = typeof brands.$inferInsert;
export type BrandStatus = (typeof brandStatusEnum.enumValues)[number];
export type BrandFeatured = (typeof brandFeaturedEnum.enumValues)[number];
