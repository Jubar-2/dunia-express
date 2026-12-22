import 'reflect-metadata';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { ConditionsService } from './conditions.service.js';
import { ConditionsController } from './conditions.controller.js';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorator.js';
import { AccessTokenGuard } from '../common/guards/access-token.guard.js';
import type { ConditionsRepository } from './conditions.repository.js';

describe('ConditionsService & ConditionsController', () => {
  let service: ConditionsService;
  let controller: ConditionsController;
  let repository: {
    findAttributesWithOperators: ReturnType<typeof vi.fn>;
    findCategoryOptions: ReturnType<typeof vi.fn>;
    findTagOptions: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repository = {
      findAttributesWithOperators: vi.fn(),
      findCategoryOptions: vi.fn(),
      findTagOptions: vi.fn(),
    };
    service = new ConditionsService(
      repository as unknown as ConditionsRepository,
    );
    controller = new ConditionsController(service);
  });

  it('protects GET /conditions/attributes-operators with AccessTokenGuard and is not public', () => {
    const isPublic = Reflect.getMetadata(
      IS_PUBLIC_KEY,
      ConditionsController.prototype.getAttributesWithOperators,
    );
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      ConditionsController.prototype.getAttributesWithOperators,
    );

    expect(isPublic).toBeUndefined();
    expect(guards).toContain(AccessTokenGuard);
  });

  it('groups LEFT JOIN rows by attribute, deduplicates operators, and builds dynamic/enum values', async () => {
    repository.findAttributesWithOperators.mockResolvedValue([
      {
        attribute: {
          id: 'attr-title',
          attributeName: 'title',
          label: 'TITLE',
          dataType: 'VAR',
        },
        operator: null,
      },
      {
        attribute: {
          id: 'attr-price',
          attributeName: 'price',
          label: 'PRICE',
          dataType: 'NUM',
        },
        operator: {
          id: 'op-eq',
          name: 'EQUALS',
          label: 'is',
        },
      },
      {
        attribute: {
          id: 'attr-price',
          attributeName: 'price',
          label: 'PRICE',
          dataType: 'NUM',
        },
        operator: {
          id: 'op-eq',
          name: 'EQUALS',
          label: 'is',
        },
      },
      {
        attribute: {
          id: 'attr-price',
          attributeName: 'price',
          label: 'PRICE',
          dataType: 'NUM',
        },
        operator: {
          id: 'op-gt',
          name: 'GREATER_THAN',
          label: 'is greater than',
        },
      },
      {
        attribute: {
          id: 'attr-cat',
          attributeName: 'category',
          label: 'CATEGORY',
          dataType: 'FK',
        },
        operator: {
          id: 'op-eq',
          name: 'EQUALS',
          label: 'is',
        },
      },
      {
        attribute: {
          id: 'attr-tag',
          attributeName: 'tag',
          label: 'TAG',
          dataType: 'VAR',
        },
        operator: null,
      },
      {
        attribute: {
          id: 'attr-status',
          attributeName: 'status',
          label: 'STATUS',
          dataType: 'VAR',
        },
        operator: null,
      },
      {
        attribute: {
          id: 'attr-type',
          attributeName: 'type',
          label: 'TYPE',
          dataType: 'VAR',
        },
        operator: null,
      },
      {
        attribute: {
          id: 'attr-bool',
          attributeName: 'active',
          label: 'IS_ACTIVE',
          dataType: 'BOOL',
        },
        operator: null,
      },
    ]);

    repository.findCategoryOptions.mockResolvedValue([
      { id: 'cat-1', color: '#FF0000' },
      { id: 'cat-2', color: null },
    ]);

    repository.findTagOptions.mockResolvedValue([
      { id: 'tag-1', value: 'summer' },
      { id: 'tag-1', value: 'summer' },
    ]);

    const response = await controller.getAttributesWithOperators();

    expect(repository.findCategoryOptions).toHaveBeenCalledWith(10);
    expect(repository.findTagOptions).toHaveBeenCalledWith(10);
    expect(response.success).toBe(true);
    expect(response.data).toHaveLength(7);

    const title = response.data.find((a) => a.label === 'TITLE');
    expect(title?.operators).toEqual([]);
    expect(title?.value).toEqual({ type: 'INPUT', inputType: 'TEXT' });

    const price = response.data.find((a) => a.label === 'PRICE');
    expect(price?.operators).toEqual([
      { id: 'op-eq', name: 'EQUALS', label: 'is' },
      { id: 'op-gt', name: 'GREATER_THAN', label: 'is greater than' },
    ]);
    expect(price?.value).toEqual({ type: 'INPUT', inputType: 'NUMBER' });

    const boolAttr = response.data.find((a) => a.label === 'IS_ACTIVE');
    expect(boolAttr?.value).toEqual({ type: 'SELECT', inputType: 'BOOLEAN' });

    const category = response.data.find((a) => a.label === 'CATEGORY');
    expect(category?.value).toEqual({
      type: 'SELECT',
      inputType: 'SELECT',
      options: [
        { label: '#FF0000', value: 'cat-1' },
        { label: 'cat-2', value: 'cat-2' },
      ],
    });

    const tag = response.data.find((a) => a.label === 'TAG');
    expect(tag?.value).toEqual({
      type: 'SELECT',
      inputType: 'SELECT',
      options: [{ label: 'summer', value: 'tag-1' }],
    });

    const status = response.data.find((a) => a.label === 'STATUS');
    expect(status?.value).toEqual({
      type: 'SELECT',
      inputType: 'SELECT',
      options: [
        { label: 'Active', value: 'ACTIVE' },
        { label: 'Draft', value: 'DRAFT' },
        { label: 'Archived', value: 'ARCHIVED' },
      ],
    });

    const type = response.data.find((a) => a.label === 'TYPE');
    expect(type?.value).toEqual({
      type: 'SELECT',
      inputType: 'SELECT',
      options: [
        { label: 'Digital', value: 'DIGITAL' },
        { label: 'Physical', value: 'PHYSICAL' },
      ],
    });
  });

  it('skips category/tag queries when those attributes are not present', async () => {
    repository.findAttributesWithOperators.mockResolvedValue([
      {
        attribute: {
          id: 'attr-price',
          attributeName: 'price',
          label: 'PRICE',
          dataType: 'NUM',
        },
        operator: null,
      },
    ]);

    const data = await service.getAttributesWithOperators();
    expect(repository.findCategoryOptions).not.toHaveBeenCalled();
    expect(repository.findTagOptions).not.toHaveBeenCalled();
    expect(data[0].operators).toEqual([]);
    expect(data[0].value).toEqual({ type: 'INPUT', inputType: 'NUMBER' });
  });
});
