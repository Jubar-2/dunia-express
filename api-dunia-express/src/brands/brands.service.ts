import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BrandsRepository,
  type BrandListItem,
  type BrandOptionItem,
  type PaginatedBrandsResult,
} from './brands.repository.js';
import type { BrandStatus, NewBrand } from '../database/schema/index.js';
import { CreateBrandDto, UpdateBrandDto, QueryBrandDto } from './dto/index.js';

@Injectable()
export class BrandsService {
  constructor(private readonly brandRepository: BrandsRepository) {}

  async findAll(query?: QueryBrandDto): Promise<PaginatedBrandsResult> {
    return this.brandRepository.findAllBrands(query);
  }

  async findOptions(
    status?: BrandStatus,
    search?: string,
  ): Promise<BrandOptionItem[]> {
    return this.brandRepository.findBrandOptions(status, search);
  }

  async findById(id: string): Promise<BrandListItem> {
    const brand = await this.brandRepository.findBrandById(id);
    if (!brand) {
      throw new NotFoundException(`Brand with ID '${id}' not found`);
    }
    return brand;
  }

  async create(dto: CreateBrandDto): Promise<BrandListItem> {
    const normalizedName = dto.name.trim();
    if (!normalizedName) {
      throw new BadRequestException('Brand name cannot be empty');
    }

    const existingName =
      await this.brandRepository.findBrandByName(normalizedName);
    if (existingName) {
      throw new ConflictException(
        `Brand with name '${normalizedName}' already exists`,
      );
    }

    const brandData: NewBrand = {
      name: normalizedName,
      logo: dto.logo?.trim() || null,
      siteUrl: dto.siteUrl?.trim() || null,
      status: dto.status ?? 'active',
      featured: dto.featured ?? 'standard',
    };

    return this.brandRepository.createBrand(brandData);
  }

  async update(id: string, dto: UpdateBrandDto): Promise<BrandListItem> {
    const existing = await this.brandRepository.findBrandById(id);
    if (!existing) {
      throw new NotFoundException(`Brand with ID '${id}' not found`);
    }

    const updateData: Partial<NewBrand> = {};

    if (dto.name !== undefined) {
      const normalizedName = dto.name.trim();
      if (!normalizedName) {
        throw new BadRequestException('Brand name cannot be empty');
      }
      const nameExists = await this.brandRepository.findBrandByName(
        normalizedName,
        id,
      );
      if (nameExists) {
        throw new ConflictException(
          `Brand with name '${normalizedName}' already exists`,
        );
      }
      updateData.name = normalizedName;
    }

    if (dto.logo !== undefined) updateData.logo = dto.logo?.trim() || null;
    if (dto.siteUrl !== undefined) {
      updateData.siteUrl = dto.siteUrl?.trim() || null;
    }
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.featured !== undefined) updateData.featured = dto.featured;
    updateData.updatedAt = new Date();

    const updated = await this.brandRepository.updateBrand(id, updateData);
    if (!updated) {
      throw new NotFoundException(`Brand with ID '${id}' not found`);
    }

    return updated;
  }

  async delete(id: string): Promise<{ id: string; message: string }> {
    const existing = await this.brandRepository.findBrandById(id);
    if (!existing) {
      throw new NotFoundException(`Brand with ID '${id}' not found`);
    }

    if (existing.productsCount > 0) {
      throw new ConflictException(
        `Cannot delete brand '${existing.name}' because it is assigned to ${existing.productsCount} ${existing.productsCount === 1 ? 'product' : 'products'}. Unassign products first.`,
      );
    }

    await this.brandRepository.deleteBrand(id);
    return {
      id,
      message: 'Brand deleted successfully',
    };
  }
}
