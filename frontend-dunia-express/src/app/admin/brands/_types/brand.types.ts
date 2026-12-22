export type BrandStatus = "active" | "inactive";
export type BrandFeatured = "featured" | "standard";

export interface Brand {
  id: string;
  name: string;
  logo: string | null;
  siteUrl: string | null;
  status: BrandStatus;
  featured: BrandFeatured;
  createdAt: string;
  updatedAt: string;
  productsCount: number;
}

export interface BrandFormData {
  name: string;
  logo: string;
  siteUrl: string;
  status: BrandStatus;
  featured: BrandFeatured;
}
