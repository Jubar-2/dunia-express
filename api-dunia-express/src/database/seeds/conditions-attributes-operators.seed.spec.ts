import { describe, expect, it } from 'vitest';
import {
  CONDITION_OPERATORS_BY_ATTRIBUTE,
  DEFAULT_CONDITIONS_ATTRIBUTES,
  DEFAULT_CONDITIONS_OPERATORS,
} from './conditions-attributes-operators.data.js';

describe('collection condition seed configuration', () => {
  it('contains only the supported collection attributes and excludes Vendor', () => {
    expect(DEFAULT_CONDITIONS_ATTRIBUTES.map((attribute) => attribute.label).sort()).toEqual(
      [
        'CATEGORY',
        'COMPARE_AT_PRICE',
        'INVENTORY_STOCK',
        'PRICE',
        'STATUS',
        'TAG',
        'TITLE',
        'TYPE',
        'VARIANT_TITLE',
      ].sort(),
    );
    expect(DEFAULT_CONDITIONS_ATTRIBUTES.some((attribute) => attribute.attributeName === 'vendor')).toBe(false);
  });

  it('assigns exactly the requested operators to each attribute', () => {
    expect(CONDITION_OPERATORS_BY_ATTRIBUTE).toEqual({
      CATEGORY: ['EQUALS', 'NOT_EQUALS'],
      STATUS: ['EQUALS', 'NOT_EQUALS'],
      TAG: ['EQUALS', 'NOT_EQUALS'],
      TYPE: ['EQUALS', 'NOT_EQUALS'],
      TITLE: ['EQUALS', 'NOT_EQUALS', 'STARTS_WITH', 'ENDS_WITH', 'CONTAINS', 'DOES_NOT_CONTAIN'],
      VARIANT_TITLE: ['EQUALS', 'NOT_EQUALS', 'STARTS_WITH', 'ENDS_WITH', 'CONTAINS', 'DOES_NOT_CONTAIN'],
      COMPARE_AT_PRICE: ['EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'LESS_THAN', 'IS_SET', 'IS_NOT_SET'],
      INVENTORY_STOCK: ['EQUALS', 'GREATER_THAN', 'LESS_THAN'],
      PRICE: ['EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'LESS_THAN'],
    });
    expect(new Set(DEFAULT_CONDITIONS_OPERATORS.map((operator) => operator.operator)).size)
      .toBe(DEFAULT_CONDITIONS_OPERATORS.length);
  });
});
