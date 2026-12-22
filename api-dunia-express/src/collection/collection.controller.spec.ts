import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CollectionController } from './collection.controller.js';
import { CollectionService } from './collection.service.js';
import {
  CollectionActionType,
  CollectionMatchType,
} from './dto/collectionRule.dto.js';
import { CollectionTargetType } from './dto/condition.dto.js';
import { CreateCollectionDto } from './dto/create-collection.dto.js';
import { UpdateCollectionDto } from './dto/update-collection.dto.js';

describe('CollectionController', () => {
  let controller: CollectionController;
  let service: CollectionService;

  beforeEach(() => {
    service = {
      create: vi.fn(),
      findAll: vi.fn(),
      findById: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      preview: vi.fn().mockResolvedValue([]),
      getPreviewCollection: vi.fn().mockResolvedValue([]),
    } as unknown as CollectionService;

    controller = new CollectionController(service);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call collectionService.create with dto', async () => {
      const dto: CreateCollectionDto = {
        title: 'Summer Sale',
        description: 'Hot summer deals',
        thumbnail: 'https://example.com/summer.png',
        status: 'ACTIVE',
        collectionRules: [
          {
            targetType: CollectionTargetType.PRODUCT,
            actionType: CollectionActionType.INCLUDE,
            matchType: CollectionMatchType.ALL,
            priority: 1,
            conditions: [
              {
                attributeId: 'attr-1',
                operatorId: 'op-1',
                value: 'Shoes',
              },
            ],
          },
        ],
      };
      const mockResult = { id: 'c-1', ...dto, rules: [] } as any;
      vi.mocked(service.create).mockResolvedValue(mockResult);

      const result = await controller.create(dto);
      expect(service.create).toHaveBeenCalledWith(dto);
      expect(result).toBe(mockResult);
    });
  });

  describe('findAll', () => {
    it('should call collectionService.findAll with query parameters', async () => {
      const query = { page: 1, limit: 10, search: 'Summer', status: 'ACTIVE' as const };
      const mockResponse = {
        success: true,
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 0 },
      };
      vi.mocked(service.findAll).mockResolvedValue(mockResponse);

      const result = await controller.findAll(query);
      expect(service.findAll).toHaveBeenCalledWith(query);
      expect(result).toBe(mockResponse);
    });
  });

  describe('findOne', () => {
    it('should call collectionService.findById with id', async () => {
      const id = '123e4567-e89b-12d3-a456-426614174000';
      const mockDetail = { id, title: 'Winter Deals', rules: [] } as any;
      vi.mocked(service.findById).mockResolvedValue(mockDetail);

      const result = await controller.findOne(id);
      expect(service.findById).toHaveBeenCalledWith(id);
      expect(result).toBe(mockDetail);
    });
  });

  describe('update', () => {
    it('should call collectionService.update with id and dto', async () => {
      const id = '123e4567-e89b-12d3-a456-426614174000';
      const dto: UpdateCollectionDto = {
        title: 'Updated Title',
        status: 'ARCHIVED' as const,
      };
      const mockUpdated = { id, title: 'Updated Title', rules: [] } as any;
      vi.mocked(service.update).mockResolvedValue(mockUpdated);

      const result = await controller.update(id, dto);
      expect(service.update).toHaveBeenCalledWith(id, dto);
      expect(result).toBe(mockUpdated);
    });
  });

  describe('delete', () => {
    it('should call collectionService.delete with id', async () => {
      const id = '123e4567-e89b-12d3-a456-426614174000';
      const mockResponse = { success: true, message: 'Collection deleted successfully' };
      vi.mocked(service.delete).mockResolvedValue(mockResponse);

      const result = await controller.delete(id);
      expect(service.delete).toHaveBeenCalledWith(id);
      expect(result).toBe(mockResponse);
    });
  });

  describe('preview', () => {
    it('should call collectionService.preview', async () => {
      const mockDto = { collectionRules: [] } as any;
      await controller.getPreviewCollection(mockDto);
      expect(service.preview).toHaveBeenCalledWith(mockDto);
    });
  });
});
