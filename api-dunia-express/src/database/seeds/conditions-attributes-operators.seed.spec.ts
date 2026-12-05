import { describe, it, expect, vi, beforeEach } from 'vitest';
import { seedConditionsAttributesAndOperators } from './conditions-attributes-operators.seed.js';
import {
  DEFAULT_CONDITIONS_ATTRIBUTES,
  DEFAULT_CONDITIONS_OPERATORS,
} from './conditions-attributes-operators.data.js';

describe('conditions-attributes-operators.seed', () => {
  let mockDb: any;
  let mockLogger: any;
  let insertedAttributesList: any[];
  let insertedOperatorsList: any[];

  beforeEach(() => {
    mockLogger = {
      log: vi.fn(),
      error: vi.fn(),
    };

    insertedAttributesList = [];
    insertedOperatorsList = [];

    mockDb = {
      execute: vi.fn().mockResolvedValue(undefined),
      insert: vi.fn((_table: any) => ({
        values: vi.fn((data: any) => ({
          onConflictDoNothing: vi.fn().mockImplementation(() => {
            if (data.attributeName) {
              insertedAttributesList.push({
                id: `attr-uuid-${insertedAttributesList.length + 1}`,
                ...data,
              });
            } else if (data.operator) {
              insertedOperatorsList.push({
                id: `op-uuid-${insertedOperatorsList.length + 1}`,
                ...data,
              });
            }
            return Promise.resolve();
          }),
        })),
      })),
      select: vi.fn().mockReturnValue({
        from: vi.fn((table: any) => {
          // Identify table by schema name or inspection
          return Promise.resolve(
            table.attributeName ? insertedAttributesList : insertedOperatorsList,
          );
        }),
      }),
    };
  });

  it('should seed 11 attributes and 4 operators when tables are empty', async () => {
    let selectCount = 0;
    mockDb.select = vi.fn().mockReturnValue({
      from: vi.fn(() => {
        selectCount++;
        // 1: initial existingAttributes (empty)
        if (selectCount === 1) return Promise.resolve([]);
        // 2: initial existingOperators (empty)
        if (selectCount === 2) return Promise.resolve([]);
        // 3: final allAttributes
        if (selectCount === 3)
          return Promise.resolve(
            DEFAULT_CONDITIONS_ATTRIBUTES.map((a, i) => ({
              id: `attr-${i}`,
              ...a,
            })),
          );
        // 4: final allOperators
        return Promise.resolve(
          DEFAULT_CONDITIONS_OPERATORS.map((o, i) => ({
            id: `op-${i}`,
            ...o,
          })),
        );
      }),
    });

    const result = await seedConditionsAttributesAndOperators(mockDb, {
      logger: mockLogger,
    });

    expect(result.insertedAttributes).toBe(11);
    expect(result.insertedOperators).toBe(4);
    expect(result.attributesCount).toBe(11);
    expect(result.operatorsCount).toBe(4);
    expect(mockDb.insert).toHaveBeenCalledTimes(15);
  });

  it('should be completely idempotent when running a second time', async () => {
    // Simulate database already having all 11 attributes and 4 operators
    const existingAttrs = DEFAULT_CONDITIONS_ATTRIBUTES.map((a, i) => ({
      id: `attr-${i}`,
      ...a,
    }));
    const existingOps = DEFAULT_CONDITIONS_OPERATORS.map((o, i) => ({
      id: `op-${i}`,
      ...o,
    }));

    let selectCount = 0;
    mockDb.select = vi.fn().mockReturnValue({
      from: vi.fn(() => {
        selectCount++;
        if (selectCount % 2 === 1) return Promise.resolve(existingAttrs);
        return Promise.resolve(existingOps);
      }),
    });

    const result = await seedConditionsAttributesAndOperators(mockDb, {
      logger: mockLogger,
    });

    expect(result.insertedAttributes).toBe(0);
    expect(result.insertedOperators).toBe(0);
    expect(result.attributesCount).toBe(11);
    expect(result.operatorsCount).toBe(4);
    // Insert should not be called at all since all records exist
    expect(mockDb.insert).not.toHaveBeenCalled();
  });

  it('should only seed missing attributes and operators if partially populated', async () => {
    // Only 1 attribute and 1 operator exist
    const existingAttrs = [
      {
        id: 'attr-1',
        attributeName: 'title',
        label: 'TITLE',
      },
    ];
    const existingOps = [
      {
        id: 'op-1',
        operator: 'EQUALS',
        title: 'is',
        value: '=',
      },
    ];

    let selectCount = 0;
    mockDb.select = vi.fn().mockReturnValue({
      from: vi.fn(() => {
        selectCount++;
        if (selectCount === 1) return Promise.resolve(existingAttrs);
        if (selectCount === 2) return Promise.resolve(existingOps);
        if (selectCount === 3)
          return Promise.resolve(DEFAULT_CONDITIONS_ATTRIBUTES);
        return Promise.resolve(DEFAULT_CONDITIONS_OPERATORS);
      }),
    });

    const result = await seedConditionsAttributesAndOperators(mockDb, {
      logger: mockLogger,
    });

    // 10 new attributes inserted (11 - 1), 3 new operators inserted (4 - 1)
    expect(result.insertedAttributes).toBe(10);
    expect(result.insertedOperators).toBe(3);
    expect(mockDb.insert).toHaveBeenCalledTimes(13);
  });
});
