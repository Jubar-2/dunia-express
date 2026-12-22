import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import type {
  CategoryListItem,
  CategoryTreeItem,
} from './categories.repository.js';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  let service: CategoriesService;

  const mockCategory: CategoryListItem = {
    id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    title: 'Electronics',
    image: 'https://example.com/electronics.png',
    color: '#3B82F6',
    parentId: null,
    layer: 0,
    metaTitle: 'Electronics SEO',
    metaDescription: 'Shop electronics',
    metaKeywords: 'electronics, gadgets',
    label: 'Electronics',
    productsCount: 0,
    childrenCount: 0,
  };

  const mockTree: CategoryTreeItem[] = [
    {
      ...mockCategory,
      children: [
        {
          id: 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
          title: 'Phones',
          image: 'https://example.com/phones.png',
          color: '#8B5CF6',
          parentId: mockCategory.id,
          layer: 1,
          metaTitle: null,
          metaDescription: null,
          metaKeywords: null,
          label: 'Phones',
          productsCount: 1,
          childrenCount: 0,
          children: [],
        },
      ],
    },
  ];

  beforeEach(() => {
    service = {
      findAll: vi.fn(),
      findOptions: vi.fn(),
      findTree: vi.fn(),
      findById: vi.fn(),
      findChildren: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    } as unknown as CategoriesService;

    controller = new CategoriesController(service);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should call categoriesService.findAll', async () => {
      vi.mocked(service.findAll).mockResolvedValue([mockCategory]);

      const result = await controller.findAll();
      expect(result).toEqual([mockCategory]);
      expect(service.findAll).toHaveBeenCalled();
    });

    it('should forward pagination, search, and sort query params', async () => {
      const paginated = {
        items: [mockCategory],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      vi.mocked(service.findAll).mockResolvedValue(paginated);

      const query = { page: 1, limit: 10, search: 'Electronics', sortBy: 'title' as const };
      const result = await controller.findAll(query);
      expect(result).toEqual(paginated);
      expect(service.findAll).toHaveBeenCalledWith(query);
    });
  });

  describe('getOptions', () => {
    it('should call categoriesService.findOptions', async () => {
      vi.mocked(service.findOptions).mockResolvedValue([mockCategory]);

      const result = await controller.getOptions('elec');
      expect(result).toEqual([mockCategory]);
      expect(service.findOptions).toHaveBeenCalledWith('elec');
    });
  });

  describe('getTree', () => {
    it('should call categoriesService.findTree', async () => {
      vi.mocked(service.findTree).mockResolvedValue(mockTree);

      const result = await controller.getTree();
      expect(result).toEqual(mockTree);
      expect(service.findTree).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should call categoriesService.findById', async () => {
      vi.mocked(service.findById).mockResolvedValue(mockCategory);

      const result = await controller.findOne(mockCategory.id);
      expect(result).toEqual(mockCategory);
      expect(service.findById).toHaveBeenCalledWith(mockCategory.id);
    });
  });

  describe('findChildren', () => {
    it('should call categoriesService.findChildren', async () => {
      vi.mocked(service.findChildren).mockResolvedValue([]);

      const result = await controller.findChildren(mockCategory.id);
      expect(result).toEqual([]);
      expect(service.findChildren).toHaveBeenCalledWith(mockCategory.id);
    });
  });

  describe('create', () => {
    it('should call categoriesService.create with dto', async () => {
      const dto = {
        title: 'Electronics',
        image: 'https://example.com/electronics.png',
        color: '#3B82F6',
        parentId: null,
        metaTitle: 'Electronics SEO',
      };
      vi.mocked(service.create).mockResolvedValue(mockCategory);

      const result = await controller.create(dto);
      expect(result).toEqual(mockCategory);
      expect(service.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('update', () => {
    it('should call categoriesService.update with id and dto', async () => {
      const dto = { title: 'Updated Electronics', color: '#10B981' };
      vi.mocked(service.update).mockResolvedValue({
        ...mockCategory,
        ...dto,
        label: dto.title,
      });

      const result = await controller.update(mockCategory.id, dto);
      expect(result.title).toBe('Updated Electronics');
      expect(service.update).toHaveBeenCalledWith(mockCategory.id, dto);
    });
  });

  describe('delete', () => {
    it('should call categoriesService.delete with id', async () => {
      const response = {
        id: mockCategory.id,
        message: 'Category deleted successfully',
      };
      vi.mocked(service.delete).mockResolvedValue(response);

      const result = await controller.delete(mockCategory.id);
      expect(result).toEqual(response);
      expect(service.delete).toHaveBeenCalledWith(mockCategory.id);
    });
  });
});
